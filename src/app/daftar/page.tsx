import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormDaftar } from "@/components/FormDaftar";
import { pengguna } from "@/lib/api.server";
import { salahSatu, satu, type ParamCari } from "@/lib/halaman";
import { berandaPeran, jalurAman } from "@/lib/redirect";

export const metadata: Metadata = { title: "Daftar" };

export default async function Daftar({ searchParams }: { searchParams: ParamCari }) {
  const sp = await searchParams;
  const user = await pengguna();
  if (user) redirect(berandaPeran(user.role));
  const mentah = satu(sp.next);
  const next = mentah ? jalurAman(mentah, "") || undefined : undefined;
  const peran = salahSatu(sp.peran, ["INVESTOR", "FARMER", "BUYER"] as const) ?? "INVESTOR";
  return (
    <div className="wadah py-10">
      <div className="mx-auto max-w-md">
        <h1 className="text-2xl">Buat akun NANDUR</h1>
        <p className="mt-2 text-lumut">Pilih peran Anda, lalu isi data singkat di bawah ini.</p>
        <div className="kartu mt-6 p-5">
          <FormDaftar next={next} peranAwal={peran} />
        </div>
      </div>
    </div>
  );
}
