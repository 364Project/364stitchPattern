import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluasi } from '../src/inti/resep.js';
import { kotak, berpotongan, luas } from '../src/inti/geometri.js';
import { celana, baca, resepCelana, ukuranCelana } from './bantu.js';

const golden = baca('tes/golden-celana.json');

test('ukuran pola sama dengan web lama untuk semua nomor (toleransi 0,1 cm)', () => {
  for (const [kunci, g] of Object.entries(golden)) {
    const [gender, nomor] = kunci.split('-');
    const p = celana(gender, Number(nomor));
    for (const id of ['depan', 'belakang']) {
      const b = kotak(p.find(x => x.id === id).kontur);
      assert.ok(Math.abs(b.lebar - g[id].lebar) <= 0.1, `${kunci} ${id} lebar ${b.lebar.toFixed(2)} vs ${g[id].lebar}`);
      assert.ok(Math.abs(b.tinggi - g[id].tinggi) <= 0.1, `${kunci} ${id} tinggi ${b.tinggi.toFixed(2)} vs ${g[id].tinggi}`);
    }
  }
});

test('kontur tidak berpotongan dan luasnya wajar di semua nomor', () => {
  for (const gender of ['LAKI', 'PEREMPUAN']) for (const n of Object.keys(ukuranCelana()[gender])) {
    for (const p of celana(gender, Number(n))) {
      assert.equal(berpotongan(p.kontur), false, `${gender} ${n} ${p.id}`);
      assert.ok(luas(p.kontur) > 1000 && luas(p.kontur) < 4000, `${gender} ${n} ${p.id} luas ${luas(p.kontur)}`);
    }
  }
});

test('titik kupnat dan ket tersedia', () => {
  const [d, b] = celana();
  assert.ok(d.titik.L && d.titik.L1 && d.titik.L2);
  assert.ok(b.titik.K && b.titik.K1 && b.titik.K2);
  assert.ok(d.ket.A);
});

test('kupnat depan menempel di garis pinggang', () => {
  const [d] = celana();
  const { A, A1, L1, L2 } = d.titik;
  const y = x => A.y + (A1.y - A.y) * (x - A.x) / (A1.x - A.x);
  assert.ok(Math.abs(L1.y - y(L1.x)) < 1e-9 && Math.abs(L2.y - y(L2.x)) < 1e-9);
});

test('kupnat belakang tegak lurus garis pinggang', () => {
  const [, b] = celana();
  const { F, F1, K, K1, K2 } = b.titik;
  const mx = (K1.x + K2.x) / 2, my = (K1.y + K2.y) / 2;
  const dot = (K.x - mx) * (F1.x - F.x) + (K.y - my) * (F1.y - F.y);
  assert.ok(Math.abs(dot) < 1e-9);
  assert.ok(Math.abs(Math.hypot(K.x - mx, K.y - my) - 10.5) < 1e-9);
});

test('masukan tidak valid memberi pesan jelas', () => {
  const r = resepCelana();
  assert.throws(() => evaluasi(r, { gender: 'LAKI', pinggang: 'x', panggul: 98, panjang: 102, bawah: 38, ban: 4 }), /pinggang/);
  assert.throws(() => evaluasi(r, { gender: 'ANAK', pinggang: 82, panggul: 98, panjang: 102, bawah: 38, ban: 4 }), /gender/);
  assert.throws(() => evaluasi(r, { gender: 'LAKI', pinggang: 10, panggul: 98, panjang: 102, bawah: 38, ban: 4 }), /minimal/);
  assert.throws(() => evaluasi({ ...r, format: 2 }, { gender: 'LAKI' }), /Format resep/);
});

test('ukuran custom di luar tabel tetap menghasilkan pola sah', () => {
  const p = evaluasi(resepCelana(), { gender: 'PEREMPUAN', pinggang: 70, panggul: 100, panjang: 96, bawah: 34, ban: 3 }).potongan;
  for (const x of p) assert.equal(berpotongan(x.kontur), false);
});
