import { evaluasi } from '../inti/resep.js';
import { terapkan, terapkanSemua } from '../operasi/index.js';
import { renderSVG } from '../keluaran/svg.js';
import { buatDXF } from '../keluaran/dxf.js';

const $ = id => document.getElementById(id);
const status = { resep: null, tabel: null, masukan: {}, riwayat: [], potongan: [], dasar: [] };

function tampilkanGalat(pesan) { const e = $('galat'); e.hidden = !pesan; e.textContent = pesan || ''; }
const ambilJSON = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`Gagal memuat ${url} (${r.status})`); return r.json(); };

async function muatResep(berkas) {
  status.resep = await ambilJSON(berkas);
  const t = status.resep.tabelUkuran;
  status.tabel = t ? await ambilJSON(t.berkas) : null;
  status.riwayat = [];
  bangunFormulir();
}

function bangunFormulir() {
  const r = status.resep;
  $('pilihan').innerHTML = (r.pilihan ?? []).map(p => `<label>${p.label}<select data-pilihan="${p.id}">${p.nilai.map(n => `<option>${n}</option>`).join('')}</select></label>`).join('');
  $('masukan').innerHTML = (r.masukan ?? []).map(f => `<label>${f.label} (cm)<input type="number" step="0.5" data-masukan="${f.id}"></label>`).join('');
  document.querySelectorAll('[data-pilihan]').forEach(el => el.addEventListener('change', () => { isiNomor(); isiDariNomor(); hitungUlang(true); }));
  document.querySelectorAll('[data-masukan]').forEach(el => el.addEventListener('input', () => { $('selNomor').value = 'CUSTOM'; hitungUlang(true); }));
  isiNomor(); isiDariNomor(); hitungUlang(true);
}

function pilihanSaatIni() { const o = {}; document.querySelectorAll('[data-pilihan]').forEach(el => { o[el.dataset.pilihan] = el.value; }); return o; }
function isiNomor() {
  const t = status.resep.tabelUkuran, sel = $('selNomor');
  if (!status.tabel || !t) { sel.innerHTML = '<option value="CUSTOM">Custom</option>'; return; }
  const baris = status.tabel[pilihanSaatIni()[t.pilihDari]] ?? {};
  sel.innerHTML = Object.keys(baris).map(n => `<option>${n}</option>`).join('') + '<option value="CUSTOM">Custom</option>';
  sel.value = Object.keys(baris).includes('32') ? '32' : Object.keys(baris)[0] ?? 'CUSTOM';
}
function isiDariNomor() {
  const t = status.resep.tabelUkuran, n = $('selNomor').value;
  if (!status.tabel || !t || n === 'CUSTOM') return;
  const u = status.tabel[pilihanSaatIni()[t.pilihDari]][n];
  document.querySelectorAll('[data-masukan]').forEach(el => { el.value = u[el.dataset.masukan]; });
}
$('selNomor').addEventListener('change', () => { isiDariNomor(); hitungUlang(true); });

function bacaMasukan() {
  const m = { ...pilihanSaatIni() };
  document.querySelectorAll('[data-masukan]').forEach(el => { m[el.dataset.masukan] = parseFloat(el.value); });
  return m;
}

function hitungUlang(ulangRiwayat = false) {
  try {
    tampilkanGalat('');
    const hasil = evaluasi(status.resep, bacaMasukan());
    status.dasar = hasil.potongan;
    if (ulangRiwayat) status.riwayat = [];
    status.potongan = terapkanSemua(status.dasar, status.riwayat);
    gambar(); isiPanelOperasi();
  } catch (e) { tampilkanGalat(e.message); }
}

function gambar() {
  $('pratinjau').innerHTML = renderSVG(status.potongan, { kampuh: $('cekKampuh').checked, titik: $('cekTitik').checked, bantu: $('cekBantu').checked });
  $('riwayat').innerHTML = status.riwayat.map(o => `<li>${deskripsi(o)}</li>`).join('');
  $('infoDXF').textContent = `${status.potongan.length} potongan. DXF: satuan mm, skala 1:1. Saat impor ke CLO 3D pilih satuan mm.`;
}
['cekKampuh', 'cekTitik', 'cekBantu'].forEach(id => $(id).addEventListener('change', gambar));

function deskripsi(o) {
  const n = { sebarSejajar: 'Sebar sejajar', sebarTitikPutar: 'Sebar titik putar', belah: 'Belah' }[o.jenis] ?? o.jenis;
  return `${n} pada ${o.potongan}${o.jarak ? `, ${o.jarak} cm` : ''}`;
}

