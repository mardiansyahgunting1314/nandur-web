import { CairkanDana } from "@/components/CairkanDana";
import type { Konteks } from "@/lib/konteks";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { LingkarTahun } from "@/components/LingkarTahun";
import { TabSaring } from "@/components/TabSaring";
import { angka, rupiah, tanggal } from "@/lib/format";
import { nomorHalaman, salahSatu } from "@/lib/halaman";
import { pilihan } from "@/lib/labels";
import type { Investment } from "@/lib/types";


const BISA_CAIR = new Set(["FUNDED", "PLANTING", "GROWING", "HARVESTED"]);

export async function layar(k: Konteks) {
  await k.wajibPeran("ADMIN");
  const sp = k.cari;
  const status = salahSatu(sp.status, ["PENDING_PAYMENT", "FUNDED", "PLANTING", "GROWING", "HARVESTED", "COMPLETED", "CANCELLED"] as const);
  const r = await k.ambil<Investment[]>("/admin/investments", { status, page: nomorHalaman(sp.page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Admin" judul="Investasi dan pencairan">
        Dana titipan dicairkan ke Cultivator Online dalam tiga tahap, masing-masing sekali, dan hanya bila ada laporan yang disetujui.
      </JudulHalaman>
      <div className="mt-6"><TabSaring label="Saring status investasi" dasar="/admin/investasi" nama="status" kini={status} pilihan={pilihan("investmentStatus")} /></div>
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/admin/investasi" />
        ) : r.data.length === 0 ? (
          <Kosong judul="Tidak ada investasi dengan status ini">Coba pilih status lain di atas.</Kosong>
        ) : (
          <>
            <ul className="space-y-3">
              {r.data.map((i) => (
                <li key={i.id} className="kartu grid items-center gap-4 p-4 sm:p-5 md:grid-cols-[auto_1fr_auto]">
                  <LingkarTahun status={i.status} progressPct={i.progressPct} benih={i.code} ukuran={64} className="hidden shrink-0 md:block" />
                  <div className="min-w-0">
                    <p className="angka text-xs font-semibold text-lumut">{i.code} · dipesan {tanggal(i.createdAt)}</p>
                    <h2 className="mt-0.5 text-lg leading-snug">{i.package.title}</h2>
                    <p className="text-sm text-lumut">Cultivator Online: {i.package.farmer.name} · {angka(i.treeCount)} pohon</p>
                    <div className="mt-2"><Lencana kelompok="investmentStatus" kode={i.status} /></div>
                  </div>
                  <div className="md:text-right">
                    <dl className="grid grid-cols-2 gap-x-6 text-sm md:block">
                      <div><dt className="text-xs text-lumut">Total dibayar</dt><dd className="angka font-semibold">{rupiah(i.total)}</dd></div>
                      <div className="md:mt-1"><dt className="text-xs text-lumut">Dana titipan tersisa</dt><dd className="angka font-display text-lg font-semibold text-daun-900">{rupiah(i.escrowBalance)}</dd></div>
                    </dl>
                    {BISA_CAIR.has(i.status) && i.escrowBalance > 0 ? (
                      <div className="mt-3 md:flex md:justify-end">
                        <CairkanDana idInvestasi={i.id} kode={i.code} petani={i.package.farmer.name} sisaDana={rupiah(i.escrowBalance)} />
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            <Halaman meta={r.meta} dasar="/admin/investasi" query={{ status }} />
          </>
        )}
      </div>
    </div>
  );
}
