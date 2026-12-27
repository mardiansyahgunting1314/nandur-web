import Link from "@/components/Taut";
import type { ReactNode } from "react";
import { angka, rupiah, tanggal } from "@/lib/format";
import type { Order } from "@/lib/types";
import { Lencana } from "./Lencana";

export function DaftarPesanan({ pesanan, aksi, tampilPembeli = false }: { pesanan: Order[]; aksi?: (o: Order) => ReactNode; tampilPembeli?: boolean }) {
  return (
    <ul className="space-y-3">
      {pesanan.map((o) => {
        const tombol = aksi?.(o);
        return (
          <li key={o.id} className="kartu p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-lumut">Dipesan {tanggal(o.createdAt)}{tampilPembeli ? ` · oleh ${o.buyer.name}` : ""}</p>
                <h3 className="mt-0.5 text-lg"><Link href={`/pasar/${o.listing.id}`} className="tautan no-underline hover:underline">{o.listing.title}</Link></h3>
              </div>
              <Lencana kelompok="orderStatus" kode={o.status} />
            </div>
            <dl className="mt-3 grid gap-x-8 gap-y-2 border-t border-garis pt-3 text-sm sm:grid-cols-[auto_auto_1fr]">
              <div><dt className="text-xs text-lumut">Jumlah</dt><dd className="angka font-semibold">{angka(o.quantity, 2)} {o.listing.unit}</dd></div>
              <div><dt className="text-xs text-lumut">Total</dt><dd className="angka font-semibold">{rupiah(o.total)}</dd></div>
              <div><dt className="text-xs text-lumut">Dikirim ke</dt><dd className="whitespace-pre-line">{o.shippingAddress}</dd></div>
            </dl>
            {tombol ? <div className="mt-4 flex flex-wrap gap-3 border-t border-garis pt-4">{tombol}</div> : null}
          </li>
        );
      })}
    </ul>
  );
}
