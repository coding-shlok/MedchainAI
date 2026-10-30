const L = require("./lib_doc");
const { D, h1, h2, h3, p, b, n, code, pb, callout, table, qa } = L;
const { Document, Packer, Paragraph, TextRun, AlignmentType, LevelFormat, Footer, PageNumber } = D;
const fs = require("fs");
const body = [];
const add = (...x) => x.forEach(i => body.push(...[].concat(i)));

// ===================== PAGE 1
add(
 new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: "MedChain AI: Viva Reference", bold: true, size: 44, font: "Calibri", color: "1F3864" })] }),
 new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: "Federated deep learning for skin-cancer classification, with a trust score against poisoned updates and optional differential privacy", italics: true, size: 22, font: "Calibri", color: "666666" })] }),
 h2("The project in five sentences"),
 p("Hospitals cannot share skin-lesion images, so we train one classifier across five simulated hospitals using federated learning: each trains on its own images and only weight updates are combined. The data is ISIC 2019 (25,331 dermoscopy images) split unevenly across hospitals to mimic real differences. A reputation score, updated every round, lowers the influence of hospitals whose updates disagree with the group, which lets the system flag poisoned updates, and differential privacy can be added to limit what the server learns about any hospital. The best result is 80.6% accuracy (0.778 macro-F1) for malignant versus benign, using EfficientNet-B0."),
 h2("Equal split of work for the three students"),
 p("The report, slides and viva questions are divided into three parts of equal size (about 1,000 words each). Each student presents three slides (about 4 to 5 minutes), owns one section of this document (about 1,000 words), and answers the five viva questions at the end of their part. The first slide is a shared opening and the teacher's questions are open to all. This split is about who presents and defends which topic; it makes no claim about who wrote which code."),
 table(["", "Student 1", "Student 2", "Student 3"], [
  ["Topic", "Part A: Data and Models", "Part B: Federated Training and Results", "Part C: Robustness, Privacy, Conclusion"],
  ["Slides", "2, 3, 4", "5, 6, 7", "8, 9, 10"],
  ["Document section", "Part A (about 1,000 words)", "Part B (about 1,000 words)", "Part C (about 1,000 words)"],
  ["Speaking time", "about 4.5 min", "about 5 min", "about 5 min"],
  ["Viva questions owned", "A1 to A5", "B1 to B5", "C1 to C5"],
  ["Must be able to explain", "ISIC, partition, backbones, loss, metrics", "FedAvg, non-IID, aggregation rules, learning curve, results", "Attacks, trust score, differential privacy, limits"],
 ], [16, 28, 28, 28]),
 callout("How to use it:", "Each student reads their own part carefully and skims the other two (the teacher may ask anyone about anything). Answer the questions aloud before reading the model answers."),
 callout("Honesty rule for all three:", "Say what was measured and what was not. Not yet done: attacks on real images, differential privacy in the image results, the aggregator comparison on real images (it was run on a synthetic benchmark over five seeds), several seeds for the image runs, a patient-level split."),
 pb()
);

