"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { bacaCatatan, hapusCatatan } from "@/lib/catatan";
import { infoDebug, tesKoneksi } from "@/lib/klien";
import { TombolMulaiUlang } from "./KepalaKlien";
import { STATIS } from "@/lib/target";

type Catatan = ReturnType<typeof bacaCatatan>[number];
type Info = Awaited<ReturnType<typeof infoDebug>>;
type Tes = Awaited<ReturnType<typeof tesKoneksi>>;

const KUNCI_DEMO = "nandur-demo:keadaan";

function jam(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

/** Ukuran data demo di peramban ini, atau null bila tidak ada atau tidak bisa dibaca. */
function ukuranDemo(): string | null {
  try {
    const isi = window.localStorage.getItem(KUNCI_DEMO);
    if (!isi) return null;
    const kb = isi.length / 1024;
    return kb < 1024 ? `${Math.max(1, Math.round(kb))} KB` : `${(kb / 1024).toFixed(1).replace(".", ",")} MB`;
  } catch {
    return null;
  }
}

// Lapis pengaman terakhir: apa pun yang tampak seperti email, token, atau kode disamarkan sebelum disalin.
function samarkan(teks: string): string {
  return teks
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email]")
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, "[disamarkan]")
    .replace(/\b\d{6,}\b/g, "[angka]");
}

function Baris({ nama, children }: { nama: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[11rem_1fr]">
      <dt className="text-sm text-lumut">{nama}</dt>
      <dd className="min-w-0 break-words font-semibold">{children}</dd>
    </div>
  );
}

