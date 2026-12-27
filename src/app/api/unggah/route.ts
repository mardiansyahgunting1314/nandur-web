import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { permintaanSeasal } from "@/lib/sesi/asal";
import { galatJson, tolakLintasSitus } from "@/lib/sesi/handler";
import { COOKIE_AKSES, alamatApi } from "@/lib/sesi/konfig";

// Unggah berkas lewat perantara: peramban -> handler ini -> POST /uploads di API dengan token dari cookie.
// Berkas hanya diteruskan dari memori, tidak pernah ditulis ke diska server web.
const MAKS = 8 * 1024 * 1024;
const JENIS = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

export async function POST(req: NextRequest) {
  if (!permintaanSeasal(req.headers)) return tolakLintasSitus();
  const token = (await cookies()).get(COOKIE_AKSES)?.value;
  if (!token) return galatJson(401, "UNAUTHENTICATED", "Sesi Anda habis. Masuk lagi untuk melanjutkan.");
  const panjang = Number(req.headers.get("content-length") ?? 0);
  if (panjang > MAKS + 64 * 1024) return galatJson(400, "VALIDATION_ERROR", "Ukuran berkas paling besar 8 MB.", { file: "Ukuran berkas paling besar 8 MB." });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return galatJson(400, "VALIDATION_ERROR", "Berkas tidak terbaca. Pilih ulang berkasnya.", { file: "Berkas tidak terbaca." });
  }
  const berkas = form.get("file");
  const visibility = form.get("visibility");
  if (!(berkas instanceof File) || berkas.size === 0) {
    return galatJson(400, "VALIDATION_ERROR", "Pilih berkas lebih dulu.", { file: "Berkas wajib disertakan." });
  }
  if (berkas.size > MAKS) return galatJson(400, "VALIDATION_ERROR", "Ukuran berkas paling besar 8 MB.", { file: "Ukuran berkas paling besar 8 MB." });
  if (!JENIS.has(berkas.type)) {
    return galatJson(400, "VALIDATION_ERROR", "Jenis berkas tidak didukung. Pakai JPG, PNG, WEBP, atau PDF.", { file: "Pakai JPG, PNG, WEBP, atau PDF." });
  }
  if (visibility !== "PUBLIC" && visibility !== "PRIVATE") {
    return galatJson(400, "VALIDATION_ERROR", "Jenis akses berkas tidak dikenal.", { visibility: "Pilih PUBLIC atau PRIVATE." });
  }

  const kirim = new FormData();
  kirim.set("visibility", visibility);
  kirim.set("file", berkas, berkas.name.replace(/[^\w.\- ]+/g, "_").slice(-80) || "berkas");
  let res: Response;
  try {
    res = await fetch(`${alamatApi()}/uploads`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, accept: "application/json" },
      body: kirim,
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    return galatJson(503, "JARINGAN", "Server NANDUR tidak bisa dihubungi. Periksa sambungan, lalu coba lagi.");
  }
  const badan = (await res.json().catch(() => null)) as
    | { data?: { id?: unknown; url?: unknown }; error?: { code?: string; message?: string; details?: unknown } }
    | null;
  if (!res.ok || typeof badan?.data?.id !== "string") {
    const e = badan?.error;
    return galatJson(res.ok ? 502 : res.status, e?.code ?? "TIDAK_DIKENAL", e?.message ?? "Berkas belum bisa diunggah. Coba lagi sebentar lagi.", e?.details);
  }
  return NextResponse.json({ data: { id: badan.data.id, url: typeof badan.data.url === "string" ? badan.data.url : "" } }, { status: 201 });
}
