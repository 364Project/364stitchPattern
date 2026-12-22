import { jarak, luasBertanda, berpotongan, bersihkan, luas } from '../inti/geometri.js';
import { petakan, cermin } from './transformasi.js';

// Cari indeks sisi (simpul awal sisi) yang bertag tertentu.
export function indeksSisi(p, tag) {
  return p.kontur.map((v, i) => (v.tag === tag ? i : -1)).filter(i => i >= 0);
}

// Sambung potongan b ke a: sisi a (simpul iA -> iA+1) dipertemukan dengan sisi b (jB -> jB+1).
// Panjang kedua sisi harus sama (toleransi tolCm). Bila arah putar kontur berbeda, b otomatis dicerminkan.
export function sambung(a, iA, b, jB, { tolCm = 0.05, id } = {}) {
  const na = a.kontur.length;
  const a0 = a.kontur[iA], a1 = a.kontur[(iA + 1) % na];
  let bb = b;
  if (Math.sign(luasBertanda(a.kontur)) !== Math.sign(luasBertanda(b.kontur))) {
    // cerminkan b terhadap sumbu tegak lewat pusat sisi b agar arah putar kontur sama; sisi dipetakan ulang
    const nb0 = b.kontur.length;
    const m = b.kontur[jB];
    bb = cermin(b, { x: m.x, y: m.y }, { x: m.x, y: m.y + 1 });
    jB = (nb0 - 2 - jB + nb0) % nb0; // sisi yang sama setelah urutan dibalik
  }
  const nb = bb.kontur.length;
  const b0 = bb.kontur[jB], b1 = bb.kontur[(jB + 1) % nb];
  const lenA = jarak(a0, a1), lenB = jarak(b0, b1);
  if (Math.abs(lenA - lenB) > tolCm) throw new Error(`Panjang sisi tidak sama: ${lenA.toFixed(2)} cm vs ${lenB.toFixed(2)} cm`);
  // transformasi rigid: b0 -> a1, b1 -> a0
  const angA = Math.atan2(a0.y - a1.y, a0.x - a1.x), angB = Math.atan2(b1.y - b0.y, b1.x - b0.x);
  const r = angA - angB, c = Math.cos(r), s = Math.sin(r);
  const f = v => { const dx = v.x - b0.x, dy = v.y - b0.y; return { ...v, x: a1.x + dx * c - dy * s, y: a1.y + dx * s + dy * c }; };
  const bt = petakan(bb, f);
  // gabung: a[iA+1 .. iA] lalu b'[jB+2 .. jB-1]
  const out = [];
  for (let k = 1; k <= na; k++) out.push({ ...a.kontur[(iA + k) % na] });
  out[out.length - 1].tag = bt.kontur[(jB + 1) % nb].tag; // simpul a_iA sekarang melanjutkan sisi b
  for (let k = 2; k < nb; k++) out.push({ ...bt.kontur[(jB + k) % nb] });
  const hasil = bersihkan(out);
  if (berpotongan(hasil)) throw new Error('Hasil sambung saling memotong. Periksa sisi yang dipilih (sambungkan sisi yang berhadapan).');
  const tol = Math.max(0.01 * (luas(a.kontur) + luas(bb.kontur)), 0.5);
  if (Math.abs(luas(hasil) - (luas(a.kontur) + luas(bb.kontur))) > tol) throw new Error('Luas hasil sambung tidak sesuai (potongan tumpang tindih).');
  return {
    id: id ?? `${a.id}+${b.id}`, nama: `${a.nama} + ${b.nama}`,
    kontur: hasil, titik: { ...a.titik, ...Object.fromEntries(Object.entries(bt.titik).map(([k, v]) => [`${b.id}.${k}`, v])) },
    ket: a.ket ?? {}, kupnat: [], bantu: [], serat: null, tanda: [], label: null, kampuhCfg: a.kampuhCfg, turunan: [a.id, b.id],
  };
}
