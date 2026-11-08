#!/usr/bin/env python3
"""Attack timing and extra attack strategies, 7 aggregators, 5 seeds (synthetic benchmark).

    python experiments/run_extended_sweep.py --out results/sweep_extended
"""
from __future__ import annotations

import argparse, csv, statistics as st, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from run_attack_sweep import AGGREGATORS
from medchain.attacks.attacks import select_malicious
from medchain.data.datasets import load_dataset
from medchain.data.partition import partition
from medchain.fl.client import NumpyClient
from medchain.fl.local_trainer import MLPConfig, evaluate, init_state
from medchain.fl.reputation import ReputationConfig
from medchain.fl.server import FederatedServer, SimulationConfig
from medchain.privacy.dp import DPConfig
from medchain.utils.seed import client_seed, set_global_seed

DATA_ATTACKS = {"label_flip"}
# (label, attack name, fraction, start round, params)
CELLS = [(f"sign_flip 30%, start r{s}", "sign_flip", 0.3, s, {}) for s in (0, 5, 10, 15)] + \
        [("label_flip 30%", "label_flip", 0.3, 0, {"mode": "cyclic", "fraction": 1.0}),
         ("label_flip 40%", "label_flip", 0.4, 0, {"mode": "cyclic", "fraction": 1.0}),
         ("gaussian_noise 30%", "gaussian_noise", 0.3, 0, {"sigma": 1.0}),
         ("gaussian_noise 40%", "gaussian_noise", 0.4, 0, {"sigma": 1.0})]


def run(ds, parts, agg, name, frac, start, params, seed, rounds, tmp):
    mal = select_malicious(sorted(parts.keys()), frac, seed=seed)
    mlp = MLPConfig(input_dim=ds.input_dim, num_classes=ds.num_classes, hidden_dim=32, lr=0.1,
                    batch_size=32, local_epochs=2, seed=seed)
    data_attack = name if name in DATA_ATTACKS else None
    clients = [NumpyClient(cid, ds.X_train[idx], ds.y_train[idx], mlp, is_malicious=(cid in mal),
                           data_attack=data_attack, attack_params=params if data_attack else None,
                           seed=client_seed(seed, cid)) for cid, idx in sorted(parts.items())]
    kw = {"num_byzantine": max(1, len(mal))} if agg in ("krum", "multikrum") else {}
    sim = SimulationConfig(num_rounds=rounds, aggregator=agg, aggregator_kwargs=kw,
                           reputation=ReputationConfig(beta=0.7), dp=DPConfig(enabled=False),
                           attack_name=name, attack_params=(params if not data_attack else {}),
                           attack_start_round=start, malicious=mal, seed=seed,
                           results_dir=str(Path(tmp) / f"{agg}_{name}_{frac}_{start}"))
    srv = FederatedServer(clients, init_state(mlp), sim, evaluate_fn=lambda s: evaluate(s, ds.X_test, ds.y_test))
    srv.run(verbose=False)
    det = srv.ledger.cumulative_detection_metrics(mal)
    return {"acc": srv.metrics[-1].accuracy, "prec": det["precision"], "rec": det["recall"]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="results/sweep_extended")
    ap.add_argument("--seeds", type=int, nargs="+", default=[0, 1, 2, 3, 4])
    ap.add_argument("--rounds", type=int, default=30)
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="extsweep_")
    rows = []
    for seed in a.seeds:
        set_global_seed(seed)
        ds = load_dataset("synthetic", num_classes=4, dim=30, n=3000, separation=1.1, noise=1.6, seed=seed)
        parts = partition(ds.y_train, 10, strategy="dirichlet", alpha=0.5, seed=seed)
        for label, name, frac, start, params in CELLS:
            for agg in AGGREGATORS:
                r = run(ds, parts, agg, name, frac, start, params, seed, a.rounds, tmp)
                rows.append({"seed": seed, "cell": label, "aggregator": agg, **r})
        print("seed", seed, "done", flush=True)
    with open(out / "results_raw.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    summ = []
    for label, *_ in CELLS:
        d = {"cell": label}
        for agg in AGGREGATORS:
            v = [r["acc"] for r in rows if r["cell"] == label and r["aggregator"] == agg]
            d[agg] = f"{100*st.mean(v):.1f} ± {100*st.stdev(v):.1f}"
        pv = [r["prec"] for r in rows if r["cell"] == label and r["aggregator"] == "reputation"]
        rv = [r["rec"] for r in rows if r["cell"] == label and r["aggregator"] == "reputation"]
        d["rep_prec"] = f"{st.mean(pv):.2f}"; d["rep_rec"] = f"{st.mean(rv):.2f}"
        summ.append(d); print(d)
    with open(out / "results_summary.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(summ[0])); w.writeheader(); w.writerows(summ)


if __name__ == "__main__":
    main()
