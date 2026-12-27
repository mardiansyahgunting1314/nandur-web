import type { Metadata } from "next";
import Link from "next/link";
import { DaftarPesanan } from "@/components/DaftarPesanan";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { TombolAksi } from "@/components/TombolAksi";
import { ambil, wajibPeran } from "@/lib/api.server";
import { rupiah } from "@/lib/format";
import { nomorHalaman, type ParamCari } from "@/lib/halaman";
import type { Order } from "@/lib/types";

export const metadata: Metadata = { title: "Pesanan saya" };

export default async function PesananPembeli({ searchParams }: { searchParams: ParamCari }) {
  await wajibPeran("BUYER");
  const r = await ambil<Order[]>("/orders", { page: nomorHalaman((await searchParams).page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Pembeli" judul="Pesanan saya" aksi={<Link href="/pasar" className="tombol tombol-utama">Belanja di Pasar</Link>}>
        Pantau pesanan Anda sampai barang diterima. Setelah Anda menandai pesanan selesai, hasil penjualan dibagikan ke penanam dan petani.
      </JudulHalaman>
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/pembeli/pesanan" />
        ) : r.data.length === 0 ? (
          <Kosong judul="Belum ada pesanan" aksi={{ href: "/pasar", teks: "Lihat hasil panen" }}>Pesanan Anda akan tampil di sini setelah Anda memesan di Pasar.</Kosong>
        ) : (
          <>
            <DaftarPesanan
              pesanan={r.data}
              aksi={(o) =>
                o.status === "SHIPPED" ? (
                  <TombolAksi
                    jalur={`orders/${o.id}/complete`}
                    teks="Barang sudah saya terima"
                    berhasil="Pesanan selesai."
                    konfirmasi={{
                      judul: "Tandai pesanan selesai?",
                      teksYa: "Ya, barang sudah diterima",
                      isi: (
                        <>
                          <p>Dengan ini Anda menyatakan {o.listing.title} sudah diterima dengan baik.</p>
                          <p>Hasil penjualan <strong className="angka">{rupiah(o.total)}</strong> akan dibagikan ke penanam, petani, dan NANDUR. Tindakan ini tidak bisa diurungkan.</p>
                        </>
                      ),
                    }}
                  />
                ) : o.status === "PENDING" || o.status === "CONFIRMED" ? (
                  <TombolAksi
                    jalur={`orders/${o.id}/cancel`}
                    teks="Batalkan pesanan"
                    ragam="bahaya"
                    konfirmasi={{ judul: "Batalkan pesanan ini?", teksYa: "Ya, batalkan", bahaya: true, isi: <p>Pesanan {o.listing.title} akan dibatalkan dan stoknya dikembalikan ke penjual. Tindakan ini tidak bisa diurungkan.</p> }}
                  />
                ) : null
              }
            />
            <Halaman meta={r.meta} dasar="/pembeli/pesanan" />
          </>
        )}
      </div>
    </div>
  );
}
