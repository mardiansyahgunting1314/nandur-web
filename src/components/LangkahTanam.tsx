const LANGKAH = ["Atur", "Periksa biaya", "Setuju", "Bayar (simulasi)"];

/** Penunjuk langkah alur Tanam: "Langkah 2 dari 4". */
export function LangkahTanam({ kini }: { kini: 1 | 2 | 3 | 4 }) {
  return (
    <div>
      <p className="text-sm font-semibold text-daun-900" role="status">
        Langkah {kini} dari {LANGKAH.length}: {LANGKAH[kini - 1]}
      </p>
      <ol aria-hidden className="mt-2 grid grid-cols-4 gap-1.5">
        {LANGKAH.map((l, i) => (
          <li key={l}>
            <span className={`block h-1.5 rounded-full ${i + 1 < kini ? "bg-daun-500" : i + 1 === kini ? "bg-kunyit-500" : "bg-garis"}`} />
            <span className={`mt-1 hidden text-xs sm:block ${i + 1 === kini ? "font-semibold text-daun-900" : "text-lumut"}`}>{l}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
