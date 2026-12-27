// Catatan kejadian untuk halaman Debug (hanya mode demo). Menyimpan 50 kejadian terakhir di memori
// dan di sessionStorage. Yang dicatat hanya cara, alamat (id disamarkan), status, dan lama jawaban.
// Isi permintaan, kata sandi, token, kode, email, dan nomor identitas tidak pernah dicatat.

export type JenisCatatan = "kirim" | "muat" | "galat" | "sesi";
export interface Catatan {
  waktu: string;
  jenis: string;
  teks: string;
  status?: number;
  ms?: number;
}

const KUNCI = "nandur:catatan";
const MAKS = 50;
const JENIS = new Set<string>(["kirim", "muat", "galat", "sesi"]);
let daftar: Catatan[] | null = null;

function gudang(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Buang apa pun yang bisa berupa data pribadi atau rahasia dari teks catatan. */
export function samarkan(teks: string): string {
  return String(teks)
    .replace(/[?#].*$/, "") // query string bisa memuat email atau kode
    .replace(/[^\s/@]+@[^\s/@]+\.[^\s/@]+/g, ":email")
    .replace(/\b(?:at|rt)_[0-9a-f]+\b/gi, ":token")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id")
    .replace(/[A-Za-z0-9_-]{24,}/g, ":id")
    .replace(/\d{4,}/g, ":angka")
    .replace(/demo/gi, "coba") // istilah yang tampil di layar: "coba", bukan nama jalur internal
    .slice(0, 120);
}

function muat(): Catatan[] {
  if (daftar) return daftar;
  daftar = [];
  try {
    const mentah = gudang()?.getItem(KUNCI);
    const isi: unknown = mentah ? JSON.parse(mentah) : [];
    if (Array.isArray(isi)) {
      for (const c of isi.slice(0, MAKS)) {
        if (c && typeof c === "object" && typeof c.waktu === "string" && typeof c.teks === "string" && JENIS.has(c.jenis)) {
          daftar.push({
            waktu: c.waktu,
            jenis: c.jenis,
            teks: samarkan(c.teks),
            ...(typeof c.status === "number" ? { status: c.status } : {}),
            ...(typeof c.ms === "number" ? { ms: c.ms } : {}),
          });
        }
      }
    }
  } catch {
    daftar = [];
  }
  return daftar;
}

function simpan() {
  try {
    gudang()?.setItem(KUNCI, JSON.stringify(daftar ?? []));
  } catch {
    // Penyimpanan penuh atau ditolak: catatan tetap ada di memori.
  }
}

export function catat(e: { jenis: JenisCatatan; teks: string; status?: number; ms?: number }): void {
  const d = muat();
  d.unshift({
    waktu: new Date().toISOString(),
    jenis: JENIS.has(e.jenis) ? e.jenis : "galat",
    teks: samarkan(e.teks),
    ...(typeof e.status === "number" ? { status: e.status } : {}),
    ...(typeof e.ms === "number" && Number.isFinite(e.ms) ? { ms: Math.round(e.ms) } : {}),
  });
  if (d.length > MAKS) d.length = MAKS;
  simpan();
}

/** Kejadian terbaru lebih dulu. */
export function bacaCatatan(): Catatan[] {
  return muat().map((c) => ({ ...c }));
}

export function hapusCatatan(): void {
  daftar = [];
  simpan();
}
