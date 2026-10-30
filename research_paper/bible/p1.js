const { h1, h2, h3, p, b, n, code, pb, callout, table, qa } = require("./lib");
const o = [];

o.push(h1("Part 0: Read This First"));
o.push(p("This document is your single reference for the MedChain AI project on your CV. Every number in it was read from the repository (`results/*/metrics.json`, the paper, the config files, and a fresh test run on this laptop). Where something is **not** done, not verified, or inconsistent, it says so, because an interviewer who finds a gap you did not mention will trust nothing else you say."));
o.push(callout("Golden rule:", "Say what the project is, what it measured, and what it did not measure, in that order. Overclaiming is the only way to lose this interview. Every limitation in this document is a prepared, calm answer."));

o.push(h2("0.1 The 30-second pitch"));
o.push(p("\"MedChain AI is a federated learning system where several hospitals jointly train a skin-cancer classifier without sharing patient images. It adds two things on top of plain federated learning: a reputation score that tracks each hospital across rounds to catch poisoned updates, and a blockchain ledger, written in Solidity and tested on Hardhat, that records every round so an independent auditor can verify nothing was tampered with. On ISIC 2019, 25,331 dermoscopy images split across five simulated hospitals, it reached 80.6% accuracy on malignant versus benign, and the contracts cost about 188,000 gas per update submission.\""));

o.push(h2("0.2 The 3-minute pitch (problem, idea, proof, honesty)"));
o.push(n("**Problem.** Hospitals cannot pool skin-lesion images because of privacy law, and no single hospital has enough rare-class cases. Federated learning moves the model to the data instead. But it creates two trust problems: one hospital can send a bad update (by accident or on purpose) and damage the shared model, and nobody can check that the server aggregated honestly."));
o.push(n("**Idea.** Judge each hospital by its behaviour over time, not in one round (a reputation score updated every round as an exponential moving average). Record every round's hashes on a hash-linked ledger, and let an independent auditor replay five integrity checks from the public log alone."));
o.push(n("**Proof.** Real images (ISIC 2019, non-IID Dirichlet split over five hospitals): 80.6% accuracy and 0.778 macro-F1 for the binary task, 71.5% accuracy for the 8-class task. Poisoning: on a controlled synthetic benchmark with 3 of 10 clients flipping signs, every attacker was flagged in its first round. Blockchain: seven Hardhat tests pass and gas is measured from real transaction receipts, not estimated."));
o.push(n("**Honesty.** The attack defence was validated on a synthetic benchmark, not yet on real images. Differential privacy is implemented but was switched off for the image results. The chain is a local Hardhat testbed, not a public testnet. The ViT backbone run is not finished. Those are the next experiments."));

o.push(h2("0.3 How to use this document"));
o.push(b("**Night before:** read Parts 0, 1, 3 and 5 (about 40 minutes). Memorise the numbers cheat sheet in Section 5.2."));
o.push(b("**An hour before:** skim Part 6 aloud. Answer each hard question out loud before reading the answer."));
o.push(b("**If asked about a file:** Part 7 has every file, why it exists, and what the code means."));
o.push(pb());

// ======================= PART 1
o.push(h1("Part 1: What the Project Actually Is"));
o.push(h2("1.1 One-paragraph definition"));
o.push(p("MedChain AI is a research prototype of a blockchain-anchored federated learning framework for skin-lesion malignancy classification. It has four cooperating layers: (1) a federated learning core that trains an image classifier across simulated hospitals; (2) a defence layer made of Byzantine-robust aggregation rules, a cross-round reputation mechanism, and client-level differential privacy; (3) a blockchain layer of three Solidity smart contracts that record round provenance, enforce integrity rules, handle staking and slashing, and pay rewards; and (4) an independent auditor that replays the public log to verify five integrity properties. A paper, test suites, and experiment configs accompany the code."));

