import { susun } from './tataletak.js';
import { normalDalam, kotak } from '../inti/geometri.js';

// DXF format R12 (AC1009): POLYLINE/VERTEX, LINE, TEXT -> terbaca hampir semua CAD/CLO/Gerber.
// Satuan keluaran: milimeter, skala 1:1. Sumbu y dibalik agar pola tampil tegak (pinggang di atas).
const LAPIS = { POLA: 7, KAMPUH: 1, KUPNAT: 5, BANTU: 8, TEKS: 3, SERAT: 6, NOTCH: 2 };

export function buatDXF(daftar, opsi = {}) {
  const o = { kampuh: true, kupnat: true, bantu: true, labelTitik: true, tanda: true, serat: true, ...opsi };
  const tata = susun(daftar, { kampuh: o.kampuh });
  // cari y terkecil (setelah dibalik) supaya semua koordinat >= 0
  let yMax = -Infinity;
  for (const { p, dy, kampuh } of tata) yMax = Math.max(yMax, kotak(kampuh ?? p.kontur).y1 + dy, ...(p.bantu ?? []).flat().map(v => v.y + dy));
  const X = (x, dx) => ((x + dx) * 10).toFixed(3);
  const Y = (y, dy) => ((yMax - (y + dy)) * 10).toFixed(3);

  const E = [];
  const poli = (lapis, k, dx, dy, tutup = true) => {
    E.push(`0\nPOLYLINE\n8\n${lapis}\n66\n1\n70\n${tutup ? 1 : 0}`);
    for (const v of k) E.push(`0\nVERTEX\n8\n${lapis}\n10\n${X(v.x, dx)}\n20\n${Y(v.y, dy)}\n30\n0.0`);
    E.push(`0\nSEQEND\n8\n${lapis}`);
  };
  const garis = (lapis, a, b, dx, dy) => E.push(`0\nLINE\n8\n${lapis}\n10\n${X(a.x, dx)}\n20\n${Y(a.y, dy)}\n30\n0.0\n11\n${X(b.x, dx)}\n21\n${Y(b.y, dy)}\n31\n0.0`);
  const teks = (lapis, x, y, tinggiMm, s, dx, dy) => E.push(`0\nTEXT\n8\n${lapis}\n10\n${X(x, dx)}\n20\n${Y(y, dy)}\n30\n0.0\n40\n${tinggiMm}\n1\n${String(s).replace(/[\r\n]/g, ' ')}`);

  let jumlah = 0;
  for (const { p, dx, dy, kampuh } of tata) {
    poli('POLA', p.kontur, dx, dy); jumlah++;
    if (kampuh) { poli('KAMPUH', kampuh, dx, dy); jumlah++; }
    if (o.kupnat) for (const k of p.kupnat ?? []) { poli('KUPNAT', k, dx, dy); jumlah++; }
    if (o.bantu) for (const l of p.bantu ?? []) { poli('BANTU', l, dx, dy, false); jumlah++; }
    if (o.serat && p.serat) { garis('SERAT', p.serat.a, p.serat.b, dx, dy); jumlah++; }
    if (o.tanda) for (const t of p.tanda ?? []) {
      const i = p.kontur.findIndex(v => v.id === t.id); if (i < 0) continue;
      const v = p.kontur[i], n = normalDalam(p.kontur, i);
      garis('NOTCH', v, { x: v.x - n.x * 0.5, y: v.y - n.y * 0.5 }, dx, dy); jumlah++; // tanda ke arah kampuh (luar)
    }
    if (o.labelTitik) for (const [k, v] of Object.entries(p.titik ?? {})) { teks('TEKS', v.x + 0.4, v.y - 0.8, 4, k, dx, dy); jumlah++; }
    if (p.label) { teks('TEKS', p.label.x, p.label.y, 8, p.label.teks, dx, dy); jumlah++; }
  }

  const lapis = Object.entries(LAPIS).map(([n, c]) => `0\nLAYER\n2\n${n}\n70\n0\n62\n${c}\n6\nCONTINUOUS`).join('\n');
  const dxf = [
    '0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n4\n0\nENDSEC',
    '0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLTYPE\n70\n1\n0\nLTYPE\n2\nCONTINUOUS\n70\n0\n3\nSolid line\n72\n65\n73\n0\n40\n0.0\n0\nENDTAB',
    `0\nTABLE\n2\nLAYER\n70\n${Object.keys(LAPIS).length}\n${lapis}\n0\nENDTAB\n0\nENDSEC`,
    `0\nSECTION\n2\nENTITIES\n${E.join('\n')}\n0\nENDSEC`,
    '0\nEOF',
  ].join('\n') + '\n';
  return { dxf, jumlah };
}
