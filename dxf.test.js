import test from 'node:test';
import assert from 'node:assert/strict';
import { celana, bacaDXF, kotakTitik } from './bantu.js';
import { buatDXF } from '../src/keluaran/dxf.js';
import { renderSVG } from '../src/keluaran/svg.js';
import { terapkan } from '../src/operasi/index.js';

test('DXF: struktur R12, satuan mm, semua angka terhingga', () => {
  const { dxf } = buatDXF(celana());
  assert.match(dxf, /AC1009/);
  assert.ok(dxf.trim().endsWith('EOF'));
  assert.ok(!/NaN|Infinity|undefined/.test(dxf));
  const ent = bacaDXF(dxf);
  for (const e of ent.filter(x => x.jenis === 'POLYLINE')) for (const t of e.titik) assert.ok(Number.isFinite(t.x) && Number.isFinite(t.y) && t.x >= -1e-6 && t.y >= -1e-6);
});

test('DXF: layer POLA berisi 2 kontur tertutup dengan ukuran 1:1 dalam mm', () => {
  const ent = bacaDXF(buatDXF(celana('LAKI', 32)).dxf);
  const pola = ent.filter(e => e.jenis === 'POLYLINE' && e.lapis === 'POLA');
  assert.equal(pola.length, 2);
  assert.ok(pola.every(p => p.tutup));
  const depan = kotakTitik(pola[0].titik), belakang = kotakTitik(pola[1].titik);
  assert.ok(Math.abs(depan.tinggi - 980) < 1, `tinggi depan ${depan.tinggi}`); // panjang 102 - ban 4 = 98 cm
  assert.ok(Math.abs(depan.lebar - 290.7) < 1, `lebar depan ${depan.lebar}`);
  assert.ok(Math.abs(belakang.tinggi - 1005) < 1, `tinggi belakang ${belakang.tinggi}`);
});

test('DXF: lapis kampuh, kupnat, serat, notch, teks ada; opsi kampuh=false menghilangkan lapis KAMPUH', () => {
  const ada = (ent, l) => ent.some(e => e.lapis === l);
  const e1 = bacaDXF(buatDXF(celana()).dxf);
  for (const l of ['POLA', 'KAMPUH', 'KUPNAT', 'BANTU', 'SERAT', 'NOTCH', 'TEKS']) assert.ok(ada(e1, l), l);
  const e2 = bacaDXF(buatDXF(celana(), { kampuh: false }).dxf);
  assert.equal(ada(e2, 'KAMPUH'), false);
  assert.ok(e1.some(e => e.jenis === 'TEXT' && e.teks === 'CELANA DEPAN'));
});

test('DXF: kampuh lebih besar dari pola (4 cm bawah = 40 mm)', () => {
  const ent = bacaDXF(buatDXF(celana()).dxf);
  const pola = kotakTitik(ent.find(e => e.lapis === 'POLA').titik), kamp = kotakTitik(ent.find(e => e.lapis === 'KAMPUH').titik);
  assert.ok(Math.abs(kamp.y0 - pola.y0 + 40) < 1 || Math.abs((pola.y0 - kamp.y0) - 40) < 1, `selisih ${pola.y0 - kamp.y0}`);
});

test('DXF dan SVG untuk potongan hasil operasi', () => {
  const o = terapkan(celana(), { jenis: 'sebarSejajar', potongan: 'depan', garis: [[-30, 40], [30, 40]], arah: [0, 1], jarak: 10 });
  const { dxf } = buatDXF(o);
  const pola = bacaDXF(dxf).filter(e => e.lapis === 'POLA');
  assert.equal(pola.length, 2);
  assert.ok(Math.abs(kotakTitik(pola[0].titik).tinggi - 1080) < 1);
  const svg = renderSVG(o);
  assert.match(svg, /^<svg/);
  assert.ok(!/NaN/.test(svg));
});

test('SVG: berisi lapis POLA/KAMPUH dan tidak error untuk daftar kosong', () => {
  const svg = renderSVG(celana());
  assert.match(svg, /data-lapis="POLA"/); assert.match(svg, /data-lapis="KAMPUH"/);
  assert.match(renderSVG([]), /<svg/);
});
