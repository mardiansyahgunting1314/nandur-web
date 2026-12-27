import type { HasilKirim } from "@/lib/klien";
import { petaJalur } from "@/lib/jalur";
import { tujuanSetelahMasuk } from "@/lib/redirect";
import type { User } from "@/lib/types";
import type { JawabanTiruan as Jawaban } from "@/tiruan/inti.mjs";
import { bukaSesi, panggil, sesiHabis, tokenSegarKini, tutupSesi, unggahBerkas, mulaiUlang } from "./backend";

// Sama dengan akun demo di server (docs/KONTRAK-API.md, "Mode demo"). Data fiktif.
const AKUN_DEMO = { email: "demo@nandor.com", password: "password123" };

type Amplop = { data?: unknown; error?: { code?: string; message?: string; details?: unknown } };

function rincian(details: unknown): Record<string, string> {
  const hasil: Record<string, string> = {};
  if (Array.isArray(details)) {
    for (const d of details) {
      if (d && typeof d === "object") {
        const o = d as Record<string, unknown>;
        const kunci = o.field ?? o.path;
        if (typeof kunci === "string" && typeof o.message === "string") hasil[kunci] = o.message;
      }
    }
  } else if (details && typeof details === "object") {
    for (const [k, v] of Object.entries(details as Record<string, unknown>)) {
      if (typeof v === "string") hasil[k] = v;
      else if (Array.isArray(v) && typeof v[0] === "string") hasil[k] = v[0];
    }
  }
  return hasil;
}

function hasil<T>(r: Jawaban, ubah?: (data: unknown) => unknown): HasilKirim<T> {
  const b = r.body as Amplop | undefined;
  if (r.status >= 200 && r.status < 300) return { ok: true, data: (ubah ? ubah(b?.data) : b?.data) as T };
  return {
    ok: false,
    pesan: b?.error?.message ?? "Terjadi gangguan. Coba lagi sebentar lagi.",
    kode: b?.error?.code ?? "TIDAK_DIKENAL",
    rincian: rincian(b?.error?.details),
  };
}

const denganTujuan = (next: unknown) => (data: unknown) => {
  const user = (data as { user: User }).user;
  return { user, tujuan: tujuanSetelahMasuk(user.role, next) };
};

/** Pengganti route handler /api/... pada demo statis. Alamatnya sama supaya komponen tidak perlu tahu bedanya. */
export async function kirimStatis<T>(
  url: string,
  opsi: { method?: "POST" | "PATCH"; body?: unknown } = {},
): Promise<HasilKirim<T>> {
  // Jeda singkat supaya keadaan "sedang diproses" sempat terlihat, seperti pada aplikasi sungguhan.
  await new Promise((r) => setTimeout(r, 120));
  const body = (opsi.body ?? {}) as Record<string, unknown>;

  if (url === "/api/sesi/masuk") {
    return hasil<T>(bukaSesi("/auth/login", { email: body.email, password: body.password }), denganTujuan(body.next));
  }
  if (url === "/api/sesi/demo") {
    return hasil<T>(bukaSesi("/auth/login", AKUN_DEMO), denganTujuan(body.next));
  }
  if (url === "/api/sesi/ganti-peran") {
    return hasil<T>(bukaSesi("/demo/switch-role", { role: body.role }, true), denganTujuan(null));
  }
  if (url === "/api/sesi/mulai-ulang") {
    mulaiUlang();
    return { ok: true, data: undefined as T };
  }
  if (url === "/api/sesi/keluar") {
    tutupSesi();
    return { ok: true, data: undefined as T };
  }
  if (url === "/api/sesi/daftar") {
    // Akun baru hanya hidup di data contoh peramban ini (layar daftar mengingatkan agar tidak memakai data asli).
    return hasil<T>(
      bukaSesi("/auth/register", { name: body.name, email: body.email, phone: body.phone, password: body.password, role: body.role }),
      denganTujuan(body.next),
    );
  }
  if (url === "/api/sesi/lupa-sandi") {
    return hasil<T>(panggil("/auth/forgot-password", { method: "POST", body: { email: body.email }, denganSesi: false }));
  }
  if (url === "/api/sesi/atur-ulang-sandi") {
    const r = panggil("/auth/reset-password", { method: "POST", body: { email: body.email, code: body.code, password: body.password }, denganSesi: false });
    // Sama seperti di server: setelah kata sandi diganti, sesi di peramban ini ditutup.
    if (r.status < 300) sesiHabis();
    return hasil<T>(r);
  }
  if (url.startsWith("/api/bff/")) {
    const jalur = url.slice("/api/bff/".length);
    // Seperti perantara di server: refresh token sesi ini disertakan supaya sesi ini tidak ikut dicabut.
    const isi = jalur === "auth/change-password" ? { ...body, refreshToken: tokenSegarKini() ?? undefined } : (opsi.body ?? {});
    const r = panggil(`/${jalur}`, { method: opsi.method ?? "POST", body: isi });
    if (r.status === 401) {
      sesiHabis();
      window.location.assign(
        `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${petaJalur("/masuk")}/?sebab=sesi-habis`,
      );
    }
    return hasil<T>(r);
  }
  return { ok: false, pesan: "Tindakan ini tidak tersedia pada demo.", kode: "NOT_FOUND", rincian: {} };
}

const MAKS_BERKAS_DEMO = 300 * 1024;

/** Pengganti /api/unggah pada demo statis. Berkas disimpan di peramban ini saja. */
export async function unggahStatis(file: File, visibility: "PUBLIC" | "PRIVATE"): Promise<HasilKirim<{ id: string; url: string }>> {
  if (file.size > MAKS_BERKAS_DEMO) {
    const pesan = "Pada demo, berkas paling besar 300 KB. Pilih berkas yang lebih kecil.";
    return { ok: false, pesan, kode: "VALIDATION_ERROR", rincian: { file: pesan } };
  }
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return { ok: false, pesan: "Berkas tidak terbaca. Pilih ulang berkasnya.", kode: "VALIDATION_ERROR", rincian: {} };
  }
  const r = unggahBerkas(bytes, file.name.slice(-80), visibility);
  if (r.status === 401) sesiHabis();
  return hasil<{ id: string; url: string }>(r);
}

/** Pengganti /api/debug/koneksi pada demo statis: yang dites adalah data contoh di peramban. */
export function tesKoneksiStatis(): { ok: boolean; ms: number; keterangan: string } {
  const mulai = performance.now();
  const r = panggil("/stats/public", { denganSesi: false });
  const ms = Math.round(performance.now() - mulai);
  return r.status === 200
    ? { ok: true, ms, keterangan: "Tidak ada server. Data contoh di peramban ini menjawab." }
    : { ok: false, ms, keterangan: "Data contoh di peramban ini tidak terbaca. Tekan “Mulai ulang demo”." };
}
