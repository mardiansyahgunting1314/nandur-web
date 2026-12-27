export type ParamCari = Promise<Record<string, string | string[] | undefined>>;

export function satu(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() ? s.trim() : undefined;
}

export function nomorHalaman(v: string | string[] | undefined): number {
  const n = Number(satu(v));
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** Hanya nilai yang ada di daftar yang diteruskan ke API sebagai filter. */
export function salahSatu<T extends string>(v: string | string[] | undefined, daftar: readonly T[]): T | undefined {
  const s = satu(v);
  return s && (daftar as readonly string[]).includes(s) ? (s as T) : undefined;
}
