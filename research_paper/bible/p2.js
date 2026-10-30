const { h1, h2, h3, p, b, n, code, pb, callout, table } = require("./lib");
const o = [];

o.push(h1("Part 3: Results, How We Got Them, and How They Compare"));
o.push(p("Every figure here comes from a `metrics.json`, `history.json` or `gas.json` in `results/`, or from the Hardhat gas report."));

o.push(h2("3.1 Master results table (everything measured)"));
o.push(table(["Run (results folder)", "Task and model", "Setup", "Accuracy", "Macro-F1"], [
  ["isic2019_binary", "Binary malignant/benign, EfficientNet-B0", "5 hospitals, 20 rounds, Dirichlet 0.5", "80.6%", "0.778"],
  ["isic2019", "8-class, ResNet-18", "5 hospitals, 20 rounds", "71.5%", "0.498"],
  ["isic2019_v2", "8-class, ResNet-18, cosine LR", "5 hospitals, 30 rounds", "70.4%", "0.463"],
  ["centralized_ceiling", "8-class, ResNet-18, no federation", "1 node, 15 epochs (peak 66.6% accuracy)", "64.5%", "0.664"],
  ["isic_skin9", "9-class on a small 2.2k-image Kaggle set, ResNet-18", "5 hospitals, 20 rounds", "51.7%", "0.467"],
  ["isic_skin9_ceiling", "same small set, near-IID", "3 clients, alpha 10, 15 rounds", "54.2%", "0.494"],
  ["baseline", "Synthetic 4-class, MLP, no attack", "10 clients, 30 rounds", "96.7%", "0.966"],
  ["attack_sign_flip", "Synthetic, 30% sign-flip attackers", "10 clients, 30 rounds, reputation", "96.2%", "0.961"],
  ["baseline_web3", "Synthetic, real local chain", "5 clients, 5 rounds", "95.3%", "0.953"],
  ["medmnist_dev", "PathMNIST 28x28, tiny MLP (dev only)", "10 clients, 20 rounds", "17.2%", "0.033"],
  ["ViT-B/16 (not in results/)", "Binary, ViT-B/16", "20-round run quoted in the paper", "80.1%", "n/a"],
], [20, 30, 24, 13, 13]));
o.push(callout("Know the odd ones:", "medmnist_dev (17%) is a failed development run: a tiny 32-unit MLP on flattened 28x28 images with lr 0.1. It exists only to shake out the pipeline and is not a result; if an interviewer opens that folder, say exactly that. isic2019_v2 scored lower than the first run, which is why it is reported as a refinement that did not help. ViT 80.1% is quoted from the paper; no result folder for it is in the repo."));

o.push(h2("3.2 How the headline number was achieved (the recipe)"));
o.push(n("Start from an ImageNet-pretrained EfficientNet-B0 with a 2-class head."));
o.push(n("Split ISIC 2019 80/20, then partition the 20,265 training images across 5 hospitals with Dirichlet(0.5), giving skewed sizes and class mixes."));
o.push(n("Each round: every hospital trains 1 local epoch (Adam, lr 1e-4, batch 32, class-balanced loss, gradient clip 5), cosine learning-rate decay over 20 rounds."));
o.push(n("Aggregate with the reputation-weighted rule (honest cohort, no attack, so effectively a reputation-weighted average)."));
o.push(n("Evaluate the global model on the 5,066 held-out images after every round; report round 20."));
o.push(p("**Why 80.6% is meaningful, and why it is not state of the art:** it is a federated model trained for only 20 rounds with one local epoch, on a laptop, under strong non-IID skew. Published centralized dermoscopy models trained for far longer on more compute reach higher figures; this project does not claim to beat them, and no published benchmark comparison was run. The point of the number is that the full pipeline works on real data, not that it sets a record."));

o.push(h2("3.3 Reading accuracy versus macro-F1"));
o.push(p("Binary: accuracy 80.6% but macro-F1 0.778. The gap means the minority class (malignant, about 33%) is still predicted worse than benign even with class-balanced loss. A model that always says benign would score about 67% accuracy and a macro-F1 of about 0.40, which is why macro-F1 is reported. 8-class: accuracy 71.5% with macro-F1 0.498 shows the rare classes (dermatofibroma, vascular lesions, SCC) are badly served, which is typical of ISIC 2019."));

