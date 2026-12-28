import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { bacaJson, galatJson, masukDengan } from "@/lib/sesi/handler";
import { COOKIE_AKSES } from "@/lib/sesi/konfig";

const PERAN = new Set(["INVESTOR", "FARMER", "BUYER", "ADMIN", "MONITOR"]);

/** Mode demo: tukar sesi ke akun contoh peran lain. API yang memutuskan boleh atau tidak. */
export async function POST(req: NextRequest) {
  const b = await bacaJson(req);
  if (typeof b.role !== "string" || !PERAN.has(b.role)) {
    return galatJson(400, "VALIDATION_ERROR", "Peran tidak dikenal.");
  }
  const token = (await cookies()).get(COOKIE_AKSES)?.value;
  if (!token) return galatJson(401, "UNAUTHENTICATED", "Sesi Anda habis. Masuk lagi untuk melanjutkan.");
  return masukDengan(req, "/demo/switch-role", { role: b.role }, null, token);
}
