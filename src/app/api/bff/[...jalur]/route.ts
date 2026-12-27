import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { panggilApi } from "@/lib/api.server";
import { permintaanSeasal } from "@/lib/sesi/asal";
import { bacaJson, dariGalat, galatJson, tolakLintasSitus } from "@/lib/sesi/handler";

// Perantara tipis: peramban -> route handler ini -> API NANDUR dengan token dari cookie httpOnly.
// Hanya jalur yang terdaftar yang diteruskan.
const ID = "[0-9a-fA-F-]{8,64}";
const IZIN: { method: "POST" | "PATCH"; pola: RegExp }[] = [
  { method: "POST", pola: /^investments\/quote$/ },
  { method: "POST", pola: /^investments$/ },
  { method: "POST", pola: new RegExp(`^investments/${ID}/(pay-simulated|cancel)$`) },
  { method: "POST", pola: /^orders$/ },
  { method: "POST", pola: new RegExp(`^orders/${ID}/(confirm|ship|complete|cancel)$`) },
  { method: "POST", pola: new RegExp(`^notifications/${ID}/read$`) },
  { method: "POST", pola: new RegExp(`^admin/users/${ID}/verify$`) },
  { method: "POST", pola: new RegExp(`^admin/lands/${ID}/review$`) },
  { method: "POST", pola: new RegExp(`^admin/investments/${ID}/release$`) },
  { method: "POST", pola: new RegExp(`^admin/reports/${ID}/review$`) },
  { method: "PATCH", pola: /^me$/ },
];

async function teruskan(req: NextRequest, method: "POST" | "PATCH", bagian: string[]) {
  if (!permintaanSeasal(req.headers)) return tolakLintasSitus();
  const jalur = bagian.join("/");
  if (!IZIN.some((i) => i.method === method && i.pola.test(jalur))) {
    return galatJson(404, "NOT_FOUND", "Tindakan ini tidak tersedia.");
  }
  try {
    const hasil = await panggilApi<unknown>(`/${jalur}`, { method, body: await bacaJson(req) });
    if (hasil.data === undefined) return new NextResponse(null, { status: 204 });
    return NextResponse.json({ data: hasil.data, meta: hasil.meta });
  } catch (e) {
    return dariGalat(e);
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ jalur: string[] }> }) {
  return teruskan(req, "POST", (await ctx.params).jalur);
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ jalur: string[] }> }) {
  return teruskan(req, "PATCH", (await ctx.params).jalur);
}
