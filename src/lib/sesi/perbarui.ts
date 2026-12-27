// Pembaruan token yang aman untuk permintaan serentak.
//
// API memutar refresh token dan mencabut seluruh sesi bila token lama dipakai ulang.
// Peramban sering mengirim beberapa permintaan sekaligus dengan refresh token yang sama
// (halaman + prefetch + panggilan data). Maka:
//  1. Satu refresh token hanya boleh memicu SATU panggilan /auth/refresh (single flight).
//  2. Hasilnya disimpan sebentar, supaya permintaan yang telanjur berangkat dengan token lama
//     menerima pasangan token baru yang sama, bukan memakai ulang token lama.
//
// Catatan penerapan: peta ini hidup di memori satu proses. Untuk beberapa instance,
// diperlukan kunci bersama (mis. Redis) atau masa tenggang di sisi API.

export type HasilPerbarui =
  | { ok: true; accessToken: string; refreshToken: string }
  | { ok: false; alasan: "ditolak" | "jaringan" };

export type PemanggilPerbarui = (refreshToken: string) => Promise<HasilPerbarui>;

interface Entri {
  janji: Promise<HasilPerbarui>;
  kedaluwarsa: number;
}

export interface OpsiPembaru {
  panggil: PemanggilPerbarui;
  masaTenggangMs?: number;
  sekarang?: () => number;
  peta?: Map<string, Entri>;
}

export function buatPembaru({ panggil, masaTenggangMs = 60_000, sekarang = Date.now, peta = new Map() }: OpsiPembaru) {
  return function perbarui(refreshToken: string): Promise<HasilPerbarui> {
    const kini = sekarang();
    for (const [kunci, entri] of peta) {
      if (entri.kedaluwarsa <= kini) peta.delete(kunci);
    }
    const ada = peta.get(refreshToken);
    if (ada) return ada.janji;

    const janji = panggil(refreshToken)
      .catch((): HasilPerbarui => ({ ok: false, alasan: "jaringan" }))
      .then((hasil) => {
        // Gangguan jaringan boleh dicoba lagi; token belum terpakai di API.
        if (!hasil.ok && hasil.alasan === "jaringan") peta.delete(refreshToken);
        return hasil;
      });
    peta.set(refreshToken, { janji, kedaluwarsa: kini + masaTenggangMs });
    return janji;
  };
}

/** Panggilan nyata ke API. */
export function pemanggilApi(alamat: string, ambil: typeof fetch = fetch): PemanggilPerbarui {
  return async (refreshToken) => {
    let res: Response;
    try {
      res = await ambil(`${alamat}/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      return { ok: false, alasan: "jaringan" };
    }
    if (res.status >= 500 || res.status === 429) return { ok: false, alasan: "jaringan" };
    if (!res.ok) return { ok: false, alasan: "ditolak" };
    const badan = (await res.json().catch(() => null)) as {
      data?: { accessToken?: unknown; refreshToken?: unknown };
    } | null;
    const at = badan?.data?.accessToken;
    const rt = badan?.data?.refreshToken;
    if (typeof at !== "string" || typeof rt !== "string" || !at || !rt) return { ok: false, alasan: "jaringan" };
    return { ok: true, accessToken: at, refreshToken: rt };
  };
}