o.push(h2("1.2 The problem, step by step"));
o.push(b("**Skin cancer detection needs data.** Deep networks for melanoma need thousands of labelled dermoscopy images, and rare classes (dermatofibroma, vascular lesions) have very few cases per hospital."));
o.push(b("**Data cannot move.** Medical images are protected (HIPAA in the US, GDPR in Europe, DPDP Act in India). Anonymising images is unreliable, so pooling is usually not allowed."));
o.push(b("**Federated learning (FL)** sends the model to each hospital, trains locally, and sends back only weight updates. The server averages them (FedAvg, McMahan et al., 2017)."));
o.push(b("**New problem 1: poisoning.** One participant can send a corrupted update. Plain averaging has no defence. Existing defences (Krum, median, trimmed mean) look at one round at a time and cannot tell an attacker from an honest hospital with an unusual case mix."));
o.push(b("**New problem 2: trust in the server.** Hospitals cannot verify the server aggregated their updates correctly, did not drop anyone, or did not rewrite history afterwards."));
o.push(b("**New problem 3: incentives.** Why should a hospital contribute good data? Rewards need to depend on honest behaviour and real contribution."));

o.push(h2("1.3 The four layers and how they connect"));
o.push(table(["Layer", "What it does", "Where in the code"], [
  ["Federated learning core", "Partition data, local training, delta computation, aggregation, global model update", "src/medchain/fl/, data/, models/"],
  ["Defence", "Attack library for testing; robust aggregators; reputation; DP clip-and-noise", "attacks/, fl/aggregation.py, fl/reputation.py, privacy/"],
  ["Blockchain", "Hash-linked round history, staking, slashing, rewards; mock chain for speed, web3 client for the real thing", "contracts/*.sol, chain/mock_chain.py, chain/client.py"],
  ["Audit", "Replays the public log and content store, runs checks C1 to C5", "audit/verifier.py"],
], [20, 50, 30]));

o.push(h2("1.4 One federated round, in order"));
o.push(p("The paper describes a nine-step protocol (Fig. 1 draws it as eight boxes; the code's `run_round` has a few more sub-steps, such as reputation mirrored on-chain and slashing). In plain order:"));
o.push(n("**Cohort.** Pick active participants (those not slashed out)."));
o.push(n("**Local training.** Each hospital starts from the current global model and trains on its own images, then the server takes the difference (the delta)."));
o.push(n("**Attack hook (evaluation only).** For chosen malicious clients, corrupt the delta (sign-flip, scaling, noise, and so on). Data-space attacks like label-flip are applied earlier, in the client's data."));
o.push(n("**Differential privacy.** Clip each delta to a fixed L2 norm, then add Gaussian noise (when enabled)."));
o.push(n("**Commit on-chain.** Hash the update, store it off-chain by content ID, and submit the hash and ID in a transaction."));
o.push(n("**Reputation scoring.** Compare each delta to the cohort's coordinate-wise median, update each client's reputation (EMA), mirror it on-chain."));
o.push(n("**Aggregation.** Combine accepted updates (reputation times sample count weighting; clients below threshold are excluded)."));
o.push(n("**Finalize.** Write the new model hash, accepted and rejected lists, and weights (must sum to 1) on-chain. Slash clients with sustained low reputation."));
o.push(n("**Rewards.** Mint tokens in proportion to reputation times data volume."));

o.push(h2("1.5 What exists and what does not (be exact)"));
o.push(table(["Component", "Status", "Evidence"], [
  ["FL protocol (NumPy tier)", "Implemented, tested", "35 pytest tests pass; demo runs in seconds"],
  ["Real-image FL (PyTorch tier)", "Implemented, run", "results/isic2019_binary, isic2019, isic2019_v2"],
  ["Reputation mechanism", "Implemented, tested on synthetic benchmark", "results/attack_sign_flip; tests/test_reputation.py"],
  ["Reputation on real images under attack", "NOT done", "All real-image configs have attack: none"],
  ["Differential privacy", "Implemented and unit-tested; OFF in image results", "dp: enabled: false in image configs"],
  ["DP sweep (epsilon vs detection)", "Script exists; result tables NOT produced", "results/sweep_dp does not exist"],
  ["Attack sweep (all aggregators x attacks)", "DONE on the synthetic benchmark: 182-cell grid and a 5-seed comparison; NOT on real images", "results/sweep_attacks/results.csv, results/sweep_seeds/results_summary.csv, paper Table IV and Appendix A"],
  ["Solidity contracts", "Implemented, compiled, 7 Hardhat tests pass", "npx hardhat test"],
  ["Live chain run of FL loop", "Done for a 5-round synthetic run on local Hardhat", "configs/experiments/baseline_web3.yaml (re-run and verified)"],
  ["Real-image runs on the real chain", "NOT done (they use the mock chain)", "Paper limitation section"],
  ["Public or private multi-node testnet", "NOT done", "Paper limitation section"],
  ["ViT-B/16 converged result", "NOT done (20-round run: 80.1%; 50-round config prepared)", "No results directory for ViT"],
  ["Secure aggregation", "Simplified demo only", "privacy/secure_agg.py docstring says so"],
], [34, 33, 33]));
o.push(callout("Important:", "The attack sweep has now been run on the synthetic benchmark (single-seed grid of 182 cells, plus a 5-seed comparison; paper Table IV and Appendix A). Its honest message: no aggregation rule is uniformly best, Krum is worst, and the reputation-weighted rule is NOT more accurate than FedAvg or norm-clipped FedAvg; its value is detection. The privacy-versus-detection sweep (`run_dp_sweep.py`) has still not been run. Section 3.5 has the numbers and the framing."));
o.push(pb());

