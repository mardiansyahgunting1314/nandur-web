import { NextResponse, type NextRequest } from "next/server";
import {
  COOKIE_AKSES,
  COOKIE_COBA,
  COOKIE_PERAN,
  COOKIE_SEGAR,
  HEADER_JALUR,
  UMUR_AKSES_DETIK,
  UMUR_SEGAR_DETIK,
  alamatApi,
  cookieAman,
  opsiCookie,
} from "@/lib/sesi/konfig";
import { buatPembaru, pemanggilApi, type HasilPerbarui } from "@/lib/sesi/perbarui";
import { berandaPeran, jalurAman } from "@/lib/redirect";
import type { Role } from "@/lib/types";

// Semua pembaruan token terjadi di sini, di satu tempat, supaya penguncian single-flight berlaku
// untuk halaman maupun route handler.
type Pembaru = (rt: string) => Promise<HasilPerbarui>;
const g = globalThis as unknown as { __nandurPembaru?: Pembaru };
function pembaru(): Pembaru {
  g.__nandurPembaru ??= buatPembaru({ panggil: pemanggilApi(alamatApi()) });
  return g.__nandurPembaru;
}

const AREA_TERTUTUP = ["/penanam", "/pembeli", "/admin", "/petani", "/notifikasi", "/lahan", "/akun", "/monitoring"];
const AREA_PERAN: Record<string, Role> = { "/penanam": "INVESTOR", "/pembeli": "BUYER", "/admin": "ADMIN", "/petani": "FARMER", "/monitoring": "MONITOR" };
const PERAN_SAH = new Set<string>(["INVESTOR", "BUYER", "ADMIN", "FARMER", "MONITOR"]);
const tertutup = (jalur: string) => AREA_TERTUTUP.some((a) => jalur === a || jalur.startsWith(`${a}/`));

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const aman = cookieAman(req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol);
  const rt = req.cookies.get(COOKIE_SEGAR)?.value;
  const at = req.cookies.get(COOKIE_AKSES)?.value;
  const paksa = pathname === "/sesi/perbarui";
  const ituApi = pathname.startsWith("/api/");

  let baru: { accessToken: string; refreshToken: string } | null = null;
  let hapus = false;

  if (rt && (!at || paksa)) {
    const sudahCoba = paksa && req.cookies.has(COOKIE_COBA);
    const hasil: HasilPerbarui = sudahCoba ? { ok: false, alasan: "ditolak" } : await pembaru()(rt);
    if (hasil.ok) baru = hasil;
    else if (hasil.alasan === "ditolak") hapus = true;
  } else if (!rt && at) {
    // Token akses tanpa pasangan: biarkan habis sendiri.
  }

  const pasang = (res: NextResponse) => {
    if (baru) {
      res.cookies.set(COOKIE_AKSES, baru.accessToken, opsiCookie(aman, UMUR_AKSES_DETIK));
      res.cookies.set(COOKIE_SEGAR, baru.refreshToken, opsiCookie(aman, UMUR_SEGAR_DETIK));
    }
    if (hapus) {
      res.cookies.delete(COOKIE_AKSES);
      res.cookies.delete(COOKIE_SEGAR);
      res.cookies.delete(COOKIE_PERAN);
    }
    return res;
  };

  if (paksa) {
    const next = jalurAman(req.nextUrl.searchParams.get("next"), "/");
    const tujuan = req.nextUrl.clone();
    tujuan.search = "";
    if (baru) {
      const u = new URL(next, req.nextUrl.origin);
      tujuan.pathname = u.pathname;
      tujuan.search = u.search;
      const res = pasang(NextResponse.redirect(tujuan, 303));
      res.cookies.set(COOKIE_COBA, "1", { ...opsiCookie(aman, 15), path: "/sesi" });
      return res;
    }
    tujuan.pathname = "/masuk";
    tujuan.searchParams.set("next", next);
    if (!rt || hapus) tujuan.searchParams.set("sebab", "sesi-habis");
    else tujuan.searchParams.set("sebab", "gangguan");
    return pasang(NextResponse.redirect(tujuan, 303));
  }

  const masihMasuk = Boolean(baru) || (Boolean(rt) && !hapus);
  if (!ituApi && tertutup(pathname) && !masihMasuk) {
    const tujuan = req.nextUrl.clone();
    tujuan.pathname = "/masuk";
    tujuan.search = "";
    tujuan.searchParams.set("next", `${pathname}${search}`);
    if (hapus) tujuan.searchParams.set("sebab", "sesi-habis");
    return pasang(NextResponse.redirect(tujuan, 303));
  }

  // Pengalihan cepat bila membuka area peran lain. Penjaga yang berwenang tetap wajibPeran() di tiap halaman.
  const peran = req.cookies.get(COOKIE_PERAN)?.value;
  if (!ituApi && peran && PERAN_SAH.has(peran)) {
    const area = Object.keys(AREA_PERAN).find((a) => pathname === a || pathname.startsWith(`${a}/`));
    if (area && AREA_PERAN[area] !== peran) {
      const tujuan = req.nextUrl.clone();
      tujuan.pathname = berandaPeran(peran as Role);
      tujuan.search = "";
      return pasang(NextResponse.redirect(tujuan, 303));
    }
  }

  // Teruskan cookie terbaru ke halaman dan route handler pada permintaan yang sama.
  const headers = new Headers(req.headers);
  headers.set(HEADER_JALUR, `${pathname}${search}`);
  if (baru || hapus) {
    const sisa = req.cookies
      .getAll()
      .filter((c) => c.name !== COOKIE_AKSES && c.name !== COOKIE_SEGAR)
      .map((c) => `${c.name}=${encodeURIComponent(c.value)}`);
    if (baru) {
      sisa.push(`${COOKIE_AKSES}=${encodeURIComponent(baru.accessToken)}`);
      sisa.push(`${COOKIE_SEGAR}=${encodeURIComponent(baru.refreshToken)}`);
    }
    if (sisa.length) headers.set("cookie", sisa.join("; "));
    else headers.delete("cookie");
  }
  return pasang(NextResponse.next({ request: { headers } }));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|logo/|icon|apple-icon|favicon|robots.txt|.*\\.(?:svg|png|jpg|jpeg|webp|ico|woff2?)$).*)"],
};
