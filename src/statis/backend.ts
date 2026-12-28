// Backend demo yang berjalan di peramban. Logikanya sama dengan server tiruan untuk tes (src/tiruan/inti.mjs),
// hanya penyimpanannya yang berbeda: keadaan disimpan di localStorage peramban ini saja.
// Ini bukan autentikasi sungguhan dan tidak ada data yang dikirim ke mana pun.
import { buatBackend, VERSI_KEADAAN, type BackendTiruan as Backend, type JawabanTiruan as Jawaban } from "@/tiruan/inti.mjs";
import { aturPencariBerkas } from "@/lib/media";
import type { User } from "@/lib/types";

const KUNCI_KEADAAN = "nandur-demo:keadaan";
const KUNCI_SESI = "nandur-demo:sesi";
/** Naikkan bila bentuk simpanan berubah; simpanan versi lama dibuang dan demo mulai dari awal. */
const VERSI_SIMPAN = 1;
/** Data contoh berubah: layar yang sedang tampil memuat ulang datanya. */
export const PERISTIWA_SEGAR = "nandur:segar";
/** Sesi demo berubah (masuk, keluar, ganti peran): kepala halaman membaca ulang pengguna. */
export const PERISTIWA_SESI = "nandur:sesi";
const SEPULUH_TAHUN = 10 * 365 * 24 * 3600;

type Sesi = { akses: string; segar: string };
type Simpanan = { versi: number; inti: number; keadaan: unknown };

let backend: Backend | null = null;
let sesiKini: Sesi | null = null;
let bisaSimpan = true;
const alamatBerkasTersimpan = new Map<string, string>();

function gudang(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Cadangan untuk tab ini bila localStorage penuh (kuotanya dipakai bersama situs lain di alamat yang sama). */
function cadangan(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function baca<T>(kunci: string): T | null {
  try {
    const mentah = cadangan()?.getItem(kunci) ?? gudang()?.getItem(kunci);
    return mentah ? (JSON.parse(mentah) as T) : null;
  } catch {
    return null;
  }
}

function tulisKe(g: Storage | null, kunci: string, teks: string | null): boolean {
  try {
    if (!g) return false;
    if (teks === null) g.removeItem(kunci);
    else g.setItem(kunci, teks);
    return true;
  } catch {
    return false;
  }
}

function tulis(kunci: string, nilai: unknown): boolean {
  const teks = nilai === null ? null : JSON.stringify(nilai);
  const utama = tulisKe(gudang(), kunci, teks);
  // Cadangan lama selalu dibuang bila yang utama berhasil, supaya tidak menutupi data terbaru.
  if (utama) {
    tulisKe(cadangan(), kunci, null);
    return true;
  }
  return tulisKe(cadangan(), kunci, teks);
}

function muat(): Backend {
  const s = baca<Simpanan>(KUNCI_KEADAAN);
  const cocok = s && typeof s === "object" && s.versi === VERSI_SIMPAN && s.inti === VERSI_KEADAAN;
  const b = buatBackend({
    dasarBerkas: "/v1",
    ttlAksesDetik: SEPULUH_TAHUN,
    modeDemo: true,
    modeBayar: "simulated",
    keadaan: cocok ? (s.keadaan as Record<string, unknown>) : null,
  });
  const sesi = baca<Sesi>(KUNCI_SESI);
  sesiKini = sesi && typeof sesi.akses === "string" && typeof sesi.segar === "string" ? sesi : null;
  return b;
}

function inti(): Backend {
  if (!backend) {
    backend = muat();
    aturPencariBerkas(cariBerkas);
    if (typeof window !== "undefined") {
      // Tab lain mengubah data demo: ikuti, supaya dua tab tidak saling menimpa.
      window.addEventListener("storage", (e) => {
        if (e.key !== null && e.key !== KUNCI_KEADAAN && e.key !== KUNCI_SESI) return;
        backend = muat();
        alamatBerkasTersimpan.clear();
        kabari();
      });
    }
  }
  return backend;
}

function simpan() {
  if (!backend) return;
  bisaSimpan = tulis(KUNCI_KEADAAN, { versi: VERSI_SIMPAN, inti: VERSI_KEADAAN, keadaan: backend.ekspor() } satisfies Simpanan);
}

function kabari(peristiwa = PERISTIWA_SEGAR) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PERISTIWA_SESI));
  if (peristiwa === PERISTIWA_SEGAR) window.dispatchEvent(new Event(PERISTIWA_SEGAR));
}

function aturSesi(s: Sesi | null) {
  sesiKini = s;
  tulis(KUNCI_SESI, s);
  alamatBerkasTersimpan.clear();
}

