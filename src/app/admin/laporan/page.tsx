import type { Metadata } from "next";
import { IsiLaporan } from "@/components/DaftarLaporan";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { TabSaring } from "@/components/TabSaring";
import { TinjauLaporan } from "@/components/TinjauLaporan";
import { ambil, wajibPeran } from "@/lib/api.server";
import { nomorHalaman, salahSatu, type ParamCari } from "@/lib/halaman";
import { label, pilihan } from "@/lib/labels";
import type { Investment, Report } from "@/lib/types";

export const metadata: Metadata = { title: "Laporan petani" };

export default async function LaporanAdmin({ searchParams }: { searchParams: ParamCari }) {
  await wajibPeran("ADMIN");
  const sp = await searchParams;
  const status = salahSatu(sp.status, ["SUBMITTED", "APPROVED", "NEEDS_REVISION"] as const);
  const [r, inv] = await Promise.all([
    ambil<Report[]>("/admin/reports", { status, page: nomorHalaman(sp.page), pageSize: 20 }),
    ambil<Investment[]>("/admin/investments", { pageSize: 100 }),
  ]);
  const kode = new Map(inv.ok ? inv.data.map((i) => [i.id, i] as const) : []);
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Admin" judul="Laporan petani">
        Laporan yang disetujui terlihat oleh penanam dan menjadi syarat pencairan dana.
      </JudulHalaman>
      <div className="mt-6"><TabSaring label="Saring status laporan" dasar="/admin/laporan" nama="status" kini={status} pilihan={pilihan("reportStatus")} /></div>
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/admin/laporan" />
        ) : r.data.length === 0 ? (
          <Kosong judul={status === "SUBMITTED" ? "Tidak ada laporan yang menunggu" : "Belum ada laporan"}>
            {status === "SUBMITTED" ? "Semua laporan sudah ditinjau. Laporan baru muncul saat petani mengirim dari kebun." : "Laporan muncul di sini setelah petani mengirimnya."}
          </Kosong>
        ) : (
          <>
            <ul className="space-y-4">
              {r.data.map((lap) => {
                const i = kode.get(lap.investmentId);
                return (
                  <li key={lap.id} className="kartu">
                    <IsiLaporan
                      r={lap}
                      kepala={<p className="angka mb-1 text-xs font-semibold text-lumut">{i ? `${i.code} · ${i.package.title}` : "Investasi"}</p>}
                      aksi={lap.status === "SUBMITTED" ? <TinjauLaporan idLaporan={lap.id} kegiatan={label("activity", lap.activity)} /> : undefined}
                    />
                  </li>
                );
              })}
            </ul>
            <Halaman meta={r.meta} dasar="/admin/laporan" query={{ status }} />
          </>
        )}
      </div>
    </div>
  );
}
