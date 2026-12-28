/* eslint-disable @next/next/no-img-element */
import { angka, tanggal } from "@/lib/format";
import { alamatBerkas } from "@/lib/media";
import type { Inspection } from "@/lib/types";
import { Lencana } from "./Lencana";

/** Hasil kunjungan tim monitoring. `denganKebun` menambah nama kebun, untuk daftar lintas kebun. */
export function DaftarMonitoring({ hasil, denganKebun = false }: { hasil: Inspection[]; denganKebun?: boolean }) {
  return (
    <ul className="kartu divide-y divide-garis">
      {hasil.map((h) => (
        <li key={h.id}>
          <article className="p-4 sm:p-5">
            {denganKebun ? (
              <p className="mb-1 text-xs font-semibold text-lumut">
                <span className="angka">{h.investmentCode}</span> · {h.packageTitle}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-lg">Kunjungan {tanggal(h.visitedOn)}</h3>
              <Lencana kelompok="condition" kode={h.condition} />
            </div>
            <p className="mt-0.5 text-sm text-lumut">oleh {h.monitor.name}</p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-jati-600">
              <li className="angka font-semibold">{angka(h.aliveCount)} dari {angka(h.treeCount)} pohon hidup</li>
              {h.avgHeightCm !== null ? <li className="angka font-semibold">Tinggi rata-rata {angka(h.avgHeightCm, 1)} cm</li> : null}
              {h.avgDiameterCm !== null ? <li className="angka font-semibold">Diameter rata-rata {angka(h.avgDiameterCm, 1)} cm</li> : null}
            </ul>
            <p className="mt-2 whitespace-pre-line">{h.notes}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {h.photos.map((f, i) => {
                const src = alamatBerkas(f.url) ?? alamatBerkas(f.id);
                return src ? (
                  <li key={f.id}>
                    <a href={src} target="_blank" rel="noreferrer" className="block rounded-md">
                      <img src={src} alt={`Foto ${i + 1} kunjungan ${tanggal(h.visitedOn)} (buka ukuran penuh)`} loading="lazy" className="h-24 w-24 rounded-md border border-garis bg-kabut object-cover" />
                    </a>
                  </li>
                ) : null;
              })}
            </ul>
          </article>
        </li>
      ))}
    </ul>
  );
}
