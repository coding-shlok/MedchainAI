# Paper Outline

Working title: **Reputation-Weighted Byzantine-Robust Federated Learning for
Medical Imaging: A Blockchain-Anchored Framework Unifying Poisoning Defence,
Privacy-Aware Incentives, and Auditable Provenance**

(Shorten for submission -- this is a claim inventory, not the final title.)

## The core argument (write this paragraph first, everything else supports it)

Federated learning lets hospitals collaborate without sharing raw data, but a
federation with no consequences for bad behaviour is not trustworthy, and a
federation with no record of what happened is not auditable. We argue these
are not three separate problems (defence, incentives, audit) bolted together,
but one problem with one mechanism: a **reputation score, maintained across
rounds and anchored on-chain**, that simultaneously (a) downweights and
excludes poisoned updates, (b) sets the reward each hospital earns, and (c)
*is itself* the audit trail a regulator can replay. We characterize this
mechanism honestly, including where it fails: against a defence-aware
adversary operating within a similarity budget, and under differential
privacy noise strong enough to compress the reputation signal below the
detection threshold. That second finding -- the quantified point at which
privacy and defence trade off against each other -- is the paper's central
empirical contribution.

## Section map

1. **Introduction** (`sections/01_introduction.md`)
   - Motivation: multi-hospital collaboration, HIPAA/GDPR constraint on
     centralization.
   - The gap: FL alone has no consequences; blockchain alone has no learning
     signal; work combining them has, per our reading, not unified defence +
     incentive + audit under one mechanism (cite the systematic-review
     finding on trust/provenance gaps from the original proposal doc).
   - Contribution list (map 1:1 to code):
     1. Reputation-weighted robust aggregation (`fl/aggregation.py`,
        `fl/reputation.py`)
     2. On-chain enforcement of weight conservation and hash-linked
        provenance (`contracts/FLOrchestrator.sol`)
     3. Independent 5-check audit protocol (`audit/verifier.py`)
     4. Quantified privacy/detection trade-off under client-level DP
        (Table 4)
     5. Evaluation against a defence-aware adversary, not just naive attacks
        (`attacks.reputation_aware_attack`)

2. **Related work** (`sections/02_related_work.md`)
   - FL robustness: FedAvg, Krum/Multi-Krum, trimmed mean, median -- cite
     originals, these are your baselines (`aggregation.py` docstring has the
     citation list).
   - FL + blockchain: prior systems and their trust/provenance gaps.
   - FL + DP: client-level vs. example-level distinction; state which prior
     work uses which, since the two are not comparable.
   - Position statement: what's novel is the mechanism unification and the
     honest characterization of its DP interaction, not any single piece in
     isolation.

3. **Threat model** (`sections/03_threat_model.md`)
   - Import directly from `docs/THREAT_MODEL.md` -- actors, in-scope /
     out-of-scope, privacy unit of analysis. Do not let this drift from the
     code; if you change the threat model, change the doc and the code
     together.

4. **System design** (`sections/04_system_design.md`)
   - Architecture diagram (source the figure from `docs/ARCHITECTURE.md`'s
     data-flow section).
   - Reputation mechanism in detail: scoring function, geometric-mean
     combination (and WHY -- the additive-score bug is worth a sentence:
     "an earlier additive formulation allowed magnitude plausibility to mask
     directional attacks, achieving 0.00 detection recall against sign-flip
     attacks in development; we adopt a geometric mean so either signal can
     independently veto acceptance"), cohort-relative thresholding and why
     (convergence drift argument from `reputation.py`'s
     `current_threshold` docstring).
   - Smart contract design: what's on-chain (digests, CIDs, reputation bps,
     stakes) vs. off-chain (weights), and why (gas cost argument).
   - Incentive design: reputation x volume, and why neither alone suffices.

