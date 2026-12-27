/** Alamat berkas API dialihkan ke perantara /api/berkas/:id agar berkas PRIVATE ikut terbaca dengan sesi. */
export function alamatBerkas(urlAtauId: string | null | undefined): string | null {
  if (!urlAtauId) return null;
  if (/^[0-9a-fA-F-]{8,64}$/.test(urlAtauId)) return `/api/berkas/${urlAtauId}`;
  const m = /\/uploads\/([0-9a-fA-F-]{8,64})(?:[/?#].*)?$/.exec(urlAtauId);
  if (m) return `/api/berkas/${m[1]}`;
  if (/^https:\/\//.test(urlAtauId) || urlAtauId.startsWith("/")) return urlAtauId;
  return null;
}
