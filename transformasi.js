import { geserPoin, putarPoin, salin } from '../inti/geometri.js';

// Terapkan fungsi f(titik)->titik ke seluruh isi potongan (kontur, titik, kupnat, bantu, serat, label).
export function petakan(p, f, { balikArah = false } = {}) {
  const peta = s => (s ? f(s) : s);
  let kontur = p.kontur.map(v => ({ ...f(v), tag: v.tag, sudut: v.sudut, id: v.id }));
  if (balikArah) {
    // balik urutan simpul; tag sisi i (v_i -> v_i+1) pindah ke sisi yang sama dengan arah terbalik
    const n = kontur.length, asli = kontur;
    kontur = asli.map((_, k) => {
      const v = asli[n - 1 - k];
      return { ...v, tag: asli[((n - 2 - k) % n + n) % n].tag };
    });
  }
  const titik = {};
  for (const [k, v] of Object.entries(p.titik ?? {})) titik[k] = f(v);
  return {
    ...p, kontur, titik,
    kupnat: (p.kupnat ?? []).map(l => l.map(v => ({ ...f(v), id: v.id }))),
    bantu: (p.bantu ?? []).map(l => l.map(f)),
    serat: p.serat ? { a: f(p.serat.a), b: f(p.serat.b) } : null,
    label: p.label ? { ...p.label, ...peta({ x: p.label.x, y: p.label.y }) } : null,
  };
}

export const geser = (p, dx, dy) => petakan(p, v => geserPoin(v, dx, dy));
export const putar = (p, pusat, derajat) => petakan(p, v => putarPoin(v, pusat, derajat));

// Cermin terhadap garis lurus melalui p1 dan p2.
export function cermin(p, p1, p2) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y, L2 = dx * dx + dy * dy;
  if (L2 < 1e-12) throw new Error('Garis cermin tidak valid (dua titik sama)');
  const f = v => {
    const t = ((v.x - p1.x) * dx + (v.y - p1.y) * dy) / L2;
    const fx = p1.x + t * dx, fy = p1.y + t * dy;
    return { ...v, x: 2 * fx - v.x, y: 2 * fy - v.y };
  };
  return petakan(p, f, { balikArah: true });
}

export { salin };
