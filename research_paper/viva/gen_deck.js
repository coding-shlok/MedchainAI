const pptxgen = require("pptxgenjs");
const fs = require("fs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const SKILL = "/Users/pratikshah/Library/Application Support/Claude/local-agent-mode-sessions/skills-plugin/f8b9526f-fcfa-4380-bbbc-4fe0a86af27e/a0abcbb6-6f33-4a9b-bd8a-e0766e4cfa35/skills/pptx";
const { applyTheme } = require(SKILL + "/scripts/apply_theme.js");

const THEME = { name: "MedChain Viva", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: { dk1: "12263A", lt1: "FFFFFF", dk2: "0F4C5C", lt2: "EAF3F3", accent1: "0F766E", accent2: "E4572E",
    accent3: "F2A541", accent4: "3B82A0", accent5: "6B7F8C", accent6: "8DB8B3", hlink: "0F766E", folHlink: "6B7F8C" } };
const HEX = { ink: "12263A", teal: "0F766E", deep: "0F4C5C", coral: "E4572E", amber: "F2A541", mist: "EAF3F3", slate: "6B7F8C", white: "FFFFFF", sky: "3B82A0" };

async function icon(Comp, color, size = 256) {
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = "MedChain AI: Federated Deep Learning for Skin-Cancer Classification";
  pres.author = "MedChain AI team";
  const C = pres.SchemeColor;

  const part = (name, label) => pres.defineSlideMaster({
    title: name, background: { color: C.background1 },
    margin: [0.5, 0.5, 0.55, 0.5],
    objects: [
      { text: { text: label, options: { x: 0.5, y: 5.22, w: 6, h: 0.3, fontSize: 10, color: C.text2, margin: 0 } } },
    ],
    slideNumber: { x: 9.0, y: 5.22, w: 0.5, h: 0.3, fontSize: 10, color: C.text2, align: "right" },
  });
  const addTitle = (name) => {};
  ["P1", "P2", "P3"].forEach((k, i) => part(k, ["Part 1  |  Data and Models", "Part 2  |  Federated Training and Results", "Part 3  |  Robustness, Privacy and Conclusion"][i]));
  pres.defineSlideMaster({ title: "TITLE", background: { color: C.text1 } });
  pres.defineSlideMaster({ title: "DARK", background: { color: C.text1 },
    objects: [{ text: { text: "Part 3  |  Robustness, Privacy and Conclusion", options: { x: 0.5, y: 5.22, w: 6, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } }],
    slideNumber: { x: 9.0, y: 5.22, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: "right" } });

  const title = (s, t, dark) => s.addText(t, { x: 0.5, y: 0.3, w: 9, h: 0.75, fontSize: 28, bold: true, fontFace: "Cambria", color: dark ? C.background1 : C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Title" });
  const txt = (s, t, o) => s.addText(t, { isTextBox: true, margin: 0, color: C.text1, fontSize: 14, valign: "top", ...o });
  const card = (s, x, y, w, h, fill) => s.addShape(pres.ShapeType.roundRect, { x, y, w, h, fill: { color: fill || C.background2 }, line: { color: fill || C.background2, width: 0 }, rectRadius: 0.08 });
  const circle = async (s, x, y, d, Comp, bg, fg) => {
    s.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: bg }, line: { color: bg, width: 0 } });
    const p = d * 0.28;
    s.addImage({ data: await icon(Comp, fg), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p });
  };

  // ---------- 1 Title
  let s = pres.addSlide({ masterName: "TITLE" });
  s.addText("MedChain AI", { x: 0.7, y: 1.1, w: 8.6, h: 0.9, fontSize: 54, bold: true, fontFace: "Cambria", color: C.background1, margin: 0, isTextBox: true });
  s.addText("Federated deep learning for skin-cancer classification", { x: 0.7, y: 2.05, w: 8.6, h: 0.6, fontSize: 24, color: C.accent6, margin: 0, isTextBox: true });
  s.addText("Hospitals train one shared model without sharing a single patient image, with a defence against bad updates.", { x: 0.7, y: 2.8, w: 7.4, h: 0.8, fontSize: 16, color: C.background2, margin: 0, isTextBox: true });
  const pr = [["Part 1", "Data and Models"], ["Part 2", "Federated Training and Results"], ["Part 3", "Robustness, Privacy, Conclusion"]];
  pr.forEach((q, i) => {
    const x = 0.7 + i * 2.95;
    s.addShape(pres.ShapeType.roundRect, { x, y: 3.95, w: 2.75, h: 0.95, fill: { color: C.text2 }, line: { color: C.text2, width: 0 }, rectRadius: 0.08 });
    s.addText([{ text: q[0], options: { bold: true, color: C.accent3, fontSize: 13, breakLine: true } }, { text: q[1], options: { color: C.background1, fontSize: 14 } }], { x: x + 0.15, y: 4.0, w: 2.5, h: 0.85, margin: 0, valign: "middle", isTextBox: true });
  });
  s.addNotes("SHARED OPENING (about 30 seconds, one sentence per presenter). Presenter 1: the problem and data. Presenter 2: how federated training and aggregation work, plus the results. Presenter 3: poisoning attacks, the trust-score defence, privacy, limits. Agree beforehand who says the first line.");

  // ---------- 2 Problem (P1)
  s = pres.addSlide({ masterName: "P1" });
  title(s, "Why federated learning for skin cancer");
  txt(s, [
    { text: "Deep networks need thousands of labelled images; rare lesion types have few cases per hospital.", options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
    { text: "Patient images cannot be pooled: privacy law and hospital policy forbid moving raw data.", options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
    { text: "Federated learning moves the model to the data: only weight updates travel.", options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
    { text: "New risk: one hospital can send a bad update and damage the shared model.", options: { bullet: true, bold: true } },
  ], { x: 0.5, y: 1.3, w: 4.5, h: 3.5, fontSize: 16 });
  // diagram
  card(s, 5.3, 1.25, 4.2, 3.6, C.background2);
  const hy = [1.5, 2.55, 3.6];
  for (let i = 0; i < 3; i++) {
    await circle(s, 5.5, hy[i], 0.7, fa.FaHospital, C.accent1, "FFFFFF");
    s.addText("Hospital " + (i + 1), { x: 5.5, y: hy[i] + 0.72, w: 0.7, h: 0.22, fontSize: 9, align: "center", color: C.text1, margin: 0, isTextBox: true });
    { const y1 = hy[i] + 0.35, y2 = 2.95, dy = y2 - y1;
      s.addShape(pres.ShapeType.line, { x: 6.3, y: Math.min(y1, y2), w: 1.55, h: Math.abs(dy), flipV: dy < 0, line: { color: C.accent5, width: 1.5, endArrowType: "triangle" } }); }
  }
  await circle(s, 7.95, 2.45, 1.0, fa.FaBrain, C.accent2, "FFFFFF");
  s.addText("Shared model", { x: 7.6, y: 3.5, w: 1.7, h: 0.3, fontSize: 12, bold: true, align: "center", color: C.text1, margin: 0, isTextBox: true });
  s.addText("weights only, never images", { x: 5.4, y: 4.45, w: 3.9, h: 0.3, fontSize: 12, italic: true, align: "center", color: C.text2, margin: 0, isTextBox: true });
  s.addNotes("PRESENTER 1 (about 1.5 min). Say: hospitals hold sensitive images and cannot pool them. In federated learning each hospital trains locally on its own images and sends only the learned weight changes to a server that combines them. Images never move. The catch, which the rest of the talk addresses: a bad hospital can poison the shared model. LIKELY QUESTION: why not anonymise and pool? Answer: anonymising medical images is unreliable and hospital governance usually forbids moving raw data at all.");

  // ---------- 3 Data (P1)
  s = pres.addSlide({ masterName: "P1" });
  title(s, "Data: ISIC 2019 across five hospitals");
  s.addChart(pres.charts.BAR, [
    { name: "Benign", labels: ["Hosp 0", "Hosp 1", "Hosp 2", "Hosp 3", "Hosp 4"], values: [3246, 143, 3818, 1123, 5152] },
    { name: "Malignant", labels: ["Hosp 0", "Hosp 1", "Hosp 2", "Hosp 3", "Hosp 4"], values: [553, 23, 5255, 13, 939] },
  ], { x: 0.4, y: 1.15, w: 5.2, h: 3.85, barDir: "col", barGrouping: "stacked", chartColors: [HEX.teal, HEX.coral],
    showLegend: true, legendPos: "b", legendFontSize: 11, legendFontFace: "+mn-lt", legendColor: HEX.ink,
    showTitle: true, title: "Training images per hospital (Dirichlet alpha = 0.5)", titleFontSize: 12, titleColor: HEX.ink, titleFontFace: "+mn-lt",
    catAxisLabelColor: HEX.ink, catAxisLabelFontSize: 11, catAxisLabelFontFace: "+mn-lt", valAxisLabelColor: HEX.slate, valAxisLabelFontSize: 10, valAxisLabelFontFace: "+mn-lt",
    valGridLine: { color: "D5DEE0", size: 0.5 }, catGridLine: { style: "none" }, showValue: false, valAxisMaxVal: 10000 });
  const facts = [["25,331", "dermoscopy images, 8 diagnoses"], ["80 / 20", "split: 20,265 train, 5,066 held-out"], ["2 classes", "malignant = melanoma, BCC, SCC; rest benign"], ["224 x 224", "resize and ImageNet normalisation"]];
  facts.forEach((f, i) => {
    const y = 1.2 + i * 0.95;
    card(s, 5.9, y, 3.6, 0.82, C.background2);
    s.addText(f[0], { x: 6.05, y, w: 1.35, h: 0.82, fontSize: 20, bold: true, fontFace: "Cambria", color: C.accent1, valign: "middle", margin: 0, isTextBox: true });
    s.addText(f[1], { x: 7.4, y, w: 2.0, h: 0.82, fontSize: 12, color: C.text1, valign: "middle", margin: 0, isTextBox: true });
  });
  s.addNotes("PRESENTER 1 (about 1.5 min). ISIC 2019 is the standard public dermoscopy benchmark, with real class imbalance. We also report a binary task: melanoma, basal cell and squamous cell carcinoma count as malignant. Hospitals get different amounts and mixes of data using a Dirichlet split (alpha 0.5): one hospital has 166 images, another 9,073; hospital 3 is 99 percent benign while hospital 2 is 58 percent malignant. That is non-IID data, the realistic hard case. HONEST LIMIT: the split is random and not by patient, because ISIC has no patient IDs, so accuracy can be slightly optimistic.");

  // ---------- 4 Models (P1)
  s = pres.addSlide({ masterName: "P1" });
  title(s, "Models and training recipe");
  const mods = [["ResNet-18", "8-class diagnosis", "Light, standard baseline"], ["EfficientNet-B0", "Binary malignant vs benign (headline)", "Small, strong with transfer learning"], ["ViT-B/16", "Binary, 20-round run: 80.1%", "Transformer; longer run not finished"]];
  mods.forEach((m, i) => {
    const y = 1.2 + i * 1.2;
    card(s, 0.5, y, 4.7, 1.08, C.background2);
    s.addText(m[0], { x: 0.7, y: y + 0.08, w: 4.3, h: 0.35, fontSize: 18, bold: true, fontFace: "Cambria", color: C.accent1, margin: 0, isTextBox: true });
    s.addText([{ text: m[1], options: { bold: true, breakLine: true } }, { text: m[2], options: { color: C.accent5 } }], { x: 0.7, y: y + 0.45, w: 4.3, h: 0.6, fontSize: 12, color: C.text1, margin: 0, isTextBox: true });
  });
  s.addText("Transfer learning: start from ImageNet weights, replace the head.", { x: 0.5, y: 4.8, w: 4.7, h: 0.3, fontSize: 11, italic: true, color: C.text2, margin: 0, isTextBox: true });
  const rows = [["Optimiser", "Adam, lr 1e-4"], ["Loss", "Class-balanced cross-entropy"], ["Local training", "1 epoch, batch 32 per round"], ["LR schedule", "Cosine decay over rounds"], ["Gradient clip", "5.0 (local stability)"], ["Rounds", "20, five hospitals"]];
  const hdr = { bold: true, color: "FFFFFF", fill: { color: HEX.deep }, fontSize: 12 };
  s.addTable([[{ text: "Setting", options: hdr }, { text: "Value", options: hdr }], ...rows.map((r, i) => [{ text: r[0], options: { bold: true, fontSize: 12, color: HEX.ink, fill: { color: i % 2 ? "FFFFFF" : HEX.mist } } }, { text: r[1], options: { fontSize: 12, color: HEX.ink, fill: { color: i % 2 ? "FFFFFF" : HEX.mist } } }])],
    { x: 5.5, y: 1.2, w: 4.0, colW: [1.5, 2.5], rowH: 0.42, border: { type: "none" }, valign: "middle", margin: 0.08 });
  s.addNotes("PRESENTER 1 (about 1.5 min). Medical datasets are small, so we use transfer learning: pretrained ImageNet networks fine-tuned on skin images, which converges in far fewer rounds. EfficientNet-B0 gave the headline binary result, ResNet-18 the 8-class result; ViT at 20 rounds reached 80.1 percent and a longer tuned run is configured but not finished. Class-balanced loss weights rare classes more, computed from each hospital's own counts only. WHY ADAM: it beat plain SGD with this imbalanced data in our early diagnostics; we did not run a full optimiser sweep. LIKELY QUESTION: why transfer learning? Answer: little data, expensive rounds.");

  // ---------- 5 Federated round (P2)
  s = pres.addSlide({ masterName: "P2" });
  title(s, "One federated round and why non-IID data is hard");
  const steps = [["1", "Send global model", fa.FaCloudDownloadAlt], ["2", "Train locally", fa.FaMicroscope], ["3", "Return weight change", fa.FaCloudUploadAlt], ["4", "Score and aggregate", fa.FaBalanceScale], ["5", "New global model", fa.FaSyncAlt]];
  for (let i = 0; i < steps.length; i++) {
    const x = 0.5 + i * 1.82;
    await circle(s, x + 0.45, 1.2, 0.7, steps[i][2], C.accent1, "FFFFFF");
    s.addText(steps[i][1], { x, y: 1.98, w: 1.6, h: 0.55, fontSize: 12, bold: true, align: "center", color: C.text1, margin: 0, isTextBox: true });
    if (i < steps.length - 1) s.addShape(pres.ShapeType.line, { x: x + 1.2, y: 1.55, w: 0.6, h: 0, line: { color: C.accent5, width: 1.5, endArrowType: "triangle" } });
  }
  card(s, 0.5, 2.75, 4.4, 2.15, C.background2);
  s.addText("Federated averaging (FedAvg)", { x: 0.7, y: 2.85, w: 4.0, h: 0.35, fontSize: 15, bold: true, fontFace: "Cambria", color: C.accent1, margin: 0, isTextBox: true });
  s.addText([{ text: "New model = sum of hospital updates, weighted by how many images each hospital has.", options: { breakLine: true, paraSpaceAfter: 6 } }, { text: "Our rule also multiplies by a trust score (Part 3) and drops hospitals below a trust cutoff.", options: {} }], { x: 0.7, y: 3.25, w: 4.0, h: 1.55, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true });
  card(s, 5.1, 2.75, 4.4, 2.15, C.background2);
  s.addText("Non-IID data", { x: 5.3, y: 2.85, w: 4.0, h: 0.35, fontSize: 15, bold: true, fontFace: "Cambria", color: C.accent2, margin: 0, isTextBox: true });
  s.addText([{ text: "Hospitals differ in size (166 to 9,073 images) and case mix (99% benign to 58% malignant).", options: { breakLine: true, paraSpaceAfter: 6 } }, { text: "Local models drift towards local data, so averaging is harder, and honest outliers look like attackers.", options: {} }], { x: 5.3, y: 3.25, w: 4.0, h: 1.55, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true });
  s.addNotes("PRESENTER 2 (about 1.5 min). Walk the five steps. FedAvg is a weighted average of what each hospital learned. The difficulty is non-IID data: hospitals do not see the same mix of cases, so local training pulls models in different directions. We limit drift with one local epoch per round. We did NOT use FedProx or SCAFFOLD, which target drift directly; they are orthogonal to our trust mechanism and are future work. LIKELY QUESTION: what is a delta? Answer: new local weights minus the global weights the hospital started from.");

  // ---------- 6 Aggregation rules (P2)
  s = pres.addSlide({ masterName: "P2" });
  title(s, "Aggregation rules: what each one trusts");
  const hd6 = { bold: true, color: "FFFFFF", fill: { color: HEX.deep }, fontSize: 12 };
  const rr = [["FedAvg", "Average weighted by image count", "One bad update can dominate"], ["Median", "Middle value of each weight", "Throws away information; slower on skewed data"], ["Trimmed mean", "Drop extremes, then average", "Must guess how many are bad"], ["Krum / Multi-Krum", "Keep updates closest to their neighbours", "Rare honest hospitals look like outliers; a colluding group can fake closeness"], ["Ours: trust-weighted", "Weight = trust score x image count; skip low-trust hospitals", "Needs a few rounds of history"]];
  const cellOpt = (i, bold) => ({ fontSize: 12, bold: !!bold, color: HEX.ink, fill: { color: i === 4 ? "D6EBE8" : (i % 2 ? "FFFFFF" : HEX.mist) } });
  s.addTable([[{ text: "Rule", options: hd6 }, { text: "How it combines updates", options: hd6 }, { text: "Weakness", options: hd6 }], ...rr.map((r, i) => [{ text: r[0], options: cellOpt(i, true) }, { text: r[1], options: cellOpt(i) }, { text: r[2], options: cellOpt(i) }])],
    { x: 0.5, y: 1.2, w: 9.0, colW: [1.9, 3.3, 3.8], rowH: [0.4, 0.5, 0.5, 0.5, 0.65, 0.65], border: { type: "none" }, valign: "middle", margin: 0.08 });
  card(s, 0.5, 4.6, 9.0, 0.55, C.text1);
  s.addText([{ text: "Status: ", options: { bold: true, color: C.accent3 } }, { text: "all rules are implemented to their original definitions; on our synthetic benchmark (5 seeds) no rule is uniformly best, and ours is not more accurate than FedAvg.", options: { color: C.background1 } }], { x: 0.7, y: 4.62, w: 8.6, h: 0.51, fontSize: 12, valign: "middle", margin: 0, isTextBox: true });
  s.addNotes("PRESENTER 2 (about 1.5 min). These are the ways of combining the hospitals' updates. FedAvg is the baseline with no defence. Median and trimmed mean drop extreme values per weight. Krum keeps the update closest to its neighbours. All of these judge one round at a time. Ours multiplies a trust score by image count and skips hospitals below a trust cutoff (the score itself is Part 3). We implemented each baseline exactly as its paper defines it so a comparison would be fair. HONEST RESULT: we ran every rule against every attack on a synthetic benchmark over five seeds. No rule is uniformly best; norm-clipped FedAvg had the top mean in 4 of 8 attack cells, Krum was worst, and our trust-weighted rule never had the top mean. At 30 percent sign-flip it scored 93.9 percent against 95.0 for FedAvg, and against 40 percent colluding attackers it was well below FedAvg (64.2 versus 85.5). So do NOT claim it beats the other rules on accuracy; its value is detection. LIKELY QUESTION: why not just use median? Answer: it discards information and has no memory, so it cannot separate a stable rare-case hospital from an attacker.");

  // ---------- 7 Results over rounds (P2)
  s = pres.addSlide({ masterName: "P2" });
  title(s, "Results: learning curve over 20 rounds");
  const bm = JSON.parse(fs.readFileSync("/Users/pratikshah/Downloads/medchain-ai/results/isic2019_binary/metrics.json"));
  const bl = bm.map(r => String(r.round_index + 1));
  s.addChart(pres.charts.LINE, [
    { name: "Accuracy", labels: bl, values: bm.map(r => +r.accuracy.toFixed(3)) },
    { name: "Macro-F1", labels: bl, values: bm.map(r => +r.macro_f1.toFixed(3)) },
  ], { x: 0.4, y: 1.1, w: 5.6, h: 3.95, chartColors: [HEX.teal, HEX.coral], lineSize: 2.5, lineDataSymbol: "none",
    showLegend: true, legendPos: "b", legendFontSize: 11, legendFontFace: "+mn-lt", legendColor: HEX.ink,
    showTitle: true, title: "Binary task, EfficientNet-B0, held-out images", titleFontSize: 12, titleColor: HEX.ink, titleFontFace: "+mn-lt",
    catAxisLabelColor: HEX.ink, catAxisLabelFontSize: 10, catAxisLabelFontFace: "+mn-lt", valAxisLabelColor: HEX.slate, valAxisLabelFontSize: 10, valAxisLabelFontFace: "+mn-lt",
    valGridLine: { color: "D5DEE0", size: 0.5 }, catGridLine: { style: "none" }, catAxisTitle: "Federated round", showCatAxisTitle: true, catAxisTitleFontSize: 10, catAxisTitleColor: HEX.slate, valAxisMinVal: 0.4, valAxisMaxVal: 0.9 });
  const rs = [["80.6% / 0.778", "Binary, EfficientNet-B0: accuracy / macro-F1"], ["71.5% / 0.498", "8-class, ResNet-18: accuracy / macro-F1"], ["80.1%", "Binary, ViT-B/16 at 20 rounds (not better)"]];
  rs.forEach((q, i) => {
    const y = 1.15 + i * 1.3;
    card(s, 6.2, y, 3.3, 1.18, C.background2);
    s.addText(q[0], { x: 6.35, y: y + 0.05, w: 3.0, h: 0.55, fontSize: 22, bold: true, fontFace: "Cambria", color: C.accent1, valign: "middle", margin: 0, isTextBox: true });
    s.addText(q[1], { x: 6.35, y: y + 0.62, w: 3.0, h: 0.5, fontSize: 11.5, color: C.text1, valign: "top", margin: 0, isTextBox: true });
  });
  s.addNotes("PRESENTER 2 (about 2 min). The curve shows macro-F1 and accuracy on the held-out images after each of the 20 rounds. The curve is flat after about round 3: the pretrained network reaches roughly 80 percent almost at once and extra rounds add little, so say plainly that more rounds did not help here. Binary EfficientNet-B0 ends at 80.6 percent accuracy and 0.778 macro-F1. The 8-class ResNet-18 task ends at 71.5 percent and only 0.498 macro-F1, so rare classes are served poorly, typical of ISIC. Binary is higher because it is an easier, better balanced task, not because the model improved. ViT-B/16 reached 80.1 percent at 20 rounds, so it did not beat EfficientNet-B0. These are single runs (seed 0); differences under about one point are not conclusive. We did not compare with published ISIC leaderboards. TRAP QUESTION: our federated 8-class accuracy (71.5) is above a centralized diagnostic (64.5). That diagnostic used a weighted sampler and 15 epochs and has a higher macro-F1 (0.664), so it is not a fair ceiling; do not present it as the cost of federation.");

  // ---------- 8 Reputation (P3)
  s = pres.addSlide({ masterName: "P3" });
  title(s, "Defence: a trust score that remembers");
  const m = JSON.parse(fs.readFileSync("/Users/pratikshah/Downloads/medchain-ai/results/attack_sign_flip/metrics.json"));
  const rl = m.map(r => String(r.round_index));
  s.addChart(pres.charts.LINE, [
    { name: "Honest clients (mean)", labels: rl, values: m.map(r => +r.mean_reputation_honest.toFixed(3)) },
    { name: "Malicious clients (mean)", labels: rl, values: m.map(r => +r.mean_reputation_malicious.toFixed(3)) },
  ], { x: 0.4, y: 1.1, w: 5.3, h: 2.95, chartColors: [HEX.teal, HEX.coral], lineSize: 2.5, lineDataSymbol: "none",
    showLegend: true, legendPos: "b", legendFontSize: 11, legendFontFace: "+mn-lt", legendColor: HEX.ink,
    showTitle: true, title: "Reputation under a sign-flip attack (3 of 10 clients, seed 0)", titleFontSize: 12, titleColor: HEX.ink, titleFontFace: "+mn-lt",
    catAxisLabelColor: HEX.ink, catAxisLabelFontSize: 10, catAxisLabelFontFace: "+mn-lt", valAxisLabelColor: HEX.slate, valAxisLabelFontSize: 10, valAxisLabelFontFace: "+mn-lt",
    valGridLine: { color: "D5DEE0", size: 0.5 }, catGridLine: { style: "none" }, catAxisTitle: "Federated round", showCatAxisTitle: true, catAxisTitleFontSize: 10, catAxisTitleColor: HEX.slate, valAxisMinVal: 0, valAxisMaxVal: 1 });
  card(s, 0.5, 4.15, 5.2, 0.9, C.background2);
  s.addText([{ text: "score = direction^0.7 x magnitude^0.3", options: { bold: true, fontFace: "Consolas", breakLine: true } }, { text: "reputation = 0.8 x old + 0.2 x score", options: { fontFace: "Consolas" } }], { x: 0.65, y: 4.2, w: 4.9, h: 0.8, fontSize: 12, color: C.text1, valign: "middle", margin: 0, isTextBox: true });
  const st = [["Round 0", "all 3 attackers flagged (seed 0)"], ["1.00 / 0.74", "recall / precision, mean of 5 seeds"], ["93.9%", "accuracy under attack (FedAvg: 95.0%)"]];
  st.forEach((q, i) => {
    const y = 1.15 + i * 1.12;
    card(s, 6.0, y, 3.5, 1.0, C.background2);
    s.addText(q[0], { x: 6.15, y, w: 3.2, h: 0.55, fontSize: 24, bold: true, fontFace: "Cambria", color: C.accent1, valign: "bottom", margin: 0, isTextBox: true });
    s.addText(q[1], { x: 6.15, y: y + 0.55, w: 3.2, h: 0.4, fontSize: 12, color: C.text1, valign: "top", margin: 0, isTextBox: true });
  });
  s.addText("Honest limit: the final-round snapshot shows zero, because reputation recovers as the attack signal fades.", { x: 6.0, y: 4.55, w: 3.5, h: 0.55, fontSize: 11, italic: true, color: C.accent2, margin: 0, isTextBox: true });
  s.addNotes("PRESENTER 3 (about 2 min). A poisoning attack means a hospital sends a corrupted update or trains on corrupted labels. We simulate sign-flip (negate the update), scaling, random noise, label-flip, a colluding group, and an attacker who knows the defence. Single-round rules such as Krum or median judge an update only within one round, so they cannot tell an attacker from an honest hospital with unusual data. We keep a reputation per hospital. Each round we compare its update with the cohort MEDIAN (the mean can be dragged by an attacker): direction by cosine similarity, size by norm ratio, combined as a geometric mean so either can veto. A moving average (beta 0.8, about five rounds of memory) gives the reputation. Result on a controlled benchmark: in seed 0 sign-flip attackers were flagged in round 0 with recall 1.0 and precision 0.6; over five seeds recall was 1.00 and precision 0.74 +/- 0.16 (honest hospitals are sometimes flagged), and the final snapshot is zero. Accuracy was 93.9 percent against 95.0 for FedAvg, so the defence detects but does not improve accuracy. Say this yourself before they ask. WHY GEOMETRIC MEAN: a weighted sum let a sign-flip attacker keep a normal-looking size and hide; recall was 0.00. Fixed and now a regression test. NOT DONE: not run on the real images. The defence-aware attacker evades detection (recall 0.00 at 30 percent) though it did little damage on this benchmark.");

  // ---------- 9 Privacy (P3)
  s = pres.addSlide({ masterName: "P3" });
  title(s, "Privacy and its tension with the defence");
  card(s, 0.5, 1.2, 4.4, 3.0, C.background2);
  await circle(s, 0.7, 1.35, 0.55, fa.FaUserSecret, C.accent1, "FFFFFF");
  s.addText("Differential privacy", { x: 1.4, y: 1.35, w: 3.3, h: 0.55, fontSize: 17, bold: true, fontFace: "Cambria", color: C.text1, valign: "middle", margin: 0, isTextBox: true });
  s.addText([
    { text: "Clip each hospital's update to a fixed size, then add Gaussian noise (order matters).", options: { bullet: true, breakLine: true, paraSpaceAfter: 5 } },
    { text: "A Rényi accountant converts noise and rounds into epsilon.", options: { bullet: true, breakLine: true, paraSpaceAfter: 5 } },
    { text: "Client-level: hides what a hospital contributed, not single images.", options: { bullet: true } },
  ], { x: 0.7, y: 2.05, w: 4.0, h: 2.1, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true });
  card(s, 5.1, 1.2, 4.4, 3.0, C.background2);
  await circle(s, 5.3, 1.35, 0.55, fa.FaBalanceScale, C.accent2, "FFFFFF");
  s.addText("Why privacy hurts the defence", { x: 6.0, y: 1.35, w: 3.4, h: 0.55, fontSize: 17, bold: true, fontFace: "Cambria", color: C.text1, valign: "middle", margin: 0, isTextBox: true });
  s.addText([
    { text: "Noise pushes every update towards random, so honest and malicious updates look alike.", options: { bullet: true, breakLine: true, paraSpaceAfter: 5 } },
    { text: "Mitigations: standardise inside the cohort; a longer memory averages noise out, but reacts more slowly.", options: { bullet: true, breakLine: true, paraSpaceAfter: 5 } },
    { text: "Noise is added before scoring, as a real server would see it.", options: { bullet: true } },
  ], { x: 5.3, y: 2.05, w: 4.0, h: 2.1, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true });
  card(s, 0.5, 4.35, 9.0, 0.7, C.text1);
  s.addText([{ text: "Status: ", options: { bold: true, color: C.accent3 } }, { text: "differential privacy is implemented and unit-tested but switched OFF in the image results; the experiment of epsilon versus detection is not yet run.", options: { color: C.background1 } }], { x: 0.7, y: 4.38, w: 8.6, h: 0.64, fontSize: 12, valign: "middle", margin: 0, isTextBox: true });
  s.addNotes("PRESENTER 3 (about 1.5 min). Differential privacy: clip the whole update so no hospital can have unbounded influence, then add calibrated Gaussian noise. This is CLIENT-level privacy (hides what a hospital contributed), not per-example DP-SGD, so our epsilon is not comparable with Opacus numbers. The tension: noise makes every update look more random, which erodes exactly the signal the trust score uses. Standardising inside the cohort cancels a uniform drop, and a longer memory averages noise but is slower to react. HONEST STATUS: DP is off in the reported image results, and the planned experiment showing epsilon versus detection has not been run, so we claim no privacy guarantee for the reported numbers. LIKELY QUESTION: why add noise before scoring? Answer: because the real server only sees privatised updates; scoring before noising would give an undeployable detection claim.");

  // ---------- 10 Limits and conclusion (DARK, P3)
  s = pres.addSlide({ masterName: "DARK" });
  title(s, "Limits, next steps and takeaway", true);
  const col = (x, head, items, c) => {
    s.addText(head, { x, y: 1.2, w: 4.3, h: 0.4, fontSize: 18, bold: true, fontFace: "Cambria", color: c, margin: 0, isTextBox: true });
    s.addText(items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 6 } })), { x, y: 1.7, w: 4.3, h: 2.3, fontSize: 13.5, color: C.background1, margin: 0, valign: "top", isTextBox: true });
  };
  col(0.5, "Not done yet", ["Attacks and the defence on real images", "Differential privacy together with the defence", "Aggregator comparison on real images (synthetic only so far)", "Seeds for image runs; patient-level split; ViT finished"], C.accent3);
  col(5.2, "Next steps", ["Run the epsilon sweep; repeat the comparison on images", "Report melanoma sensitivity and AUC", "Test an attacker who knows the defence", "Try methods that fix client drift"], C.accent6);
  s.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 4.1, w: 9.0, h: 0.95, fill: { color: C.text2 }, line: { color: C.text2, width: 0 }, rectRadius: 0.08 });
  s.addText("Takeaway: five hospitals can train a working skin-cancer classifier (80.6%) without sharing images, and a memory-based trust score flags poisoned updates (recall 1.0 on a synthetic benchmark), though it does not yet beat simpler rules on accuracy.", { x: 0.7, y: 4.13, w: 8.6, h: 0.9, fontSize: 14, bold: true, color: C.background1, valign: "middle", margin: 0, isTextBox: true });
  s.addNotes("PRESENTER 3 (about 2 min). Be upfront about the limits; it builds trust. The defence has only been shown on a controlled synthetic benchmark; DP was off; the aggregator comparison is synthetic and over five seeds, and the image results are single runs. This is a research prototype, not a medical device, never tested on real hospital data, and ISIC under-represents darker skin. Then give the takeaway sentence and invite questions.");

  await pres.writeFile({ fileName: "MedChainAI_Viva_Presentation.pptx" });
  await applyTheme("MedChainAI_Viva_Presentation.pptx", THEME);
  console.log("ok");
})().catch(e => { console.error(e); process.exit(1); });
