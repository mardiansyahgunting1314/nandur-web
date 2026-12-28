import Link from "@/components/Taut";
import { Gagal, JudulHalaman, Kosong, Pesan } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { TombolAksi } from "@/components/TombolAksi";
import { angka, hektare, tanggal } from "@/lib/format";
import { satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import { label } from "@/lib/labels";
import type { Land } from "@/lib/types";

const PESAN: Record<string, string> = {
  tersimpan: "Lahan tersimpan sebagai draf. Ajukan bila datanya sudah lengkap.",
  diajukan: "Lahan sudah diajukan. Admin akan memeriksanya, dan hasilnya muncul di halaman ini.",
};

export async function layar(k: Konteks) {
  const user = await k.wajibPeran("INVESTOR", "FARMER");
  const r = await k.ambil<Land[]>("/lands", { pageSize: 50 });
  const pesan = PESAN[satu(k.cari.pesan) ?? ""];
  const petani = user.role === "FARMER";
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow={petani ? "Cultivator Online" : "Penanam"} judul="Lahan saya" aksi={<Link href="/lahan/baru" className="tombol tombol-utama">Tambah lahan</Link>}>
        {petani
          ? "Daftarkan lahan yang Anda kelola. Setelah diperiksa admin, lahan bisa dipakai untuk paket tanam sebagai lahan mitra."
          : "Punya lahan sendiri? Daftarkan di sini supaya bisa ditanami dan dirawat Cultivator Online NANDUR."}
      </JudulHalaman>
      <div className="mt-6 space-y-4">
        {pesan ? <Pesan jenis="baik">{pesan}</Pesan> : null}
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/lahan" />
        ) : r.data.length === 0 ? (
          <Kosong judul="Belum ada lahan" aksi={{ href: "/lahan/baru", teks: "Tambah lahan pertama" }}>
            Isi lokasi, kondisi, serta foto dan dokumen lahan. Mengisinya sekitar 5 menit dan bisa disimpan dulu sebagai draf.
          </Kosong>
        ) : (
          <ul className="space-y-4">
            {r.data.map((l) => (
              <li key={l.id} className="kartu p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-lumut">{label("landPurpose", l.purpose)} · dibuat {tanggal(l.createdAt)}</p>
                    <h2 className="mt-0.5 text-lg">{l.name}</h2>
                    <p className="text-sm text-lumut">{l.district}, {l.regency}, {l.province}</p>
                  </div>
                  <Lencana kelompok="landStatus" kode={l.status} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-garis pt-3 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs text-lumut">Luas</dt><dd className="angka font-semibold">{hektare(l.areaHa)}</dd></div>
                  <div><dt className="text-xs text-lumut">Ketinggian</dt><dd className="angka font-semibold">{angka(l.elevationM)} mdpl</dd></div>
                  <div><dt className="text-xs text-lumut">Zona</dt><dd className="font-semibold">{label("zone", l.zone)}</dd></div>
                  <div><dt className="text-xs text-lumut">Foto dan dokumen</dt><dd className="angka font-semibold">{angka(l.photoIds.length)} foto · {angka(l.documents?.length ?? 0)} dokumen</dd></div>
                </dl>
                {l.status === "REJECTED" ? (
                  <div className="mt-3 border-l-4 border-bahaya pl-3 text-sm">
                    <p><span className="font-semibold">Alasan ditolak:</span> {l.rejectionReason ?? "Admin tidak menuliskan alasan. Periksa lagi kelengkapan data lahan."}</p>
                    <p className="mt-1 text-lumut">Perbaiki sesuai alasan di atas, lalu ajukan lagi.</p>
                  </div>
                ) : l.status === "SUBMITTED" ? (
                  <p className="mt-3 text-sm text-lumut">Sedang menunggu pemeriksaan admin. Data lahan tidak bisa diubah sampai ada hasilnya.</p>
                ) : l.status === "VERIFIED" ? (
                  <p className="mt-3 text-sm text-lumut">
                    {petani
                      ? "Lahan ini sudah bisa dipakai. Admin akan menyusun paket tanam di lahan ini dan mengabari Anda."
                      : "Lahan ini sudah bisa dipakai. Admin akan menyiapkan paket tanam khusus untuk lahan Anda dan mengabari Anda."}
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-lumut">Masih draf. Lengkapi datanya, lalu ajukan untuk diperiksa.</p>
                )}
                {l.status === "DRAFT" || l.status === "REJECTED" ? (
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-garis pt-4">
                    <Link href={`/lahan/ubah?id=${l.id}`} className="tombol tombol-kedua">
                      {l.status === "REJECTED" ? "Perbaiki dan ajukan lagi" : "Lanjutkan"}
                      <span className="sr-only"> lahan {l.name}</span>
                    </Link>
                    {l.status === "DRAFT" ? (
                      <TombolAksi
                        jalur={`lands/${l.id}/submit`}
                        teks="Ajukan untuk diperiksa"
                        ragam="kedua"
                        setelah="/lahan?pesan=diajukan"
                        konfirmasi={{
                          judul: `Ajukan lahan ${l.name}?`,
                          teksYa: "Ya, ajukan",
                          isi: <p>Lahan akan diperiksa admin NANDUR. Selama menunggu, data lahan tidak bisa diubah.</p>,
                        }}
                      />
                    ) : null}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