o.push(h2("3.4 Blockchain results: measured gas"));
o.push(table(["Operation", "Avg gas", "Calls", "Min to max"], [
  ["ParticipantRegistry.register", "169,130", "21", "163,394 to 180,578"],
  ["ParticipantRegistry.slash", "34,663", "1", "n/a"],
  ["FLOrchestrator.startRound", "105,659", "7", "96,617 to 136,813"],
  ["FLOrchestrator.submitUpdate", "187,778", "7", "173,117 to 190,229"],
  ["FLOrchestrator.finalizeRound", "112,653", "3", "112,645 to 112,657"],
  ["IncentiveToken.distributeRewards", "121,797", "1", "n/a"],
  ["Deployment: FLOrchestrator / ParticipantRegistry / IncentiveToken", "1,116,419 / 745,592 / 489,097", "once", "each under 2% of a 60M block gas limit"],
], [44, 24, 10, 22]));
o.push(p("I re-ran `npx hardhat test` on this laptop: 7 passing, and the same gas table. Important distinction: the 20-round image runs used the mock chain, whose gas numbers are fixed illustrative constants (for example 94,000 for a submission); only the Hardhat table above is measured. The paper says this explicitly. The mock chain recorded 249 transactions over the 20-round binary run."));
o.push(p("**Scaling:** per-round cost is roughly (cohort size x submitUpdate) plus one start and one finalize, and does not depend on model size because weights are never on-chain. With 5 hospitals: about 5 x 188k + 106k + 113k, around 1.16 million gas per round. Do not convert to dollars; a permissioned consortium chain has no real gas market, so any fiat figure is illustrative."));

o.push(h2("3.5 Poisoning detection results and how to read them"));
o.push(table(["Metric", "Value", "Meaning"], [
  ["Rounds to first detection", "0, 0, 0", "All three attackers (hospital_05, 06, 09) flagged in their very first round"],
  ["Cumulative (ever flagged) recall", "1.00", "Every attacker was flagged at some point"],
  ["Cumulative precision", "0.60", "3 attackers caught, plus 2 honest hospitals flagged at some point: 3 of 5 flagged are real"],
  ["Cumulative F1", "0.75", "Harmonic mean of the two"],
  ["Final-round snapshot (P, R, F1)", "0, 0, 0", "By round 29 attackers' reputations drifted back above the threshold"],
  ["Final accuracy", "96.2%", "Model stayed healthy throughout"],
], [32, 14, 54]));
o.push(callout("Say this before they ask:", "\"In the seed-0 run recall is 1.0 and precision 0.6; over five seeds recall is 1.00 and precision 0.74 plus or minus 0.16, so honest hospitals are sometimes flagged. The final-round snapshot is zero because reputations recover as the attack signal fades. Cumulative is what an operator watching the rejection log would see; the snapshot is what the current round's gate would do. And I should add: in my five-seed comparison the reputation-weighted rule was not more accurate than FedAvg, so its value is detection, not accuracy.\""));
o.push(h3("Honest comparison against other defences: what exists and what does not"));
o.push(p("The code implements FedAvg, median, trimmed mean, Krum, Multi-Krum and norm-clipped FedAvg, and I ran every rule against every attack on the synthetic benchmark: a single-seed grid of 182 cells (`results/sweep_attacks/results.csv`, paper Appendix A) and a 5-seed comparison of eight attack cells (`results/sweep_seeds/results_summary.csv`, paper Table IV). What you can truthfully say about comparisons today:"));
o.push(b("**Measured:** federated versus centralized on the same backbone (Section 3.1); binary versus 8-class; EfficientNet-B0 versus ViT-B/16 at 20 rounds (80.6 versus 80.1); first versus second 8-class run; real chain versus mock chain gas."));
o.push(b("**Measured on the synthetic benchmark (5 seeds, final accuracy):** no rule is uniformly best. Norm-clipped FedAvg has the top mean in 4 of 8 attack cells, trimmed mean in 2, FedAvg in 1, median in 1, and the reputation-weighted rule in none. At 30% sign-flip: FedAvg 0.950 (sd 0.043), norm-clip 0.956, reputation 0.939 (0.045), Krum 0.787 (0.171). At 40% colluding: FedAvg 0.855 (0.097) versus reputation 0.642 (0.183). Most gaps are smaller than one standard deviation. Detection (reputation ledger): sign-flip 30% recall 1.00 precision 0.74; defence-aware attack recall 0.00 (it evades detection, but did little damage here)."));
o.push(b("**Not done:** comparison against published ISIC 2019 results, and against published robust-FL numbers."));
o.push(p("**How to talk about it:** \"I ran the comparison and the honest result is that on this synthetic benchmark the reputation score is a detector, not an accuracy booster. It flags attackers, with recall 1.0, but FedAvg and norm-clipped FedAvg are as accurate or better. I would not claim it beats Krum on accuracy; it clearly does beat Krum here, but so do the simpler rules.\""));
o.push(code("cd /Users/pratikshah/Downloads/medchain-ai && source .venv/bin/activate\nPYTHONPATH=src python experiments/run_seed_sweep.py --out results/sweep_seeds --seeds 0 1 2 3 4   # about 90 seconds"));
o.push(p("Both result sets are in `results/` and in the paper. If asked to reproduce, run the command above live: it takes about a minute and a half."));

