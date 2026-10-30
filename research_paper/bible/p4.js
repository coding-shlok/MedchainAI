const { h1, h2, h3, p, b, n, code, file, pb, callout, table } = require("./lib");
const o = [];
const F = (path, why, what, mean) => {
  o.push(file(path));
  o.push(p("**Why it exists:** " + why));
  o.push(p("**What it does:** " + what));
  if (mean) o.push(p("**What the code means / what to say:** " + mean));
};

o.push(h1("Part 7: Every File, Why It Exists, and What the Code Means"));
o.push(p("Organised by folder. Files are listed in the order you would explain the system. `__init__.py` files only mark Python packages and are empty or export names; they are not discussed further."));

o.push(h2("7.1 Repository root"));
F("README.md", "The front door of the repository. An interviewer reads this first.", "Project overview, key results, architecture, repository tree, quick start, hyperparameters, blockchain deployment instructions, citation block.", "Every number in it must match the paper and results JSON. It does; re-check before the interview if you change any run.");
F("LICENSE", "Open-source licence so others know how they may use the code.", "MIT licence, copyright to the five listed authors.", "MIT means anyone may use and modify the code with attribution.");
F("CONTRIBUTING.md", "Shows the repository is organised for collaboration.", "How to report issues, open pull requests, code style, tests, scope.", null);
F("GITHUB_SETUP.md", "Records how the repository was created and pushed.", "Step-by-step remote setup instructions.", "Internal helper; you can delete it if you prefer a cleaner repository.");
F("INTERVIEW_PREP.md and AUDIT_COMPLETE.md", "Earlier preparation notes and an audit log from the repository-hardening session.", "Pitch, numbers table, Q&A; claims-versus-evidence verification.", "These are superseded by this Bible. Consider removing them from the public repo so the repository does not look like interview scaffolding.");
F(".gitignore", "Keeps large or private files out of git.", "Ignores virtual environments, node_modules, Hardhat build output, .env, model weights, datasets.", "Note: it does not ignore `results/`, which is why results JSON is untracked rather than excluded; decide whether to commit it.");
F("Makefile", "One-word shortcuts for common tasks.", "install, test, contracts-test, chain-up (starts Hardhat node and deploys), demo, demo-isic-smoke, demo-isic, sweep-attacks, sweep-dp, clean.", "`make demo` is the zero-dependency check: it runs the whole protocol on synthetic data with numpy only.");
F("requirements.txt and requirements-dev.txt", "Reproducible Python environment, tiered to match the code.", "Core (numpy, pyyaml, pytest) is enough for the whole protocol. torch, torchvision, Pillow, pandas for real images; medmnist for the dev tier; web3 for the live chain; matplotlib for figures. The dev file adds black, ruff, mypy.", null);
F("package.json and hardhat.config.js", "Defines the Node toolchain for the contracts.", "Scripts: build, test, node, deploy:local, gas. Hardhat config: Solidity 0.8.24, optimizer 200 runs, gas reporter on.", "Gas reporting is on by default because measured gas is the first metric a systems reviewer asks for.");
F("pytest.ini", "Limits Python test discovery to `tests/`.", "Sets the path and file pattern.", "The JavaScript tests live in `test/` and run through Hardhat, not pytest.");

