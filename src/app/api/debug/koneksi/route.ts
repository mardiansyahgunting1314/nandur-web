import { galatJson } from "@/lib/sesi/handler";
import { alamatApi, demoAktif } from "@/lib/sesi/konfig";

// Hanya mode demo: tes koneksi dari server web ke API (alamat publik /stats/public, tanpa token).
export const dynamic = "force-dynamic";

export async function GET() {
  if (!demoAktif()) return galatJson(404, "NOT_FOUND", "Halaman tidak ditemukan.");
  const mulai = performance.now();
  let ok = false;
  let status = 0;
  try {
    const res = await fetch(`${alamatApi()}/stats/public`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    status = res.status;
    ok = res.ok;
  } catch {
    ok = false;
  }
  return Response.json(
    { data: { ok, ms: Math.round(performance.now() - mulai), status } },
    { headers: { "cache-control": "no-store" } },
  );
}
