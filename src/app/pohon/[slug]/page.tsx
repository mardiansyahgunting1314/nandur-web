/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IlustrasiMedan } from "@/components/IlustrasiMedan";
import { KartuPaket } from "@/components/KartuPaket";
import { Gagal } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { ambilPublik } from "@/lib/api.server";
import { jarakTanam, rentang } from "@/lib/format";
import { label } from "@/lib/labels";
import { alamatBerkas } from "@/lib/media";
import type { Package, Species } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await ambilPublik<Species>(`/species/${encodeURIComponent((await params).slug)}`);
  return { title: r.ok ? r.data.name : "Jenis pohon" };
}

export default async function DetailPohon({ params }: Props) {
  const { slug } = await params;
  const r = await ambilPublik<Species>(`/species/${encodeURIComponent(slug)}`);
  if (!r.ok) {
    if (r.galat.status === 404) notFound();
    return <div className="wadah py-10"><Gagal pesan={r.galat.message} ulang={`/pohon/${slug}`} /></div>;
  }
  const s = r.data;
  const paket = await ambilPublik<Package[]>("/packages", { speciesSlug: s.slug, pageSize: 3 });
  const gambar = alamatBerkas(s.imageUrl);
  return (
    <div className="wadah py-8">
      <nav aria-label="Jejak" className="text-sm">
        <Link href="/pohon" className="tautan">Jenis pohon</Link>
        <span aria-hidden className="mx-2 text-lumut">/</span>
        <span className="text-lumut">{s.name}</span>
      </nav>
      <div className="mt-4 grid gap-8 md:grid-cols-[1fr_20rem]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <Lencana teks={label("category", s.category)} />
            {s.elevationZones.map((z) => <Lencana key={z} teks={label("zone", z)} />)}
          </div>
          <h1 className="mt-3 text-3xl">{s.name}</h1>
          <p className="italic text-lumut">{s.latinName}</p>
          <p className="mt-4 max-w-2xl whitespace-pre-line">{s.description}</p>
          <h2 className="mt-8 text-xl">Syarat tumbuh</h2>
          <dl className="mt-3 grid gap-x-8 gap-y-3 border-y border-garis py-4 text-sm sm:grid-cols-2">
            <div><dt className="text-lumut">Ketinggian</dt><dd className="angka font-semibold">{rentang(s.elevationMin, s.elevationMax, "mdpl")}</dd></div>
            <div><dt className="text-lumut">Keasaman tanah (pH)</dt><dd className="angka font-semibold text-jati-600">{rentang(s.phMin, s.phMax, "")}</dd></div>
            <div><dt className="text-lumut">Tanah</dt><dd className="font-semibold text-jati-600">{s.soil}</dd></div>
            <div><dt className="text-lumut">Jarak tanam</dt><dd className="font-semibold">{s.spacingOptions.map(jarakTanam).join(" atau ")}</dd></div>
          </dl>
          <h2 className="mt-8 text-xl">Panen dan pasar</h2>
          <dl className="mt-3 grid gap-x-8 gap-y-3 border-y border-garis py-4 text-sm sm:grid-cols-2">
            <div><dt className="text-lumut">Waktu sampai panen</dt><dd className="font-semibold">{rentang(s.harvestYearsMin, s.harvestYearsMax, "tahun")}</dd></div>
            <div><dt className="text-lumut">Hasil yang dijual</dt><dd className="font-semibold">{s.productTypes.map((t) => label("productType", t)).join(", ")}</dd></div>
            <div className="sm:col-span-2"><dt className="text-lumut">Perkiraan hasil per pohon</dt><dd className="font-semibold">{s.yieldPerTree}</dd></div>
            <div className="sm:col-span-2"><dt className="text-lumut">Catatan pasar</dt><dd>{s.marketNote}</dd></div>
          </dl>
          {s.risks.length ? (
            <>
              <h2 className="mt-8 text-xl">Risiko</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">{s.risks.map((x) => <li key={x}>{x}</li>)}</ul>
            </>
          ) : null}
        </div>
        <div className="kartu self-start overflow-hidden">
          {gambar ? (
            <img src={gambar} alt={`Pohon ${s.name}`} className="h-56 w-full object-cover" />
          ) : (
            <IlustrasiMedan benih={s.slug} nada={s.category === "KAYU" ? "jati" : "daun"} className="h-56 w-full" />
          )}
          <p className="p-4 text-xs text-lumut">Angka agronomi di halaman ini adalah perkiraan umum dan dapat berbeda di tiap lahan.</p>
        </div>
      </div>
      <section aria-labelledby="j-paket" className="mt-12">
        <h2 id="j-paket" className="text-xl">Paket tanam {s.name} yang dibuka</h2>
        <div className="mt-4">
          {!paket.ok ? (
            <Gagal pesan={paket.galat.message} />
          ) : paket.data.length === 0 ? (
            <p className="text-lumut">Belum ada paket untuk jenis ini. <Link className="tautan" href="/paket">Lihat paket lain</Link>.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{paket.data.map((p) => <KartuPaket key={p.id} paket={p} />)}</div>
          )}
        </div>
      </section>
    </div>
  );
}
