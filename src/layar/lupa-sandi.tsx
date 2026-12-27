import Link from "@/components/Taut";
import { BingkaiMasuk } from "@/components/BingkaiMasuk";
import { FormLupaSandi } from "@/components/FormLupaSandi";
import { satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import { berandaPeran } from "@/lib/redirect";

export async function layar(k: Konteks) {
  const user = await k.pengguna();
  if (user) k.alih(berandaPeran(user.role));
  const email = (satu(k.cari.email) ?? "").slice(0, 200);
  return (
    <BingkaiMasuk
      judul="Lupa kata sandi"
      ajakan="Tiga langkah: email, kode, lalu kata sandi baru."
      kaki={
        <>
          Sudah ingat?{" "}
          <Link href="/masuk" className="tautan">
            Kembali ke Masuk
          </Link>
        </>
      }
    >
      <FormLupaSandi emailAwal={email} />
    </BingkaiMasuk>
  );
}
