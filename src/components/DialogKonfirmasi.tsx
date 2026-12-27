"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";

/** Konfirmasi untuk uang, pembatalan, dan penolakan. Memakai <dialog> bawaan: fokus terkunci dan Esc menutup. */
export function DialogKonfirmasi({
  buka,
  judul,
  children,
  teksYa,
  teksTidak = "Kembali",
  bahaya = false,
  sibuk = false,
  yaMati = false,
  onYa,
  onTutup,
}: {
  buka: boolean;
  judul: string;
  children: ReactNode;
  teksYa: string;
  teksTidak?: string;
  bahaya?: boolean;
  sibuk?: boolean;
  yaMati?: boolean;
  onYa: () => void;
  onTutup: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (buka && !d.open) d.showModal();
    if (!buka && d.open) d.close();
  }, [buka]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onTutup}
      onCancel={(e) => {
        if (sibuk) e.preventDefault();
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-garis bg-putih p-0 text-tinta"
    >
      <div className="p-5 sm:p-6">
        <h2 id={id} className="text-xl">
          {judul}
        </h2>
        <div className="mt-3 space-y-3 text-sm">{children}</div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="tombol tombol-kedua" onClick={onTutup} disabled={sibuk}>
            {teksTidak}
          </button>
          <button
            type="button"
            className={`tombol ${bahaya ? "tombol-bahaya" : "tombol-utama"}`}
            onClick={onYa}
            disabled={sibuk || yaMati}
          >
            {sibuk ? "Sedang diproses…" : teksYa}
          </button>
        </div>
      </div>
    </dialog>
  );
}
