"use client";
// Panggilan dari peramban selalu lewat route handler sendiri (/api/...), tidak pernah langsung ke API,
// sehingga token tetap berada di cookie httpOnly.

import { useRouter } from "next/navigation";
import { catat } from "./catatan";
import { petaJalur, rapikan } from "./jalur";
import { STATIS } from "./target";

export type HasilKirim<T> =
  | { ok: true; data: T }
  | { ok: false; pesan: string; kode: string; rincian: Record<string, string> };

const PESAN_PUTUS = "Tidak bisa terhubung. Periksa sambungan internet Anda, lalu coba lagi.";

function bacaRincian(details: unknown): Record<string, string> {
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

export async function kirimKe<T>(
  url: string,
  opsi: { method?: "POST" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<HasilKirim<T>> {
  const mulai = Date.now();
  const hasil = await kirimMentah<T>(url, opsi);
  // Untuk halaman Debug: hanya cara, alamat, hasil, dan lama. Isi permintaan tidak pernah dicatat.
  catat({
    jenis: url.startsWith("/api/sesi/") ? "sesi" : "kirim",
    teks: `${opsi.method ?? "POST"} ${url.replace(/^\/api\/bff\//, "/")}${hasil.ok ? "" : ` (${hasil.kode})`}`,
    status: hasil.ok ? 200 : (STATUS_KODE[hasil.kode] ?? 0),
    ms: Date.now() - mulai,
  });
  return hasil;
}

const STATUS_KODE: Record<string, number> = {
  VALIDATION_ERROR: 400, INVALID_CODE: 400, WRONG_PASSWORD: 400, UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404,
  CONFLICT: 409, INVALID_STATE: 409, DEMO_ACCOUNT: 409, RATE_LIMITED: 429, EMAIL_NOT_CONFIGURED: 503, JARINGAN: 503,
};

async function kirimMentah<T>(
  url: string,
  opsi: { method?: "POST" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<HasilKirim<T>> {
  if (STATIS) {
    // Demo statis: tidak ada server. Permintaan dijawab oleh data contoh di peramban ini.
    const { kirimStatis } = await import("@/statis/kirim");
    return kirimStatis<T>(url, opsi);
  }
  let res: Response;
  try {
    res = await fetch(url, {
      method: opsi.method ?? "POST",
      headers: { "content-type": "application/json", accept: "application/json", "x-nandur-csrf": "1" },
      body: JSON.stringify(opsi.body ?? {}),
      credentials: "same-origin",
    });
  } catch {
    return { ok: false, pesan: PESAN_PUTUS, kode: "JARINGAN", rincian: {} };
  }
  if (res.status === 204) return { ok: true, data: undefined as T };
  const badan = (await res.json().catch(() => null)) as {
    data?: T;
    error?: { code?: string; message?: string; details?: unknown };
  } | null;
  if (res.ok) return { ok: true, data: badan?.data as T };
  if (res.status === 401 && !url.startsWith("/api/sesi/")) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.assign(`/sesi/perbarui?next=${next}`);
  }
  return {
    ok: false,
    pesan: badan?.error?.message ?? "Terjadi gangguan. Coba lagi sebentar lagi.",
    kode: badan?.error?.code ?? "TIDAK_DIKENAL",
    rincian: bacaRincian(badan?.error?.details),
  };
}

async function bacaJawaban<T>(res: Response): Promise<HasilKirim<T>> {
  const badan = (await res.json().catch(() => null)) as {
    data?: T;
    error?: { code?: string; message?: string; details?: unknown };
  } | null;
  if (res.ok) return { ok: true, data: badan?.data as T };
  return {
    ok: false,
    pesan: badan?.error?.message ?? "Terjadi gangguan. Coba lagi sebentar lagi.",
    kode: badan?.error?.code ?? "TIDAK_DIKENAL",
    rincian: bacaRincian(badan?.error?.details),
  };
}

const MAKS_UNGGAH = 8 * 1024 * 1024;
const JENIS_UNGGAH = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

/**
 * Unggah satu berkas (JPG, PNG, WEBP, atau PDF, paling besar 8 MB). PRIVATE untuk KTP dan dokumen lahan,
 * PUBLIC untuk foto lahan. Pada demo statis berkas hanya disimpan di peramban ini (paling besar 300 KB).
 */
export async function unggah(file: File, visibility: "PUBLIC" | "PRIVATE"): Promise<HasilKirim<{ id: string; url: string }>> {
  const mulai = Date.now();
  const tolak = (pesan: string): HasilKirim<{ id: string; url: string }> => ({ ok: false, pesan, kode: "VALIDATION_ERROR", rincian: { file: pesan } });
  let hasil: HasilKirim<{ id: string; url: string }>;
  if (!file || file.size === 0) hasil = tolak("Pilih berkas lebih dulu.");
  else if (file.size > MAKS_UNGGAH) hasil = tolak("Ukuran berkas paling besar 8 MB. Kecilkan dulu, lalu pilih lagi.");
  else if (file.type && !JENIS_UNGGAH.has(file.type)) hasil = tolak("Jenis berkas tidak didukung. Pakai JPG, PNG, WEBP, atau PDF.");
  else if (STATIS) {
    const { unggahStatis } = await import("@/statis/kirim");
    hasil = await unggahStatis(file, visibility);
  } else {
    const form = new FormData();
    form.set("visibility", visibility);
    form.set("file", file);
    try {
      const res = await fetch("/api/unggah", {
        method: "POST",
        headers: { accept: "application/json", "x-nandur-csrf": "1" },
        body: form,
        credentials: "same-origin",
      });
      hasil = await bacaJawaban(res);
      if (res.status === 401) {
        const next = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.assign(`/sesi/perbarui?next=${next}`);
      }
    } catch {
      hasil = { ok: false, pesan: PESAN_PUTUS, kode: "JARINGAN", rincian: {} };
    }
  }
  catat({ jenis: "kirim", teks: `POST /uploads${hasil.ok ? "" : ` (${hasil.kode})`}`, status: hasil.ok ? 201 : (STATUS_KODE[hasil.kode] ?? 0), ms: Date.now() - mulai });
  return hasil;
}

/** Halaman Debug: tes koneksi ke sumber data, dengan waktu jawab. */
export async function tesKoneksi(): Promise<{ ok: boolean; ms: number; keterangan: string }> {
  let hasil: { ok: boolean; ms: number; keterangan: string };
  if (STATIS) {
    const { tesKoneksiStatis } = await import("@/statis/kirim");
    hasil = tesKoneksiStatis();
  } else {
    const mulai = Date.now();
    try {
      const res = await fetch("/api/debug/koneksi", { headers: { accept: "application/json" }, cache: "no-store", credentials: "same-origin" });
      const b = (await res.json().catch(() => null)) as { data?: { ok?: boolean; ms?: number; status?: number } } | null;
      const d = b?.data;
      if (!res.ok || !d) hasil = { ok: false, ms: Date.now() - mulai, keterangan: "Tes koneksi tidak tersedia." };
      else if (d.ok) hasil = { ok: true, ms: d.ms ?? 0, keterangan: "Server NANDUR menjawab." };
      else hasil = { ok: false, ms: d.ms ?? 0, keterangan: d.status ? `Server NANDUR menjawab dengan galat ${d.status}.` : "Server NANDUR tidak bisa dihubungi dari web ini." };
    } catch {
      hasil = { ok: false, ms: Date.now() - mulai, keterangan: PESAN_PUTUS };
    }
  }
  catat({ jenis: "muat", teks: "Tes koneksi", status: hasil.ok ? 200 : 0, ms: hasil.ms });
  return hasil;
}

/** Halaman Debug: versi, target build, dan alamat server. Tidak memuat rahasia. */
export async function infoDebug(): Promise<{ versi: string; target: "server" | "statis"; alamatServer: string; demo: boolean }> {
  const versi = process.env.NEXT_PUBLIC_NANDUR_VERSI ?? "";
  if (STATIS) return { versi, target: "statis", alamatServer: "Tidak ada server: data contoh di peramban ini", demo: true };
  try {
    const res = await fetch("/api/debug/info", { headers: { accept: "application/json" }, cache: "no-store", credentials: "same-origin" });
    const b = (await res.json().catch(() => null)) as { data?: { versi?: string; alamatServer?: string } } | null;
    if (res.ok && b?.data) return { versi: b.data.versi || versi, target: "server", alamatServer: b.data.alamatServer ?? "", demo: true };
  } catch {
    // jatuh ke jawaban di bawah
  }
  return { versi, target: "server", alamatServer: "", demo: false };
}

/** Kirim ke API NANDUR lewat perantara server. `jalur` tanpa garis miring awal, mis. `investments/quote`. */
export function kirim<T>(jalur: string, opsi: { method?: "POST" | "PATCH" | "DELETE"; body?: unknown } = {}) {
  return kirimKe<T>(`/api/bff/${jalur}`, opsi);
}

const PERISTIWA_SEGAR = "nandur:segar";

/** Demo statis: pindah ke `jalur`; bila itu halaman yang sedang tampil, cukup muat ulang datanya. */
function pindahStatis(router: ReturnType<typeof useRouter>, jalur: string) {
  const tujuan = petaJalur(jalur);
  const [nama, cari = ""] = tujuan.split("#")[0].split("?");
  const awalan = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const kini = rapikan(window.location.pathname.slice(awalan.length) || "/");
  if (rapikan(nama) === kini && cari === window.location.search.replace(/^\?/, "")) {
    window.dispatchEvent(new Event(PERISTIWA_SEGAR));
  } else {
    router.push(tujuan);
  }
}

/**
 * Pindah halaman setelah sesi berubah (masuk, keluar, ganti peran). Di server dipakai muat ulang penuh
 * supaya semua data dibaca ulang dengan cookie baru; pada demo statis cukup pindah di dalam aplikasi.
 */
export function usePindahSesi(): (jalur: string) => void {
  const router = useRouter();
  return (jalur) => {
    if (STATIS) pindahStatis(router, jalur);
    else window.location.assign(jalur);
  };
}

/** Muat ulang data halaman setelah sebuah tindakan, dengan pilihan pindah ke alamat lain. */
export function useSegarkan(): (pindahKe?: string) => void {
  const router = useRouter();
  return (pindahKe) => {
    if (STATIS) {
      // Tidak ada server untuk ditanya ulang: layar yang tampil menjalankan ulang pengambilan datanya.
      if (pindahKe) pindahStatis(router, pindahKe);
      else window.dispatchEvent(new Event(PERISTIWA_SEGAR));
      return;
    }
    if (pindahKe) router.push(pindahKe);
    router.refresh();
  };
}
