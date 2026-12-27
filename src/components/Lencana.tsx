import { label, nada, type LabelGroup, type Nada } from "@/lib/labels";

const GAYA: Record<Nada, { kotak: string; titik: string }> = {
  baik: { kotak: "bg-daun-100 text-daun-900", titik: "bg-daun-500" },
  jalan: { kotak: "bg-kunyit-100 text-daun-900", titik: "bg-kunyit-500" },
  netral: { kotak: "bg-kabut text-tinta ring-1 ring-inset ring-garis", titik: "bg-lumut" },
  bahaya: { kotak: "bg-bahaya-100 text-bahaya", titik: "bg-bahaya" },
};

/** Status selalu tampil sebagai warna + kata. */
export function Lencana({ kelompok, kode, teks, nada: paksa }: { kelompok?: LabelGroup; kode?: string | null; teks?: string; nada?: Nada }) {
  const n = paksa ?? (kelompok ? nada(kelompok, kode) : "netral");
  const g = GAYA[n];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${g.kotak}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${g.titik}`} />
      {teks ?? (kelompok ? label(kelompok, kode) : "")}
    </span>
  );
}
