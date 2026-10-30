#!/usr/bin/env python3
"""Build the paper in the Springer LNCS Word template, using the template's own styles."""
import json, re, os, shutil, sys, zipfile, struct
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = "/Users/pratikshah/Downloads/splnproc1703s.adaa52e50f06c233fb80 (2).docx"
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "MedChainAI_Springer.docx")
data = json.load(open(os.path.join(HERE, "blocks.json")))
blocks = data["BLOCKS"]

# ---------------- clinical placeholders (filled from results/clinical_metrics.json if present)
clin_path = "/Users/pratikshah/Downloads/medchain-ai/results/clinical_metrics.json"
fill = {}
if os.path.exists(clin_path):
    c = json.load(open(clin_path))
    fill = c.get("placeholders", {})
def fill_ph(t):
    for k, v in fill.items():
        t = t.replace("{{%s}}" % k, v)
    return t

# ---------------- references: Springer style, keyed by "Surname|year"
REFS = {
"Abadi|2016": "Abadi, M., Chu, A., Goodfellow, I., McMahan, H.B., Mironov, I., Talwar, K., Zhang, L.: Deep learning with differential privacy. In: Proceedings of the 2016 ACM SIGSAC Conference on Computer and Communications Security, pp. 308–318. ACM (2016)",
"Agbo|2019": "Agbo, C.C., Mahmoud, Q.H., Eklund, J.M.: Blockchain technology in healthcare: a systematic review. Healthcare 7(2), 56 (2019)",
"Bagdasaryan|2020": "Bagdasaryan, E., Veit, A., Hua, Y., Estrin, D., Shmatikov, V.: How to backdoor federated learning. In: Proceedings of the 23rd International Conference on Artificial Intelligence and Statistics, pp. 2938–2948. PMLR (2020)",
"Benet|2014": "Benet, J.: IPFS – content addressed, versioned, P2P file system. arXiv:1407.3561 (2014)",
"Bhagoji|2019": "Bhagoji, A.N., Chakraborty, S., Mittal, P., Calo, S.: Analyzing federated learning through an adversarial lens. In: Proceedings of the 36th International Conference on Machine Learning, pp. 634–643. PMLR (2019)",
"Bhargavan|2016": "Bhargavan, K., Delignat-Lavaud, A., Fournet, C., Gollamudi, A., Gonthier, G., Kobeissi, N., Kulatova, N., Rastogi, A., Sibut-Pinote, T., Swamy, N., Zanella-Béguelin, S.: Formal verification of smart contracts: short paper. In: Proceedings of the 2016 ACM Workshop on Programming Languages and Analysis for Security, pp. 91–96. ACM (2016)",
"Blanchard|2017": "Blanchard, P., El Mhamdi, E.M., Guerraoui, R., Stainer, J.: Machine learning with adversaries: Byzantine tolerant gradient descent. In: Advances in Neural Information Processing Systems, vol. 30, pp. 119–129. Curran Associates (2017)",
"Bonawitz|2017": "Bonawitz, K., Ivanov, V., Kreuter, B., Marcedone, A., McMahan, H.B., Patel, S., Ramage, D., Segal, A., Seth, K.: Practical secure aggregation for privacy-preserving machine learning. In: Proceedings of the 2017 ACM SIGSAC Conference on Computer and Communications Security, pp. 1175–1191. ACM (2017)",
"Chen|2017": "Chen, T., Li, X., Luo, X., Zhang, X.: Under-optimized smart contracts devour your money. In: 2017 IEEE 24th International Conference on Software Analysis, Evolution and Reengineering (SANER), pp. 442–446. IEEE (2017)",
"Codella|2019": "Codella, N., Rotemberg, V., Tschandl, P., Celebi, M.E., Dusza, S., Gutman, D., Helba, B., Kalloo, A., Liopyris, K., Marchetti, M., Kittler, H., Halpern, A.: Skin lesion analysis toward melanoma detection 2018: a challenge hosted by the International Skin Imaging Collaboration (ISIC). arXiv:1902.03368 (2019)",
"Combalia|2019": "Combalia, M., Codella, N.C.F., Rotemberg, V., Helba, B., Vilaplana, V., Reiter, O., Carrera, C., Barreiro, A., Halpern, A.C., Puig, S., Malvehy, J.: BCN20000: dermoscopic lesions in the wild. arXiv:1908.02288 (2019)",
"Cui|2019": "Cui, Y., Jia, M., Lin, T.-Y., Song, Y., Belongie, S.: Class-balanced loss based on effective number of samples. In: Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition, pp. 9268–9277. IEEE (2019)",
"Dosovitskiy|2021": "Dosovitskiy, A., Beyer, L., Kolesnikov, A., Weissenborn, D., Zhai, X., Unterthiner, T., Dehghani, M., Minderer, M., Heigold, G., Gelly, S., Uszkoreit, J., Houlsby, N.: An image is worth 16x16 words: transformers for image recognition at scale. In: International Conference on Learning Representations (2021)",
"Esteva|2017": "Esteva, A., Kuprel, B., Novoa, R.A., Ko, J., Swetter, S.M., Blau, H.M., Thrun, S.: Dermatologist-level classification of skin cancer with deep neural networks. Nature 542(7639), 115–118 (2017)",
"Fung|2018": "Fung, C., Yoon, C.J.M., Beschastnikh, I.: Mitigating sybils in federated learning poisoning. arXiv:1808.04866 (2018)",
"Goyal|2020": "Goyal, M., Knackstedt, T., Yan, S., Hassanpour, S.: Artificial intelligence-based image classification methods for diagnosis of skin cancer: challenges and opportunities. Comput. Biol. Med. 127, 104065 (2020)",
"He|2016": "He, K., Zhang, X., Ren, S., Sun, J.: Deep residual learning for image recognition. In: Proceedings of the IEEE Conference on Computer Vision and Pattern Recognition, pp. 770–778. IEEE (2016)",
"Kairouz|2021": "Kairouz, P., McMahan, H.B., Avent, B., Bellet, A., Bennis, M., Bhagoji, A.N., et al.: Advances and open problems in federated learning. Found. Trends Mach. Learn. 14(1–2), 1–210 (2021)",
"Li|2020": "Li, T., Sahu, A.K., Zaheer, M., Sanjabi, M., Talwalkar, A., Smith, V.: Federated optimization in heterogeneous networks. Proc. Mach. Learn. Syst. 2, 429–450 (2020)",
"McMahan|2017": "McMahan, B., Moore, E., Ramage, D., Hampson, S., y Arcas, B.A.: Communication-efficient learning of deep networks from decentralized data. In: Proceedings of the 20th International Conference on Artificial Intelligence and Statistics, pp. 1273–1282. PMLR (2017)",
"McMahan|2018": "McMahan, H.B., Ramage, D., Talwar, K., Zhang, L.: Learning differentially private recurrent language models. In: International Conference on Learning Representations (2018)",
"Nguyen|2021": "Nguyen, D.C., Ding, M., Pham, Q.-V., Pathirana, P.N., Le, L.B., Seneviratne, A., Li, J., Niyato, D., Poor, H.V.: Federated learning meets blockchain in edge computing: opportunities and challenges. IEEE Internet Things J. 8(16), 12806–12825 (2021)",
"Price|2019": "Price, W.N., Cohen, I.G.: Privacy in the age of medical big data. Nat. Med. 25(1), 37–43 (2019)",
"Rieke|2020": "Rieke, N., Hancox, J., Li, W., Milletarì, F., Roth, H.R., Albarqouni, S., Bakas, S., Galtier, M.N., Landman, B.A., Maier-Hein, K., Ourselin, S., Sheller, M., Summers, R.M., Trask, A., Xu, D., Baust, M., Cardoso, M.J.: The future of digital health with federated learning. npj Digit. Med. 3, 119 (2020)",
"Tan|2019": "Tan, M., Le, Q.: EfficientNet: rethinking model scaling for convolutional neural networks. In: Proceedings of the 36th International Conference on Machine Learning, pp. 6105–6114. PMLR (2019)",
"Tschandl|2018": "Tschandl, P., Rosendahl, C., Kittler, H.: The HAM10000 dataset, a large collection of multi-source dermatoscopic images of common pigmented skin lesions. Sci. Data 5, 180161 (2018)",
"Weng|2019": "Weng, J., Weng, J., Zhang, J., Li, M., Zhang, Y., Luo, W.: DeepChain: auditable and privacy-preserving deep learning with blockchain-based incentive. IEEE Trans. Dependable Secure Comput. (2019). https://doi.org/10.1109/TDSC.2019.2952332",
"Yan|2019": "Yan, Y., Kawahara, J., Hamarneh, G.: Melanoma recognition via visual attention. In: Information Processing in Medical Imaging, pp. 793–804. Springer (2019)",
"Yin|2018": "Yin, D., Chen, Y., Kannan, R., Bartlett, P.: Byzantine-robust distributed learning: towards optimal statistical rates. In: Proceedings of the 35th International Conference on Machine Learning, pp. 5650–5659. PMLR (2018)",
"Zhao|2018": "Zhao, Y., Li, M., Lai, L., Suda, N., Civin, D., Chandra, V.: Federated learning with non-IID data. arXiv:1806.00582 (2018)",
}
order = []          # keys in first-citation order
def cid(key):
    assert key in REFS, "unknown reference " + key
    if key not in order:
        order.append(key)
    return order.index(key) + 1

