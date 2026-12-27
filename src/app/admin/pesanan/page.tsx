import type { Metadata } from "next";
import { DaftarPesanan } from "@/components/DaftarPesanan";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { TombolAksi } from "@/components/TombolAksi";
import { ambil, wajibPeran } from "@/lib/api.server";
import { nomorHalaman, type ParamCari } from "@/lib/halaman";
import type { Order } from "@/lib/types";

export const metadata: Metadata = { title: "Pesanan" };

export default async function PesananAdmin({ searchParams }: { searchParams: ParamCari }) {
  await wajibPeran("ADMIN");
  const r = await ambil<Order[]>("/admin/orders", { page: nomorHalaman((await searchParams).page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Admin" judul="Pesanan hasil panen">
        Semua pesanan di Pasar. Penjual mengonfirmasi dan mengirim; pembeli menandai selesai, lalu bagi hasil tercatat di buku dana.
      </JudulHalaman>
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/admin/pesanan" />
        ) : r.data.length === 0 ? (
          <Kosong judul="Belum ada pesanan">Pesanan muncul setelah pembeli memesan hasil panen di Pasar.</Kosong>
        ) : (
          <>
            <DaftarPesanan
              pesanan={r.data}
              tampilPembeli
              aksi={(o) =>
                o.status === "PENDING" ? (
                  <TombolAksi jalur={`orders/${o.id}/confirm`} teks="Konfirmasi atas nama penjual" ragam="kedua" berhasil="Pesanan dikonfirmasi." />
                ) : o.status === "CONFIRMED" ? (
                  <TombolAksi
                    jalur={`orders/${o.id}/ship`}
                    teks="Tandai sudah dikirim"
                    ragam="kedua"
                    berhasil="Pesanan ditandai dikirim."
                    konfirmasi={{ judul: "Barang sudah dikirim?", teksYa: "Ya, sudah dikirim", isi: <p>Pembeli akan diberi tahu bahwa {o.listing.title} sedang dalam pengiriman. Setelah ini pesanan tidak bisa dibatalkan.</p> }}
                  />
                ) : null
              }
            />
            <Halaman meta={r.meta} dasar="/admin/pesanan" />
          </>
        )}
      </div>
    </div>
  );
}
