import Link from "@/components/Taut";

export default function TidakDitemukan() {
  return (
    <div className="wadah py-20 text-center">
      <p className="eyebrow">Halaman tidak ditemukan</p>
      <h1 className="mt-2 text-3xl">Jalan ini tidak menuju kebun mana pun</h1>
      <p className="mx-auto mt-3 max-w-md text-lumut">
        Alamat yang Anda buka tidak ada atau sudah dipindahkan. Periksa lagi alamatnya, atau mulai dari beranda.
      </p>
      <Link href="/" className="tombol tombol-utama mt-6">
        Ke beranda
      </Link>
    </div>
  );
}
