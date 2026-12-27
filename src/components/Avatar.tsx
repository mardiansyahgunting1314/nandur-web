import { alamatBerkas } from "@/lib/media";

export function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  return ((kata[0]?.[0] ?? "") + (kata.length > 1 ? (kata[kata.length - 1][0] ?? "") : "")).toUpperCase() || "?";
}

/** Foto profil; bila belum ada, inisial nama. Murni hiasan: nama selalu tertulis di dekatnya. */
export function Avatar({ nama, url, ukuran = 36 }: { nama: string; url?: string | null; ukuran?: number }) {
  const alamat = alamatBerkas(url);
  const gaya = { width: ukuran, height: ukuran, fontSize: Math.round(ukuran * 0.38) };
  return alamat ? (
    // eslint-disable-next-line @next/next/no-img-element -- berkas unggahan lewat perantara atau data di peramban
    <img src={alamat} alt="" aria-hidden style={gaya} className="flex-none rounded-full border border-putih/70 object-cover" />
  ) : (
    <span aria-hidden style={gaya} className="flex flex-none items-center justify-center rounded-full bg-kunyit-500 font-bold text-daun-900">
      {inisial(nama)}
    </span>
  );
}
