import { STATIS } from "./target";

type Pencari = (id: string) => string | null;
let pencariStatis: Pencari | null = null;

/** Target statis: berkas diambil dari penyimpanan demo di peramban, bukan dari server. */
export function aturPencariBerkas(p: Pencari) {
  pencariStatis = p;
}

function keAlamat(id: string): string | null {
  if (STATIS) return pencariStatis ? pencariStatis(id) : null;
  return `/api/berkas/${id}`;
}

/** Alamat berkas API dialihkan ke perantara /api/berkas/:id agar berkas PRIVATE ikut terbaca dengan sesi. */
export function alamatBerkas(urlAtauId: string | null | undefined): string | null {
  if (!urlAtauId) return null;
  if (/^[0-9a-fA-F-]{8,64}$/.test(urlAtauId)) return keAlamat(urlAtauId);
  const m = /\/uploads\/([0-9a-fA-F-]{8,64})(?:[/?#].*)?$/.exec(urlAtauId);
  if (m) return keAlamat(m[1]);
  if (STATIS) return null;
  if (/^https:\/\//.test(urlAtauId) || urlAtauId.startsWith("/")) return urlAtauId;
  return null;
}
