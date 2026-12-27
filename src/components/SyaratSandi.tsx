/** Syarat kata sandi. Dipakai di Daftar, Lupa kata sandi, dan Ganti kata sandi supaya aturannya satu. */
const SYARAT: { teks: string; uji: (s: string) => boolean }[] = [
  { teks: "Minimal 8 karakter", uji: (s) => s.length >= 8 },
  { teks: "Ada huruf", uji: (s) => /[A-Za-z]/.test(s) },
  { teks: "Ada angka", uji: (s) => /\d/.test(s) },
];

export function sandiLayak(nilai: string): boolean {
  return SYARAT.every((s) => s.uji(nilai));
}

/** Daftar syarat yang tercentang begitu terpenuhi. Status dibaca pembaca layar lewat teks, bukan warna saja. */
export function SyaratSandi({ nilai, id }: { nilai: string; id?: string }) {
  return (
    <ul id={id} className="mt-2 space-y-1 text-xs" aria-label="Syarat kata sandi">
      {SYARAT.map((s) => {
        const ok = s.uji(nilai);
        return (
          <li key={s.teks} className={`flex items-center gap-2 ${ok ? "font-semibold text-daun-700" : "text-lumut"}`}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="shrink-0">
              <circle cx="8" cy="8" r="7" fill={ok ? "#1d5b43" : "none"} stroke={ok ? "#1d5b43" : "#55655c"} strokeWidth="1.5" />
              {ok ? <path d="M4.6 8.3l2.2 2.2 4.6-4.9" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /> : null}
            </svg>
            <span>
              {s.teks}
              <span className="sr-only">{ok ? " (terpenuhi)" : " (belum terpenuhi)"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
