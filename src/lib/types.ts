// Bentuk data mengikuti docs/KONTRAK-API.md. Jangan menambah kolom yang tidak ada di kontrak.

export type Role = "INVESTOR" | "FARMER" | "BUYER" | "ADMIN" | "MONITOR";
export type VerificationStatus = "UNSUBMITTED" | "PENDING" | "VERIFIED" | "REJECTED";
export type SpeciesCategory = "KAYU" | "MULTIGUNA";
export type ElevationZone = "RENDAH" | "MENENGAH" | "TINGGI";
export type LandStatus = "DRAFT" | "SUBMITTED" | "VERIFIED" | "REJECTED";
export type LandPurpose = "PARTNER" | "OWN_SERVICE";
export type PackageStatus = "DRAFT" | "OPEN" | "FULL" | "CLOSED";
export type InvestmentStatus =
  | "PENDING_PAYMENT"
  | "FUNDED"
  | "PLANTING"
  | "GROWING"
  | "HARVESTED"
  | "COMPLETED"
  | "CANCELLED";
export type FertilizerPlan = "HEMAT" | "STANDAR" | "INTENSIF";
export type CarePlan = "DASAR" | "LENGKAP";
export type HarvestMethod = "SEKALIGUS" | "BERTAHAP";
export type TreeStatus = "PLANNED" | "ALIVE" | "SICK" | "DEAD" | "HARVESTED";
export type ActivityType =
  | "PENANAMAN"
  | "PEMUPUKAN"
  | "PERAWATAN"
  | "PENGENDALIAN_HAMA"
  | "PENGUKURAN"
  | "PANEN";
export type ReportStatus = "SUBMITTED" | "APPROVED" | "NEEDS_REVISION";
export type TaskStatus = "TODO" | "DONE";
export type Condition = "BAIK" | "CUKUP" | "BURUK";
export type ProductType = "BUAH" | "KAYU" | "LAIN";
export type ListingStatus = "OPEN" | "SOLD" | "CLOSED";
export type DemandType = "ONE_TIME" | "REGULAR";
export type DemandStatus = "OPEN" | "MATCHED" | "CLOSED";
export type CareCategory = "PUPUK" | "SUPLEMEN" | "HERBISIDA" | "PESTISIDA" | "FUNGISIDA" | "PERAWATAN";
export type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPED" | "COMPLETED" | "CANCELLED";
export type LedgerType =
  | "DEPOSIT"
  | "MANAGEMENT_FEE"
  | "RELEASE_TO_FARMER"
  | "REFUND"
  | "SALE_COMMISSION"
  | "PAYOUT_INVESTOR"
  | "PAYOUT_FARMER"
  | "PAYOUT_PLATFORM";
export type Milestone = "PLANTING" | "GROWING" | "PRE_HARVEST";
export type LandDocumentType = "SERTIFIKAT" | "SURAT_PENGANTAR" | "SURAT_PERNYATAAN" | "KTP";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  verificationStatus: VerificationStatus;
  /** Alasan admin bila verifikasi ditolak. */
  rejectionReason?: string | null;
  createdAt: string;
  /** Hanya ada pada akun contoh saat mode demo API menyala. */
  demo?: boolean;
  /** Akun contoh bersama: kata sandi dan perangkat lain tidak bisa diubah. */
  isDemo?: boolean;
  avatarUrl?: string | null;
  address?: string | null;
}

/** GET /admin/users/:id. Bentuk data verifikasi tidak dirinci kontrak; dibaca secara longgar. */
export interface DataVerifikasi {
  idNumber?: string | null;
  idNumberMasked?: string | null;
  bankAccountMasked?: string | null;
  rejectionReason?: string | null;
  submittedAt?: string | null;
  bankName?: string | null;
  bankAccount?: string | null;
  bankHolder?: string | null;
  ktpUploadId?: string | null;
}
export interface AdminUserDetail extends User, DataVerifikasi {
  verification?: DataVerifikasi | null;
}

