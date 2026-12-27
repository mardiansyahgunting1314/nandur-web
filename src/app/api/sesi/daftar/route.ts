import type { NextRequest } from "next/server";
import { bacaJson, masukDengan } from "@/lib/sesi/handler";

export async function POST(req: NextRequest) {
  const b = await bacaJson(req);
  return masukDengan(
    req,
    "/auth/register",
    { name: b.name, email: b.email, phone: b.phone, password: b.password, role: b.role },
    b.next,
  );
}
