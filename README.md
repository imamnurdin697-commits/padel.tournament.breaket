# Padel Tournament Bracket

Aplikasi web untuk mengelola turnamen padel dan pickleball: bagan, skor, klasemen, jadwal, dan undian pemain. Dibuat dengan HTML, CSS, dan JavaScript biasa, tanpa proses build.

**Buka aplikasi:** https://padeltournamentbreaket.vercel.app

## Fitur

- **8 tipe turnamen:** Tim (sistem gugur), Americano, Mexicano, Round Robin, Team Americano, Mixicano, Team Mexicano, dan King of the Court.
- **Format laga:** 1 game, best of 3, best of 5, total poin (16, 21, 24, 32), atau berdasarkan waktu.
- **5 halaman bagan** terpisah, masing-masing dengan nama, pemain, skor, dan lokasi sendiri.
- **Stage A sampai D** dengan klasemen per stage dan final gabungan.
- **Daftar pemain** ganda atau solo, dengan gender, rank, acak, dan impor CSV/TSV.
- **Spin** untuk mengundi urutan pemain atau pasangan.
- **Jadwal** otomatis per lapangan, pengingat, dan cek bentrok.
- **Riwayat, cadangan, Undo, dan Redo.**
- **Simpan PDF dan PNG.**
- **Akun (opsional):** sinkronisasi antarperangkat, tautan berbagi, dan chat antarperangkat dengan akun yang sama.
- Mode terang dan gelap, bahasa Indonesia dan Inggris, serta musik latar.

## Cara memakai

1. Buka halaman utama, lalu masuk ke halaman aturan.
2. Pilih olahraga, tipe turnamen, jumlah lapangan, dan format laga.
3. Isi daftar pemain, lalu tekan **Selesai**.
4. Tekan **Mulai turnamen**.
5. Klik kotak laga untuk mengisi skor. Tekan lama nama tim selama 1 detik untuk menang langsung.

Panduan lengkap ada di tombol **?** di dalam aplikasi.

## Penyimpanan data

- Tanpa login, data hanya tersimpan di browser perangkat itu (localStorage). Menghapus data browser juga menghapus turnamen.
- Dengan login, data turnamen disinkronkan ke akun lewat Supabase.
- Untuk turnamen penting, gunakan **Ekspor cadangan**.

## Menjalankan di komputer sendiri

Jalankan server lokal dari folder proyek:

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

Internet diperlukan untuk login, sinkronisasi, chat, dan font Google. Library Supabase, PDF, dan PNG ada di `assets/vendor/` (versinya di nama file).

## Struktur folder

```
index.html              Halaman utama
rules.html              Halaman aturan dan pengaturan
bracket.html            Halaman bagan
manifest.webmanifest    Pengaturan untuk dipasang di layar utama HP
icons/                  Ikon aplikasi
assets/
  styles.css            Gaya dasar
  theme.css             Tema akhir mode terang dan gelap (dimuat setelah styles.css)
  00-theme.js           Memasang tema sebelum halaman digambar
  00-final.js           Garis final gabungan dan tab baru final gabungan
  01-app.js             Logika utama: bagan, skor, akun, sinkronisasi
  02-contrast.js        Penyesuaian kontras teks
  03-categories.js      Menu dock
  04-dock.js            Pintasan melayang
  05-chat.js            Chat antarperangkat
  06-parallax.js        Animasi latar (bisa dimatikan dari menu mata)
  vendor/               Library pihak ketiga
  fonts/                Font papan skor dan judul
  images/               Foto latar
  music/                Musik latar
```

> **Penting:** `index.html`, `rules.html`, dan `bracket.html` harus berisi sama persis. JavaScript memilih halaman yang tampil dari nama file, jadi setiap perubahan HTML harus disalin ke ketiganya.

## Publikasi

Unggah semua file dan folder, bukan hanya `index.html`. Situs ini statis, jadi bisa dipasang di Vercel atau GitHub Pages tanpa perintah build.

## Keamanan

- Tiap halaman punya Content-Security-Policy: hanya script dari folder situs yang boleh berjalan. Script baru harus berupa file di `assets/`, dan alamat luar baru harus ditambahkan ke aturan itu di ketiga HTML.
- `vercel.json` memasang header keamanan di Vercel. GitHub Pages mengabaikannya.
- Data dari link berbagi dan file cadangan disaring sebelum ditampilkan.
- Link berbagi dibuka lewat fungsi `get_shared_tournament` di Supabase; daftar semua link tidak bisa diambil.

## Supabase

Alamat proyek dan kunci *publishable* ada di `assets/01-app.js`. Kunci itu memang boleh terlihat publik, tetapi data hanya aman jika Row Level Security (RLS) aktif dengan aturan yang benar pada tabel `tournaments`, `shared_tournaments`, `chat_messages`, dan `chat_devices`. Jangan pernah menaruh kunci `service_role` di repo ini.
