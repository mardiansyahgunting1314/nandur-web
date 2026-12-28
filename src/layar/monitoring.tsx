import Link from "@/components/Taut";
import { DaftarMonitoring } from "@/components/DaftarMonitoring";
import { FormMonitoring } from "@/components/FormMonitoring";
import { Gagal, Halaman, JudulHalaman, Kosong, Pesan } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { angka, tanggal } from "@/lib/format";
import { nomorHalaman, satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import type { Inspection, MonitoringSchedule } from "@/lib/types";

function DaftarJadwal({ jadwal, bisaCatat }: { jadwal: MonitoringSchedule[]; bisaCatat: boolean }) {
  return (
    <ul className="kartu divide-y divide-garis">
      {jadwal.map((j) => (
        <li key={j.investmentId} className="grid items-center gap-x-6 gap-y-3 p-4 sm:grid-cols-[1fr_auto] sm:p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-lg">{j.packageTitle}</h3>
              <Lencana teks={j.overdue ? "Terlambat" : "Terjadwal"} nada={j.overdue ? "bahaya" : "baik"} />
            </div>
            <p className="mt-0.5 text-sm text-lumut">
              <span className="angka">{j.investmentCode}</span> · {angka(j.treeCount)} pohon {j.speciesName.toLowerCase()}
            </p>
            <p className="mt-2">
              Kunjungan berikutnya <strong className="angka text-daun-900">{tanggal(j.nextVisitOn)}</strong>
            </p>
            <p className="text-sm text-lumut">
              {j.lastVisitOn ? `Terakhir dikunjungi ${tanggal(j.lastVisitOn)}` : `Belum pernah dikunjungi, ditanam ${tanggal(j.plantedOn)}`}
            </p>
            <p className="mt-2 text-sm text-lumut">
              {j.land.name}, {j.land.district}, {j.land.regency}, {j.land.province}. {j.land.access}
            </p>
          </div>
          {bisaCatat ? (
            <Link href={`/monitoring/catat?kebun=${j.investmentId}`} className={`tombol ${j.overdue ? "tombol-utama" : "tombol-kedua"} justify-self-start`}>
              Catat kunjungan<span className="sr-only"> {j.packageTitle} {j.investmentCode}</span>
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

const TANPA_JADWAL = <Kosong judul="Belum ada kebun yang perlu dikunjungi">Kebun masuk jadwal setelah pohonnya ditanam dan laporan penanamannya disetujui.</Kosong>;

/** /monitoring: jadwal kunjungan tim monitoring */
export async function layar(k: Konteks) {
  await k.wajibPeran("MONITOR");
  const r = await k.ambil<MonitoringSchedule[]>("/monitoring/schedule", { page: nomorHalaman(k.cari.page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman judul="Jadwal monitoring">Tiap kebun dikunjungi setiap 3 bulan. Yang paling mendesak ada di atas.</JudulHalaman>
      {satu(k.cari.pesan) === "tercatat" ? (
        <div className="mt-4"><Pesan jenis="baik">Kunjungan tercatat. Penanam sudah bisa melihat hasilnya.</Pesan></div>
      ) : null}
      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/monitoring" />
        ) : r.data.length === 0 ? (
          TANPA_JADWAL
        ) : (
          <>
            <DaftarJadwal jadwal={r.data} bisaCatat />
            <Halaman meta={r.meta} dasar="/monitoring" />
          </>
        )}
      </div>
    </div>
  );
}

/** /monitoring/catat?kebun= */
export async function layarCatat(k: Konteks) {
  await k.wajibPeran("MONITOR");
  const id = satu(k.cari.kebun);
  if (!id) return k.tidakAda();
  // Jadwal adalah satu-satunya sumber kebun bagi tim monitoring; dibaca per halaman sampai ketemu.
  let kebun: MonitoringSchedule | undefined;
  for (let page = 1; !kebun; page++) {
    const r = await k.ambil<MonitoringSchedule[]>("/monitoring/schedule", { page, pageSize: 100 });
    if (!r.ok) return <div className="wadah py-10"><Gagal pesan={r.galat.message} ulang="/monitoring" /></div>;
    kebun = r.data.find((j) => j.investmentId === id);
    if (!kebun && page * 100 >= (r.meta?.total ?? 0)) return k.tidakAda();
  }
  return (
    <div className="wadah py-10">
      <div className="mx-auto max-w-2xl">
        <nav aria-label="Jejak" className="text-sm text-lumut">
          <Link href="/monitoring" className="tautan">Jadwal</Link>
          <span aria-hidden className="mx-2">/</span>
          <span>Catat kunjungan</span>
        </nav>
        <h1 className="mt-3 text-2xl">Catat kunjungan</h1>
        <p className="mt-2 text-lumut">
          {kebun.packageTitle} · <span className="angka">{kebun.investmentCode}</span> · {angka(kebun.treeCount)} pohon · {kebun.land.regency}
        </p>
        <div className="kartu kaca-tebal mt-6 p-5 sm:p-6">
          <FormMonitoring idKebun={kebun.investmentId} jumlahPohon={kebun.treeCount} ditanam={kebun.plantedOn} />
        </div>
      </div>
    </div>
  );
}

function HasilTerbaru({ r, dasar }: { r: Awaited<ReturnType<Konteks["ambil"]>>; dasar: string }) {
  if (!r.ok) return <Gagal pesan={r.galat.message} ulang={dasar} />;
  const hasil = r.data as Inspection[];
  if (hasil.length === 0) return <Kosong judul="Belum ada hasil monitoring">Hasil muncul di sini setelah tim monitoring mencatat kunjungan pertama.</Kosong>;
  return (
    <>
      <DaftarMonitoring hasil={hasil} denganKebun />
      <Halaman meta={r.meta} dasar={dasar} />
    </>
  );
}

/** /monitoring/riwayat */
export async function layarRiwayat(k: Konteks) {
  await k.wajibPeran("MONITOR");
  const r = await k.ambil<Inspection[]>("/monitoring/inspections", { page: nomorHalaman(k.cari.page), pageSize: 20 });
  return (
    <div className="wadah py-10">
      <JudulHalaman judul="Hasil monitoring">Semua kunjungan yang sudah dicatat, terbaru dulu.</JudulHalaman>
      <div className="mt-6"><HasilTerbaru r={r} dasar="/monitoring/riwayat" /></div>
    </div>
  );
}

/** /admin/monitoring: jadwal dan hasil, hanya baca */
export async function layarAdmin(k: Konteks) {
  await k.wajibPeran("ADMIN");
  const [jadwal, hasil] = await Promise.all([
    k.ambil<MonitoringSchedule[]>("/monitoring/schedule", { pageSize: 100 }),
    k.ambil<Inspection[]>("/monitoring/inspections", { page: nomorHalaman(k.cari.page), pageSize: 20 }),
  ]);
  const terlambat = jadwal.ok ? jadwal.data.filter((j) => j.overdue).length : 0;
  return (
    <div className="wadah py-10">
      <JudulHalaman judul="Monitoring kondisi">
        Kunjungan berkala tim monitoring, terpisah dari laporan pekerjaan Cultivator Online.
        {terlambat > 0 ? ` ${angka(terlambat)} kebun melewati jadwal.` : ""}
      </JudulHalaman>
      <section aria-labelledby="j-jadwal" className="mt-6">
        <h2 id="j-jadwal" className="text-xl">Jadwal</h2>
        <div className="mt-4">
          {!jadwal.ok ? <Gagal pesan={jadwal.galat.message} ulang="/admin/monitoring" /> : jadwal.data.length === 0 ? TANPA_JADWAL : <DaftarJadwal jadwal={jadwal.data} bisaCatat={false} />}
        </div>
      </section>
      <section aria-labelledby="j-hasil" className="mt-10">
        <h2 id="j-hasil" className="text-xl">Hasil kunjungan</h2>
        <div className="mt-4"><HasilTerbaru r={hasil} dasar="/admin/monitoring" /></div>
      </section>
    </div>
  );
}
