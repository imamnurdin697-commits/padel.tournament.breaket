# Bagan Padel (PADEL TOURNAMENT BRACKET)

Aplikasi bagan turnamen padel dalam satu file HTML. Tidak perlu server atau instalasi.

## Cara menjalankan
- Buka `index.html` di browser, atau
- Publikasikan di GitHub Pages (lihat langkah di bawah).

## Fitur utama
- 5 halaman bagan terpisah, dengan nama, tim, skor, dan lokasi sendiri
- Daftar pemain (ganda atau solo), Acak, Reset, dan Tim pasangan
- Spin: roda undian untuk mengisi urutan bagan
- Stage A dan B, juara 3, jadwal, jam, tanggal, dan court per pertandingan
- Undo dan Redo (Ctrl+Z dan Ctrl+Y)
- Export PDF, mode gelap, dan bahasa Indonesia atau English

## Catatan
- Data disimpan di browser masing-masing (localStorage), bukan di server.
- Export PDF dan font memakai koneksi internet (CDN).

## Publikasi di GitHub Pages
1. Buat repository baru di GitHub, misalnya `bagan-padel`.
2. Upload `index.html` dan `README.md` ke repository tersebut.
3. Buka Settings, lalu Pages.
4. Di Source, pilih branch `main` dan folder `/ (root)`, lalu Save.
5. Tunggu beberapa menit. Alamatnya akan muncul sebagai `https://<username>.github.io/bagan-padel/`.
