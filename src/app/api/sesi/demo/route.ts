import type { NextRequest } from "next/server";
import { bacaJson, galatJson, masukDengan } from "@/lib/sesi/handler";
import { demoAktif } from "@/lib/sesi/konfig";

// Akun demo dari docs/KONTRAK-API.md ("Mode demo"). Data fiktif, hanya untuk demo lokal.
const AKUN_DEMO = { email: "demo@nandor.com", password: "password123" };

export async function POST(req: NextRequest) {
  if (!demoAktif()) return galatJson(404, "NOT_FOUND", "Halaman tidak ditemukan.");
  const b = await bacaJson(req);
  return masukDengan(req, "/auth/login", AKUN_DEMO, b.next);
}
