import Link from "@/components/Taut";
import { FormVerifikasi } from "@/components/FormVerifikasi";
import { Pesan } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";

const PENJELASAN = {
  UNSUBMITTED: "Akun Anda belum diverifikasi. Isi data di bawah ini supaya lahan Anda bisa dipakai untuk paket tanam dan dana bisa dicairkan ke rekening Anda.",
  PENDING: "Data Anda sudah kami terima dan sedang diperiksa admin. Anda tidak perlu melakukan apa-apa; hasilnya muncul di halaman ini.",
  VERIFIED: "Akun Anda sudah terverifikasi. Lahan Anda bisa dipakai untuk paket tanam dan dana bisa dicairkan ke rekening Anda.",
  REJECTED: "Data Anda belum bisa diterima. Perbaiki sesuai alasan di bawah, lalu kirim lagi.",
} as const;

export async function layar(k: Konteks) {
  const user = await k.wajibPeran("FARMER");
  const status = user.verificationStatus;
  // Alasan penolakan tidak ada di objek User pada kontrak; ditampilkan bila API menyertakannya.
  const alasan = (user as { rejectionReason?: string | null }).rejectionReason;
  const bisaIsi = status === "UNSUBMITTED" || status === "REJECTED";
  return (
    <div className="wadah py-10">
      <div className="mx-auto max-w-2xl">
        <nav aria-label="Jejak" className="text-sm text-lumut">
          <Link href="/petani" className="tautan">Ringkasan</Link>
          <span aria-hidden className="mx-2">/</span>
          <span>Verifikasi akun</span>
        </nav>
        <h1 className="mt-3 text-2xl">Verifikasi akun Cultivator Online</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2"><span className="text-lumut">Status sekarang:</span><Lencana kelompok="verification" kode={status} /></p>
        <div className="mt-6 space-y-4">
          {satu(k.cari.pesan) === "terkirim" && status === "PENDING" ? <Pesan jenis="baik">Data terkirim. Admin akan memeriksanya.</Pesan> : null}
          <p>{PENJELASAN[status]}</p>
          {status === "REJECTED" ? (
            <Pesan jenis="gagal"><span className="font-semibold">Alasan ditolak:</span> {alasan || "Admin tidak menuliskan alasan. Periksa lagi NIK, foto KTP, dan data rekening Anda."}</Pesan>
          ) : null}
          {bisaIsi ? (
            <>
              <p className="text-sm text-lumut">
                Data ini dipakai untuk memastikan Anda orang yang sama dengan pemilik rekening. Hanya admin NANDUR yang bisa melihatnya, dan nomornya ditampilkan tersamar.
              </p>
              <div className="kartu kaca-tebal p-5"><FormVerifikasi namaAkun={user.name} /></div>
            </>
          ) : (
            <Link href={status === "VERIFIED" ? "/lahan" : "/petani"} className="tombol tombol-kedua">
              {status === "VERIFIED" ? "Buka Lahan saya" : "Kembali ke ringkasan"}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
