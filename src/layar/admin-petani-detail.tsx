/* eslint-disable @next/next/no-img-element */
import type { Konteks } from "@/lib/konteks";
import Link from "@/components/Taut";
import { Gagal } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { TombolAksi } from "@/components/TombolAksi";
import { tanggal } from "@/lib/format";
import { alamatBerkas } from "@/lib/media";
import type { AdminUserDetail } from "@/lib/types";


export async function layar(k: Konteks) {
  await k.wajibPeran("ADMIN");
  const { id } = k.params;
  const r = await k.ambil<AdminUserDetail>(`/admin/users/${encodeURIComponent(id)}`);
  if (!r.ok) {
    if (r.galat.status === 404) k.tidakAda();
    return <div className="wadah py-10"><Gagal pesan={r.galat.message} ulang={`/admin/petani/${id}`} /></div>;
  }
  const u = r.data;
  const v = u.verification ?? u;
  const ktp = alamatBerkas(v.ktpUploadId);
  const noKtp = v.idNumberMasked ?? v.idNumber;
  const noRek = v.bankAccountMasked ?? v.bankAccount;
  const adaData = Boolean(noKtp || noRek || v.ktpUploadId);
  return (
    <div className="wadah py-8">
      <nav aria-label="Jejak" className="text-sm">
        <Link href="/admin/petani" className="tautan">Cultivator Online</Link>
        <span aria-hidden className="mx-2 text-lumut">/</span>
        <span className="text-lumut">{u.name}</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl">{u.name}</h1>
        <Lencana kelompok="verification" kode={u.verificationStatus} />
      </div>
      <p className="mt-1 text-lumut">{u.email} · <span className="angka">{u.phone}</span> · terdaftar {tanggal(u.createdAt)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="j-data" className="kartu p-5">
          <h2 id="j-data" className="text-xl">Data yang diajukan</h2>
          {!adaData ? (
            <p className="mt-3 text-sm text-lumut">Cultivator Online ini belum mengirim data KTP dan rekening.</p>
          ) : (
            <dl className="mt-3 divide-y divide-garis border-y border-garis text-sm">
              {[
                ["Nomor KTP", noKtp],
                ["Bank", v.bankName],
                ["Nomor rekening", noRek],
                ["Nama pemilik rekening", v.bankHolder],
              ].map(([k, nilai]) => (
                <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-lumut">{k}</dt><dd className="angka text-right font-semibold">{nilai || "Tidak diisi"}</dd></div>
              ))}
            </dl>
          )}
          <p className="petunjuk">Nomor disamarkan oleh server. Data ini rahasia: jangan disalin ke luar NANDUR.</p>
        </section>
        <section aria-labelledby="j-ktp" className="kartu p-5">
          <h2 id="j-ktp" className="text-xl">Foto KTP</h2>
          {ktp ? (
            <a href={ktp} target="_blank" rel="noreferrer" className="mt-3 block rounded-md">
              <img src={ktp} alt={`Foto KTP ${u.name} (buka ukuran penuh)`} className="max-h-72 w-full rounded-md border border-garis bg-kabut object-contain" />
            </a>
          ) : (
            <p className="mt-3 text-sm text-lumut">Foto KTP belum diunggah.</p>
          )}
        </section>
      </div>

      {u.verificationStatus === "REJECTED" && v.rejectionReason ? (
        <p className="mt-6 border-l-4 border-bahaya pl-3 text-sm"><span className="font-semibold">Alasan ditolak:</span> {v.rejectionReason}</p>
      ) : null}

      {u.verificationStatus === "PENDING" ? (
        <section aria-labelledby="j-putus" className="mt-8">
          <h2 id="j-putus" className="text-xl">Keputusan</h2>
          <p className="mt-1 text-sm text-lumut">Cocokkan nama di KTP dengan nama pemilik rekening sebelum menyetujui.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <TombolAksi
              jalur={`admin/users/${u.id}/verify`}
              body={{ approve: true }}
              teks="Setujui Cultivator Online"
              konfirmasi={{ judul: `Setujui ${u.name}?`, teksYa: "Ya, setujui", isi: <p>Setelah disetujui, {u.name} bisa ditunjuk sebagai Cultivator Online pada paket tanam dan menerima pencairan dana.</p> }}
            />
            <TombolAksi
              jalur={`admin/users/${u.id}/verify`}
              body={{ approve: false }}
              teks="Tolak"
              ragam="bahaya"
              alasan={{ kunci: "reason", label: "Alasan penolakan (wajib)" }}
              konfirmasi={{ judul: `Tolak pengajuan ${u.name}?`, teksYa: "Tolak pengajuan", bahaya: true, isi: <p>Cultivator Online akan diberi tahu dan bisa mengajukan ulang setelah memperbaiki datanya.</p> }}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
