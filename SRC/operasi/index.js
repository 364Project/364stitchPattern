import { geser, putar, cermin } from './transformasi.js';
import { belah, sebarSejajar, sebarTitikPutar } from './potong.js';
import { sambung } from './sambung.js';

export { geser, putar, cermin, belah, sebarSejajar, sebarTitikPutar, sambung };
export { indeksSisi } from './sambung.js';

const pt = ([x, y]) => ({ x, y });

// Operasi sebagai data (JSON) supaya bisa disimpan sebagai riwayat/proyek:
// { jenis:'belah', potongan:'depan', garis:[[x,y],[x,y]] }
// { jenis:'sebarSejajar', potongan:'depan', garis:[[..],[..]], arah:[0,1], jarak:10 }
// { jenis:'sebarTitikPutar', potongan:'depan', garis:[[..],[..]], pusat:[x,y], jarak:3 | sudut:5 }
// { jenis:'geser', potongan:'depan', dx:0, dy:5 }  { jenis:'putar', potongan, pusat:[x,y], derajat }
// { jenis:'cermin', potongan, garis:[[..],[..]] }
// { jenis:'sambung', a:'depan', sisiA:3, b:'belakang', sisiB:2, hasil:'gabungan' }
export function terapkan(daftar, op) {
  const ada = id => { const p = daftar.find(x => x.id === id); if (!p) throw new Error(`Potongan "${id}" tidak ada`); return p; };
  const ganti = (id, baru) => { const i = daftar.findIndex(x => x.id === id); return [...daftar.slice(0, i), ...baru, ...daftar.slice(i + 1)]; };
  switch (op.jenis) {
    case 'belah': { const p = ada(op.potongan); return ganti(p.id, belah(p, pt(op.garis[0]), pt(op.garis[1]))); }
    case 'sebarSejajar': { const p = ada(op.potongan); return ganti(p.id, [sebarSejajar(p, pt(op.garis[0]), pt(op.garis[1]), op.arah, op.jarak)]); }
    case 'sebarTitikPutar': { const p = ada(op.potongan); return ganti(p.id, [sebarTitikPutar(p, pt(op.garis[0]), pt(op.garis[1]), pt(op.pusat), { jarakCm: op.jarak, sudut: op.sudut })]); }
    case 'geser': { const p = ada(op.potongan); return ganti(p.id, [geser(p, op.dx ?? 0, op.dy ?? 0)]); }
    case 'putar': { const p = ada(op.potongan); return ganti(p.id, [putar(p, pt(op.pusat), op.derajat)]); }
    case 'cermin': { const p = ada(op.potongan); return ganti(p.id, [cermin(p, pt(op.garis[0]), pt(op.garis[1]))]); }
    case 'sambung': {
      const a = ada(op.a), b = ada(op.b);
      const baru = sambung(a, op.sisiA, b, op.sisiB, { id: op.hasil });
      return [...daftar.filter(x => x.id !== a.id && x.id !== b.id), baru];
    }
    default: throw new Error(`Jenis operasi "${op.jenis}" tidak dikenal`);
  }
}

export function terapkanSemua(daftar, riwayat) { return riwayat.reduce((d, op) => terapkan(d, op), daftar); }
