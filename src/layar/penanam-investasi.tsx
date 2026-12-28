import Link from "@/components/Taut";
import type { Konteks } from "@/lib/konteks";
import { BagiHasil } from "@/components/BagiHasil";
import { DaftarMonitoring } from "@/components/DaftarMonitoring";
import { DaftarLaporan } from "@/components/DaftarLaporan";
import { Gagal, Pesan } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { LingkarTahun } from "@/components/LingkarTahun";
import { Peta, type TitikPeta } from "@/components/Peta";
import { TabelDana } from "@/components/TabelDana";
import { angka, jarakTanam, rupiah, tanggal } from "@/lib/format";
import { satu } from "@/lib/halaman";
import { label } from "@/lib/labels";
import type { Inspection, Investment, LedgerEntry, Report, Tree } from "@/lib/types";


const WARNA_POHON: Record<string, string> = { ALIVE: "#1D5B43", SICK: "#E3A92B", DEAD: "#B3372B", HARVESTED: "#7A4B2A", PLANNED: "#55655C" };

const BERIKUTNYA: Record<string, string> = {
  PENDING_PAYMENT: "Selesaikan pembayaran (simulasi) agar Cultivator Online bisa mulai menanam.",
  FUNDED: "Dana titipan sudah tercatat. Cultivator Online akan menanam dan mengirim laporan penanaman.",
  PLANTING: "Cultivator Online sudah melaporkan penanaman. Tim NANDUR sedang meninjau laporannya.",
  GROWING: "Pohon Anda sedang tumbuh. Laporan ukuran dan foto akan muncul berkala di bawah.",
  HARVESTED: "Pohon sudah dipanen. Hasilnya sedang dijual di Pasar; bagi hasil dicatat saat pembeli menerima barang.",
  COMPLETED: "Seluruh hasil panen sudah terjual dan bagi hasil sudah dicatat di buku dana.",
  CANCELLED: "Investasi ini dibatalkan.",
};

