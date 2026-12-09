# Laporan Proyek – Tri Wahana Karsa (versi baru, gratis)

Antarmuka untuk pengawas (isi progres dari HP) dan direksi (ringkasan proyek).
Tidak memakai domain atau hosting berbayar. Semua berkas adalah HTML, CSS, dan JavaScript biasa.

## Status

| Bagian | Status |
|---|---|
| Tampilan pengawas (pilih proyek, minggu, isi progres dengan tombol besar, simpan draf, kirim) | Dibangun, pratinjau berfungsi |
| Tampilan direksi (angka utama, perlu perhatian, kurva progres, termin) | Dibangun, pratinjau berfungsi |
| Perhitungan bobot, rencana, validasi, tagihan (`js/domain.js`) | Dibangun, 11 uji lulus |
| Server / data (`API_URL`) | **Belum dibangun.** Aplikasi belum tersambung ke spreadsheet |

Tanpa `API_URL`, aplikasi tidak menampilkan data apa pun dan menjelaskan bahwa belum tersambung.
Tidak ada data proyek yang dikarang. Mode `?contoh=1` hanya untuk pratinjau tampilan dan diberi label CONTOH.

## Cara membuka

1. Buka `index.html` di browser (Chrome, Edge, atau Safari di HP).
2. Pratinjau tampilan dengan data contoh: tambahkan `?contoh=1` di alamat, misalnya `index.html?contoh=1#/lapangan`.

## Uji perhitungan

```
node --test test/domain.test.js
```

## Hosting gratis (tanpa domain)

Pilihan yang tidak memerlukan kartu kredit atau domain:
- **GitHub Pages**: unggah folder ini ke repositori, aktifkan Settings → Pages. Alamat berbentuk `https://<akun>.github.io/<repo>/`.
- **Netlify Drop / Cloudflare Pages**: seret folder ini ke situs mereka. Alamat gratis disediakan.

Berkas `config.js` boleh berada di hosting publik, karena tidak berisi rahasia. PIN tidak pernah disimpan di kode.

## Penyimpanan data (gratis)

Tetap memakai Google Sheets dan Apps Script (keduanya gratis) agar data lama tetap dipakai.
Penting: **jangan deploy ulang Web App produksi yang sekarang berjalan**. Buat proyek Apps Script terpisah
untuk API baru, lalu isi `API_URL` di `config.js` dengan URL deployment baru tersebut.
Kontrak API ada di `js/api.js`. Pemeriksaan PIN, akses proyek, dan aturan persetujuan dilakukan di server.

## Berkas

```
index.html        halaman utama (satu halaman, router di js/app.js)
config.js         alamat API (kosong = belum tersambung)
css/style.css     tampilan (ramah HP, huruf besar, kontras tinggi)
js/domain.js      rumus bobot, rencana, tagihan, format Rupiah dan tanggal Indonesia
js/api.js         panggilan ke server dan pesan galat yang ramah
js/app.js         layar pengawas, direksi, masuk PIN, dan kurva progres
test/             uji untuk domain.js
```

## Prinsip UI yang dipakai

- Satu layar, satu tindakan utama. Langkah ditunjukkan (1 Proyek, 2 Minggu, 3 Isi, 4 Kirim).
- Tombol besar, tombol + dan − untuk angka, dan kolom angka yang langsung memberi tahu jika nilainya salah.
- Draf disimpan di HP saat jaringan putus. PIN hanya di sesi tab, tidak disimpan permanen.
- Angka aktual, rencana, dan nilai tagihan diberi label berbeda. Progres fisik tidak otomatis menjadi tagihan.
- Format Rupiah dan tanggal Indonesia di seluruh layar.
