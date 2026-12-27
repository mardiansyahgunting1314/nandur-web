"use client";

export default function Galat({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wadah py-16">
      <div role="alert" className="mx-auto max-w-xl rounded-xl border border-bahaya bg-bahaya-100 p-6">
        <h1 className="text-xl">Halaman ini belum bisa ditampilkan</h1>
        <p className="mt-2 text-sm">
          Kemungkinan server NANDUR sedang tidak bisa dihubungi. Periksa sambungan internet Anda, lalu coba lagi.
          Bila masih gagal, coba beberapa menit lagi.
        </p>
        {error.digest ? <p className="mt-2 text-xs text-lumut">Kode rujukan: {error.digest}</p> : null}
        <button type="button" className="tombol tombol-utama mt-4" onClick={() => reset()}>
          Coba lagi
        </button>
      </div>
    </div>
  );
}