export async function layar(k: Konteks) {
  await k.wajibPeran("INVESTOR");
  const { id } = k.params;
  const baru = satu(k.cari.baru) === "1";
  const dasar = `/investments/${encodeURIComponent(id)}`;
  const r = await k.ambil<Investment>(dasar);
  if (!r.ok) {
    if (r.galat.status === 404 || r.galat.status === 403) k.tidakAda();
    return <div className="wadah py-10"><Gagal pesan={r.galat.message} ulang={`/penanam/investasi/${id}`} /></div>;
  }
  const inv = r.data;
  if (inv.status === "PENDING_PAYMENT") k.alih(`/penanam/investasi/${inv.id}/bayar`);
  const [pohon, laporan, kondisi, dana] = await Promise.all([
    k.ambil<Tree[]>(`${dasar}/trees`, { pageSize: 100 }),
    k.ambil<Report[]>(`${dasar}/reports`, { pageSize: 20 }),
    k.ambil<Inspection[]>(`${dasar}/inspections`, { pageSize: 20 }),
    k.ambil<LedgerEntry[]>(`${dasar}/ledger`, { pageSize: 100 }),
  ]);
  const titik: TitikPeta[] = pohon.ok
    ? pohon.data
        .filter((t) => t.lat !== null && t.lng !== null)
        .map((t) => ({
          lat: t.lat as number,
          lng: t.lng as number,
          judul: t.code,
          keterangan: label("treeStatus", t.status),
          href: `/penanam/pohon/${t.id}`,
          warna: WARNA_POHON[t.status],
        }))
    : [];
  const lahan = inv.package.land;

  return (
    <div className="wadah py-8">
      <nav aria-label="Jejak" className="text-sm">
        <Link href="/penanam" className="tautan">Ringkasan</Link>
        <span aria-hidden className="mx-2 text-lumut">/</span>
        <span className="angka text-lumut">{inv.code}</span>
      </nav>
      {baru ? (
        <div className="mt-4"><Pesan jenis="baik"><strong>Pembayaran (simulasi) tercatat.</strong> Dana titipan Anda sudah masuk dan Cultivator Online mendapat tugas menanam.</Pesan></div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl md:text-3xl">{inv.package.title}</h1>
        <Lencana kelompok="investmentStatus" kode={inv.status} />
      </div>
      <p className="mt-1 text-lumut">
        <span className="angka">{inv.code}</span> · {inv.package.species.name} · {lahan.regency}, {lahan.province} · dirawat oleh {inv.package.farmer.name}
      </p>

      <section aria-labelledby="j-maju" className="kartu mt-6 grid gap-6 p-5 md:grid-cols-[1.1fr_1fr] md:p-6">
        <div>
          <h2 id="j-maju" className="sr-only">Kemajuan</h2>
          <LingkarTahun status={inv.status} progressPct={inv.progressPct} benih={inv.code} ukuran={280} denganKeterangan />
        </div>
        <div className="md:border-l md:border-garis md:pl-6">
          <p className="eyebrow">Yang terjadi sekarang</p>
          <p className="mt-1 text-lg font-semibold text-daun-900">{BERIKUTNYA[inv.status]}</p>
          <dl className="mt-4 divide-y divide-garis border-y border-garis text-sm">
            {[
              ["Jumlah pohon", `${angka(inv.treeCount)} pohon`],
              ["Jarak tanam", jarakTanam(inv.spacing)],
              ["Pupuk", label("fertilizer", inv.fertilizerPlan)],
              ["Perawatan", label("care", inv.carePlan)],
              ["Cara panen", label("harvestMethod", inv.harvestMethod)],
              ["Disetujui", tanggal(inv.agreedAt)],
              ["Ditanam", inv.plantedAt ? tanggal(inv.plantedAt) : "Belum ditanam"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-lumut">{k}</dt><dd className="angka text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="j-pohon" className="mt-10">
        <h2 id="j-pohon" className="text-xl">Peta pohon</h2>
        <p className="mt-1 text-sm text-lumut">Tiap pohon punya kode sendiri. Titik muncul setelah Cultivator Online mencatat lokasinya di kebun.</p>
        <div className="mt-4">
          {!pohon.ok ? (
            <Gagal pesan={pohon.galat.message} ulang={`/penanam/investasi/${id}`} />
          ) : pohon.data.length === 0 ? (
            <p className="kartu border-dashed !border-lumut p-5 text-sm text-lumut">Pohon belum dicatat. Daftar pohon dibuat setelah pembayaran tercatat.</p>
          ) : (
            <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
              <div>
                {titik.length > 0 ? (
                  <Peta label={`Peta ${titik.length} pohon pada investasi ${inv.code}`} titik={titik} tinggi={380} />
                ) : (
                  <>
                    <Peta label={`Peta lokasi lahan ${lahan.name}`} titik={[{ lat: lahan.lat, lng: lahan.lng, judul: lahan.name, keterangan: "Lokasi lahan" }]} tinggi={380} />
                    <p className="petunjuk">Lokasi tiap pohon belum dicatat. Peta menunjukkan lokasi lahannya.</p>
                  </>
                )}
              </div>
              <div className="kartu max-h-[380px] overflow-auto">
                <table className="tabel">
                  <caption className="sr-only">Daftar pohon pada investasi ini</caption>
                  <thead className="sticky top-0 bg-putih"><tr><th scope="col">Kode pohon</th><th scope="col">Keadaan</th><th scope="col" className="hidden !text-right sm:table-cell">Tinggi</th></tr></thead>
                  <tbody>
                    {pohon.data.map((t) => (
                      <tr key={t.id}>
                        <th scope="row" className="p-3 text-left font-normal"><Link href={`/penanam/pohon/${t.id}`} className="tautan angka">{t.code}</Link></th>
                        <td><Lencana kelompok="treeStatus" kode={t.status} /></td>
                        <td className="angka hidden whitespace-nowrap text-right sm:table-cell">{t.latestHeightCm !== null ? `${angka(t.latestHeightCm, 1)} cm` : "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="j-laporan" className="mt-10">
        <h2 id="j-laporan" className="text-xl">Monitoring pekerjaan</h2>
        <p className="mt-1 text-sm text-lumut">Laporan Cultivator Online dari tanam sampai panen, diverifikasi tim NANDUR.</p>
        <div className="mt-4">
          {!laporan.ok ? (
            <Gagal pesan={laporan.galat.message} ulang={`/penanam/investasi/${id}`} />
          ) : laporan.data.length === 0 ? (
            <p className="kartu border-dashed !border-lumut p-5 text-sm text-lumut">Belum ada laporan. Laporan pertama biasanya datang setelah penanaman.</p>
          ) : (
            <DaftarLaporan laporan={laporan.data} />
          )}
        </div>
      </section>

      <section aria-labelledby="j-kondisi" className="mt-10">
        <h2 id="j-kondisi" className="text-xl">Monitoring kondisi</h2>
        <p className="mt-1 text-sm text-lumut">Tim monitoring mengunjungi kebun tiap 3 bulan, terpisah dari Cultivator Online yang merawatnya.</p>
        <div className="mt-4">
          {!kondisi.ok ? (
            <Gagal pesan={kondisi.galat.message} ulang={`/penanam/investasi/${id}`} />
          ) : kondisi.data.length === 0 ? (
            <p className="kartu border-dashed !border-lumut p-5 text-sm text-lumut">Belum ada kunjungan. Kunjungan pertama dijadwalkan sekitar 3 bulan setelah pohon ditanam.</p>
          ) : (
            <DaftarMonitoring hasil={kondisi.data} />
          )}
        </div>
      </section>

      <section aria-labelledby="j-dana" className="mt-10">
        <h2 id="j-dana" className="text-xl">Dana</h2>
        <dl className="kartu mt-4 grid divide-garis sm:grid-cols-3 sm:divide-x">
          <div className="border-b border-garis p-4 sm:border-b-0"><dt className="text-xs font-semibold text-lumut">Total yang Anda bayar</dt><dd className="angka mt-1 font-display text-xl font-semibold text-daun-900">{rupiah(inv.total)}</dd><dd className="text-xs text-lumut">Termasuk biaya pengelolaan <span className="angka">{rupiah(inv.managementFee)}</span></dd></div>
          <div className="border-b border-garis p-4 sm:border-b-0"><dt className="text-xs font-semibold text-lumut">Dana titipan tersisa</dt><dd className="angka mt-1 font-display text-xl font-semibold text-daun-900">{rupiah(inv.escrowBalance)}</dd><dd className="text-xs text-lumut">Belum dicairkan ke Cultivator Online</dd></div>
          <div className="p-4"><dt className="text-xs font-semibold text-lumut">Harga per pohon</dt><dd className="angka mt-1 font-display text-xl font-semibold text-daun-900">{rupiah(inv.unitPrice)}</dd><dd className="text-xs text-lumut">Dikunci saat memesan</dd></div>
        </dl>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div className="min-w-0">
            <h3 className="text-lg">Buku dana</h3>
            <div className="mt-3">
              {!dana.ok ? (
                <Gagal pesan={dana.galat.message} ulang={`/penanam/investasi/${id}`} />
              ) : dana.data.length === 0 ? (
                <p className="kartu border-dashed !border-lumut p-5 text-sm text-lumut">Belum ada catatan dana.</p>
              ) : (
                <TabelDana catatan={dana.data} keterangan={`Buku dana investasi ${inv.code}`} />
              )}
            </div>
          </div>
          <div>
            <h3 className="text-lg">Porsi bagi hasil Anda</h3>
            <BagiHasil penanam={inv.shareInvestorPct} petani={inv.shareFarmerPct} nandur={inv.sharePlatformPct} />
            <p className="mt-2 text-xs text-lumut">Hasil tidak dijamin. Bagi hasil hanya ada bila panen berhasil dan terjual.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
