import Link from "@/components/Taut";
import { BingkaiMasuk } from "@/components/BingkaiMasuk";
import { FormDaftar } from "@/components/FormDaftar";
import { salahSatu, satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import { berandaPeran, jalurAman } from "@/lib/redirect";

export async function layar(k: Konteks) {
  const sp = k.cari;
  const user = await k.pengguna();
  if (user) k.alih(berandaPeran(user.role));
  const mentah = satu(sp.next);
  const next = mentah ? jalurAman(mentah, "") || undefined : undefined;
  const peran = salahSatu(sp.peran, ["INVESTOR", "FARMER", "BUYER"] as const) ?? "INVESTOR";
  return (
    <BingkaiMasuk
      judul="Buat akun NANDUR"
      ajakan="Dua langkah singkat. Anda bisa langsung mencoba setelahnya."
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
