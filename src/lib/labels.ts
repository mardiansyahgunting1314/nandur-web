// Satu-satunya tempat kode enum diterjemahkan menjadi kata untuk pengguna.
// Aturan DESAIN.md: tidak ada kode enum yang tampil di layar.

const PETA = {
  role: {
    INVESTOR: "Penanam",
    FARMER: "Cultivator Online",
    BUYER: "Pembeli",
    ADMIN: "Admin",
    MONITOR: "Tim Monitoring",
  },
  verification: {
    UNSUBMITTED: "Belum mengajukan",
    PENDING: "Menunggu pemeriksaan",
    VERIFIED: "Terverifikasi",
    REJECTED: "Ditolak",
  },
  category: { KAYU: "Kayu", MULTIGUNA: "Multiguna" },
  zone: { RENDAH: "Dataran rendah", MENENGAH: "Dataran menengah", TINGGI: "Dataran tinggi" },
  landStatus: {
    DRAFT: "Draf",
    SUBMITTED: "Menunggu pemeriksaan",
    VERIFIED: "Terverifikasi",
    REJECTED: "Ditolak",
  },
  landPurpose: { PARTNER: "Lahan mitra petani", OWN_SERVICE: "Lahan milik penanam" },
  packageStatus: { DRAFT: "Draf", OPEN: "Dibuka", FULL: "Penuh", CLOSED: "Ditutup" },
  investmentStatus: {
    PENDING_PAYMENT: "Menunggu pembayaran",
    FUNDED: "Dana diterima",
    PLANTING: "Sedang ditanam",
    GROWING: "Sedang tumbuh",
    HARVESTED: "Sudah panen",
    COMPLETED: "Selesai",
    CANCELLED: "Dibatalkan",
  },
  fertilizer: { HEMAT: "Hemat", STANDAR: "Standar", INTENSIF: "Intensif" },
  care: { DASAR: "Dasar", LENGKAP: "Lengkap" },
  harvestMethod: { SEKALIGUS: "Sekaligus", BERTAHAP: "Bertahap" },
  treeStatus: {
    PLANNED: "Belum ditanam",
    ALIVE: "Hidup",
    SICK: "Sakit",
    DEAD: "Mati",
    HARVESTED: "Sudah dipanen",
  },
  activity: {
    PENANAMAN: "Penanaman",
    PEMUPUKAN: "Pemupukan",
    PERAWATAN: "Perawatan",
    PENGENDALIAN_HAMA: "Pengendalian hama",
    PENGUKURAN: "Pengukuran",
    PANEN: "Panen",
  },
  reportStatus: {
    SUBMITTED: "Menunggu tinjauan",
    APPROVED: "Disetujui",
    NEEDS_REVISION: "Perlu perbaikan",
  },
  taskStatus: { TODO: "Belum dikerjakan", DONE: "Selesai" },
  condition: { BAIK: "Baik", CUKUP: "Cukup", BURUK: "Buruk" },
  careCategory: {
    PUPUK: "Pupuk",
    SUPLEMEN: "Suplemen",
    HERBISIDA: "Herbisida",
    PESTISIDA: "Pestisida",
    FUNGISIDA: "Fungisida",
    PERAWATAN: "Perawatan",
  },
  productType: { BUAH: "Buah", KAYU: "Kayu", LAIN: "Hasil lain" },
  listingStatus: { OPEN: "Tersedia", SOLD: "Habis terjual", CLOSED: "Ditutup" },
  demandType: { ONE_TIME: "Sekali beli", REGULAR: "Rutin" },
  demandStatus: { OPEN: "Dibuka", MATCHED: "Sudah terpenuhi", CLOSED: "Ditutup" },
  orderStatus: {
    PENDING: "Menunggu konfirmasi penjual",
    CONFIRMED: "Dikonfirmasi, menunggu dikirim",
    SHIPPED: "Dalam pengiriman",
    COMPLETED: "Selesai",
    CANCELLED: "Dibatalkan",
  },
  ledger: {
    DEPOSIT: "Dana titipan masuk",
    MANAGEMENT_FEE: "Biaya pengelolaan",
    RELEASE_TO_FARMER: "Pencairan ke Cultivator Online",
    REFUND: "Pengembalian dana",
    SALE_COMMISSION: "Komisi penjualan",
    PAYOUT_INVESTOR: "Bagi hasil penanam",
    PAYOUT_FARMER: "Bagi hasil Cultivator Online",
    PAYOUT_PLATFORM: "Bagi hasil NANDUR",
  },
  milestone: {
    PLANTING: "Tahap tanam",
    GROWING: "Tahap tumbuh",
    PRE_HARVEST: "Menjelang panen",
  },
  documentType: {
    SERTIFIKAT: "Sertifikat tanah",
    SURAT_PENGANTAR: "Surat pengantar desa",
    SURAT_PERNYATAAN: "Surat pernyataan",
    KTP: "KTP",
  },
} as const;

