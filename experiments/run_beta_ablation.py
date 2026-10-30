#!/usr/bin/env python3
"""Reputation-weighted rule: sensitivity of detection to the EMA memory beta.

    python experiments/run_beta_ablation.py --out results/sweep_beta
"""
from __future__ import annotations

import argparse
import csv
import statistics as st
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from run_attack_sweep import run_cell
from medchain.data.datasets import load_dataset
from medchain.data.partition import partition
from medchain.utils.seed import set_global_seed

CELLS = [("none", 0.0), ("sign_flip", 0.3)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="results/sweep_beta")
    ap.add_argument("--seeds", type=int, nargs="+", default=[0, 1, 2, 3, 4])
    ap.add_argument("--betas", type=float, nargs="+", default=[0.7, 0.8, 0.9])
    ap.add_argument("--rounds", type=int, default=30)
    args = ap.parse_args()
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="betaabl_")
    rows = []
    for seed in args.seeds:
        set_global_seed(seed)
        ds = load_dataset("synthetic", num_classes=4, dim=30, n=3000, separation=1.1, noise=1.6, seed=seed)
        parts = partition(ds.y_train, 10, strategy="dirichlet", alpha=0.5, seed=seed)
        for beta in args.betas:
            for attack, frac in CELLS:
                r = run_cell(ds, parts, "reputation", attack, frac, seed, args.rounds, tmp, beta=beta)
                r.update(seed=seed, beta=beta); rows.append(r)
        print("seed", seed, "done", flush=True)
    fields = ["seed", "beta", "attack", "malicious_fraction", "final_accuracy", "detect_precision",
              "detect_recall", "detect_f1", "mean_fp"]
    with open(out / "results_raw.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields); w.writeheader()
        w.writerows([{k: r.get(k, "") for k in fields} for r in rows])
    summ = []
    for beta in args.betas:
        for attack, frac in CELLS:
            sel = [r for r in rows if r["beta"] == beta and r["attack"] == attack]
            d = {"beta": beta, "attack": attack}
            for m in ["final_accuracy", "detect_precision", "detect_recall", "mean_fp"]:
                v = [float(r[m]) for r in sel if r[m] != ""]
                if v:
                    d[m] = f"{st.mean(v):.3f} ± {st.stdev(v):.3f}"
            summ.append(d); print(d)
    with open(out / "results_summary.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["beta", "attack", "final_accuracy", "detect_precision", "detect_recall", "mean_fp"])
        w.writeheader(); w.writerows(summ)


if __name__ == "__main__":
    main()
