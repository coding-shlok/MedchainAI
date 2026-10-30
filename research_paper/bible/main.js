const { D, h1, p, pb, callout } = require("./lib");
const { Document, Packer, Paragraph, TextRun, AlignmentType, LevelFormat, Footer, PageNumber } = D;
const fs = require("fs");
const cover = [
  new Paragraph({ spacing: { before: 1800, after: 120 }, children: [new TextRun({ text: "MedChain AI", bold: true, size: 72, font: "Calibri", color: "1F3864" })] }),
  new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: "The Project Bible", bold: true, size: 48, font: "Calibri", color: "2E5496" })] }),
  new Paragraph({ spacing: { after: 400 }, children: [new TextRun({ text: "Blockchain-anchored federated learning for skin-lesion classification. Complete interview and defense reference.", italics: true, size: 26, font: "Calibri", color: "666666" })] }),
  p("**Contents**"),
  p("Part 0  Read this first (pitches, how to use)"), p("Part 1  What the project actually is"),
  p("Part 2  Everything we used, did not use, checked, and did not check, and why"),
  p("Part 3  Results, how they were achieved, and how they compare"),
  p("Part 4  Novelty"), p("Part 5  Things you might have missed (inconsistencies, numbers, math, authorship)"),
  p("Part 6  The hardest questions, with answers"), p("Part 7  Every file explained"), p("Appendices  Demo commands, glossary"),
  pb(),
];
const body = [...cover, ...require("./p1"), ...require("./p2"), ...require("./p3"), ...require("./p4")];
const doc = new Document({
  styles: { default: { document: { run: { font: "Calibri", size: 21 } } } },
  numbering: { config: [
    { reference: "bl", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
    { reference: "nl", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 300 } } } }] },
  ] },
  sections: [{
    properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "MedChain AI Project Bible   |   page ", size: 16, color: "888888" }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "888888" })] })] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(process.argv[2], buf); console.log("written", process.argv[2]); });
