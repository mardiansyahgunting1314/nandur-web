/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";
import { angka, tanggal } from "@/lib/format";
import { label } from "@/lib/labels";
import { alamatBerkas } from "@/lib/media";
import type { Report } from "@/lib/types";
import { Lencana } from "./Lencana";

export function IsiLaporan({ r, aksi, kepala }: { r: Report; aksi?: ReactNode; kepala?: ReactNode }) {
  const ukuran = [
    r.heightCm !== null ? `Tinggi ${angka(r.heightCm, 1)} cm` : null,
    r.diameterCm !== null ? `Diameter batang ${angka(r.diameterCm, 1)} cm` : null,
    r.condition ? `Kondisi ${label("condition", r.condition).toLowerCase()}` : null,
    r.leafCondition ? `Daun ${label("condition", r.leafCondition).toLowerCase()}` : null,
    r.stemCondition ? `Batang ${label("condition", r.stemCondition).toLowerCase()}` : null,
    r.hasFlower ? "Sudah berbunga" : null,
    r.hasFruit ? "Sudah berbuah" : null,
    r.inputName ? `Memakai ${r.inputName}${r.inputDose ? ` (${r.inputDose})` : ""}` : null,
  ].filter(Boolean);
  return (
    <article className="p-4 sm:p-5">
      {kepala}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-lg">{label("activity", r.activity)}</h3>
        <Lencana kelompok="reportStatus" kode={r.status} />
      </div>
      <p className="mt-0.5 text-sm text-lumut">{tanggal(r.occurredAt)} · oleh {r.farmer.name}</p>
      {r.notes ? <p className="mt-2 whitespace-pre-line">{r.notes}</p> : null}
      {ukuran.length ? (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-jati-600">
          {ukuran.map((u) => <li key={u} className="angka font-semibold">{u}</li>)}
        </ul>
      ) : null}
      {r.photos.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {r.photos.map((f, i) => {
            const src = alamatBerkas(f.url) ?? alamatBerkas(f.id);
            return src ? (
              <li key={f.id}>
                <a href={src} target="_blank" rel="noreferrer" className="block rounded-md">
                  <img src={src} alt={`Foto ${i + 1} laporan ${label("activity", r.activity).toLowerCase()} (buka ukuran penuh)`} loading="lazy" className="h-24 w-24 rounded-md border border-garis bg-kabut object-cover" />
                </a>
              </li>
            ) : null;
          })}
        </ul>
      ) : null}
      {r.reviewNote ? <p className="mt-3 border-l-4 border-kunyit-500 pl-3 text-sm"><span className="font-semibold">Catatan peninjau:</span> {r.reviewNote}</p> : null}
      {r.recommendation ? <p className="mt-2 border-l-4 border-daun-500 pl-3 text-sm"><span className="font-semibold">Saran perawatan:</span> {r.recommendation}</p> : null}
      {aksi ? <div className="mt-4">{aksi}</div> : null}
    </article>
  );
}

export function DaftarLaporan({ laporan }: { laporan: Report[] }) {
  return (
    <ul className="kartu divide-y divide-garis">
      {laporan.map((r) => <li key={r.id}><IsiLaporan r={r} /></li>)}
    </ul>
  );
}
