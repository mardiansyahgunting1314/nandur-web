import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import type { Konteks } from "@/lib/konteks";
import { TabelDana } from "@/components/TabelDana";
import { nomorHalaman } from "@/lib/halaman";
import type { LedgerEntry } from "@/lib/types";


export async function layar(k: Konteks) {
  await k.wajibPeran("ADMIN");
  const r = await k.ambil<LedgerEntry[]>("/admin/ledger", { page: nomorHalaman(k.cari.page), pageSize: 50 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Admin" judul="Buku dana">
        Setiap perpindahan dana tercatat di sini: dana titipan masuk, pencairan ke Cultivator Online, komisi, dan bagi hasil. Semua masih simulasi.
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
