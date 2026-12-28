import { jalurAman } from "./redirect";
import type { Role } from "./types";

const ID = "([0-9a-fA-F-]{8,64})";

/**
 * Tautan notifikasi dari API berupa jalur ringkas (`/investments/<id>`, `/orders/<id>`, ...).
 * Dipetakan ke layar web sesuai peran. Jalur yang tidak punya layar menghasilkan teks kosong.
 */
export function tautanKabar(link: string | null | undefined, peran: Role): string {
  if (!link) return "";
  const aman = jalurAman(link, "");
  if (!aman) return "";
  const cocok = (pola: string) => new RegExp(`^/${pola}/${ID}$`).exec(aman);
  let m: RegExpExecArray | null;
  if ((m = cocok("investments"))) {
    return peran === "INVESTOR" ? `/penanam/investasi/${m[1]}` : peran === "ADMIN" ? "/admin/investasi" : "";
  }
  if (cocok("reports")) return peran === "ADMIN" ? "/admin/laporan" : "";
  if (cocok("orders")) return peran === "BUYER" ? "/pembeli/pesanan" : peran === "FARMER" ? "/petani" : peran === "ADMIN" ? "/admin/pesanan" : "";
  if (cocok("lands")) return peran === "ADMIN" ? "/admin/lahan" : peran === "BUYER" ? "" : "/lahan";
  if ((m = cocok("packages"))) return `/paket/${m[1]}`;
  // Jalur web langsung hanya diterima bila memang milik area peran ini atau halaman publik.
  const area: Record<Role, string> = { INVESTOR: "/penanam", BUYER: "/pembeli", ADMIN: "/admin", FARMER: "/petani", MONITOR: "/monitoring" };
  if (aman === area[peran] || aman.startsWith(`${area[peran]}/`)) return aman;
  if (/^\/(paket|pasar|pohon|panduan)(\/|$)/.test(aman)) return aman;
  if (aman === "/akun") return aman;
  if (aman === "/lahan" && (peran === "INVESTOR" || peran === "FARMER")) return aman;
  return "";
}
