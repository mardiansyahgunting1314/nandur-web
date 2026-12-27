import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { galatJson } from "@/lib/sesi/handler";
import { COOKIE_AKSES, alamatApi } from "@/lib/sesi/konfig";

// Berkas (termasuk yang PRIVATE seperti KTP dan dokumen lahan) ditampilkan lewat perantara ini,
// supaya token tidak pernah berada di peramban dan hak akses tetap diputuskan API.
const JENIS_TAMPIL = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-fA-F-]{8,64}$/.test(id)) return galatJson(404, "NOT_FOUND", "Berkas tidak ditemukan.");
  const token = (await cookies()).get(COOKIE_AKSES)?.value;
  let res: Response;
  try {
    res = await fetch(`${alamatApi()}/uploads/${id}`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return galatJson(503, "JARINGAN", "Berkas tidak bisa dimuat. Coba lagi sebentar lagi.");
  }
  if (!res.ok || !res.body) {
    const status = [401, 403, 404].includes(res.status) ? res.status : 502;
    return galatJson(status, "BERKAS", status === 404 ? "Berkas tidak ditemukan." : "Anda tidak berhak melihat berkas ini.");
  }
  const jenis = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const tampil = JENIS_TAMPIL.has(jenis);
  return new Response(res.body, {
    status: 200,
    headers: {
      "content-type": tampil ? jenis : "application/octet-stream",
      "content-disposition": tampil ? "inline" : "attachment",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