o.push(h2("7.2 src/medchain/fl: the federated learning core"));
F("fl/serialization.py", "Every hash the chain commits to comes from here, so it must be exactly reproducible by an auditor years later.", "Canonical byte encoding of a model (sorted keys, float32, little-endian, shape folded into the hash), `state_hash` and `vector_hash` (SHA-256), `flatten`/`unflatten`, `compute_delta`/`apply_delta`, `clip_to_norm`.", "`ENCODING_VERSION` exists because changing the encoding would silently invalidate every past audit trail. Folding shape into the hash stops two tensors with the same bytes but different shapes colliding. Flat vectors let every aggregator run plain vector maths regardless of architecture.");
F("fl/aggregation.py", "All aggregation rules in one place with one call signature, so experiments swap them by name.", "`fedavg`, `coordinate_median`, `trimmed_mean`, `krum`, `multi_krum`, `norm_clipped_fedavg`, and `reputation_weighted`, plus the `ClientUpdate`/`AggregationResult` types and `get_aggregator`.", "`reputation_weighted` weights by reputation times sample count and excludes clients under the threshold. If everyone is distrusted it falls back rather than returning a zero update (otherwise an attacker could halt training); that is tested. Baselines follow their papers exactly so the comparison is fair.");
F("fl/reputation.py", "The central mechanism of the paper.", "`cosine`, `robust_z`, `ReputationConfig` (beta 0.8, alpha_cos 0.7, initial 0.5, threshold 0.15, relative_k 1.5), and `ReputationLedger` with `score_round`, `update`, `current_threshold`, `trusted`, `reward_shares`, and detection metrics.", "Read it as: median update is the reference; score each client by direction (cosine, robust-standardised, sigmoid) and magnitude (log-ratio to median norm); combine as a geometric mean; EMA it into a running reputation; compare against a cutoff that moves with the cohort. Two comments in it record real bugs: additive scoring gave zero recall; an absolute threshold failed as cosine similarity decays.");
F("fl/server.py", "The orchestrator: ties data, clients, attacks, DP, chain, reputation, aggregation and audit into one round loop.", "`SimulationConfig` (one dataclass describes an experiment), `FederatedServer` with `run_round`, `run`, `save_results`.", "Key decisions: DP noise before scoring (deployable ordering); slashing only for sustained low reputation, not for a client simply not being picked (Krum-style rules pick few clients, and treating that as guilt would eject honest hospitals); a translation layer so the same code talks to the mock or real chain.");
F("fl/client.py", "The hospital side, with one interface for two tiers.", "`NumpyClient` (dependency-free), `TorchClient` (real training), `TorchConfig`, label-flip data wrapper.", "Data-space poisoning lives in the client because it must corrupt training data and let ordinary SGD produce the bad update; that is what makes it look like a legitimately skewed hospital. Backdoor is not implemented for images and raises an explicit error rather than giving meaningless numbers.");
F("fl/local_trainer.py", "A dependency-free MLP so the whole protocol is testable in a second without a GPU.", "Manual forward pass, backprop, SGD, and `evaluate` (accuracy, loss, macro-F1) plus a backdoor success-rate metric.", "Not used for any image result. It exists so continuous tests are fast and a reviewer can run the protocol with numpy alone.");

o.push(h2("7.3 src/medchain/attacks, privacy, data, models"));
F("attacks/attacks.py", "A defence is only credible against a range of attackers, including one who knows the defence.", "Update-space: `sign_flip`, `gaussian_noise`, `scaling_attack`, `inner_product_manipulation`. Data-space: `label_flip_map`/`apply_label_flip`, `apply_backdoor_patch`. Coordinated: `colluding_average` (Sybil bloc aimed at Krum). Adaptive: `reputation_aware_attack`. Plus `AttackConfig`, `select_malicious`.", "Taxonomy by where the attack acts. Data-space attacks produce statistically ordinary updates, so they are the hard case. The adaptive attack stays inside a similarity budget to avoid detection.");
F("privacy/dp.py", "Client-level differential privacy and its accounting.", "`DPConfig`, `privatize_update` (clip then noise), `compute_epsilon` (RDP accountant), `noise_multiplier_for_epsilon` (binary search).", "Order is clip then noise. Client-level, not per-example, and not comparable to Opacus epsilon.");
F("privacy/secure_agg.py", "Demonstrates pairwise-masking secure aggregation.", "`generate_masks`, `mask_updates`, `verify_cancellation`: masks cancel in the sum yet hide each update.", "Explicitly a demo: no dropout recovery, no key agreement. Documented tension with reputation, which needs individual updates.");
F("data/datasets.py", "Tiered datasets: free synthetic, cheap MedMNIST, real ISIC 2019.", "`load_synthetic`, `load_medmnist`, `isic2019_torch_datasets` (supports `binary` and `max_samples`), `isic_folder_torch_datasets` (a different Kaggle set), `MALIGNANT_CLASSES`, `load_dataset`.", "Docstrings record the caveats: patient-agnostic split, AK judgement call, UNK column dropped to avoid divide-by-zero in class weighting, and a warning never to mix up the two ISIC variants.");
F("data/partition.py", "Turns one dataset into simulated hospitals; skew is the biggest lever on results.", "`iid_partition`, `dirichlet_partition` (retries up to 100 times for a minimum size), `pathological_partition`, `quantity_skew_partition`, `natural_partition`, `partition_report`, `earth_mover_skew`.", "`partition_report.json` is saved with every run so skew is reported, not assumed. The module insists on an attacker-free, high-skew control to measure the false-positive cost.");
F("models/backbones.py", "The only module that imports torch directly; bridges real networks to the NumPy state-dict world.", "`build_model` (resnet18/50, densenet121, efficientnet_b0, vit_b_16, small CNN), `convert_bn_to_gn`, `get_state`/`set_state`, `pick_device` (CUDA, then Apple MPS, then CPU), `evaluate_torch`, `communication_cost_mb`.", "Keeps the rest of the code torch-free. The BatchNorm buffers decision is documented as a trade-off between privacy and non-IID accuracy.");

