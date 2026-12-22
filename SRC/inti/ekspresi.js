// Pengurai rumus aman (tanpa eval). Contoh: "panggul/4+2.5", "hypot(F1.x-F.x, F1.y-F.y)"
// Operator: + - * / ^ , tanda kurung. Fungsi: min max sqrt abs pow round sin cos tan asin acos atan2 hypot
// Sudut pada fungsi trigonometri memakai DERAJAT.

const FUNGSI = {
  min: Math.min, max: Math.max, sqrt: Math.sqrt, abs: Math.abs, pow: Math.pow,
  round: Math.round, hypot: Math.hypot,
  sin: d => Math.sin(d * Math.PI / 180), cos: d => Math.cos(d * Math.PI / 180),
  tan: d => Math.tan(d * Math.PI / 180),
  asin: x => Math.asin(x) * 180 / Math.PI, acos: x => Math.acos(x) * 180 / Math.PI,
  atan2: (y, x) => Math.atan2(y, x) * 180 / Math.PI,
};

function token(str) {
  const out = [];
  const re = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*)|(.))/y;
  let m;
  while (re.lastIndex < str.length && (m = re.exec(str))) {
    if (m[1] !== undefined) out.push({ t: 'n', v: parseFloat(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 'i', v: m[2] });
    else if (m[3] !== undefined && m[3].trim() !== '') out.push({ t: 'o', v: m[3] });
  }
  return out;
}

const cache = new Map();

export function kompilasi(rumus) {
  if (typeof rumus === 'number') return () => rumus;
  const kunci = String(rumus);
  if (cache.has(kunci)) return cache.get(kunci);
  const tk = token(kunci);
  let p = 0;
  const lihat = () => tk[p];
  const ambil = () => tk[p++];
  const galat = pesan => { throw new Error(`Rumus "${kunci}": ${pesan}`); };

  function ekspresi() {
    let kiri = suku();
    while (lihat() && lihat().t === 'o' && (lihat().v === '+' || lihat().v === '-')) {
      const op = ambil().v, kanan = suku(), k = kiri;
      kiri = op === '+' ? s => k(s) + kanan(s) : s => k(s) - kanan(s);
    }
    return kiri;
  }
  function suku() {
    let kiri = unari();
    while (lihat() && lihat().t === 'o' && (lihat().v === '*' || lihat().v === '/')) {
      const op = ambil().v, kanan = unari(), k = kiri;
      kiri = op === '*' ? s => k(s) * kanan(s) : s => k(s) / kanan(s);
    }
    return kiri;
  }
  function unari() {
    if (lihat() && lihat().t === 'o' && lihat().v === '-') { ambil(); const x = unari(); return s => -x(s); }
    if (lihat() && lihat().t === 'o' && lihat().v === '+') { ambil(); return unari(); }
    return pangkat();
  }
  function pangkat() {
    const dasar = utama();
    if (lihat() && lihat().t === 'o' && lihat().v === '^') { ambil(); const e = unari(); return s => Math.pow(dasar(s), e(s)); }
    return dasar;
  }
  function utama() {
    const t = ambil();
    if (!t) galat('rumus berakhir terlalu cepat');
    if (t.t === 'n') return () => t.v;
    if (t.t === 'o' && t.v === '(') {
      const e = ekspresi();
      if (!lihat() || lihat().v !== ')') galat('kurung tutup hilang');
      ambil(); return e;
    }
    if (t.t === 'i') {
      if (lihat() && lihat().t === 'o' && lihat().v === '(') {
        const f = FUNGSI[t.v];
        if (!f) galat(`fungsi "${t.v}" tidak dikenal`);
        ambil();
        const arg = [];
        if (!(lihat() && lihat().v === ')')) {
          arg.push(ekspresi());
          while (lihat() && lihat().v === ',') { ambil(); arg.push(ekspresi()); }
        }
        if (!lihat() || lihat().v !== ')') galat('kurung tutup hilang');
        ambil();
        return s => f(...arg.map(a => a(s)));
      }
      const nama = t.v;
      return s => {
        const v = s[nama];
        if (typeof v !== 'number' || Number.isNaN(v)) throw new Error(`Rumus "${kunci}": nama "${nama}" belum punya nilai`);
        return v;
      };
    }
    return galat(`simbol "${t.v}" tidak dikenal`);
  }

  const fn = ekspresi();
  if (p < tk.length) galat(`sisa rumus tidak terbaca di "${tk[p].v}"`);
  cache.set(kunci, fn);
  return fn;
}

export function hitung(rumus, scope) { return kompilasi(rumus)(scope); }
