import type { ReactNode } from "react";
import { angka, rupiah, tanggal } from "@/lib/format";
import { label } from "@/lib/labels";
import type { Demand } from "@/lib/types";
import { Lencana } from "./Lencana";

/** Satu permintaan pembeli. Dipakai di daftar milik pembeli dan di daftar yang dilihat petani. */
export function KartuPermintaan({ d, tampilPembeli = false, aksi }: { d: Demand; tampilPembeli?: boolean; aksi?: ReactNode }) {
  return (
    <li className="kartu p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="text-xs text-lumut">
            Dibuat {tanggal(d.createdAt)}
            {tampilPembeli ? <> · oleh {d.buyer.name}</> : null}
          </p>
          <h3 className="mt-0.5 text-lg">{d.commodity}</h3>
        </div>
        <Lencana kelompok="demandStatus" kode={d.status} />
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-3 border-t border-garis pt-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-lumut">Jumlah</dt>
          <dd className="angka font-semibold">
            {angka(d.volume, 2)} {d.unit}
            <span className="font-normal text-lumut"> · {label("productType", d.productType)}</span>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-lumut">Harga yang diharapkan</dt>
          <dd className="angka font-semibold">{rupiah(d.targetPrice)} per {d.unit}</dd>
        </div>
        <div>
          <dt className="text-xs text-lumut">Seberapa sering</dt>
          <dd>{d.type === "REGULAR" && d.intensity ? `${label("demandType", d.type)}: ${d.intensity}` : label("demandType", d.type)}</dd>
        </div>
        {d.specification ? (
          <div className="sm:col-span-3">
            <dt className="text-xs text-lumut">Ciri yang diinginkan</dt>
            <dd className="whitespace-pre-line">{d.specification}</dd>
          </div>
        ) : null}
      </dl>
      {aksi ? <div className="mt-4 border-t border-garis pt-4">{aksi}</div> : null}
    </li>
  );
}
