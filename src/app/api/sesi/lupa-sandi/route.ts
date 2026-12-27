import { NextResponse, type NextRequest } from "next/server";
import { panggilApi } from "@/lib/api.server";
import { permintaanSeasal } from "@/lib/sesi/asal";
import { bacaJson, dariGalat, tolakLintasSitus } from "@/lib/sesi/handler";
import type { HasilLupaSandi } from "@/lib/types";

/** Langkah 1 lupa kata sandi. Jawaban API diteruskan apa adanya; isi permintaan tidak pernah dicatat. */
export async function POST(req: NextRequest) {
  if (!permintaanSeasal(req.headers)) return tolakLintasSitus();
  const b = await bacaJson(req);
  try {
    const { data } = await panggilApi<HasilLupaSandi>("/auth/forgot-password", { method: "POST", body: { email: b.email }, token: null });
    return NextResponse.json(
      { data: { sent: true, ...(typeof data?.demoCode === "string" ? { demoCode: data.demoCode } : {}) } },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (e) {
    return dariGalat(e);
  }
}
