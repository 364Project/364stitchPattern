import { susun } from './tataletak.js';
import { kotak, normalDalam } from '../inti/geometri.js';

const f = n => (Math.round(n * 1000) / 1000).toString();
const jalur = (k, dx, dy) => 'M' + k.map(v => `${f(v.x + dx)},${f(v.y + dy)}`).join(' L') + ' Z';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Render SVG (satuan cm). opsi: {kampuh, titik, bantu, kupnat, tanda}
export function renderSVG(daftar, opsi = {}) {
  const o = { kampuh: true, titik: true, bantu: true, kupnat: true, tanda: true, ...opsi };
  const tata = susun(daftar, { kampuh: o.kampuh });
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const bagian = [];
  for (const { p, dx, dy, kampuh } of tata) {
    const b = kotak(kampuh ?? p.kontur);
    x0 = Math.min(x0, b.x0 + dx - 6); y0 = Math.min(y0, b.y0 + dy - 8);
    x1 = Math.max(x1, b.x1 + dx + 6); y1 = Math.max(y1, b.y1 + dy + 6);
    let g = `<g data-potongan="${esc(p.id)}">`;
    if (o.bantu) for (const l of p.bantu ?? []) g += `<polyline points="${l.map(v => `${f(v.x + dx)},${f(v.y + dy)}`).join(' ')}" fill="none" stroke="#94a3b8" stroke-width="0.1" stroke-dasharray="1 0.6"/>`;
    if (kampuh) g += `<path d="${jalur(kampuh, dx, dy)}" fill="none" stroke="#e11d48" stroke-width="0.15" stroke-dasharray="1.2 0.6" data-lapis="KAMPUH"/>`;
    g += `<path d="${jalur(p.kontur, dx, dy)}" fill="#f8fafc" fill-opacity="0.7" stroke="#111827" stroke-width="0.2" stroke-linejoin="round" data-lapis="POLA"/>`;
    if (o.kupnat) for (const k of p.kupnat ?? []) g += `<path d="${jalur(k, dx, dy)}" fill="none" stroke="#2563eb" stroke-width="0.15" data-lapis="KUPNAT"/>`;
    if (p.serat) g += `<line x1="${f(p.serat.a.x + dx)}" y1="${f(p.serat.a.y + dy)}" x2="${f(p.serat.b.x + dx)}" y2="${f(p.serat.b.y + dy)}" stroke="#7c3aed" stroke-width="0.15"/>`;
    if (o.tanda) for (const t of p.tanda ?? []) {
      const i = p.kontur.findIndex(v => v.id === t.id); if (i < 0) continue;
      const v = p.kontur[i], n = normalDalam(p.kontur, i);
      g += `<line x1="${f(v.x + dx)}" y1="${f(v.y + dy)}" x2="${f(v.x + dx - n.x * 0.6)}" y2="${f(v.y + dy - n.y * 0.6)}" stroke="#d97706" stroke-width="0.2" data-lapis="NOTCH"/>`;
    }
    if (o.titik) for (const [k, v] of Object.entries(p.titik ?? {})) g += `<circle cx="${f(v.x + dx)}" cy="${f(v.y + dy)}" r="0.35" fill="#111827"/><text x="${f(v.x + dx + 0.6)}" y="${f(v.y + dy - 0.5)}" font-size="1.7" font-family="sans-serif" fill="#111827">${esc(k)}</text>`;
    if (p.label) g += `<text x="${f(p.label.x + dx)}" y="${f(p.label.y + dy)}" font-size="1.8" font-weight="bold" font-family="sans-serif" fill="#374151">${esc(p.label.teks)}</text>`;
    g += '</g>';
    bagian.push(g);
  }
  if (!bagian.length) return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"></svg>';
  const w = x1 - x0, h = y1 - y0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}" width="${f(w * 4)}" height="${f(h * 4)}" data-satuan="cm">${bagian.join('')}</svg>`;
}