PART = re.compile(r'^(cf\. )?([A-Z][A-Za-z\-]+)(?: et al\.| & [A-Z][A-Za-z]+)?, ((?:19|20)\d\d)$')
def convert_cites(t):
    def paren(m):
        parts = [p.strip() for p in m.group(1).split(';')]
        ms = [PART.match(p) for p in parts]
        if not all(ms):
            return m.group(0)
        nums = sorted({cid(f"{x.group(2)}|{x.group(3)}") for x in ms})
        cf = "cf. " if any(x.group(1) for x in ms) else ""
        return "[" + cf + ", ".join(map(str, nums)) + "]"
    t = re.sub(r'\(([^()]*?(?:19|20)\d\d[^()]*?)\)', paren, t)
    def narr(m):
        return f"{m.group(1)} [{cid(m.group(2) + '|' + m.group(3))}]"
    t = re.sub(r'\b([A-Z][A-Za-z\-]+ et al\.) \(((?:19|20)\d\d)\)', lambda m: f"{m.group(1)} [{cid(m.group(1).split()[0] + '|' + m.group(2))}]", t)
    return t

ROMAN = {"I":1,"II":2,"III":3,"IV":4,"V":5,"VI":6,"VII":7,"VIII":8,"IX":9,"X":10}
def convert_refs_numbers(t):
    t = re.sub(r'Sections (IX|VIII|VII|VI|IV|V|III|II|I)–(IX|VIII|VII|VI|IV|V|III|II|I)\b', lambda m: f"Sections {ROMAN[m.group(1)]}–{ROMAN[m.group(2)]}", t)
    t = re.sub(r'Section (IX|VIII|VII|VI|IV|V|III|II|I)(?:-([A-G]))?\b', lambda m: f"Section {ROMAN[m.group(1)]}" + (f".{ord(m.group(2))-64}" if m.group(2) else ""), t)
    t = re.sub(r'\bTable (VI|IV|V|III|II|I)\b', lambda m: f"Table {ROMAN[m.group(1)]}", t)
    t = re.sub(r'\bTABLE (VI|IV|V|III|II|I)\b', lambda m: f"Table {ROMAN[m.group(1)]}", t)
    return t
