// Geometri dasar. Satuan: cm. Sumbu y ke BAWAH (seperti kertas pola: pinggang di atas).
// Kontur = array simpul {x, y, tag, sudut}; "tag" milik sisi yang mulai dari simpul itu
// (simpul i -> simpul i+1). "sudut" = true bila simpul asli dari resep (bukan sampel kurva).

export const EPS = 1e-7;
export const salin = k => k.map(v => ({ ...v }));
export const jarak = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

export function kubik(p0, c1, c2, p1, n = 24) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push({
      x: u*u*u*p0.x + 3*u*u*t*c1.x + 3*u*t*t*c2.x + t*t*t*p1.x,
      y: u*u*u*p0.y + 3*u*u*t*c1.y + 3*u*t*t*c2.y + t*t*t*p1.y,
    });
  }
  return out;
}

export function kuadrat(p0, c, p1, n = 16) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push({ x: u*u*p0.x + 2*u*t*c.x + t*t*p1.x, y: u*u*p0.y + 2*u*t*c.y + t*t*p1.y });
  }
  return out;
}

// Luas bertanda (rumus tali sepatu). Tanda bergantung arah simpul; pakai Math.abs untuk luas biasa.
export function luasBertanda(k) {
  let s = 0;
  for (let i = 0; i < k.length; i++) {
    const a = k[i], b = k[(i + 1) % k.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}
export const luas = k => Math.abs(luasBertanda(k));

export function kotak(k) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of k) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x0, y0, x1, y1, lebar: x1 - x0, tinggi: y1 - y0 };
}

export function pusatLuas(k) {
  let cx = 0, cy = 0, a = 0;
  for (let i = 0; i < k.length; i++) {
    const p = k[i], q = k[(i + 1) % k.length], c = p.x * q.y - q.x * p.y;
    a += c; cx += (p.x + q.x) * c; cy += (p.y + q.y) * c;
  }
  if (Math.abs(a) < EPS) { const b = kotak(k); return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }; }
  return { x: cx / (3 * a), y: cy / (3 * a) };
}

export function panjangSisi(k, i) { return jarak(k[i], k[(i + 1) % k.length]); }

// Hapus simpul kembar berurutan (jarak < toleransi) dengan menjaga tag sisi yang tersisa.
export function bersihkan(k, tol = 1e-6) {
  const out = [];
  for (const p of k) {
    const last = out[out.length - 1];
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < tol) { last.tag = p.tag ?? last.tag; last.sudut = last.sudut || p.sudut; continue; }
    out.push({ ...p });
  }
  while (out.length > 1 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) < tol) {
    out.pop();
  }
  return out;
}

export const geserPoin = (p, dx, dy) => ({ ...p, x: p.x + dx, y: p.y + dy });
export function putarPoin(p, pusat, derajat) {
  const r = derajat * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const dx = p.x - pusat.x, dy = p.y - pusat.y;
  return { ...p, x: pusat.x + dx * c - dy * s, y: pusat.y + dx * s + dy * c };
}

function silang(ax, ay, bx, by) { return ax * by - ay * bx; }

// Perpotongan dua ruas (a1-a2) dan (b1-b2). Mengembalikan {x,y,t,u} atau null.
export function potongRuas(a1, a2, b1, b2) {
  const rx = a2.x - a1.x, ry = a2.y - a1.y, sx = b2.x - b1.x, sy = b2.y - b1.y;
  const d = silang(rx, ry, sx, sy);
  if (Math.abs(d) < EPS) return null;
  const t = silang(b1.x - a1.x, b1.y - a1.y, sx, sy) / d;
  const u = silang(b1.x - a1.x, b1.y - a1.y, rx, ry) / d;
  if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return null;
  return { x: a1.x + t * rx, y: a1.y + t * ry, t, u };
}

// True bila ada sisi yang saling memotong (bukan bertetangga). O(n^2), cukup untuk pola.
export function berpotongan(k) {
  const n = k.length;
  for (let i = 0; i < n; i++) {
    const a1 = k[i], a2 = k[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const b1 = k[j], b2 = k[(j + 1) % n];
      const h = potongRuas(a1, a2, b1, b2);
      if (h && h.t > 1e-6 && h.t < 1 - 1e-6 && h.u > 1e-6 && h.u < 1 - 1e-6) return true;
    }
  }
  return false;
}

export function didalam(k, p) {
  let masuk = false;
  for (let i = 0, j = k.length - 1; i < k.length; j = i++) {
    const a = k[i], b = k[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) masuk = !masuk;
  }
  return masuk;
}

// Kampuh: geser tiap sisi ke luar sejauh jarak[i], sudut dihubungkan dengan perpotongan garis (miter).
// jarak = fungsi (simpulAwalSisi) => cm. Sudut tajam dibatasi supaya tidak melontar jauh.
export function offsetKontur(k, jarakFn, batasMiter = 3) {
  const n = k.length;
  const arah = luasBertanda(k) > 0 ? 1 : -1; // >0: berlawanan jarum jam pada sumbu matematika -> luar = kanan
  const sisi = [];
  for (let i = 0; i < n; i++) {
    const a = k[i], b = k[(i + 1) % n];
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dx = (b.x - a.x) / L, dy = (b.y - a.y) / L;
    const nx = arah > 0 ? dy : -dy, ny = arah > 0 ? -dx : dx; // normal luar
    const d = jarakFn(a, i);
    sisi.push({ px: a.x + nx * d, py: a.y + ny * d, dx, dy, nx, ny, d });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const s0 = sisi[(i - 1 + n) % n], s1 = sisi[i];
    const det = silang(s0.dx, s0.dy, s1.dx, s1.dy);
    let x, y;
    if (Math.abs(det) < 1e-9) { x = k[i].x + (s0.nx * s0.d + s1.nx * s1.d) / 2; y = k[i].y + (s0.ny * s0.d + s1.ny * s1.d) / 2; }
    else {
      const t = silang(s1.px - s0.px, s1.py - s0.py, s1.dx, s1.dy) / det;
      x = s0.px + s0.dx * t; y = s0.py + s0.dy * t;
      const dm = Math.hypot(x - k[i].x, y - k[i].y), dmax = Math.max(s0.d, s1.d, 1e-6) * batasMiter;
      if (dm > dmax) { // potong miter: pakai titik tengah dua offset
        x = k[i].x + (s0.nx * s0.d + s1.nx * s1.d) / 2; y = k[i].y + (s0.ny * s0.d + s1.ny * s1.d) / 2;
      }
    }
    out.push({ x, y, tag: k[i].tag, sudut: k[i].sudut });
  }
  return out;
}

export function normalDalam(k, i) {
  const n = k.length, a = k[(i - 1 + n) % n], b = k[i], c = k[(i + 1) % n];
  const arah = luasBertanda(k) > 0 ? 1 : -1;
  const n1 = norm(b.x - a.x, b.y - a.y), n2 = norm(c.x - b.x, c.y - b.y);
  // normal luar tiap sisi lalu dirata-rata, dibalik jadi arah ke dalam
  const o1 = arah > 0 ? { x: n1.y, y: -n1.x } : { x: -n1.y, y: n1.x };
  const o2 = arah > 0 ? { x: n2.y, y: -n2.x } : { x: -n2.y, y: n2.x };
  const m = norm(o1.x + o2.x, o1.y + o2.y);
  return { x: -m.x, y: -m.y };
}
function norm(x, y) { const L = Math.hypot(x, y) || 1; return { x: x / L, y: y / L }; }
