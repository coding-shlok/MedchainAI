# Response to reviewers (MedChain AI, ICAIN-2026)

## Reviewer 1
1. **Novelty vs. blockchain-FL, trust scoring.** New "Novelty" paragraph in Section 1 and a 2024-2025 related-work paragraph in Section 2 (refs [31]-[34]). Three differences: cross-round robust trust score with a cohort-relative threshold; independent auditor with five checks; measured gas and documented failure cases.
2. **Partitioning, non-IID, preprocessing, hospital setup.** Section 3.2 now states the Dirichlet(0.5) procedure, disjoint shards, held-out set, single-machine simulation, 224 px resize, augmentations and ImageNet normalisation (Table 1 and Fig. 1 unchanged).
3. **Trust score, detection, thresholds.** Section 4.3 gives Eqs. (1)-(6) in the equation editor, the flagging/slashing rule and the rationale for kappa=2, alpha=0.7, k=1.5, tau_min=0.15, beta; it also derives how many rounds an attacker needs (4 for a fresh attacker; 6 or 9 for a late one at beta=0.7/0.8).
4. **Federated vs centralized gap (67% sensitivity).** Section 6.1: sensitivity at fixed specificity (federated 77.3/70.0/61.6/47.2% vs centralized 93.4/89.3/85.5/76.1% at 80/85/90/95% specificity), Brier score, confidence, loss; plausible causes listed and flagged as not isolated.
5. **Poisoning experiments.** Section 6.4: coverage of 5 attack strategies x 4 malicious fractions x 7 aggregators (182 cells) with accuracy and detection recall/precision per attack. Attack timing was only checked in a small run (Section 7.2) and label-flip/backdoor attacks are not in the reported grid; both are stated as limitations. Full grid CSV is released with the code.
6. **Blockchain evaluation, clinical validation, privacy.** Section 6.5: scalability (gas per round = 218,312 + 187,778 N, labelled as a linear extrapolation from measured gas), smart-contract security (not audited; trusted-admin risk), deployment feasibility. Section 7.3: clinical validation pathway and privacy/regulation.

## Reviewer 2
1. Figures regenerated at 300 dpi (1890-2130 px wide).
2. All tables are native Word tables.
3. All equations are Word equation-editor objects (Eqs. 1-6).
4. Four 2024-2025 references added and cited ([31]-[34]).
5. Contributions are bulleted in Section 1.
6. Paper is 12 pages (Appendix A grid moved to the released CSV).
7. New Section 8, "Societal Benefit and Practical Impact".
