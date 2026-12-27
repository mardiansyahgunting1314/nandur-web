"use client";
// Panggilan dari peramban selalu lewat route handler sendiri (/api/...), tidak pernah langsung ke API,
// sehingga token tetap berada di cookie httpOnly.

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
  opsi: { method?: "POST" | "PATCH"; body?: unknown } = {},
): Promise<HasilKirim<T>> {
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

/** Kirim ke API NANDUR lewat perantara server. `jalur` tanpa garis miring awal, mis. `investments/quote`. */
export function kirim<T>(jalur: string, opsi: { method?: "POST" | "PATCH"; body?: unknown } = {}) {
  return kirimKe<T>(`/api/bff/${jalur}`, opsi);
}
