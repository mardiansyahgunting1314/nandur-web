# NANDUR Web

Aplikasi web NANDUR, platform tanam pohon yang menghubungkan **penanam** (pemilik modal), **petani**, **pembeli hasil panen**, dan **admin**. "Nandur" berarti menanam.

Web ini hanya antarmuka. Semua data dan semua hitungan uang berasal dari [NANDUR API](docs/KONTRAK-API.md); web tidak menyimpan data dan tidak menghitung harga sendiri.

> Status: **demo**. Semua data contoh fiktif dan pembayaran disimulasikan: tidak ada uang yang berpindah.

**Coba langsung di peramban: <https://mardiansyahgunting1314.github.io/nandur-web/>** (demo statis, lihat [Demo statis di GitHub Pages](#demo-statis-di-github-pages)).

**Aplikasi Android:** [unduh APK v0.4.0](https://github.com/mardiansyahgunting1314/nandur-mobile/releases/download/v0.4.0/nandur-v0.4.0.apk) (Android 7.0 atau lebih baru). Saat ada rilis baru di [nandur-mobile](https://github.com/mardiansyahgunting1314/nandur-mobile), perbarui `src/lib/aplikasi.ts`.

![Beranda NANDUR](docs/screenshots/beranda.png)

## Yang bisa dicoba

| Peran | Layar |
|---|---|
| Tamu | Beranda, paket tanam dan saringannya, detail paket, katalog jenis pohon, pasar hasil panen, panduan perawatan, masuk, daftar (2 langkah), lupa kata sandi (3 langkah) |
| Penanam | Ringkasan, alur Tanam (atur, periksa biaya, setuju, bayar simulasi), detail investasi (Lingkar Tahun, peta pohon, laporan, buku dana), detail pohon, Lahan saya (ajukan, lihat status, perbaiki bila ditolak) |
| Pembeli | Pasar, memesan hasil panen, pesanan saya, permintaan pasokan (buat dan tutup) |
| Admin | Ringkasan antrean, tinjauan laporan, investasi dan pencairan dana, pemeriksaan petani, pemeriksaan lahan, pesanan, buku dana |
| Petani | Ringkasan singkat, pesanan masuk, verifikasi akun, Lahan saya, dan permintaan pembeli. Tugas dan laporan dikerjakan dari aplikasi mobile |
| Semua yang masuk | Menu profil di kanan atas (Profil, Keamanan, Notifikasi, Keluar). Akun saya: foto, nama, nomor HP, alamat (`/akun`); ganti kata sandi dan perangkat yang sedang masuk (`/akun/keamanan`); hak akses peran (`/akun/hak-akses`); tiga saklar notifikasi (`/akun/notifikasi`) |
| Mode coba | Diagnostik (`/debug`): versi, target, tes koneksi, catatan kejadian tanpa isi formulir, salin info |

Tangkapan layar ada di [docs/screenshots](docs/screenshots).

## Tampilan

Desainnya memakai permukaan kaca di atas latar "Kebun pagi" (SVG buatan sendiri): penuh di beranda dan halaman masuk, tenang di layar kerja. Rinciannya ada di [docs/DESAIN.md](docs/DESAIN.md). Bila peramban meminta transparansi dikurangi, kontras ditambah, atau tidak mendukung `backdrop-filter`, permukaan menjadi padat. Kontras teks diperiksa oleh `tests/unit/kontras.test.ts`.

## Menjalankan di komputer sendiri

Butuh Node.js 22 dan npm.

```bash
npm install
cp .env.example .env.local   # sesuaikan bila alamat API berbeda
npm run dev                  # http://localhost:3000
```

Web membutuhkan API. Ada dua pilihan:

1. **API sungguhan** dari repo `nandur-api`: jalankan `npm run demo` di sana (port 4000, mode demo menyala).
2. **Mock kontrak** bawaan repo ini, tanpa basis data: `npm run mock` (port 4000). Mock mengikuti `docs/KONTRAK-API.md` dan dipakai oleh tes.

### Akun demo

Akun demo adalah **data contoh** yang hanya ada bila API dijalankan dalam mode demo (`DEMO_MODE=true`). Di luar mode demo akun ini tidak ada.

- Email `demo@nandur.com`, sandi `user123`, atau tekan **Masuk dengan akun demo** di halaman Masuk.
- Setelah masuk, pita **Ganti peran** di atas halaman memindahkan Anda ke akun contoh Penanam, Petani, Pembeli, atau Admin tanpa mengetik sandi.

Tombol "Masuk dengan akun demo" tampil saat `npm run dev`. Pada build produksi tombol itu mati, kecuali `NANDUR_DEMO_ACCOUNTS=true` diisi dengan sengaja.

### Cerita demo

1. **Penanam**: buka *Tanam*, pilih paket, tekan *Tanam di paket ini*. Atur jumlah pohon, tekan *Hitung biaya*, baca rinciannya, centang persetujuan, lalu *Bayar (simulasi)*.
2. **Petani** (aplikasi mobile): buka tugas penanaman dan kirim laporan berfoto.
3. **Admin** (*Ganti peran* > Admin): buka *Laporan*, setujui laporan itu. Buka *Investasi*, tekan *Cairkan dana ke petani*, pilih *Tahap tanam*.
4. **Penanam**: buka investasinya. Cincin Lingkar Tahun maju ke tahap Tumbuh, pohon muncul di peta, laporan dan pencairan tercatat.
5. **Petani** (aplikasi mobile): catat panen dan tawarkan di Pasar.
6. **Pembeli**: buka *Pasar*, pesan hasil panen. **Petani** membuka *Ringkasan* lalu mengonfirmasi dan menandai sudah dikirim. **Pembeli** menekan *Barang sudah saya terima*. Bagi hasil tampil di *Buku dana* admin dan di buku dana investasi penanam.

## Demo statis di GitHub Pages

Alamat: <https://mardiansyahgunting1314.github.io/nandur-web/>. Diterbitkan ulang otomatis setiap ada push ke `main` oleh [.github/workflows/pages.yml](.github/workflows/pages.yml); bila lint, periksa tipe, tes unit, atau cerita demo gagal, penerbitan tidak berjalan.

API NANDUR belum di-hosting. Karena itu ada target build kedua: demo yang seluruhnya berjalan di peramban, tanpa server. Layar, tampilan, dan teksnya sama dengan aplikasi sungguhan karena keduanya memakai kode layar yang sama (`src/layar`). Masuk dengan tombol **Masuk dengan akun demo** (atau `demo@nandur.com` / `user123`), lalu pakai **Ganti peran** di pita atas.

Bedanya dengan aplikasi sungguhan:

| | Aplikasi sungguhan (`npm run build`) | Demo statis (`npm run build:statis`) |
|---|---|---|
| Data | NANDUR API | Data contoh fiktif di peramban Anda (`localStorage`). Orang lain tidak melihat perubahan Anda. **Mulai ulang data contoh** (menu akun atau halaman Debug) mengembalikannya ke awal |
| Masuk | Sesi sungguhan: token di cookie httpOnly, penjaga peran di server | Bukan autentikasi sungguhan. Hanya akun contoh; penjagaan peran hanya di peramban |
| Pendaftaran dan lupa kata sandi | Ada. Kode atur ulang dikirim lewat email; pada API mode demo kodenya ditampilkan di layar | Berjalan di peramban saja: akun tersimpan di `localStorage` (kata sandi tidak disimpan apa adanya) dan kode ditampilkan di layar. Layar mengingatkan agar tidak memakai data asli |
| Laporan dan panen petani | Dikirim dari aplikasi HP | Tombol **Kirim laporan contoh** dan **Catat panen contoh** di halaman Petani |
| Alamat halaman rinci | `/paket/<id>` | `/paket/detail/?id=<id>` (id dibuat saat berjalan, jadi tidak bisa dijadikan berkas lebih dulu). Alamat gaya lama dialihkan lewat `404.html` |
| Jaringan | Peramban hanya bicara dengan web ini | Tidak ada panggilan API sama sekali; hanya ubin peta OpenStreetMap |
| Batasan | | Berkas unggahan paling besar 300 KB dan hanya tersimpan di peramban. Keamanan sesi (cookie, CSRF, rotasi token) tidak berlaku di sini. Data demo versi lama diganti data contoh baru secara otomatis |

Mencoba demo statis di komputer sendiri:

```bash
npm run build:statis   # hasil di folder out/
npm run start:statis   # http://localhost:3320/nandur-web/
npm run test:statis    # cerita demo pada build statis, desktop dan lebar 390 px
```

Awalan alamat diatur dengan `NANDUR_BASE_PATH` (bawaan `/nandur-web`; kosongkan untuk domain sendiri). `npm run build:statis` memakai folder kerja `.next` yang sama dengan `npm run build`, jadi jalankan `npm run build` lagi sebelum `npm start`, dan jangan menjalankannya bersamaan dengan `npm run dev`.

Cara kerjanya: `next.config.ts` memilih target dari `NANDUR_TARGET`. Pada target statis hanya berkas `*.statis.tsx` yang menjadi rute, sehingga route handler, `proxy.ts`, dan halaman server tidak ikut dibangun. Tiap `page.statis.tsx` menjalankan layar yang sama di peramban lewat `src/statis/HalamanStatis.tsx`, dengan data dari `src/tiruan/inti.mjs`, yaitu logika yang sama dengan mock kontrak untuk tes.

## Perintah

| Perintah | Guna |
|---|---|
| `npm run dev` | Server pengembangan di port 3000 |
| `npm run build` lalu `npm start` | Build produksi dan menjalankannya |
| `npm run lint` | ESLint |
| `npm run typecheck` | Periksa tipe TypeScript (strict) |
| `npm test` | Tes unit (Vitest): format, label, sesi dan pembaruan token, keamanan pengalihan |
| `npm run test:e2e` | Playwright: membangun web, menyalakan mock kontrak, lalu menjalankan cerita demo dan tes sesi |
| `npm run build:statis`, `npm run start:statis` | Build demo statis ke `out/` dan melayaninya di bawah `/nandur-web` (port 3320) |
| `npm run test:statis` | Playwright pada build statis: cerita demo di desktop dan 390 px, tanpa panggilan API, tanpa galat konsol, tanpa 404 |
| `npm run mock` | Mock API mengikuti kontrak, data di memori |
| `npm run screenshots` | Mengambil ulang tangkapan layar ke `docs/screenshots` (butuh web dan API yang sedang berjalan) |

Menjalankan Playwright melawan API sungguhan (API harus sudah berjalan dalam mode demo, sebaiknya dengan folder data sementara karena tes menambah data):

```bash
E2E_API_URL=http://127.0.0.1:4100/v1 npm run test:e2e
```

Pertama kali, pasang peramban uji dengan `npx playwright install chromium`.

## Variabel lingkungan

Semua dibaca **di server saat berjalan**, bukan saat build, sehingga satu hasil build bisa dipakai di lingkungan mana pun. Tidak ada variabel yang dikirim ke peramban.

| Variabel | Bawaan | Keterangan |
|---|---|---|
| `NANDUR_API_URL` | `http://localhost:4000/v1` | Alamat dasar API, dipanggil dari server web |
| `NANDUR_DEMO_ACCOUNTS` | mati di produksi | `true` menampilkan tombol "Masuk dengan akun demo" |
| `COOKIE_SECURE` | mengikuti protokol | Cookie sesi otomatis `Secure` bila diakses lewat https. `true` memaksanya |
| `PORT`, `HOSTNAME` | `3000`, `0.0.0.0` | Untuk server standalone |

## Cara kerja sesi

- Token akses dan refresh token disimpan di **cookie httpOnly, SameSite=Lax** oleh route handler (`src/app/api/sesi`). JavaScript di peramban tidak pernah melihat token, dan tidak ada yang disimpan di `localStorage`.
- Peramban hanya memanggil route handler milik web (`/api/bff/...`), yang meneruskan ke API dengan token dari cookie. Hanya tindakan yang terdaftar yang diteruskan.
- **Pembaruan token** terjadi di satu tempat, `src/proxy.ts`. API memutar refresh token dan mencabut sesi bila token lama dipakai ulang, jadi beberapa permintaan serentak dengan token yang sama digabung menjadi satu panggilan dan hasilnya dibagi (`src/lib/sesi/perbarui.ts`).
- **Hak akses** diperiksa di server pada setiap halaman area peran (`wajibPeran`), dan sekali lagi oleh API.
- Route handler yang mengubah data menolak permintaan lintas situs: wajib header khusus dan asal yang sama.
- Pengalihan setelah masuk hanya menerima jalur lokal (`src/lib/redirect.ts`).
- Berkas privat (KTP, dokumen lahan) hanya bisa dilihat lewat `/api/berkas/:id`, yang memakai sesi pengguna.

## Susunan kode

```
src/
  proxy.ts            Pembaruan token, pengalihan tamu dan peran
  app/                Rute (App Router): page.tsx untuk aplikasi server, page.statis.tsx untuk demo statis
    api/sesi/         Masuk, daftar, keluar, akun demo, ganti peran
    api/bff/          Perantara ke API untuk tindakan yang terdaftar
    api/berkas/       Perantara berkas bersesi
    api/sehat/        Cek hidup
  layar/              Isi tiap halaman, dipakai oleh kedua target lewat antarmuka Konteks (lib/konteks.ts)
  statis/             Khusus demo statis: backend di peramban, penyimpanan, pita demo, kepala halaman
  tiruan/inti.mjs     Logika API contoh tanpa ketergantungan Node; dipakai mock kontrak dan demo statis
  components/         Komponen antarmuka; LingkarTahun.tsx adalah cincin kemajuan
  lib/                types (bentuk kontrak), labels (satu peta kata untuk enum), format, sesi
tests/
  unit/               Vitest
  e2e/                Playwright
  statis/             Playwright untuk demo statis
  mock/server.mjs     Mock API mengikuti kontrak (adaptor HTTP tipis di atas src/tiruan/inti.mjs)
  alat/               Server berkas statis untuk mencoba demo, pengambil tangkapan layar
docs/                 Kontrak API, sistem desain, tangkapan layar
```

Aturan desain ada di [docs/DESAIN.md](docs/DESAIN.md). Beberapa yang dijaga kode: kode enum tidak pernah tampil mentah (`src/lib/labels.ts`), proyeksi hasil selalu berupa rentang dengan peringatan tidak dijamin, dan uang selalu memakai angka dari server.

## Menjalankan di server

Build menghasilkan server mandiri (`output: "standalone"`).

```bash
docker build -t nandur-web .
docker run -p 3000:3000 -e NANDUR_API_URL=https://alamat-api/v1 nandur-web
```

- Cek hidup: `GET /api/sehat` (tidak bergantung pada API).
- Kontainer berjalan sebagai pengguna non-root.
- Di belakang proxy, teruskan header `X-Forwarded-Proto` dan `X-Forwarded-Host` agar cookie `Secure` dan pemeriksaan asal bekerja.
- Pembaruan token dikunci di memori satu proses. Jalankan **satu instance**, atau tambahkan kunci bersama sebelum menambah instance.
- Jangan menyalakan `NANDUR_DEMO_ACCOUNTS` di server sungguhan.

## Belum dikerjakan

Layar berikut ada di rancangan tetapi belum dibuat, dan sengaja tidak dimunculkan di navigasi:

- Admin: membuat dan menerbitkan paket tanam, membuat tugas, daftar pengguna selain petani.
- Halaman notifikasi tersendiri.

Batasan lain: total pesanan pasar baru terlihat setelah pesanan dibuat karena API belum menyediakan simulasi harga pesanan; tahap pencairan yang sudah dicairkan diketahui dari jawaban server, bukan dari daftar.

## Lisensi

Kode sumber terbuka dengan [lisensi MIT](LICENSE): bebas dipakai, diubah, dan dibagikan, asal pemberitahuan hak cipta tetap disertakan.
