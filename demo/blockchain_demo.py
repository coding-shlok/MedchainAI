#!/usr/bin/env python3
"""Live blockchain demo for MedChain AI.

    python demo/blockchain_demo.py            # runs everything, opens the dashboard
    python demo/blockchain_demo.py --pause    # waits for Enter between stages (for a live talk)

What it does, on a REAL local Ethereum chain (Hardhat) with the REAL Solidity contracts:
  1. start a fresh chain and deploy the three contracts
  2. run federated learning where every round is committed on-chain; one hospital attacks
  3. rebuild the whole history from the chain's own event log and run the 5-check auditor
  4. tamper with a stored model and show the audit catch it, then restore it
  5. attack the contracts (non-admin, double submit, bad weights, banned hospital) and show the reverts
  6. write demo_output/dashboard.html, a self-contained visual summary of all of the above
"""
from __future__ import annotations

import argparse
import io
import json
import re
import subprocess
import sys
import time
import webbrowser
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import numpy as np

from medchain.attacks.attacks import select_malicious
from medchain.audit.verifier import ChainAuditor
from medchain.data.datasets import load_dataset
from medchain.data.partition import partition
from medchain.fl.client import NumpyClient
from medchain.fl.local_trainer import MLPConfig, evaluate, init_state
from medchain.fl.reputation import ReputationConfig
from medchain.fl.server import FederatedServer, SimulationConfig
from medchain.privacy.dp import DPConfig
from medchain.utils.seed import client_seed, set_global_seed

BOLD, DIM, GREEN, RED, CYAN, RESET = "\033[1m", "\033[2m", "\033[92m", "\033[91m", "\033[96m", "\033[0m"
ARGS = None


def say(msg="", color=""):
    print(f"{color}{msg}{RESET}", flush=True)


def stage(n, title):
    say(f"\n=== STAGE {n}: {title} ===", BOLD + CYAN)
    if ARGS.pause:
        input(f"{DIM}(press Enter to continue){RESET}")


def revert_reason(exc) -> str:
    m = re.search(r"reason string '([^']+)'", str(exc)) or re.search(r"reverted:? ?(.*)", str(exc))
    return (m.group(1) if m else str(exc))[:120].strip()


