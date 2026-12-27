import { demoAktif } from "@/lib/sesi/konfig";
import Link from "next/link";
import { IlustrasiMedan } from "@/components/IlustrasiMedan";
import { KartuPaket } from "@/components/KartuPaket";
import { Kosong, Pesan } from "@/components/Keadaan";
import { ProfilKetinggian } from "@/components/ProfilKetinggian";
import { ambilPublik, pengguna } from "@/lib/api.server";
import { angka } from "@/lib/format";
import { berandaPeran } from "@/lib/redirect";
import type { Package, PublicStats, Species } from "@/lib/types";

const LANGKAH = [
  {
    judul: "Tanam",
    isi: "Pilih paket: jenis pohon, lokasi lahan, dan petani yang merawatnya. Atur jumlah pohon, lalu lihat rincian biayanya sebelum setuju.",
    bukti: "Biaya dihitung server dan ditampilkan utuh sebelum Anda setuju.",
  },
  {
    judul: "Monitoring",
    isi: "Tiap pohon punya kode dan titik di peta. Petani mengirim foto dan ukuran dari kebun, lalu tim NANDUR meninjaunya.",
    bukti: "Anda melihat laporan yang sama dengan yang ditinjau tim.",
  },
  {
    judul: "Panen",
    isi: "Hasil panen dijual di Pasar. Setelah pembeli menerima barang, hasilnya dibagi sesuai porsi yang dikunci saat Anda memesan.",
    bukti: "Setiap rupiah tercatat di buku dana investasi Anda.",
  },
];

const PERAN = [
  {
    peran: "INVESTOR",
    nama: "Penanam",
    isi: "Punya modal atau lahan, tetapi tidak punya waktu merawat pohon.",
    aksi: "Daftar sebagai penanam",
  },
  {
    peran: "FARMER",
    nama: "Petani",
    isi: "Punya lahan dan keahlian. Butuh modal, tugas yang jelas, dan pembeli.",
    aksi: "Daftar sebagai petani",
  },
  {
    peran: "BUYER",
    nama: "Pembeli",
    isi: "Mencari pasokan buah atau kayu yang jelas asal kebunnya.",
    aksi: "Daftar sebagai pembeli",
  },
];

