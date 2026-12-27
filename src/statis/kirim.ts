import type { HasilKirim } from "@/lib/klien";
import { petaJalur } from "@/lib/jalur";
import { tujuanSetelahMasuk } from "@/lib/redirect";
import type { User } from "@/lib/types";
import type { JawabanTiruan as Jawaban } from "@/tiruan/inti.mjs";
import { bukaSesi, panggil, sesiHabis, tutupSesi } from "./backend";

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
  if (url === "/api/sesi/keluar") {
    tutupSesi();
    return { ok: true, data: undefined as T };
  }
  if (url === "/api/sesi/daftar") {
    return { ok: false, pesan: "Pendaftaran dimatikan pada demo ini. Pakai akun demo untuk mencoba.", kode: "FORBIDDEN", rincian: {} };
  }
  if (url.startsWith("/api/bff/")) {
    const r = panggil(`/${url.slice("/api/bff/".length)}`, { method: opsi.method ?? "POST", body: opsi.body ?? {} });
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
