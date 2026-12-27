import type { Metadata } from "next";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { TabelDana } from "@/components/TabelDana";
import { ambil, wajibPeran } from "@/lib/api.server";
import { nomorHalaman, type ParamCari } from "@/lib/halaman";
import type { LedgerEntry } from "@/lib/types";

export const metadata: Metadata = { title: "Buku dana" };

export default async function BukuDana({ searchParams }: { searchParams: ParamCari }) {
  await wajibPeran("ADMIN");
  const r = await ambil<LedgerEntry[]>("/admin/ledger", { page: nomorHalaman((await searchParams).page), pageSize: 50 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Admin" judul="Buku dana">
        Setiap perpindahan dana tercatat di sini: dana titipan masuk, pencairan ke petani, komisi, dan bagi hasil. Semua masih simulasi.
      </JudulHalaman>
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/admin/buku-dana" />
        ) : r.data.length === 0 ? (
          <Kosong judul="Belum ada catatan dana">Catatan pertama muncul saat penanam membayar (simulasi).</Kosong>
        ) : (
          <>
            <TabelDana catatan={r.data} keterangan="Buku dana seluruh investasi dan pesanan" />
            <Halaman meta={r.meta} dasar="/admin/buku-dana" />
          </>
        )}
      </div>
    </div>
  );
}
