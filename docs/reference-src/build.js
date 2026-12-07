// Assemble fragments -> .docx. Usage: node build.js <out.docx> [pages.json]
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType, LevelFormat, Footer, PageNumber,
  PositionalTab, PositionalTabAlignment, PositionalTabRelativeTo, PositionalTabLeader,
  TabStopType, TabStopPosition, Tab, LineRuleType,
} = require("docx");

const DIR = __dirname;
const FR = path.join(DIR, "fragments");
const out = process.argv[2];
const pages = process.argv[3] && fs.existsSync(process.argv[3]) ? JSON.parse(fs.readFileSync(process.argv[3], "utf8")) : null;

// ---------- sources ----------
const front = fs.readFileSync(path.join(FR, "s00-front.md"), "utf8");
const frontBlocks = {};
{
  let cur = null;
  for (const line of front.split("\n")) {
    const m = line.match(/^# (.+)$/);
    if (m) { cur = m[1].trim(); frontBlocks[cur] = []; continue; }
    if (cur) frontBlocks[cur].push(line);
  }
}
const frag = (f) => {
  const p = path.join(FR, f);
  if (!fs.existsSync(p)) throw new Error("missing fragment " + f);
  return fs.readFileSync(p, "utf8").split("\n");
};
const fb = (k) => { if (!frontBlocks[k]) throw new Error("front block " + k); return frontBlocks[k]; };

const sub = (title, lines) => [`## ${title}`, "", ...lines, ""];
const ALL_SECTIONS = [
  { h: "Overview", lines: fb("Overview") },
  { h: "Conventions used across the whole project", lines: fb("Conventions used across the whole project") },
  // Numbered sections follow the sidebar (src/config/navigation.ts, navGroups) in order: one section per
  // sidebar item or group, with its sidebar items as "##" sub-headings (named exactly as their nav label;
  // only "##" goes on the contents page). Screens with no sidebar item use "###".
  // Fragment file names keep their sNN prefixes; this array alone sets order and numbering.
  { h: "1. Sign-in, Shell and Profile", lines: frag("s01-auth-shell.md") },
  { h: "2. Dashboard", lines: frag("s02-dashboard.md") },
  { h: "3. Daily Summary", lines: frag("s03-daily-summary.md") },
  { h: "4. Daily Reports", lines: frag("s04-daily-reports.md") },
  { h: "5. Sales Incharge", lines: frag("s05-sales-incharge.md") },
  { h: "6. Distributor Management", lines: frag("s06-distributor-management.md") },
  { h: "7. Retailer Management", lines: frag("s07-retailer-management.md") },
  { h: "8. Retailer Analytics", lines: frag("s08-retailer-analytics.md") },
  { h: "9. Beat Creation", lines: frag("s09-beat-creation.md") },
  { h: "10. Journey Management", lines: [...frag("s10a-journey-plans.md"), "", ...frag("s10b-journey-live.md")] },
  { h: "11. Location Tracking", lines: frag("s11-location-tracking.md") },
  { h: "12. Field Requests", lines: frag("s12-field-requests.md") },
  { h: "13. Master Management", lines: frag("s13-master-management.md") },
  { h: "14. Notifications", lines: frag("s14-notifications.md") },
  { h: "15. Third-party services & library usage", lines: fb("Third-party services & library usage") },
];
const requestedSections = (process.env.DOC_SECTION_FILTER || "").split("|").map((s) => s.trim()).filter(Boolean);
// DOC_SECTION_FILTER builds a partial document: "|"-separated titles, matched with or without their
// "N. " prefix. Sections follow the filter's order and numbered ones are renumbered 1, 2, 3...
const bareTitle = (h) => h.replace(/^\d+\.\s+/, "");
const SECTIONS = requestedSections.length
  ? (() => {
      let n = 0;
      return requestedSections.map((req) => {
        const s = ALL_SECTIONS.find((x) => x.h === req || bareTitle(x.h) === bareTitle(req));
        if (!s) throw new Error("DOC_SECTION_FILTER: unknown section " + req);
        if (s.h === "Overview") return { ...s, lines: [...s.lines, "", "This is a partial edition: it contains only the sections listed on the contents page. Every screen is documented in `docs/Rajani-Group-Sales-Admin-Portal-Technical-Reference.docx`."] };
        return /^\d+\.\s/.test(s.h) ? { ...s, h: `${++n}. ${bareTitle(s.h)}` } : s;
      });
    })()
  : ALL_SECTIONS;
const DOCUMENT_TITLE = process.env.DOC_TITLE || "Rajani Group Sales Admin Portal — Technical Reference";

// ---------- styling constants ----------
// Arial / Courier New: LibreOffice substitutes the metric-compatible Liberation Sans / Mono,
// so Word and LibreOffice lay the pages out identically and the contents page numbers hold.
const FONT = "Arial", MONO = "Courier New";
const BODY = 20; // half-points (10pt)
const LINE = 288; // 1.2 line spacing
const PAGE_W = 11906, PAGE_H = 16838, MARGIN = 1247; // A4, 2.2 cm margins
const CONTENT_W = PAGE_W - 2 * MARGIN;
const NAVY = "1F3864", ACCENT = "2E75B6", TEXT = "262626", MUTED = "595959", RULE = "D0D7E2";
const HEAD_FILL = NAVY, ZEBRA_FILL = "F4F7FB", CODE_FILL = "EEF1F5", CODE_TEXT = "1F2D3D";
const h1 = (text, pageBreakBefore) => new Paragraph({
  heading: HeadingLevel.HEADING_1, pageBreakBefore, keepNext: true,
  spacing: { before: 0, after: 280 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: ACCENT, space: 6 } },
  children: runs(text, { size: 34, bold: true, color: NAVY }),
});

