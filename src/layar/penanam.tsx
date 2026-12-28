import Link from "@/components/Taut";
import type { Konteks } from "@/lib/konteks";
import { Gagal, JudulHalaman, Kosong } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { LingkarTahun } from "@/components/LingkarTahun";
import { KabarTerbaru } from "@/components/KabarTerbaru";
import { IndikatorKelayakan } from "@/components/IndikatorKelayakan";
import { angka, rentangRupiah, rupiah, tanggal } from "@/lib/format";
import { hitungKelayakan, kegiatan, waktuBerjalan } from "@/lib/kelayakan";
import type { Investment, Notification, Portfolio, Task } from "@/lib/types";


export async function layar(k: Konteks) {
  const user = await k.wajibPeran("INVESTOR");
  const [porto, inv, kabar, tugas] = await Promise.all([
    k.ambil<Portfolio>("/me/portfolio"),
    k.ambil<Investment[]>("/investments", { pageSize: 100 }),
    k.ambil<Notification[]>("/notifications", { pageSize: 5 }),
    k.ambil<Task[]>("/tasks", { status: "TODO", pageSize: 100 }),
  ]);
  const layak = inv.ok ? hitungKelayakan(inv.data) : null;
  const waktu = inv.ok ? waktuBerjalan(inv.data) : null;
  return (
    <div className="wadah py-10">
      <JudulHalaman
        eyebrow="Ringkasan"
        judul={`Halo, ${user.name}`}
        aksi={<Link href="/paket" className="tombol tombol-utama">Tanam pohon lagi</Link>}
      >
        Kebun Anda dalam satu halaman: dana, pohon, dan kabar terbaru dari Cultivator Online. Ingin tahu cara pohon dirawat? Baca{" "}
        <Link href="/panduan" className="tautan">panduan perawatan</Link>.
      </JudulHalaman>

      <section aria-label="Angka portofolio" className="mt-6">
        {!porto.ok ? (
          <Gagal pesan={porto.galat.message} ulang="/penanam" />
        ) : (
          <dl className="kaca-gelap grid grid-cols-2 divide-putih/15 md:grid-cols-[1fr_0.8fr_1.4fr_1fr_0.8fr] md:divide-x">
            {[
              ["Total ditanamkan", rupiah(porto.data.totalInvested)],
              ["Waktu berjalan", waktu === null ? "–" : `${angka(waktu)}%`],
              ["Proyeksi hasil", layak ? rentangRupiah(layak.hasilRendah, layak.hasilTinggi) : "–"],
              ["Bagi hasil diterima", rupiah(porto.data.totalPayout)],
              ["Pohon aktif", `${angka(porto.data.activeTrees)} batang`],
            ].map(([k, v]) => (
              <div key={k} className={`border-b border-putih/15 p-4 md:border-b-0 ${k === "Proyeksi hasil" ? "col-span-2 md:col-span-1" : ""}`}>
                <dt className="text-xs font-semibold text-daun-100">{k}</dt>
                <dd className="angka mt-1 font-display text-xl font-semibold text-putih">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      {layak ? <IndikatorKelayakan data={layak} /> : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="j-inv" className="min-w-0">
          <h2 id="j-inv" className="text-xl">Investasi saya</h2>
          <div className="mt-4">
            {!inv.ok ? (
              <Gagal pesan={inv.galat.message} ulang="/penanam" />
            ) : inv.data.length === 0 ? (
              <Kosong judul="Anda belum menanam" aksi={{ href: "/paket", teks: "Lihat paket tanam" }}>
                Pilih paket tanam pertama Anda. Setelah itu, kemajuan pohon Anda tampil di sini.
              </Kosong>
            ) : (
              <ul className="space-y-3">
                {inv.data.map((i) => {
                  const g = kegiatan(i, tugas.ok ? tugas.data : null);
                  return (
                  <li key={i.id} className="kartu relative flex items-center gap-4 p-4 focus-within:ring-2 focus-within:ring-daun-700 hover:border-daun-700">
                    <LingkarTahun status={i.status} progressPct={i.progressPct} benih={i.code} ukuran={64} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="angka text-xs font-semibold text-lumut">{i.code} · dipesan {tanggal(i.createdAt)}</p>
                      <h3 className="mt-0.5 text-lg leading-snug">
                        <Link href={i.status === "PENDING_PAYMENT" ? `/penanam/investasi/${i.id}/bayar` : `/penanam/investasi/${i.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
                          {i.package.title}
                        </Link>
                      </h3>
                      <p className="angka mt-1 text-sm text-lumut">{angka(i.treeCount)} pohon · {rupiah(i.total)}</p>
                      {g ? (
                        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="text-xs text-lumut">Kegiatan berjalan</dt>
                            <dd className="font-semibold text-daun-900">{g.berjalan}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-lumut">Jadwal kegiatan berikutnya</dt>
                            <dd className="font-semibold text-daun-900">{g.berikutnya}</dd>
                            {g.tenggat ? <dd className="angka text-xs text-lumut">{g.tertunda ? "Tertunda dari " : ""}{tanggal(g.tenggat)}</dd> : null}
                          </div>
                        </dl>
                      ) : (
                        <p className="mt-2"><Lencana kelompok="investmentStatus" kode={i.status} /></p>
                      )}
                      {i.status === "PENDING_PAYMENT" ? <p className="mt-2 text-sm font-semibold text-daun-700">Lanjutkan pembayaran (simulasi)</p> : null}
                    </div>
                  </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="j-kabar">
          <h2 id="j-kabar" className="text-xl">Kabar terbaru</h2>
          <div className="mt-4">
            {!kabar.ok ? <Gagal pesan={kabar.galat.message} /> : <KabarTerbaru kabar={kabar.data} peran={user.role} />}
          </div>
        </section>
      </div>
    </div>
  );
}