// ===================== PART A
add(
 h1("Part A: Data and Models (Student 1)"),
 h2("A.1 The problem we solve"),
 p("Skin-cancer classifiers need thousands of labelled images, and rare lesion types have few cases at any one hospital. Medical images cannot be pooled because of privacy law and hospital policy. Federated learning solves the data problem by sending the model to the hospitals instead of the images to a server. The cost is that we must now handle hospitals with different data and, possibly, dishonest hospitals (Part B)."),
 h2("A.2 Dataset: ISIC 2019"),
 p("ISIC 2019 is a public benchmark of 25,331 dermoscopy images (close-up skin photos taken with a magnifying light) in eight diagnoses: melanoma (MEL), melanocytic nevus (NV), basal cell carcinoma (BCC), actinic keratosis (AK), benign keratosis (BKL), dermatofibroma (DF), vascular lesion (VASC) and squamous cell carcinoma (SCC). It is strongly imbalanced: nevus and melanoma dominate, while dermatofibroma and vascular lesions are rare. We report two tasks:"),
 b("**8-class diagnosis:** predict the exact diagnosis (harder)."),
 b("**Binary malignancy:** MEL, BCC and SCC count as malignant, everything else as benign (about 67% benign, 33% malignant). Actinic keratosis is precancerous but grouped as benign; this is a judgement call stated in the paper."),
 p("We split 80/20 at random: 20,265 training and 5,066 held-out images. **Limitation:** ISIC has no patient identifiers, so one patient's lesions can fall on both sides of the split, which can make accuracy slightly optimistic. The binary and 8-class numbers are different tasks and must not be presented as an improvement of one another. The images come from several source collections, so appearance varies."),
 h2("A.3 Preprocessing and partitioning into hospitals"),
 p("Each image is resized to 224 x 224 and normalised with ImageNet statistics, because the pretrained networks expect that format. To simulate hospitals we split the training images with a **Dirichlet(alpha = 0.5)** distribution: each hospital draws its own class proportions, and a smaller alpha gives more skew. This is the standard way to create **non-IID** data (hospitals do not see the same mix of cases). Our actual split:"),
 table(["Hospital", "Images", "Benign", "Malignant", "What it shows"], [
  ["hospital_00", "3,799", "3,246", "553", "85% benign"],
  ["hospital_01", "166", "143", "23", "very small"],
  ["hospital_02", "9,073", "3,818", "5,255", "largest; 58% malignant"],
  ["hospital_03", "1,136", "1,123", "13", "99% benign, almost no cancers"],
  ["hospital_04", "6,091", "5,152", "939", "85% benign"],
 ], [18, 12, 14, 14, 42]),
 p("This spread of size and class mix is deliberate: it is the realistic hard case for both the classifier and the trust mechanism in Part B."),
 h2("A.4 Models and why transfer learning"),
 p("We use **transfer learning**: start from a network pretrained on ImageNet (general edges, textures and shapes), replace the final layer with one that outputs our classes, and fine-tune. This needs far less data and far fewer federated rounds, which matters because every round is expensive."),
 table(["Backbone", "Idea in one line", "Role here"], [
  ["ResNet-18", "Residual (skip) connections let a deep network train stably; about 11.7M parameters", "8-class model, 71.5% accuracy"],
  ["EfficientNet-B0", "Scales depth, width and resolution together; small (about 5.3M parameters) yet strong", "Headline binary model, 80.6% accuracy"],
  ["ViT-B/16", "Cuts the image into 16 x 16 patches and applies self-attention; about 86M parameters", "20-round run: 80.1%; longer tuned run not finished"],
 ], [20, 52, 28]),
 h2("A.5 Training recipe and why"),
 table(["Setting", "Value", "Reason"], [
  ["Optimiser", "Adam, learning rate 1e-4", "Beat plain SGD on this imbalanced data in our early tests (no full sweep done)"],
  ["Loss", "Class-balanced cross-entropy", "Rare classes get larger weight, computed from each hospital's own counts, so no data is shared"],
  ["Local training", "1 epoch, batch size 32", "Limits drift of local models towards local data"],
  ["Learning-rate schedule", "Cosine decay across rounds", "The first run plateaued flat, which suggested a constant rate was too high late on"],
  ["Gradient clipping", "5.0", "Keeps local steps stable (this is not the privacy clipping of Part C)"],
  ["Rounds / hospitals", "20 / 5", "Fits one laptop (Apple GPU)"],
 ], [22, 26, 52]),
 h2("A.6 Metrics"),
 p("**Accuracy** is the share of correct predictions. **Macro-F1** averages the F1 score of each class equally, so rare classes count as much as common ones. We report both because a model that always says benign scores about 67% accuracy but a macro-F1 near 0.40. **Cross-entropy loss** measures how confident and wrong the predictions are. All are computed on the held-out images after each round. Two clinically important metrics are not yet reported: **sensitivity** (the share of real cancers caught, the key number for melanoma) and a **confusion matrix** showing which classes are mixed up; adding them is a next step."),
 h2("A.7 Viva questions for Part A"),
 qa("A1. Why transfer learning instead of training from scratch?", "Medical datasets are small and federated rounds are costly. Pretrained features converge in far fewer rounds and need less data. From scratch would need far more of both."),
 qa("A2. What is non-IID data and how did you create it?", "Non-IID means hospitals have different class mixes and sizes. We drew each hospital's class proportions from a Dirichlet distribution with alpha 0.5, which produced sizes from 166 to 9,073 images and a hospital that is 99% benign."),
 qa("A3. Why macro-F1 as well as accuracy?", "About two thirds of the binary data is benign, so accuracy alone hides poor performance on cancers. Macro-F1 weights both classes equally. Our binary result shows the gap: 80.6% accuracy but 0.778 macro-F1."),
 qa("A4. Is your accuracy reliable? What is wrong with the split?", "The split is random, not by patient, because ISIC has no patient IDs. Images from one patient can appear in both sets, which can inflate accuracy. Results are also from one random seed, so differences below about one point (for example 80.6 versus 80.1) are not conclusive."),
 qa("A5. Why EfficientNet-B0 for the headline result?", "It is small, runs on a laptop, and is strong with transfer learning. ResNet-18 was our early baseline; ViT at 20 rounds reached 80.1%, so it did not beat EfficientNet-B0. We did not run an exhaustive backbone search."),
 pb()
);

