"use client";

export default function Galat({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wadah py-16">
      <div role="alert" className="mx-auto max-w-xl rounded-xl border border-bahaya bg-bahaya-100 p-6">
        <h1 className="text-xl">Halaman ini belum bisa ditampilkan</h1>
        <p className="mt-2 text-sm">
          Ada yang tidak beres. Coba lagi. Bila masih gagal, buka Diagnostik di kaki halaman lalu mulai ulang data contoh.
        </p>
        <button type="button" className="tombol tombol-utama mt-4" onClick={() => reset()}>
          Coba lagi
        </button>
      </div>
    </div>
  );
}