// ======================= PART 2
o.push(h1("Part 2: Everything We Used, Everything We Did Not, and Why"));
o.push(p("For each choice: what it is, why it was made, and what the trade-off is. Interviewers ask \"why X instead of Y\", so each entry names an alternative."));

o.push(h2("2.1 Data choices"));
o.push(h3("ISIC 2019 (25,331 images, 8 classes)"));
o.push(p("**Why:** it is the largest public, standardised dermoscopy benchmark with real class imbalance (melanoma and nevus dominate; dermofibroma and vascular lesions are rare). Imbalance matters here because a poisoning attack that suppresses a minority class causes clinical harm (missed cancers) that raw accuracy would hide. **Alternatives:** HAM10000 (10,015 images, smaller; actually a subset of ISIC 2019), MedMNIST (28x28, too low-resolution to be meaningful for dermoscopy, used only as a cheap dev tier), ISIC 2020 (binary only). **Limitation:** no patient identifiers, so the split is patient-agnostic and can inflate accuracy."));
o.push(h3("Binary framing: malignant = melanoma + BCC + SCC"));
o.push(p("**Why:** it matches the clinical question (is this a cancer?), it is better balanced (about 67% benign, 33% malignant), and it is a standard way of reporting dermoscopy models. **Judgment call:** actinic keratosis (AK) is precancerous; it is grouped as benign, and that choice is stated in the code and paper. Different groupings give different numbers, so the binary and 8-class results must never be called an improvement of each other."));
o.push(h3("80/20 random split: 20,265 train, 5,066 held-out"));
o.push(p("**Why:** simple and standard. **Weakness:** patient-agnostic. **What to say:** \"The dataset ships no reliable patient ID, so lesions from one patient can fall on both sides. That can inflate held-out accuracy somewhat. A patient-level split or an external test set such as another site's data is the right fix.\""));
o.push(h3("Dirichlet(alpha = 0.5) partition across 5 hospitals"));
o.push(p("**Why:** it is the standard non-IID benchmark in the FL literature. Each hospital draws its class proportions from a Dirichlet distribution; smaller alpha means more skew. alpha = 0.5 gives meaningful but not pathological skew. **What it produced (Table I):** hospital_00 has 3,799 images (85% benign), hospital_01 only 166, hospital_02 has 9,073 and is 58% malignant, hospital_03 has 1,136 and is 99% benign, hospital_04 has 6,091. That spread of both size and class mix is the stress test. **Why 5 hospitals:** small enough to run on one laptop, large enough to have a median and a minority. **Weakness:** five is few for a median-based defence; at high attacker fractions the median itself is captured."));