o.push(h2("3.6 Federated versus centralized: a trap to prepare for"));
o.push(p("Federated 8-class accuracy (71.5%) is higher than the centralized diagnostic (64.5% final, 66.6% peak). That looks impossible, since centralized training is normally an upper bound. The reason: the two runs are not like-for-like. The centralized diagnostic used a weighted sampler, which the project's own notes say trades raw accuracy for macro-F1; its macro-F1 (0.664) is much higher than the federated run's (0.498). They sit at different operating points of the accuracy versus macro-F1 trade-off, trained for different durations (15 epochs versus 20 rounds), with different sampling. So the centralized run is not a tuned ceiling and the gap is not the cost of federation. Say exactly that, and say a proper ceiling would use identical hyperparameters and sampler."));

o.push(h2("3.7 What the numbers do and do not support"));
o.push(table(["You can say", "You cannot say"], [
  ["The full federated pipeline trains a working classifier on real ISIC 2019 data under non-IID skew (80.6% binary)", "It beats published ISIC models"],
  ["Reputation flags sign-flip attackers in round 0 on a controlled benchmark", "It works against attacks on real images, or against an adaptive attacker"],
  ["Contracts enforce integrity rules and cost about 188k gas per submission, independent of model size", "The system is production-ready, audited, or tested on a public network"],
  ["Auditor detects tampering, forged lineage and weight violations (tests)", "The system is secure against a colluding aggregator"],
  ["DP is implemented with an RDP accountant", "The system is differentially private as evaluated (it was off for the image results)"],
], [50, 50]));
o.push(pb());

// ======================= PART 4
o.push(h1("Part 4: Novelty"));
o.push(h2("4.1 The claim, stated carefully"));
o.push(p("None of the building blocks is new. FedAvg, Krum, median, trimmed mean, client-level DP, RDP accounting, secure aggregation, Solidity contracts and blockchain-FL ideas all exist. The contribution claimed in the paper is the **combination, evaluated end to end**, with the blockchain treated as a co-equal objective rather than an audit-log afterthought:"));
o.push(n("**Cross-round reputation as the Byzantine defence in a hospital setting.** The key observation: in a federation of hospitals, an honest site with a rare case mix produces a stable, consistent offset; an attacker produces an inconsistent or adversarial signal. Single-round rules cannot separate those two cases; integrating over rounds can."));
o.push(n("**A reputation signal designed with differential privacy in mind.** Within-cohort median/MAD standardisation cancels uniform DP-induced drops, and the order of operations (noise before scoring) is the deployable one. The planned epsilon-versus-detection sweep is the experiment that would quantify this, and it is not yet run."));
o.push(n("**Independent, minimal-trust auditability with measured cost.** Five concrete integrity checks (C1 to C5) replayed from the public log only, tied one-to-one to Hardhat tests, plus gas measured from real contracts. The on-chain/off-chain split keeps cost independent of model size."));
o.push(n("**A defence-aware adversary treated as the headline attacker** in the design (the attack library contains a reputation-aware attack and a colluding-Sybil attack aimed at Krum). On the synthetic benchmark it evades detection (reputation recall 0.00 at 30% malicious clients) while doing little damage to accuracy."));

