import "server-only";
import { notFound, redirect } from "next/navigation";
import { ambil, ambilPublik, pengguna, wajibPeran } from "./api.server";
import type { Konteks, Layar } from "./konteks";
import { demoAktif } from "./sesi/konfig";

type Masukan = {
  params?: Promise<Record<string, string>>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

/** Menjalankan sebuah layar di server: data dari API dengan sesi cookie, penjaga peran di server. */
export async function jalankanServer(layar: Layar, masukan: Masukan = {}) {
  const k: Konteks = {
    params: (await masukan.params) ?? {},
    cari: (await masukan.searchParams) ?? {},
    ambil,
    ambilPublik,
    pengguna,
    wajibPeran,
    alih: (ke) => redirect(ke),
    tidakAda: () => notFound(),
    demo: demoAktif(),
    statis: false,
  };
  return layar(k);
}
