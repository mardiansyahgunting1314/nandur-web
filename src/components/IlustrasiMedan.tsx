// Ilustrasi pengganti foto: punggung bukit, garis kontur, dan satu bibit.
// Dibentuk dari benih teks sehingga tiap paket/hasil panen punya rupa sendiri yang tetap.

function hash(teks: string): number {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++) {
    h ^= teks.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PALET = {
  daun: { langit: "#DCEBE2", jauh: "#B9D6C5", tengah: "#7FB399", dekat: "#1D5B43", garis: "#12372A", aksen: "#E3A92B" },
  jati: { langit: "#F1E6DC", jauh: "#DCC4AE", tengah: "#B98F6D", dekat: "#7A4B2A", garis: "#3E2513", aksen: "#E3A92B" },
} as const;

function punggung(benih: number, dasar: number, tinggi: number, lebar = 320): string {
  const titik: string[] = [];
  const f1 = 0.008 + ((benih >>> 3) % 7) * 0.0012;
  const f2 = 0.021 + ((benih >>> 7) % 5) * 0.002;
  const p1 = (benih % 628) / 100;
  const p2 = ((benih >>> 11) % 628) / 100;
  for (let x = 0; x <= lebar; x += 8) {
    const y = dasar - tinggi * (0.55 + 0.35 * Math.sin(x * f1 + p1) + 0.1 * Math.sin(x * f2 + p2));
    titik.push(`${x} ${y.toFixed(1)}`);
  }
  return `M0 200L${titik.join("L")}L${lebar} 200Z`;
}

export function IlustrasiMedan({ benih, nada = "daun", className }: { benih: string; nada?: keyof typeof PALET; className?: string }) {
  const h = hash(benih);
  const w = PALET[nada];
  const xBibit = 70 + (h % 180);
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <rect width="320" height="200" fill={w.langit} />
      <circle cx={250 - (h % 160)} cy={46 + ((h >>> 5) % 18)} r="17" fill={w.aksen} />
      <path d={punggung(h, 150, 80)} fill={w.jauh} />
      <path d={punggung(h >>> 4, 178, 70)} fill={w.tengah} />
      <path d={punggung(h >>> 9, 214, 62)} fill={w.dekat} />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={punggung(h >>> 9, 226 + i * 11, 62)}
          fill="none"
          stroke={w.langit}
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
      ))}
      <g transform={`translate(${xBibit} 126)`}>
        <path d="M0 30V6" stroke={w.garis} strokeWidth="3" strokeLinecap="round" />
        <path d="M0 8C0 -6 8 -15 22 -15C22 -1 14 8 0 8Z" fill={w.aksen} />
        <path d="M0 14C0 3 -7 -4 -19 -4C-19 7 -12 14 0 14Z" fill={w.langit} />
      </g>
    </svg>
  );
}
