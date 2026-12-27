/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { TabSaring } from "@/components/TabSaring";
import { TombolAksi } from "@/components/TombolAksi";
import { ambil, wajibPeran } from "@/lib/api.server";
import { angka, hektare, tanggal } from "@/lib/format";
import { nomorHalaman, salahSatu, type ParamCari } from "@/lib/halaman";
import { label, pilihan } from "@/lib/labels";
import { alamatBerkas } from "@/lib/media";
import type { Land } from "@/lib/types";

export const metadata: Metadata = { title: "Lahan" };

export default async function LahanAdmin({ searchParams }: { searchParams: ParamCari }) {
  await wajibPeran("ADMIN");
  const sp = await searchParams;
  const status = salahSatu(sp.status, ["DRAFT", "SUBMITTED", "VERIFIED", "REJECTED"] as const);
  const r = await ambil<Land[]>("/admin/lands", { status, page: nomorHalaman(sp.page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Admin" judul="Lahan">Paket tanam hanya bisa diterbitkan di lahan yang sudah terverifikasi.</JudulHalaman>
      <div className="mt-6"><TabSaring label="Saring status lahan" dasar="/admin/lahan" nama="status" kini={status} pilihan={pilihan("landStatus")} /></div>
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/admin/lahan" />
        ) : r.data.length === 0 ? (
          <Kosong judul={status === "SUBMITTED" ? "Tidak ada lahan yang menunggu" : "Tidak ada lahan dengan status ini"}>Pilih status lain di atas untuk melihat lahan lainnya.</Kosong>
        ) : (
          <>
            <ul className="space-y-4">
              {r.data.map((l) => (
                <li key={l.id} className="kartu p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-lumut">{label("landPurpose", l.purpose)} · diajukan {tanggal(l.createdAt)}</p>
                      <h2 className="mt-0.5 text-lg">{l.name}</h2>
                      <p className="text-sm text-lumut">Pemilik: {l.ownerName} · {l.district}, {l.regency}, {l.province}</p>
                    </div>
                    <Lencana kelompok="landStatus" kode={l.status} />
                  </div>
                  <dl className="mt-3 grid gap-x-6 gap-y-2 border-t border-garis pt-3 text-sm sm:grid-cols-4">
                    <div><dt className="text-xs text-lumut">Luas</dt><dd className="angka font-semibold">{hektare(l.areaHa)}</dd></div>
                    <div><dt className="text-xs text-lumut">Ketinggian</dt><dd className="angka font-semibold">{angka(l.elevationM)} mdpl · {label("zone", l.zone)}</dd></div>
                    <div><dt className="text-xs text-lumut">Tanah</dt><dd className="font-semibold text-jati-600">{l.soilType}{l.soilPh !== null ? `, pH ${angka(l.soilPh, 1)}` : ""}</dd></div>
                    <div><dt className="text-xs text-lumut">Titik lokasi</dt><dd><a className="tautan angka" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${l.lat}&mlon=${l.lng}#map=15/${l.lat}/${l.lng}`}>{l.lat.toFixed(4)}, {l.lng.toFixed(4)}<span className="sr-only"> (buka peta di tab baru)</span></a></dd></div>
                    <div className="sm:col-span-2"><dt className="text-xs text-lumut">Alamat</dt><dd>{l.address}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-xs text-lumut">Akses dan sarana</dt><dd>{[l.access, ...l.infrastructure].filter(Boolean).join(" · ") || "Tidak diisi"}</dd></div>
                  </dl>
                  <div className="mt-3 grid gap-4 border-t border-garis pt-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-lumut">Dokumen</p>
                      {l.documents?.length ? (
                        <ul className="mt-1 space-y-1">
                          {l.documents.map((d) => (
                            <li key={d.uploadId}><a className="tautan" target="_blank" rel="noreferrer" href={alamatBerkas(d.uploadId) ?? "#"}>{label("documentType", d.type)}<span className="sr-only"> lahan {l.name}</span> (buka di tab baru)</a></li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-lumut">Belum ada dokumen yang diunggah.</p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-lumut">Foto lahan</p>
                      {l.photoIds.length ? (
                        <ul className="mt-1 flex flex-wrap gap-2">
                          {l.photoIds.map((f, n) => {
                            const src = alamatBerkas(f);
                            return src ? <li key={f}><a href={src} target="_blank" rel="noreferrer" className="block rounded-md"><img src={src} alt={`Foto ${n + 1} lahan ${l.name} (buka ukuran penuh)`} loading="lazy" className="h-20 w-20 rounded-md border border-garis bg-kabut object-cover" /></a></li> : null;
                          })}
                        </ul>
                      ) : (
                        <p className="mt-1 text-lumut">Belum ada foto.</p>
                      )}
                    </div>
                  </div>
                  {l.status === "REJECTED" && l.rejectionReason ? <p className="mt-3 border-l-4 border-bahaya pl-3 text-sm"><span className="font-semibold">Alasan ditolak:</span> {l.rejectionReason}</p> : null}
                  {l.status === "SUBMITTED" ? (
                    <div className="mt-4 flex flex-wrap gap-3 border-t border-garis pt-4">
                      <TombolAksi
                        jalur={`admin/lands/${l.id}/review`}
                        body={{ approve: true }}
                        teks="Setujui lahan"
                        konfirmasi={{ judul: `Setujui lahan ${l.name}?`, teksYa: "Ya, setujui", isi: <p>Lahan yang disetujui bisa dipakai untuk paket tanam. Pastikan dokumen dan lokasinya sudah Anda periksa.</p> }}
                      />
                      <TombolAksi
                        jalur={`admin/lands/${l.id}/review`}
                        body={{ approve: false }}
                        teks="Tolak"
                        ragam="bahaya"
                        alasan={{ kunci: "reason", label: "Alasan penolakan (wajib)" }}
                        konfirmasi={{ judul: `Tolak lahan ${l.name}?`, teksYa: "Tolak lahan", bahaya: true, isi: <p>Pemilik lahan akan melihat alasan Anda dan bisa memperbaiki lalu mengajukan lagi.</p> }}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
            <Halaman meta={r.meta} dasar="/admin/lahan" query={{ status }} />
          </>
        )}
      </div>
    </div>
  );
}
