import type { HasilKirim } from "@/lib/klien";

// Pengganti src/statis/kirim.ts pada build server (lihat resolveAlias di next.config.ts), supaya
// backend contoh untuk demo statis tidak ikut terkirim ke pengguna aplikasi sungguhan.
export async function kirimStatis<T>(): Promise<HasilKirim<T>> {
  return { ok: false, pesan: "Tindakan ini hanya ada pada demo statis.", kode: "NOT_FOUND", rincian: {} };
}
