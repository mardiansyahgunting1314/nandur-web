import Link from "@/components/Taut";
import { label } from "@/lib/labels";
import type { Role, User } from "@/lib/types";
import { Logo } from "./Logo";
import { GantiPeran, TautanNav, TombolKeluar } from "./KepalaKlien";

const MENU: Record<Role | "TAMU", { href: string; teks: string }[]> = {
  TAMU: [
    { href: "/paket", teks: "Paket tanam" },
    { href: "/pohon", teks: "Jenis pohon" },
    { href: "/pasar", teks: "Pasar" },
  ],
  INVESTOR: [
    { href: "/penanam", teks: "Ringkasan" },
    { href: "/paket", teks: "Tanam" },
    { href: "/pohon", teks: "Jenis pohon" },
    { href: "/pasar", teks: "Pasar" },
  ],
  BUYER: [
    { href: "/pasar", teks: "Pasar" },
    { href: "/pembeli/pesanan", teks: "Pesanan" },
  ],
  FARMER: [
    { href: "/petani", teks: "Ringkasan" },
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
    <header className="bg-daun-900 text-putih">
      <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-putih focus:px-3 focus:py-2 focus:text-daun-900">
        Langsung ke isi
      </a>
      {user?.demo ? <GantiPeran peranKini={user.role} /> : null}
      <div className="wadah flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
        <Link href="/" aria-label="NANDUR, ke beranda" className="mr-auto flex min-h-11 items-center rounded-md sm:mr-0">
          <Logo ragam="gelap" tinggi={30} />
        </Link>
        <div className="order-2 flex items-center gap-2 sm:order-3 sm:ml-auto">
          {memuat ? null : user ? (
            <>
              <span className="hidden text-right text-xs leading-tight md:block">
                <span className="block font-semibold">{user.name}</span>
                <span className="block text-daun-100">{label("role", user.role)}</span>
              </span>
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
        <nav aria-label="Utama" className="order-3 -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 sm:order-2 sm:mx-0 sm:w-auto sm:px-0">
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
    </header>
  );
}