export type LabelGroup = keyof typeof PETA;

/** Nada warna untuk lencana status. Status selalu tampil sebagai warna + kata. */
export type Nada = "baik" | "jalan" | "netral" | "bahaya";

const NADA: Partial<Record<LabelGroup, Record<string, Nada>>> = {
  verification: { UNSUBMITTED: "netral", PENDING: "jalan", VERIFIED: "baik", REJECTED: "bahaya" },
  landStatus: { DRAFT: "netral", SUBMITTED: "jalan", VERIFIED: "baik", REJECTED: "bahaya" },
  packageStatus: { DRAFT: "netral", OPEN: "baik", FULL: "jalan", CLOSED: "netral" },
  investmentStatus: {
    PENDING_PAYMENT: "jalan",
    FUNDED: "baik",
    PLANTING: "jalan",
    GROWING: "baik",
    HARVESTED: "baik",
    COMPLETED: "baik",
    CANCELLED: "bahaya",
  },
  treeStatus: { PLANNED: "netral", ALIVE: "baik", SICK: "jalan", DEAD: "bahaya", HARVESTED: "netral" },
  reportStatus: { SUBMITTED: "jalan", APPROVED: "baik", NEEDS_REVISION: "bahaya" },
  taskStatus: { TODO: "jalan", DONE: "baik" },
  condition: { BAIK: "baik", CUKUP: "jalan", BURUK: "bahaya" },
  listingStatus: { OPEN: "baik", SOLD: "netral", CLOSED: "netral" },
  demandStatus: { OPEN: "baik", MATCHED: "jalan", CLOSED: "netral" },
  orderStatus: {
    PENDING: "jalan",
    CONFIRMED: "jalan",
    SHIPPED: "jalan",
    COMPLETED: "baik",
    CANCELLED: "bahaya",
  },
};

/** Kata untuk sebuah kode enum. Kode yang belum dikenal tidak pernah ditampilkan mentah. */
export function label(group: LabelGroup, code: string | null | undefined): string {
  if (!code) return "Belum ada";
  const peta = PETA[group] as Record<string, string>;
  return peta[code] ?? "Lainnya";
}

export function nada(group: LabelGroup, code: string | null | undefined): Nada {
  if (!code) return "netral";
  return NADA[group]?.[code] ?? "netral";
}

export function pilihan(group: LabelGroup): { value: string; label: string }[] {
  return Object.entries(PETA[group]).map(([value, l]) => ({ value, label: l as string }));
}

/** Penjelasan singkat pilihan pada alur Tanam. Tidak memuat angka harga: harga selalu dari server. */
export const PENJELASAN: Record<"fertilizer" | "care" | "harvestMethod", Record<string, string>> = {
  fertilizer: {
    HEMAT: "Pemupukan dasar pada waktu yang paling penting saja.",
    STANDAR: "Jadwal pemupukan yang dianjurkan untuk jenis pohon ini.",
    INTENSIF: "Pemupukan lebih sering untuk mengejar pertumbuhan.",
  },
  care: {
    DASAR: "Penyiangan dan pemeriksaan berkala.",
    LENGKAP: "Ditambah pemangkasan, penjarangan, dan pengendalian hama terjadwal.",
  },
  harvestMethod: {
    SEKALIGUS: "Semua pohon dipanen dalam satu waktu.",
    BERTAHAP: "Dipanen beberapa kali sesuai kesiapan pohon.",
  },
};

/** Nilai anjuran yang terisi lebih dulu di alur Tanam. */
export const ANJURAN = {
  fertilizerPlan: "STANDAR",
  carePlan: "DASAR",
  harvestMethod: "SEKALIGUS",
} as const;
