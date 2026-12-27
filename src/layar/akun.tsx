import Link from "@/components/Taut";
import { FormGantiSandi } from "@/components/FormGantiSandi";
import { FormProfil } from "@/components/FormProfil";
import { JudulHalaman } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import type { Konteks } from "@/lib/konteks";
import { label } from "@/lib/labels";

export async function layar(k: Konteks) {
  const user = await k.wajibPeran("INVESTOR", "FARMER", "BUYER", "ADMIN");
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Akun" judul="Akun saya">
        Ubah nama, nomor HP, atau kata sandi Anda.
      </JudulHalaman>
      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
        <section aria-labelledby="j-profil" className="kartu kaca-tebal p-5">
          <h2 id="j-profil" className="text-xl">Profil</h2>
          <dl className="mt-3 grid gap-3 border-b border-garis pb-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-lumut">Email (tidak bisa diubah)</dt>
              <dd className="break-all font-semibold">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-lumut">Peran</dt>
              <dd className="font-semibold">{label("role", user.role)}</dd>
            </div>
            {user.role === "FARMER" ? (
              <div className="sm:col-span-2">
                <dt className="text-xs text-lumut">Status verifikasi</dt>
                <dd className="mt-0.5"><Lencana kelompok="verification" kode={user.verificationStatus} /></dd>
              </div>
            ) : null}
          </dl>
          <div className="mt-4">
            <FormProfil key={`${user.name}|${user.phone}`} nama={user.name} hp={user.phone} />
          </div>
        </section>
        <section aria-labelledby="j-sandi" className="kartu kaca-tebal p-5">
          <h2 id="j-sandi" className="text-xl">Ganti kata sandi</h2>
          <p className="mt-1 text-sm text-lumut">
            {user.demo
              ? "Anda memakai akun demo bersama, jadi kata sandinya tidak bisa diganti."
              : "Setelah diganti, perangkat lain yang masih masuk dengan akun ini akan diminta masuk lagi."}
          </p>
          <div className="mt-4">
            <FormGantiSandi />
          </div>
        </section>
      </div>
      {k.demo ? (
        <p className="mt-8 text-sm text-lumut">
          Mode demo: ada masalah saat mencoba? Buka <Link href="/debug" className="tautan">Menu Debug</Link> untuk melihat versi, tes koneksi, dan catatan kejadian.
        </p>
      ) : null}
    </div>
  );
}