o.push(h2("7.4 src/medchain: chain, storage, audit, utils"));
F("chain/mock_chain.py", "A fast in-memory ledger that mirrors the Solidity contracts method for method.", "`MockChain` with register, set_reputation, slash, start_round, submit_update, finalize_round, mint_rewards, `model_lineage`, `gas_summary`; records events and illustrative gas.", "Reputation is stored as integer basis points so quantisation is visible in simulation. Parity with the contracts is enforced by tests, and the comment says: change one, change both.");
F("chain/client.py", "The same interface against the real contracts on a Hardhat node.", "`Web3Chain` sends real transactions, records measured `gasUsed` from receipts, rebuilds round records from on-chain events (`rounds` property, intentionally uncached).", "Not caching matters: an auditor reading a live chain must see the current state. Switching backends is one config flag (`chain_backend: web3`).");
F("storage/local_cas.py and storage/ipfs.py", "Off-chain storage of model payloads, addressed by content.", "`LocalCAS` stores compressed arrays under a content ID derived from the SHA-256 of the payload and can `verify`; `IPFSStore` uses a real IPFS daemon and falls back to `LocalCAS`.", "The chain only needs the digest and ID, so the backend can change without touching chain logic.");
F("audit/verifier.py", "The independent auditor that makes the 'verifiable' claim real.", "`ChainAuditor.verify` runs C1 to C5; `trace_model` returns a model's ancestry; `influence_by_participant` sums cumulative aggregation weight.", "It reads only the public log and the content store. A corrupted artifact becomes a finding instead of a crash.");
F("utils/seed.py and utils/config.py", "Reproducibility and config loading.", "`set_global_seed`, `client_seed` (per-client seeds derived by hashing so order does not matter); YAML to dataclass loader that ignores unknown keys.", "All randomness derives from one root seed (0). Reproducibility is why the sign-flip run replays identically.");

o.push(h2("7.5 contracts/ (Solidity 0.8.24)"));
F("contracts/ParticipantRegistry.sol", "Who may take part, how much they have at stake, and their reputation.", "`register` (payable, requires stake, cold-start reputation 5000 bps), `updateReputation`, `slash`, `isActive`, `count`.", "Stake is what makes a new identity costly. Reputation is a uint16 in basis points because Solidity has no floats.");
F("contracts/FLOrchestrator.sol", "Round lifecycle and tamper-evident provenance.", "`startRound`, `submitUpdate` (one per participant per round, active only), `finalizeRound` (weights must sum to about 10,000 bps; accepted must have submitted), getters, `verifyLineage`.", "Only hashes and CIDs are stored. Rounds link through `parentHash`; `verifyLineage` walks from round 0 and returns false at the first break. It is a view function; a very long chain would be better verified off-chain or incrementally.");
F("contracts/IncentiveToken.sol", "Reward minting.", "`distributeRewards(round, to[], amounts[])` restricted to the minter, with a `roundPaid` flag; `transfer`.", "Idempotent per round so a retry or reorg cannot double-mint. Documented limit: sample counts are self-reported.");
F("scripts/deploy.js", "Deploys all three contracts and saves their addresses.", "Writes `artifacts/deploy/addresses.json`, which `Web3Chain` reads.", "No addresses are hand-copied into Python.");
F("test/orchestrator.test.js", "Every integrity claim in the paper maps to a test here.", "Seven tests: cold start, duplicate submission, weight sum, non-submitter, forged lineage, slashed participant blocked, idempotent rewards.", "The header states the principle: a claim that cannot be tested here is too vague to publish.");