def prep(t):
    return fill_ph(convert_refs_numbers(convert_cites(t)))

# ---------------- xml helpers
def esc(t): return escape(t)
def run(t, b=False, i=False, sz=None, sup=False, style=None):
    rpr = ""
    if style: rpr += f'<w:rStyle w:val="{style}"/>'
    if b: rpr += "<w:b/>"
    if i: rpr += "<w:i/>"
    if sz: rpr += f'<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/>'
    if sup: rpr += '<w:vertAlign w:val="superscript"/>'
    return f'<w:r>{"<w:rPr>"+rpr+"</w:rPr>" if rpr else ""}<w:t xml:space="preserve">{esc(t)}</w:t></w:r>'
def para(style, runs, ppr_extra=""):
    st = f'<w:pStyle w:val="{style}"/>' if style else ""
    return f'<w:p><w:pPr>{st}{ppr_extra}</w:pPr>{runs}</w:p>'

# ---------------- tables (LNCS look: heavy top/bottom rule, light rule under header)
def cell_xml(text_or_runs, w, top=None, bottom=None, align="center", sz=18, bold=False, raw=None):
    borders = "<w:tcBorders>"
    borders += f'<w:top w:val="single" w:sz="{top}" w:space="0" w:color="000000"/>' if top else '<w:top w:val="nil"/>'
    borders += '<w:left w:val="nil"/>'
    borders += f'<w:bottom w:val="single" w:sz="{bottom}" w:space="0" w:color="000000"/>' if bottom else '<w:bottom w:val="nil"/>'
    borders += '<w:right w:val="nil"/></w:tcBorders>'
    body = raw if raw is not None else f'<w:p><w:pPr><w:ind w:firstLine="0"/><w:jc w:val="{align}"/></w:pPr>{run(text_or_runs, b=bold, sz=sz)}</w:p>'
    return f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/>{borders}<w:vAlign w:val="center"/></w:tcPr>{body}</w:tc>'