export interface Species {
  id: string;
  slug: string;
  name: string;
  latinName: string;
  category: SpeciesCategory;
  description: string;
  elevationMin: number;
  elevationMax: number;
  elevationZones: ElevationZone[];
  soil: string;
  phMin: number;
  phMax: number;
  harvestYearsMin: number;
  harvestYearsMax: number;
  productTypes: ProductType[];
  yieldPerTree: string;
  marketNote: string;
  risks: string[];
  spacingOptions: string[];
  imageUrl: string | null;
}

export interface Land {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  purpose: LandPurpose;
  status: LandStatus;
  province: string;
  regency: string;
  district: string;
  address: string;
  areaHa: number;
  elevationM: number;
  zone: ElevationZone;
  soilType: string;
  soilPh: number | null;
  lat: number;
  lng: number;
  access: string;
  infrastructure: string[];
  existingTrees: string | number | null;
  photoIds: string[];
  documents?: { type: LandDocumentType; uploadId: string }[];
  rejectionReason: string | null;
  createdAt: string;
}

export interface Package {
  id: string;
  title: string;
  status: PackageStatus;
  species: Species;
  land: Land;
  farmer: { id: string; name: string };
  pricePerTree: number;
  totalSlots: number;
  availableSlots: number;
  minTrees: number;
  durationMonths: number;
  spacingOptions: string[];
  shareInvestorPct: number;
  shareFarmerPct: number;
  sharePlatformPct: number;
  projectionLowPerTree: number;
  projectionHighPerTree: number;
  description: string;
  reservedForUserId: string | null;
}

export interface Quote {
  treeCount: number;
  unitPrice: number;
  subtotal: number;
  managementFee: number;
  total: number;
  projectionLow: number;
  projectionHigh: number;
  disclaimer: string;
}

export interface Investment {
  id: string;
  code: string;
  package: Package;
  treeCount: number;
  spacing: string;
  fertilizerPlan: FertilizerPlan;
  carePlan: CarePlan;
  harvestMethod: HarvestMethod;
  unitPrice: number;
  subtotal: number;
  managementFee: number;
  total: number;
  status: InvestmentStatus;
  shareInvestorPct: number;
  shareFarmerPct: number;
  sharePlatformPct: number;
  escrowBalance: number;
  agreedAt: string;
  paidAt: string | null;
  plantedAt: string | null;
  progressPct: number;
  createdAt: string;
}

export interface Tree {
  id: string;
  code: string;
  investmentId: string;
  speciesName: string;
  status: TreeStatus;
  lat: number | null;
  lng: number | null;
  plantedAt: string | null;
  latestHeightCm: number | null;
  latestDiameterCm: number | null;
  latestPhotoUrl: string | null;
}

export interface Report {
  id: string;
  clientId: string;
  investmentId: string;
  treeId: string | null;
  farmer: { id: string; name: string };
  activity: ActivityType;
  occurredAt: string;
  notes: string;
  heightCm: number | null;
  diameterCm: number | null;
  condition: Condition | null;
  leafCondition: string | null;
  stemCondition: string | null;
  hasFlower: boolean;
  hasFruit: boolean;
  inputName: string | null;
  inputDose: string | null;
  lat: number | null;
  lng: number | null;
  photos: { id: string; url: string }[];
  status: ReportStatus;
  reviewNote: string | null;
  recommendation: string | null;
  createdAt: string;
}

/** Hasil kunjungan tim monitoring. `visitedOn` berupa hari kalender YYYY-MM-DD. */
export interface Inspection {
  id: string;
  investmentId: string;
  investmentCode: string;
  packageTitle: string;
  monitor: { id: string; name: string };
  visitedOn: string;
  treeCount: number;
  aliveCount: number;
  avgHeightCm: number | null;
  avgDiameterCm: number | null;
  condition: Condition;
  notes: string;
  photos: { id: string; url: string }[];
  createdAt: string;
}

