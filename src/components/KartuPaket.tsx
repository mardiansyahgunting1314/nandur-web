import Link from "@/components/Taut";
import { lamaBulan, angka, rentangRupiah, rupiah } from "@/lib/format";
import { label } from "@/lib/labels";
import type { Package } from "@/lib/types";
import { IlustrasiMedan } from "./IlustrasiMedan";

export function KartuPaket({ paket }: { paket: Package }) {
  return (
    <article className="kartu group relative flex flex-col overflow-hidden focus-within:ring-2 focus-within:ring-daun-700 hover:border-daun-700">
      <IlustrasiMedan
        benih={paket.id}
        nada={paket.species.category === "KAYU" ? "jati" : "daun"}
        className="h-32 w-full"
      />
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold text-lumut">
          {label("category", paket.species.category)} · {label("zone", paket.land.zone)}
        </p>
        <h3 className="mt-1 text-lg leading-snug">
          <Link href={`/paket/${paket.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {paket.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-lumut">
          {paket.land.regency}, {paket.land.province}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-garis pt-3 text-sm">
          <div>
            <dt className="text-xs text-lumut">Harga per pohon mulai</dt>
            <dd className="angka font-semibold">{rupiah(paket.pricePerTree)}</dd>
          </div>
          <div>
            <dt className="text-xs text-lumut">Lama tanam</dt>
            <dd className="font-semibold">{lamaBulan(paket.durationMonths)}</dd>
          </div>
          <div>
            <dt className="text-xs text-lumut">Sisa tempat</dt>
            <dd className="angka font-semibold">
              {angka(paket.availableSlots)} dari {angka(paket.totalSlots)} pohon
            </dd>
          </div>
          <div>
            <dt className="text-xs text-lumut">Minimal tanam</dt>
            <dd className="angka font-semibold">{angka(paket.minTrees)} pohon</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-lumut">
          Proyeksi hasil per pohon{" "}
          <span className="angka font-semibold text-tinta">
            {rentangRupiah(paket.projectionLowPerTree, paket.projectionHighPerTree)}
          </span>
          . Tidak dijamin.
        </p>
      </div>
    </article>
  );
}
