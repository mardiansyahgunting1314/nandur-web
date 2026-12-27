import { rupiah, tanggalJam } from "@/lib/format";
import { label } from "@/lib/labels";
import type { LedgerEntry } from "@/lib/types";

/** Buku dana. Jumlah ditampilkan apa adanya dari server; arah uang dijelaskan dengan kata. */
export function TabelDana({ catatan, keterangan }: { catatan: LedgerEntry[]; keterangan: string }) {
  return (
    <div className="kartu overflow-x-auto">
      <table className="tabel min-w-[620px]">
        <caption className="sr-only">{keterangan}</caption>
        <thead>
          <tr><th scope="col">Jenis</th><th scope="col" className="!text-right">Jumlah</th><th scope="col">Catatan</th><th scope="col">Waktu</th></tr>
        </thead>
        <tbody>
          {catatan.map((c) => (
            <tr key={c.id}>
              <th scope="row" className="p-3 text-left align-top font-semibold">{label("ledger", c.type)}</th>
              <td className="angka whitespace-nowrap text-right font-semibold">{rupiah(c.amount)}</td>
              <td>{c.note || "–"}</td>
              <td className="whitespace-nowrap text-lumut">{tanggalJam(c.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
