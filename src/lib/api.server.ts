import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_AKSES, COOKIE_SEGAR, HEADER_JALUR, alamatApi } from "./sesi/konfig";
import { berandaPeran } from "./redirect";
import type { ApiErrorBody, Meta, Role, User } from "./types";

export class GalatApi extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "GalatApi";
  }
}

export interface OpsiPanggil {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  /** Token akses. `undefined` = ambil dari cookie; `null` = tanpa token. */
  token?: string | null;
  /** User-Agent peramban, diteruskan saat masuk supaya API bisa menamai perangkatnya. */
  agen?: string | null;
}

export function susunUrl(jalur: string, query?: OpsiPanggil["query"]): string {
  const url = new URL(`${alamatApi()}${jalur.startsWith("/") ? jalur : `/${jalur}`}`);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  return url.toString();
}

export const PESAN_JARINGAN = "Server NANDUR tidak bisa dihubungi. Periksa sambungan, lalu coba lagi.";

/** Panggilan mentah ke API dengan amplop kontrak. Melempar GalatApi. */
export async function panggilApi<T>(jalur: string, opsi: OpsiPanggil = {}): Promise<{ data: T; meta?: Meta }> {
  const token = opsi.token === undefined ? (await cookies()).get(COOKIE_AKSES)?.value : opsi.token;
  const h: Record<string, string> = { accept: "application/json" };
  if (token) h.authorization = `Bearer ${token}`;
  if (opsi.body !== undefined) h["content-type"] = "application/json";
  if (opsi.agen) h["user-agent"] = opsi.agen.slice(0, 300);
  let res: Response;
  try {
    res = await fetch(susunUrl(jalur, opsi.query), {
      method: opsi.method ?? "GET",
      headers: h,
      body: opsi.body === undefined ? undefined : JSON.stringify(opsi.body),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new GalatApi(503, "JARINGAN", PESAN_JARINGAN);
  }
  if (res.status === 204) return { data: undefined as T };
  const badan = (await res.json().catch(() => null)) as
    | { data?: T; meta?: Meta; error?: ApiErrorBody }
    | null;
  if (!res.ok) {
    const e = badan?.error;
    throw new GalatApi(
      res.status,
      e?.code ?? "TIDAK_DIKENAL",
      e?.message ?? "Terjadi gangguan di server. Coba lagi sebentar lagi.",
      e?.details,
    );
  }
  if (!badan || !("data" in badan)) {
    throw new GalatApi(502, "BENTUK_SALAH", "Jawaban server tidak bisa dibaca. Coba lagi sebentar lagi.");
  }
  return { data: badan.data as T, meta: badan.meta };
}

export type Hasil<T> =
  | { ok: true; data: T; meta?: Meta }
  | { ok: false; galat: { status: number; code: string; message: string } };

async function jalurSekarang(): Promise<string> {
  return (await headers()).get(HEADER_JALUR) ?? "/";
}

async function keMasuk(): Promise<never> {
  const jalur = await jalurSekarang();
  const adaSegar = (await cookies()).has(COOKIE_SEGAR);
  const next = encodeURIComponent(jalur);
  redirect(adaSegar ? `/sesi/perbarui?next=${next}` : `/masuk?next=${next}`);
}

/**
 * Ambil data untuk halaman yang butuh masuk. 401 mengalihkan ke pembaruan sesi;
 * galat lain dikembalikan agar halaman bisa menampilkan keadaan gagal.
 */
export async function ambil<T>(jalur: string, query?: OpsiPanggil["query"]): Promise<Hasil<T>> {
  try {
    const r = await panggilApi<T>(jalur, { query });
    return { ok: true, data: r.data, meta: r.meta };
  } catch (e) {
    if (e instanceof GalatApi) {
      if (e.status === 401) await keMasuk();
      return { ok: false, galat: { status: e.status, code: e.code, message: e.message } };
    }
    throw e;
  }
}

/** Ambil data publik. Token dikirim bila ada; bila ditolak, diulang tanpa token. */
export async function ambilPublik<T>(jalur: string, query?: OpsiPanggil["query"]): Promise<Hasil<T>> {
  try {
    let r: { data: T; meta?: Meta };
    try {
      r = await panggilApi<T>(jalur, { query });
    } catch (e) {
      if (e instanceof GalatApi && e.status === 401) r = await panggilApi<T>(jalur, { query, token: null });
      else throw e;
    }
    return { ok: true, data: r.data, meta: r.meta };
  } catch (e) {
    if (e instanceof GalatApi) {
      return { ok: false, galat: { status: e.status, code: e.code, message: e.message } };
    }
    throw e;
  }
}

const muatPengguna = cache(async (): Promise<{ user: User | null; galat: GalatApi | null }> => {
  const token = (await cookies()).get(COOKIE_AKSES)?.value;
  if (!token) return { user: null, galat: null };
  try {
    const r = await panggilApi<User>("/me", { token });
    return { user: r.data, galat: null };
  } catch (e) {
    if (e instanceof GalatApi) return { user: null, galat: e };
    throw e;
  }
});

/** Pengguna yang sedang masuk, atau null. Untuk kepala halaman; tidak pernah melempar. */
export async function pengguna(): Promise<User | null> {
  return (await muatPengguna()).user;
}

/** Penjaga peran di server. Dipanggil di setiap halaman area peran. */
export async function wajibPeran(...peran: Role[]): Promise<User> {
  const { user, galat } = await muatPengguna();
  if (!user) {
    if (galat && galat.status !== 401) throw new Error(galat.message);
    return keMasuk();
  }
  if (peran.length && !peran.includes(user.role)) redirect(berandaPeran(user.role));
  return user;
}
