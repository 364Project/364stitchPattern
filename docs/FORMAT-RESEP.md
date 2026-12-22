# Format resep (format: 1)

Resep adalah satu berkas JSON. Satuan **cm**. Sumbu **y ke bawah** (titik awal di pinggang, y membesar ke arah bawah).
Mesin membaca resep, menghitung titik demi titik, lalu menghasilkan potongan (kontur + kampuh + kupnat + garis bantu).

## Kerangka

```json
{
  "format": 1, "id": "celana-dasar", "nama": "Celana Dasar",
  "pilihan":  [{ "id": "gender", "label": "Jenis", "nilai": ["LAKI", "PEREMPUAN"] }],
  "masukan":  [{ "id": "panggul", "label": "Lingkar panggul", "min": 50, "maks": 220 }],
  "tabelUkuran": { "berkas": "ukuran/celana.json", "pilihDari": "gender" },
  "kampuh":   { "luar": 1.5, "dalam": 1.5, "pesak": 1.5, "tengah": 1.5, "bawah": 4, "pinggang": 0 },
  "variabel": [ ... ],
  "potongan": [ ... ]
}
```

- `pilihan` = masukan berupa pilihan teks (mis. jenis kelamin). `masukan` = angka dari pengguna (cm).
- `variabel` = nilai turunan, dihitung berurutan; boleh memakai variabel/masukan sebelumnya.
  - Rumus: `{ "nama": "pesak", "rumus": "panggul/4+2.5" }`
  - Berdasarkan pilihan: `{ "nama": "kupnatW", "pilih": "gender", "nilai": { "LAKI": 2, "PEREMPUAN": 3 } }`
- Rumus mendukung `+ - * / ^`, tanda kurung, dan fungsi `min max sqrt abs pow round hypot sin cos tan asin acos atan2` (sudut dalam derajat). Tidak ada `eval`.

## Potongan

```json
{
  "id": "depan", "nama": "Celana Depan",
  "langkah": [
    { "nama": "lebarD", "rumus": "AA1pakai+1+lidah" },
    { "titik": "A",  "x": "-lebarD/2", "y": "0", "ket": "Pinggang sisi luar" },
    { "titik": "A1", "x": "A.x+AA1pakai", "y": "1.25" }
  ],
  "kontur": { "mulai": "A", "sisi": [
    { "ke": "A1", "tag": "pinggang" },
    { "ke": "C1", "tag": "pesak", "kubik": [["B1.x", "B1.y+3"], ["C1.x-3", "pesak-2"]] },
    { "ke": "A",  "tag": "luar",  "kuadrat": ["A.x-1.3", "(A.y+B.y)/2"] }
  ]},
  "kupnat": [{ "titik": ["L1", "L", "L2"] }],
  "bantu":  [{ "garis": [["-20", "0"], ["20", "0"]] }],
  "serat":  { "dari": ["0", "40"], "ke": ["0", "90"] },
  "tanda":  ["B", "D"],
  "label":  { "teks": "CELANA DEPAN", "x": "-9", "y": "pesak+22" }
}
```

- `langkah` dievaluasi berurutan. Titik `A` otomatis menyediakan `A.x` dan `A.y` untuk rumus berikutnya.
- `kontur`: dimulai dari `mulai`, tiap `sisi` berjalan ke titik `ke` (garis lurus, atau `kubik` / `kuadrat` dengan titik kontrol). Sisi terakhir harus kembali ke titik awal.
- `tag` menentukan lebar kampuh sisi itu (lihat `kampuh`). Tag baku: `luar dalam pesak tengah bawah pinggang`. Operasi pecah pola menambah `belah` dan `sebar`. Tag tidak dikenal memakai `lainnya`.
- `tanda` = daftar titik di kontur yang diberi tanda (notch).

## Operasi pecah pola (data JSON)

Semua operasi berupa objek data sehingga dapat disimpan sebagai riwayat proyek.

| jenis | isi | fungsi |
|---|---|---|
| `belah` | `potongan`, `garis` | pecah menjadi dua di sepanjang garis |
| `sebarSejajar` | `potongan`, `garis`, `arah`, `jarak` | geser satu bagian sejauh `jarak`, celah ditutup: memperpanjang / memperlebar |
| `sebarTitikPutar` | `potongan`, `garis`, `pusat`, `jarak` atau `sudut` | putar satu bagian di engsel pada tepi: bukaan kembang / pindah kupnat |
| `sambung` | `a`, `sisiA`, `b`, `sisiB`, `hasil` | gabung dua potongan pada sisi sepanjang sama |
| `geser` `putar` `cermin` | lihat `src/operasi/index.js` | pindahkan seluruh potongan |

Garis harus memotong kontur tepat di 2 titik.
