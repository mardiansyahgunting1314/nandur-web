import Link from "@/components/Taut";
import { BingkaiMasuk } from "@/components/BingkaiMasuk";
import { FormDaftar } from "@/components/FormDaftar";
import { satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import { kodePeran } from "@/lib/pilihan-peran";
import { berandaPeran, jalurAman } from "@/lib/redirect";

export async function layar(k: Konteks) {
  const sp = k.cari;
  const user = await k.pengguna();
  if (user) k.alih(berandaPeran(user.role));
  const mentah = satu(sp.next);
  const next = mentah ? jalurAman(mentah, "") || undefined : undefined;
  const peran = kodePeran(satu(sp.peran));
  return (
    <BingkaiMasuk
      contoh={k.demo}
      judul="Buat akun NANDUR"
      kaki={
        <>
          Sudah punya akun?{" "}
          <Link href={next ? `/masuk?next=${encodeURIComponent(next)}` : "/masuk"} className="tautan">
            Masuk
          </Link>
        </>
      }
    >
      <FormDaftar next={next} peranAwal={peran} />
    </BingkaiMasuk>
  );
}
