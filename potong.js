import {
  EPS, bersihkan, berpotongan, luas, luasBertanda, kotak, pusatLuas, didalam, jarak, putarPoin,
} from '../inti/geometri.js';

// ---- Utilitas dasar: garis potong menembus kontur tepat di 2 titik ----

// Sisipkan dua titik potong ke kontur. Mengembalikan {L, ka, kb}: L = kontur baru, ka & kb = indeks titik potong.
export function sisipTitikPotong(kontur, p1, p2) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  if (Math.hypot(dx, dy) < EPS) throw new Error('Garis potong tidak valid (dua titik sama)');
  const sisi = v => dx * (v.y - p1.y) - dy * (v.x - p1.x); // >=0 dianggap "positif"
  const n = kontur.length, hit = [];
  for (let i = 0; i < n; i++) {
    const a = kontur[i], b = kontur[(i + 1) % n];
    const sa = sisi(a), sb = sisi(b);
    if ((sa >= 0) !== (sb >= 0)) {
      const t = sa / (sa - sb);
      hit.push({ i, x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
    }
  }
  if (hit.length < 2) throw new Error('Garis potong tidak melewati potongan (tidak ada dua titik potong)');
  if (hit.length > 2) throw new Error(`Garis potong memotong kontur di ${hit.length} titik; saat ini hanya 2 titik yang didukung. Geser garis agar memotong sekali melintang.`);
  const L = [], asliKeL = [], rujuk = [];
  for (let i = 0; i < n; i++) {
    asliKeL[i] = L.length;
    L.push({ ...kontur[i] });
    for (const h of hit) {
      if (h.i !== i) continue;
      const a = kontur[i], b = kontur[(i + 1) % n];
      if (Math.hypot(h.x - a.x, h.y - a.y) < 1e-7) rujuk.push({ asli: i });
      else if (Math.hypot(h.x - b.x, h.y - b.y) < 1e-7) rujuk.push({ asli: (i + 1) % n });
      else { L.push({ x: h.x, y: h.y, tag: a.tag, sudut: false }); rujuk.push({ langsung: L.length - 1 }); }
    }
  }
  const idx = rujuk.map(r => (r.langsung !== undefined ? r.langsung : asliKeL[r.asli]));
  if (idx[0] === idx[1]) throw new Error('Garis potong hanya menyentuh kontur di satu titik');
  const [ka, kb] = idx.sort((x, y) => x - y);
  return { L, ka, kb };
}

// Ambil potongan simpul dari indeks "dari" sampai "ke" (eksklusif keduanya) searah urutan kontur.
function antara(L, dari, ke) {
  const out = [], n = L.length;
  for (let i = (dari + 1) % n; i !== ke; i = (i + 1) % n) out.push(L[i]);
  return out;
}

function pusatSegmen(simpul) {
  let x = 0, y = 0; for (const v of simpul) { x += v.x; y += v.y; }
  return { x: x / simpul.length, y: y / simpul.length };
}

function bawaTitik(sumber, hasil, titikLama) {
  // titik berlabel ikut ke potongan yang menampungnya
  const t = {};
  for (const [k, v] of Object.entries(titikLama ?? {})) if (didalam(hasil, v) || hasil.some(h => Math.hypot(h.x - v.x, h.y - v.y) < 1e-6)) t[k] = v;
  return t;
}

function potonganBaru(induk, id, kontur, titik) {
  return {
    id, nama: `${induk.nama} (${id.split('-').pop()})`,
    kontur: bersihkan(kontur), titik, ket: induk.ket ?? {},
    kupnat: [], bantu: [], serat: null, tanda: [], label: null,
    kampuhCfg: induk.kampuhCfg, turunan: induk.id,
  };
}

function periksaSah(kontur, nama) {
  if (berpotongan(kontur)) throw new Error(`${nama}: hasil operasi memotong dirinya sendiri (garis berpotongan). Ubah jarak/sudut/arah.`);
}

// ---- BELAH: pecah satu potongan menjadi dua di sepanjang garis lurus ----
export function belah(p, p1, p2) {
  const { L, ka, kb } = sisipTitikPotong(p.kontur, p1, p2);
  const sisiA = [{ ...L[ka] }, ...antara(L, ka, kb).map(v => ({ ...v })), { ...L[kb], tag: 'belah' }];
  const sisiB = [{ ...L[kb] }, ...antara(L, kb, ka).map(v => ({ ...v })), { ...L[ka], tag: 'belah' }];
  sisiA[0].tag = L[ka].tag; sisiB[0].tag = L[kb].tag;
  const a = bersihkan(sisiA), b = bersihkan(sisiB);
  return [
    potonganBaru(p, `${p.id}-a`, a, bawaTitik(p, a, p.titik)),
    potonganBaru(p, `${p.id}-b`, b, bawaTitik(p, b, p.titik)),
  ];
}

// ---- SEBAR SEJAJAR: belah lalu geser satu bagian sejauh `jarak` searah `arah`, celah ditutup tepi lurus ----
// Dipakai untuk memperpanjang / memperlebar. arah = [dx,dy] (dinormalkan).
export function sebarSejajar(p, p1, p2, arah, jarakCm) {
  if (!(jarakCm > 0)) throw new Error('Jarak sebar harus lebih dari 0 cm (untuk memendekkan/menyempitkan belum didukung)');
  const al = Math.hypot(arah[0], arah[1]);
  if (al < EPS) throw new Error('Arah sebar tidak valid');
  const ux = arah[0] / al, uy = arah[1] / al;
  const gx = p2.x - p1.x, gy = p2.y - p1.y;
  if (Math.abs(gx * uy - gy * ux) < 1e-6 * Math.hypot(gx, gy)) throw new Error('Arah sebar sejajar dengan garis potong; pilih arah yang memotong garis (misal tegak lurus)');
  const { L, ka, kb } = sisipTitikPotong(p.kontur, p1, p2);
  const s1 = antara(L, ka, kb), s2 = antara(L, kb, ka);
  const proy = v => v.x * ux + v.y * uy;
  const rata = s => { const all = s.length ? s : []; return all.reduce((t, v) => t + proy(v), 0) / (all.length || 1); };
  const dx = ux * jarakCm, dy = uy * jarakCm;
  const geserV = v => ({ ...v, x: v.x + dx, y: v.y + dy });
  // pilih segmen yang bergerak = yang proyeksinya lebih besar pada arah
  const pindahS1 = rata([L[ka], ...s1, L[kb]]) >= rata([L[kb], ...s2, L[ka]]);
  const [A, B, mover, diam] = pindahS1 ? [ka, kb, s1, s2] : [kb, ka, s2, s1];
  // urutan: X_B, diam..., X_A('sebar'), X_A', mover', X_B'('sebar') -> menutup ke X_B
  const out = [
    { ...L[B] },
    ...diam.map(v => ({ ...v })),
    { ...L[A], tag: 'sebar' },
    { ...geserV(L[A]) },
    ...mover.map(geserV),
    { ...geserV(L[B]), tag: 'sebar' },
  ];
  // tag keluar dari X_A' = tag sisi asli yang keluar dari X_A, sudah dibawa oleh geserV(L[A]).
  const hasil = bersihkan(out);
  periksaSah(hasil, 'Sebar sejajar');
  const titik = {};
  for (const [k, v] of Object.entries(p.titik ?? {})) {
    const sisiBergerak = (pindahS1 ? [L[ka], ...s1, L[kb]] : [L[kb], ...s2, L[ka]]);
    // titik ikut bergerak bila lebih dekat ke segmen yang bergerak berdasarkan sisi garis potong
    const s = (gx * (v.y - p1.y) - gy * (v.x - p1.x));
    const sMover = (gx * (pusatSegmen(sisiBergerak).y - p1.y) - gy * (pusatSegmen(sisiBergerak).x - p1.x));
    titik[k] = (s >= 0) === (sMover >= 0) ? { x: v.x + dx, y: v.y + dy } : { ...v };
  }
  return { ...potonganBaru(p, `${p.id}-sebar`, hasil, titik), nama: `${p.nama} (disebar)` };
}

// ---- SEBAR TITIK PUTAR: belah, lalu putar satu bagian mengelilingi titik engsel di kontur ----
// pusat: engsel; harus berada di salah satu titik potong (diambil yang terdekat). Isi salah satu: jarakCm (lebar bukaan di ujung lain) atau sudut (derajat).
export function sebarTitikPutar(p, p1, p2, pusat, { jarakCm, sudut } = {}) {
  if (sudut === undefined && !(jarakCm > 0)) throw new Error('Jarak bukaan harus lebih dari 0 cm');
  if (sudut !== undefined && !(sudut > 0)) throw new Error('Sudut harus lebih dari 0 derajat');
  const { L, ka, kb } = sisipTitikPotong(p.kontur, p1, p2);
  const dA = jarak(L[ka], pusat), dB = jarak(L[kb], pusat);
  const engselKeA = dA <= dB;
  const engsel = engselKeA ? L[ka] : L[kb], lain = engselKeA ? L[kb] : L[ka];
  if (Math.min(dA, dB) > 0.5) throw new Error('Engsel harus berada di kontur pada garis potong (jarak ke titik potong terdekat > 0,5 cm)');
  const r = jarak(engsel, lain);
  let teta = sudut;
  if (teta === undefined) {
    if (typeof jarakCm !== 'number') throw new Error('Isi jarak bukaan (cm) atau sudut (derajat)');
    if (jarakCm > 2 * r) throw new Error(`Jarak bukaan ${jarakCm} cm melebihi diameter maksimum ${(2 * r).toFixed(1)} cm`);
    teta = 2 * Math.asin(jarakCm / (2 * r)) * 180 / Math.PI;
  }
  const s1 = antara(L, ka, kb), s2 = antara(L, kb, ka);
  // segmen yang berputar = yang pusatnya paling jauh dari engsel? pakai s1 secara baku; pilihan dicoba dua-duanya
  const coba = (mover, diam, bagianMulaiA, tanda) => {
    const rot = v => putarPoin(v, engsel, tanda * teta);
    const A = bagianMulaiA ? ka : kb, B = bagianMulaiA ? kb : ka;
    const kA = L[A], kB = L[B];
    const hinge = engselKeA ? A === ka : A === kb; // apakah engsel = X_A
    const moverRot = mover.map(rot);
    let out;
    if (hinge) {
      // engsel = X_A -> bukaan di X_B
      out = [{ ...kB }, ...diam.map(v => ({ ...v })), { ...kA }, ...moverRot, { ...rot(kB), tag: 'sebar' }];
    } else {
      // engsel = X_B -> bukaan di X_A
      out = [{ ...kB }, ...diam.map(v => ({ ...v })), { ...kA, tag: 'sebar' }, { ...rot(kA) }, ...moverRot];
    }
    return bersihkan(out);
  };
  const kandidat = [];
  for (const mulaiA of [true, false]) {
    const mover = mulaiA ? s1 : s2, diam = mulaiA ? s2 : s1;
    for (const tanda of [1, -1]) {
      try {
        const k = coba(mover, diam, mulaiA, tanda);
        if (!berpotongan(k)) kandidat.push({ k, luas: luas(k), mulaiA, tanda });
      } catch { /* abaikan */ }
    }
  }
  if (!kandidat.length) throw new Error('Putaran menghasilkan kontur yang saling memotong. Kurangi jarak/sudut atau geser garis potong.');
  // bukaan = luas bertambah; pilih yang luasnya paling besar
  kandidat.sort((a, b) => b.luas - a.luas);
  const hasil = kandidat[0].k;
  return { ...potonganBaru(p, `${p.id}-putar`, hasil, {}), nama: `${p.nama} (disebar)`, sudutPakai: teta };
}
export { kotak, pusatLuas, luasBertanda };
