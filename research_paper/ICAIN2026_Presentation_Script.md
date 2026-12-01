# ICAIN-2026 presentation script (8 minutes hard limit)

Paper: MedChain AI: Federated Skin-Lesion Classification with Update-Trust Scoring and Auditable Provenance for Smart Healthcare

Pace assumed: about 130 words per minute, speaking in a clear, unhurried voice. Each student has about 320 words (about 2 min 30 s), so the talk is about 7 min 30 s with a 30 s buffer.


## Student 1 (Slides 1-5: Title, Index, Abstract, Introduction, Literature Review) - about 330 words, 2.5 min

**Slide 1 - Title** (40 words, about 18 s)

Good morning everyone. We present MedChain AI: federated learning for skin-lesion classification, with a trust score for client updates and an auditable blockchain record. I am Student 1; Student 2 and Student 3 will cover the method and the results.

**Slide 2 - Index** (26 words, about 12 s)

I will cover the abstract, introduction and literature review. Student 2 presents the research gaps and our method. Student 3 presents the results, comparison and conclusions.

**Slide 3 - Abstract** (96 words, about 44 s)

Hospitals cannot share skin-lesion images, so they train a shared model with federated learning. Two trust problems remain: a hospital can send a poisoned update, and nobody can verify what the server did with the updates. MedChain AI combines a federated EfficientNet-B0 classifier, a cross-round trust score, and an audit trail in three Solidity smart contracts. On the full ISIC 2019 dataset with five simulated hospitals, we reach 80.2 percent accuracy, against 88.5 percent for centralized training. The trust score flagged every simulated attacker, and an update costs about 188,000 gas. We also report two failures.

**Slide 4 - Introduction** (91 words, about 42 s)

Dermoscopy AI needs images from many hospitals, but privacy laws stop them being pooled. Federated learning keeps data local and shares only model updates. That leaves two trust gaps. A corrupted update can damage the shared model. And once updates are submitted, no hospital can see whether the server combined them fairly. MedChain AI addresses both in one pipeline. Our contributions are: an end-to-end federated pipeline on the full ISIC dataset; a trust score with on-chain provenance and five audit checks; and an evaluation that reports failures as well as successes.

**Slide 5 - Literature Review** (72 words, about 33 s)

How does existing work compare? FedAvg gives the training scheme, but no defence against poisoning. Median, trimmed mean and Krum filter outliers, yet judge each round in isolation. FoolsGold uses history, but targets Sybil attacks. Blockchain-based federated learning records activity on a ledger, but mostly reports feasibility, not robustness or measured gas. The one federated ISIC 2019 study we found tackles heterogeneity, not poisoning. Over to Student 2 for the research gaps.


## Student 2 (Slides 6-7: Research Gaps, Proposed Methodology) - about 321 words, 2.5 min

**Slide 6 - Research Gaps** (107 words, about 49 s)

Thank you. Three research gaps stand out. One: federated imaging studies usually report accuracy on clean cohorts and do not test Byzantine defences, so we do not know how they behave when a hospital misbehaves. Two: defences that are tested tend to use generic or synthetic data, not a clinical dataset with real class imbalance. Three: most blockchain-federated proposals are architectural sketches, with no gas measurements on compiled contracts and no claim-by-claim audit. We found no study that addresses all three, although our survey is not exhaustive. So we combine the three pieces in one evaluated pipeline, and we report what happens when they meet real data.

**Slide 7 - Proposed Methodology (flow graph)** (212 words, about 98 s)

This is our method, as a flow. Step one: each of five hospitals trains EfficientNet-B0 on its own images, split in a strongly non-IID way. Step two: the hash of each update is committed to the ledger through submitUpdate. The weights stay off-chain, so the cost does not depend on model size. Step three is the trust score. For each update we measure how far its direction and its size deviate from the cohort median, using a robust z-score, and smooth that over rounds into a reputation. The threshold is relative to the cohort, because honest hospitals differ in size and data mix, so no single absolute value suits every cohort. A client whose reputation falls below it is flagged. Step four: aggregation weights combine trust and data volume, and flagged clients get weight zero. Step five: finalizeRound records the new model hash, linked to the parent hash, so anyone can walk the chain of rounds and detect rewritten history. Step six: rewards are minted and stakes slashed. Step seven: an independent auditor replays only the event log and checks hash integrity, lineage, submissions, weight conservation and reputation replay, so trusting the server is not required. Then the new global model returns to the hospitals. Over to Student 3 for the results.


## Student 3 (Slides 8-11: Results, Comparative Analysis, Conclusion, References) - about 319 words, 2.5 min

**Slide 8 - Results & Discussion** (119 words, about 55 s)

Thank you. On the binary malignant-versus-benign task, the federated model reaches 80.2 percent accuracy and an AUC of 0.87, against 88.5 percent and 0.95 for the same network trained on pooled images. A repeat run reproduced the first within half a point. Sensitivity is 67 percent at the default threshold. The chart shows it rises to 77 percent at 80 percent specificity, but it stays well below the centralized model at every operating point, so this is not yet a screening aid. We also found a failure. With no attacker present, the trust score excluded two honest but atypical hospitals from round two onward. Accuracy did not change, but the principle matters: unusual hospitals are exactly why we federate.

**Slide 9 - Comparative Analysis** (96 words, about 44 s)

We compared seven aggregation rules on a synthetic poisoning benchmark, over five seeds. No rule wins everywhere. Norm-clipped FedAvg is best under sign-flip, plain FedAvg under forty percent colluding attackers, and Krum is weakest throughout. Our reputation rule costs up to two points of accuracy against FedAvg at thirty percent attackers, so its value is detection and accountability: it flagged every sign-flip attacker, recall 1.00, with precision 0.74. On the ledger side, submitUpdate costs about 188,000 gas, independent of model size. These are small synthetic runs, so we do not over-read gaps under one standard deviation.

**Slide 10 - Conclusion & Future Work** (83 words, about 38 s)

In conclusion: the pipeline works end to end on real images, the ledger gives a cheap, verifiable record, and the trust score detects attackers early but does not improve accuracy, and misfires on atypical honest hospitals. Future work: retune the score for non-IID real data, run attacks and differential privacy on the image pipeline, handle late-start attacks, and validate externally on biopsy-confirmed images from other institutions before any clinical use. MedChain AI is a research prototype for decision support, not a diagnostic system.

**Slide 11 - References** (17 words, about 8 s)

The references are listed here, and our code is on GitHub. Thank you. We welcome your questions.


---
Total: 970 words, about 7.5 min at 130 wpm.
