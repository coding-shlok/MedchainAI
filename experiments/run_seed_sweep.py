#!/usr/bin/env python3
"""Multi-seed version of the attack sweep: mean and sample std over seeds.

    python experiments/run_seed_sweep.py --out results/sweep_seeds --seeds 0 1 2 3 4

Unlike run_attack_sweep.py (one seed), the seed here also changes the synthetic
dataset, the Dirichlet partition, which clients are malicious, and every client's
initialisation, so the spread reflects real run-to-run variation.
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

from run_attack_sweep import AGGREGATORS, run_cell
from medchain.data.datasets import load_dataset
from medchain.data.partition import partition
from medchain.utils.seed import set_global_seed

CELLS = [("none", 0.0)] + [(a, f) for a in ("sign_flip", "inner_product", "colluding", "reputation_aware")
                           for f in (0.3, 0.4)]
METRICS = ["final_accuracy", "final_macro_f1", "detect_precision", "detect_recall", "detect_f1"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="results/sweep_seeds")
    ap.add_argument("--seeds", type=int, nargs="+", default=[0, 1, 2, 3, 4])
    ap.add_argument("--rounds", type=int, default=30)
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="seedsweep_")

    raw_rows = []
    for seed in args.seeds:
        set_global_seed(seed)
        ds = load_dataset("synthetic", num_classes=4, dim=30, n=3000, separation=1.1, noise=1.6, seed=seed)
        parts = partition(ds.y_train, 10, strategy="dirichlet", alpha=0.5, seed=seed)
        for attack, frac in CELLS:
            for agg in AGGREGATORS:
                row = run_cell(ds, parts, agg, attack, frac, seed, args.rounds, tmp)
                row["seed"] = seed
                raw_rows.append(row)
        print(f"seed {seed} done")

    fields = ["seed", "aggregator", "attack", "malicious_fraction", *METRICS, "mean_fp"]
    with open(out / "results_raw.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows([{k: r.get(k, "") for k in fields} for r in raw_rows])

    def agg_stat(vals):
        vals = [float(v) for v in vals if v != ""]
        if not vals:
            return "", ""
        return st.mean(vals), (st.stdev(vals) if len(vals) > 1 else 0.0)

    with open(out / "results_summary.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["attack", "malicious_fraction", "aggregator", "n_seeds"] +
                   [f"{m}_{s}" for m in METRICS for s in ("mean", "std")])
        for attack, frac in CELLS:
            for agg in AGGREGATORS:
                rs = [r for r in raw_rows if r["attack"] == attack and r["malicious_fraction"] == frac and r["aggregator"] == agg]
                line = [attack, frac, agg, len(rs)]
                for m in METRICS:
                    mu, sd = agg_stat([r[m] for r in rs])
                    line += [f"{mu:.4f}" if mu != "" else "", f"{sd:.4f}" if sd != "" else ""]
                w.writerow(line)
    print("written:", out / "results_summary.csv")


if __name__ == "__main__":
    main()