// ---------- inline parser ----------
function runs(text, base = {}) {
  const out = [];
  let i = 0, bold = !!base.bold, ital = !!base.italics, buf = "";
  const size = base.size || BODY;
  const flush = () => { if (buf) { out.push(new TextRun({ text: buf, bold, italics: ital, font: FONT, size, color: base.color || TEXT })); buf = ""; } };
  while (i < text.length) {
    const c = text[i];
    if (c === "\\" && i + 1 < text.length && "`*|".includes(text[i + 1])) { buf += text[i + 1]; i += 2; continue; }
    if (c === "`") {
      const j = text.indexOf("`", i + 1);
      if (j > i) {
        flush();
        // On a dark fill (table header, white text) the light code shading would leave white-on-light-grey,
        // so there the code span keeps the white text and drops its own background.
        const onDark = base.color === "FFFFFF";
        out.push(new TextRun({ text: text.slice(i + 1, j), font: MONO, size: size - 1, bold, italics: ital, color: onDark ? base.color : CODE_TEXT,
          ...(onDark ? {} : { shading: { type: ShadingType.CLEAR, color: "auto", fill: CODE_FILL } }) }));
        i = j + 1; continue;
      }
    }
    if (c === "*" && text[i + 1] === "*") { flush(); bold = !bold; i += 2; continue; }
    if (c === "*" && ((!ital && /\S/.test(text[i + 1] || "")) || (ital && /\S/.test(text[i - 1] || "")))) { flush(); ital = !ital; i += 1; continue; }
    buf += c; i++;
  }
  flush();
  return out;
}

// split table row on | outside backticks
function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells = []; let cur = "", inCode = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\" && s[i + 1] === "|") { cur += "\\|"; i++; continue; }
    if (c === "`") inCode = !inCode;
    if (c === "|" && !inCode) { cells.push(cur.trim()); cur = ""; continue; }
    cur += c;
  }
  cells.push(cur.trim());
  return cells;
}

