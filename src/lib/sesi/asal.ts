import { HEADER_CSRF } from "./konfig";

type PembacaHeader = { get(nama: string): string | null };

/**
 * Perlindungan lintas situs untuk route handler yang mengubah data.
 * Lolos hanya bila: ada header khusus (tidak bisa dikirim formulir lintas situs tanpa preflight CORS)
 * DAN asal permintaan sama dengan host aplikasi.
 */
export function permintaanSeasal(headers: PembacaHeader): boolean {
  if (headers.get(HEADER_CSRF) !== "1") return false;
  const situs = headers.get("sec-fetch-site");
  if (situs && situs !== "same-origin") return false;
  const asal = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (asal) {
    if (!host) return false;
    try {
      return new URL(asal).host === host;
    } catch {
      return false;
    }
  }
  // Tanpa Origin: hanya percaya bila peramban menyatakan same-origin.
  return situs === "same-origin";
}
