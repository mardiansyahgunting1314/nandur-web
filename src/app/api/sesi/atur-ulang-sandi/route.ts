import { NextResponse, type NextRequest } from "next/server";
import { panggilApi } from "@/lib/api.server";
import { permintaanSeasal } from "@/lib/sesi/asal";
import { bacaJson, dariGalat, hapusSesi, tolakLintasSitus } from "@/lib/sesi/handler";

/** Langkah 3 lupa kata sandi. Bila berhasil, API mencabut semua sesi akun itu; cookie sesi di peramban ini ikut dihapus. */
export async function POST(req: NextRequest) {
  if (!permintaanSeasal(req.headers)) return tolakLintasSitus();
  const b = await bacaJson(req);
  try {
    await panggilApi<void>("/auth/reset-password", {
      method: "POST",
      body: { email: b.email, code: b.code, password: b.password },
      token: null,
    });
    return hapusSesi(new NextResponse(null, { status: 204 }));
  } catch (e) {
    return dariGalat(e);
  }
}