function cariBerkas(id: string): string | null {
  const kunci = `${sesiKini?.akses ?? ""}:${id}`;
  const ada = alamatBerkasTersimpan.get(kunci);
  if (ada) return ada;
  const b = inti().berkasPublik(id, sesiKini?.akses ?? null);
  if (!b) return null;
  try {
    const salinan = new Uint8Array(b.bytes);
    const url = URL.createObjectURL(new Blob([salinan.buffer as ArrayBuffer], { type: b.jenis }));
    alamatBerkasTersimpan.set(kunci, url);
    return url;
  } catch {
    return null;
  }
}

export type Permintaan = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  query?: Record<string, string | number | undefined | null>;
  body?: unknown;
  /** false: jangan sertakan sesi. */
  denganSesi?: boolean;
};

/** Satu panggilan ke backend demo. Tidak pernah melempar dan tidak pernah memakai jaringan. */
export function panggil(jalur: string, p: Permintaan = {}): Jawaban {
  const b = inti();
  const query: Record<string, string> = {};
  for (const [k, v] of Object.entries(p.query ?? {})) {
    if (v !== undefined && v !== null && v !== "") query[k] = String(v);
  }
  const method = p.method ?? "GET";
  const r = b.tangani({
    method,
    jalur,
    query,
    token: p.denganSesi === false ? null : (sesiKini?.akses ?? null),
    body: p.body,
    agen: typeof navigator === "undefined" ? undefined : navigator.userAgent,
  });
  if (method !== "GET") simpan();
  return r;
}

/** Unggah berkas ke penyimpanan demo di peramban. Bila penyimpanan penuh, unggahan dibatalkan lewat jawaban gagal. */
export function unggahBerkas(bytes: Uint8Array, nama: string, visibility: string): Jawaban {
  const b = inti();
  const r = b.tangani({ method: "POST", jalur: "/uploads", token: sesiKini?.akses ?? null, berkas: { bytes, nama, visibility } });
  if (r.status < 300) {
    simpan();
    if (!bisaSimpan && gudang() !== null) {
      // Kuota penyimpanan peramban habis: jangan biarkan berkas hanya ada di memori lalu hilang diam-diam.
      return { status: 400, body: { error: { code: "VALIDATION_ERROR", message: "Penyimpanan di peramban ini penuh. Mulai ulang data contoh dari halaman Diagnostik, lalu coba lagi.", details: { file: "Penyimpanan penuh." } } } };
    }
  }
  return r;
}

type HasilAuth = { accessToken: string; refreshToken: string; user: User };

/** Masuk atau ganti peran: jawaban berisi token baru yang disimpan sebagai sesi demo. */
export function bukaSesi(jalur: string, body: unknown, denganSesi = false): Jawaban {
  const r = panggil(jalur, { method: "POST", body, denganSesi });
  const data = (r.body as { data?: HasilAuth } | undefined)?.data;
  if (r.status < 300 && data?.accessToken) {
    aturSesi({ akses: data.accessToken, segar: data.refreshToken });
    kabari(PERISTIWA_SESI);
  }
  return r;
}

/** Refresh token sesi demo ini, untuk ganti kata sandi tanpa ikut keluar. */
export function tokenSegarKini(): string | null {
  inti();
  return sesiKini?.segar ?? null;
}

export function tutupSesi() {
  if (sesiKini) panggil("/auth/logout", { method: "POST", body: { refreshToken: sesiKini.segar } });
  aturSesi(null);
  kabari(PERISTIWA_SESI);
}

export function sesiHabis() {
  aturSesi(null);
  kabari(PERISTIWA_SESI);
}

export function penggunaKini(): User | null {
  inti();
  if (!sesiKini) return null;
  const r = panggil("/me");
  if (r.status === 200) return (r.body as { data: User }).data;
  if (r.status === 401) {
    // Tab lain mungkin baru saja masuk: jangan menghapus sesi barunya.
    const tersimpan = baca<Sesi>(KUNCI_SESI);
    if (tersimpan && tersimpan.akses !== sesiKini?.akses) {
      backend = muat();
      const ulang = panggil("/me");
      if (ulang.status === 200) return (ulang.body as { data: User }).data;
    }
    aturSesi(null);
  }
  return null;
}

/** "Mulai ulang demo": semua perubahan dibuang, data contoh kembali ke awal, sesi ditutup. */
export function mulaiUlang() {
  inti().atur();
  aturSesi(null);
  simpan();
  kabari(PERISTIWA_SESI);
}

/** false bila peramban menolak penyimpanan (mode pribadi tertentu); demo tetap jalan sampai halaman dimuat ulang. */
export function penyimpananAktif(): boolean {
  inti();
  return bisaSimpan && gudang() !== null;
}
