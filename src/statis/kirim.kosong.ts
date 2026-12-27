import type { HasilKirim } from "@/lib/klien";

// Pengganti src/statis/kirim.ts pada build server (lihat resolveAlias di next.config.ts), supaya
// backend contoh untuk demo statis tidak ikut terkirim ke pengguna aplikasi sungguhan.
const PESAN = "Tindakan ini hanya ada pada demo statis.";

export async function kirimStatis<T>(): Promise<HasilKirim<T>> {
  return { ok: false, pesan: PESAN, kode: "NOT_FOUND", rincian: {} };
}

export async function unggahStatis(): Promise<HasilKirim<{ id: string; url: string }>> {
  return { ok: false, pesan: PESAN, kode: "NOT_FOUND", rincian: {} };
}

export function tesKoneksiStatis(): { ok: boolean; ms: number; keterangan: string } {
  return { ok: false, ms: 0, keterangan: PESAN };
}
