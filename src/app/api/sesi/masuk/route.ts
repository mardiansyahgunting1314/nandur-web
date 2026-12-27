import type { NextRequest } from "next/server";
import { bacaJson, masukDengan } from "@/lib/sesi/handler";

export async function POST(req: NextRequest) {
  const b = await bacaJson(req);
  return masukDengan(req, "/auth/login", { email: b.email, password: b.password }, b.next);
}
