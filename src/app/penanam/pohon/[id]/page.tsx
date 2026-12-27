/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DaftarLaporan } from "@/components/DaftarLaporan";
import { Gagal } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { Peta } from "@/components/Peta";
import { ambil, wajibPeran } from "@/lib/api.server";
import { angka, tanggal } from "@/lib/format";
import { label } from "@/lib/labels";
import { alamatBerkas } from "@/lib/media";
import type { Report, Tree } from "@/lib/types";

export const metadata: Metadata = { title: "Detail pohon" };

export default async function DetailPohonSaya({ params }: { params: Promise<{ id: string }> }) {
  await wajibPeran("INVESTOR");
  const { id } = await params;
  const r = await ambil<Tree & { reports?: Report[] }>(`/trees/${encodeURIComponent(id)}`);
  if (!r.ok) {
    if (r.galat.status === 404 || r.galat.status === 403) notFound();
    return <div className="wadah py-10"><Gagal pesan={r.galat.message} ulang={`/penanam/pohon/${id}`} /></div>;
  }
  const t = r.data;
  const laporan = t.reports ?? [];
  const foto = alamatBerkas(t.latestPhotoUrl);
  return (
    <div className="wadah py-8">
      <nav aria-label="Jejak" className="text-sm">
        <Link href="/penanam" className="tautan">Ringkasan</Link>
        <span aria-hidden className="mx-2 text-lumut">/</span>
        <Link href={`/penanam/investasi/${t.investmentId}`} className="tautan">Investasi</Link>
        <span aria-hidden className="mx-2 text-lumut">/</span>
        <span className="angka text-lumut">{t.code}</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="angka text-2xl md:text-3xl">{t.code}</h1>
        <Lencana kelompok="treeStatus" kode={t.status} />
      </div>
      <p className="mt-1 text-lumut">{t.speciesName}</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <dl className="kartu divide-y divide-garis text-sm">
            {[
              ["Ditanam", t.plantedAt ? tanggal(t.plantedAt) : "Belum ditanam"],
              ["Tinggi terakhir", t.latestHeightCm !== null ? `${angka(t.latestHeightCm, 1)} cm` : "Belum diukur"],
              ["Diameter batang, setinggi dada", t.latestDiameterCm !== null ? `${angka(t.latestDiameterCm, 1)} cm` : "Belum diukur"],
              ["Keadaan", label("treeStatus", t.status)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 p-3"><dt className="text-lumut">{k}</dt><dd className="angka text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
          {foto ? <img src={foto} alt={`Foto terakhir pohon ${t.code}`} className="mt-4 w-full rounded-xl border border-garis object-cover" /> : <p className="mt-4 text-sm text-lumut">Belum ada foto pohon ini.</p>}
        </div>
        <div>
          {t.lat !== null && t.lng !== null ? (
            <>
              <Peta label={`Peta lokasi pohon ${t.code}`} titik={[{ lat: t.lat, lng: t.lng, judul: t.code, keterangan: label("treeStatus", t.status) }]} tinggi={340} zoomTunggal={17} />
              <p className="petunjuk angka">Koordinat: {t.lat.toFixed(5)}, {t.lng.toFixed(5)}</p>
            </>
          ) : (
            <p className="rounded-xl border border-dashed border-[#8a9a90] bg-putih p-5 text-sm text-lumut">Lokasi pohon ini belum dicatat. Petani mencatatnya saat menanam.</p>
          )}
        </div>
      </div>
      <section aria-labelledby="j-lap" className="mt-10">
        <h2 id="j-lap" className="text-xl">Riwayat laporan pohon ini</h2>
        <div className="mt-4">
          {laporan.length === 0 ? <p className="rounded-xl border border-dashed border-[#8a9a90] bg-putih p-5 text-sm text-lumut">Belum ada laporan untuk pohon ini.</p> : <DaftarLaporan laporan={laporan} />}
        </div>
      </section>
    </div>
  );
}
