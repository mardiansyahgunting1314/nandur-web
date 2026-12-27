import { TAHAP, kalimatKemajuan, keadaanTahap, kemajuanDariStatus } from "@/lib/tahap";
import type { InvestmentStatus } from "@/lib/types";

// Lingkar Tahun: satu cincin per tahap (Dana, Tanam, Tumbuh, Panen, Hasil), dari dalam ke luar,
// seperti cincin tahun pada batang kayu. Dipakai HANYA sebagai penanda status di kartu investasi
// dan gambar besar di detail investasi (lihat docs/DESAIN.md).

const WARNA = { selesai: "#2F8560", berjalan: "#E3A92B", belum: "#8A9A90", empulur: "#7A4B2A" };
const JARI = [16, 32, 48, 64, 80];

function hash(teks: string): number {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++) {
    h ^= teks.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function pengacak(benih: number) {
  let a = benih || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cincin tertutup yang sedikit tak beraturan. Mulai dari atas, searah jarum jam. */
function jalurCincin(r: number, fase: number[], goyang: number[]): string {
  const N = 72;
  const titik: string[] = [];
  for (let i = 0; i < N; i++) {
    const t = -Math.PI / 2 + (i * 2 * Math.PI) / N;
    const rr =
      r *
      (1 +
        0.034 * Math.sin(t + fase[0] + goyang[0]) +
        0.03 * Math.sin(2 * t + fase[1] + goyang[1]) +
        0.014 * Math.sin(3 * t + fase[2]));
    titik.push(`${(100 + rr * Math.cos(t)).toFixed(2)} ${(100 + rr * Math.sin(t)).toFixed(2)}`);
  }
  return `M${titik.join("L")}Z`;
}

export function LingkarTahun({
  status,
  progressPct = 0,
  benih = "nandur",
  ukuran = 64,
  denganKeterangan = false,
  className,
}: {
  status: InvestmentStatus;
  progressPct?: number;
  /** Teks apa pun yang tetap (mis. kode investasi) agar bentuk cincin khas dan tidak berubah-ubah. */
  benih?: string;
  ukuran?: number;
  denganKeterangan?: boolean;
  className?: string;
}) {
  const k = kemajuanDariStatus(status, progressPct);
  const acak = pengacak(hash(benih));
  const fase = [acak() * 6.28, acak() * 6.28, acak() * 6.28];
  const skala = 200 / ukuran;
  const tipis = Math.max(1.5, 1.15 * skala);
  const tebal = Math.min(11, Math.max(9, 3 * skala));
  const kalimat = kalimatKemajuan(k);

  const gambar = (
    <svg
      viewBox="0 0 200 200"
      width={ukuran}
      height={ukuran}
      role="img"
      aria-label={`Lingkar Tahun. ${kalimat}`}
      className={denganKeterangan ? "h-auto w-full max-w-[220px] shrink-0" : className}
    >
      <circle cx="100" cy="100" r={Math.max(3.5, 1.6 * skala)} fill={WARNA.empulur} />
      {JARI.map((r, i) => {
        const d = jalurCincin(r, fase, [(acak() - 0.5) * 0.5, (acak() - 0.5) * 0.5]);
        const keadaan = keadaanTahap(k, i);
        if (keadaan === "selesai") {
          return <path key={i} d={d} fill="none" stroke={WARNA.selesai} strokeWidth={tebal} strokeLinejoin="round" />;
        }
        if (keadaan === "berjalan") {
          const isi = Math.round(k.porsi * 1000) / 10;
          return (
            <g key={i}>
              <path d={d} fill="none" stroke={WARNA.belum} strokeWidth={tipis} />
              <path
                d={d}
                fill="none"
                stroke={WARNA.berjalan}
                strokeWidth={tebal}
                pathLength={100}
                strokeDasharray={`${isi} 100`}
                className="cincin-berjalan"
                style={{ ["--panjang" as string]: isi }}
              />
            </g>
          );
        }
        return (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={WARNA.belum}
            strokeWidth={tipis}
            strokeDasharray={k.dibatalkan ? `${3 * skala} ${3 * skala}` : undefined}
          />
        );
      })}
    </svg>
  );

  if (!denganKeterangan) return gambar;

  return (
    <figure className={`flex flex-col items-center gap-6 sm:flex-row sm:items-center md:flex-col lg:flex-row ${className ?? ""}`}>
      {gambar}
      <figcaption className="w-full">
        <p className="eyebrow">Lingkar Tahun</p>
        <p className="mt-1 text-sm text-lumut">Satu cincin untuk tiap tahap, dari tengah ke luar.</p>
        <ol className="mt-3 divide-y divide-garis border-y border-garis">
          {TAHAP.map((nama, i) => {
            const keadaan = k.dibatalkan ? "belum" : keadaanTahap(k, i);
            return (
              <li key={nama} className="flex items-center gap-3 py-2 text-sm">
                <span
                  aria-hidden
                  className="inline-block h-3 w-6 shrink-0 overflow-hidden rounded-full"
                  style={keadaan === "selesai" ? { background: WARNA.selesai } : { boxShadow: `inset 0 0 0 1.5px ${WARNA.belum}` }}
                >
                  {keadaan === "berjalan" ? <span className="block h-full w-3/5" style={{ background: WARNA.berjalan }} /> : null}
                </span>
                <span className="w-5 text-lumut angka">{i + 1}</span>
                <span className={`flex-1 ${keadaan === "berjalan" ? "font-semibold text-daun-900" : ""}`}>{nama}</span>
                <span className={`whitespace-nowrap ${keadaan === "belum" ? "text-lumut" : "font-semibold text-daun-900"}`}>
                  {keadaan === "selesai" ? "Selesai" : keadaan === "berjalan" ? "Sedang berjalan" : "Belum"}
                </span>
              </li>
            );
          })}
        </ol>
      </figcaption>
    </figure>
  );
}