o.push(h2("2.2 Model choices"));
o.push(table(["Choice", "Why", "Alternative and trade-off"], [
  ["Transfer learning (ImageNet-pretrained)", "Medical datasets are small; pretrained features converge in far fewer rounds and rounds are expensive in FL", "Training from scratch needs far more data and rounds"],
  ["EfficientNet-B0 (headline binary model)", "Small (about 5M parameters), strong on transfer learning, fits on a laptop (Apple MPS)", "ResNet-50 is bigger (config exists, no result); ViT-B/16 is larger and needs more rounds"],
  ["ResNet-18 (8-class model)", "Light, a standard baseline, fast per round", "Lower capacity than newer nets"],
  ["ViT-B/16 (prepared, not finished)", "Transformers are strong on imaging with enough training; a natural comparison", "20-round run reached 80.1% (below EfficientNet-B0); a 50-round tuned run is configured but has no result yet"],
  ["Input 224x224", "Native size of the pretrained backbones", "Higher resolution helps dermoscopy detail but costs compute"],
  ["Adam, lr 1e-4, weight decay 1e-4", "Established during the 8-class diagnostics: Adam with class-balanced loss beat plain SGD on this imbalanced data", "SGD+momentum can generalise better with tuning; not tuned here"],
  ["Class-balanced cross-entropy (balanced_loss: true)", "Inverse-frequency weights computed from each client's own counts, so no cross-client information is shared; follows the spirit of Cui et al. (2019)", "Focal loss, oversampling"],
  ["Weighted sampler OFF", "The centralized diagnostic showed it trades raw accuracy for macro-F1; accuracy was the target at the time", "Turning it on raises macro-F1 at the cost of accuracy"],
  ["Cosine learning-rate decay across rounds", "Run 1 plateaued flat at 70 to 72 percent from round 7; a flat curve suggests constant learning rate, not a data ceiling", "Constant LR (simpler), step decay"],
  ["Local epochs = 1, batch 32, grad clip 5.0", "One local epoch limits client drift under non-IID data; clipping keeps local steps stable. Local gradient clipping is NOT the same as DP clipping", "More local epochs speed up rounds but increase drift"],
  ["GroupNorm option; buffers excluded from shared state", "BatchNorm running statistics leak the client's input distribution; excluding them is the privacy-preferring choice", "Including BN stats helps non-IID accuracy. Both are defensible; stating which one you used is mandatory"],
], [27, 40, 33]));

o.push(h2("2.3 Federated algorithm choices"));
o.push(b("**FedAvg as the base (McMahan et al., 2017).** Standard; every other rule is a variation."));
o.push(b("**Seven aggregation rules implemented:** FedAvg, coordinate-wise median, trimmed mean, Krum, Multi-Krum, norm-clipped FedAvg, and our reputation-weighted rule. All share one signature so they swap by name. Each baseline follows its cited definition exactly; improving a baseline would make the comparison unfair."));
o.push(b("**Not used: FedProx, SCAFFOLD, FedNova** (algorithms for client drift under non-IID data). The project targets trust, not drift correction. They could be combined with reputation as future work, and you should say so if asked why not."));
o.push(b("**Server-side aggregation is synchronous.** All selected clients finish before aggregation; asynchronous FL is out of scope."));

o.push(h2("2.4 The reputation mechanism: every piece and why"));
o.push(code("score_i = s_cos_i ^ a  *  s_mag_i ^ (1 - a)        (a = alpha_cos = 0.7)\nR_i  <-  clip( beta * R_i + (1 - beta) * score_i , 0, 1 )   (beta = 0.8, R_i starts at 0.5)"));
o.push(table(["Piece", "What it is", "Why this and not something else"], [
  ["Reference = coordinate-wise median of the cohort", "Each update is compared against the median update", "The mean can be dragged anywhere by one attacker. The median has a 50% breakdown point per coordinate"],
  ["s_cos: cosine to reference, passed through robust z-score and sigmoid", "Direction agreement, standardised with median and MAD (1.4826 x MAD)", "Mean and standard deviation are themselves influenced by the attacker. Standardising inside the cohort also cancels uniform drops, for example from DP noise"],
  ["s_mag: exp(-|log(norm ratio)|)", "Penalises norms far from the median norm, in log space", "10 times too big and 10 times too small are penalised equally; catches scaling attacks"],
  ["Geometric mean (product of powers), not a weighted sum", "Either signal alone can veto an update", "A weighted sum has a floor of (1-a) x s_mag. A sign-flip attacker keeps a normal-looking norm, so s_mag is near 1, and it was never detected: measured detection recall was 0.00. This bug was found and fixed and is now a regression test"],
  ["EMA with beta = 0.8", "Reputation remembers about the last 5 rounds", "Single-round rules are blind to history. Higher beta averages out noise but reacts more slowly. The trade-off is slow to condemn and slow to forgive"],
  ["Relative threshold: median(R) minus 1.5 x scaled MAD(R), floored at 0.15", "Cutoff moves with the cohort", "As the model converges, honest updates become small and noisy, so cosine similarity for everyone collapses (measured: honest cosine fell from about 0.83 at round 0 to about 0.16 by round 14). A fixed cutoff then catches nobody early or everybody late. Relative cutoff asks: is this client an outlier among its peers now?"],
  ["Cold start R = 0.5", "New participants start in the middle", "Neither trusted nor condemned; matches the on-chain constant 5000 basis points"],
  ["Reward share = reputation x sample count", "Normalised across accepted clients", "Reputation alone pays a one-image client like a 10,000-image one; volume alone pays fabricated samples"],
], [28, 30, 42]));
o.push(callout("Known limitation to volunteer:", "At high attacker fractions the median itself is captured and the relative threshold degrades. Also, because reputation smooths over time, a suppressed reputation can recover once an attack's relative signal fades near convergence. That is exactly what you see in the sign-flip run: attackers flagged in round 0, but final-round snapshot detection is zero."));