// ===================== PART B
add(
 h1("Part B: Federated Training and Results (Student 2)"),
 h2("B.1 One federated round and FedAvg"),
 p("A round has five steps: the server sends the current global model to every hospital; each hospital trains it on its own images; each sends back its **delta** (new weights minus the weights it received); the server combines the deltas; the combined result updates the global model. The basic combination rule is **federated averaging (FedAvg)**: a weighted average where each hospital counts in proportion to how many images it has, so a hospital with 9,073 images influences the model far more than one with 166. In our system the weight is also multiplied by a trust score (explained in Part C), and hospitals below a trust cutoff are skipped for that round. We run 20 rounds with five hospitals, and every hospital takes part in every round. Only weight changes travel: for EfficientNet-B0 that is about 5.3 million numbers (roughly 21 MB) per hospital per round, and never any images."),
 h2("B.2 Why non-IID data is hard"),
 p("When hospitals see different data, local training pulls each model towards its own local optimum, called **client drift**, so the average of the local models can be worse than a model trained on pooled data. It also makes honest hospitals with unusual case mixes look suspicious to any defence. We limit drift with one local epoch per round and a decaying learning rate. Algorithms that correct drift directly (FedProx adds a penalty for straying from the global model; SCAFFOLD adds correction terms) were not used; they address a different problem and are a sensible next step."),
 h2("B.3 Aggregation rules implemented"),
 table(["Rule", "How it combines updates", "Weakness"], [
  ["FedAvg", "Average weighted by image count", "One bad update can dominate"],
  ["Coordinate median", "Middle value of each weight across hospitals", "Discards information; slower on skewed data"],
  ["Trimmed mean", "Drop the extremes, then average", "Must guess how many hospitals are bad"],
  ["Krum / Multi-Krum", "Keep the update(s) closest to their neighbours", "Rare honest hospitals look like outliers; a colluding group can fake closeness"],
  ["Ours: trust-weighted", "Weight = trust score x image count; skip low-trust hospitals", "Needs a few rounds of history"],
 ], [20, 42, 38]),
 p("Each baseline follows its original definition so that a comparison would be fair. All of them judge one round at a time; ours remembers. We ran every rule against every attack on a synthetic benchmark over five seeds (full tables are in the paper). No rule was uniformly best: norm-clipped FedAvg had the top mean accuracy in 4 of 8 attack cells, Krum was weakest, and our trust-weighted rule never had the top mean. Its benefit is flagging attackers (Part C), not extra accuracy."),
 h2("B.4 Results and how to read them"),
 table(["Run", "Setup", "Accuracy", "Macro-F1"], [
  ["Binary, EfficientNet-B0", "5 hospitals, 20 rounds", "80.6%", "0.778"],
  ["8-class, ResNet-18", "5 hospitals, 20 rounds", "71.5%", "0.498"],
  ["Binary, ViT-B/16", "20-round run (quoted in the paper)", "80.1%", "not recorded"],
 ], [34, 36, 15, 15]),
 b("**Learning curve:** the binary model reaches about 80% within the first two or three rounds and then stays flat. Pretrained networks adapt quickly, so more rounds added little here."),
 b("**Binary versus 8-class:** binary scores higher because it is an easier, better balanced task, not because the model improved. The 8-class macro-F1 of 0.498 shows that rare classes are served poorly, which is typical of ISIC 2019."),
 b("**Accuracy versus macro-F1:** in the binary task 80.6% accuracy but 0.778 macro-F1 means the malignant minority is still predicted worse than the benign majority."),
 b("**ViT-B/16:** did not beat EfficientNet-B0 at 20 rounds; a longer, tuned run is configured but not finished."),
 b("**Reliability:** each number comes from one run with a single random seed, so differences below about one point are not conclusive. We did not compare against published ISIC results."),
 p("**A trap to know:** our federated 8-class accuracy (71.5%) is higher than a centralized, non-federated diagnostic (64.5%). That looks impossible, but the diagnostic used a weighted sampler and 15 epochs and has a much higher macro-F1 (0.664). The two sit at different accuracy versus macro-F1 operating points, so it is not a like-for-like ceiling and must not be presented as the cost of federation."),
 h2("B.5 Viva questions for Part B"),
 qa("B1. What is FedAvg and why weight by number of images?", "FedAvg averages the hospitals' updates. Weighting by image count means a hospital that learned from more data counts for more, which approximates training on the pooled data. Its weakness is that it has no defence: one bad update, or one very large hospital, can dominate."),
 qa("B2. What is client drift and how did you handle it?", "With non-IID data each local model moves towards its own data, so the average can be worse. We used one local epoch per round and a decaying learning rate. We did not use FedProx or SCAFFOLD, which target drift directly; they are future work."),
 qa("B3. Is 80.6% good? Why is binary higher than 8-class?", "It shows the pipeline works with five very different hospitals and only 20 rounds, but it is not state of the art and we did not compare with published models. Binary is an easier two-way problem with better balance, so it scores higher; the two numbers are different tasks, not an improvement."),
 qa("B4. Why did federated beat your centralized baseline?", "The centralized run was not a tuned ceiling: it used a weighted sampler and fewer epochs, and its macro-F1 (0.664) is much higher than the federated run's (0.498). They sit at different operating points, so the comparison is not valid as the cost of federation."),
 qa("B5. Why not simply use median or Krum instead of your rule?", "In principle they judge each round alone, so they cannot separate a stable, unusual honest hospital from an attacker, and median discards information; our trust score uses history. But our own five-seed comparison on the synthetic benchmark shows no rule is uniformly best, Krum is worst, and the trust-weighted rule is not more accurate than FedAvg or norm-clipped FedAvg (93.9% versus 95.0% and 95.6% at 30% sign-flip). Its value there is detection and accountability, not accuracy, and we have not tested real images."),
 pb()
);

