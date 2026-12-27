/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { IlustrasiMedan } from "@/components/IlustrasiMedan";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { ambilPublik } from "@/lib/api.server";
import { angka, rupiah } from "@/lib/format";
import { nomorHalaman, salahSatu, satu, type ParamCari } from "@/lib/halaman";
import { label, pilihan } from "@/lib/labels";
import { alamatBerkas } from "@/lib/media";
import type { Listing } from "@/lib/types";

export const metadata: Metadata = { title: "Pasar hasil panen" };

export default async function Pasar({ searchParams }: { searchParams: ParamCari }) {
  const sp = await searchParams;
  const saring = { productType: salahSatu(sp.productType, ["BUAH", "KAYU", "LAIN"] as const), q: satu(sp.q) };
  const r = await ambilPublik<Listing[]>("/listings", { ...saring, page: nomorHalaman(sp.page), pageSize: 12 });
  const adaSaring = Boolean(saring.productType || saring.q);
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Pasar" judul="Hasil panen dari kebun NANDUR">
        Harga tetap, langsung dari kebun yang pohonnya tercatat. Hasil penjualan dibagi untuk penanam dan petaninya.
      </JudulHalaman>
      <form method="get" className="kartu mt-6 grid gap-4 p-4 sm:grid-cols-[1.5fr_1fr_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="q">Cari hasil panen</label>
          <input id="q" name="q" type="search" defaultValue={saring.q ?? ""} className="isian" placeholder="mis. alpukat" />
        </div>
        <div>
          <label className="label" htmlFor="productType">Jenis hasil</label>
          <select id="productType" name="productType" defaultValue={saring.productType ?? ""} className="isian">
            <option value="">Semua</option>
            {pilihan("productType").map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <button type="submit" className="tombol tombol-utama">Cari</button>
      </form>
      <div className="mt-8">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/pasar" />
        ) : r.data.length === 0 ? (
          <Kosong judul={adaSaring ? "Tidak ada hasil panen yang cocok" : "Belum ada hasil panen yang dijual"} aksi={adaSaring ? { href: "/pasar", teks: "Hapus saringan" } : undefined}>
            {adaSaring ? "Coba kata lain atau pilih semua jenis hasil." : "Hasil panen muncul di sini setelah petani mencatat panen dan menawarkannya."}
          </Kosong>
        ) : (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {r.data.map((l) => {
                const foto = alamatBerkas(l.photoUrl);
                return (
                  <li key={l.id} className="kartu relative flex flex-col overflow-hidden focus-within:ring-2 focus-within:ring-daun-700 hover:border-daun-700">
                    {foto ? (
                      <img src={foto} alt="" className="h-36 w-full object-cover" />
                    ) : (
                      <IlustrasiMedan benih={l.id} nada={l.productType === "KAYU" ? "jati" : "daun"} className="h-36 w-full" />
                    )}
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-xs font-semibold text-lumut">{label("productType", l.productType)} · {l.speciesName}</p>
                      <h2 className="mt-1 text-lg leading-snug">
                        <Link href={`/pasar/${l.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">{l.title}</Link>
                      </h2>
                      <p className="mt-1 text-sm text-lumut">{l.regency}, {l.province}</p>
                      <div className="mt-auto flex items-end justify-between gap-3 border-t border-garis pt-3">
                        <p><span className="angka font-display text-xl font-semibold text-daun-900">{rupiah(l.pricePerUnit)}</span> <span className="text-sm text-lumut">/ {l.unit}</span></p>
                        <p className="angka text-right text-sm text-lumut">Tersedia {angka(l.availableQuantity, 2)} {l.unit}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Halaman meta={r.meta} dasar="/pasar" query={saring} />
          </>
        )}
      </div>
    </div>
  );
}
