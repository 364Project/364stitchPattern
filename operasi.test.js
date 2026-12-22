import test from 'node:test';
import assert from 'node:assert/strict';
import { celana } from './bantu.js';
import { luas, kotak, berpotongan } from '../src/inti/geometri.js';
import { terapkan, terapkanSemua, sambung, indeksSisi, geser, putar, cermin } from '../src/operasi/index.js';
import { hitungKampuh } from '../src/inti/resep.js';

const ambil = (d, id) => d.find(p => p.id === id);
const lebarGaris = y => [[-30, y], [30, y]];

test('belah: dua potongan, jumlah luas sama dengan asli', () => {
  const d = celana(), asli = luas(ambil(d, 'depan').kontur);
  const o = terapkan(d, { jenis: 'belah', potongan: 'depan', garis: lebarGaris(40) });
  const a = ambil(o, 'depan-a'), b = ambil(o, 'depan-b');
  assert.ok(a && b && !ambil(o, 'depan'));
  assert.ok(Math.abs(luas(a.kontur) + luas(b.kontur) - asli) < 1e-6);
  assert.ok(a.kontur.some(v => v.tag === 'belah') && b.kontur.some(v => v.tag === 'belah'));
  assert.equal(berpotongan(a.kontur) || berpotongan(b.kontur), false);
});

test('belah: garis di luar potongan ditolak dengan pesan jelas', () => {
  assert.throws(() => terapkan(celana(), { jenis: 'belah', potongan: 'depan', garis: lebarGaris(500) }), /tidak melewati/);
});

test('belah lalu sambung kembali = luas asli (bolak-balik)', () => {
  const d = celana(), asli = luas(ambil(d, 'depan').kontur);
  const o = terapkan(d, { jenis: 'belah', potongan: 'depan', garis: lebarGaris(40) });
  const a = ambil(o, 'depan-a'), b = ambil(o, 'depan-b');
  const s = sambung(a, indeksSisi(a, 'belah')[0], b, indeksSisi(b, 'belah')[0], { id: 'utuh' });
  assert.ok(Math.abs(luas(s.kontur) - asli) < 1e-6);
  assert.equal(berpotongan(s.kontur), false);
});

test('sambung menolak sisi dengan panjang berbeda', () => {
  const d = celana();
  assert.throws(() => sambung(ambil(d, 'depan'), indeksSisi(ambil(d, 'depan'), 'bawah')[0], ambil(d, 'belakang'), indeksSisi(ambil(d, 'belakang'), 'pinggang')[0]), /Panjang sisi tidak sama/);
});

test('sebar sejajar memperpanjang: tinggi +jarak, luas naik = lebar di garis x jarak', () => {
  const d = celana(), dep = ambil(d, 'depan');
  const o = terapkan(d, { jenis: 'sebarSejajar', potongan: 'depan', garis: lebarGaris(40), arah: [0, 1], jarak: 10 });
  const p = ambil(o, 'depan-sebar');
  assert.ok(Math.abs(kotak(p.kontur).tinggi - (kotak(dep.kontur).tinggi + 10)) < 1e-6);
  const belah = terapkan(d, { jenis: 'belah', potongan: 'depan', garis: lebarGaris(40) });
  const lebarPotong = luas(ambil(belah, 'depan-a').kontur) + luas(ambil(belah, 'depan-b').kontur); // = asli
  const lebarDiGaris = (luas(p.kontur) - lebarPotong) / 10;
  assert.ok(lebarDiGaris > 15 && lebarDiGaris < 35, `lebar di garis ${lebarDiGaris}`);
  assert.equal(berpotongan(p.kontur), false);
});

test('sebar sejajar memperlebar: lebar +jarak', () => {
  const d = celana(), dep = ambil(d, 'depan');
  const o = terapkan(d, { jenis: 'sebarSejajar', potongan: 'depan', garis: [[0, -10], [0, 120]], arah: [1, 0], jarak: 6 });
  assert.ok(Math.abs(kotak(ambil(o, 'depan-sebar').kontur).lebar - (kotak(dep.kontur).lebar + 6)) < 1e-6);
});

test('sebar sejajar: jarak 0 atau negatif ditolak (memendekkan belum didukung)', () => {
  assert.throws(() => terapkan(celana(), { jenis: 'sebarSejajar', potongan: 'depan', garis: lebarGaris(40), arah: [0, 1], jarak: -10 }), /harus lebih dari 0/);
});

test('sebar sejajar: arah sejajar garis ditolak', () => {
  assert.throws(() => terapkan(celana(), { jenis: 'sebarSejajar', potongan: 'depan', garis: lebarGaris(40), arah: [1, 0], jarak: 5 }), /sejajar/);
});