function makeTable(rows) {
  const header = rows[0];
  const body = rows.slice(2).filter((r) => r.some((c) => c !== ""));
  const n = header.length;
  const norm = (r) => { const x = r.slice(0, n); while (x.length < n) x.push(""); return x; };
  const all = [header, ...body.map(norm)];
  const len = (s) => s.replace(/[`*]/g, "").length;
  const weights = [];
  for (let c = 0; c < n; c++) {
    const lens = all.map((r) => len(r[c] || ""));
    const avg = lens.reduce((a, b) => a + b, 0) / lens.length;
    const mx = Math.max(...lens);
    weights.push(Math.max(6, Math.min(60, (avg * 0.6 + Math.min(mx, 60) * 0.4))));
  }
  const tot = weights.reduce((a, b) => a + b, 0);
  const longest = (c) => Math.max(...all.map((r) => Math.max(0, ...String(r[c] || "").replace(/[`*]/g, "").split(/\s+/).map((w) => w.length))));
  const minW = []; for (let c = 0; c < n; c++) minW.push(Math.max(900, Math.min(2400, longest(c) * 105 + 200)));
  let widths = weights.map((w, c) => Math.max(minW[c], Math.floor((w / tot) * CONTENT_W)));
  const sum = widths.reduce((a, b) => a + b, 0);
  widths = widths.map((w) => Math.floor((w * CONTENT_W) / sum));
  widths[widths.length - 1] += CONTENT_W - widths.reduce((a, b) => a + b, 0);
  const border = { style: BorderStyle.SINGLE, size: 4, color: RULE };
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const borders = { top: border, bottom: border, left: none, right: none };
  const mk = (cells, isHead, idx) => new TableRow({
    tableHeader: isHead, cantSplit: true,
    children: cells.map((t, ci) => new TableCell({
      width: { size: widths[ci], type: WidthType.DXA }, borders,
      shading: isHead ? { type: ShadingType.CLEAR, color: "auto", fill: HEAD_FILL }
        : idx % 2 ? { type: ShadingType.CLEAR, color: "auto", fill: ZEBRA_FILL } : undefined,
      margins: { top: 70, bottom: 70, left: 110, right: 110 },
      children: [new Paragraph({ spacing: { before: 0, after: 0, line: 252 }, children: runs(t, { size: 17, bold: isHead, color: isHead ? "FFFFFF" : undefined }) })],
    })),
  });
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: widths,
    rows: [mk(norm(header), true, 0), ...body.map((r, k) => mk(norm(r), false, k))],
  });
}

