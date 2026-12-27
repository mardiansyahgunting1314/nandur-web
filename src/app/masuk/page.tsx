import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormMasuk } from "@/components/FormMasuk";
import { Pesan } from "@/components/Keadaan";
import { pengguna } from "@/lib/api.server";
import { satu, type ParamCari } from "@/lib/halaman";
import { jalurAman, tujuanSetelahMasuk } from "@/lib/redirect";
import { demoAktif } from "@/lib/sesi/konfig";

export const metadata: Metadata = { title: "Masuk" };

export default async function Masuk({ searchParams }: { searchParams: ParamCari }) {
  const sp = await searchParams;
  const mentah = satu(sp.next);
  const next = mentah ? jalurAman(mentah, "") || undefined : undefined;
  const user = await pengguna();
  if (user) redirect(tujuanSetelahMasuk(user.role, next));
  const sebab = satu(sp.sebab);
  return (
    <div className="wadah py-10">
      <div className="mx-auto max-w-md">
        <h1 className="text-2xl">Masuk ke NANDUR</h1>
        <p className="mt-2 text-lumut">Lanjutkan memantau pohon, tugas, atau pesanan Anda.</p>
        <div className="mt-6 space-y-4">
          {sebab === "sesi-habis" ? (
            <Pesan jenis="info">Sesi Anda sudah berakhir. Masuk lagi untuk melanjutkan.</Pesan>
          ) : sebab === "gangguan" ? (
            <Pesan jenis="gagal">Server sedang tidak bisa dihubungi, jadi sesi Anda belum bisa diperiksa. Coba lagi sebentar lagi.</Pesan>
          ) : next ? (
            <Pesan jenis="info">Masuk dulu untuk membuka halaman yang Anda tuju.</Pesan>
          ) : null}
          <div className="kartu p-5">
            <FormMasuk next={next} demo={demoAktif()} />
          </div>
        </div>
      </div>
    </div>
  );
}
