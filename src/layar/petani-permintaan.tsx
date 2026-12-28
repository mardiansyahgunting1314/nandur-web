import Link from "@/components/Taut";
import { Gagal, Halaman, JudulHalaman, Kosong, Pesan } from "@/components/Keadaan";
import { KartuPermintaan } from "@/components/KartuPermintaan";
import { nomorHalaman } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import type { Demand } from "@/lib/types";

export async function layar(k: Konteks) {
  await k.wajibPeran("FARMER");
  const r = await k.ambil<Demand[]>("/demands", { page: nomorHalaman(k.cari.page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Cultivator Online" judul="Permintaan pembeli">
        Ini yang sedang dicari pembeli. Pakai sebagai petunjuk: hasil panen apa yang laku, berapa banyak, dan di harga berapa.
      </JudulHalaman>
      <div className="mt-6">
        <Pesan jenis="info">
          {k.statis ? (
            <>Punya hasil yang cocok? Pada versi pratinjau ini, tekan &ldquo;Catat panen contoh dan jual di Pasar&rdquo; di <Link href="/petani" className="tautan">Ringkasan</Link>. Pembeli lalu memesannya di Pasar.</>
          ) : (
            <>Punya hasil yang cocok? Catat panen Anda dan jual di Pasar lewat aplikasi NANDUR di HP. Pembeli lalu memesannya di Pasar.</>
          )}
        </Pesan>
      </div>
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/petani/permintaan" />
        ) : r.data.length === 0 ? (
          <Kosong judul="Belum ada permintaan dari pembeli">Permintaan baru akan tampil di sini begitu pembeli membuatnya.</Kosong>
        ) : (
          <>
            <ul className="grid gap-4 lg:grid-cols-2">
              {r.data.map((d) => (
                <KartuPermintaan key={d.id} d={d} tampilPembeli />
              ))}
            </ul>
            <Halaman meta={r.meta} dasar="/petani/permintaan" />
          </>
        )}
      </div>
    </div>
  );
}
