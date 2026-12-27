/** Tipe tulisan tangan untuk inti.mjs (backend tiruan yang jalan di Node dan peramban). */

export declare const VERSI_KEADAAN: 2;

export interface OpsiBackend {
  /** Awalan alamat berkas; url berkas = `${dasarBerkas}/uploads/${id}`. Bawaan "/v1". */
  dasarBerkas?: string;
  /** Umur token akses dalam detik. Bawaan 900. */
  ttlAksesDetik?: number;
  /** Bila false, semua alamat /demo/* menjawab 404. Bawaan true. */
  modeDemo?: boolean;
  /** Hanya "simulated" yang mengizinkan pay-simulated. Bawaan "simulated". */
  modeBayar?: string;
  /** Jam (ms) untuk masa berlaku kode atur ulang kata sandi. Bawaan Date.now. Untuk tes. */
  sekarang?: () => number;
  /** Hasil ekspor() sebelumnya. Kosong, rusak, atau beda versi: data contoh baru (tidak melempar). */
  keadaan?: KeadaanTiruan | Record<string, unknown> | null;
}

export interface BerkasMasuk {
  bytes: Uint8Array;
  nama?: string;
  /** "PUBLIC" atau "PRIVATE"; divalidasi oleh inti. */
  visibility?: string;
}

export interface PermintaanTiruan {
  /** User-Agent pemanggil, untuk nama perangkat pada daftar sesi. */
  agen?: string | null;
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** Jalur setelah /v1, misalnya "/packages" atau "/investments/<id>/pay-simulated". */
  jalur: string;
  query?: Record<string, string | number | boolean | null | undefined>;
  /** Token akses tanpa awalan "Bearer". */
  token?: string | null;
  /** Isi JSON yang sudah diurai. */
  body?: unknown;
  /** Hanya untuk POST /uploads. Tanpa ini, /uploads menjawab galat "harus multipart". */
  berkas?: BerkasMasuk;
  /**
   * Tambahan untuk adaptor HTTP: isi permintaan tidak bisa dipakai. Inti menjawab 400 setelah
   * pemeriksaan sesi dan peran, sama seperti server sungguhan. Di peramban tidak perlu diisi.
   */
  badanTidakSah?: 'JSON' | 'BESAR';
}

export interface BerkasKeluar {
  bytes: Uint8Array;
  /** Jenis MIME, misalnya "image/png". */
  jenis: string;
}

export interface JawabanTiruan {
  status: number;
  /** { data, meta? } atau { error: { code, message, details? } }; undefined untuk 204 dan jawaban berkas. */
  body?: unknown;
  /** Hanya untuk GET /uploads/:id. `privat` menandai berkas PRIVATE (jangan disimpan di tembolok). */
  berkas?: BerkasKeluar & { privat: boolean };
}

/** Bentuk ekspor(): aman untuk JSON.stringify. Isinya urusan inti; perlakukan sebagai kotak tertutup. */
export interface KeadaanTiruan {
  versi: typeof VERSI_KEADAAN;
  db: Record<string, unknown[]>;
  auth: { access: [string, unknown][]; refresh: [string, unknown][]; families: [string, unknown][] };
  stats: { refreshCalls: number; reuseDetected: number };
  counters: Record<string, number>;
}

export interface StatistikTiruan {
  refreshCalls: number;
  reuseDetected: number;
  /** Jumlah keluarga sesi yang belum dicabut. */
  sessions: number;
}

export interface BackendTiruan {
  /** Sinkron dan tidak pernah melempar; alamat tak dikenal menjadi amplop 404. */
  tangani(req: PermintaanTiruan): JawabanTiruan;
  /** Salinan lepas seluruh keadaan (data, sesi, pencacah); isi berkas dalam base64. */
  ekspor(): KeadaanTiruan;
  /** Kembali ke data contoh awal; semua sesi hilang. */
  atur(): void;
  statistik(): StatistikTiruan;
  /** Membuat semua token akses kedaluwarsa; token refresh tetap berlaku. */
  habiskanAkses(): void;
  /** Isi berkas untuk ditampilkan. PRIVATE hanya untuk pemilik atau admin; selain itu null. */
  berkasPublik(id: string, token?: string | null): BerkasKeluar | null;
}

/** Ringkasan perangkat dari User-Agent, misalnya "Chrome di macOS". */
export declare function ringkasPerangkat(agen?: string | null): string;
export declare function buatBackend(opsi?: OpsiBackend): BackendTiruan;
