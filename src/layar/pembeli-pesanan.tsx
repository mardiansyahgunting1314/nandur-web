import Link from "@/components/Taut";
import type { Konteks } from "@/lib/konteks";
import { DaftarPesanan } from "@/components/DaftarPesanan";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { TombolAksi } from "@/components/TombolAksi";
import { rupiah } from "@/lib/format";
import { nomorHalaman } from "@/lib/halaman";
import type { Order } from "@/lib/types";


export async function layar(k: Konteks) {
  await k.wajibPeran("BUYER");
  const r = await k.ambil<Order[]>("/orders", { page: nomorHalaman(k.cari.page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Pembeli" judul="Pesanan saya" aksi={<Link href="/pasar" className="tombol tombol-utama">Belanja di Pasar</Link>}>
        Pantau pesanan Anda sampai barang diterima. Setelah Anda menandai pesanan selesai, hasil penjualan dibagikan ke penanam dan Cultivator Online.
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
                          <p>Hasil penjualan <strong className="angka">{rupiah(o.total)}</strong> akan dibagikan ke penanam, Cultivator Online, dan NANDUR. Tindakan ini tidak bisa diurungkan.</p>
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
