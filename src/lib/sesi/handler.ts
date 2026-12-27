import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { GalatApi, panggilApi } from "../api.server";
import { tujuanSetelahMasuk } from "../redirect";
import type { User } from "../types";
import { permintaanSeasal } from "./asal";
import {
  COOKIE_AKSES,
  COOKIE_PERAN,
  COOKIE_SEGAR,
  UMUR_AKSES_DETIK,
  UMUR_SEGAR_DETIK,
  cookieAman,
  opsiCookie,
} from "./konfig";

export interface HasilAuth {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export function galatJson(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, details } }, { status });
}

export function tolakLintasSitus() {
  return galatJson(403, "FORBIDDEN", "Permintaan ditolak karena tidak berasal dari halaman NANDUR. Muat ulang halaman, lalu coba lagi.");
}

export function dariGalat(e: unknown) {
  if (e instanceof GalatApi) return galatJson(e.status, e.code, e.message, e.details);
  return galatJson(500, "TIDAK_DIKENAL", "Terjadi gangguan. Coba lagi sebentar lagi.");
}

export function amanDari(req: NextRequest): boolean {
  return cookieAman(req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol);
}

export function pasangSesi(res: NextResponse, req: NextRequest, t: HasilAuth) {
  const aman = amanDari(req);
  res.cookies.set(COOKIE_AKSES, t.accessToken, opsiCookie(aman, UMUR_AKSES_DETIK));
  res.cookies.set(COOKIE_SEGAR, t.refreshToken, opsiCookie(aman, UMUR_SEGAR_DETIK));
  res.cookies.set(COOKIE_PERAN, t.user.role, opsiCookie(aman, UMUR_SEGAR_DETIK));
  return res;
}

export function hapusSesi(res: NextResponse) {
  res.cookies.delete(COOKIE_AKSES);
  res.cookies.delete(COOKIE_SEGAR);
  res.cookies.delete(COOKIE_PERAN);
  return res;
}

export async function bacaJson(req: NextRequest): Promise<Record<string, unknown>> {
  const badan = await req.json().catch(() => null);
  return badan && typeof badan === "object" && !Array.isArray(badan) ? (badan as Record<string, unknown>) : {};
}

/** Pola bersama: panggil endpoint auth, simpan token di cookie, kembalikan tujuan. Token tidak ikut dikirim ke peramban. */
export async function masukDengan(
  req: NextRequest,
  jalur: string,
  body: unknown,
  next: unknown,
  token: string | null = null,
) {
  if (!permintaanSeasal(req.headers)) return tolakLintasSitus();
  try {
    const { data } = await panggilApi<HasilAuth>(jalur, { method: "POST", body, token, agen: req.headers.get("user-agent") });
    const res = NextResponse.json({
      data: { user: data.user, tujuan: tujuanSetelahMasuk(data.user.role, next) },
    });
    return pasangSesi(res, req, data);
  } catch (e) {
    return dariGalat(e);
  }
}