function isiPanelOperasi() {
  const ids = status.potongan.map(p => p.id);
  const lama = $('opPotongan').value;
  $('opPotongan').innerHTML = ids.map(i => `<option>${i}</option>`).join('');
  if (ids.includes(lama)) $('opPotongan').value = lama;
  isiTitik();
}
function isiTitik() {
  const p = status.potongan.find(x => x.id === $('opPotongan').value);
  const nama = Object.keys(p?.titik ?? {});
  const opsi = nama.map(n => `<option>${n}</option>`).join('');
  ['opTitikAcuan', 'opEngsel', 'opTujuan'].forEach(id => { const lama = $(id).value; $(id).innerHTML = opsi; if (nama.includes(lama)) $(id).value = lama; });
  if (!$('opTujuan').value || $('opTujuan').value === $('opEngsel').value) $('opTujuan').selectedIndex = Math.min(nama.length - 1, 4);
  isiArah();
}
function isiArah() {
  const H = $('opOrientasi').value === 'H';
  $('opArah').innerHTML = H ? '<option value="1">Bagian bawah (memanjang ke bawah)</option><option value="-1">Bagian atas (memanjang ke atas)</option>'
    : '<option value="1">Bagian kanan (melebar ke kanan)</option><option value="-1">Bagian kiri (melebar ke kiri)</option>';
}
$('opPotongan').addEventListener('change', isiTitik);
$('opOrientasi').addEventListener('change', isiArah);
$('opJenis').addEventListener('change', () => {
  const j = $('opJenis').value;
  $('opSejajar').hidden = j === 'sebarTitikPutar';
  $('opPutar').hidden = j !== 'sebarTitikPutar';
  $('opBelah').hidden = j !== 'belah';
  if (j === 'belah') $('opSejajar').hidden = false;
  $('opJarak').closest('label').hidden = j === 'belah';
  $('opArah').closest('label').hidden = j === 'belah';
});

function bangunOperasi() {
  const j = $('opJenis').value, id = $('opPotongan').value;
  const p = status.potongan.find(x => x.id === id);
  if (j === 'sebarTitikPutar') {
    const a = p.titik[$('opEngsel').value], b = p.titik[$('opTujuan').value];
    if (!a || !b || a === b) throw new Error('Pilih dua titik berbeda untuk engsel dan tujuan garis');
    return { jenis: j, potongan: id, garis: [[a.x, a.y], [b.x, b.y]], pusat: [a.x, a.y], jarak: parseFloat($('opBukaan').value) };
  }
  const acuan = p.titik[$('opTitikAcuan').value], off = parseFloat($('opOffset').value) || 0;
  const H = $('opOrientasi').value === 'H';
  const garis = H ? [[-500, acuan.y + off], [500, acuan.y + off]] : [[acuan.x + off, -500], [acuan.x + off, 500]];
  if (j === 'belah') return { jenis: j, potongan: id, garis };
  const s = parseInt($('opArah').value, 10);
  return { jenis: j, potongan: id, garis, arah: H ? [0, s] : [s, 0], jarak: parseFloat($('opJarak').value) };
}

$('btnTerapkan').addEventListener('click', () => {
  try {
    tampilkanGalat('');
    const op = bangunOperasi();
    const baru = terapkan(status.potongan, op);
    status.riwayat.push(op); status.potongan = baru; gambar(); isiPanelOperasi();
  } catch (e) { tampilkanGalat(e.message); }
});
$('btnUrung').addEventListener('click', () => { status.riwayat.pop(); hitungUlang(false); });
$('btnReset').addEventListener('click', () => { status.riwayat = []; hitungUlang(false); });

function unduh(nama, isi, tipe) {
  const url = URL.createObjectURL(new Blob([isi], { type: tipe }));
  const a = document.createElement('a'); a.href = url; a.download = nama; document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
}
$('btnDXF').addEventListener('click', () => {
  try { const { dxf } = buatDXF(status.potongan, { kampuh: $('cekKampuh').checked, bantu: $('cekBantu').checked, labelTitik: $('cekTitik').checked }); unduh(`${status.resep.id}.dxf`, dxf, 'application/dxf'); tampilkanGalat(''); }
  catch (e) { tampilkanGalat(e.message); }
});
$('btnSVG').addEventListener('click', () => unduh(`${status.resep.id}.svg`, $('pratinjau').innerHTML, 'image/svg+xml'));
$('btnSimpan').addEventListener('click', () => unduh(`${status.resep.id}-proyek.json`, JSON.stringify({ format: 1, resep: status.resep.id, masukan: bacaMasukan(), riwayat: status.riwayat }, null, 1), 'application/json'));
$('berkasProyek').addEventListener('change', async ev => {
  try {
    const pr = JSON.parse(await ev.target.files[0].text());
    if (pr.format !== 1) throw new Error('Format proyek tidak dikenal');
    for (const [k, v] of Object.entries(pr.masukan ?? {})) { const el = document.querySelector(`[data-pilihan="${k}"],[data-masukan="${k}"]`); if (el) el.value = v; }
    $('selNomor').value = 'CUSTOM';
    status.riwayat = pr.riwayat ?? []; hitungUlang(false);
  } catch (e) { tampilkanGalat(`Gagal membuka proyek: ${e.message}`); }
});

(async () => {
  try {
    const daftar = await ambilJSON('resep/index.json');
    $('selResep').innerHTML = daftar.resep.map(r => `<option value="${r.berkas}">${r.nama}</option>`).join('');
    $('selResep').addEventListener('change', () => muatResep($('selResep').value).catch(e => tampilkanGalat(e.message)));
    await muatResep(daftar.resep[0].berkas);
    $('opJenis').dispatchEvent(new Event('change'));
  } catch (e) { tampilkanGalat(e.message); }
})();
