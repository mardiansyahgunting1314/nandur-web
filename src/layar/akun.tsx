import type { ReactNode } from "react";
import { DaftarPerangkat } from "@/components/DaftarPerangkat";
import { FormGantiSandi } from "@/components/FormGantiSandi";
import { FormNotifikasi } from "@/components/FormNotifikasi";
import { FormProfil } from "@/components/FormProfil";
import { Gagal, JudulHalaman } from "@/components/Keadaan";
import { TautanBagian } from "@/components/KepalaKlien";
import { Lencana } from "@/components/Lencana";
import Link from "@/components/Taut";
import type { Konteks } from "@/lib/konteks";
import { label } from "@/lib/labels";
import type { Preferensi, Role, SesiPerangkat, User } from "@/lib/types";

const BAGIAN = [
  { href: "/akun", teks: "Profil" },
  { href: "/akun/keamanan", teks: "Keamanan" },
  { href: "/akun/hak-akses", teks: "Hak akses" },
  { href: "/akun/notifikasi", teks: "Notifikasi" },
];

/** Akun contoh yang dipakai bersama: kata sandi dan perangkat lain tidak bisa diubah. */
const bersama = (u: User) => Boolean(u.demo || u.isDemo);

function Bingkai({ user, judul, children }: { user: User; judul: string; children: ReactNode }) {
  return (
    <div className="wadah py-8 md:py-10">
      <JudulHalaman judul="Akun saya">{user.name} · {label("role", user.role)}</JudulHalaman>
      <div className="mt-6 grid gap-6 lg:grid-cols-[13rem_1fr] lg:items-start">
        <nav aria-label="Bagian akun" className="kartu -mx-1 overflow-x-auto p-1.5 lg:mx-0">
          <ul className="flex gap-1 whitespace-nowrap lg:flex-col">
            {BAGIAN.map((b) => (
              <li key={b.href}>
                <TautanBagian href={b.href}>{b.teks}</TautanBagian>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-6">
          <h2 className="sr-only">{judul}</h2>
          {bersama(user) ? (
            <p className="kartu p-4 text-sm text-tinta">
              Ini akun bersama untuk mencoba NANDUR. Nama, nomor HP, alamat, foto, dan notifikasi bisa Anda ubah, tetapi kata sandi dan
              perangkat lain tidak. <Link href="/daftar" className="tautan">Daftar akun sendiri</Link> untuk memakai semuanya.
            </p>
          ) : null}
          {children}
        </div>
      </div>
    </div>
  );
}

export async function layarProfil(k: Konteks) {
  const user = await k.wajibPeran("INVESTOR", "FARMER", "BUYER", "ADMIN", "MONITOR");
  return (
    <Bingkai user={user} judul="Profil">
      <section aria-labelledby="j-profil" className="kartu kaca-tebal p-5 sm:p-6">
        <h3 id="j-profil" className="text-xl">Profil</h3>
        <p className="mt-1 text-sm text-lumut">Foto, nama, dan cara menghubungi Anda.</p>
        <div className="mt-5">
          <FormProfil key={user.id} user={user} />
        </div>
        <dl className="mt-6 grid gap-4 border-t border-garis pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-lumut">Email (tidak bisa diubah)</dt>
            <dd className="break-all font-semibold">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-lumut">Peran (tidak bisa diubah)</dt>
            <dd className="font-semibold">{label("role", user.role)}</dd>
          </div>
        </dl>
      </section>
    </Bingkai>
  );
}

export async function layarKeamanan(k: Konteks) {
  const user = await k.wajibPeran("INVESTOR", "FARMER", "BUYER", "ADMIN", "MONITOR");
  const sesi = await k.ambil<SesiPerangkat[]>("/me/sessions");
  return (
    <Bingkai user={user} judul="Keamanan">
      {bersama(user) ? null : (
        <section aria-labelledby="j-sandi" className="kartu kaca-tebal p-5 sm:p-6">
          <h3 id="j-sandi" className="text-xl">Ganti kata sandi</h3>
          <p className="mt-1 text-sm text-lumut">Setelah diganti, perangkat lain yang masih masuk dengan akun ini akan diminta masuk lagi.</p>
          <div className="mt-4 max-w-md">
            <FormGantiSandi />
          </div>
        </section>
      )}
      <section aria-labelledby="j-perangkat" className="kartu kaca-tebal p-5 sm:p-6">
        <h3 id="j-perangkat" className="text-xl">Perangkat yang sedang masuk</h3>
        <p className="mt-1 text-sm text-lumut">Bila ada perangkat yang tidak Anda kenali, keluarkan lalu ganti kata sandi.</p>
        <div className="mt-4">
          {sesi.ok ? <DaftarPerangkat sesi={sesi.data} bersama={bersama(user)} /> : <Gagal pesan="Daftar perangkat belum bisa dimuat. Coba muat ulang halaman ini." />}
        </div>
      </section>
    </Bingkai>
  );
}

const BISA: Record<Role, string[]> = {
  INVESTOR: ["Memilih paket tanam dan memesan pohon", "Memantau pohon, laporan kebun, dan buku dana investasi sendiri", "Mengajukan lahan sendiri untuk ditanami", "Menerima bagi hasil saat panen terjual"],
  FARMER: ["Mengajukan lahan untuk dijadikan paket tanam", "Mengerjakan tugas dan mengirim laporan kebun dari aplikasi HP", "Mencatat panen dan menjualnya di Pasar", "Melihat permintaan pembeli dan pesanan yang masuk"],
  BUYER: ["Melihat hasil panen di Pasar dan memesannya", "Membuat permintaan pasokan untuk Cultivator Online", "Memantau dan menyelesaikan pesanan sendiri"],
  ADMIN: ["Memeriksa akun Cultivator Online dan lahan yang diajukan", "Meninjau laporan kebun dan mencairkan dana per tahap", "Memantau investasi, pesanan, dan buku dana"],
  MONITOR: ["Melihat jadwal kunjungan kebun", "Mencatat kondisi pohon setiap kunjungan, lengkap dengan foto", "Melihat hasil monitoring sebelumnya"],
};
const TIDAK: Record<Role, string> = {
  INVESTOR: "Anda tidak bisa melihat investasi orang lain atau mengubah laporan dari kebun.",
  FARMER: "Anda tidak bisa mencairkan dana sendiri; pencairan dilakukan tim NANDUR setelah laporan disetujui.",
  BUYER: "Anda tidak bisa melihat investasi atau data pribadi Cultivator Online.",
  ADMIN: "Setiap pencairan dan penolakan dicatat atas nama Anda.",
  MONITOR: "Anda tidak bisa melihat data penanam, dana, atau mengubah laporan Cultivator Online.",
};

export async function layarHakAkses(k: Konteks) {
  const user = await k.wajibPeran("INVESTOR", "FARMER", "BUYER", "ADMIN", "MONITOR");
  const v = user.verificationStatus;
  return (
    <Bingkai user={user} judul="Hak akses">
      <section aria-labelledby="j-hak" className="kartu kaca-tebal p-5 sm:p-6">
        <h3 id="j-hak" className="text-xl">Yang bisa Anda lakukan sebagai {label("role", user.role)}</h3>
        <ul className="mt-4 space-y-2 text-sm">
          {BISA[user.role].map((b) => (
            <li key={b} className="flex gap-3">
              <span aria-hidden className="mt-1.5 h-2 w-2 flex-none rounded-full bg-daun-500" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-garis pt-4 text-sm text-lumut">{TIDAK[user.role]} Peran ditetapkan saat mendaftar dan tidak bisa diganti dari sini.</p>
      </section>
      {user.role === "FARMER" ? (
        <section aria-labelledby="j-verif" className="kartu kaca-tebal p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h3 id="j-verif" className="text-xl">Verifikasi akun</h3>
            <Lencana kelompok="verification" kode={v} />
          </div>
          <p className="mt-2 text-sm">
            {v === "VERIFIED"
              ? "Akun Anda sudah diperiksa. Lahan Anda bisa dijadikan paket tanam dan dana bisa dicairkan ke rekening Anda."
              : v === "PENDING"
                ? "Data Anda sedang diperiksa tim NANDUR. Anda akan mendapat kabar setelah selesai."
                : v === "REJECTED"
                  ? `Pengajuan Anda belum bisa disetujui${user.rejectionReason ? `: ${user.rejectionReason}` : "."} Perbaiki datanya, lalu kirim ulang.`
                  : "Lengkapi data diri dan rekening supaya lahan Anda bisa dijadikan paket tanam."}
          </p>
          {v === "VERIFIED" || v === "PENDING" ? null : (
            <Link href="/petani/verifikasi" className="tombol tombol-utama mt-4">
              {v === "REJECTED" ? "Perbaiki dan kirim ulang" : "Lengkapi verifikasi"}
            </Link>
          )}
        </section>
      ) : null}
    </Bingkai>
  );
}

export async function layarNotifikasi(k: Konteks) {
  const user = await k.wajibPeran("INVESTOR", "FARMER", "BUYER", "ADMIN", "MONITOR");
  const pref = await k.ambil<Preferensi>("/me/preferences");
  return (
    <Bingkai user={user} judul="Notifikasi">
      <section aria-labelledby="j-notif" className="kartu kaca-tebal p-5 sm:p-6">
        <h3 id="j-notif" className="text-xl">Notifikasi</h3>
        <p className="mt-1 text-sm text-lumut">Pilih kabar yang ingin Anda terima di aplikasi. Kabar keamanan, seperti kata sandi diubah, selalu dikirim.</p>
        <div className="mt-4">
          {pref.ok ? (
            <FormNotifikasi awal={pref.data} />
          ) : (
            <Gagal pesan="Pengaturan notifikasi belum bisa dimuat. Coba muat ulang halaman ini." />
          )}
        </div>
      </section>
    </Bingkai>
  );
}
