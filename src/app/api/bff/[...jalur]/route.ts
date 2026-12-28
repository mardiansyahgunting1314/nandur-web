import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { panggilApi } from "@/lib/api.server";
import { permintaanSeasal } from "@/lib/sesi/asal";
import { bacaJson, dariGalat, galatJson, tolakLintasSitus } from "@/lib/sesi/handler";
import { COOKIE_SEGAR } from "@/lib/sesi/konfig";

// Perantara tipis: peramban -> route handler ini -> API NANDUR dengan token dari cookie httpOnly.
// Hanya jalur yang terdaftar yang diteruskan.
const ID = "[0-9a-fA-F-]{8,64}";
const IZIN: { method: "POST" | "PATCH" | "DELETE"; pola: RegExp }[] = [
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
  { method: "POST", pola: /^monitoring\/inspections$/ },
  { method: "PATCH", pola: /^me$/ },
  { method: "POST", pola: /^lands$/ },
  { method: "PATCH", pola: new RegExp(`^lands/${ID}$`) },
  { method: "POST", pola: new RegExp(`^lands/${ID}/submit$`) },
  { method: "POST", pola: /^me\/verification$/ },
  { method: "POST", pola: /^demands$/ },
  { method: "POST", pola: new RegExp(`^demands/${ID}/close$`) },
  { method: "POST", pola: /^auth\/change-password$/ },
  { method: "DELETE", pola: new RegExp(`^me/sessions/${ID}$`) },
  { method: "POST", pola: /^me\/sessions\/revoke-others$/ },
  { method: "PATCH", pola: /^me\/preferences$/ },
];

async function teruskan(req: NextRequest, method: "POST" | "PATCH" | "DELETE", bagian: string[]) {
  if (!permintaanSeasal(req.headers)) return tolakLintasSitus();
  const jalur = bagian.join("/");
  if (!IZIN.some((i) => i.method === method && i.pola.test(jalur))) {
    return galatJson(404, "NOT_FOUND", "Tindakan ini tidak tersedia.");
  }
  try {
    const body = method === "DELETE" ? undefined : await bacaJson(req);
    if (body && jalur === "auth/change-password") {
      // Refresh token sesi ini ditambahkan di server (peramban tidak pernah melihatnya), supaya sesi ini
      // tetap masuk dan hanya sesi lain yang dicabut.
      const rt = req.cookies.get(COOKIE_SEGAR)?.value;
      if (rt) body.refreshToken = rt;
      else delete body.refreshToken;
    }
    const hasil = await panggilApi<unknown>(`/${jalur}`, { method, body });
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
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ jalur: string[] }> }) {
  return teruskan(req, "DELETE", (await ctx.params).jalur);
}