o.push(h2("4.2 Closest prior work, and the difference"));
o.push(table(["Work", "What it does", "Difference"], [
  ["FoolsGold (Fung et al., 2018)", "Uses cross-round history of client update similarity to down-weight Sybils", "Opposite signal: it penalises clients that are too similar to each other; this project penalises clients that disagree with the cohort median, with an EMA and a relative threshold"],
  ["Krum (Blanchard et al., 2017), median and trimmed mean (Yin et al., 2018)", "Single-round robust aggregation", "Used here as baselines; no memory across rounds"],
  ["Blockchain-FL work (for example Nguyen et al., 2021; DeepChain, Weng et al., 2019)", "Use a ledger for auditability or incentives", "This project adds an independent five-check auditor, measured gas on real contracts, and ties ledger rules to the reputation defence"],
  ["Bonawitz et al., 2017 (secure aggregation)", "Hides individual updates", "In tension with reputation scoring; acknowledged, not solved"],
], [28, 32, 40]));
o.push(callout("Caution:", "I replaced the paper's original placeholder-style reference titles with real, verifiable papers during the APA conversion. Read every entry in the reference list yourself and be able to say one sentence about each cited paper. Never claim to be first at anything; say \"to the best of our reading\" and describe the combination."));

o.push(h2("4.3 What is not novel (say it first, it earns trust)"));
o.push(b("FedAvg, Krum, median, trimmed mean, norm clipping: standard baselines."));
o.push(b("Dirichlet partitioning: standard benchmark practice."));
o.push(b("Transfer learning on ISIC with ResNet, EfficientNet, ViT: standard."));
o.push(b("Hash-linked ledgers and staking: standard blockchain patterns."));
o.push(pb());

// ======================= PART 5
o.push(h1("Part 5: Things You Might Have Missed"));
o.push(h2("5.1 Inconsistencies a sharp reviewer can find (fix or be ready)"));
o.push(table(["Item", "Where", "What to do"], [
  ["Two author emails in the paper are placeholders (shakilashaikh@placeholder.com, deeptireddy@placeholder.com)", "Paper title block", "Replace with real emails before submission"],
  ["Git commit author is \"Pratik Shah\" while the paper's first author is Shlok Shah and the GitHub account is coding-shlok", "git log, paper", "Decide how you want that to read; be ready to explain who you are and which commits are yours. Commit authorship can be changed on future commits (git config user.name / user.email)"],
  ["Paper says \"nine-step protocol\"; Fig. 1 shows eight boxes; docs/ARCHITECTURE.md lists twelve sub-steps", "Paper, docs", "They describe the same flow at different granularity; say so"],
  ["reputation.py docstring mentions ReputationManager.sol, which does not exist (contracts are ParticipantRegistry, FLOrchestrator, IncentiveToken)", "src/medchain/fl/reputation.py", "Reputation is mirrored on-chain via ParticipantRegistry.updateReputation; fix the docstring"],
  ["docs say 34 Python and 6 JS tests; actual counts are 35 and 7", "docs, BUILD_PLAN", "Use 35 and 7"],
  ["isic2019_binary_vit_b16.yaml comment says ViT is \"state-of-the-art\" and \"best shot at breaking 90%\"", "config header", "Remove or soften; the 20-round ViT result was below EfficientNet-B0"],
  ["Mock-chain gas (94k per submit) differs from measured gas (188k)", "results/*/gas.json versus Table IV", "Mock numbers are illustrative constants; only Hardhat numbers are measured"],
  ["results/ folder and research_paper/gen_bible.js, paper/, requirements-dev.txt are not on GitHub", "git status", "Decide what to commit; results JSON files back your claims"],
], [42, 24, 34]));

