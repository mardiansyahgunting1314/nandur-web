import { galatJson } from "@/lib/sesi/handler";
import { alamatApi, demoAktif } from "@/lib/sesi/konfig";

// Hanya mode demo: keterangan untuk halaman Debug. Tidak memuat rahasia, token, atau data pengguna.
export const dynamic = "force-dynamic";

/** Alamat API tanpa nama pengguna/kata sandi dan tanpa query, bila ada. */
function tanpaSandi(alamat: string): string {
  try {
    const u = new URL(alamat);
    return `${u.origin}${u.pathname}`;
  } catch {
    return "";
  }
}

export function GET() {
  if (!demoAktif()) return galatJson(404, "NOT_FOUND", "Halaman tidak ditemukan.");
  return Response.json(
    {
      data: {
        versi: process.env.NEXT_PUBLIC_NANDUR_VERSI ?? "",
        alamatServer: tanpaSandi(alamatApi()),
        lingkungan: process.env.NODE_ENV ?? "",
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
