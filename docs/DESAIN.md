# Sistem Desain NANDUR

## Gagasan: Lingkar Tahun
Pohon mencatat umurnya dalam cincin. NANDUR memakai cincin yang sama untuk kemajuan investasi: satu cincin per tahap (Dana, Tanam, Tumbuh, Panen, Hasil). Cincin yang sudah dilalui terisi, yang berjalan terisi sebagian, sisanya garis tipis. Cincin sedikit tak beraturan seperti kayu asli. Muncul sebagai penanda status di kartu dan gambar besar di detail investasi. Jangan dipakai sebagai hiasan di tempat lain.

## Logo
"Nandur" berarti menanam. Logonya tunas yang baru ditanam, dengan setengah lingkar tahun di bawahnya sebagai tanah dan akar. Berkas sumber ada di `nandur-api/docs/logo/`, dibuat oleh `logo.py`. Pakai `logo.svg` di latar terang, `logo-terbalik.svg` di latar daun-900, `mark-satu-warna.svg` untuk cetak satu warna. Jangan mengubah warna, memiringkan, atau memberi bayangan.

## Warna
| Token | Hex | Guna |
|---|---|---|
| daun-900 | #12372A | Navigasi, judul besar, latar gelap |
| daun-700 | #1D5B43 | Tombol utama, tautan |
| daun-500 | #2F8560 | Status baik, cincin terisi |
| daun-100 | #DCEBE2 | Latar terpilih |
| kunyit-500 | #E3A92B | Aksen tunggal: tahap berjalan, perlu perhatian. Teks di atasnya daun-900 |
| jati-600 | #7A4B2A | Kayu, data tanah |
| kabut | #F3F6F2 | Latar halaman |
| putih | #FFFFFF | Permukaan |
| tinta | #16211C | Teks |
| lumut | #55655C | Teks sekunder |
| garis | #D5DED8 | Garis batas |
| bahaya | #B3372B | Gagal, tolak |
Kontras teks minimal 4.5:1. Status selalu warna + kata.

## Huruf
Judul **Bricolage Grotesque** 600–700. Isi **Plus Jakarta Sans** 400–600. Angka uang dan ukuran memakai tabular figures. Skala 13, 15, 17, 21, 28, 40, 56. Isi minimal 15 di web, 16 di mobile.

## Bentuk
Kisi 4 px. Sudut 14 px untuk input/tombol, 22 px untuk kartu. Hindari emoji sebagai ikon dan kartu di dalam kartu. Permukaan, sudut, dan bayangan mengikuti bagian "Kaca" di bawah. Sasaran sentuh minimal 48 px di mobile.

## Kaca (versi 0.2)
Gagasannya: melihat kebun dari balik kaca rumah semai. Kebun ada di belakang, isi ada di atas kaca buram. Kaca hanya terlihat bagus bila ada sesuatu di belakangnya, jadi latar bukan warna polos.

**Latar "Kebun pagi".** Satu gambar vektor buatan sendiri, dipakai di semua layar: langit kabut kehijauan, matahari kunyit yang lembut di kanan atas, dan tiga lapis bukit/tajuk (daun-100, daun-500, daun-700) di bawah. Diam saat digulir. Layar masuk, daftar, lupa kata sandi, splash, dan beranda memakai versi penuh yang kontrasnya kuat. Layar kerja memakai versi tenang.

| Permukaan | Isi | Buram | Tepi |
|---|---|---|---|
| kaca | putih 72% | 20 px | 1 px putih 70%, ditambah garis dalam terang di sisi atas |
| kaca-tebal (formulir, tabel, alur laporan, dialog) | putih 90% | 24 px | sama |
| kaca-gelap (navigasi, kartu ringkasan dana) | daun-900 78% | 20 px | 1 px putih 16% |

