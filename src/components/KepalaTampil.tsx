import Link from "@/components/Taut";
import { label } from "@/lib/labels";
import { STATIS } from "@/lib/target";
import type { Role, User } from "@/lib/types";
import { Logo } from "./Logo";
import { PitaDemo, TautanNav, TombolKeluar } from "./KepalaKlien";

const MENU: Record<Role | "TAMU", { href: string; teks: string }[]> = {
  TAMU: [
    { href: "/paket", teks: "Paket tanam" },
    { href: "/pohon", teks: "Jenis pohon" },
    { href: "/panduan", teks: "Panduan" },
    { href: "/pasar", teks: "Pasar" },
  ],
  INVESTOR: [
    { href: "/penanam", teks: "Ringkasan" },
    { href: "/paket", teks: "Tanam" },
    { href: "/lahan", teks: "Lahan saya" },
    { href: "/panduan", teks: "Panduan" },
    { href: "/pasar", teks: "Pasar" },
  ],
  BUYER: [
    { href: "/pasar", teks: "Pasar" },
    { href: "/pembeli/pesanan", teks: "Pesanan" },
    { href: "/pembeli/permintaan", teks: "Permintaan" },
  ],
  FARMER: [
    { href: "/petani", teks: "Ringkasan" },
    { href: "/petani/permintaan", teks: "Permintaan" },
    { href: "/lahan", teks: "Lahan saya" },
    { href: "/pasar", teks: "Pasar" },
  ],
  ADMIN: [
    { href: "/admin", teks: "Ringkasan" },
    { href: "/admin/petani", teks: "Petani" },
    { href: "/admin/lahan", teks: "Lahan" },
    { href: "/admin/investasi", teks: "Investasi" },
    { href: "/admin/laporan", teks: "Laporan" },
    { href: "/admin/pesanan", teks: "Pesanan" },
    { href: "/admin/buku-dana", teks: "Buku dana" },
  ],
};

/** Kepala halaman. Murni tampilan: pengguna diberikan oleh pembungkus tiap target. */
export function KepalaTampil({ user, memuat = false }: { user: User | null; memuat?: boolean }) {
  const menu = MENU[user?.role ?? "TAMU"];
  return (
    <header className="z-40 text-putih md:sticky md:top-0">
      <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-putih focus:px-3 focus:py-2 focus:text-daun-900">
        Langsung ke isi
      </a>
      {STATIS || user?.demo ? <PitaDemo peranKini={user?.demo ? user.role : null} /> : null}
      <div className="bilah-utama wadah pt-3">
      <div className="kaca-gelap buram flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2 sm:px-5">
        <Link href="/" aria-label="NANDUR, ke beranda" className="flex min-h-11 items-center rounded-md">
          <Logo ragam="gelap" tinggi={30} />
        </Link>
        <div className="order-2 ml-auto flex items-center gap-2 sm:order-3">
          {memuat ? null : user ? (
            <>
              <Link
                href="/akun"
                aria-label={`Akun saya: ${user.name}, ${label("role", user.role)}`}
                className="flex min-h-11 max-w-[9.5rem] flex-col justify-center rounded-md px-2 text-right text-xs leading-tight hover:bg-putih/10 sm:max-w-[14rem]"
              >
                <span className="block truncate font-semibold underline decoration-putih/50 underline-offset-2">
                  <span className="sm:hidden">Akun</span>
                  <span className="hidden sm:inline">{user.name}</span>
                </span>
                <span className="hidden truncate text-daun-100 sm:block">{label("role", user.role)}</span>
              </Link>
              <TombolKeluar />
            </>
          ) : (
            <>
              <Link href="/masuk" className="tombol border-putih/70 text-putih hover:bg-putih/10">
                Masuk
              </Link>
              <Link href="/daftar" className="tombol bg-kunyit-500 text-daun-900 hover:bg-[#f0b93f]">
                Daftar
              </Link>
            </>
          )}
        </div>
        <nav aria-label="Utama" className="order-3 -mx-2 w-[calc(100%+1rem)] overflow-x-auto px-2 sm:order-2 sm:mx-0 sm:w-auto sm:px-0">
          <ul className="flex gap-1 whitespace-nowrap">
            {menu.map((m) => (
              <li key={m.href}>
                <TautanNav href={m.href} persis={m.href === "/admin" || m.href === "/penanam" || m.href === "/petani"}>
                  {m.teks}
                </TautanNav>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      </div>
    </header>
  );
}
