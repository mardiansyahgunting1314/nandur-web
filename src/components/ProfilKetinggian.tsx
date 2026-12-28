import Link from "@/components/Taut";
import { angka } from "@/lib/format";
import { label } from "@/lib/labels";
import type { Species } from "@/lib/types";

/** Jenis pohon pada rentang ketinggian tempat tumbuhnya (mdpl). Data dari GET /species. */
export function ProfilKetinggian({ jenis }: { jenis: Species[] }) {
  const urut = [...jenis].sort((a, b) => a.elevationMin - b.elevationMin || a.elevationMax - b.elevationMax).slice(0, 12);
  const puncak = Math.max(500, Math.ceil(Math.max(...urut.map((s) => s.elevationMax)) / 500) * 500);
  const garis = Array.from({ length: puncak / 500 + 1 }, (_, i) => i * 500);
  const adaKayu = urut.some((s) => s.category === "KAYU");
  const adaMulti = urut.some((s) => s.category === "MULTIGUNA");
  return (
    <figure className="kartu p-4 sm:p-5">
      <figcaption>
        <p className="font-display text-lg font-semibold text-daun-900">Tiap pohon punya ketinggiannya</p>
        <p className="mt-1 text-sm text-lumut">
          Rentang ketinggian tempat tumbuh, dalam meter di atas permukaan laut (mdpl).
        </p>
      </figcaption>
      <ul className="relative mt-4 space-y-2">
        {urut.map((s) => {
          const kiri = (s.elevationMin / puncak) * 100;
          const lebar = Math.max(3, ((s.elevationMax - s.elevationMin) / puncak) * 100);
          return (
            <li key={s.id} className="grid grid-cols-[6.25rem_1fr] items-center gap-3 sm:grid-cols-[8rem_1fr]">
              <Link href={`/pohon/${s.slug}`} className="tautan truncate text-sm">
                {s.name}
              </Link>
              <div className="relative h-7 rounded-sm bg-kabut">
                {garis.slice(1, -1).map((g) => (
                  <span key={g} aria-hidden className="absolute inset-y-0 w-px bg-garis" style={{ left: `${(g / puncak) * 100}%` }} />
                ))}
                <span
                  className={`absolute inset-y-1 rounded-sm ${s.category === "KAYU" ? "bg-jati-600" : "bg-daun-500"}`}
                  style={{ left: `${kiri}%`, width: `${Math.min(lebar, 100 - kiri)}%` }}
                />
                <span className="sr-only">
                  {label("category", s.category)}, {angka(s.elevationMin)} sampai {angka(s.elevationMax)} mdpl
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="mt-1 grid grid-cols-[6.25rem_1fr] gap-3 sm:grid-cols-[8rem_1fr]">
        <span />
        <div className="relative h-5 text-xs text-lumut angka">
          {garis.map((g, i) => (
            <span
              key={g}
              className={`absolute top-0 ${garis.length > 4 && i % 2 === 1 ? "hidden sm:inline" : ""}`}
              style={{
                left: `${(g / puncak) * 100}%`,
                transform: i === 0 ? "none" : i === garis.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
              }}
            >
              {angka(g)}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-garis pt-3 text-xs text-lumut">
        {adaMulti ? (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-5 rounded-sm bg-daun-500" /> Multiguna (buah, daun, getah)
          </span>
        ) : null}
        {adaKayu ? (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-5 rounded-sm bg-jati-600" /> Kayu
          </span>
        ) : null}
      </p>
    </figure>
  );
}