// ---------- block parser ----------
const tocEntries = []; // {level, text}
function renderSection(sec, first) {
  const kids = [];
  const notes = [];
  // Conventions follows the short Overview on the same page; every numbered section starts a new page
  const sameAsPrev = sec.h.startsWith("Conventions");
  const head = h1(sec.h, !first && !sameAsPrev);
  if (sameAsPrev) kids.push(new Paragraph({ spacing: { before: 240, after: 0 }, children: [] }));
  kids.push(head);
  tocEntries.push({ level: 1, text: sec.h });
  const L = sec.lines;
  let i = 0, para = [];
  const flushPara = () => { if (para.length) { kids.push(new Paragraph({ spacing: { after: 160, line: LINE }, children: runs(para.join(" ")) })); para = []; } };
  while (i < L.length) {
    const raw = L[i]; const line = raw.replace(/\s+$/, "");
    if (line.trim() === "") { flushPara(); i++; continue; }
    if (/^# /.test(line)) { flushPara(); i++; continue; } // stray H1 in fragment: ignore
    let m;
    if ((m = line.match(/^#{2,3} (.+)$/))) {
      flushPara();
      const t = m[1].trim();
      kids.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 360, after: 140 }, children: runs(t, { size: 26, bold: true, color: ACCENT }) }));
      // "##" sub-headings (sidebar submenus) are listed on the contents page under their section.
      if (/^## /.test(line)) tocEntries.push({ level: 2, text: t });
      i++; continue;
    }
    if ((m = line.match(/^>>\s?(.*)$/))) { flushPara(); notes.push(m[1].trim()); i++; continue; }
    if (/^\s*\|/.test(line)) {
      flushPara();
      const rows = [];
      while (i < L.length && /^\s*\|/.test(L[i])) { rows.push(splitRow(L[i])); i++; }
      if (rows.length >= 2) { kids.push(makeTable(rows)); kids.push(new Paragraph({ spacing: { after: 160 }, children: [] })); }
      continue;
    }
    if ((m = line.match(/^(\s*)[-*] (.+)$/)) && !/^\*\*/.test(line.trim())) {
      flushPara();
      const lvl = m[1].length >= 2 ? 1 : 0;
      kids.push(new Paragraph({ numbering: { reference: "bul", level: lvl }, spacing: { after: 80, line: LINE }, children: runs(m[2]) }));
      i++; continue;
    }
    // screen title: a line that is entirely bold
    if (/^\*\*[^]*\*\*$/.test(line.trim()) && !/^\*\*(Purpose|How it works):?\*\*/.test(line.trim()) && (line.trim().match(/\*\*/g) || []).length === 2) {
      flushPara();
      kids.push(new Paragraph({ keepNext: true, spacing: { before: 320, after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: RULE, space: 4 } }, children: runs(line.trim(), { size: 23, color: NAVY }) }));
      i++; continue;
    }
    if (/^\*\*(Purpose|How it works):?\*\*/.test(line.trim())) { flushPara(); kids.push(new Paragraph({ spacing: { after: 100, line: LINE }, keepNext: /How it works/.test(line), children: runs(line.trim()) })); i++; continue; }
    para.push(line.trim()); i++;
  }
  flushPara();
  if (notes.length) {
    kids.push(new Paragraph({ keepNext: true, spacing: { before: 400, after: 120 },
      border: { top: { style: BorderStyle.SINGLE, size: 6, color: RULE, space: 8 } },
      children: runs("Notes — legacy variants, suspected bugs and inconsistencies", { bold: true, size: 20, color: MUTED }) }));
    for (const n of notes) kids.push(new Paragraph({ numbering: { reference: "bul", level: 0 }, spacing: { after: 80, line: 264 }, children: runs(n, { italics: true, size: 18, color: MUTED }) }));
  }
  return kids;
}

const bodyKids = [];
SECTIONS.forEach((s, idx) => bodyKids.push(...renderSection(s, idx === 0)));

// ---------- title + TOC ----------
// cover page
const [titleMain, titleSub] = DOCUMENT_TITLE.split(/\s+—\s+/);
const coverKids = [
  new Paragraph({ spacing: { before: 3600, after: 160, line: 240, lineRule: LineRuleType.AUTO }, children: [new TextRun({ text: (titleSub || "Technical Reference").toUpperCase(), font: FONT, size: 22, bold: true, color: ACCENT, characterSpacing: 40 })] }),
  new Paragraph({ spacing: { before: 0, after: 240, line: 240, lineRule: LineRuleType.AUTO }, children: [new TextRun({ text: titleMain, font: FONT, size: 60, bold: true, color: NAVY })] }),
  new Paragraph({ spacing: { after: 360 }, border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: ACCENT, space: 1 } }, children: [] }),
  new Paragraph({ spacing: { after: 120, line: LINE, lineRule: LineRuleType.AUTO }, children: [new TextRun({ text: "Module documentation for the Rajani Group Sales Admin web portal: purpose, behaviour, API calls and payloads of each routed screen.", font: FONT, size: 24, color: MUTED })] }),
];

// contents page: dot leaders to a right-aligned page number
const tocKids = [
  new Paragraph({ pageBreakBefore: true, spacing: { after: 320 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: ACCENT, space: 6 } }, children: [new TextRun({ text: "Contents", font: FONT, size: 34, bold: true, color: NAVY })] }),
];