test('sebar titik putar: bukaan di tepi = jarak yang diminta, luas naik ~ 1/2 r x jarak', () => {
  const d = celana(), dep = ambil(d, 'depan'), B = dep.titik.B;
  const o = terapkan(d, { jenis: 'sebarTitikPutar', potongan: 'depan', garis: [[B.x, B.y], [0, 98]], pusat: [B.x, B.y], jarak: 6 });
  const p = ambil(o, 'depan-putar');
  assert.equal(berpotongan(p.kontur), false);
  const tambah = luas(p.kontur) - luas(dep.kontur);
  const r = Math.hypot(0 - B.x, 98 - B.y);
  assert.ok(Math.abs(tambah - 0.5 * r * 6) < 0.05 * 0.5 * r * 6, `tambah ${tambah}`);
  const sebar = p.kontur.findIndex(v => v.tag === 'sebar');
  assert.ok(sebar >= 0);
  const a = p.kontur[sebar], b = p.kontur[(sebar + 1) % p.kontur.length];
  assert.ok(Math.abs(Math.hypot(b.x - a.x, b.y - a.y) - 6) < 0.05);
});

test('sebar titik putar: jarak melebihi diameter ditolak', () => {
  const d = celana(), B = ambil(d, 'depan').titik.B;
  assert.throws(() => terapkan(d, { jenis: 'sebarTitikPutar', potongan: 'depan', garis: [[B.x, B.y], [0, 98]], pusat: [B.x, B.y], jarak: 500 }), /melebihi/);
});

test('geser, putar, cermin menjaga luas dan isi potongan', () => {
  const dep = ambil(celana(), 'depan'), L0 = luas(dep.kontur);
  const g = geser(dep, 5, -3), r = putar(dep, { x: 0, y: 0 }, 37), c = cermin(dep, { x: 0, y: 0 }, { x: 0, y: 1 });
  for (const p of [g, r, c]) { assert.ok(Math.abs(luas(p.kontur) - L0) < 1e-6); assert.equal(berpotongan(p.kontur), false); }
  assert.ok(Math.abs(g.titik.A.x - (dep.titik.A.x + 5)) < 1e-9);
  assert.ok(Math.abs(c.titik.A.x + dep.titik.A.x) < 1e-9);
  assert.equal(c.kontur.length, dep.kontur.length);
  // tag sisi ikut benar setelah cermin: jumlah sisi per tag sama
  const hitung = k => k.reduce((m, v) => (m[v.tag] = (m[v.tag] ?? 0) + 1, m), {});
  assert.deepEqual(hitung(c.kontur), hitung(dep.kontur));
});

test('riwayat operasi dapat diulang (terapkanSemua) dan hasilnya sama', () => {
  const riwayat = [
    { jenis: 'sebarSejajar', potongan: 'depan', garis: lebarGaris(40), arah: [0, 1], jarak: 10 },
    { jenis: 'sebarSejajar', potongan: 'depan-sebar', garis: [[0, -10], [0, 150]], arah: [1, 0], jarak: 4 },
  ];
  const x = terapkanSemua(celana(), riwayat), y = terapkanSemua(celana(), riwayat);
  assert.ok(Math.abs(luas(ambil(x, 'depan-sebar-sebar').kontur) - luas(ambil(y, 'depan-sebar-sebar').kontur)) < 1e-9);
});

test('kampuh: 4 cm di bawah, 1,5 cm di sisi, mengikuti tag; potongan hasil operasi juga punya kampuh', () => {
  const dep = ambil(celana(), 'depan');
  const k = hitungKampuh(dep), b0 = kotak(dep.kontur), b1 = kotak(k);
  assert.ok(Math.abs(b1.y1 - (b0.y1 + 4)) < 1e-6);
  assert.ok(Math.abs(b1.y0 - b0.y0) < 0.15); // pinggang 0 cm di resep (selisih kecil karena garis pinggang miring)
  assert.ok(b1.x0 < b0.x0 - 1.0 && b1.x1 > b0.x1 + 1.0);
  const o = terapkan(celana(), { jenis: 'sebarSejajar', potongan: 'depan', garis: lebarGaris(40), arah: [0, 1], jarak: 10 });
  assert.ok(hitungKampuh(ambil(o, 'depan-sebar')).length > 10);
});

test('operasi tak dikenal / potongan tak ada ditolak', () => {
  assert.throws(() => terapkan(celana(), { jenis: 'ajaib' }), /tidak dikenal/);
  assert.throws(() => terapkan(celana(), { jenis: 'geser', potongan: 'xx' }), /tidak ada/);
});
