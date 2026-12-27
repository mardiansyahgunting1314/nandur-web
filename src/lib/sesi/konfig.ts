// Pengaturan sesi. Token hanya hidup di cookie httpOnly; tidak pernah dikirim ke JavaScript peramban.

export const COOKIE_AKSES = "nandur_at";
export const COOKIE_SEGAR = "nandur_rt";
/** Petunjuk peran untuk pengalihan cepat di proxy. Bukan dasar hak akses: halaman dan API tetap memeriksa sendiri. */
export const COOKIE_PERAN = "nandur_peran";
/** Penanda singkat agar pembaruan paksa tidak berputar tanpa henti. */
export const COOKIE_COBA = "nandur_rf";

/** Token akses API berlaku 15 menit. Cookie dibuat lebih pendek supaya hilangnya cookie berarti "perlu diperbarui". */
export const UMUR_AKSES_DETIK = Number(process.env.NANDUR_ACCESS_COOKIE_MAX_AGE ?? 13 * 60);
export const UMUR_SEGAR_DETIK = 30 * 24 * 60 * 60;

export const HEADER_JALUR = "x-nandur-jalur";
export const HEADER_CSRF = "x-nandur-csrf";

export function alamatApi(): string {
  return (process.env.NANDUR_API_URL ?? "http://localhost:4000/v1").replace(/\/+$/, "");
}

/** Akun demo hanya tampil di luar produksi, kecuali dinyalakan dengan sengaja. */
export function demoAktif(): boolean {
  const bendera = process.env.NANDUR_DEMO_ACCOUNTS;
  if (bendera === "true") return true;
  if (bendera === "false") return false;
  return process.env.NODE_ENV !== "production";
}

export function cookieAman(protokol: string | null | undefined): boolean {
  const paksa = process.env.COOKIE_SECURE;
  if (paksa === "true") return true;
  if (paksa === "false") return false;
  return (protokol ?? "").replace(":", "") === "https";
}

export function opsiCookie(aman: boolean, umurDetik: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: aman,
    path: "/",
    maxAge: umurDetik,
  };
}