export interface MonitoringSchedule {
  investmentId: string;
  investmentCode: string;
  packageTitle: string;
  speciesName: string;
  treeCount: number;
  land: { name: string; district: string; regency: string; province: string; access: string };
  plantedOn: string;
  lastVisitOn: string | null;
  nextVisitOn: string;
  overdue: boolean;
}

export interface Task {
  id: string;
  investmentId: string;
  investmentCode: string;
  title: string;
  activity: ActivityType;
  instructions: string;
  dueDate: string;
  status: TaskStatus;
  farmerId: string;
}

export interface Listing {
  id: string;
  harvestId: string;
  title: string;
  productType: ProductType;
  speciesName: string;
  quantity: number;
  availableQuantity: number;
  unit: string;
  pricePerUnit: number;
  province: string;
  regency: string;
  shippingNote: string;
  status: ListingStatus;
  photoUrl: string | null;
  createdAt: string;
}

export interface Demand {
  id: string;
  buyer: { id: string; name: string };
  type: DemandType;
  commodity: string;
  productType: ProductType;
  volume: number;
  unit: string;
  intensity: string | null;
  targetPrice: number;
  specification: string;
  status: DemandStatus;
  createdAt: string;
}

/** Isi POST /demands. */
export interface IsiPermintaan {
  type: DemandType;
  commodity: string;
  productType: ProductType;
  volume: number;
  unit: string;
  intensity?: string;
  targetPrice: number;
  specification?: string;
}

export interface CareItem {
  id: string;
  category: CareCategory;
  name: string;
  purpose: string;
  benefit: string;
  dosage: string;
  method: string;
  timing: string;
  priceNote: string;
  speciesSlugs: string[];
}

/** Isi POST /lands (semua wajib kecuali yang bertanda ?) dan PATCH /lands/:id (semua boleh kosong). */
export interface IsiLahan {
  name: string;
  province: string;
  regency: string;
  district: string;
  address: string;
  areaHa: number;
  elevationM: number;
  soilType: string;
  soilPh?: number | null;
  lat: number;
  lng: number;
  access?: string;
  infrastructure?: string[];
  existingTrees?: string;
  photoIds?: string[];
  documents?: { type: LandDocumentType; uploadId: string }[];
}

/** Isi POST /me/verification. */
export interface IsiVerifikasi {
  idNumber: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  ktpUploadId: string;
}

/** Jawaban POST /auth/forgot-password. demoCode hanya ada pada mode demo. */
export interface HasilLupaSandi {
  sent: true;
  demoCode?: string;
}

export interface Order {
  id: string;
  listing: Listing;
  buyer: { id: string; name: string };
  quantity: number;
  total: number;
  status: OrderStatus;
  shippingAddress: string;
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  type: LedgerType;
  amount: number;
  investmentId: string | null;
  orderId: string | null;
  userId: string | null;
  note: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface PublicStats {
  treesPlanted: number;
  farmers: number;
  hectares: number;
  provinces: number;
}
export interface Portfolio {
  totalInvested: number;
  activeTrees: number;
  activeInvestments: number;
  totalPayout: number;
  escrowBalance: number;
}
export interface FarmerSummary {
  activeInvestments: number;
  openTasks: number;
  overdueTasks: number;
  reportsNeedingRevision: number;
  totalReleased: number;
}
export interface AdminSummary {
  pendingFarmers: number;
  pendingLands: number;
  pendingReports: number;
  escrowTotal: number;
  fundedInvestments: number;
  treesPlanted: number;
  ordersInProgress: number;
}

export interface Meta {
  page: number;
  pageSize: number;
  total: number;
}
export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

/** Satu sesi masuk yang masih berlaku (GET /me/sessions). */
export interface SesiPerangkat {
  id: string;
  device: string;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
}

/** Preferensi notifikasi (GET/PATCH /me/preferences). */
export interface Preferensi {
  reports: boolean;
  funds: boolean;
  market: boolean;
}