o.push(h2("7.6 experiments/"));
F("experiments/run_simulation.py", "Run one experiment on the NumPy tier from a YAML file.", "Loads data, partitions, picks malicious clients, runs the server, saves metrics, partition report, reputation, lineage and gas, prints detection metrics.", "`python experiments/run_simulation.py --config configs/experiments/attack_sign_flip.yaml` reproduces the detection table.");
F("experiments/run_simulation_torch.py", "The same pipeline on real images and real backbones.", "Builds `TorchClient`s, uses `evaluate_torch`, prints communication cost, saves results.", "A separate script so the NumPy path never imports torch. Docstring flags that backdoor and DP at ResNet scale are not benchmarked.");
F("experiments/run_attack_sweep.py", "Generates the aggregator x attack x malicious-fraction comparison.", "Runs the full grid to a CSV (`results/sweep_attacks/results.csv`, 182 cells, seed 0).", "Run on the synthetic benchmark; shown as paper Appendix A. No rule is uniformly best.");
F("experiments/run_seed_sweep.py", "A single seed cannot support a ranking, so this repeats the comparison over several seeds.", "Varies the dataset, partition, attacker choice and client initialisation per seed; writes `results_raw.csv` and `results_summary.csv` (mean and sample sd) for 9 attack cells x 7 rules.", "Run over 5 seeds in about 90 seconds; shown as paper Table IV. The headline: the reputation-weighted rule detects attackers (recall 1.00 at 30% sign-flip) but is not more accurate than FedAvg or norm-clipped FedAvg.");
F("experiments/run_dp_sweep.py", "Would generate the privacy versus detection trade-off.", "For target epsilons (including infinity) and several beta values, finds the noise multiplier and runs the simulation, writing `dp_tradeoff.csv`.", "Planned headline experiment; not yet run.");
F("experiments/train_centralized.py", "A diagnostic: train the backbone without federation.", "Cosine learning rate, class-balanced loss, optional weighted sampler; saves `history.json`.", "Not a tuned ceiling; see Section 3.6.");

o.push(h2("7.7 tests/ (35 pytest tests)"));
o.push(table(["File", "What it proves"], [
  ["test_aggregation.py", "FedAvg equals the weighted mean; median, trimmed mean and Multi-Krum reject outliers; Krum returns a real client's update; reputation rule excludes low-trust clients and never returns an empty update"],
  ["test_reputation.py", "Geometric combination regression; relative threshold regression; reward fairness (zero data gets zero reward); cold start matches the config; cumulative recall is never below snapshot recall"],
  ["test_serialization.py", "Hash determinism and key-order independence; sensitivity to any content change; flatten/unflatten round trip; delta invertibility; norm clipping only shrinks"],
  ["test_chain_and_audit.py", "Duplicate and inactive submissions rejected; auditor catches tampering (C1), forged parent (C2), weight violation (C4); influence accounting"],
  ["test_partition.py", "IID covers every sample once; low alpha is more skewed than high alpha; pathological cap respected"],
  ["test_privacy.py", "DP off is identity; clip then noise bounds norm; epsilon monotone in noise and rounds; secure-aggregation masks cancel"],
], [30, 70]));