o.push(h2("5.2 Numbers cheat sheet (memorise)"));
o.push(table(["Fact", "Number"], [
  ["Images / classes", "25,331 / 8 (binary: malignant = MEL, BCC, SCC)"],
  ["Split", "20,265 train / 5,066 held-out (80/20, patient-agnostic)"],
  ["Hospitals / partition", "5 / Dirichlet alpha = 0.5"],
  ["Smallest / largest hospital", "166 (hospital_01) / 9,073 (hospital_02)"],
  ["Most skewed hospital", "hospital_03: 98.9% benign. hospital_02 is 58% malignant"],
  ["Binary result (EfficientNet-B0, 20 rounds)", "80.6% accuracy, 0.778 macro-F1"],
  ["8-class result (ResNet-18, 20 rounds)", "71.5% accuracy, 0.498 macro-F1"],
  ["ViT-B/16, 20 rounds", "80.1% (not final; 50-round run configured)"],
  ["Sign-flip benchmark", "10 clients, 3 malicious (30%), 30 rounds"],
  ["Detection", "Round 0 for all; cumulative recall 1.0, precision 0.6, F1 0.75; final-round snapshot 0"],
  ["Reputation hyperparameters", "beta 0.8 (0.7 in the sign-flip config), alpha_cos 0.7, start 0.5, relative threshold k = 1.5, floor 0.15"],
  ["Tests", "35 pytest + 7 Hardhat, all passing"],
  ["submitUpdate / finalizeRound / startRound / register gas", "187,778 / 112,653 / 105,659 / 169,130"],
  ["Contract deployment gas", "FLOrchestrator 1,116,419; Registry 745,592; Token 489,097"],
  ["Solidity / Hardhat", "0.8.24, optimizer 200 runs / Hardhat 2.22"],
  ["Mock-chain transactions over the 20-round binary run", "249"],
], [45, 55]));

o.push(h2("5.3 Math you should be able to write on a whiteboard"));
o.push(b("FedAvg: w_new = sum_i (n_i / n) x w_i  (here applied to deltas)."));
o.push(b("Cosine: cos(a, b) = a . b / (|a| |b|)."));
o.push(b("Robust z: z = (x - median) / (1.4826 x MAD). The factor 1.4826 makes MAD estimate the standard deviation for normal data."));
o.push(b("Reputation update: R <- clip(beta R + (1 - beta) s, 0, 1). Effective memory is about 1 / (1 - beta) = 5 rounds."));
o.push(b("Gaussian mechanism: clip to C, add N(0, (zC)^2) per coordinate. sigma = z x C."));
o.push(b("Krum: pick the update with the smallest sum of squared distances to its n - f - 2 nearest neighbours."));
o.push(b("Macro-F1: average of per-class F1, so each class counts equally."));
o.push(b("Dirichlet(alpha): small alpha gives concentrated (skewed) class proportions per client; large alpha approaches IID."));

o.push(h2("5.4 Authorship and AI assistance (prepare this answer)"));
o.push(p("You chose to be open about AI assistance. The code and documentation in this repository were developed with substantial help from Claude (an AI model) under your direction, and commits carry co-author lines. An interviewer will ask what you personally did. Complete the lines below with the truth, and practise saying it:"));
o.push(b("What I designed or decided (research question, choice of datasets, which defences to compare): ______________________"));
o.push(b("What I ran and observed (experiments, debugging, reading results): ______________________"));
o.push(b("What was written with AI assistance (code, documentation, paper drafting): ______________________"));
o.push(b("What I can explain from first principles (this Bible exists so the list is long): ______________________"));
o.push(p("**A strong, honest answer:** \"I used an AI coding assistant heavily for implementation and drafting, as many engineers now do. I directed the design, I ran and checked the experiments, and I can walk through any file and justify every parameter. For example, I can explain why the reputation score uses a geometric mean: the additive version let a sign-flip attacker evade detection completely.\" Then prove it by explaining something. Never say you wrote all of it by hand if that is not true; it is checkable from the commit trailers."));

o.push(h2("5.5 Questions about your team and the paper"));
o.push(b("The paper lists five authors from NMIMS. Know each person's contribution, or say it was a team project and describe yours."));
o.push(b("State the paper's status honestly: a draft manuscript, not published, not peer-reviewed."));
o.push(b("Be ready to explain the APA references and that you replaced weak placeholder citations with real papers."));
module.exports = o;