// Google Docs drops tab leaders on import, so the dots are written as real characters, sized from
// Arial glyph widths (arial-widths.json, read from the metric-compatible Liberation Sans). The dot-leader
// tab stays, so Word/LibreOffice fill the small slack after them seamlessly.
const AW = JSON.parse(fs.readFileSync(path.join(__dirname, "arial-widths.json"), "utf8"));
const twipsOf = (text, size, bold) => {
  const w = bold ? AW.bold : AW.regular;
  let units = 0;
  text.split(/(`[^`]*`)/).forEach((seg) => {
    if (/^`.*`$/.test(seg)) units += (seg.length - 2) * 600; // code spans render in Courier New
    else for (const ch of seg.replace(/\*\*/g, "")) units += w[ch] ?? 556;
  });
  return (units * size * 10) / 1000; // size is in half-points; 20 twips per point
};
// Layout per line: title, TAB, dots, TAB, page. The dots sit right-aligned on a stop just before the
// page-number column, so every dot run ends at the same x whatever the viewer's text metrics; any width
// estimate error only shows as a small gap after the title (filled by the leader in Word/LibreOffice).
const TOC_DOTS_END = CONTENT_W - 560; // room for a 3-digit page number
const TOC_SLACK = 360; // gap kept after the title so the dots never collide with it
const tocLineTabs = [
  { type: TabStopType.RIGHT, position: TOC_DOTS_END, leader: "dot" },
  { type: TabStopType.RIGHT, position: CONTENT_W },
];
tocEntries.forEach((e, k) => {
  const pg = pages ? String(pages[k] ?? "") : "00";
  const top = e.level === 1;
  const sz = top ? 21 : 19;
  const indent = top ? 0 : 400;
  const free = TOC_DOTS_END - indent - twipsOf(e.text, sz, top) - TOC_SLACK;
  const dots = ".".repeat(Math.max(3, Math.floor(free / twipsOf(".", sz, top))));
  tocKids.push(new Paragraph({
    tabStops: tocLineTabs, keepNext: top && k < tocEntries.length - 1,
    indent: { left: indent },
    spacing: { before: top ? 140 : 0, after: top ? 40 : 30 },
    children: [
      ...runs(e.text, { size: sz, bold: top, color: top ? NAVY : TEXT }),
      new TextRun({ children: [new Tab(), dots], font: FONT, size: sz, bold: top, color: MUTED }),
      new TextRun({ children: [new Tab(), pg], font: FONT, size: sz, bold: top, color: top ? NAVY : MUTED }),
    ],
  }));
});
const titleKids = [...coverKids, ...tocKids];
// first body heading must start a new page after the TOC
bodyKids[0] = h1(SECTIONS[0].h, true);

const footerPara = new Paragraph({
  tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
  border: { top: { style: BorderStyle.SINGLE, size: 4, color: RULE, space: 6 } },
  children: [
    new TextRun({ children: [new Tab(), "Page ", PageNumber.CURRENT], font: FONT, size: 16, color: MUTED }),
  ],
});

const doc = new Document({
  creator: "", title: DOCUMENT_TITLE, description: "",
  styles: { default: { document: { run: { font: FONT, size: BODY, color: TEXT }, paragraph: { spacing: { line: LINE, lineRule: LineRuleType.AUTO } } } } },
  numbering: { config: [{ reference: "bul", levels: [
    { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } }, run: { color: ACCENT } } },
    { level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 260 } }, run: { color: ACCENT } } },
  ] }] },
  sections: [{
    properties: { titlePage: true, page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN, footer: 600 } } },
    footers: {
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
      default: new Footer({ children: [footerPara] }),
    },
    children: [...titleKids, ...bodyKids],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(out, buf);
  if (process.env.TOC_OUT) fs.writeFileSync(process.env.TOC_OUT, JSON.stringify(tocEntries));
}).catch((err) => { console.error(err); process.exit(1); });
