import { kotak } from '../inti/geometri.js';
import { hitungKampuh } from '../inti/resep.js';

// Susun potongan berdampingan (kiri ke kanan) supaya tidak saling tindih saat ditampilkan/diekspor.
// Mengembalikan [{p, dx, dy, kampuh}] ; dx,dy = pergeseran tampilan (cm). Isi potongan tidak diubah.
export function susun(daftar, { jeda = 8, kampuh = true } = {}) {
  let x = 0;
  const hasil = [];
  for (const p of daftar) {
    const kamp = kampuh ? hitungKampuh(p) : null;
    const b = kotak([...(kamp ?? p.kontur), ...(p.bantu ?? []).flat()]);
    const dx = x - b.x0, dy = -b.y0;
    hasil.push({ p, dx, dy, kampuh: kamp });
    x += b.lebar + jeda;
  }
  return hasil;
}
