// Cek hidup untuk host dan kontainer. Sengaja tidak memanggil API: yang diperiksa adalah proses web ini.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" }, { headers: { "cache-control": "no-store" } });
}
