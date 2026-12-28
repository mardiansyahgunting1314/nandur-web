import { FormPermintaan } from "@/components/FormPermintaan";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { KartuPermintaan } from "@/components/KartuPermintaan";
import { TombolAksi } from "@/components/TombolAksi";
import { nomorHalaman } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import type { Demand } from "@/lib/types";

export async function layar(k: Konteks) {
  await k.wajibPeran("BUYER");
  const r = await k.ambil<Demand[]>("/demands", { page: nomorHalaman(k.cari.page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Pembeli" judul="Permintaan saya">
        Belum menemukan yang Anda cari di Pasar? Tulis kebutuhan Anda di sini. Cultivator Online melihatnya dan bisa menyiapkan hasil panen yang cocok.
      </JudulHalaman>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem] lg:items-start">
        <section aria-labelledby="j-daftar" className="min-w-0">
          <h2 id="j-daftar" className="text-xl">Permintaan yang sudah Anda buat</h2>
          <div className="mt-4">
            {!r.ok ? (
              <Gagal pesan={r.galat.message} ulang="/pembeli/permintaan" />
            ) : r.data.length === 0 ? (
              <Kosong judul="Belum ada permintaan">Isi formulir &ldquo;Buat permintaan&rdquo; untuk memberi tahu Cultivator Online apa yang Anda butuhkan.</Kosong>
            ) : (
              <>
                <ul className="space-y-4">
                  {r.data.map((d) => (
                    <KartuPermintaan
                      key={d.id}
                      d={d}
                      aksi={
                        d.status === "OPEN" ? (
                          <TombolAksi
                            jalur={`demands/${d.id}/close`}
                            teks="Tutup permintaan"
                            ragam="kedua"
                            berhasil="Permintaan ditutup."
                            konfirmasi={{
                              judul: "Tutup permintaan ini?",
                              teksYa: "Ya, tutup",
                              isi: <p>Permintaan {d.commodity} tidak akan terlihat lagi oleh Cultivator Online. Permintaan yang sudah ditutup tidak bisa dibuka kembali; Anda bisa membuat yang baru kapan saja.</p>,
                            }}
                          />
                        ) : undefined
                      }
                    />
                  ))}
                </ul>
                <Halaman meta={r.meta} dasar="/pembeli/permintaan" />
              </>
            )}
          </div>
        </section>
        <section aria-labelledby="j-buat" className="kartu kaca-tebal p-5">
          <h2 id="j-buat" className="text-xl">Buat permintaan</h2>
          <p className="mt-1 text-sm text-lumut">Ini bukan pesanan. Tidak ada uang yang berpindah saat Anda membuat permintaan.</p>
          <div className="mt-5">
            <FormPermintaan />
          </div>
        </section>
      </div>
    </div>
  );
}
