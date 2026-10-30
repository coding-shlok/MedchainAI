const D = require("docx");
const { Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, PageBreak } = D;
const F = "Calibri", NAVY = "1F3864", BLUE = "2E5496";
function parse(text, o = {}) {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map(s => s.startsWith("**")
    ? new TextRun({ text: s.slice(2, -2), bold: true, size: 23, font: F, ...o })
    : new TextRun({ text: s, size: 23, font: F, ...o }));
}
const h1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 320, after: 120 }, children: [new TextRun({ text: t, bold: true, size: 30, font: F, color: NAVY })] });
const h2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 80 }, children: [new TextRun({ text: t, bold: true, size: 24, font: F, color: BLUE })] });
const h3 = t => new Paragraph({ spacing: { before: 150, after: 50 }, children: [new TextRun({ text: t, bold: true, size: 23, font: F, color: "444444" })] });
const p = (t, o) => new Paragraph({ spacing: { after: 140 }, alignment: AlignmentType.LEFT, children: parse(t, o) });
const b = t => new Paragraph({ numbering: { reference: "bl", level: 0 }, spacing: { after: 90 }, children: parse(t) });
const n = t => new Paragraph({ numbering: { reference: "nl", level: 0 }, spacing: { after: 90 }, children: parse(t) });
const code = t => new Paragraph({ spacing: { before: 30, after: 90 }, shading: { fill: "F2F2F2" }, children: t.split("\n").map((l, i) => new TextRun({ text: l, break: i ? 1 : 0, font: "Consolas", size: 18 })) });
const file = t => new Paragraph({ spacing: { before: 220, after: 50 }, keepNext: true, shading: { fill: "E7EDF7" }, children: [new TextRun({ text: t, bold: true, font: "Consolas", size: 20, color: NAVY })] });
const pb = () => new Paragraph({ children: [new PageBreak()] });
const callout = (label, t) => new Paragraph({ spacing: { before: 80, after: 120 }, shading: { fill: "FFF4D6" }, children: [new TextRun({ text: label + " ", bold: true, size: 23, font: F, color: "8A5A00" }), ...parse(t)] });
const cell = (t, o = {}) => new TableCell({ width: o.w ? { size: o.w, type: WidthType.PERCENTAGE } : undefined, shading: o.hd ? { fill: NAVY } : undefined,
  children: [new Paragraph({ children: [new TextRun({ text: t, size: 21, font: F, bold: !!o.hd, color: o.hd ? "FFFFFF" : "111111" })] })] });
const table = (hd, rows, w) => [new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [
  new TableRow({ tableHeader: true, children: hd.map((h, i) => cell(h, { hd: 1, w: w && w[i] })) }),
  ...rows.map(r => new TableRow({ children: r.map((c, i) => cell(c, { w: w && w[i] })) }))] }), new Paragraph({ spacing: { after: 100 }, children: [] })];
// Q&A helper: question bold heading + answer paragraphs
const qa = (q, ...ans) => [h3("Q. " + q), ...ans.map(a => p(a))];
module.exports = { D, h1, h2, h3, p, b, n, code, file, pb, callout, table, qa };
