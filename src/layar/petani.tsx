import { DaftarPesanan } from "@/components/DaftarPesanan";
import type { Konteks } from "@/lib/konteks";
import { Gagal, JudulHalaman, Pesan } from "@/components/Keadaan";
import Link from "@/components/Taut";
import { Lencana } from "@/components/Lencana";
import { TombolAksi } from "@/components/TombolAksi";
import { angka, rupiah } from "@/lib/format";
import { ContohPetani } from "@/components/ContohPetani";
import type { FarmerSummary, Investment, Order } from "@/lib/types";


export async function layar(k: Konteks) {
  const user = await k.wajibPeran("FARMER");
  const [r, pesanan] = await Promise.all([k.ambil<FarmerSummary>("/farmer/summary"), k.ambil<Order[]>("/orders", { pageSize: 50 })]);
  const kebun = k.statis ? await k.ambil<Investment[]>("/investments", { pageSize: 50 }) : null;
  const perluTindakan = pesanan.ok ? pesanan.data.filter((o) => o.status === "PENDING" || o.status === "CONFIRMED") : [];
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Cultivator Online" judul={`Halo, ${user.name}`}>
        <span className="mr-2">Status akun:</span><Lencana kelompok="verification" kode={user.verificationStatus} />
      </JudulHalaman>

      {user.verificationStatus !== "VERIFIED" ? (
        <div className="mt-6">
          <Pesan jenis="info">
            {user.verificationStatus === "PENDING"
              ? "Data verifikasi Anda sedang diperiksa admin. "
              : user.verificationStatus === "REJECTED"
                ? "Verifikasi akun Anda ditolak dan perlu diperbaiki. "
                : "Akun Anda belum diverifikasi, jadi lahan Anda belum bisa dipakai untuk paket tanam. "}
            <Link href="/petani/verifikasi" className="tautan">{user.verificationStatus === "PENDING" ? "Lihat status verifikasi" : "Isi data verifikasi"}</Link>
          </Pesan>
        </div>
      ) : null}

      <section aria-label="Ringkasan pekerjaan" className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/petani" />
        ) : (
          <dl className="kartu grid grid-cols-2 divide-garis md:grid-cols-5 md:divide-x">
            {[
              ["Kebun yang dikerjakan", angka(r.data.activeInvestments)],
              ["Tugas belum selesai", angka(r.data.openTasks)],
              ["Tugas terlambat", angka(r.data.overdueTasks)],
              ["Laporan perlu diperbaiki", angka(r.data.reportsNeedingRevision)],
              ["Dana sudah dicairkan", rupiah(r.data.totalReleased)],
            ].map(([k, v]) => (
              <div key={k} className="border-b border-garis p-4 md:border-b-0">
                <dt className="text-xs font-semibold text-lumut">{k}</dt>
                <dd className="angka mt-1 font-display text-xl font-semibold text-daun-900">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section aria-labelledby="j-hp" className="mt-8 kaca-gelap p-6">
        <h2 id="j-hp" className="text-xl text-putih">Tugas dan laporan dikerjakan dari aplikasi NANDUR di HP</h2>
        <p className="mt-2 max-w-2xl text-daun-100">
          Di kebun, aplikasi HP lebih praktis: lihat tugas hari ini, ambil foto, dan kirim laporan. Laporan tersimpan di HP dulu
          dan terkirim sendiri saat ada sinyal. Masuk di aplikasi dengan email dan kata sandi yang sama.
        </p>
      </section>

      {kebun?.ok ? <ContohPetani investasi={kebun.data} /> : null}

      <section aria-labelledby="j-pesanan" className="mt-10">
        <h2 id="j-pesanan" className="text-xl">Pesanan yang menunggu Anda</h2>
        <p className="mt-1 text-sm text-lumut">Konfirmasi pesanan pembeli, lalu tandai setelah barang dikirim.</p>
        <div className="mt-4">
          {!pesanan.ok ? (
            <Gagal pesan={pesanan.galat.message} ulang="/petani" />
          ) : perluTindakan.length === 0 ? (
            <p className="kartu border-dashed !border-lumut p-5 text-sm text-lumut">Tidak ada pesanan yang menunggu. Pesanan baru untuk hasil panen Anda akan muncul di sini.</p>
          ) : (
            <DaftarPesanan
              pesanan={perluTindakan}
              tampilPembeli
              aksi={(o) =>
                o.status === "PENDING" ? (
                  <TombolAksi jalur={`orders/${o.id}/confirm`} teks="Konfirmasi pesanan" berhasil="Pesanan dikonfirmasi." />
                ) : (
                  <TombolAksi
                    jalur={`orders/${o.id}/ship`}
                    teks="Tandai sudah dikirim"
                    berhasil="Pesanan ditandai dikirim."
                    konfirmasi={{ judul: "Barang sudah dikirim?", teksYa: "Ya, sudah dikirim", isi: <p>Pembeli akan diberi tahu bahwa {o.listing.title} sedang dalam pengiriman. Setelah ini pesanan tidak bisa dibatalkan.</p> }}
                  />
                )
              }
            />
          )}
        </div>
      </section>
    </div>
  );
}
