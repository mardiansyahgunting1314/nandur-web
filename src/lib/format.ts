// Pemformatan tampilan. Tidak ada perhitungan harga di sini: angka uang selalu berasal dari server.

const ZONA_WAKTU = "Asia/Jakarta";

function pisahRibuan(n: number): string {
  return Math.abs(Math.trunc(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** `Rp1.250.000`. Uang adalah bilangan bulat rupiah. Nilai bukan angka menghasilkan tanda pisah. */
export function rupiah(nilai: number | null | undefined): string {
  if (typeof nilai !== "number" || !Number.isFinite(nilai)) return "–";
  const bulat = Math.round(nilai);
  return `${bulat < 0 ? "−" : ""}Rp${pisahRibuan(bulat)}`;
}

/** Rentang proyeksi: selalu dua angka, tidak pernah satu angka. */
export function rentangRupiah(rendah: number, tinggi: number): string {
  return `${rupiah(rendah)} – ${rupiah(tinggi)}`;
}

/** Angka biasa dengan pemisah ribuan titik dan desimal koma. */
export function angka(nilai: number | null | undefined, desimalMaks = 0): string {
  if (typeof nilai !== "number" || !Number.isFinite(nilai)) return "–";
  const faktor = 10 ** desimalMaks;
  const dibulatkan = Math.round(nilai * faktor) / faktor;
  const [bulat, pecahan] = Math.abs(dibulatkan).toString().split(".");
  const tanda = dibulatkan < 0 ? "−" : "";
  return `${tanda}${pisahRibuan(Number(bulat))}${pecahan ? `,${pecahan}` : ""}`;
}

export function hektare(nilai: number | null | undefined): string {
  return typeof nilai === "number" ? `${angka(nilai, 2)} ha` : "–";
}

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function bagianTanggal(iso: string): { h: number; b: number; t: number; jam: string } | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA_WAKTU,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const ambil = (jenis: string) => f.find((p) => p.type === jenis)?.value ?? "";
  return {
    h: Number(ambil("day")),
    b: Number(ambil("month")),
    t: Number(ambil("year")),
    jam: `${ambil("hour")}.${ambil("minute")}`,
  };
}

/** `5 Maret 2026` (WIB). */
export function tanggal(iso: string | null | undefined): string {
  if (!iso) return "–";
  const p = bagianTanggal(iso);
  return p ? `${p.h} ${BULAN[p.b - 1]} ${p.t}` : "–";
}

/** `5 Maret 2026, 14.30 WIB`. */
export function tanggalJam(iso: string | null | undefined): string {
  if (!iso) return "–";
  const p = bagianTanggal(iso);
  return p ? `${p.h} ${BULAN[p.b - 1]} ${p.t}, ${p.jam} WIB` : "–";
}

/** `18 bulan` atau `5 tahun` atau `2 tahun 6 bulan`. */
export function lamaBulan(bulan: number): string {
  if (!Number.isFinite(bulan) || bulan <= 0) return "–";
  const t = Math.floor(bulan / 12);
  const b = bulan % 12;
  if (t === 0) return `${b} bulan`;
  if (b === 0) return `${t} tahun`;
  return `${t} tahun ${b} bulan`;
}

/** `3x3` -> `3 × 3 m`. */
export function jarakTanam(kode: string): string {
  const m = /^(\d+(?:[.,]\d+)?)\s*[xX×]\s*(\d+(?:[.,]\d+)?)$/.exec(kode.trim());
  return m ? `${m[1]} × ${m[2]} m` : kode;
}

export function rentang(min: number, maks: number, satuan: string): string {
  return min === maks ? `${angka(min, 1)} ${satuan}` : `${angka(min, 1)}–${angka(maks, 1)} ${satuan}`;
}