def scale(widths, target=8400):
    tot = sum(widths); f = min(1.0, target / tot) if tot > target else target / tot * 0 + 1.0
    if tot < 5200: f = 5200 / tot
    if tot > target: f = target / tot
    return [int(w * f) for w in widths]
def table_xml(widths, rows, small=False):
    ws = scale(widths); sz = 15 if small else 18
    grid = "".join(f'<w:gridCol w:w="{w}"/>' for w in ws)
    out = [f'<w:tbl><w:tblPr><w:tblW w:w="{sum(ws)}" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="50" w:type="dxa"/><w:right w:w="50" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>{grid}</w:tblGrid>']
    for ri, r in enumerate(rows):
        last = ri == len(rows) - 1
        top = 12 if ri == 0 else None
        bottom = 6 if ri == 0 else (12 if last else None)
        cells = "".join(cell_xml(c, ws[ci], top, bottom, "left" if ci == 0 else "center", sz, bold=(ri == 0)) for ci, c in enumerate(r))
        out.append(f'<w:tr><w:trPr><w:cantSplit/><w:jc w:val="center"/></w:trPr>{cells}</w:tr>')
    out.append('</w:tbl>')
    return "".join(out)
def table2_xml(header, rows):
    widths = [1200] + [1000] * (len(header) - 1)
    ws = scale(widths, 8600); sz = 16
    grid = "".join(f'<w:gridCol w:w="{w}"/>' for w in ws)
    out = [f'<w:tbl><w:tblPr><w:tblW w:w="{sum(ws)}" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>{grid}</w:tblGrid>']
    out.append('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + "".join(cell_xml(h, ws[i], 12, 6, "left" if i == 0 else "center", sz, bold=True) for i, h in enumerate(header)) + '</w:tr>')
    for ri, r in enumerate(rows):
        last = ri == len(rows) - 1
        bottom = 12 if last else None
        cells = [cell_xml(r["label"], ws[0], None, bottom, "left", sz)]
        for ci, c in enumerate(r["cells"]):
            raw = (f'<w:p><w:pPr><w:ind w:firstLine="0"/><w:jc w:val="center"/></w:pPr>{run(c["mean"], b=c["best"], sz=sz)}</w:p>'
                   f'<w:p><w:pPr><w:ind w:firstLine="0"/><w:jc w:val="center"/></w:pPr>{run("±" + c["sd"], sz=13)}</w:p>')
            cells.append(cell_xml("", ws[ci + 1], None, bottom, raw=raw))
        out.append('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + "".join(cells) + '</w:tr>')
    out.append('</w:tbl>')
    return "".join(out)

# ---------------- images
def png_size(path):
    with open(path, "rb") as f:
        f.read(16); return struct.unpack(">II", f.read(8))
images = []   # (rid, name, path)
def image_xml(path, wpx, hpx, idx):
    rid = f"rIdImg{idx}"; name = f"image{idx}.png"
    images.append((rid, name, path))
    cx, cy = int(wpx * 9525), int(hpx * 9525)
    return (f'<w:p><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="0"/><w:ind w:firstLine="0"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing>'
            f'<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/><wp:docPr id="{100+idx}" name="Figure {idx}"/>'
            f'<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>'
            f'<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            f'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="{100+idx}" name="{name}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'
            f'</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>')

# ---------------- build body
TITLE = "MedChain AI: Federated Skin-Lesion Classification with Update-Trust Scoring and Auditable Provenance for Smart Healthcare"
KEYWORDS = "Federated learning, Smart healthcare, Skin lesion classification, Decision support, Byzantine robustness, Differential privacy, Blockchain."
parts = []
parts.append(para("papertitle", run(TITLE)))
authors = ["Shlok Shah", "Rajvi Mahidhar", "Chahak Daga", "Shakila Shaikh", "Deepti Reddy"]
parts.append(para("author", ", ".join([""]) if False else (run(", ".join(authors[:-1]) + " and " + authors[-1]) + run("1", sup=True))))
parts.append(para("address", run("1", sup=True) + run(" Mukesh Patel School of Technology Management & Engineering, SVKM's NMIMS, Mumbai, India")))
parts.append(para("address", run("shlokshah1310@gmail.com, rnmahidhar@gmail.com, chahakdaga@gmail.com, shakila.shaikh@nmims.edu, deepti.reddy@nmims.edu", style="e-mail")))
parts.append(para("abstract", run("Abstract. ", b=True) + run(prep(data["abstractText"])), '<w:spacing w:after="0"/><w:ind w:firstLine="0"/>'))
parts.append(para("keywords", run("Keywords:", b=True) + run(" " + KEYWORDS)))

first = True            # next paragraph is first after heading/table/figure -> p1a
img_idx = 0
bullets_used = False
i = 0
n = len(blocks)
def next_is_table(k): return k + 1 < n and blocks[k + 1]["t"] in ("table", "table2")
tcount = 0
while i < n:
    b = blocks[i]; t = b["t"]
    if t == "h1":
        parts.append(para("heading1", run(b["text"]), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr>')); first = True
    elif t == "h1u":
        parts.append(para("heading1", run(b["text"]), '<w:numPr><w:numId w:val="0"/></w:numPr><w:ind w:left="0" w:firstLine="0"/>')); first = True
    elif t == "h2":
        parts.append(para("heading2", run(b["text"]), '<w:numPr><w:ilvl w:val="1"/><w:numId w:val="2"/></w:numPr>')); first = True
    elif t == "p":
        parts.append(para("p1a" if first else None, run(prep(b["text"])))); first = False
    elif t == "bullet":
        parts.append(para(None, run(prep(b["text"])), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="5"/></w:numPr><w:ind w:left="454" w:hanging="227"/><w:spacing w:after="40"/>')); bullets_used = True
    elif t in ("table", "table2"):
        # caption follows in the block list -> emit caption above the table
        cap = blocks[i + 1] if i + 1 < n and blocks[i + 1]["t"] == "caption" else None
        if cap:
            txt = prep(cap["text"])
            m = re.match(r'(?:TABLE|Table) (\d+)\.\s*(.*)', txt, re.S)
            num, rest = (m.group(1), m.group(2)) if m else ("", txt)
            parts.append(para("tablecaption", run(f"Table {num}. ", b=True) + run(rest)))
        if t == "table":
            rows = [[prep(c) if isinstance(c, str) else str(c) for c in r] for r in b["rows"]]
            parts.append(table_xml(b["widths"], rows, b.get("small", False)))
        else:
            parts.append(table2_xml(b["header"], b["rows"]))
        parts.append('<w:p><w:pPr><w:spacing w:after="0"/></w:pPr></w:p>')
        if cap: i += 1
        first = True
    elif t == "img":
        img_idx += 1
        parts.append(image_xml(b["path"], b["width"], b["height"], img_idx))
        cap = blocks[i + 1] if i + 1 < n and blocks[i + 1]["t"] == "caption" else None
        if cap:
            txt = prep(cap["text"])
            m = re.match(r'Fig\. (\d+)\.\s*(.*)', txt, re.S)
            num, rest = (m.group(1), m.group(2)) if m else ("", txt)
            parts.append(para("figurecaption", run(f"Fig. {num}. ", b=True) + run(rest), '<w:jc w:val="both"/>'))
            i += 1
        first = True
    elif t == "caption":   # orphan caption
        parts.append(para("figurecaption", run(prep(b["text"])))); first = True
    i += 1

# references
parts.append(para("heading1", run("References"), '<w:numPr><w:numId w:val="0"/></w:numPr><w:ind w:left="0" w:firstLine="0"/>'))
assert len(order) == len(REFS), f"uncited references: {set(REFS) - set(order)}"
for k in order:
    parts.append(para("referenceitem", run(REFS[k] + ".")))

sect = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1758" w:right="1440" w:bottom="1361" w:left="1440" w:header="709" w:footer="709" w:gutter="0"/><w:cols w:space="708"/></w:sectPr>'

# ---------------- package from template
work = os.path.join(HERE, "_work")
shutil.rmtree(work, ignore_errors=True); os.makedirs(work)
with zipfile.ZipFile(TEMPLATE) as z: z.extractall(work)
doc = open(os.path.join(work, "word/document.xml"), encoding="utf8").read()
head = doc[:doc.index("<w:body>") + len("<w:body>")]
for ns in ('xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"',):
    if ns not in head: head = head.replace("<w:document ", "<w:document " + ns + " ", 1)
for ns in ('xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"',):
    pass
if 'xmlns:r=' not in head: head = head.replace("<w:document ", '<w:document xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ', 1)
open(os.path.join(work, "word/document.xml"), "w", encoding="utf8").write(head + "".join(parts) + sect + "</w:body></w:document>")

# media + rels + content types
os.makedirs(os.path.join(work, "word/media"), exist_ok=True)
rels = open(os.path.join(work, "word/_rels/document.xml.rels"), encoding="utf8").read()
rels = re.sub(r'<Relationship Id="rId5"[^>]*chart[^>]*/>', "", rels)
add = ""
for rid, name, path in images:
    shutil.copy(path, os.path.join(work, "word/media", name))
    add += f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/{name}"/>'
open(os.path.join(work, "word/_rels/document.xml.rels"), "w", encoding="utf8").write(rels.replace("</Relationships>", add + "</Relationships>"))
shutil.rmtree(os.path.join(work, "word/charts"), ignore_errors=True)
ct = open(os.path.join(work, "[Content_Types].xml"), encoding="utf8").read()
ct = re.sub(r'<Override PartName="/word/charts/chart1.xml"[^>]*/>', "", ct)
if 'Extension="png"' not in ct:
    ct = ct.replace('<Default Extension="xml"', '<Default Extension="png" ContentType="image/png"/><Default Extension="xml"', 1)
open(os.path.join(work, "[Content_Types].xml"), "w", encoding="utf8").write(ct)

# bullet numbering
num = open(os.path.join(work, "word/numbering.xml"), encoding="utf8").read()
bullet_abs = '<w:abstractNum w:abstractNumId="9"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="454" w:hanging="227"/></w:pPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:hint="default"/></w:rPr></w:lvl></w:abstractNum>'
k = num.index("<w:num ")
num = num[:k] + bullet_abs + num[k:]
num = num.replace("</w:numbering>", '<w:num w:numId="5"><w:abstractNumId w:val="9"/></w:num></w:numbering>')
open(os.path.join(work, "word/numbering.xml"), "w", encoding="utf8").write(num)

# zip
if os.path.exists(OUT): os.remove(OUT)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    ctp = os.path.join(work, "[Content_Types].xml"); z.write(ctp, "[Content_Types].xml")
    for root, _, files in os.walk(work):
        for f in files:
            full = os.path.join(root, f); arc = os.path.relpath(full, work)
            if arc != "[Content_Types].xml": z.write(full, arc)
shutil.rmtree(work, ignore_errors=True)
print("written", OUT, "| refs:", len(order), "| images:", len(images))
