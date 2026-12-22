import { kompilasi } from './ekspresi.js';
import { kubik, kuadrat, bersihkan, offsetKontur, jarak } from './geometri.js';

// Mengubah resep JSON + masukan ukuran menjadi daftar potongan (satuan cm).
// Lihat docs/FORMAT-RESEP.md untuk format resep.

export const KAMPUH_BAWAAN = { luar: 1.5, dalam: 1.5, pesak: 1.5, tengah: 1.5, bawah: 4, pinggang: 0, belah: 1.5, sebar: 1.5, lainnya: 1.5 };

function periksaMasukan(resep, masukan) {
  const m = {};
  for (const f of resep.masukan ?? []) {
    const v = masukan[f.id];
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`Masukan "${f.id}" (${f.label ?? f.id}) belum diisi angka`);
    if (f.min !== undefined && v < f.min) throw new Error(`"${f.label ?? f.id}" minimal ${f.min}`);
    if (f.maks !== undefined && v > f.maks) throw new Error(`"${f.label ?? f.id}" maksimal ${f.maks}`);
    m[f.id] = v;
  }
  for (const f of resep.pilihan ?? []) {
    const v = masukan[f.id];
    if (!f.nilai.includes(v)) throw new Error(`Pilihan "${f.id}" harus salah satu dari: ${f.nilai.join(', ')}`);
    m[f.id] = v;
  }
  return m;
}

function nilaiVariabel(langkah, scope, pilihanMasukan) {
  if (langkah.pilih !== undefined) {
    const kunci = pilihanMasukan[langkah.pilih];
    if (!(kunci in langkah.nilai)) throw new Error(`Variabel "${langkah.nama}": tidak ada nilai untuk ${langkah.pilih}=${kunci}`);
    const v = langkah.nilai[kunci];
    return kompilasi(v)(scope);
  }
  return kompilasi(langkah.rumus)(scope);
}

export function evaluasi(resep, masukan, opsi = {}) {
  if (resep.format !== 1) throw new Error(`Format resep ${resep.format} belum didukung (butuh 1)`);
  const m = periksaMasukan(resep, masukan);
  const sampel = opsi.sampelKurva ?? 24;
  const kampuhCfg = { ...KAMPUH_BAWAAN, ...(resep.kampuh ?? {}), ...(opsi.kampuh ?? {}) };
  const scopeGlobal = {};
  for (const f of resep.masukan ?? []) scopeGlobal[f.id] = m[f.id];
  for (const v of resep.variabel ?? []) scopeGlobal[v.nama] = nilaiVariabel(v, scopeGlobal, m);

  const potongan = (resep.potongan ?? []).map(def => bangunPotongan(def, scopeGlobal, m, sampel, kampuhCfg));
  return { resepId: resep.id, nama: resep.nama, masukan: m, kampuhCfg, potongan };
}

function bangunPotongan(def, scopeGlobal, pilihan, sampel, kampuhCfg) {
  const scope = { ...scopeGlobal };
  const titik = {};
  const ket = {};
  const ev = r => kompilasi(r)(scope);
  const pt = ([x, y]) => ({ x: ev(x), y: ev(y) });

  for (const l of def.langkah ?? []) {
    if (l.titik) {
      const p = { x: ev(l.x), y: ev(l.y) };
      titik[l.titik] = p; scope[`${l.titik}.x`] = p.x; scope[`${l.titik}.y`] = p.y;
      if (l.ket) ket[l.titik] = l.ket;
    } else if (l.nama) {
      scope[l.nama] = nilaiVariabel(l, scope, pilihan);
    } else throw new Error(`Potongan "${def.id}": langkah tidak dikenal ${JSON.stringify(l)}`);
  }
  const ref = id => { if (!titik[id]) throw new Error(`Potongan "${def.id}": titik "${id}" belum didefinisikan`); return titik[id]; };

  // Kontur
  const awal = ref(def.kontur.mulai);
  let kontur = [{ x: awal.x, y: awal.y, tag: undefined, sudut: true, id: def.kontur.mulai }];
  let sekarang = awal;
  for (const s of def.kontur.sisi) {
    const tujuan = ref(s.ke);
    kontur[kontur.length - 1].tag = s.tag ?? 'lainnya';
    let tengah = [];
    if (s.kubik) tengah = kubik(sekarang, pt(s.kubik[0]), pt(s.kubik[1]), tujuan, s.sampel ?? sampel);
    else if (s.kuadrat) tengah = kuadrat(sekarang, pt(s.kuadrat), tujuan, s.sampel ?? sampel);
    else tengah = [tujuan];
    tengah.forEach((p, i) => {
      const akhir = i === tengah.length - 1;
      kontur.push({ x: p.x, y: p.y, tag: s.tag ?? 'lainnya', sudut: akhir, id: akhir ? s.ke : undefined });
    });
    sekarang = tujuan;
  }
  // sisi terakhir kembali ke titik awal -> buang simpul penutup kembar
  const tutup = kontur[kontur.length - 1], a0 = kontur[0];
  if (Math.hypot(tutup.x - a0.x, tutup.y - a0.y) < 1e-9) kontur.pop();
  else throw new Error(`Potongan "${def.id}": kontur harus kembali ke titik awal "${def.kontur.mulai}"`);
  kontur = bersihkan(kontur);

  const kupnat = (def.kupnat ?? []).map(k => k.titik.map(id => ({ ...ref(id), id })));
  const bantu = (def.bantu ?? []).map(b => b.garis.map(pt));
  const serat = def.serat ? { a: pt(def.serat.dari), b: pt(def.serat.ke) } : null;
  const tanda = (def.tanda ?? []).map(id => ({ id }));
  const label = def.label ? { teks: def.label.teks, ...pt([def.label.x, def.label.y]) } : null;

  return {
    id: def.id, nama: def.nama ?? def.id,
    kontur, titik, ket, kupnat, bantu, serat, tanda, label,
    kampuhCfg,
  };
}

// Kampuh dihitung dari kontur saat ini (juga untuk potongan hasil operasi).
export function hitungKampuh(potongan, cfg = potongan.kampuhCfg ?? KAMPUH_BAWAAN) {
  const kontur = potongan.kontur;
  return offsetKontur(kontur, (a) => {
    const v = cfg[a.tag];
    return typeof v === 'number' ? v : cfg.lainnya ?? 1.5;
  });
}
export { jarak };
