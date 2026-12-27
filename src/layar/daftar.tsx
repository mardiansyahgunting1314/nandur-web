import Link from "@/components/Taut";
import { FormDaftar } from "@/components/FormDaftar";
import type { Konteks } from "@/lib/konteks";
import { salahSatu, satu } from "@/lib/halaman";
import { berandaPeran, jalurAman } from "@/lib/redirect";


export async function layar(k: Konteks) {
  const sp = k.cari;
  const user = await k.pengguna();
  if (user) k.alih(berandaPeran(user.role));
  const mentah = satu(sp.next);
  const next = mentah ? jalurAman(mentah, "") || undefined : undefined;
  const peran = salahSatu(sp.peran, ["INVESTOR", "FARMER", "BUYER"] as const) ?? "INVESTOR";
  if (k.statis) {
    return (
      <div className="wadah py-10">
        <div className="mx-auto max-w-md">
          <h1 className="text-2xl">Pendaftaran dimatikan pada demo ini</h1>
          <p className="mt-2 text-lumut">
            Demo ini berjalan di peramban Anda dengan data contoh dan tidak menyimpan akun sungguhan, jadi tidak ada
            formulir pendaftaran. Pakai akun demo untuk mencoba semua peran: penanam, petani, pembeli, dan admin.
          </p>
          <Link href="/masuk" className="tombol tombol-utama mt-6">Masuk dengan akun demo</Link>
        </div>
      </div>
    );
  }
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
