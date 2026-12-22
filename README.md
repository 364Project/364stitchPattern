# Pola Engine

Mesin resep pola jahit. Satu mesin, banyak resep: pola baru cukup ditulis sebagai berkas JSON di `resep/`.

Alur: **resep JSON + ukuran -> potongan (cm) -> operasi pecah pola -> SVG / DXF (mm, 1:1)**

## Struktur

```
index.html              halaman uji (jalan di HP, tanpa build)
resep/                  resep pola (celana-dasar.json) + index.json (daftar resep)
ukuran/                 tabel ukuran
src/inti/               ekspresi.js (rumus aman), geometri.js, resep.js (pembaca resep + kampuh)
src/operasi/            potong.js (belah, sebar), sambung.js, transformasi.js (geser/putar/cermin), index.js
src/keluaran/           svg.js, dxf.js, tataletak.js
src/ui/                 app.js, gaya.css
tes/                    tes otomatis + golden-celana.json (ukuran dari web lama)
docs/FORMAT-RESEP.md    cara menulis resep baru
```

## Menjalankan

- Halaman: modul ES butuh server, bukan `file://`. Lokal: `python3 -m http.server`, lalu buka `http://localhost:8000`. Di GitHub Pages langsung jalan.
- Tes: `npm run tes` (butuh Node 20+, tanpa dependensi).

## Menambah pola baru

1. Salin `resep/celana-dasar.json`, ubah `id`, `masukan`, `variabel`, `potongan`.
2. Tambahkan ke `resep/index.json`.
3. Tambahkan tes ukuran di `tes/` (bandingkan dengan pola kertas yang sudah terbukti).

## Batasan yang diketahui (v0.1)

- DXF belum diuji di CLO 3D / Gerber sungguhan. Format R12 (POLYLINE, LINE, TEXT), satuan mm. Notch ditulis sebagai garis pendek di layer `NOTCH`, bukan notch AAMA.
- Potongan hasil operasi tidak membawa kupnat, garis bantu, garis serat, dan label.
- `belah` / `sebar`: garis harus memotong kontur tepat 2 kali. Sebar hanya membuka (jarak > 0); memendekkan belum ada. Engsel titik putar harus di tepi kontur.
- Kampuh pinggang bawaan 0 cm (mengikuti web lama). Ubah di `kampuh.pinggang`.
- Pola celana mengikuti GAMBAR web lama. Teks instruksi lama bilang B ke B1 = panggul/4 - 1, padahal gambarnya memakai A1 + 1 cm; keduanya sama untuk LAKI, selisih 1 cm untuk PEREMPUAN.
- Kupnat depan kini menempel di garis pinggang yang miring (web lama sedikit melayang di atasnya).
