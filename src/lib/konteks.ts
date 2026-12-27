import type { ReactNode } from "react";
import type { Meta, Role, User } from "./types";

export type Hasil<T> =
  | { ok: true; data: T; meta?: Meta }
  | { ok: false; galat: { status: number; code: string; message: string } };

export type Query = Record<string, string | number | undefined | null>;

/**
 * Semua yang dibutuhkan sebuah layar dari lingkungannya. Layar (src/layar) hanya mengenal antarmuka ini,
 * sehingga layar yang sama dipakai oleh target server (data dari API lewat cookie sesi) dan target statis
 * (data contoh di peramban).
 */
export interface Konteks {
  params: Record<string, string>;
  cari: Record<string, string | string[] | undefined>;
  ambil<T>(jalur: string, query?: Query): Promise<Hasil<T>>;
  ambilPublik<T>(jalur: string, query?: Query): Promise<Hasil<T>>;
  pengguna(): Promise<User | null>;
  wajibPeran(...peran: Role[]): Promise<User>;
  alih(ke: string): never;
  tidakAda(): never;
  /** Tombol akun demo boleh tampil. */
  demo: boolean;
  /** Berjalan sebagai demo statis di peramban. */
  statis: boolean;
}

export type Layar = (k: Konteks) => Promise<ReactNode>;

/** Tanda pengalihan dan "tidak ditemukan" untuk target statis (di server dipakai redirect/notFound milik Next). */
export class Alih {
  constructor(public ke: string) {}
}
export class TidakAda {}
