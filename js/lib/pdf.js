// A small, dependency-free PDF writer: A4 pages, Helvetica text with word wrap, JPEG pictures. Enough for a keepsake.
const W = 595.28, H = 841.89, M = 56;
const WIN = { "€": 128, "‚": 130, "ƒ": 131, "„": 132, "…": 133, "†": 134, "‡": 135, "ˆ": 136, "‰": 137, "Š": 138, "‹": 139, "Œ": 140, "Ž": 142, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "˜": 152, "™": 153, "š": 154, "›": 155, "œ": 156, "ž": 158, "Ÿ": 159 };
/** Map text to the single-byte WinAnsi set the standard fonts use; anything else becomes "?". */
export function winAnsi(s) {
  let o = ""; for (const ch of String(s).replace(/[\r\t]/g, " ")) { const c = ch.codePointAt(0); if (c === 10) o += "\n"; else if (c >= 32 && c < 127) o += ch; else if (c >= 160 && c <= 255) o += ch; else if (WIN[ch]) o += String.fromCharCode(WIN[ch]); else o += c > 0x2000 && c < 0x3000 ? "" : "?"; }
  return o;
}
const esc = (s) => s.replace(/[\\()]/g, (m) => "\\" + m).replace(/[\u0080-\u00ff]/g, (c) => "\\" + c.charCodeAt(0).toString(8).padStart(3, "0"));
// Helvetica widths (per 1000 em) for ASCII 32..126, used when no measure function is given (tests, Node).
const HW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const textWidth = (s, size) => { let w = 0; for (const ch of s) { const c = ch.charCodeAt(0); w += (c >= 32 && c < 127 ? HW[c - 32] : 556); } return (w * size) / 1000; };

function jpegSize(bytes) {
  let i = 2; while (i < bytes.length) { if (bytes[i] !== 0xff) { i++; continue; } const m = bytes[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: (bytes[i + 5] << 8) | bytes[i + 6], w: (bytes[i + 7] << 8) | bytes[i + 8], comps: bytes[i + 9] }; i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]); }
  return null;
}
export function dataUrlToBytes(url) { const b = atob(url.split(",")[1] || ""); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }

export class Pdf {
  constructor() { this.pages = []; this.images = []; this.cur = null; this.y = 0; this.newPage(); }
  newPage() { this.cur = { ops: [], imgs: new Set() }; this.pages.push(this.cur); this.y = H - M; }
  need(h) { if (this.y - h < M) this.newPage(); }
  text(str, { size = 11, bold = false, color = [0.18, 0.18, 0.16], gap = 4, indent = 0 } = {}) {
    const lines = []; const width = W - 2 * M - indent;
    for (const para of winAnsi(str).split("\n")) {
      let line = ""; for (const word of para.split(" ")) {
        let w = word; while (textWidth(w, size) > width) { let k = w.length; while (k > 1 && textWidth(w.slice(0, k), size) > width) k--; if (line) { lines.push(line); line = ""; } lines.push(w.slice(0, k)); w = w.slice(k); }
        const t = line ? line + " " + w : w; if (textWidth(t, size) <= width) line = t; else { lines.push(line); line = w; }
      } lines.push(line);
    }
    const lh = size * 1.35;
    for (const l of lines) { this.need(lh); this.y -= lh; this.cur.ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${color.join(" ")} rg ${M + indent} ${this.y.toFixed(2)} Td (${esc(l)}) Tj ET`); }
    this.y -= gap;
  }
  heading(s, size = 16) { this.need(size * 2.5); this.y -= 6; this.text(s, { size, bold: true, color: [0.31, 0.43, 0.3], gap: 4 }); }
  rule() { this.need(10); this.y -= 4; this.cur.ops.push(`0.85 0.82 0.76 RG 0.6 w ${M} ${this.y.toFixed(2)} m ${W - M} ${this.y.toFixed(2)} l S`); this.y -= 8; }
  image(dataUrl, maxW = 260, maxH = 220) {
    let bytes; try { bytes = dataUrlToBytes(dataUrl); } catch { return; }
    const sz = jpegSize(bytes); if (!sz || ![1, 3].includes(sz.comps)) return;
    const k = Math.min(maxW / sz.w, maxH / sz.h, 1); const w = sz.w * k, h = sz.h * k;
    this.need(h + 6); const id = this.images.push({ bytes, ...sz }) - 1; this.cur.imgs.add(id);
    this.y -= h; this.cur.ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${M} ${this.y.toFixed(2)} cm /Im${id} Do Q`); this.y -= 8;
  }
  /** Returns the finished PDF as a Uint8Array. */
  build() {
    const enc = new TextEncoder(); const parts = []; const offs = []; let len = 0;
    const push = (b) => { const u = typeof b === "string" ? Uint8Array.from(b, (c) => c.charCodeAt(0) & 255) : b; parts.push(u); len += u.length; };
    const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); body(); push("\nendobj\n"); };
    const nImg = this.images.length, firstImg = 5, firstPage = firstImg + nImg;
    push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
    obj(2, () => push(`<< /Type /Pages /Count ${this.pages.length} /Kids [${this.pages.map((_, i) => `${firstPage + i * 2} 0 R`).join(" ")}] >>`));
    obj(3, () => push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"));
    obj(4, () => push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"));
    this.images.forEach((im, i) => obj(firstImg + i, () => { push(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.comps === 1 ? "DeviceGray" : "DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`); push(im.bytes); push("\nendstream"); }));
    this.pages.forEach((p, i) => {
      const pn = firstPage + i * 2, cn = pn + 1; const content = p.ops.join("\n") + `\nBT /F1 8 Tf 0.5 0.5 0.5 rg ${M} 28 Td (Made with Newly · page ${i + 1} of ${this.pages.length}) Tj ET`;
      obj(pn, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${[...p.imgs].map((id) => `/Im${id} ${firstImg + id} 0 R`).join(" ")} >> >> /Contents ${cn} 0 R >>`));
      const cb = Uint8Array.from(winAnsi(content), (c) => c.charCodeAt(0) & 255);
      obj(cn, () => { push(`<< /Length ${cb.length} >>\nstream\n`); push(cb); push("\nendstream"); });
    });
    const total = firstPage + this.pages.length * 2; const xref = len;
    push(`xref\n0 ${total}\n0000000000 65535 f \n`); for (let n = 1; n < total; n++) push(String(offs[n]).padStart(10, "0") + " 00000 n \n");
    push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    const out = new Uint8Array(len); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } void enc; return out;
  }
}
