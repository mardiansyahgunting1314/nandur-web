import type { Metadata } from "next";
import Link from "next/link";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { TabSaring } from "@/components/TabSaring";
import { ambil, wajibPeran } from "@/lib/api.server";
import { tanggal } from "@/lib/format";
import { nomorHalaman, salahSatu, type ParamCari } from "@/lib/halaman";
import { pilihan } from "@/lib/labels";
import type { User } from "@/lib/types";

export const metadata: Metadata = { title: "Petani" };

export default async function PetaniAdmin({ searchParams }: { searchParams: ParamCari }) {
  await wajibPeran("ADMIN");
  const sp = await searchParams;
  const verificationStatus = salahSatu(sp.verificationStatus, ["UNSUBMITTED", "PENDING", "VERIFIED", "REJECTED"] as const);
  const r = await ambil<User[]>("/admin/users", { role: "FARMER", verificationStatus, page: nomorHalaman(sp.page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Admin" judul="Petani">Hanya petani terverifikasi yang boleh memegang paket tanam.</JudulHalaman>
      <div className="mt-6"><TabSaring label="Saring status pemeriksaan" dasar="/admin/petani" nama="verificationStatus" kini={verificationStatus} pilihan={pilihan("verification")} /></div>
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/admin/petani" />
        ) : r.data.length === 0 ? (
          <Kosong judul={verificationStatus === "PENDING" ? "Tidak ada petani yang menunggu" : "Tidak ada petani dengan status ini"}>Pilih status lain di atas untuk melihat petani lainnya.</Kosong>
        ) : (
          <>
            <div className="kartu overflow-x-auto">
              <table className="tabel min-w-[620px]">
                <caption className="sr-only">Daftar petani</caption>
                <thead><tr><th scope="col">Nama</th><th scope="col">Kontak</th><th scope="col">Terdaftar</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Tindakan</span></th></tr></thead>
                <tbody>
                  {r.data.map((u) => (
                    <tr key={u.id}>
                      <th scope="row" className="p-3 text-left font-semibold">{u.name}</th>
                      <td><span className="block">{u.email}</span><span className="angka block text-lumut">{u.phone}</span></td>
                      <td className="whitespace-nowrap">{tanggal(u.createdAt)}</td>
                      <td><Lencana kelompok="verification" kode={u.verificationStatus} /></td>
                      <td className="text-right"><Link href={`/admin/petani/${u.id}`} className="tombol tombol-kedua whitespace-nowrap">{u.verificationStatus === "PENDING" ? "Periksa" : "Lihat"}<span className="sr-only"> {u.name}</span></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Halaman meta={r.meta} dasar="/admin/petani" query={{ verificationStatus }} />
          </>
        )}
      </div>
    </div>
  );
}