export default async function Beranda() {
  const [user, statistik, jenis, paket] = await Promise.all([
    pengguna(),
    ambilPublik<PublicStats>("/stats/public"),
    ambilPublik<Species[]>("/species", { pageSize: 50 }),
    ambilPublik<Package[]>("/packages", { pageSize: 3 }),
  ]);

  return (
    <>
      <section className="border-b border-garis">
        <div className="wadah grid items-center gap-10 py-10 md:py-16 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <p className="eyebrow">Nandur · bahasa Jawa: menanam</p>
            <h1 className="mt-3 text-3xl md:text-4xl">Tanam pohon di lahan petani. Pantau tumbuhnya dari rumah.</h1>
            <p className="mt-4 max-w-xl text-lg text-lumut">
              Anda memilih jenis pohon dan lokasinya. Petani menanam dan melapor dari kebun. Saat panen terjual,
              hasilnya dibagi antara Anda, petani, dan NANDUR.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/paket" className="tombol tombol-utama min-h-12 px-5">
                Lihat paket tanam
              </Link>
              {user ? (
                <Link href={berandaPeran(user.role)} className="tombol tombol-kedua min-h-12 px-5">
                  Buka ringkasan saya
                </Link>
              ) : (
                <a href="#cara-kerja" className="tombol tombol-kedua min-h-12 px-5">
                  Cara kerjanya
                </a>
              )}
            </div>
            <p className="mt-5 max-w-xl border-l-4 border-kunyit-500 pl-3 text-sm text-tinta">
              Masih tahap uji: pembayaran berupa simulasi, tidak ada uang yang berpindah. Proyeksi hasil tidak dijamin.
            </p>
          </div>
          {jenis.ok && jenis.data.length > 0 ? (
            <ProfilKetinggian jenis={jenis.data} />
          ) : (
            <div className="kartu overflow-hidden">
              <IlustrasiMedan benih="beranda" className="h-56 w-full" />
              <p className="p-4 text-sm text-lumut">
                {jenis.ok ? "Katalog jenis pohon belum terisi." : "Katalog jenis pohon belum bisa dimuat. Coba muat ulang halaman ini."}
              </p>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="judul-angka" className="border-b border-garis bg-putih">
        <div className="wadah py-6">
          <h2 id="judul-angka" className="sr-only">
            Angka NANDUR saat ini
          </h2>
          {statistik.ok ? (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
              {[
                ["Pohon tertanam", angka(statistik.data.treesPlanted)],
                ["Petani mitra", angka(statistik.data.farmers)],
                ["Luas lahan", `${angka(statistik.data.hectares, 1)} ha`],
                ["Provinsi", angka(statistik.data.provinces)],
              ].map(([nama, nilai]) => (
                <div key={nama} className="border-l-2 border-daun-500 pl-3">
                  <dt className="text-xs font-semibold text-lumut">{nama}</dt>
                  <dd className="angka font-display text-2xl font-semibold text-daun-900">{nilai}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-lumut">Angka terkini belum bisa dimuat.</p>
          )}
          {statistik.ok && demoAktif() ? (
            <p className="mt-4 text-sm text-lumut">Mode demo: angka ini, juga paket dan petani di bawah, adalah data contoh.</p>
          ) : null}
        </div>
      </section>

      <section id="cara-kerja" className="wadah scroll-mt-6 py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="eyebrow">Cara kerja</p>
            <h2 className="mt-1 text-2xl">Tiga hal yang Anda lakukan</h2>
            <ol className="mt-6">
              {LANGKAH.map((l, i) => (
                <li key={l.judul} className="relative grid grid-cols-[3rem_1fr] gap-4 pb-8 last:pb-0">
                  {i < LANGKAH.length - 1 ? (
                    <span aria-hidden className="absolute left-6 top-12 bottom-0 w-px -translate-x-1/2 bg-[#8a9a90]" />
                  ) : null}
                  <span className="angka flex h-12 w-12 items-center justify-center rounded-full border-2 border-daun-700 bg-putih font-display text-xl font-bold text-daun-900">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-xl">{l.judul}</h3>
                    <p className="mt-1">{l.isi}</p>
                    <p className="mt-2 text-sm text-lumut">{l.bukti}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside aria-labelledby="judul-dana" className="self-start rounded-xl bg-daun-900 p-6 text-putih">
            <h2 id="judul-dana" className="text-xl text-putih">
              Ke mana uang Anda pergi
            </h2>
            <p className="mt-2 text-sm text-daun-100">
              Uang Anda menjadi dana titipan. Dana tidak langsung diserahkan ke petani, melainkan dicairkan dalam
              tiga tahap, dan hanya setelah laporan dari kebun disetujui.
            </p>
            <ol className="mt-5 flex gap-1 text-daun-900" aria-label="Tahap pencairan dana titipan">
              {[
                ["40%", "Tanam", "basis-[40%]"],
                ["30%", "Tumbuh", "basis-[30%]"],
                ["30%", "Menjelang panen", "basis-[30%]"],
              ].map(([pct, nama, lebar], i) => (
                <li key={nama} className={`${lebar} min-w-0 rounded-md px-2 py-2 ${i === 0 ? "bg-kunyit-500" : "bg-daun-100"}`}>
                  <span className="angka block font-display text-lg font-bold leading-none">{pct}</span>
                  <span className="mt-1 block text-xs font-semibold leading-tight">{nama}</span>
                </li>
              ))}
            </ol>
            <ul className="mt-5 space-y-2 border-t border-putih/25 pt-4 text-sm text-daun-100">
              <li>Biaya pengelolaan 5% ditambahkan di atas harga pohon dan terlihat sebelum Anda setuju.</li>
              <li>Porsi bagi hasil ditetapkan per paket dan dikunci saat Anda memesan.</li>
              <li>Saat panen terjual, 5% menjadi komisi penjualan; sisanya dibagi sesuai porsi itu.</li>
            </ul>
          </aside>
        </div>
      </section>

      <section aria-labelledby="judul-paket" className="border-y border-garis bg-putih">
        <div className="wadah py-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Paket tanam</p>
              <h2 id="judul-paket" className="mt-1 text-2xl">
                Sedang dibuka
              </h2>
            </div>
            <Link href="/paket" className="tautan">
              Lihat semua paket
            </Link>
          </div>
          <div className="mt-6">
            {!paket.ok ? (
              <Pesan jenis="gagal">Paket tanam belum bisa dimuat. {paket.galat.message}</Pesan>
            ) : paket.data.length === 0 ? (
              <Kosong judul="Belum ada paket yang dibuka">
                Paket baru muncul setelah lahan dan petaninya lolos pemeriksaan. Silakan kembali lagi nanti.
              </Kosong>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {paket.data.slice(0, 3).map((p) => (
                  <KartuPaket key={p.id} paket={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {!user ? (
        <section aria-labelledby="judul-peran" className="wadah py-12 md:py-16">
          <p className="eyebrow">Mulai</p>
          <h2 id="judul-peran" className="mt-1 text-2xl">
            Anda yang mana?
          </h2>
          <ul className="mt-6 divide-y divide-garis border-y border-garis">
            {PERAN.map((p) => (
              <li key={p.peran} className="grid items-center gap-x-6 gap-y-2 py-5 sm:grid-cols-[9rem_1fr_auto]">
                <p className="font-display text-xl font-semibold text-daun-900">{p.nama}</p>
                <p>{p.isi}</p>
                <Link href={`/daftar?peran=${p.peran}`} className="tombol tombol-kedua justify-self-start sm:justify-self-end">
                  {p.aksi}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