5. **Experimental setup** (`sections/05_experimental_setup.md`)
   - Dataset(s): ISIC 2019 primary, MedMNIST dev-tier, optionally ChestX-ray14
     for generalization. State the patient-split limitation on ISIC 2019
     explicitly (see `data/datasets.py` docstring).
   - Non-IID partitioning: Dirichlet with alpha in {1.0, 0.5, 0.1}, report
     earth-mover skew alongside alpha.
   - Attack suite: table listing each attack, which space it acts in
     (update/data), and which prior work it's drawn from.
   - Baselines: FedAvg, Median, Trimmed-Mean, Krum, Multi-Krum, Norm-Clip --
     cite originals, confirm your implementations match (this is what
     `aggregation.py`'s "do not improve the baselines" comment protects).
   - Metrics: accuracy, macro-F1 (ISIC's imbalance makes macro-F1 the
     honest headline metric, not accuracy), detection precision/recall/F1,
     rounds-to-detect, backdoor ASR, gas cost, communication cost.

6. **Results** (`sections/06_results.md`)
   - Table 1: non-IID sensitivity, no attack (the control).
   - Table 2: detection P/R/F1 by attack type -- THE main results table.
     Report every cell, including reputation's losses.
   - Table 3: rounds-to-detect under delayed defection -- the
     cross-round-vs-single-round differentiator.
   - Table 4: privacy/detection trade-off -- the headline figure. State the
     epsilon crossover point as a specific number in the text, not just the
     plot.
   - Table 5: relative vs. absolute threshold ablation.
   - Table 6: on-chain gas cost -- the deployability argument.
   - Table 7: audit integrity checks (5/5, point to test suite).
   - Figure: backdoor ASR vs. main-task accuracy over rounds, showing the
     "metrics don't reveal it, only provenance does" argument concretely.

7. **Discussion / limitations** (`sections/07_discussion.md`)
   - Be as honest here as the code comments are. Specifically address:
     - The defence-aware attacker at high budget -- where exactly does
       detection fail, and is that failure graceful (accuracy still
       reasonable) or catastrophic?
     - Secure aggregation vs. reputation visibility conflict -- state this
       is unresolved, not solved.
     - Sybil cost is stake-dependent, not detection-dependent -- the
       reputation mechanism does nothing against a well-funded Sybil farm.
     - Simulation vs. deployment gap: `secure_agg.py`'s simplifications
       (no Shamir sharing, no real key agreement), the RDP accountant's
       reporting-only status (cross-check against Opacus for camera-ready).
     - The label-skew/poisoning confound at high Dirichlet skew.
   - Future work: reconciling secure aggregation with reputation (ZK proofs
     of update well-formedness), generating the Python/Solidity integrity
     checks from one spec instead of maintaining both by hand, BFT-style
     handling of aggregator+hospital collusion.

8. **Conclusion** (`sections/08_conclusion.md`)
   - Restate the core argument. Restate the epsilon crossover number. Do not
     introduce new claims here.

## Tables/figures inventory (cross-reference with docs/EXPERIMENT_MATRIX.md)

| # | Content | Source script | Source file |
|---|---|---|---|
| 1 | Non-IID sensitivity, no attack | `run_simulation.py` sweep | `results/table1/*` |
| 2 | Detection P/R/F1 by attack x aggregator | `run_attack_sweep.py` | `results/sweep_attacks/results.csv` |
| 3 | Rounds-to-detect, delayed defection | `run_simulation.py` sweep | `results/table3/*/detection.json` |
| 4 | Privacy/detection trade-off | `run_dp_sweep.py` | `results/sweep_dp/dp_tradeoff.csv` |
| 5 | Threshold mode ablation | `run_simulation.py` sweep | `results/table5/*` |
| 6 | Gas cost | Hardhat + `Web3Chain.gas_summary()` | `results/*/gas.json` |
| 7 | Audit integrity (5/5) | pytest + Hardhat test suites | `tests/test_chain_and_audit.py`, `test/orchestrator.test.js` |

## Target venues (from the original proposal)

IEEE Journal of Biomedical and Health Informatics; IEEE/ACM Transactions on
Computational Biology and Bioinformatics; workshops at the ML+Blockchain or
ML+Healthcare intersection (e.g. ML4H). Check each venue's current page
limit and reformat the section lengths above accordingly before drafting
full prose.