- Bayangan satu tingkat saja: `0 12px 32px rgb(18 55 42 / .14)`.
- Tombol utama tetap **padat** daun-700, bukan kaca, supaya jelas mana yang ditekan. Tombol kedua kaca-tebal bertepi daun-700.
- Input kaca-tebal dengan tepi lumut yang jelas.
- **Terbaca lebih dulu.** Kontras >= 4.5:1 dihitung terhadap bagian latar yang paling buruk di belakang kaca. Teks kecil tidak boleh langsung di atas gambar latar.
- **Layar petani dipakai di bawah matahari:** alur laporan memakai kaca-tebal dan latar tenang.
- **Ringan.** Buram sungguhan hanya untuk bilah navigasi, dialog, dan panel masuk. Kartu dalam daftar memakai isi tembus pandang tanpa buram, supaya HP murah tidak tersendat.
- Bila pengguna memilih kurangi transparansi, kontras tinggi, atau browser tidak mendukung buram, kaca menjadi putih/daun-900 padat. Bila memilih kurangi gerak, tidak ada animasi.
- Gerak: satu momen saja di layar masuk (panel naik pelan, tunas tumbuh). Di layar lain hanya umpan balik tekan.

## Masuk, daftar, lupa kata sandi
- **Masuk:** logo, satu kalimat ajakan, email, kata sandi (tombol lihat), "Lupa kata sandi?" tepat di bawah kata sandi, tombol Masuk, tombol akun demo (mode demo), tautan Daftar.
- **Daftar:** 2 langkah. 1) Anda ingin apa? Tiga kartu: Menanam (Penanam), Mengelola kebun (Petani), Membeli hasil panen (Pembeli). 2) Nama, email, nomor HP, kata sandi dengan syarat yang tercentang saat terpenuhi.
- **Lupa kata sandi:** 3 langkah. 1) Email. 2) Kode 6 angka, bisa ditempel, dengan "Kirim ulang" setelah 60 detik. 3) Kata sandi baru, lalu kembali ke Masuk dengan email terisi. Jawaban sama untuk email terdaftar maupun tidak. Di mode demo kodenya tampil di layar dengan keterangan "Mode demo: email tidak dikirim".

## Profil (web)
Dibuka dari foto/inisial di kanan atas: menu kecil berisi Profil, Keamanan, Notifikasi, Keluar. Tombol Keluar tidak lagi berdiri sendiri di bilah. Satu halaman `/akun` dengan navigasi samping (di 390 px menjadi tab yang bisa digulir), satu urusan per bagian:
1. **Profil:** foto (unggah, ganti, hapus; bawaan inisial), nama, nomor HP, alamat. Email dan peran hanya dibaca.
2. **Keamanan:** ganti kata sandi; daftar perangkat yang sedang masuk dengan tanda "Perangkat ini", tombol Keluarkan per perangkat, dan "Keluarkan semua perangkat lain".
3. **Hak akses:** apa saja yang bisa dilakukan peran ini, dan status verifikasi dengan langkah berikutnya bila belum.
4. **Notifikasi:** tiga saklar (Laporan kebun, Dana dan bagi hasil, Pasar dan pesanan).
Tombol simpan hanya aktif bila ada perubahan. Akun demo: jelaskan di satu tempat apa yang tidak bisa diubah, dan sembunyikan formulir yang tidak bisa dipakai.

## Menu Debug (hanya mode demo)
Di Akun (mobile) dan `/debug` (web). Isi: versi aplikasi, alamat server, tes koneksi dengan waktu jawab, peran aktif, antrean laporan dan alasan gagal terakhir (mobile), 50 catatan kejadian terakhir, tombol "Salin info debug". Tidak pernah memuat kata sandi, token, kode, atau nomor identitas. Tidak ikut di build non-demo.

## Bahasa
Indonesia yang sederhana, sapaan "Anda". Pakai kata pengguna: Tanam, Monitoring, Panen, Lahan, Tugas, Laporan, Pasar. "Dana titipan", bukan "escrow". Tombol menyebut tindakan: "Kirim laporan". Pesan gagal menyebut sebab dan langkah berikutnya. Rupiah: `Rp1.250.000`.