def start_node():
    from web3 import Web3
    w3 = Web3(Web3.HTTPProvider("http://127.0.0.1:8545"))
    if w3.is_connected():
        say("A chain is already running on port 8545; reusing it (the demo adds to it).", DIM)
        return None
    log = open(ROOT / "demo_output" / "hardhat_node.log", "w")
    proc = subprocess.Popen(["npx", "hardhat", "node"], cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
    for _ in range(60):
        if w3.is_connected():
            return proc
        time.sleep(1)
    proc.terminate()
    raise RuntimeError("could not start a local chain (is Node installed and `npm install` done?)")


def main():
    global ARGS
    ap = argparse.ArgumentParser()
    ap.add_argument("--pause", action="store_true")
    ap.add_argument("--rounds", type=int, default=8)
    ap.add_argument("--no-open", action="store_true")
    ARGS = ap.parse_args()
    out = ROOT / "demo_output"
    out.mkdir(exist_ok=True)
    import os
    os.chdir(ROOT)

    stage(1, "Start a fresh blockchain and deploy the 3 smart contracts")
    node = start_node()
    try:
        r = subprocess.run(["npx", "hardhat", "run", "scripts/deploy.js", "--network", "localhost"],
                           cwd=ROOT, capture_output=True, text=True)
        if r.returncode != 0:
            raise RuntimeError("deploy failed:\n" + r.stderr[-800:])
        addresses = json.loads((ROOT / "artifacts/deploy/addresses.json").read_text())
        for k in ("ParticipantRegistry", "FLOrchestrator", "IncentiveToken"):
            say(f"  {k:20s} {addresses[k]}", GREEN)
        run_demo(out, addresses)
    finally:
        if node is not None:
            node.terminate()
            say("\nLocal chain stopped.", DIM)


def run_demo(out: Path, addresses: dict):
    set_global_seed(0)
    ds = load_dataset("synthetic", num_classes=4, dim=30, n=3000, separation=1.1, noise=1.6, seed=0)
    parts = partition(ds.y_train, 10, strategy="dirichlet", alpha=0.5, seed=0)
    ids = sorted(parts.keys())
    attackers = select_malicious(ids, 0.3, seed=0)
    mlp = MLPConfig(input_dim=ds.input_dim, num_classes=ds.num_classes, hidden_dim=32, lr=0.1,
                    batch_size=32, local_epochs=2, seed=0)
    clients = [NumpyClient(cid, ds.X_train[idx], ds.y_train[idx], mlp, is_malicious=(cid in attackers),
                           seed=client_seed(0, cid)) for cid, idx in sorted(parts.items())]
    attack_from = 0
    cfg = SimulationConfig(
        num_rounds=ARGS.rounds, aggregator="reputation", reputation=ReputationConfig(beta=0.7),
        dp=DPConfig(enabled=False), attack_name="sign_flip", malicious=list(attackers),
        attack_start_round=attack_from, stake_per_participant=40, slash_amount=10, seed=0,
        results_dir=str(out / "work"), chain_backend="web3",
        chain_kwargs={"rpc_url": "http://127.0.0.1:8545", "addresses_path": "artifacts/deploy/addresses.json",
                      "artifacts_dir": "artifacts/contracts", "admin_index": 0})

    stage(2, f"Federated training: 10 hospitals, {ARGS.rounds} rounds, every step is a blockchain transaction")
    say(f"  {', '.join(attackers)} (30% of hospitals) send poisoned, sign-flipped updates from round {attack_from}.", DIM)
    server = FederatedServer(clients, init_state(mlp), cfg,
                             evaluate_fn=lambda s: evaluate(s, ds.X_test, ds.y_test))
    chain = server.chain
    thresholds = []
    for i in range(cfg.num_rounds):
        server.run_round(i)
        thresholds.append(server.ledger.current_threshold())
        m = server.metrics[-1]
        say(f"  round {i}: accuracy {m.accuracy:.3f} | hospitals rejected this round: {m.num_rejected}", GREEN if not m.num_rejected else RED)
    gas = chain.gas_summary()
    say(f"  total transactions sent: {int(gas['_TOTAL']['calls'])}, total gas: {int(gas['_TOTAL']['total_gas']):,}", CYAN)

    stage(3, "Independent audit: rebuild history from the chain's event log only")
    rounds = chain.rounds
    hist = [{"round": h.round_index, "score": h.score, "reputation_after": h.reputation_after}
            for h in server.ledger.history]
    auditor = ChainAuditor(chain, server.store)
    report = auditor.verify(reputation_history=hist, beta=cfg.reputation.beta)
    last = max(rounds)
    lineage_ok = bool(chain.orchestrator.functions.verifyLineage(last).call())
    say(f"  contract.verifyLineage({last}) = {lineage_ok}", GREEN if lineage_ok else RED)
    say(f"  audit result: {'PASS' if report.passed else 'FAIL'} "
        f"({report.rounds_checked} rounds, {report.artifacts_verified} stored models re-hashed)",
        GREEN if report.passed else RED)

    stage(4, "Tamper with a stored model (off-chain file) and re-run the audit")
    tamper_round = min(3, last)
    cid = rounds[tamper_round].global_model_cid
    path = server.store.root / cid
    original = path.read_bytes()
    st = server.store.get_state(cid)
    k0 = sorted(st)[0]
    st[k0] = (st[k0] + 0.01).astype(np.float32)
    buf = io.BytesIO()
    np.savez_compressed(buf, **{k: np.asarray(v, np.float32) for k, v in st.items()})
    path.write_bytes(buf.getvalue())
    say(f"  changed one weight array in the stored model of round {tamper_round} by +0.01", RED)
    bad = auditor.verify(reputation_history=hist, beta=cfg.reputation.beta)
    bad_msgs = [f"{f.check} round {f.round_index}: {f.message}" for f in bad.findings if f.severity == "error"]
    say(f"  audit result: {'PASS' if bad.passed else 'FAIL'}", GREEN if bad.passed else RED)
    for msg in bad_msgs:
        say(f"    {msg}", RED)
    path.write_bytes(original)
    restored = auditor.verify(reputation_history=hist, beta=cfg.reputation.beta)
    say(f"  after restoring the file: {'PASS' if restored.passed else 'FAIL'}", GREEN if restored.passed else RED)

    stage(5, "Attack the smart contracts directly")
    orch, w3 = chain.orchestrator, chain.w3
    admin = w3.eth.accounts[0]
    stranger = w3.eth.accounts[15]
    addr_of = {c: server._addr(c) for c in ids}
    honest = next(c for c in ids if c not in attackers and chain.is_active(addr_of[c]))
    banned = next((a for a in attackers if not chain.is_active(addr_of[a])), None)
    attempts = []

    def attempt(label, who, fn):
        try:
            fn.call({"from": who})
            attempts.append({"attack": label, "result": "ACCEPTED (unexpected)", "blocked": False})
            say(f"  {label}: ACCEPTED (unexpected)", RED)
        except Exception as e:  # noqa: BLE001
            reason = revert_reason(e)
            attempts.append({"attack": label, "result": f"REJECTED: {reason}", "blocked": True})
            say(f"  {label}: REJECTED -> '{reason}'", GREEN)

    attempt("A stranger tries to start a round", stranger, orch.functions.startRound(500, b"\x00" * 32))
    attempt("Admin tries to re-finalise an already finalised round (rewrite history)", admin,
            orch.functions.finalizeRound(0, b"\x11" * 32, "fake", [], []))
    chain.start_round(900, aggregator="demo", parent_hash="")
    chain.submit_update(900, addr_of[honest], "0x" + "22" * 32, "cid-demo", 100)
    attempt("A hospital submits twice in the same round (to double its weight)", addr_of[honest],
            orch.functions.submitUpdate(900, b"\x22" * 32, "cid-demo", 100))
    attempt("Aggregator finalises with weights that do not sum to 1", admin,
            orch.functions.finalizeRound(900, b"\x33" * 32, "cid-x", [addr_of[honest]], [5000]))
    attempt("Aggregator 'accepts' a hospital that never submitted", admin,
            orch.functions.finalizeRound(900, b"\x33" * 32, "cid-x",
                                         [addr_of[next(c for c in ids if c not in attackers and c != honest)]], [10000]))
    if banned:
        attempt(f"{banned} (stake burned, banned) tries to submit again", addr_of[banned],
                orch.functions.submitUpdate(900, b"\x44" * 32, "cid-evil", 100))

    # ---------------- dashboard data
    final_active = {c: chain.is_active(addr_of[c]) for c in ids}
    rep_series = {c: [round(h.reputation_after.get(c, float("nan")), 4) if c in h.reputation_after else None
                      for h in server.ledger.history] for c in ids}
    round_rows = []
    short = {v: k for k, v in addr_of.items()}
    for idx in sorted(rounds):
        r = rounds[idx]
        if r.finalized_block is None or idx >= 900:
            continue
        acc = [short[s.participant] for s in r.submissions if s.accepted]
        rej = [short[s.participant] for s in r.submissions if s.accepted is False]
        round_rows.append({"index": idx, "block": r.finalized_block, "hash": r.global_model_hash,
                           "parent": r.parent_hash, "cid": r.global_model_cid, "accepted": acc, "rejected": rej,
                           "weights": {short[s.participant]: s.weight_bps for s in r.submissions if s.accepted},
                           "accuracy": round(server.metrics[idx].accuracy, 4)})
    scoring = []
    for h in server.ledger.history:
        row = next((r for r in round_rows if r["index"] == h.round_index), None)
        acc = set(row["accepted"]) if row else set()
        scoring.append({"round": h.round_index, "cutoff": round(float(thresholds[h.round_index]), 4),
                        "hospitals": {c: {"cosine": round(float(h.raw_cosine[c]), 4), "ratio": round(float(h.norm_ratio[c]), 4),
                                          "score": round(float(h.score[c]), 4), "trust": round(float(h.reputation_after[c]), 4),
                                          "accepted": c in acc} for c in h.score}})
    data = {
        "scoring": scoring, "beta": cfg.reputation.beta, "alpha_cos": cfg.reputation.alpha_cos,
        "generated": datetime.now().strftime("%d %b %Y, %H:%M"),
        "chain": {"block_height": w3.eth.block_number, "chain_id": w3.eth.chain_id,
                  "transactions": int(gas["_TOTAL"]["calls"]), "contracts": {k: addresses[k] for k in
                  ("ParticipantRegistry", "FLOrchestrator", "IncentiveToken")}},
        "hospitals": [{"id": c, "address": addr_of[c], "samples": int(len(parts[c])), "attacker": c in attackers,
                       "active": final_active[c]} for c in ids],
        "attack_from_round": attack_from, "tamper_round": tamper_round,
        "rounds": round_rows, "reputation": rep_series,
        "gas": {k: {"calls": int(v["calls"]), "mean": round(v["mean_gas"])} for k, v in gas.items() if k != "_TOTAL"},
        "audit": {"passed": report.passed, "rounds_checked": report.rounds_checked,
                  "artifacts_verified": report.artifacts_verified, "lineage_ok": lineage_ok,
                  "tampered": {"passed": bad.passed, "messages": bad_msgs}, "restored_passed": restored.passed},
        "attempts": attempts,
    }
    (out / "demo_data.json").write_text(json.dumps(data, indent=2, default=str))
    tpl = (ROOT / "demo" / "dashboard_template.html").read_text(encoding="utf8")
    html = tpl.replace("/*__DATA__*/null", json.dumps(data, default=str))
    (out / "dashboard.html").write_text(html, encoding="utf8")

    stage(6, "Visual dashboard")
    say(f"  written: {out / 'dashboard.html'}", GREEN)
    if not ARGS.no_open:
        webbrowser.open((out / "dashboard.html").as_uri())


if __name__ == "__main__":
    main()