o.push(h2("7.8 configs/experiments/ (every experiment)"));
o.push(table(["Config", "Purpose"], [
  ["baseline.yaml", "Synthetic sanity run: 10 clients, no attack, reputation aggregator. Seconds. First check that the pipeline works"],
  ["baseline_web3.yaml", "Same protocol against the real local Hardhat chain; 5 clients, 5 rounds; measures real gas"],
  ["attack_sign_flip.yaml", "30% sign-flip attackers on the synthetic benchmark; source of the paper's detection table"],
  ["attack_reputation_aware.yaml", "Defence-aware attacker (30%); designed to show where the defence breaks; results not produced"],
  ["dp_privacy_tradeoff.yaml", "Single-point config for the DP versus detection experiment (noise multiplier 1.0, sign-flip attack)"],
  ["isic2019.yaml / isic2019_v2.yaml", "8-class ResNet-18 on full ISIC 2019, 20 rounds / 30 rounds with cosine decay (v2 scored lower)"],
  ["isic2019_binary.yaml", "Headline run: binary malignant vs benign, EfficientNet-B0, 20 rounds"],
  ["isic2019_binary_resnet50.yaml / _smoke", "ResNet-50 on the binary task (full run not completed; smoke is a timing probe)"],
  ["isic2019_binary_vit_b16.yaml", "ViT-B/16, 50 rounds, higher lr and smaller batch; prepared, no final result"],
  ["isic2019_smoke.yaml / isic2019_binary_smoke.yaml", "300-image, 2 to 3 round correctness checks before long runs"],
  ["isic_skin9*.yaml", "A smaller 9-class Kaggle skin-lesion set (about 2.2k images): baseline, near-IID ceiling diagnostic, and smoke"],
  ["medmnist_debug.yaml / medmnist_dev.yaml", "28x28 PathMNIST dev tier to shake out bugs cheaply (low accuracy is expected and not a result)"],
], [34, 66]));

o.push(h2("7.9 docs/, paper/, research_paper/, results/"));
F("docs/ARCHITECTURE.md", "Explains why the layers are split as they are.", "Layer map, NumPy-only core rationale, mock/real chain parity, auditor narrowness, 12-step data flow, how to swap models.", "Good file to open when asked about design.");
F("docs/THREAT_MODEL.md", "States what the system defends against and what it does not.", "Actors and trust, in scope, explicitly out of scope, privacy unit, meaning of detection.", "Quote it: precise scope prevents a reviewer supplying a harsher one.");
F("docs/EXPERIMENT_MATRIX.md", "The run plan: which script produces which table.", "Tables 1 to 5: non-IID sensitivity, detection by attack, DP trade-off, attacker-fraction limits.", "Be honest that several of those tables are planned, not produced.");
F("docs/BUILD_PLAN.md", "A phased plan written for an AI coding assistant.", "Phase-by-phase tasks with done-conditions.", "It reveals AI-assisted development; consider whether you want it public (see Section 5.4).");
F("paper/ (OUTLINE.md and sections/)", "Early markdown drafts and claim inventory for the paper.", "Section drafts 01 to 08.", "Untracked, superseded by the Word paper.");
F("research_paper/ (gen_docx.js, gen_figures.py, gen_explainer.js, figures, docx)", "Reproducibly builds the paper and figures from code.", "`gen_docx.js` writes the IEEE-style manuscript; `gen_figures.py` draws four figures (pipeline, partition from real report values, reputation trajectory from `metrics.json`, chain architecture).", "Figures 2 and 3 are generated from real result files, not drawn by hand.");
F("results/<run>/", "Saved outputs of each run.", "`metrics.json` (per-round accuracy, F1, loss, reputations, rejections), `partition_report.json`, `reputation.json`, `lineage.json` (round hashes), `gas.json`, `detection.json` (attack runs), `history.json` (centralized).", "These are the evidence behind every claim. They are not currently committed to GitHub.");

