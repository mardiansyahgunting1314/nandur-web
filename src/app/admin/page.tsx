import type { Metadata } from "next";
import Link from "next/link";
import { Gagal, JudulHalaman } from "@/components/Keadaan";
import { ambil, wajibPeran } from "@/lib/api.server";
import { angka, rupiah } from "@/lib/format";
import type { AdminSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Ringkasan admin" };

export default async function RingkasanAdmin() {
  await wajibPeran("ADMIN");
  const r = await ambil<AdminSummary>("/admin/summary");
  if (!r.ok) return <div className="wadah py-10"><JudulHalaman eyebrow="Admin" judul="Ringkasan" /><div className="mt-6"><Gagal pesan={r.galat.message} ulang="/admin" /></div></div>;
  const s = r.data;
  const antrean = [
    { n: s.pendingReports, nama: "Laporan menunggu tinjauan", isi: "Tinjau foto dan ukuran dari kebun. Laporan yang disetujui membuka pencairan dana.", href: "/admin/laporan?status=SUBMITTED", aksi: "Tinjau laporan" },
    { n: s.pendingFarmers, nama: "Petani menunggu pemeriksaan", isi: "Periksa KTP dan rekening sebelum petani boleh menerima paket.", href: "/admin/petani?verificationStatus=PENDING", aksi: "Periksa petani" },
    { n: s.pendingLands, nama: "Lahan menunggu pemeriksaan", isi: "Periksa dokumen dan lokasi lahan yang diajukan.", href: "/admin/lahan?status=SUBMITTED", aksi: "Periksa lahan" },
  ];
  const total = antrean.reduce((a, b) => a + b.n, 0);
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Admin" judul="Ringkasan antrean">
        {total > 0 ? `Ada ${angka(total)} hal yang menunggu keputusan Anda.` : "Semua antrean kosong. Tidak ada yang menunggu keputusan."}
      </JudulHalaman>

      <section aria-labelledby="j-antre" className="mt-6">
        <h2 id="j-antre" className="sr-only">Antrean</h2>
        <ul className="kartu divide-y divide-garis">
          {antrean.map((a) => (
            <li key={a.href} className="grid items-center gap-x-5 gap-y-2 p-4 sm:grid-cols-[4.5rem_1fr_auto] sm:p-5">
              <p className={`angka flex h-14 w-14 items-center justify-center rounded-full font-display text-2xl font-bold ${a.n > 0 ? "bg-kunyit-500 text-daun-900" : "bg-kabut text-lumut ring-1 ring-inset ring-garis"}`}>
                {angka(a.n)}
              </p>
              <div>
                <p className="font-display text-lg font-semibold text-daun-900">{a.nama}</p>
                <p className="text-sm text-lumut">{a.isi}</p>
              </div>
              <Link href={a.href} className={`tombol ${a.n > 0 ? "tombol-utama" : "tombol-kedua"} justify-self-start`}>{a.aksi}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="j-angka" className="mt-10">
        <h2 id="j-angka" className="text-xl">Keadaan saat ini</h2>
        <dl className="kartu mt-4 grid grid-cols-2 divide-garis md:grid-cols-4 md:divide-x">
          {[
            ["Dana titipan dipegang", rupiah(s.escrowTotal), "/admin/buku-dana", "Buka buku dana"],
            ["Investasi sudah dibayar", angka(s.fundedInvestments), "/admin/investasi", "Lihat investasi"],
            ["Pohon tertanam", angka(s.treesPlanted), "/admin/investasi?status=GROWING", "Lihat yang tumbuh"],
            ["Pesanan berjalan", angka(s.ordersInProgress), "/admin/pesanan", "Lihat pesanan"],
          ].map(([k, v, href, teks]) => (
            <div key={k} className="border-b border-garis p-4 md:border-b-0">
              <dt className="text-xs font-semibold text-lumut">{k}</dt>
              <dd className="angka mt-1 font-display text-2xl font-semibold text-daun-900">{v}</dd>
              <dd className="mt-1 text-sm"><Link href={href} className="tautan">{teks}</Link></dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-lumut">Semua pembayaran masih simulasi: angka dana di sini adalah catatan, bukan uang sungguhan.</p>
      </section>
    </div>
  );
}
