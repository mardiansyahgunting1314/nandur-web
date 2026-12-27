import Link from "@/components/Taut";
import { BingkaiMasuk } from "@/components/BingkaiMasuk";
import { FormMasuk } from "@/components/FormMasuk";
import { Pesan } from "@/components/Keadaan";
import { satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import { jalurAman, tujuanSetelahMasuk } from "@/lib/redirect";

export async function layar(k: Konteks) {
  const sp = k.cari;
  const mentah = satu(sp.next);
  const next = mentah ? jalurAman(mentah, "") || undefined : undefined;
  const user = await k.pengguna();
  if (user) k.alih(tujuanSetelahMasuk(user.role, next));
  const sebab = satu(sp.sebab);
  const pesan = satu(sp.pesan);
  const email = (satu(sp.email) ?? "").slice(0, 200);
  return (
    <BingkaiMasuk
      contoh={k.demo}
      judul="Tanam pohon, pantau dari mana saja."
      ajakan="Masuk untuk melihat pohon, tugas, atau pesanan Anda."
      kaki={
        <>
          Belum punya akun?{" "}
          <Link href={next ? `/daftar?next=${encodeURIComponent(next)}` : "/daftar"} className="tautan">
            Daftar
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {pesan === "sandi-baru" ? (
          <Pesan jenis="baik">Kata sandi baru tersimpan. Masuk dengan kata sandi itu.</Pesan>
        ) : sebab === "sesi-habis" ? (
          <Pesan jenis="info">Sesi Anda sudah berakhir. Masuk lagi untuk melanjutkan.</Pesan>
        ) : sebab === "gangguan" ? (
          <Pesan jenis="gagal">Server sedang tidak bisa dihubungi, jadi sesi Anda belum bisa diperiksa. Coba lagi sebentar lagi.</Pesan>
        ) : next ? (
          <Pesan jenis="info">Masuk dulu untuk membuka halaman yang Anda tuju.</Pesan>
        ) : null}
        <FormMasuk next={next} demo={k.demo} emailAwal={email} />
      </div>
    </BingkaiMasuk>
  );
}