o.push(h2("7.10 Walk-through of the five snippets you may be asked to read"));
o.push(h3("A. The reputation score (fl/reputation.py)"));
o.push(code("reference = median(deltas)                       # robust to attackers\ncos   = cosine(delta_i, reference)\ns_cos = sigmoid( robust_z(cos) / 2 )          # 0..1, relative to the cohort\ns_mag = exp(-abs(log(norm_i / median_norm)))  # 1 when typical size\nscore = s_cos**a * s_mag**(1-a)               # geometric mean, a = 0.7\nR_i   = clip(beta*R_i + (1-beta)*score, 0, 1) # EMA, beta = 0.8"));
o.push(h3("B. The weight check on-chain (contracts/FLOrchestrator.sol)"));
o.push(code("require(accepted.length == 0 || (total >= 9_950 && total <= 10_050), \"weights must sum to 1\");"));
o.push(p("Weights are in basis points (10,000 = 1.0). A 50 bps slack absorbs float-to-integer rounding. A dishonest aggregator cannot finalise a round with weights that do not sum to one."));
o.push(h3("C. Lineage verification"));
o.push(code("for i in 0..upTo: if !finalized return false; if i>0 && parentHash != prevModelHash return false; prev = modelHash"));
o.push(h3("D. Clip then noise (privacy/dp.py)"));
o.push(code("v = flatten(delta)\nv = v * min(1, C / ||v||)          # clip: bounds sensitivity\nv = v + Normal(0, (z*C)**2)        # noise: z = noise multiplier"));
o.push(h3("E. Canonical hash (fl/serialization.py)"));
o.push(p("Sort parameter names; for each tensor convert to float32 little-endian C-order; include the shape in what is hashed; prefix with the encoding version; SHA-256. Same model, same bytes, same hash, forever."));
o.push(pb());

o.push(h1("Appendix A: Commands to Demo and to Verify (all tested on this laptop)"));
o.push(code("cd /Users/pratikshah/Downloads/medchain-ai && source .venv/bin/activate"));
o.push(code("pytest -q                                   # 35 pass"));
o.push(code("npx hardhat test                            # 7 pass + gas table"));
o.push(code("PYTHONPATH=src python experiments/run_simulation.py --config configs/experiments/attack_sign_flip.yaml"));
o.push(p("Live chain (two terminals): terminal 1 `npx hardhat node`; terminal 2 `npm run deploy:local` then `PYTHONPATH=src python experiments/run_simulation.py --config configs/experiments/baseline_web3.yaml`. Stop the node with Ctrl+C. Do not retrain the image models live; show the saved `results/*/metrics.json`."));

o.push(h1("Appendix B: Glossary"));
o.push(table(["Term", "Meaning"], [
  ["Federated learning", "Training one model across many holders of data without moving the data"],
  ["Non-IID", "Clients' data distributions differ (here, class mix and size)"],
  ["Byzantine", "A participant that may behave arbitrarily or maliciously"],
  ["Poisoning", "Sending corrupted updates or training on corrupted data to damage the model"],
  ["Sign-flip", "Attack that negates the update"],
  ["Delta", "New local weights minus the global weights they started from"],
  ["Krum", "Aggregation rule that picks the update closest to its nearest neighbours"],
  ["MAD", "Median absolute deviation, a robust spread measure"],
  ["EMA", "Exponential moving average"],
  ["Differential privacy", "A mathematical bound on what an output reveals about any one participant"],
  ["RDP", "Rényi differential privacy, a tighter way to account privacy across many rounds"],
  ["Epsilon, delta", "Privacy loss parameters; smaller epsilon is stronger privacy"],
  ["Gas", "Unit of computation cost on the Ethereum Virtual Machine"],
  ["Basis points (bps)", "One hundredth of a percent; 10,000 bps = 1.0"],
  ["CID", "Content identifier: an address derived from the content's hash"],
  ["Slashing", "Burning a participant's stake as punishment"],
  ["Sybil", "One actor posing as many identities"],
  ["Macro-F1", "F1 averaged equally over classes"],
  ["MPS", "Apple's GPU backend for PyTorch on Macs"],
  ["Lineage", "The chain of parent hashes linking each round's model to the previous"],
], [28, 72]));
module.exports = o;
