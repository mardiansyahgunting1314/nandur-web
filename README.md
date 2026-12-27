# NANDUR Web

Aplikasi web NANDUR, platform tanam pohon yang menghubungkan **penanam** (pemilik modal), **petani**, **pembeli hasil panen**, dan **admin**. "Nandur" berarti menanam.

Web ini hanya antarmuka. Semua data dan semua hitungan uang berasal dari [NANDUR API](docs/KONTRAK-API.md); web tidak menyimpan data dan tidak menghitung harga sendiri.

> Status: **demo**. Semua data contoh fiktif dan pembayaran disimulasikan: tidak ada uang yang berpindah.

![Beranda NANDUR](docs/screenshots/beranda.png)

## Yang bisa dicoba

| Peran | Layar |
|---|---|
| Tamu | Beranda, paket tanam dan saringannya, detail paket, katalog jenis pohon, pasar hasil panen, masuk, daftar |
| Penanam | Ringkasan, alur Tanam (atur, periksa biaya, setuju, bayar simulasi), detail investasi (Lingkar Tahun, peta pohon, laporan, buku dana), detail pohon |
| Pembeli | Pasar, memesan hasil panen, pesanan saya |
| Admin | Ringkasan antrean, tinjauan laporan, investasi dan pencairan dana, pemeriksaan petani, pemeriksaan lahan, pesanan, buku dana |
| Petani | Ringkasan singkat dan pesanan masuk. Tugas dan laporan dikerjakan dari aplikasi mobile |

Tangkapan layar ada di [docs/screenshots](docs/screenshots).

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

- Email `demo@nandor.com`, sandi `password123`, atau tekan **Masuk dengan akun demo** di halaman Masuk.
- Setelah masuk, pita **Ganti peran** di atas halaman memindahkan Anda ke akun contoh Penanam, Petani, Pembeli, atau Admin tanpa mengetik sandi.

Tombol "Masuk dengan akun demo" tampil saat `npm run dev`. Pada build produksi tombol itu mati, kecuali `NANDUR_DEMO_ACCOUNTS=true` diisi dengan sengaja.

### Cerita demo

1. **Penanam**: buka *Tanam*, pilih paket, tekan *Tanam di paket ini*. Atur jumlah pohon, tekan *Hitung biaya*, baca rinciannya, centang persetujuan, lalu *Bayar (simulasi)*.
2. **Petani** (aplikasi mobile): buka tugas penanaman dan kirim laporan berfoto.
3. **Admin** (*Ganti peran* > Admin): buka *Laporan*, setujui laporan itu. Buka *Investasi*, tekan *Cairkan dana ke petani*, pilih *Tahap tanam*.
4. **Penanam**: buka investasinya. Cincin Lingkar Tahun maju ke tahap Tumbuh, pohon muncul di peta, laporan dan pencairan tercatat.
5. **Petani** (aplikasi mobile): catat panen dan tawarkan di Pasar.
6. **Pembeli**: buka *Pasar*, pesan hasil panen. **Petani** membuka *Ringkasan* lalu mengonfirmasi dan menandai sudah dikirim. **Pembeli** menekan *Barang sudah saya terima*. Bagi hasil tampil di *Buku dana* admin dan di buku dana investasi penanam.

## Perintah

| Perintah | Guna |
|---|---|
| `npm run dev` | Server pengembangan di port 3000 |
| `npm run build` lalu `npm start` | Build produksi dan menjalankannya |
| `npm run lint` | ESLint |
| `npm run typecheck` | Periksa tipe TypeScript (strict) |
| `npm test` | Tes unit (Vitest): format, label, sesi dan pembaruan token, keamanan pengalihan |
| `npm run test:e2e` | Playwright: membangun web, menyalakan mock kontrak, lalu menjalankan cerita demo dan tes sesi |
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
  app/                Halaman (App Router) dan route handler
    api/sesi/         Masuk, daftar, keluar, akun demo, ganti peran
    api/bff/          Perantara ke API untuk tindakan yang terdaftar
    api/berkas/       Perantara berkas bersesi
    api/sehat/        Cek hidup
  components/         Komponen antarmuka; LingkarTahun.tsx adalah cincin kemajuan
  lib/                types (bentuk kontrak), labels (satu peta kata untuk enum), format, sesi
tests/
  unit/               Vitest
  e2e/                Playwright
  mock/server.mjs     Mock API mengikuti kontrak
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

- Penanam: lahan saya (mengajukan lahan sendiri), panduan pemeliharaan.
- Pembeli: permintaan pasokan.
- Admin: membuat dan menerbitkan paket tanam, membuat tugas, daftar pengguna selain petani.
- Petani: pengajuan verifikasi dan lahan dari web (tersedia di aplikasi mobile).
- Halaman akun (ubah nama dan nomor HP) dan halaman notifikasi tersendiri.

Batasan lain: total pesanan pasar baru terlihat setelah pesanan dibuat karena API belum menyediakan simulasi harga pesanan; tahap pencairan yang sudah dicairkan diketahui dari jawaban server, bukan dari daftar.
