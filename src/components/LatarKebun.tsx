// Latar "Kebun pagi" (docs/DESAIN.md, "Kaca"): langit kabut, matahari kunyit (digambar CSS di .latar-kebun),
// dan lapis-lapis bukit dengan pohon yang berpijak di punggung bukit. Gambar vektor buatan sendiri.
// Warna di sini dipakai tests/unit/kontras.test.ts sebagai "bagian latar paling buruk".
export const WARNA_LATAR = {
  langit: ["#d3e7de", "#e6eedd", "#f1efd9"],
  matahari: "#e3a92b",
  bukit: ["#dcebe2", "#a9cfbb", "#2f8560", "#1d5b43"],
  tajuk: ["#2f8560", "#1d5b43", "#12372a"],
  batang: "#7a4b2a",
} as const;

const L = 1440;
const T = 560;

type Bukit = { dasar: number; a: number; w: number; p: number; a2: number; w2: number };
const BUKIT: Bukit[] = [
  { dasar: 150, a: 26, w: 310, p: 0.4, a2: 10, w2: 120 },
  { dasar: 235, a: 38, w: 260, p: 2.1, a2: 12, w2: 97 },
  { dasar: 330, a: 34, w: 230, p: 4.0, a2: 9, w2: 83 },
  { dasar: 440, a: 30, w: 290, p: 1.2, a2: 8, w2: 110 },
];

const tinggi = (b: Bukit, x: number) => b.dasar + b.a * Math.sin(x / b.w + b.p) + b.a2 * Math.sin(x / b.w2 + b.p * 1.7);

function jalur(b: Bukit): string {
  let d = `M0 ${T}V${tinggi(b, 0).toFixed(1)}`;
  for (let x = 24; x <= L; x += 24) d += `L${x} ${tinggi(b, x).toFixed(1)}`;
  return `${d}V${T}Z`;
}

// Pohon: [lapis bukit, x, ukuran]. Pangkal batang selalu tepat di punggung bukitnya.
const POHON: [number, number, number][] = [
  [2, 120, 1.15], [2, 205, 0.8], [2, 560, 0.7], [2, 640, 1.0], [2, 1010, 0.85], [2, 1330, 1.2], [2, 1395, 0.8],
  [3, 330, 1.0], [3, 420, 0.7], [3, 790, 1.1], [3, 870, 0.75], [3, 1180, 0.95],
];

function Pohon({ lapis, x, s }: { lapis: number; x: number; s: number }) {
  const y = tinggi(BUKIT[lapis], x) + 3; // sedikit tertanam di tanah
  const t = WARNA_LATAR.tajuk;
  return (
    <g className="pohon" transform={`translate(${x} ${y.toFixed(1)}) scale(${s})`}>
      <rect x={-3.5} y={-46} width={7} height={48} rx={2} fill={WARNA_LATAR.batang} />
      <circle cx={-16} cy={-52} r={20} fill={t[0]} />
      <circle cx={15} cy={-50} r={22} fill={t[2]} />
      <circle cx={0} cy={-74} r={27} fill={t[1]} />
    </g>
  );
}

export function LatarKebun() {
  return (
    <div className="latar-kebun" aria-hidden="true">
      <svg viewBox={`0 0 ${L} ${T}`} preserveAspectRatio="xMidYMax slice" focusable="false">
        {BUKIT.map((b, i) => (
          <g key={i}>
            <path d={jalur(b)} fill={WARNA_LATAR.bukit[i]} />
            {POHON.filter((p) => p[0] === i).map(([lapis, x, s]) => (
              <Pohon key={x} lapis={lapis} x={x} s={s} />
            ))}
          </g>
        ))}
      </svg>
      <div className="latar-selubung" />
    </div>
  );
}
