import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { panggilApi } from "@/lib/api.server";
import { permintaanSeasal } from "@/lib/sesi/asal";
import { hapusSesi, tolakLintasSitus } from "@/lib/sesi/handler";
import { COOKIE_SEGAR } from "@/lib/sesi/konfig";

export async function POST(req: NextRequest) {
  if (!permintaanSeasal(req.headers)) return tolakLintasSitus();
  const rt = (await cookies()).get(COOKIE_SEGAR)?.value;
  if (rt) {
    // Cookie tetap dihapus walau API sedang tidak bisa dihubungi.
    await panggilApi("/auth/logout", { method: "POST", body: { refreshToken: rt } }).catch(() => undefined);
  }
  return hapusSesi(NextResponse.json({ data: { tujuan: "/" } }));
}
