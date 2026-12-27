"use client";
import { useState } from "react";

/** Isian kata sandi dengan tombol "Lihat". Tombolnya berlabel kata, bukan ikon saja. */
export function IsianSandi({
  id,
  name,
  label,
  autoComplete,
  value,
  onChange,
  galat,
  petunjuk,
  deskripsiOleh,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  value: string;
  onChange: (v: string) => void;
  galat?: string;
  petunjuk?: string;
  /** id elemen lain yang menjelaskan isian ini, mis. daftar syarat. */
  deskripsiOleh?: string;
}) {
  const [lihat, setLihat] = useState(false);
  const idBantu = galat ? `${id}-galat` : petunjuk ? `${id}-petunjuk` : undefined;
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={lihat ? "text" : "password"}
          required
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          className="isian pr-28"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={galat ? true : undefined}
          aria-describedby={[idBantu, deskripsiOleh].filter(Boolean).join(" ") || undefined}
        />
        <button
          type="button"
          className="absolute inset-y-1 right-1 rounded-[10px] px-3 text-xs font-semibold text-daun-700 hover:bg-daun-100"
          aria-pressed={lihat}
          aria-controls={id}
          onClick={() => setLihat((v) => !v)}
        >
          {lihat ? "Sembunyikan" : "Lihat"}
        </button>
      </div>
      {galat ? (
        <p id={`${id}-galat`} className="mt-1 text-xs font-semibold text-bahaya">
          {galat}
        </p>
      ) : petunjuk ? (
        <p id={`${id}-petunjuk`} className="petunjuk">
          {petunjuk}
        </p>
      ) : null}
    </div>
  );
}