o.push(h2("2.5 Differential privacy: what, why, what not"));
o.push(b("**Client-level DP:** clip each client's whole flattened update to L2 norm C, add Gaussian noise with standard deviation z x C, once per client per round. Order matters: clip first, then noise; reversing breaks the guarantee."));
o.push(b("**RDP accountant** (Mironov) composes the privacy cost over rounds and converts to an (epsilon, delta) pair; a binary search finds the noise multiplier for a target epsilon (for example 1, 3, 10)."));
o.push(b("**Why client-level, not per-example DP-SGD:** the adversary of concern is the aggregator asking how much did hospital H contribute; and per-example DP-SGD needs per-sample gradients, which is infeasible for these networks on a laptop. Client-level and example-level epsilon are not comparable numbers."));
o.push(b("**Order in the pipeline:** DP noise is applied BEFORE reputation scoring. In deployment the aggregator sees only privatised updates. Scoring before noising would inflate detection numbers into a claim that cannot be deployed. The code says not to reorder this to improve tables."));
o.push(b("**Not used:** Opacus (the standard library; the code recommends cross-checking against it before submission), per-example DP, local DP."));
o.push(b("**Status:** implemented and unit-tested (clip bounds the norm, epsilon is monotone in noise and rounds). Disabled in all image results. The epsilon-versus-detection sweep, the planned headline experiment, has not been run."));

o.push(h2("2.6 Blockchain choices"));
o.push(table(["Choice", "Why", "Alternative and trade-off"], [
  ["Solidity 0.8.24 on Ethereum Virtual Machine, Hardhat testbed", "Most widely understood smart-contract stack; gas is a precise, standard cost metric; Hardhat gives local EVM, tests, and gas reports", "Hyperledger Fabric (permissioned, no gas, chaincode in Go) fits consortia but has no comparable cost metric; public testnets add latency and faucet needs"],
  ["Only hashes and content IDs on-chain, weights off-chain", "Storing a ResNet-50 on-chain would cost on the order of 10^9 gas per round. Cost independent of model size", "On-chain weights are infeasible; fully off-chain loses tamper evidence"],
  ["Content-addressed store (IPFS-style CID = sha256-based)", "Same payload gives the same ID, so hash on-chain pins exact content", "Real IPFS supported with automatic fallback to a local store"],
  ["Three contracts: Registry, Orchestrator, Token", "Separation of concerns: membership and stake; round lifecycle and lineage; rewards", "A single contract is simpler but mixes responsibilities"],
  ["Reputation stored as integer basis points (0 to 10000)", "Solidity has no floats; mock chain uses the same quantisation so no surprise at deployment", "Fixed-point libraries"],
  ["Stake and slashing", "The only thing that makes new identities costly; without it any reputation scheme is defeated by re-registering", "Identity verification by a trusted authority"],
  ["Mock chain with identical method names", "200-round sweeps in seconds; semantic parity kept by tests", "Always running a real node is slow and noisy"],
  ["Permissioned-style design (admin starts rounds and finalizes)", "Hospital consortium setting; a known aggregator", "Fully decentralised aggregation is future work"],
], [27, 40, 33]));
o.push(p("**What the contracts enforce on-chain (and the Hardhat tests prove):** one submission per participant per round; only active (staked) participants can submit; accepted weights must sum to about 1 (within 50 basis points); an accepted address must have actually submitted; rounds are hash-linked by parent hash and `verifyLineage` returns false the moment a link is broken; rewards for a round can be paid only once (guards against double-minting after a retry or reorg)."));

