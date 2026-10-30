#!/usr/bin/env python3
"""Clinical metrics for the binary malignant-vs-benign runs, from saved predictions.

    PYTHONPATH=src python experiments/eval_clinical.py \
        --run federated=results/isic2019_binary_rerun \
        --run centralized=results/centralized_binary

Reads val_probs.npy / val_labels.npy from each run directory (class 1 = malignant)
and reports accuracy, sensitivity, specificity, precision, macro-F1, ROC-AUC and the
confusion matrix at the argmax operating point, plus sensitivity at 90% specificity,
each with a 95% bootstrap confidence interval over the held-out images.
Writes results/clinical_metrics.json (used by the paper build).
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np


def roc_auc(y, score):
    order = np.argsort(score, kind="mergesort")
    ranks = np.empty(len(score))
    s = score[order]
    i = 0
    while i < len(s):
        j = i
        while j + 1 < len(s) and s[j + 1] == s[i]:
            j += 1
        ranks[order[i:j + 1]] = (i + j) / 2.0 + 1.0
        i = j + 1
    n1 = int(y.sum()); n0 = len(y) - n1
    return float((ranks[y == 1].sum() - n1 * (n1 + 1) / 2.0) / (n1 * n0))


def sens_at_spec(y, score, spec=0.90):
    thr = np.quantile(score[y == 0], spec)
    return float((score[y == 1] > thr).mean())


def point_metrics(y, p1):
    pred = (p1 >= 0.5).astype(int)
    tp = int(((pred == 1) & (y == 1)).sum()); tn = int(((pred == 0) & (y == 0)).sum())
    fp = int(((pred == 1) & (y == 0)).sum()); fn = int(((pred == 0) & (y == 1)).sum())
    acc = (tp + tn) / len(y)
    sens = tp / (tp + fn) if tp + fn else 0.0
    spec = tn / (tn + fp) if tn + fp else 0.0
    prec = tp / (tp + fp) if tp + fp else 0.0
    f1_m = 2 * prec * sens / (prec + sens) if prec + sens else 0.0
    f1_b = 2 * spec * (tn / (tn + fn) if tn + fn else 0.0) / (spec + (tn / (tn + fn) if tn + fn else 0.0)) \
        if spec + (tn / (tn + fn) if tn + fn else 0.0) else 0.0
    return {"accuracy": acc, "sensitivity": sens, "specificity": spec, "precision": prec,
            "macro_f1": (f1_m + f1_b) / 2.0, "auc": roc_auc(y, p1), "sens_at_90spec": sens_at_spec(y, p1),
            "confusion": {"tp": tp, "tn": tn, "fp": fp, "fn": fn}}


def evaluate(run_dir, boot=1000, seed=0):
    d = Path(run_dir)
    probs = np.load(d / "val_probs.npy"); y = np.load(d / "val_labels.npy").astype(int)
    p1 = probs[:, 1]
    res = point_metrics(y, p1)
    rng = np.random.default_rng(seed)
    keys = ["accuracy", "sensitivity", "specificity", "macro_f1", "auc", "sens_at_90spec"]
    draws = {k: [] for k in keys}
    for _ in range(boot):
        idx = rng.integers(0, len(y), len(y))
        if y[idx].sum() in (0, len(idx)):
            continue
        m = point_metrics(y[idx], p1[idx])
        for k in keys:
            draws[k].append(m[k])
    res["ci95"] = {k: [float(np.percentile(v, 2.5)), float(np.percentile(v, 97.5))] for k, v in draws.items()}
    res["n_val"] = int(len(y)); res["n_malignant"] = int(y.sum())
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", action="append", required=True, help="name=results_dir")
    ap.add_argument("--out", default="results/clinical_metrics.json")
    args = ap.parse_args()
    out = {"runs": {}}
    for spec in args.run:
        name, path = spec.split("=", 1)
        out["runs"][name] = evaluate(path)
        r = out["runs"][name]
        print(f"{name:12s} acc {r['accuracy']:.3f} sens {r['sensitivity']:.3f} spec {r['specificity']:.3f} "
              f"AUC {r['auc']:.3f} macroF1 {r['macro_f1']:.3f} sens@90spec {r['sens_at_90spec']:.3f}")
    pct = lambda v: f"{100 * v:.1f}%"
    fed = out["runs"].get("federated"); cen = out["runs"].get("centralized")
    if fed:
        out["placeholders"] = {"ACC": pct(fed["accuracy"]), "SENS": pct(fed["sensitivity"]),
                               "AUC": f"{fed['auc']:.3f}", "CACC": pct(cen["accuracy"]) if cen else "n/a"}
    Path(args.out).write_text(json.dumps(out, indent=2))
    print("written", args.out)


if __name__ == "__main__":
    main()