// ===================== PART C
add(
 h1("Part C: Robustness, Privacy and Conclusion (Student 3)"),
 h2("C.1 Threats we simulate"),
 p("Poisoning means a participant sends a corrupted update or trains on corrupted data. Our attack library covers several kinds:"),
 table(["Attack", "What it does", "Why included"], [
  ["Sign-flip", "Negates the update so it pushes the model backwards", "Simple and standard; used for our detection result"],
  ["Scaling", "Multiplies the update to dominate the average", "Tests magnitude checks"],
  ["Gaussian noise", "Replaces the update with random noise", "Tests basic robustness"],
  ["Label-flip", "Trains on deliberately wrong labels", "Looks like an ordinary hospital to the server"],
  ["Colluding group", "Several attackers drift together to fool Krum", "Textbook weakness of neighbour-based rules"],
  ["Defence-aware", "Stays within a similarity budget to avoid detection", "Evades detection (recall 0.00 at 30%) but did little damage here"],
 ], [20, 44, 36]),
 h2("C.2 The trust score (reputation)"),
 p("Each round, for every hospital we compare its delta with the **coordinate-wise median** of all deltas; the median cannot be dragged far by a minority, unlike the mean. Direction agreement (cosine similarity, standardised using median and MAD) and size plausibility (log-ratio to the median norm) are combined, then smoothed over time:"),
 code("score = direction^0.7 x magnitude^0.3        (geometric mean)\nreputation = 0.8 x old reputation + 0.2 x score    (moving average)"),
 b("**Geometric, not additive:** with a plain weighted sum, a sign-flip attacker kept a normal-looking size and was never caught (recall 0.00). The product lets either signal veto the update. This became a permanent test."),
 b("**Moving average (beta = 0.8):** remembers about five rounds, so a stable, slightly unusual honest hospital is not punished like an attacker, but a hospital that turns bad loses trust."),
 b("**Relative threshold:** as the model converges all updates become small and similarity scores fall for everyone, so the cutoff moves with the group instead of being a fixed number."),
 p("**Result (controlled synthetic benchmark, 3 of 10 clients sign-flipping, 30 rounds):** in the seed-0 run all three attackers were flagged in round 0 (recall 1.0, precision 0.6); over five seeds recall was 1.00 ± 0.00 and precision 0.74 ± 0.16, so honest hospitals are sometimes flagged too. Final accuracy was 93.9% against 95.0% for FedAvg, so the score detects attackers but does not raise accuracy. The final-round snapshot shows zero because reputation recovers as the attack's relative signal fades near convergence. We report both views."),
 h2("C.3 Differential privacy and its tension with the defence"),
 p("Each hospital's whole update is **clipped** to a fixed size, then **Gaussian noise** is added (clip first, then noise; the reverse breaks the guarantee). A Rényi accountant turns the noise level and number of rounds into an epsilon value (smaller epsilon means stronger privacy). It is **client-level** privacy, hiding what a hospital contributed, not per-example DP-SGD, so our epsilon is not comparable with Opacus numbers. Noise pushes every update towards random, which makes honest and malicious updates look alike and weakens the trust score; standardising inside the cohort and a longer memory help. Noise is added before scoring because a real server only sees privatised updates. **Status:** implemented and unit-tested but switched off in the image results; the experiment of epsilon versus detection has not been run."),
 h2("C.4 Limitations and next steps"),
 table(["Not done yet", "Next step"], [
  ["Attacks and the defence on real images", "Run label-flip on the real image pipeline"],
  ["Privacy and defence together", "Sweep epsilon against detection"],
  ["Aggregator comparison on real images (synthetic only so far)", "Repeat the comparison on the real image pipeline"],
  ["Image results are single runs; patient-agnostic split", "Several seeds for the image runs; patient-level or external test set"],
  ["ViT unfinished; no drift correction", "Finish the longer ViT run; try FedProx"],
 ], [50, 50]),
 p("This is a research prototype, not a medical device. It was never tested on real hospital data, melanoma sensitivity was not reported, and ISIC under-represents darker skin, so fairness is unknown."),
 h2("C.5 Conclusion"),
 p("Five simulated hospitals can train a working skin-cancer classifier (80.6% binary accuracy) without sharing images. A trust score that remembers past behaviour flagged every sign-flip attacker on a controlled synthetic benchmark (recall 1.00 over five seeds), though it did not improve accuracy over simpler aggregation rules. The most important next experiment is running attacks and privacy together on the real images."),
 table(["Term", "Plain meaning"], [
  ["Cosine similarity", "Angle between two updates: 1 means the same direction, -1 the opposite"],
  ["MAD", "Median absolute deviation, a spread measure that outliers cannot distort"],
  ["Recall / precision", "Share of attackers caught / share of flagged hospitals that really were attackers"],
 ], [24, 76]),
 h2("C.6 Viva questions for Part C"),
 qa("C1. Why can single-round defences like Krum or median fail here?", "They judge an update only against the other updates in that round. An honest hospital with a rare case mix looks like an outlier every round, and an attacker is only suspected one round at a time. The trust score integrates behaviour over rounds; that is our design argument, and our five-seed test shows detection but no accuracy gain."),
 qa("C2. Why a geometric mean for the score?", "A weighted sum has a floor from the magnitude term: a sign-flip attacker keeps a normal-looking size, so its sum stayed above the threshold and recall was 0.00. A product means a bad direction or a bad size alone can veto."),
 qa("C3. What if half or more of the hospitals are malicious?", "Then the median is controlled by attackers and the defence degrades. No robust aggregation survives an attacker majority. With only five hospitals the margin is small, which is a limitation."),
 qa("C4. Your precision is 0.6 and the final snapshot is zero. Does the defence fail?", "In seed 0 two honest hospitals were flagged at some point (precision 0.74 ± 0.16 over five seeds), a real cost, mostly early when updates differ a lot. The final snapshot is zero because reputation recovers as the attack's relative signal fades near convergence, but the attackers were already excluded early and accuracy stayed at 96%. We report both views on purpose."),
 qa("C5. Is your system differentially private?", "The mechanism is implemented and tested, but it was off for all reported image results, so we claim no privacy guarantee for those numbers. The planned experiment would show how epsilon trades against detection. Noise is expected to weaken the signal the trust score uses.")
);

const doc = new Document({
  styles: { default: { document: { run: { font: "Calibri", size: 20 } } } },
  numbering: { config: [
    { reference: "bl", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] },
    { reference: "nl", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 280 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "MedChain AI viva reference  |  page ", size: 16, color: "888888" }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "888888" })] })] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync("MedChainAI_Viva_Document.docx", buf); console.log("written"); });
