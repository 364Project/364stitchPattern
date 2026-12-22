import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { evaluasi } from '../src/inti/resep.js';

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const baca = rel => JSON.parse(fs.readFileSync(path.join(akar, rel), 'utf8'));
export const resepCelana = () => baca('resep/celana-dasar.json');
export const ukuranCelana = () => baca('ukuran/celana.json');

export function celana(gender = 'LAKI', nomor = 32) {
  const u = ukuranCelana()[gender][String(nomor)];
  return evaluasi(resepCelana(), { gender, ...u }).potongan;
}

// Pembaca DXF R12 minimal untuk pengujian: kembalikan entitas {jenis, lapis, titik[], teks}
export function bacaDXF(teks) {
  const baris = teks.split('\n');
  const pasang = [];
  for (let i = 0; i + 1 < baris.length; i += 2) pasang.push([baris[i].trim(), baris[i + 1]]);
  const mulai = pasang.findIndex((p, i) => p[0] === '2' && p[1] === 'ENTITIES' && pasang[i - 1][1] === 'SECTION');
  const ent = [];
  let cur = null, poli = null;
  for (let i = mulai + 1; i < pasang.length; i++) {
    const [c, v] = pasang[i];
    if (c === '0') {
      if (v === 'ENDSEC') break;
      if (v === 'POLYLINE') { poli = { jenis: 'POLYLINE', titik: [], tutup: false }; ent.push(poli); cur = poli; }
      else if (v === 'VERTEX') { cur = { jenis: 'VERTEX' }; poli.titik.push(cur); }
      else if (v === 'SEQEND') { cur = null; poli = null; }
      else { cur = { jenis: v, titik: [] }; ent.push(cur); }
      continue;
    }
    if (!cur) continue;
    if (c === '8' && cur.jenis !== 'VERTEX') cur.lapis = v;
    if (cur.jenis === 'POLYLINE' && c === '70') cur.tutup = (parseInt(v) & 1) === 1;
    if (cur.jenis === 'VERTEX') { if (c === '10') cur.x = parseFloat(v); if (c === '20') cur.y = parseFloat(v); }
    if (cur.jenis === 'LINE') { if (c === '10') cur.x1 = parseFloat(v); if (c === '20') cur.y1 = parseFloat(v); if (c === '11') cur.x2 = parseFloat(v); if (c === '21') cur.y2 = parseFloat(v); }
    if (cur.jenis === 'TEXT') { if (c === '1') cur.teks = v; if (c === '10') cur.x = parseFloat(v); if (c === '20') cur.y = parseFloat(v); }
  }
  return ent;
}

export function kotakTitik(titik) {
  const xs = titik.map(t => t.x), ys = titik.map(t => t.y);
  return { lebar: Math.max(...xs) - Math.min(...xs), tinggi: Math.max(...ys) - Math.min(...ys), x0: Math.min(...xs), y0: Math.min(...ys) };
}