o.push(h2("2.7 The auditor and its five checks"));
o.push(table(["Check", "Question it answers", "Caught by"], [
  ["C1 Hash integrity", "Does each stored artifact still hash to what was committed?", "Tampered model file"],
  ["C2 Lineage continuity", "Does each round's parent hash equal the previous round's model hash?", "Rewritten history"],
  ["C3 Submission validity", "Was every accepted client a real submitter inside the round's open window?", "Accepting a non-submitter"],
  ["C4 Weight conservation", "Do accepted weights sum to 1 within tolerance?", "Silent under- or over-weighting"],
  ["C5 Reputation replay", "Does recomputing the EMA from logged scores reproduce the recorded reputations?", "Favouritism"],
], [22, 48, 30]));
o.push(p("Design rule: the auditor reads only the public event log and the content store, never the orchestrator's live memory. That is what makes it independent. A corrupted artifact is reported as a finding; it does not crash the audit."));

o.push(h2("2.8 Things deliberately NOT used, with the reason"));
o.push(table(["Not used", "Reason", "What you say"], [
  ["Public testnet (Sepolia) or Layer 2", "Time, faucet, and latency noise; local Hardhat gives deterministic gas", "Next step; gas numbers would be the same, latency would be new"],
  ["Hyperledger Fabric", "No gas metric; EVM tooling is more standard for cost analysis", "A valid alternative for a permissioned consortium"],
  ["Zero-knowledge proofs", "Out of scope for a prototype", "The right way to reconcile secure aggregation with reputation (prove update well-formed without revealing it); future work"],
  ["Full secure aggregation", "It hides individual updates, which reputation scoring needs. A tension, not a solved problem", "Pairwise-masking demo only; not claimed in the shipped system"],
  ["Opacus", "Not integrated", "Cross-checking the accountant against Opacus is listed as a to-do"],
  ["Patient-level split", "Dataset has no patient IDs", "Known limitation; would need patient metadata"],
  ["Multiple random seeds and confidence intervals", "Image runs: compute time, single seed 0. The synthetic comparison uses 5 seeds", "A limitation; accuracy differences below about 1 point should not be over-read (for example 80.1% versus 80.6%)"],
  ["External test set", "Only ISIC 2019 used", "Generalisation across sites is untested"],
  ["Grad-CAM or explainability in MedChain", "Not part of this project's scope", "Clinical deployment would need it"],
  ["Calibration, fairness by skin tone", "Not evaluated; ISIC is known to skew toward lighter skin", "Clinically important next steps"],
], [27, 38, 35]));

o.push(h2("2.9 What we checked and what we did not"));
o.push(h3("Checked (with evidence)"));
o.push(b("35 pytest tests pass: aggregation properties, reputation regressions, serialization and hash determinism, partitions, DP monotonicity, chain and auditor checks."));
o.push(b("7 Hardhat tests pass: registration, duplicate submission, weight sum, non-submitter, lineage with forged parent hash, slashed participant blocked, idempotent rewards."));
o.push(b("Gas measured from real receipts on Hardhat (see Section 3.4)."));
o.push(b("Full FL loop ran as real transactions on a local chain (5 rounds, synthetic data)."));
o.push(b("Two real bugs found and fixed, now permanent tests: additive scoring let sign-flip evade detection (recall 0.00); absolute threshold failed as cosine similarity decayed."));
o.push(b("Partition statistics reported per hospital, so skew is measured not assumed."));
o.push(b("A fresh run of the sign-flip config on this laptop reproduced the paper's Table III exactly (recall 1.0, precision 0.6, rounds to detect 0 for each attacker)."));
o.push(h3("Not checked"));
o.push(b("Any attack on the real-image pipeline; any DP-on image runs; DP versus detection trade-off."));
o.push(b("Head-to-head aggregator comparison on real images (it was run on the synthetic benchmark only)."));
o.push(b("Defence-aware attacker on real images (on the synthetic benchmark it evades detection: recall 0.00 at 30% malicious clients)."));
o.push(b("Multiple seeds; statistical significance; external test data; patient-level split."));
o.push(b("Multi-node or public-network deployment; contract security audit; adversarial aggregator collusion."));
o.push(b("Clinical validity of any kind: this is not a medical device and was never tested on real hospital data."));
module.exports = o;
