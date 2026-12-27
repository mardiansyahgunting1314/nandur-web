import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gagal } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { Peta } from "@/components/Peta";
import { BagiHasil } from "@/components/BagiHasil";
import { ambilPublik, pengguna } from "@/lib/api.server";
import { angka, hektare, jarakTanam, lamaBulan, rentang, rentangRupiah, rupiah } from "@/lib/format";
import { label } from "@/lib/labels";
import type { Package } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await ambilPublik<Package>(`/packages/${encodeURIComponent((await params).id)}`);
  return { title: r.ok ? r.data.title : "Paket tanam" };
}

export default async function DetailPaket({ params }: Props) {
  const { id } = await params;
  const [r, user] = await Promise.all([ambilPublik<Package>(`/packages/${encodeURIComponent(id)}`), pengguna()]);
  if (!r.ok) {
    if (r.galat.status === 404) notFound();
    return (
      <div className="wadah py-10">
        <Gagal pesan={r.galat.message} ulang={`/paket/${id}`} />
      </div>
    );
  }
  const p = r.data;
  const s = p.species;
  const l = p.land;
  const bisaTanam = p.status === "OPEN" && p.availableSlots >= p.minTrees;

  return (
    <div className="wadah py-8">
      <nav aria-label="Jejak" className="text-sm">
        <Link href="/paket" className="tautan">Paket tanam</Link>
        <span aria-hidden className="mx-2 text-lumut">/</span>
        <span className="text-lumut">{p.title}</span>
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Lencana kelompok="packageStatus" kode={p.status} />
            <Lencana teks={label("category", s.category)} />
            <Lencana teks={label("zone", l.zone)} />
          </div>
          <h1 className="mt-3 text-2xl md:text-3xl">{p.title}</h1>
          <p className="mt-2 text-lumut">
            {l.district}, {l.regency}, {l.province} · dirawat oleh {p.farmer.name}
          </p>
          <p className="mt-5 max-w-2xl whitespace-pre-line">{p.description}</p>

          <section aria-labelledby="j-pohon" className="mt-10">
            <h2 id="j-pohon" className="text-xl">Pohonnya: {s.name}</h2>
            <p className="text-sm italic text-lumut">{s.latinName}</p>
            <dl className="mt-4 grid gap-x-8 gap-y-3 border-y border-garis py-4 text-sm sm:grid-cols-2">
              <div><dt className="text-lumut">Waktu sampai panen</dt><dd className="font-semibold">{rentang(s.harvestYearsMin, s.harvestYearsMax, "tahun")}</dd></div>
              <div><dt className="text-lumut">Hasil yang dijual</dt><dd className="font-semibold">{s.productTypes.map((t) => label("productType", t)).join(", ")}</dd></div>
              <div><dt className="text-lumut">Perkiraan hasil per pohon</dt><dd className="font-semibold">{s.yieldPerTree}</dd></div>
              <div><dt className="text-lumut">Ketinggian yang cocok</dt><dd className="font-semibold angka">{rentang(s.elevationMin, s.elevationMax, "mdpl")}</dd></div>
            </dl>
            {s.risks.length > 0 ? (
              <div className="mt-4">
                <h3 className="text-base font-semibold font-sans text-tinta">Risiko yang perlu Anda tahu</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                  {s.risks.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
            ) : null}
            <p className="mt-3 text-sm">
              <Link href={`/pohon/${s.slug}`} className="tautan">Baca lebih lanjut tentang {s.name}</Link>
            </p>
          </section>

          <section aria-labelledby="j-lahan" className="mt-10">
            <h2 id="j-lahan" className="text-xl">Lahannya: {l.name}</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
              <div><dt className="text-lumut">Luas</dt><dd className="font-semibold angka">{hektare(l.areaHa)}</dd></div>
              <div><dt className="text-lumut">Ketinggian</dt><dd className="font-semibold angka">{angka(l.elevationM)} mdpl</dd></div>
              <div><dt className="text-lumut">Tanah</dt><dd className="font-semibold text-jati-600">{l.soilType}{l.soilPh !== null ? `, pH ${angka(l.soilPh, 1)}` : ""}</dd></div>
              <div className="sm:col-span-3"><dt className="text-lumut">Akses ke lahan</dt><dd className="font-semibold">{l.access}</dd></div>
            </dl>
            <div className="mt-4">
              <Peta
                label={`Peta lokasi lahan ${l.name}`}
                tinggi={300}
                titik={[{ lat: l.lat, lng: l.lng, judul: l.name, keterangan: `${l.regency}, ${l.province}` }]}
              />
              <p className="petunjuk">Titik menunjukkan perkiraan lokasi lahan di {l.district}, {l.regency}.</p>
            </div>
          </section>

          <section aria-labelledby="j-bagi" className="mt-10">
            <h2 id="j-bagi" className="text-xl">Bagi hasil saat panen terjual</h2>
            <p className="mt-1 text-sm text-lumut">Porsi ini dikunci saat Anda memesan dan tidak berubah sesudahnya.</p>
            <BagiHasil penanam={p.shareInvestorPct} petani={p.shareFarmerPct} nandur={p.sharePlatformPct} />
          </section>
        </div>

        <aside aria-label="Ringkasan paket" className="kartu self-start p-5 lg:sticky lg:top-6">
          <p className="text-sm text-lumut">Harga per pohon mulai</p>
          <p className="angka font-display text-3xl font-bold text-daun-900">{rupiah(p.pricePerTree)}</p>
          <p className="petunjuk">Harga akhir bergantung pada pilihan pupuk dan perawatan, dihitung saat Anda mengatur paket.</p>
          <dl className="mt-4 divide-y divide-garis border-y border-garis text-sm">
            {[
              ["Minimal tanam", `${angka(p.minTrees)} pohon`],
              ["Sisa tempat", `${angka(p.availableSlots)} dari ${angka(p.totalSlots)} pohon`],
              ["Lama tanam", lamaBulan(p.durationMonths)],
              ["Jarak tanam", p.spacingOptions.map(jarakTanam).join(", ")],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2">
                <dt className="text-lumut">{k}</dt>
                <dd className="angka text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 rounded-md bg-kabut p-3 text-sm">
            <p className="text-lumut">Proyeksi hasil per pohon</p>
            <p className="angka font-semibold">{rentangRupiah(p.projectionLowPerTree, p.projectionHighPerTree)}</p>
            <p className="mt-1 text-xs text-lumut">Perkiraan, bukan janji. Hasil tidak dijamin dan bisa lebih rendah dari rentang ini.</p>
          </div>
          <div className="mt-5">
            {!bisaTanam ? (
              <p className="rounded-md border border-garis bg-kabut p-3 text-sm">
                Paket ini sedang tidak menerima penanam baru. <Link href="/paket" className="tautan">Lihat paket lain</Link>.
              </p>
            ) : user && user.role !== "INVESTOR" ? (
              <p className="rounded-md border border-garis bg-kabut p-3 text-sm">
                Anda masuk sebagai {label("role", user.role).toLowerCase()}. Hanya akun penanam yang bisa memesan paket tanam.
              </p>
            ) : (
              <>
                <Link href={`/penanam/tanam/${p.id}`} className="tombol tombol-utama min-h-12 w-full">
                  Tanam di paket ini
                </Link>
                {!user ? <p className="petunjuk text-center">Anda akan diminta masuk lebih dulu.</p> : null}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
