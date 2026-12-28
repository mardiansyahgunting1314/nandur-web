import type { Role } from "./types";

/**
 * Hanya jalur lokal yang aman untuk pengalihan setelah masuk.
 * Menolak URL mutlak, `//host`, garis miring terbalik, karakter kendali, dan rute API.
 */
export function jalurAman(next: unknown, cadangan = "/"): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 512) return cadangan;
  if (!next.startsWith("/") || next.startsWith("//")) return cadangan;
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return cadangan;
  let terurai: string;
  try {
    terurai = decodeURIComponent(next);
  } catch {
    return cadangan;
  }
  if (terurai.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(terurai)) return cadangan;
  let url: URL;
  try {
    url = new URL(next, "http://nandur.invalid");
  } catch {
    return cadangan;
  }
  if (url.origin !== "http://nandur.invalid") return cadangan;
  const jalur = url.pathname;
  if (jalur.startsWith("//") || jalur.startsWith("/api/") || jalur === "/api" || jalur.startsWith("/_next") || jalur.startsWith("/sesi/")) {
    return cadangan;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function berandaPeran(role: Role): string {
  switch (role) {
    case "INVESTOR":
      return "/penanam";
    case "BUYER":
      return "/pembeli/pesanan";
    case "ADMIN":
      return "/admin";
    case "FARMER":
      return "/petani";
    case "MONITOR":
      return "/monitoring";
  }
}

const AWALAN_PERAN: Record<Role, string> = {
  INVESTOR: "/penanam",
  BUYER: "/pembeli",
  ADMIN: "/admin",
  FARMER: "/petani",
  MONITOR: "/monitoring",
};

/** Tujuan setelah masuk: `next` hanya dipakai bila aman dan bukan area peran lain. */
export function tujuanSetelahMasuk(role: Role, next: unknown): string {
  const beranda = berandaPeran(role);
  const aman = jalurAman(next, beranda);
  const jalur = aman.split(/[?#]/)[0];
  for (const [peran, a] of Object.entries(AWALAN_PERAN) as [Role, string][]) {
    if (peran !== role && (jalur === a || jalur.startsWith(`${a}/`))) return beranda;
  }
  if (jalur === "/" || jalur === "/masuk" || jalur === "/daftar") return beranda;
  return aman;
}