export function PanelDebug({ nama, peran }: { nama: string | null; peran: string | null }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [gagalInfo, setGagalInfo] = useState(false);
  const [tes, setTes] = useState<Tes | null>(null);
  const [menguji, setMenguji] = useState(false);
  const [catatan, setCatatan] = useState<Catatan[]>([]);
  const [ukuran, setUkuran] = useState<string | null>(null);
  const [tersalin, setTersalin] = useState<"ya" | "gagal" | null>(null);
  const cadangan = useRef<HTMLTextAreaElement>(null);

  const muatCatatan = useCallback(() => setCatatan(bacaCatatan().slice(0, 50)), []);

  useEffect(() => {
    let batal = false;
    infoDebug()
      .then((i) => {
        if (!batal) setInfo(i);
      })
      .catch(() => {
        if (!batal) setGagalInfo(true);
      });
    // Dibaca setelah tampil, karena catatan dan simpanan demo hanya ada di peramban.
    const t = setTimeout(() => {
      if (batal) return;
      muatCatatan();
      if (STATIS) setUkuran(ukuranDemo());
    }, 0);
    return () => {
      batal = true;
      clearTimeout(t);
    };
  }, [muatCatatan]);

  async function uji() {
    setMenguji(true);
    setTes(null);
    try {
      setTes(await tesKoneksi());
    } catch {
      setTes({ ok: false, ms: 0, keterangan: "Tes tidak bisa dijalankan. Muat ulang halaman, lalu coba lagi." });
    }
    setMenguji(false);
    muatCatatan();
  }

  function teksSalin(): string {
    const baris = [
      "Info diagnostik NANDUR (web)",
      `Waktu: ${new Date().toISOString()}`,
      `Versi: ${info?.versi ?? "tidak diketahui"}`,
      `Target: ${info ? (info.target === "statis" ? "statis di peramban" : "aplikasi server") : "tidak diketahui"}`,
      `Alamat server: ${info?.alamatServer ?? "tidak diketahui"}`,
      `Mode coba: ${info ? (info.demo ? "ya" : "tidak") : "tidak diketahui"}`,
      `Peran aktif: ${peran ?? "belum masuk"}`,
      `Tes koneksi: ${tes ? `${tes.ok ? "berhasil" : "gagal"}, ${tes.ms} ms, ${tes.keterangan}` : "belum dijalankan"}`,
      ...(STATIS ? [`Data contoh tersimpan: ${ukuran ?? "tidak ada"}`] : []),
      `Peramban: ${typeof navigator === "undefined" ? "-" : navigator.userAgent}`,
      `Layar: ${typeof window === "undefined" ? "-" : `${window.innerWidth}x${window.innerHeight}`}`,
      "",
      `Catatan kejadian (${catatan.length} terakhir, terbaru di atas):`,
      ...catatan.map((c) => `${c.waktu} | ${c.jenis} | ${c.teks}${c.status !== undefined ? ` | ${c.status}` : ""}${c.ms !== undefined ? ` | ${c.ms} ms` : ""}`),
    ];
    return samarkan(baris.join("\n"));
  }

  async function salin() {
    const teks = teksSalin();
    try {
      await navigator.clipboard.writeText(teks);
      setTersalin("ya");
      return;
    } catch {
      // Lanjut ke cara cadangan di bawah.
    }
    const kotak = cadangan.current;
    if (kotak) {
      kotak.value = teks;
      kotak.hidden = false;
      kotak.focus();
      kotak.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      setTersalin(ok ? "ya" : "gagal");
      if (ok) kotak.hidden = true;
    } else {
      setTersalin("gagal");
    }
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="j-info" className="kartu kaca-tebal p-5">
        <h2 id="j-info" className="text-xl">Aplikasi</h2>
        {gagalInfo ? (
          <p role="alert" className="mt-2 text-sm font-semibold text-bahaya">Keterangan aplikasi belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.</p>
        ) : null}
        <dl className="mt-2 divide-y divide-garis">
          <Baris nama="Versi aplikasi">{info ? <span className="angka">{info.versi}</span> : gagalInfo ? "Tidak diketahui" : "Memuat…"}</Baris>
          <Baris nama="Target">{info ? (info.target === "statis" ? "Statis di peramban" : "Aplikasi server") : gagalInfo ? "Tidak diketahui" : "Memuat…"}</Baris>
          <Baris nama="Alamat server">{info ? info.alamatServer : gagalInfo ? "Tidak diketahui" : "Memuat…"}</Baris>
          <Baris nama="Peran aktif">{peran ? `${peran}${nama ? ` (${nama})` : ""}` : "Belum masuk"}</Baris>
          {STATIS ? <Baris nama="Data contoh tersimpan">{ukuran ?? "Belum ada"}</Baris> : null}
        </dl>
        {STATIS ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="petunjuk !mt-0">Data contoh hanya ada di peramban ini.</p>
            <TombolMulaiUlang className="tombol tombol-kedua" />
          </div>
        ) : null}
      </section>

      <section aria-labelledby="j-tes" className="kartu kaca-tebal p-5">
        <h2 id="j-tes" className="text-xl">Tes koneksi</h2>
        <p className="mt-1 text-sm text-lumut">Memeriksa apakah {STATIS ? "data contoh di peramban ini" : "server NANDUR"} menjawab, dan berapa lama.</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" className="tombol tombol-kedua" onClick={uji} disabled={menguji}>
            {menguji ? "Sedang mengetes…" : "Tes koneksi"}
          </button>
          <p role="status" className={`text-sm font-semibold ${tes ? (tes.ok ? "text-daun-700" : "text-bahaya") : "text-lumut"}`}>
            {tes ? (
              <>
                {tes.ok ? "Berhasil" : "Gagal"} · <span className="angka">{tes.ms} ms</span> · {tes.keterangan}
              </>
            ) : menguji ? (
              "Menunggu jawaban…"
            ) : (
              "Belum dijalankan."
            )}
          </p>
        </div>
      </section>

      <section aria-labelledby="j-catatan" className="kartu kaca-tebal p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="j-catatan" className="text-xl">Catatan kejadian</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="tombol tombol-polos" onClick={muatCatatan}>Muat ulang</button>
            <button
              type="button"
              className="tombol tombol-polos"
              disabled={catatan.length === 0}
              onClick={() => {
                hapusCatatan();
                muatCatatan();
              }}
            >
              Hapus catatan
            </button>
          </div>
        </div>
        <p className="mt-1 text-sm text-lumut">Paling banyak 50 kejadian terakhir, terbaru di atas. Isi formulir, kata sandi, dan kode tidak pernah dicatat.</p>
        {catatan.length === 0 ? (
          <p className="mt-4 rounded-md border border-dashed border-lumut p-4 text-sm text-lumut">Belum ada catatan. Catatan muncul setelah Anda melakukan sesuatu, misalnya masuk atau mengirim formulir.</p>
        ) : (
          <ol aria-label="Catatan kejadian" className="mt-4 divide-y divide-garis border-y border-garis text-sm">
            {catatan.map((c, i) => (
              <li key={`${c.waktu}-${i}`} className="grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-0.5 py-2 sm:grid-cols-[4.5rem_6rem_1fr_auto]">
                <span className="angka text-lumut">{jam(c.waktu)}</span>
                <span className="font-semibold">{c.jenis}</span>
                <span className="col-span-2 min-w-0 break-words sm:col-span-1">{samarkan(c.teks)}</span>
                <span className="angka col-span-2 text-lumut sm:col-span-1 sm:text-right">
                  {c.status !== undefined ? `Kode ${c.status}` : ""}
                  {c.status !== undefined && c.ms !== undefined ? " · " : ""}
                  {c.ms !== undefined ? `${c.ms} ms` : ""}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" className="tombol tombol-utama" onClick={salin}>
          Salin info diagnostik
        </button>
        <p role="status" className={`text-sm font-semibold ${tersalin === "gagal" ? "text-bahaya" : "text-daun-700"}`}>
          {tersalin === "ya" ? "Tersalin. Tempel di pesan Anda ke tim NANDUR." : tersalin === "gagal" ? "Peramban menolak menyalin. Salin sendiri teks pada kotak di bawah." : ""}
        </p>
      </div>
      <textarea ref={cadangan} hidden readOnly aria-label="Info diagnostik untuk disalin" className="isian angka min-h-48 text-xs" />
    </div>
  );
}