## Layar web
- Publik: beranda, katalog pohon, detail pohon, paket tanam + filter, detail paket, pasar, detail hasil panen, masuk, daftar (pilih peran).
- Penanam: ringkasan, alur Tanam (paket > atur > simulasi > setuju > bayar simulasi), investasi, detail (cincin, peta pohon, laporan, dana), detail pohon, lahan saya, panduan.
- Pembeli: pasar, pesanan, permintaan.
- Admin: ringkasan antrean, petani, lahan, paket, investasi + pencairan, laporan, pesanan, buku dana.
- Petani di web: ringkasan singkat dan ajakan memakai aplikasi mobile.

## Layar mobile: sederhana dulu
Pengguna utamanya petani: di kebun, satu tangan, layar terkena matahari, sinyal lemah, belum tentu terbiasa dengan aplikasi. Paling banyak **3 tab** per peran, dan **satu tindakan utama** per layar.

- Petani: **Tugas** (tugas hari ini + tombol besar "Buat laporan"), **Kebun** (lahan, pohon, panen), **Akun**.
- Penanam: **Pohon saya** (cincin kemajuan, kabar terbaru), **Tanam** (pilih paket), **Akun** (dana, panduan, lahan saya).
- Pembeli: **Pasar**, **Pesanan** (termasuk permintaan), **Akun**.

Alur "Buat laporan", satu pertanyaan per layar: 1) Pohon mana? 2) Apa yang dikerjakan? 3) Ambil foto 4) Ukuran dan kondisi (hanya yang relevan) 5) Periksa dan kirim. Dari sebuah tugas, langkah 1 dan 2 sudah terisi. Tersimpan di perangkat dulu, terkirim saat ada sinyal.

Alur Tanam: pilih paket > jumlah pohon > periksa biaya > setuju. Pilihan jarak tanam, pupuk, perawatan, dan panen sudah diisi nilai anjuran, dilipat di "Ubah pilihan".

Lebar (tablet, iPad): navigasi samping menggantikan navigasi bawah, isi maksimal 720 px.

Setiap layar punya keadaan memuat, kosong, dan gagal.

## Prinsip HCI yang wajib dipenuhi

| Prinsip | Penerapan di NANDUR | Cara memeriksa |
|---|---|---|
| Status sistem terlihat | "Tersimpan di HP, menunggu sinyal", "Terkirim", "Disetujui"; indikator langkah "2 dari 5" | Setiap aksi memberi umpan balik < 1 detik |
| Bahasa pengguna | Kata sehari-hari petani, tanpa istilah Inggris atau teknis (bukan "DBH", tetapi "Diameter batang, setinggi dada") | Tidak ada kode enum yang tampil |
| Kendali dan kebebasan | Tombol kembali tidak menghapus isian; draf tersimpan; hapus draf dapat diurungkan | Tutup aplikasi di tengah laporan, draf masih ada |
| Konsisten | Satu kata untuk satu hal; tombol utama selalu di bawah; ikon selalu berlabel | Tinjau semua layar |
| Mencegah kesalahan | Papan ketik angka, satuan tertera, nilai janggal ditanyakan ulang, konfirmasi untuk uang dan pembatalan | Uji nilai negatif dan terlalu besar |
| Mengenali, bukan mengingat | Pilihan bergambar/ikon + label; pohon terakhir di urutan atas | Tidak perlu menghafal kode pohon |
| Efisien | Laporan dari tugas selesai dalam <= 6 ketukan di luar mengetik dan foto | Hitung ketukan |
| Minimalis | Satu tindakan utama; rincian dilipat | Satu tombol terisi per layar |
| Pulih dari kesalahan | Sebab + langkah berikutnya, tepat di dekat isian | Uji tanpa jaringan |
| Bantuan | Satu kalimat petunjuk di tempat yang perlu | Tidak perlu tutorial |
| Hukum Fitts | Sasaran sentuh >= 48 px, tombol utama 56 px selebar layar di jangkauan jempol | Uji widget |
| Hukum Hick | Maks 6 pilihan sekaligus | Tinjau alur |
| Aksesibilitas | Kontras >= 4.5:1, status tidak hanya warna, huruf sistem sampai 200% tidak terpotong, label pembaca layar | Uji widget dan guideline Flutter |

Belum tergantikan oleh aturan ini: uji langsung dengan 5 petani.
