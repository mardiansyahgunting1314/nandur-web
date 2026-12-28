/*
 * Inti backend tiruan NANDUR v1. Mengikuti docs/KONTRAK-API.md, data di memori.
 *
 * Berkas ini dipakai dua kali: oleh adaptor HTTP untuk pengujian (tests/mock/server.mjs)
 * dan langsung di peramban untuk demo statis. Karena itu isinya ESM murni tanpa impor:
 * tidak ada modul bawaan Node dan tidak ada variabel lingkungan. Yang dipakai hanya
 * Uint8Array, btoa/atob, Date, Math, JSON, dan globalThis.crypto.
 *
 * ID contoh selalu sama: 00000000-0000-4000-8KKK-00000000000N (KKK = jenis, N = urutan)
 *   Pengguna (001): 1 admin@nandur.test, 2 demo@nandur.com (INVESTOR), 3 petani@nandur.test,
 *                   4 pembeli@nandur.test (keempatnya demo: true), 5 petani2@nandur.test (PENDING, bukan demo)
 *                   sandi semua akun: user123
 *   Jenis pohon (002): 1 sengon, 2 jati, 3 mahoni, 4 durian, 5 alpukat, 6 kopi-arabika, 7 kopi-robusta
 *   Panduan (003): 1..8
 *   Lahan (004): 1 Cianjur VERIFIED, 2 Wonosobo VERIFIED, 3 Lampung Timur VERIFIED,
 *                4 Malang SUBMITTED (petani2, ada dokumen), 5 Lebak DRAFT OWN_SERVICE (penanam),
 *                6 Cibeber REJECTED (petani, ada alasan penolakan)
 *   Paket (005): 1 OPEN sengon/Jabar, 2 OPEN alpukat/Jateng, 3 OPEN jati/Lampung,
 *                4 DRAFT mahoni, 5 FULL durian, 6 CLOSED sengon (sudah panen)
 *   Investasi (006): 1 GROWING (paket 1, 5 pohon), 2 FUNDED (paket 2, 10 pohon),
 *                    3 PENDING_PAYMENT (paket 3, 20 pohon), 4 COMPLETED (paket 6, 50 pohon)
 *   Pohon (007): 1..5 inv 1 (ALIVE), 6..15 inv 2 (PLANNED), 16..65 inv 4 (HARVESTED)
 *   Laporan (008): 1 PENANAMAN APPROVED, 2 PENGUKURAN APPROVED, 3 PENGUKURAN SUBMITTED,
 *                  4 PEMUPUKAN NEEDS_REVISION (semua inv 1); 5..8 inv 4 APPROVED
 *   Tugas (009): 1..3 inv 1 (1 DONE, 2 TODO, 3 TODO terlambat), 4..6 inv 2 (TODO)
 *   Panen (010): 1..4 ; Hasil panen (011): 1 durian OPEN, 2 sengon OPEN, 3 durian B OPEN, 4 sengon SOLD
 *   Permintaan (012): 1 ONE_TIME, 2 REGULAR ; Pesanan (013): 1 PENDING, 2 SHIPPED, 3 COMPLETED
 *   Berkas (016): 1 KTP petani2 (PRIVATE), 2 sertifikat lahan 4 (PRIVATE), 3 surat pengantar (PRIVATE),
 *                 4 foto lahan 4 (PUBLIC), 5 foto laporan (PUBLIC), 6 KTP petani (PRIVATE)
 */

/** Versi bentuk data ekspor(). Naikkan bila bentuknya berubah; keadaan versi lain diabaikan. */
export const VERSI_KEADAAN = 2;

const REFRESH_TTL = 30 * 864e5;
const KODE_TTL = 15 * 60 * 1000;
const KODE_MAKS_COBA = 5;
const BATAS_JENDELA = 15 * 60 * 1000;
const BATAS_MINTA_KODE = 5;
const BATAS_COBA_ATUR = 15;
const EMAIL_CONTOH = 'demo@nandur.com';
const PASSWORD = 'user123';

// ---------- bantuan yang jalan di Node dan peramban ----------
function keB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function dariB64(teks) {
  const s = atob(teks); const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}
const bytaAcak = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const heksAcak = (n) => Array.from(bytaAcak(n), (x) => x.toString(16).padStart(2, '0')).join('');
function uuid() {
  if (typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
  const b = bytaAcak(16); b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const PNG = dariB64('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==');

const ENUM = {
  Role: ['INVESTOR', 'FARMER', 'BUYER', 'ADMIN', 'MONITOR'],
  Fertilizer: { HEMAT: 0.9, STANDAR: 1.0, INTENSIF: 1.2 },
  Care: { DASAR: 1.0, LENGKAP: 1.15 },
  Harvest: ['SEKALIGUS', 'BERTAHAP'],
  Activity: ['PENANAMAN', 'PEMUPUKAN', 'PERAWATAN', 'PENGENDALIAN_HAMA', 'PENGUKURAN', 'PANEN'],
  Condition: ['BAIK', 'CUKUP', 'BURUK'],
  Product: ['BUAH', 'KAYU', 'LAIN'],
  DemandType: ['ONE_TIME', 'REGULAR'],
  Milestone: ['PLANTING', 'GROWING', 'PRE_HARVEST'],
  DocType: ['SERTIFIKAT', 'SURAT_PENGANTAR', 'SURAT_PERNYATAAN', 'KTP'],
};
const MILESTONE_LABEL = { PLANTING: 'Tanam', GROWING: 'Tumbuh', PRE_HARVEST: 'Menjelang panen' };
const DISCLAIMER = 'Proyeksi ini hanya perkiraan berdasarkan data budidaya dan harga pasar saat ini. Hasil panen tidak dijamin dan dapat lebih rendah karena cuaca, hama, atau perubahan harga.';

// ---------- galat ----------
class ApiError extends Error {
  constructor(status, code, message, details) { super(message); this.status = status; this.code = code; this.details = details; }
}
const E = {
  validation: (details, msg = 'Data yang dikirim belum lengkap atau tidak sesuai. Periksa lagi isian Anda.') => new ApiError(400, 'VALIDATION_ERROR', msg, details),
  unauth: (msg = 'Sesi Anda sudah berakhir. Silakan masuk lagi.') => new ApiError(401, 'UNAUTHENTICATED', msg),
  forbidden: (msg = 'Anda tidak punya izin untuk tindakan ini.') => new ApiError(403, 'FORBIDDEN', msg),
  notFound: (what = 'Data') => new ApiError(404, 'NOT_FOUND', `${what} tidak ditemukan.`),
  conflict: (msg) => new ApiError(409, 'CONFLICT', msg),
  akunDemo: () => new ApiError(409, 'DEMO_ACCOUNT', 'Kata sandi akun bersama ini tidak bisa diubah. Daftar akun sendiri untuk memakai fitur ini.'),
  kodeSalah: () => new ApiError(400, 'INVALID_CODE', 'Kode salah atau sudah tidak berlaku. Minta kode baru lalu coba lagi.'),
  sandiSalah: () => new ApiError(400, 'WRONG_PASSWORD', 'Kata sandi saat ini salah. Periksa lagi lalu coba ulang.'),
  terlaluSering: () => new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak percobaan untuk email ini. Tunggu 15 menit, lalu coba lagi.'),
  emailMati: () => new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Pengiriman email belum disiapkan, jadi kode tidak bisa dikirim. Hubungi pengelola NANDUR.'),
  state: (msg) => new ApiError(409, 'INVALID_STATE', msg),
};

/**
 * Membuat satu backend tiruan yang berdiri sendiri. Lihat inti.d.mts untuk bentuk lengkapnya.
 * opsi: dasarBerkas ("/v1"), ttlAksesDetik (900), modeDemo (true), modeBayar ("simulated"),
 *       keadaan (hasil ekspor() sebelumnya; bila kosong, rusak, atau beda versi: data contoh baru).
 */
// Kata sandi tidak pernah disimpan apa adanya, supaya tidak ikut tertulis ke localStorage pada demo statis.
// Ini hash sederhana untuk data contoh (dua putaran FNV-1a), bukan pengaman untuk akun sungguhan.
function hashSandi(sandi) {
  let a = 0x811c9dc5; let b = 0x1b873593;
  for (const ch of `nandur:${sandi}`) { const k = ch.codePointAt(0); a = Math.imul(a ^ k, 0x01000193) >>> 0; b = Math.imul((b ^ k) + a, 0x85ebca6b) >>> 0; }
  return `h1$${a.toString(16).padStart(8, '0')}${b.toString(16).padStart(8, '0')}`;
}

/** Ringkasan perangkat dari User-Agent, misalnya "Chrome di macOS". Tanpa User-Agent: "Peramban". */
export function ringkasPerangkat(agen) {
  const a = String(agen || '');
  if (!a) return 'Peramban';
  const sistem = /Android/i.test(a) ? 'Android' : /iPhone|iPad|iOS/i.test(a) ? 'iOS' : /Mac OS X|Macintosh/i.test(a) ? 'macOS' : /Windows/i.test(a) ? 'Windows' : /Linux/i.test(a) ? 'Linux' : '';
  const app = /NANDUR/i.test(a) ? 'Aplikasi NANDUR' : /Edg\//.test(a) ? 'Edge' : /Firefox\//.test(a) ? 'Firefox' : /Chrome\//.test(a) ? 'Chrome' : /Safari\//.test(a) ? 'Safari' : 'Peramban';
  return sistem ? `${app} di ${sistem}` : app;
}

export function buatBackend(opsi = {}) {
  const dasarBerkas = typeof opsi.dasarBerkas === 'string' ? opsi.dasarBerkas.replace(/\/+$/, '') : '/v1';
  const ttlAkses = (Number.isFinite(Number(opsi.ttlAksesDetik)) && opsi.ttlAksesDetik != null ? Number(opsi.ttlAksesDetik) : 900) * 1000;
  const modeDemo = opsi.modeDemo !== false;
  const modeBayar = typeof opsi.modeBayar === 'string' ? opsi.modeBayar : 'simulated';
  // Jam untuk masa berlaku kode atur ulang kata sandi; bisa diganti di tes.
  const kini = typeof opsi.sekarang === 'function' ? opsi.sekarang : () => Date.now();

  // ---------- state ----------
  let db, auth, stats, counters;
  const sid = (kind, n) => `00000000-0000-4000-8${String(kind).padStart(3, '0')}-${String(n).padStart(12, '0')}`;
  const K = { user: 1, species: 2, care: 3, land: 4, pkg: 5, inv: 6, tree: 7, report: 8, task: 9, harvest: 10, listing: 11, demand: 12, order: 13, ledger: 14, notif: 15, upload: 16, inspection: 17 };
  const nid = (kind) => sid(K[kind], (counters[kind] = (counters[kind] || 0) + 1));
  const days = (n) => new Date(Date.now() + n * 864e5).toISOString();
  const now = () => new Date().toISOString();
  const isUuid = (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  const mask = (s) => (s ? '*'.repeat(Math.max(0, s.length - 4)) + s.slice(-4) : s);
  const zoneOf = (m) => (m < 400 ? 'RENDAH' : m <= 1000 ? 'MENENGAH' : 'TINGGI');
  const find = (list, id, what) => { const x = list.find((e) => e.id === id); if (!x) throw E.notFound(what); return x; };
  const uploadUrl = (id) => `${dasarBerkas}/uploads/${id}`;

  function ledger(type, amount, o = {}) {
    const e = { id: nid('ledger'), type, amount, investmentId: o.investmentId ?? null, orderId: o.orderId ?? null, userId: o.userId ?? null, note: o.note ?? '', createdAt: o.at ?? now() };
    db.ledger.push(e); return e;
  }
  // Jenis notifikasi mengikuti pemetaan nandur-api. Judul di luar daftar (verifikasi akun, antrean admin) selalu dikirim.
  const JENIS_NOTIF = {
    reports: ['Laporan baru dari kebun', 'Laporan disetujui', 'Laporan perlu diperbaiki', 'Tugas baru', 'Hasil monitoring kondisi', 'Pohon sudah ditanam', 'Lahan disetujui', 'Lahan ditolak'],
    funds: ['Pembayaran diterima', 'Menunggu pembayaran', 'Dana dicairkan', 'Bagi hasil diterima'],
    market: ['Pohon Anda dipanen', 'Pesanan baru', 'Pesanan dikonfirmasi', 'Pesanan dikirim', 'Pesanan selesai'],
  };
  function notify(userId, title, body, link = null, o = {}) {
    const jenis = Object.keys(JENIS_NOTIF).find((k) => JENIS_NOTIF[k].includes(title));
    if (jenis && db.users.find((u) => u.id === userId)?.prefs?.[jenis] === false) return;
    db.notifications.push({ id: nid('notif'), userId, title, body, link, readAt: o.readAt ?? null, createdAt: o.at ?? now() });
  }
  function price(pkg, b) {
    const unitPrice = Math.round(pkg.pricePerTree * ENUM.Fertilizer[b.fertilizerPlan] * ENUM.Care[b.carePlan]);
    const subtotal = unitPrice * b.treeCount; const managementFee = Math.round((subtotal * 7.5) / 100);
    return { unitPrice, subtotal, managementFee, total: subtotal + managementFee };
  }
  function makeTrees(inv, status = 'PLANNED', o = {}) {
    const pkg = find(db.packages, inv.packageId); const sp = find(db.species, pkg.speciesId); const land = find(db.lands, pkg.landId);
    for (let i = 1; i <= inv.treeCount; i++) {
      db.trees.push({ id: nid('tree'), code: `${inv.code}-${String(i).padStart(3, '0')}`, investmentId: inv.id, speciesName: sp.name, status,
        lat: o.located ? +(land.lat + 0.00012 * i).toFixed(6) : null, lng: o.located ? +(land.lng + 0.00009 * ((i * 7) % 5)).toFixed(6) : null,
        plantedAt: o.plantedAt ?? null, latestHeightCm: o.height ? o.height + i * 3 : null, latestDiameterCm: o.diameter ? +(o.diameter + i * 0.1).toFixed(1) : null, latestPhotoUrl: o.photo ?? null });
    }
  }
  function makeTask(inv, title, activity, instructions, dueDate, status = 'TODO') {
    const pkg = find(db.packages, inv.packageId);
    const t = { id: nid('task'), investmentId: inv.id, title, activity, instructions, dueDate, status, farmerId: pkg.farmerId };
    db.tasks.push(t); return t;
  }
  function payInvestment(inv, at = now()) {
    inv.status = 'FUNDED'; inv.paidAt = at; inv.escrowBalance = inv.subtotal;
    ledger('DEPOSIT', inv.total, { investmentId: inv.id, userId: inv.userId, note: `Setoran dana titipan ${inv.code} (simulasi)`, at });
    ledger('MANAGEMENT_FEE', inv.managementFee, { investmentId: inv.id, userId: inv.userId, note: `Biaya pengelolaan 7,5% ${inv.code}`, at });
    makeTrees(inv);
    const t = new Date(at).getTime(); const due = (d) => new Date(t + d * 864e5).toISOString();
    makeTask(inv, 'Tanam bibit', 'PENANAMAN', 'Tanam semua bibit sesuai jarak tanam yang dipilih, lalu kirim laporan dengan foto.', due(14));
    makeTask(inv, 'Pupuk pertama', 'PEMUPUKAN', 'Beri pupuk dasar sesuai panduan jenis pohon ini.', due(30));
    makeTask(inv, 'Ukur tinggi dan diameter batang', 'PENGUKURAN', 'Ukur tinggi pohon dan diameter batang setinggi dada, sertakan foto.', due(90));
  }
  function release(inv, milestone, at = now()) {
    const a = Math.floor(inv.subtotal * 0.4), b = Math.floor(inv.subtotal * 0.3);
    const amount = milestone === 'PLANTING' ? a : milestone === 'GROWING' ? b : inv.subtotal - a - b;
    const pkg = find(db.packages, inv.packageId);
    inv.released.push(milestone); inv.escrowBalance -= amount;
    return ledger('RELEASE_TO_FARMER', amount, { investmentId: inv.id, userId: pkg.farmerId, note: `Pencairan tahap ${MILESTONE_LABEL[milestone]} ${inv.code}`, at });
  }
  function settleOrder(order, at = now()) {
    if (order.settled) return; order.settled = true;
    const listing = find(db.listings, order.listingId); const harvest = find(db.harvests, listing.harvestId); const pkg = find(db.packages, harvest.packageId);
    const commission = Math.round(order.total * 0.05); const net = order.total - commission;
    ledger('SALE_COMMISSION', commission, { orderId: order.id, note: `Komisi penjualan 5% ${listing.title}`, at });
    const invs = db.investments.filter((i) => i.packageId === pkg.id && ['HARVESTED', 'COMPLETED'].includes(i.status));
    const farmerPart = Math.floor((net * pkg.shareFarmerPct) / 100); const pool = Math.floor((net * pkg.shareInvestorPct) / 100);
    const totalTrees = invs.reduce((s, i) => s + i.treeCount, 0); let paid = farmerPart;
    ledger('PAYOUT_FARMER', farmerPart, { orderId: order.id, userId: pkg.farmerId, note: `Bagi hasil Cultivator Online ${listing.title}`, at });
    for (const i of invs) {
      const part = Math.floor((pool * i.treeCount) / totalTrees); paid += part;
      ledger('PAYOUT_INVESTOR', part, { orderId: order.id, investmentId: i.id, userId: i.userId, note: `Bagi hasil penanam ${i.code}`, at });
      notify(i.userId, 'Bagi hasil diterima', `Hasil penjualan ${listing.title} sudah dibagikan untuk ${i.code}.`, `/penanam/investasi/${i.id}`, { at });
    }
    ledger('PAYOUT_PLATFORM', net - paid, { orderId: order.id, note: `Bagian NANDUR ${listing.title}`, at });
    const orders = db.orders.filter((o) => o.listingId === listing.id && o.status !== 'CANCELLED');
    if (listing.availableQuantity === 0 && orders.every((o) => o.status === 'COMPLETED')) for (const i of invs) i.status = 'COMPLETED';
  }
  function progress(i) {
    if (i.status === 'GROWING' && i.plantedAt) {
      const pkg = find(db.packages, i.packageId); const f = (Date.now() - new Date(i.plantedAt).getTime()) / (pkg.durationMonths * 30.44 * 864e5);
      return Math.round(30 + Math.min(1, Math.max(0, f)) * 55);
    }
    return { PENDING_PAYMENT: 0, FUNDED: 10, PLANTING: 25, GROWING: 30, HARVESTED: 90, COMPLETED: 100, CANCELLED: 0 }[i.status];
  }

  // ---------- tampilan objek ----------
  const vUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, verificationStatus: u.verificationStatus, rejectionReason: u.rejectionReason ?? null, createdAt: u.createdAt, avatarUrl: u.avatarUploadId ? uploadUrl(u.avatarUploadId) : null, address: u.address ?? null, isDemo: Boolean(u.demo), ...(u.demo && modeDemo ? { demo: true } : {}) });
  const ref = (id) => { const u = db.users.find((x) => x.id === id); return { id, name: u?.name ?? '' }; };
  function vLand(l, withDocs) { const { documents, ...rest } = l; const o = { ...rest, ownerName: ref(l.ownerId).name }; if (withDocs) o.documents = documents; return o; }
  function vPackage(p) {
    const { speciesId, landId, farmerId, ...rest } = p;
    return { ...rest, species: find(db.species, speciesId), land: vLand(find(db.lands, landId), false), farmer: ref(farmerId) };
  }
  function vInvestment(i) { const { userId, packageId, released, ...rest } = i; return { ...rest, package: vPackage(find(db.packages, packageId)), progressPct: progress(i) }; }
  function vReport(r) { const { farmerId, photoIds, ...rest } = r; return { ...rest, farmer: ref(farmerId), photos: photoIds.map((id) => ({ id, url: uploadUrl(id) })) }; }
  function vInspection(x) {
    const { monitorId, photoIds, ...rest } = x; const i = find(db.investments, x.investmentId);
    return { ...rest, investmentCode: i.code, packageTitle: find(db.packages, i.packageId).title, treeCount: i.treeCount, monitor: ref(monitorId), photos: photoIds.map((id) => ({ id, url: uploadUrl(id) })) };
  }
  // Jadwal monitoring kondisi: tiap 3 bulan sejak tanam atau kunjungan terakhir. Tanggal = hari kalender WIB.
  const hariWib = (t) => new Date(new Date(t).getTime() + 7 * 36e5).toISOString().slice(0, 10);
  function tambahBulan(hari, n) {
    const [y, m, d] = hari.split('-').map(Number); const akhir = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m - 1 + n, Math.min(d, akhir))).toISOString().slice(0, 10);
  }
  function vJadwal(i) {
    const p = find(db.packages, i.packageId); const l = find(db.lands, p.landId); const plantedOn = hariWib(i.plantedAt);
    const lastVisitOn = db.inspections.filter((x) => x.investmentId === i.id).map((x) => x.visitedOn).sort().at(-1) ?? null;
    const nextVisitOn = tambahBulan(lastVisitOn ?? plantedOn, 3);
    return { investmentId: i.id, investmentCode: i.code, packageTitle: p.title, speciesName: find(db.species, p.speciesId).name, treeCount: i.treeCount,
      land: { name: l.name, district: l.district, regency: l.regency, province: l.province, access: l.access }, plantedOn, lastVisitOn, nextVisitOn, overdue: nextVisitOn < hariWib(now()) };
  }
  const vTask = (t) => ({ ...t, investmentCode: find(db.investments, t.investmentId).code });
  function vHarvest(h) { const { farmerId, ...rest } = h; return { ...rest, packageTitle: find(db.packages, h.packageId).title, listingId: db.listings.find((l) => l.harvestId === h.id)?.id ?? null }; }
  function vListing(l) { const { sellerId, photoId, ...rest } = l; return { ...rest, photoUrl: photoId ? uploadUrl(photoId) : null }; }
  function vDemand(d) { const { buyerId, ...rest } = d; return { ...rest, buyer: ref(buyerId) }; }
  function vOrder(o) { const { buyerId, listingId, settled, ...rest } = o; return { ...rest, listing: vListing(find(db.listings, listingId)), buyer: ref(buyerId) }; }
  function vNotif(n) { const { userId, ...rest } = n; return rest; }

  // ---------- data contoh ----------
  function kopiRobusta() {
    db.species.push({ id: nid('species'), slug: 'kopi-robusta', name: 'Kopi Robusta', latinName: 'Coffea canephora', category: 'MULTIGUNA', description: 'Kopi dataran rendah sampai menengah yang dipanen bijinya setiap tahun, cocok ditanam di bawah pohon penaung.', elevationMin: 200, elevationMax: 1000, elevationZones: ['RENDAH', 'MENENGAH', 'TINGGI'], soil: 'Tanah gembur, kaya bahan organik, tidak tergenang, dengan pohon penaung', phMin: 4.5, phMax: 6.5, harvestYearsMin: 2.5, harvestYearsMax: 3, productTypes: ['LAIN'], yieldPerTree: 'Perkiraan 0,5 sampai 1,2 kg biji kering per pohon per tahun setelah dewasa', marketNote: 'Dibeli pengepul, penyangrai, dan industri kopi bubuk. Harga mengikuti mutu petik dan pengeringan.', risks: ['Penggerek buah kopi', 'Karat daun', 'Bunga rontok saat hujan lebat', 'Kekeringan panjang di lahan rendah'], spacingOptions: ['2.5x2.5', '3x2'], imageUrl: null });
    for (const c of db.careItems) if (['Pupuk kandang matang', 'Pupuk hayati mikoriza', 'Pemangkasan cabang'].includes(c.name)) c.speciesSlugs.push('kopi-robusta');
  }
  function akunMonitor() {
    const u = { id: nid('user'), name: 'Tim Monitoring Contoh', email: 'monitoring@nandur.test', phone: '081200000006', role: 'MONITOR', verificationStatus: 'VERIFIED', createdAt: days(-200), password: hashSandi(PASSWORD), verification: null, rejectionReason: null, demo: true };
    db.users.push(u); return u;
  }
  function seed() {
    db = { users: [], species: [], careItems: [], lands: [], packages: [], investments: [], trees: [], reports: [], inspections: [], tasks: [], harvests: [], listings: [], demands: [], orders: [], ledger: [], notifications: [], uploads: [] };
    auth = { access: new Map(), refresh: new Map(), families: new Map(), kode: new Map(), batas: new Map() };
    stats = { refreshCalls: 0, reuseDetected: 0 };
    counters = {};
    const user = (name, email, phone, role, verificationStatus, demo) => { const u = { id: nid('user'), name, email, phone, role, verificationStatus, createdAt: days(-200), password: hashSandi(PASSWORD), verification: null, rejectionReason: null, demo }; db.users.push(u); return u; };
    const admin = user('Admin Nandur', 'admin@nandur.test', '081200000001', 'ADMIN', 'VERIFIED', true);
    const penanam = user('Penanam Contoh', EMAIL_CONTOH, '081200000002', 'INVESTOR', 'VERIFIED', true);
    const petani = user('Petani Contoh', 'petani@nandur.test', '081200000003', 'FARMER', 'VERIFIED', true);
    const pembeli = user('Pembeli Contoh', 'pembeli@nandur.test', '081200000004', 'BUYER', 'VERIFIED', true);
    const petani2 = user('Petani Contoh Dua', 'petani2@nandur.test', '081200000005', 'FARMER', 'PENDING', false);
    const upload = (ownerId, visibility, name) => { const u = { id: nid('upload'), ownerId, visibility, type: 'image/png', name, data: PNG, createdAt: days(-20) }; db.uploads.push(u); return u.id; };
    const up = { ktp2: upload(petani2.id, 'PRIVATE', 'ktp.png'), sert: upload(petani2.id, 'PRIVATE', 'sertifikat.png'), surat: upload(petani2.id, 'PRIVATE', 'surat-pengantar.png'), fotoLahan: upload(petani2.id, 'PUBLIC', 'lahan.png'), fotoLaporan: upload(petani.id, 'PUBLIC', 'laporan.png'), ktp1: upload(petani.id, 'PRIVATE', 'ktp.png') };
    petani2.verification = { idNumber: '3507010101900002', bankName: 'Bank Contoh', bankAccount: '1234567890', bankHolder: 'Petani Contoh Dua', ktpUploadId: up.ktp2 };
    petani.verification = { idNumber: '3203010101850001', bankName: 'Bank Contoh', bankAccount: '9876543210', bankHolder: 'Petani Contoh', ktpUploadId: up.ktp1 };

    const sp = (slug, name, latinName, category, eMin, eMax, zones, soil, ph, hy, productTypes, yieldPerTree, marketNote, risks, spacingOptions, description) => {
      const s = { id: nid('species'), slug, name, latinName, category, description, elevationMin: eMin, elevationMax: eMax, elevationZones: zones, soil, phMin: ph[0], phMax: ph[1], harvestYearsMin: hy[0], harvestYearsMax: hy[1], productTypes, yieldPerTree, marketNote, risks, spacingOptions, imageUrl: null };
      db.species.push(s); return s;
    };
    const sengon = sp('sengon', 'Sengon', 'Falcataria moluccana', 'KAYU', 0, 800, ['RENDAH', 'MENENGAH'], 'Lempung berpasir, gembur, tidak tergenang', [6, 7], [5, 7], ['KAYU'], '0,3 sampai 0,5 m³ kayu per pohon saat tebang', 'Diserap pabrik kayu lapis dan palet. Harga mengikuti diameter batang.', ['Karat tumor', 'Penggerek batang (boktor)', 'Rebah saat angin kencang'], ['2x3', '3x3', '3x4'], 'Pohon kayu cepat tumbuh yang biasa ditebang pada umur lima sampai tujuh tahun.');
    const jati = sp('jati', 'Jati', 'Tectona grandis', 'KAYU', 0, 700, ['RENDAH'], 'Tanah berkapur, drainase baik', [6, 8], [15, 20], ['KAYU'], '0,4 sampai 0,8 m³ kayu per pohon saat tebang', 'Kayu mebel bernilai tinggi dengan permintaan stabil.', ['Ulat daun jati', 'Inger-inger (rayap batang)', 'Kebakaran lahan saat kemarau'], ['3x3', '4x4'], 'Kayu keras untuk mebel dan bangunan. Butuh musim kemarau yang jelas.');
    const mahoni = sp('mahoni', 'Mahoni', 'Swietenia macrophylla', 'KAYU', 0, 1000, ['RENDAH', 'MENENGAH'], 'Hampir semua jenis tanah yang tidak tergenang', [6, 7.5], [12, 15], ['KAYU'], '0,3 sampai 0,6 m³ kayu per pohon saat tebang', 'Dipakai untuk mebel dan kusen.', ['Penggerek pucuk', 'Pertumbuhan lambat di tanah padat'], ['3x3', '4x4'], 'Kayu pertukangan yang tahan di banyak kondisi lahan.');
    const durian = sp('durian', 'Durian', 'Durio zibethinus', 'MULTIGUNA', 50, 800, ['RENDAH', 'MENENGAH'], 'Lempung gembur, kaya bahan organik', [5.5, 6.5], [5, 8], ['BUAH', 'KAYU'], '50 sampai 150 buah per pohon per musim setelah dewasa', 'Harga tinggi saat musim raya; varietas unggul dicari pasar kota besar.', ['Busuk akar dan kanker batang', 'Penggerek buah', 'Bunga rontok saat hujan lebat'], ['8x8', '10x10'], 'Pohon buah berumur panjang; kayunya dapat dimanfaatkan di akhir masa produktif.');
    const alpukat = sp('alpukat', 'Alpukat', 'Persea americana', 'MULTIGUNA', 200, 1500, ['MENENGAH', 'TINGGI'], 'Lempung berpasir, drainase sangat baik', [5.5, 7], [3, 5], ['BUAH'], '40 sampai 100 kg buah per pohon per tahun', 'Permintaan naik untuk pasar segar dan olahan.', ['Busuk akar jika tergenang', 'Ulat kipat', 'Lalat buah'], ['6x6', '7x7'], 'Pohon buah yang mulai berbuah pada tahun ketiga sampai kelima.');
    sp('kopi-arabika', 'Kopi Arabika', 'Coffea arabica', 'MULTIGUNA', 1000, 2000, ['TINGGI'], 'Tanah vulkanik gembur dengan pohon penaung', [5.5, 6.5], [3, 4], ['LAIN'], '0,5 sampai 1 kg biji kering per pohon per tahun', 'Biji kopi dataran tinggi dibeli sangrai dan eksportir.', ['Karat daun', 'Penggerek buah kopi', 'Embun beku di lahan sangat tinggi'], ['2x2', '2.5x2.5'], 'Tanaman dataran tinggi yang dipanen biji buahnya setiap tahun.');

    const care = (category, name, purpose, benefit, dosage, method, timing, priceNote, speciesSlugs) => db.careItems.push({ id: nid('care'), category, name, purpose, benefit, dosage, method, timing, priceNote, speciesSlugs });
    care('PUPUK', 'Pupuk kandang matang', 'Pupuk dasar saat tanam', 'Menggemburkan tanah dan memberi hara awal', '5 sampai 10 kg per lubang tanam', 'Campur dengan tanah galian sebelum bibit ditanam', 'Dua minggu sebelum tanam', 'Sekitar Rp800 sampai Rp1.500 per kg', ['sengon', 'jati', 'mahoni', 'durian', 'alpukat', 'kopi-arabika']);
    care('PUPUK', 'NPK 15-15-15', 'Pupuk susulan', 'Mempercepat pertumbuhan batang dan daun', '100 sampai 250 gram per pohon', 'Tabur melingkar selebar tajuk, lalu tutup tanah', 'Awal dan akhir musim hujan', 'Sekitar Rp15.000 sampai Rp20.000 per kg', ['sengon', 'jati', 'durian', 'alpukat']);
    care('SUPLEMEN', 'Dolomit', 'Menaikkan pH tanah masam', 'Akar menyerap hara lebih baik', '0,5 sampai 1 kg per lubang tanam', 'Tabur dan aduk dengan tanah', 'Dua sampai empat minggu sebelum tanam', 'Sekitar Rp1.000 sampai Rp2.000 per kg', ['durian', 'alpukat', 'kopi-arabika']);
    care('SUPLEMEN', 'Pupuk hayati mikoriza', 'Membantu akar muda', 'Bibit lebih tahan kering', '10 sampai 20 gram per bibit', 'Tabur di lubang tanam mengenai akar', 'Saat tanam', 'Sekitar Rp30.000 per kg', ['sengon', 'mahoni', 'kopi-arabika']);
    care('HERBISIDA', 'Penyiangan dan herbisida kontak', 'Mengendalikan gulma di piringan pohon', 'Mengurangi persaingan air dan hara', 'Sesuai label kemasan', 'Utamakan penyiangan manual di sekitar pohon muda; semprot hanya di luar piringan', 'Tiap tiga bulan pada dua tahun pertama', 'Bergantung luas lahan', ['sengon', 'jati', 'mahoni']);
    care('PESTISIDA', 'Insektisida nabati mimba', 'Mengendalikan ulat dan kutu daun', 'Aman bagi serangga penyerbuk jika dipakai sore hari', '5 ml per liter air', 'Semprot merata pada daun', 'Saat serangan terlihat', 'Sekitar Rp40.000 per botol 100 ml', ['jati', 'alpukat', 'durian']);
    care('FUNGISIDA', 'Fungisida tembaga', 'Mencegah busuk batang dan karat daun', 'Menekan jamur di musim hujan', '2 gram per liter air', 'Oles pada luka batang atau semprot daun', 'Awal musim hujan', 'Sekitar Rp60.000 per 500 gram', ['durian', 'kopi-arabika', 'sengon']);
    care('PERAWATAN', 'Pemangkasan cabang', 'Membentuk batang lurus dan tajuk sehat', 'Kayu lebih bernilai, sinar matahari masuk merata', 'Buang cabang di sepertiga bawah batang', 'Potong rapat dengan gergaji tajam, tutup luka besar', 'Akhir musim kemarau', 'Tenaga kerja harian', ['sengon', 'jati', 'mahoni', 'kopi-arabika']);
    kopiRobusta();

    const land = (owner, name, purpose, status, province, regency, district, address, areaHa, elevationM, soilType, soilPh, lat, lng, access, infrastructure, existingTrees, photoIds = [], documents = []) => {
      const l = { id: nid('land'), ownerId: owner.id, name, purpose, status, province, regency, district, address, areaHa, elevationM, zone: zoneOf(elevationM), soilType, soilPh, lat, lng, access, infrastructure, existingTrees, photoIds, documents, rejectionReason: null, createdAt: days(-150 + db.lands.length * 10) };
      db.lands.push(l); return l;
    };
    const l1 = land(petani, 'Kebun Cikalong', 'PARTNER', 'VERIFIED', 'Jawa Barat', 'Kabupaten Cianjur', 'Cikalongkulon', 'Blok Pasir, Desa Contoh', 3.5, 650, 'Lempung berpasir', 6.2, -6.7421, 107.2105, 'Jalan desa berbatu, bisa dilalui truk kecil', ['Sumber air', 'Gubuk jaga'], 'Beberapa pohon pisang di batas lahan');
    const l2 = land(petani, 'Kebun Sumberejo', 'PARTNER', 'VERIFIED', 'Jawa Tengah', 'Kabupaten Wonosobo', 'Kejajar', 'Dusun Contoh, lereng timur', 2, 1250, 'Tanah vulkanik', 5.9, -7.2817, 109.9312, 'Jalan setapak 300 meter dari jalan aspal', ['Sumber air'], 'Tidak ada');
    const l3 = land(petani, 'Kebun Way Jepara', 'PARTNER', 'VERIFIED', 'Lampung', 'Kabupaten Lampung Timur', 'Way Jepara', 'Desa Contoh', 5, 80, 'Lempung berkapur', 6.8, -5.2051, 105.7203, 'Jalan kabupaten, bisa dilalui truk', ['Listrik', 'Gudang'], 'Singkong sisa musim lalu');
    land(petani2, 'Lahan Poncokusumo', 'PARTNER', 'SUBMITTED', 'Jawa Timur', 'Kabupaten Malang', 'Poncokusumo', 'Desa Contoh, blok utara', 1.8, 900, 'Tanah vulkanik', 6.1, -8.0412, 112.8015, 'Jalan desa beraspal', ['Sumber air'], 'Tidak ada', [up.fotoLahan], [{ type: 'SERTIFIKAT', uploadId: up.sert }, { type: 'SURAT_PENGANTAR', uploadId: up.surat }]);
    land(penanam, 'Tanah keluarga di Lebak', 'OWN_SERVICE', 'DRAFT', 'Banten', 'Kabupaten Lebak', 'Cibadak', 'Kampung Contoh', 0.8, 220, 'Lempung', null, -6.3702, 106.2501, 'Jalan kampung', [], 'Belum ditanami');
    const lTolak = land(petani, 'Kebun Cibeber', 'PARTNER', 'REJECTED', 'Jawa Barat', 'Kabupaten Cianjur', 'Cibeber', 'Blok Tengah, Desa Contoh', 1.2, 480, 'Lempung', 6.0, -6.9312, 107.1204, 'Jalan desa', ['Sumber air'], 'Tidak ada');
    lTolak.rejectionReason = 'Surat pengantar desa belum dilampirkan dan titik lokasi berada di luar batas desa. Lampirkan suratnya dan periksa lagi titik lokasinya.';

    const pkg = (title, status, s, l, pricePerTree, totalSlots, availableSlots, minTrees, durationMonths, shares, projLow, projHigh, description) => {
      const p = { id: nid('pkg'), title, status, speciesId: s.id, landId: l.id, farmerId: l.ownerId, pricePerTree, totalSlots, availableSlots, minTrees, durationMonths, spacingOptions: s.spacingOptions, shareInvestorPct: shares[0], shareFarmerPct: shares[1], sharePlatformPct: shares[2], projectionLowPerTree: projLow, projectionHighPerTree: projHigh, description, reservedForUserId: null };
      db.packages.push(p); return p;
    };
    const p1 = pkg('Sengon Cikalong', 'OPEN', sengon, l1, 35000, 500, 320, 5, 72, [50, 40, 10], 60000, 110000, 'Kebun sengon di lereng Cianjur. Tebang sekaligus pada tahun keenam.');
    const p2 = pkg('Alpukat Sumberejo', 'OPEN', alpukat, l2, 85000, 200, 150, 5, 60, [50, 40, 10], 150000, 320000, 'Alpukat mentega di dataran tinggi Wonosobo, panen bertahap mulai tahun keempat.');
    const p3 = pkg('Jati Way Jepara', 'OPEN', jati, l3, 60000, 400, 300, 10, 180, [55, 35, 10], 350000, 900000, 'Jati unggul di lahan berkapur Lampung Timur. Masa tunggu panjang.');
    pkg('Mahoni Cikalong', 'DRAFT', mahoni, l1, 45000, 300, 300, 10, 156, [50, 40, 10], 200000, 480000, 'Rancangan paket mahoni, belum diterbitkan.');
    const p5 = pkg('Durian Way Jepara', 'FULL', durian, l3, 150000, 100, 0, 2, 84, [50, 40, 10], 400000, 1200000, 'Kebun durian yang seluruh pohonnya sudah dipesan.');
    const p6 = pkg('Sengon Cikalong Blok Lama', 'CLOSED', sengon, l1, 30000, 50, 0, 5, 72, [50, 40, 10], 55000, 100000, 'Blok sengon pertama yang sudah ditebang dan dijual.');

    const inv = (p, treeCount, status, code, createdDaysAgo, o = {}) => {
      const b = { treeCount, fertilizerPlan: o.fertilizerPlan ?? 'STANDAR', carePlan: o.carePlan ?? 'DASAR' };
      const i = { id: nid('inv'), code, userId: penanam.id, packageId: p.id, treeCount, spacing: p.spacingOptions[0], fertilizerPlan: b.fertilizerPlan, carePlan: b.carePlan, harvestMethod: o.harvestMethod ?? 'SEKALIGUS', ...price(p, b), status, shareInvestorPct: p.shareInvestorPct, shareFarmerPct: p.shareFarmerPct, sharePlatformPct: p.sharePlatformPct, escrowBalance: 0, agreedAt: days(-createdDaysAgo), paidAt: null, plantedAt: null, createdAt: days(-createdDaysAgo), released: [] };
      db.investments.push(i); return i;
    };
    const dep = (i, at) => { i.paidAt = at; i.escrowBalance = i.subtotal; ledger('DEPOSIT', i.total, { investmentId: i.id, userId: penanam.id, note: `Setoran dana titipan ${i.code} (simulasi)`, at }); ledger('MANAGEMENT_FEE', i.managementFee, { investmentId: i.id, userId: penanam.id, note: `Biaya pengelolaan 7,5% ${i.code}`, at }); };
    const report = (i, treeId, activity, daysAgo, status, o = {}) => {
      const r = { id: nid('report'), clientId: uuid(), investmentId: i.id, treeId, farmerId: petani.id, activity, occurredAt: days(-daysAgo), notes: o.notes ?? '', heightCm: o.heightCm ?? null, diameterCm: o.diameterCm ?? null, condition: o.condition ?? null, leafCondition: o.leafCondition ?? null, stemCondition: o.stemCondition ?? null, hasFlower: false, hasFruit: false, inputName: o.inputName ?? null, inputDose: o.inputDose ?? null, lat: o.lat ?? null, lng: o.lng ?? null, photoIds: o.noPhoto ? [] : [up.fotoLaporan], status, reviewNote: o.reviewNote ?? null, recommendation: o.recommendation ?? null, createdAt: days(-daysAgo) };
      db.reports.push(r); return r;
    };

    // 1: GROWING
    const i1 = inv(p1, 5, 'GROWING', 'NDR-7K2M9A', 120, { carePlan: 'LENGKAP' });
    dep(i1, days(-119)); i1.plantedAt = days(-105);
    makeTrees(i1, 'ALIVE', { located: true, plantedAt: days(-105), height: 95, diameter: 1.4, photo: uploadUrl(up.fotoLaporan) });
    const t1 = db.trees[0].id;
    report(i1, null, 'PENANAMAN', 105, 'APPROVED', { notes: 'Lima bibit sengon ditanam, semua sehat.', condition: 'BAIK', lat: l1.lat, lng: l1.lng });
    report(i1, t1, 'PENGUKURAN', 45, 'APPROVED', { notes: 'Pengukuran pertama.', heightCm: 98, diameterCm: 1.5, condition: 'BAIK', leafCondition: 'BAIK', stemCondition: 'BAIK', recommendation: 'Lanjutkan penyiraman saat kemarau.' });
    report(i1, t1, 'PENGUKURAN', 2, 'SUBMITTED', { notes: 'Pengukuran kedua, tumbuh baik.', heightCm: 132, diameterCm: 2.1, condition: 'BAIK', leafCondition: 'BAIK', stemCondition: 'CUKUP' });
    report(i1, null, 'PEMUPUKAN', 6, 'NEEDS_REVISION', { notes: 'Pupuk susulan diberikan.', inputName: 'NPK 15-15-15', inputDose: '100 gram per pohon', noPhoto: true, reviewNote: 'Foto tidak ada. Mohon kirim ulang dengan foto saat pemupukan.' });
    release(i1, 'PLANTING', days(-100));
    makeTask(i1, 'Tanam bibit', 'PENANAMAN', 'Tanam semua bibit sesuai jarak tanam yang dipilih, lalu kirim laporan dengan foto.', days(-105), 'DONE');
    makeTask(i1, 'Ukur tinggi dan diameter batang', 'PENGUKURAN', 'Ukur tinggi pohon dan diameter batang setinggi dada, sertakan foto.', days(5));
    makeTask(i1, 'Pupuk susulan', 'PEMUPUKAN', 'Beri NPK sesuai panduan, lalu kirim laporan dengan foto.', days(-3));
    const monitor = akunMonitor();
    db.inspections.push({ id: nid('inspection'), investmentId: i1.id, monitorId: monitor.id, visitedOn: hariWib(days(-12)), aliveCount: 5, avgHeightCm: 126, avgDiameterCm: 2, condition: 'BAIK', notes: 'Semua pohon hidup dan batang lurus. Gulma di sekitar pohon perlu dibersihkan.', photoIds: [upload(monitor.id, 'PUBLIC', 'monitoring.png')], createdAt: days(-12) });
    // 2: FUNDED
    const i2 = inv(p2, 10, 'FUNDED', 'NDR-4P8QX2', 4);
    payInvestment(i2, days(-3));
    // 3: PENDING_PAYMENT
    const i3 = inv(p3, 20, 'PENDING_PAYMENT', 'NDR-9T3VB6', 1, { fertilizerPlan: 'INTENSIF' });
    // 4: COMPLETED
    const i4 = inv(p6, 50, 'HARVESTED', 'NDR-2H5WD8', 2300);
    dep(i4, days(-2299)); i4.plantedAt = days(-2280);
    makeTrees(i4, 'HARVESTED', { located: true, plantedAt: days(-2280), height: 1650, diameter: 28 });
    report(i4, null, 'PENANAMAN', 2280, 'APPROVED', { notes: 'Lima puluh bibit ditanam.', condition: 'BAIK' });
    report(i4, null, 'PERAWATAN', 1500, 'APPROVED', { notes: 'Pemangkasan cabang bawah.' });
    report(i4, null, 'PENGUKURAN', 200, 'APPROVED', { notes: 'Rata-rata diameter 28 cm.', heightCm: 1650, diameterCm: 28, condition: 'BAIK' });
    report(i4, null, 'PANEN', 60, 'APPROVED', { notes: 'Tebang habis, 40 m³ kayu bulat.' });
    release(i4, 'PLANTING', days(-2270)); release(i4, 'GROWING', days(-1490)); release(i4, 'PRE_HARVEST', days(-190));

    const harvest = (p, productType, quantity, unit, daysAgo, notes) => { const h = { id: nid('harvest'), packageId: p.id, farmerId: petani.id, productType, quantity, unit, harvestedAt: days(-daysAgo), notes }; db.harvests.push(h); return h; };
    const listing = (h, title, pricePerUnit, availableQuantity, status, shippingNote, daysAgo) => {
      const p = find(db.packages, h.packageId); const l = find(db.lands, p.landId);
      const x = { id: nid('listing'), harvestId: h.id, sellerId: petani.id, title, productType: h.productType, speciesName: find(db.species, p.speciesId).name, quantity: h.quantity, availableQuantity, unit: h.unit, pricePerUnit, province: l.province, regency: l.regency, shippingNote, status, photoId: null, createdAt: days(-daysAgo) };
      db.listings.push(x); return x;
    };
    const h1 = harvest(p5, 'BUAH', 800, 'kg', 6, 'Panen raya durian, kelas A.');
    const h2 = harvest(p6, 'KAYU', 10, 'm³', 58, 'Kayu bulat sengon diameter 25 sampai 30 cm.');
    const h3 = harvest(p5, 'BUAH', 300, 'kg', 5, 'Durian kelas B, ukuran kecil.');
    const h4 = harvest(p6, 'KAYU', 30, 'm³', 60, 'Kayu bulat sengon diameter di atas 30 cm.');
    const li1 = listing(h1, 'Durian Way Jepara kelas A', 45000, 750, 'OPEN', 'Dikirim dengan truk berpendingin dari Lampung Timur. Ongkos kirim ditanggung pembeli.', 5);
    const li2 = listing(h2, 'Kayu bulat sengon 25–30 cm', 950000, 5, 'OPEN', 'Ambil di lokasi atau kirim dengan truk. Minimal 1 m³.', 55);
    listing(h3, 'Durian Way Jepara kelas B', 28000, 300, 'OPEN', 'Cocok untuk olahan. Dikirim dari Lampung Timur.', 4);
    const li4 = listing(h4, 'Kayu bulat sengon di atas 30 cm', 1100000, 0, 'SOLD', 'Ambil di lokasi.', 58);

    const order = (l, quantity, status, daysAgo) => { const o = { id: nid('order'), listingId: l.id, buyerId: pembeli.id, quantity, total: quantity * l.pricePerUnit, status, shippingAddress: 'Gudang Contoh, Jalan Contoh No. 1, Kota Contoh', createdAt: days(-daysAgo) }; db.orders.push(o); return o; };
    order(li1, 50, 'PENDING', 1);
    order(li2, 5, 'SHIPPED', 10);
    const o3 = order(li4, 30, 'COMPLETED', 50);
    settleOrder(o3, days(-40));
    i4.status = 'COMPLETED'; // contoh: dianggap seluruh stok blok ini sudah terjual

    const demand = (type, commodity, productType, volume, unit, intensity, targetPrice, specification, daysAgo) => db.demands.push({ id: nid('demand'), buyerId: pembeli.id, type, commodity, productType, volume, unit, intensity, targetPrice, specification, status: 'OPEN', createdAt: days(-daysAgo) });
    demand('ONE_TIME', 'Kayu sengon', 'KAYU', 20, 'm³', null, 1000000, 'Kayu bulat, diameter minimal 25 cm, panjang 2,6 m.', 8);
    demand('REGULAR', 'Alpukat mentega', 'BUAH', 200, 'kg', 'Setiap bulan', 22000, 'Berat 300 sampai 500 gram per buah, matang pohon.', 3);

    notify(penanam.id, 'Laporan baru dari kebun', `Cultivator Online mengirim laporan pengukuran untuk ${i1.code}.`, `/penanam/investasi/${i1.id}`, { at: days(-2) });
    notify(penanam.id, 'Pembayaran diterima', `Dana titipan ${i2.code} sudah tercatat (simulasi).`, `/penanam/investasi/${i2.id}`, { at: days(-3) });
    notify(penanam.id, 'Menunggu pembayaran', `Selesaikan pembayaran ${i3.code} agar pohon Anda bisa ditanam.`, `/penanam/investasi/${i3.id}`, { at: days(-1) });
    notify(penanam.id, 'Pohon sudah ditanam', `Semua pohon ${i1.code} sudah ditanam.`, `/penanam/investasi/${i1.id}`, { at: days(-104), readAt: days(-103) });
    notify(petani.id, 'Laporan perlu diperbaiki', 'Laporan pemupukan Anda perlu foto. Buka aplikasi untuk mengirim ulang.', null, { at: days(-5) });
    notify(petani.id, 'Tugas baru', `Ada tiga tugas baru untuk ${i2.code}.`, null, { at: days(-3) });
    notify(petani.id, 'Dana dicairkan', `Pencairan tahap Tanam untuk ${i1.code} sudah dicatat.`, null, { at: days(-100), readAt: days(-99) });
    notify(pembeli.id, 'Pesanan dikirim', 'Pesanan kayu bulat sengon Anda sedang dalam perjalanan.', '/pembeli/pesanan', { at: days(-2) });
    notify(pembeli.id, 'Pesanan selesai', 'Terima kasih. Pesanan kayu sengon Anda sudah selesai.', '/pembeli/pesanan', { at: days(-40), readAt: days(-39) });
    notify(admin.id, 'Cultivator Online baru menunggu verifikasi', 'Petani Contoh Dua mengirim data verifikasi.', '/admin/petani', { at: days(-2) });
    notify(admin.id, 'Lahan baru diajukan', 'Lahan Poncokusumo menunggu tinjauan.', '/admin/lahan', { at: days(-2) });
    notify(admin.id, 'Laporan menunggu tinjauan', `Ada laporan pengukuran baru untuk ${i1.code}.`, '/admin/laporan', { at: days(-2), readAt: days(-1) });
  }

  // ---------- validasi ----------
  function check(body) {
    const d = {}; const b = body && typeof body === 'object' ? body : {};
    const has = (k) => b[k] !== undefined && b[k] !== null && b[k] !== '';
    const v = {
      str(k, o = {}) { if (!has(k)) { if (!o.optional) d[k] = 'Wajib diisi.'; } else if (typeof b[k] !== 'string') d[k] = 'Harus berupa teks.'; else if (o.min && b[k].length < o.min) d[k] = `Minimal ${o.min} karakter.`; return v; },
      num(k, o = {}) { if (!has(k)) { if (!o.optional) d[k] = 'Wajib diisi.'; } else if (typeof b[k] !== 'number' || !Number.isFinite(b[k])) d[k] = 'Harus berupa angka.'; else if (o.int && !Number.isInteger(b[k])) d[k] = 'Harus bilangan bulat.'; else if (o.min !== undefined && b[k] < o.min) d[k] = `Minimal ${o.min}.`; else if (o.max !== undefined && b[k] > o.max) d[k] = `Maksimal ${o.max}.`; return v; },
      oneOf(k, list, o = {}) { if (!has(k)) { if (!o.optional) d[k] = 'Wajib dipilih.'; } else if (!list.includes(b[k])) d[k] = `Pilihan tidak dikenal. Pilih salah satu: ${list.join(', ')}.`; return v; },
      uuid(k, o = {}) { if (!has(k)) { if (!o.optional) d[k] = 'Wajib diisi.'; } else if (!isUuid(b[k])) d[k] = 'ID tidak sah.'; return v; },
      date(k, o = {}) { if (!has(k)) { if (!o.optional) d[k] = 'Wajib diisi.'; } else if (typeof b[k] !== 'string' || Number.isNaN(Date.parse(b[k]))) d[k] = 'Tanggal tidak sah.'; return v; },
      bool(k) { if (has(k) && typeof b[k] !== 'boolean') d[k] = 'Harus ya atau tidak.'; return v; },
      arr(k) { if (has(k) && !Array.isArray(b[k])) d[k] = 'Harus berupa daftar.'; return v; },
      fail(k, msg) { d[k] = msg; return v; },
      done() { if (Object.keys(d).length) throw E.validation(d); return b; },
    };
    return v;
  }

  // ---------- auth ----------
  let perangkatKini = 'Peramban';
  function issue(userId, family = uuid()) {
    if (!auth.families.has(family)) auth.families.set(family, { userId, revoked: false, device: perangkatKini, createdAt: now(), lastUsedAt: now() });
    else auth.families.get(family).lastUsedAt = now();
    const accessToken = 'at_' + heksAcak(24); const refreshToken = 'rt_' + heksAcak(32);
    auth.access.set(accessToken, { userId, family, exp: Date.now() + ttlAkses });
    auth.refresh.set(refreshToken, { family, used: false, exp: Date.now() + REFRESH_TTL });
    return { accessToken, refreshToken };
  }
  function sesiDari(token) {
    if (!token) return null;
    const t = auth.access.get(token); if (!t || t.exp < Date.now() || auth.families.get(t.family)?.revoked) return null;
    const user = db.users.find((u) => u.id === t.userId);
    return user ? { user, family: t.family } : null;
  }

  // ---------- router ----------
  const routes = [];
  function R(method, path, roles, fn) {
    const keys = []; const re = new RegExp('^' + path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ method, re, keys, roles, fn });
  }
  const out = (status, data, meta) => ({ __out: true, status, data, meta });
  function page(list, q, map = (x) => x) {
    const p = Math.max(1, parseInt(q.page, 10) || 1); const ps = Math.min(100, Math.max(1, parseInt(q.pageSize, 10) || 20));
    return out(200, list.slice((p - 1) * ps, p * ps).map(map), { page: p, pageSize: ps, total: list.length });
  }
  const newest = (list) => [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const ANY = '*';

  function canSeeInvestment(u, i) { const p = find(db.packages, i.packageId); return u.role === 'ADMIN' || i.userId === u.id || p.farmerId === u.id; }
  function getInvestment(u, id) { const i = find(db.investments, id, 'Investasi'); if (!canSeeInvestment(u, i)) throw E.forbidden('Investasi ini bukan milik Anda.'); return i; }
  function packageVisible(p, u) {
    if (u?.role === 'ADMIN') return true;
    if (p.status === 'DRAFT') return false;
    return !p.reservedForUserId || p.reservedForUserId === u?.id;
  }
  function quoteInput(c, u) {
    const b = check(c.body).uuid('packageId').num('treeCount', { int: true, min: 1 }).str('spacing').oneOf('fertilizerPlan', Object.keys(ENUM.Fertilizer)).oneOf('carePlan', Object.keys(ENUM.Care)).oneOf('harvestMethod', ENUM.Harvest).done();
    const p = db.packages.find((x) => x.id === b.packageId); if (!p || !packageVisible(p, u)) throw E.notFound('Paket tanam');
    if (p.status !== 'OPEN') throw E.state(p.status === 'FULL' ? 'Semua pohon di paket ini sudah dipesan. Pilih paket lain.' : 'Paket ini belum atau sudah tidak dibuka.');
    const v = check(b);
    if (b.treeCount < p.minTrees) v.fail('treeCount', `Minimal ${p.minTrees} pohon untuk paket ini.`);
    else if (b.treeCount > p.availableSlots) v.fail('treeCount', `Hanya tersisa ${p.availableSlots} pohon di paket ini.`);
    if (!p.spacingOptions.includes(b.spacing)) v.fail('spacing', `Jarak tanam tidak tersedia. Pilih salah satu: ${p.spacingOptions.join(', ')}.`);
    v.done();
    return { b, p };
  }

  // Auth
  R('POST', '/auth/register', null, (c) => {
    const b = check(c.body).str('name').str('email').str('phone').str('password', { min: 8 }).oneOf('role', ['INVESTOR', 'FARMER', 'BUYER']).done();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email)) throw E.validation({ email: 'Alamat email tidak sah.' });
    const email = b.email.trim().toLowerCase();
    if (db.users.some((u) => u.email === email)) throw E.conflict('Email ini sudah terdaftar. Silakan masuk atau pakai email lain.');
    const u = { id: nid('user'), name: b.name.trim(), email, phone: b.phone, role: b.role, verificationStatus: 'UNSUBMITTED', createdAt: now(), password: hashSandi(b.password), verification: null, rejectionReason: null, demo: false };
    db.users.push(u);
    return out(201, { user: vUser(u), ...issue(u.id) });
  });
  R('POST', '/auth/login', null, (c) => {
    const b = check(c.body).str('email').str('password').done();
    const u = db.users.find((x) => x.email === b.email.trim().toLowerCase());
    if (!u || u.password !== hashSandi(b.password)) throw E.unauth('Email atau kata sandi salah. Periksa lagi lalu coba masuk.');
    return { user: vUser(u), ...issue(u.id) };
  });
  R('POST', '/auth/refresh', null, (c) => {
    const b = check(c.body).str('refreshToken').done(); stats.refreshCalls++;
    const t = auth.refresh.get(b.refreshToken); if (!t) throw E.unauth();
    const fam = auth.families.get(t.family);
    if (t.used) { if (!fam.revoked) { fam.revoked = true; stats.reuseDetected++; } throw E.unauth('Sesi dihentikan demi keamanan. Silakan masuk lagi.'); }
    if (fam.revoked || t.exp < Date.now()) throw E.unauth();
    t.used = true;
    return issue(fam.userId, t.family);
  });
  R('POST', '/auth/logout', null, (c) => {
    const t = auth.refresh.get(c.body?.refreshToken); if (t) auth.families.get(t.family).revoked = true;
    return out(204);
  });
  // Lupa kata sandi. Kode 6 angka, 15 menit, 5 percobaan, sekali pakai, disimpan sebagai hash.
  const hashKode = (userId, kode) => { let h = 0x811c9dc5; for (const ch of `${userId}:${kode}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const emailSah = (e) => typeof e === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim());
  // Batas per email per 15 menit (429), berlaku juga untuk email yang tidak terdaftar.
  function batasi(jenis, email, maks) {
    const kunci = `${jenis}:${String(email).trim().toLowerCase()}`; const t = kini();
    let b = auth.batas.get(kunci);
    if (!b || t - b.mulai >= BATAS_JENDELA) { b = { n: 0, mulai: t }; auth.batas.set(kunci, b); }
    if (b.n >= maks) throw E.terlaluSering();
    b.n++;
  }
  function cabutSemua(userId, kecuali = null) { for (const [id, f] of auth.families) if (f.userId === userId && id !== kecuali) f.revoked = true; }
  R('POST', '/auth/forgot-password', null, (c) => {
    const b = check(c.body).str('email').done();
    if (!emailSah(b.email)) throw E.validation({ email: 'Alamat email tidak sah.' });
    if (!modeDemo) throw E.emailMati();
    const u = db.users.find((x) => x.email === b.email.trim().toLowerCase());
    if (u?.demo) throw E.akunDemo();
    batasi('lupa', b.email, BATAS_MINTA_KODE);
    if (!u) return out(202, { sent: true });
    const demoCode = String(globalThis.crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
    auth.kode.set(u.id, { hash: hashKode(u.id, demoCode), exp: kini() + KODE_TTL, coba: 0 });
    return out(202, { sent: true, demoCode });
  });
  R('POST', '/auth/reset-password', null, (c) => {
    const b = check(c.body).str('email').str('code').str('password', { min: 8 }).done();
    const u = db.users.find((x) => x.email === b.email.trim().toLowerCase());
    if (u?.demo) throw E.akunDemo();
    batasi('atur', b.email, BATAS_COBA_ATUR);
    const k = u ? auth.kode.get(u.id) : null;
    if (!k) throw E.kodeSalah();
    if (k.exp < kini() || k.coba >= KODE_MAKS_COBA) { auth.kode.delete(u.id); throw E.kodeSalah(); }
    if (k.hash !== hashKode(u.id, b.code.trim())) { k.coba++; throw E.kodeSalah(); }
    auth.kode.delete(u.id);
    u.password = hashSandi(b.password);
    cabutSemua(u.id);
    return out(204);
  });
  R('POST', '/auth/change-password', ANY, (c) => {
    if (c.user.demo) throw E.akunDemo();
    const b = check(c.body).str('currentPassword').str('newPassword', { min: 8 }).str('refreshToken', { optional: true }).done();
    if (c.user.password !== hashSandi(b.currentPassword)) throw E.sandiSalah();
    c.user.password = hashSandi(b.newPassword);
    // Dengan refreshToken milik sendiri, sesi itu tetap hidup; tanpa itu semua sesi dicabut.
    const rt = b.refreshToken ? auth.refresh.get(b.refreshToken) : null;
    const tetap = rt && auth.families.get(rt.family)?.userId === c.user.id ? rt.family : null;
    cabutSemua(c.user.id, tetap);
    auth.kode.delete(c.user.id);
    return out(204);
  });
  // Mode demo: 404 bila mati (dicek sebelum token), 403 bila bukan akun demo.
  R('POST', '/demo/switch-role', null, (c) => {
    if (!modeDemo) throw E.notFound('Alamat');
    if (!c.user) throw E.unauth();
    if (!c.user.demo) throw E.forbidden('Ganti peran hanya tersedia untuk akun contoh.');
    const b = check(c.body).oneOf('role', ENUM.Role).done();
    const target = db.users.find((u) => u.demo && u.role === b.role);
    auth.families.get(c.family).revoked = true;
    return { user: vUser(target), ...issue(target.id) };
  });
  R('GET', '/me', ANY, (c) => vUser(c.user));
  R('PATCH', '/me', ANY, (c) => {
    const b = check(c.body).str('name', { optional: true }).str('phone', { optional: true }).done();
    const isi = c.body && typeof c.body === 'object' ? c.body : {};
    if (isi.address !== undefined && isi.address !== null && (typeof isi.address !== 'string' || isi.address.length > 300)) throw E.validation({ address: 'Alamat paling panjang 300 huruf.' });
    if (isi.avatarUploadId !== undefined && isi.avatarUploadId !== null) {
      const up = isUuid(isi.avatarUploadId) ? db.uploads.find((x) => x.id === isi.avatarUploadId) : null;
      if (!up || up.ownerId !== c.user.id || up.visibility !== 'PUBLIC' || !/^image\//.test(up.type)) throw E.validation({ avatarUploadId: 'Foto profil tidak sah. Unggah ulang fotonya.' });
    }
    if (b.name !== undefined) c.user.name = b.name; if (b.phone !== undefined) c.user.phone = b.phone;
    if (isi.address !== undefined) c.user.address = isi.address === null || isi.address.trim() === '' ? null : isi.address.trim();
    if (isi.avatarUploadId !== undefined) c.user.avatarUploadId = isi.avatarUploadId;
    return vUser(c.user);
  });
  // Perangkat yang masuk: satu baris per sesi yang masih berlaku; sesi ini di urutan pertama.
  const sesiHidup = (userId) => [...auth.families].filter(([id, f]) => f.userId === userId && !f.revoked && [...auth.refresh.values()].some((t) => t.family === id && !t.used && t.exp > Date.now()));
  R('GET', '/me/sessions', ANY, (c) => sesiHidup(c.user.id)
    .filter(([id]) => !c.user.demo || id === c.family)
    .map(([id, f]) => ({ id, device: f.device ?? 'Peramban', createdAt: f.createdAt ?? c.user.createdAt, lastUsedAt: f.lastUsedAt ?? f.createdAt ?? c.user.createdAt, current: id === c.family }))
    .sort((a, b) => Number(b.current) - Number(a.current) || b.lastUsedAt.localeCompare(a.lastUsedAt)));
  R('DELETE', '/me/sessions/:id', ANY, (c) => {
    const f = auth.families.get(c.params.id);
    if (!f || f.userId !== c.user.id || f.revoked) throw E.notFound('Perangkat');
    if (c.user.demo && c.params.id !== c.family) throw E.akunDemo();
    f.revoked = true;
    return out(204);
  });
  R('POST', '/me/sessions/revoke-others', ANY, (c) => {
    if (c.user.demo) throw E.akunDemo();
    cabutSemua(c.user.id, c.family);
    return out(204);
  });
  const vPref = (u) => ({ reports: u.prefs?.reports ?? true, funds: u.prefs?.funds ?? true, market: u.prefs?.market ?? true });
  R('GET', '/me/preferences', ANY, (c) => vPref(c.user));
  R('PATCH', '/me/preferences', ANY, (c) => {
    const isi = c.body && typeof c.body === 'object' ? c.body : {}; const salah = {};
    for (const k of ['reports', 'funds', 'market']) if (isi[k] !== undefined && typeof isi[k] !== 'boolean') salah[k] = 'Harus berupa ya atau tidak.';
    if (Object.keys(salah).length) throw E.validation(salah);
    c.user.prefs = { ...vPref(c.user), ...Object.fromEntries(['reports', 'funds', 'market'].filter((k) => isi[k] !== undefined).map((k) => [k, isi[k]])) };
    return vPref(c.user);
  });
  R('POST', '/me/verification', ['FARMER'], (c) => {
    const b = check(c.body).str('idNumber').str('bankName').str('bankAccount').str('bankHolder').uuid('ktpUploadId').done();
    if (c.user.verificationStatus === 'VERIFIED') throw E.state('Akun Anda sudah terverifikasi.');
    const up = db.uploads.find((x) => x.id === b.ktpUploadId); if (!up || up.ownerId !== c.user.id) throw E.validation({ ktpUploadId: 'Foto KTP tidak ditemukan. Unggah ulang.' });
    c.user.verification = { idNumber: b.idNumber, bankName: b.bankName, bankAccount: b.bankAccount, bankHolder: b.bankHolder, ktpUploadId: b.ktpUploadId };
    c.user.verificationStatus = 'PENDING'; c.user.rejectionReason = null;
    for (const a of db.users.filter((u) => u.role === 'ADMIN')) notify(a.id, 'Cultivator Online baru menunggu verifikasi', `${c.user.name} mengirim data verifikasi.`, '/admin/petani');
    return vUser(c.user);
  });

  // Berkas
  function sniff(b) {
    const teks = (a, z) => String.fromCharCode(...b.subarray(a, z));
    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
    if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return 'image/png';
    if (b.length >= 12 && teks(0, 4) === 'RIFF' && teks(8, 12) === 'WEBP') return 'image/webp';
    if (b.length >= 5 && teks(0, 5) === '%PDF-') return 'application/pdf';
    return null;
  }
  // Berkas datang sudah terurai (c.berkas); pengurai multipart ada di adaptor HTTP.
  R('POST', '/uploads', ANY, (c) => {
    if (!c.berkas) throw E.validation({ file: 'Berkas harus dikirim sebagai multipart/form-data.' });
    const data = c.berkas.bytes instanceof Uint8Array ? c.berkas.bytes : null; const visibility = typeof c.berkas.visibility === 'string' ? c.berkas.visibility.trim() : undefined;
    const d = {};
    if (!data || !data.length) d.file = 'Berkas wajib disertakan.';
    else if (data.length > 8 * 1024 * 1024) d.file = 'Ukuran berkas maksimal 8 MB.';
    else if (!sniff(data)) d.file = 'Jenis berkas tidak didukung. Gunakan JPG, PNG, WEBP, atau PDF.';
    if (!['PUBLIC', 'PRIVATE'].includes(visibility)) d.visibility = 'Pilih PUBLIC atau PRIVATE.';
    if (Object.keys(d).length) throw E.validation(d);
    const u = { id: nid('upload'), ownerId: c.user.id, visibility, type: sniff(data), name: c.berkas.nama || 'berkas', data: new Uint8Array(data), createdAt: now() };
    db.uploads.push(u);
    return out(201, { id: u.id, url: uploadUrl(u.id) });
  });
  R('GET', '/uploads/:id', null, (c) => {
    const u = find(db.uploads, c.params.id, 'Berkas');
    if (u.visibility === 'PRIVATE') { if (!c.user) throw E.unauth('Masuk dulu untuk melihat berkas ini.'); if (c.user.role !== 'ADMIN' && c.user.id !== u.ownerId) throw E.forbidden('Berkas ini hanya bisa dilihat pemiliknya.'); }
    return { __raw: true, type: u.type, buf: u.data, private: u.visibility === 'PRIVATE' };
  });

  // Publik
  R('GET', '/species', null, (c) => {
    const { category, zone, q } = c.query; const s = q?.toLowerCase();
    return page(db.species.filter((x) => (!category || x.category === category) && (!zone || x.elevationZones.includes(zone)) && (!s || `${x.name} ${x.latinName}`.toLowerCase().includes(s))), c.query);
  });
  R('GET', '/species/:slug', null, (c) => { const s = db.species.find((x) => x.slug === c.params.slug); if (!s) throw E.notFound('Jenis pohon'); return s; });
  R('GET', '/care-items', null, (c) => page(db.careItems.filter((x) => (!c.query.category || x.category === c.query.category) && (!c.query.species || x.speciesSlugs.includes(c.query.species))), c.query));
  R('GET', '/packages', null, (c) => {
    const { category, zone, province, speciesSlug } = c.query;
    const list = db.packages.filter((p) => p.status === 'OPEN' && (!p.reservedForUserId || p.reservedForUserId === c.user?.id)).map(vPackage)
      .filter((p) => (!category || p.species.category === category) && (!zone || p.land.zone === zone) && (!province || p.land.province === province) && (!speciesSlug || p.species.slug === speciesSlug));
    return page(list, c.query);
  });
  R('GET', '/packages/:id', null, (c) => { const p = db.packages.find((x) => x.id === c.params.id); if (!p || !packageVisible(p, c.user)) throw E.notFound('Paket tanam'); return vPackage(p); });
  R('GET', '/listings', null, (c) => {
    const { productType, q } = c.query; const s = q?.toLowerCase();
    return page(newest(db.listings.filter((l) => l.status === 'OPEN' && (!productType || l.productType === productType) && (!s || `${l.title} ${l.speciesName}`.toLowerCase().includes(s)))), c.query, vListing);
  });
  R('GET', '/listings/:id', null, (c) => vListing(find(db.listings, c.params.id, 'Hasil panen')));
  R('GET', '/stats/public', null, () => {
    const planted = db.trees.filter((t) => t.status !== 'PLANNED'); const lands = db.lands.filter((l) => l.status === 'VERIFIED');
    return { treesPlanted: planted.length, farmers: db.users.filter((u) => u.role === 'FARMER' && u.verificationStatus === 'VERIFIED').length, hectares: +lands.reduce((s, l) => s + l.areaHa, 0).toFixed(1), provinces: new Set(lands.map((l) => l.province)).size };
  });

  // Lahan
  function landInput(b, partial) {
    const o = { optional: partial };
    check(b).str('name', o).str('province', o).str('regency', o).str('district', o).str('address', o).num('areaHa', { ...o, min: 0.01 }).num('elevationM', { ...o, min: 0, max: 4500 }).str('soilType', o)
      .num('soilPh', { optional: true, min: 0, max: 14 }).num('lat', { ...o, min: -90, max: 90 }).num('lng', { ...o, min: -180, max: 180 }).str('access', { optional: true }).arr('infrastructure').str('existingTrees', { optional: true }).arr('photoIds').arr('documents').done();
    const v = check(b);
    for (const [i, d] of (b.documents || []).entries()) if (!d || !ENUM.DocType.includes(d.type) || !isUuid(d.uploadId) || !db.uploads.some((u) => u.id === d.uploadId)) v.fail(`documents[${i}]`, 'Dokumen tidak sah. Unggah ulang berkasnya.');
    for (const [i, id] of (b.photoIds || []).entries()) if (!db.uploads.some((u) => u.id === id)) v.fail(`photoIds[${i}]`, 'Foto tidak ditemukan. Unggah ulang.');
    v.done();
  }
  const LAND_FIELDS = ['name', 'province', 'regency', 'district', 'address', 'areaHa', 'elevationM', 'soilType', 'soilPh', 'lat', 'lng', 'access', 'infrastructure', 'existingTrees', 'photoIds', 'documents'];
  function ownLand(c) { const l = find(db.lands, c.params.id, 'Lahan'); if (c.user.role !== 'ADMIN' && l.ownerId !== c.user.id) throw E.forbidden('Lahan ini bukan milik Anda.'); return l; }
  R('GET', '/lands', ['FARMER', 'INVESTOR'], (c) => page(newest(db.lands.filter((l) => l.ownerId === c.user.id)), c.query, (l) => vLand(l, true)));
  R('GET', '/lands/:id', ['FARMER', 'INVESTOR', 'ADMIN'], (c) => vLand(ownLand(c), true));
  R('POST', '/lands', ['FARMER', 'INVESTOR'], (c) => {
    const b = c.body && typeof c.body === 'object' ? c.body : {}; landInput(b, false);
    const l = { id: nid('land'), ownerId: c.user.id, name: b.name, purpose: c.user.role === 'FARMER' ? 'PARTNER' : 'OWN_SERVICE', status: 'DRAFT', province: b.province, regency: b.regency, district: b.district, address: b.address, areaHa: b.areaHa, elevationM: b.elevationM, zone: zoneOf(b.elevationM), soilType: b.soilType, soilPh: b.soilPh ?? null, lat: b.lat, lng: b.lng, access: b.access ?? '', infrastructure: b.infrastructure ?? [], existingTrees: b.existingTrees ?? '', photoIds: b.photoIds ?? [], documents: b.documents ?? [], rejectionReason: null, createdAt: now() };
    db.lands.push(l);
    return out(201, vLand(l, true));
  });
  R('PATCH', '/lands/:id', ['FARMER', 'INVESTOR'], (c) => {
    const l = ownLand(c); if (!['DRAFT', 'REJECTED'].includes(l.status)) throw E.state('Lahan yang sudah diajukan tidak bisa diubah.');
    const b = c.body && typeof c.body === 'object' ? c.body : {}; landInput(b, true);
    for (const k of LAND_FIELDS) if (b[k] !== undefined) l[k] = b[k];
    l.zone = zoneOf(l.elevationM);
    return vLand(l, true);
  });
  R('POST', '/lands/:id/submit', ['FARMER', 'INVESTOR'], (c) => {
    const l = ownLand(c); if (!['DRAFT', 'REJECTED'].includes(l.status)) throw E.state('Lahan ini sudah diajukan.');
    l.status = 'SUBMITTED'; l.rejectionReason = null;
    for (const a of db.users.filter((u) => u.role === 'ADMIN')) notify(a.id, 'Lahan baru diajukan', `${l.name} menunggu tinjauan.`, '/admin/lahan');
    return vLand(l, true);
  });

  // Penanam
  R('POST', '/investments/quote', ['INVESTOR'], (c) => {
    const { b, p } = quoteInput(c, c.user); const pr = price(p, b);
    return { treeCount: b.treeCount, ...pr, projectionLow: b.treeCount * p.projectionLowPerTree, projectionHigh: b.treeCount * p.projectionHighPerTree, disclaimer: DISCLAIMER };
  });
  R('POST', '/investments', ['INVESTOR'], (c) => {
    const { b, p } = quoteInput(c, c.user);
    if (b.agree !== true) throw E.validation({ agree: 'Anda perlu menyetujui perjanjian sebelum memesan.' });
    p.availableSlots -= b.treeCount; if (p.availableSlots === 0) p.status = 'FULL';
    const code = 'NDR-' + Array.from(bytaAcak(6), (x) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
    const i = { id: nid('inv'), code, userId: c.user.id, packageId: p.id, treeCount: b.treeCount, spacing: b.spacing, fertilizerPlan: b.fertilizerPlan, carePlan: b.carePlan, harvestMethod: b.harvestMethod, ...price(p, b), status: 'PENDING_PAYMENT', shareInvestorPct: p.shareInvestorPct, shareFarmerPct: p.shareFarmerPct, sharePlatformPct: p.sharePlatformPct, escrowBalance: 0, agreedAt: now(), paidAt: null, plantedAt: null, createdAt: now(), released: [] };
    db.investments.push(i);
    return out(201, vInvestment(i));
  });
  R('GET', '/investments', ['INVESTOR', 'FARMER', 'ADMIN'], (c) => page(newest(db.investments.filter((i) => canSeeInvestment(c.user, i) && (!c.query.status || i.status === c.query.status))), c.query, vInvestment));
  R('GET', '/investments/:id', ANY, (c) => vInvestment(getInvestment(c.user, c.params.id)));
  R('POST', '/investments/:id/pay-simulated', ['INVESTOR'], (c) => {
    if (modeBayar !== 'simulated') throw E.state('Pembayaran simulasi tidak aktif di lingkungan ini.');
    const i = getInvestment(c.user, c.params.id); if (i.status !== 'PENDING_PAYMENT') throw E.state('Investasi ini sudah dibayar atau dibatalkan.');
    payInvestment(i);
    notify(i.userId, 'Pembayaran diterima', `Dana titipan ${i.code} sudah tercatat (simulasi).`, `/penanam/investasi/${i.id}`);
    notify(find(db.packages, i.packageId).farmerId, 'Tugas baru', `Ada tiga tugas baru untuk ${i.code}.`, null);
    return vInvestment(i);
  });
  R('POST', '/investments/:id/cancel', ['INVESTOR'], (c) => {
    const i = getInvestment(c.user, c.params.id); if (i.status !== 'PENDING_PAYMENT') throw E.state('Hanya pesanan yang belum dibayar yang bisa dibatalkan.');
    const p = find(db.packages, i.packageId); p.availableSlots += i.treeCount; if (p.status === 'FULL') p.status = 'OPEN';
    i.status = 'CANCELLED';
    return vInvestment(i);
  });
  R('GET', '/investments/:id/trees', ANY, (c) => { const i = getInvestment(c.user, c.params.id); return page(db.trees.filter((t) => t.investmentId === i.id), c.query); });
  R('GET', '/investments/:id/reports', ANY, (c) => { const i = getInvestment(c.user, c.params.id); return page(newest(db.reports.filter((r) => r.investmentId === i.id)), c.query, vReport); });
  R('GET', '/investments/:id/inspections', ANY, (c) => { const i = getInvestment(c.user, c.params.id); return page(kunjungan(i.id), c.query, vInspection); });
  R('GET', '/investments/:id/ledger', ANY, (c) => { const i = getInvestment(c.user, c.params.id); return page(newest(db.ledger.filter((e) => e.investmentId === i.id)), c.query); });
  R('GET', '/trees/:id', ANY, (c) => {
    const t = find(db.trees, c.params.id, 'Pohon'); getInvestment(c.user, t.investmentId);
    return { ...t, reports: newest(db.reports.filter((r) => r.treeId === t.id || (r.investmentId === t.investmentId && !r.treeId))).map(vReport) };
  });
  R('GET', '/me/portfolio', ['INVESTOR'], (c) => {
    const mine = db.investments.filter((i) => i.userId === c.user.id); const active = mine.filter((i) => ['FUNDED', 'PLANTING', 'GROWING', 'HARVESTED'].includes(i.status)); const ids = new Set(active.map((i) => i.id));
    return { totalInvested: mine.filter((i) => !['PENDING_PAYMENT', 'CANCELLED'].includes(i.status)).reduce((s, i) => s + i.total, 0), activeTrees: db.trees.filter((t) => ids.has(t.investmentId) && !['DEAD', 'HARVESTED'].includes(t.status)).length, activeInvestments: active.length,
      totalPayout: db.ledger.filter((e) => e.type === 'PAYOUT_INVESTOR' && e.userId === c.user.id).reduce((s, e) => s + e.amount, 0), escrowBalance: mine.reduce((s, i) => s + i.escrowBalance, 0) };
  });

  // Monitoring kondisi
  const TIM = ['MONITOR', 'ADMIN'];
  function kunjungan(investmentId) {
    return db.inspections.filter((x) => !investmentId || x.investmentId === investmentId).sort((a, b) => (a.visitedOn === b.visitedOn ? (a.createdAt < b.createdAt ? 1 : -1) : a.visitedOn < b.visitedOn ? 1 : -1));
  }
  R('GET', '/monitoring/schedule', TIM, (c) => page(db.investments.filter((i) => i.status === 'GROWING' && i.plantedAt).map(vJadwal).sort((a, b) => (a.nextVisitOn + a.investmentCode < b.nextVisitOn + b.investmentCode ? -1 : 1)), c.query));
  R('GET', '/monitoring/inspections', TIM, (c) => page(kunjungan(c.query.investmentId), c.query, vInspection));
  R('POST', '/monitoring/inspections', ['MONITOR'], (c) => {
    const v = check(c.body).uuid('investmentId').date('visitedOn').num('aliveCount', { int: true, min: 0 }).num('avgHeightCm', { optional: true, min: 0.1, max: 10000 }).num('avgDiameterCm', { optional: true, min: 0.1, max: 1000 }).oneOf('condition', ENUM.Condition).str('notes').arr('photoIds');
    const isi = c.body && typeof c.body === 'object' ? c.body : {};
    if (typeof isi.visitedOn === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(isi.visitedOn)) v.fail('visitedOn', 'Tanggal tidak sah.');
    if (typeof isi.notes === 'string' && isi.notes && !isi.notes.trim()) v.fail('notes', 'Wajib diisi.');
    if (!Array.isArray(isi.photoIds) || isi.photoIds.length < 1) v.fail('photoIds', 'Tambahkan paling sedikit satu foto.');
    else if (isi.photoIds.length > 6) v.fail('photoIds', 'Paling banyak 6 foto.');
    else if (isi.photoIds.some((id) => !db.uploads.some((u) => u.id === id && u.ownerId === c.user.id))) v.fail('photoIds', 'Ada foto yang tidak ditemukan. Unggah ulang.');
    const b = v.done();
    const i = find(db.investments, b.investmentId, 'Investasi');
    if (i.status !== 'GROWING' || !i.plantedAt) throw E.state('Monitoring kondisi hanya untuk kebun yang pohonnya sedang tumbuh.');
    if (b.visitedOn > hariWib(now())) throw E.validation({ visitedOn: 'Tidak boleh di masa depan.' });
    if (b.visitedOn < hariWib(i.plantedAt)) throw E.validation({ visitedOn: 'Lebih awal dari tanggal tanam.' });
    if (b.aliveCount > i.treeCount) throw E.validation({ aliveCount: `Paling banyak ${i.treeCount} pohon.` });
    if (db.inspections.some((x) => x.investmentId === i.id && x.visitedOn === b.visitedOn)) throw E.conflict('Kunjungan ke kebun ini pada tanggal itu sudah dicatat.');
    const x = { id: nid('inspection'), investmentId: i.id, monitorId: c.user.id, visitedOn: b.visitedOn, aliveCount: b.aliveCount, avgHeightCm: b.avgHeightCm ?? null, avgDiameterCm: b.avgDiameterCm ?? null, condition: b.condition, notes: b.notes.trim(), photoIds: b.photoIds, createdAt: now() };
    for (const id of b.photoIds) find(db.uploads, id).visibility = 'PUBLIC';
    db.inspections.push(x);
    const teks = `Tim monitoring mengunjungi ${i.code}: ${x.aliveCount} dari ${i.treeCount} pohon hidup.`;
    notify(i.userId, 'Hasil monitoring kondisi', teks, `/penanam/investasi/${i.id}`);
    notify(find(db.packages, i.packageId).farmerId, 'Hasil monitoring kondisi', teks, null);
    return out(201, vInspection(x));
  });

  // Petani
  const farmerInvs = (u) => db.investments.filter((i) => find(db.packages, i.packageId).farmerId === u.id);
  R('GET', '/farmer/summary', ['FARMER'], (c) => {
    const tasks = db.tasks.filter((t) => t.farmerId === c.user.id && t.status === 'TODO');
    return { activeInvestments: farmerInvs(c.user).filter((i) => ['FUNDED', 'PLANTING', 'GROWING', 'HARVESTED'].includes(i.status)).length, openTasks: tasks.length, overdueTasks: tasks.filter((t) => t.dueDate < now()).length,
      reportsNeedingRevision: db.reports.filter((r) => r.farmerId === c.user.id && r.status === 'NEEDS_REVISION').length, totalReleased: db.ledger.filter((e) => e.type === 'RELEASE_TO_FARMER' && e.userId === c.user.id).reduce((s, e) => s + e.amount, 0) };
  });
  R('GET', '/tasks', ['FARMER', 'INVESTOR'], (c) => page(db.tasks.filter((t) => (c.user.role === 'INVESTOR' ? find(db.investments, t.investmentId).userId : t.farmerId) === c.user.id && (!c.query.status || t.status === c.query.status)).sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1)), c.query, vTask));
  R('POST', '/tasks/:id/done', ['FARMER'], (c) => {
    const t = find(db.tasks, c.params.id, 'Tugas'); if (t.farmerId !== c.user.id) throw E.forbidden('Tugas ini bukan milik Anda.');
    t.status = 'DONE'; return vTask(t);
  });
  R('PATCH', '/trees/:id/location', ['FARMER'], (c) => {
    const t = find(db.trees, c.params.id, 'Pohon'); const i = find(db.investments, t.investmentId);
    if (find(db.packages, i.packageId).farmerId !== c.user.id) throw E.forbidden('Pohon ini bukan di kebun Anda.');
    const b = check(c.body).num('lat', { min: -90, max: 90 }).num('lng', { min: -180, max: 180 }).done();
    t.lat = b.lat; t.lng = b.lng; return t;
  });
  const REPORT_FIELDS = ['treeId', 'activity', 'occurredAt', 'notes', 'heightCm', 'diameterCm', 'condition', 'leafCondition', 'stemCondition', 'hasFlower', 'hasFruit', 'inputName', 'inputDose', 'lat', 'lng', 'photoIds'];
  function reportInput(b, partial) {
    const o = { optional: partial };
    const v = check(b).uuid('treeId', { optional: true }).oneOf('activity', ENUM.Activity, o).date('occurredAt', o).str('notes', { optional: true }).num('heightCm', { optional: true, min: 0, max: 10000 }).num('diameterCm', { optional: true, min: 0, max: 1000 })
      .oneOf('condition', ENUM.Condition, { optional: true }).oneOf('leafCondition', ENUM.Condition, { optional: true }).oneOf('stemCondition', ENUM.Condition, { optional: true }).bool('hasFlower').bool('hasFruit').str('inputName', { optional: true }).str('inputDose', { optional: true })
      .num('lat', { optional: true, min: -90, max: 90 }).num('lng', { optional: true, min: -180, max: 180 }).arr('photoIds');
    if (Array.isArray(b?.photoIds) && b.photoIds.some((id) => !db.uploads.some((u) => u.id === id))) v.fail('photoIds', 'Ada foto yang tidak ditemukan. Unggah ulang.');
    v.done();
  }
  R('POST', '/reports', ['FARMER'], (c) => {
    const b = check(c.body).uuid('clientId').uuid('investmentId').done();
    const old = db.reports.find((r) => r.clientId === b.clientId && r.farmerId === c.user.id); if (old) return vReport(old);
    reportInput(b, false);
    const i = find(db.investments, b.investmentId, 'Investasi'); if (find(db.packages, i.packageId).farmerId !== c.user.id) throw E.forbidden('Investasi ini tidak Anda kerjakan.');
    if (['PENDING_PAYMENT', 'CANCELLED'].includes(i.status)) throw E.state('Investasi ini belum dibayar atau sudah dibatalkan.');
    if (b.treeId && !db.trees.some((t) => t.id === b.treeId && t.investmentId === i.id)) throw E.validation({ treeId: 'Pohon ini bukan bagian dari investasi tersebut.' });
    const r = { id: nid('report'), clientId: b.clientId, investmentId: i.id, treeId: b.treeId ?? null, farmerId: c.user.id, activity: b.activity, occurredAt: b.occurredAt, notes: b.notes ?? '', heightCm: b.heightCm ?? null, diameterCm: b.diameterCm ?? null, condition: b.condition ?? null, leafCondition: b.leafCondition ?? null, stemCondition: b.stemCondition ?? null, hasFlower: !!b.hasFlower, hasFruit: !!b.hasFruit, inputName: b.inputName ?? null, inputDose: b.inputDose ?? null, lat: b.lat ?? null, lng: b.lng ?? null, photoIds: b.photoIds ?? [], status: 'SUBMITTED', reviewNote: null, recommendation: null, createdAt: now() };
    db.reports.push(r);
    if (r.activity === 'PENANAMAN' && i.status === 'FUNDED') i.status = 'PLANTING';
    notify(i.userId, 'Laporan baru dari kebun', `Cultivator Online mengirim laporan untuk ${i.code}.`, `/penanam/investasi/${i.id}`);
    return out(201, vReport(r));
  });
  R('PATCH', '/reports/:id', ['FARMER'], (c) => {
    const r = find(db.reports, c.params.id, 'Laporan'); if (r.farmerId !== c.user.id) throw E.forbidden('Laporan ini bukan milik Anda.');
    if (r.status !== 'NEEDS_REVISION') throw E.state('Hanya laporan yang diminta diperbaiki yang bisa diubah.');
    const b = c.body && typeof c.body === 'object' ? c.body : {}; reportInput(b, true);
    for (const k of REPORT_FIELDS) if (b[k] !== undefined) r[k] = b[k];
    r.status = 'SUBMITTED';
    return vReport(r);
  });
  R('GET', '/reports', ['FARMER'], (c) => page(newest(db.reports.filter((r) => r.farmerId === c.user.id)), c.query, vReport));
  R('POST', '/harvests', ['FARMER'], (c) => {
    const b = check(c.body).uuid('packageId').oneOf('productType', ENUM.Product).num('quantity', { min: 0.01 }).str('unit').date('harvestedAt').str('notes', { optional: true }).done();
    const p = find(db.packages, b.packageId, 'Paket tanam'); if (p.farmerId !== c.user.id) throw E.forbidden('Paket ini tidak Anda kerjakan.');
    const h = { id: nid('harvest'), packageId: p.id, farmerId: c.user.id, productType: b.productType, quantity: b.quantity, unit: b.unit, harvestedAt: b.harvestedAt, notes: b.notes ?? '' };
    db.harvests.push(h);
    for (const i of db.investments.filter((x) => x.packageId === p.id && x.status === 'GROWING')) {
      i.status = 'HARVESTED'; for (const t of db.trees.filter((x) => x.investmentId === i.id && x.status === 'ALIVE')) t.status = 'HARVESTED';
      notify(i.userId, 'Pohon Anda dipanen', `Panen untuk ${i.code} sudah dicatat.`, `/penanam/investasi/${i.id}`);
    }
    return out(201, vHarvest(h));
  });
  R('GET', '/harvests', ['FARMER', 'ADMIN'], (c) => page(db.harvests.filter((h) => c.user.role === 'ADMIN' || h.farmerId === c.user.id).sort((a, b) => (a.harvestedAt < b.harvestedAt ? 1 : -1)), c.query, vHarvest));

  // Pasar
  R('POST', '/listings', ['FARMER', 'ADMIN'], (c) => {
    const b = check(c.body).uuid('harvestId').str('title').num('pricePerUnit', { int: true, min: 1 }).str('shippingNote', { optional: true }).uuid('photoId', { optional: true }).done();
    const h = find(db.harvests, b.harvestId, 'Panen'); if (c.user.role !== 'ADMIN' && h.farmerId !== c.user.id) throw E.forbidden('Panen ini bukan milik Anda.');
    if (db.listings.some((l) => l.harvestId === h.id)) throw E.conflict('Panen ini sudah ditawarkan di Pasar.');
    if (b.photoId && !db.uploads.some((u) => u.id === b.photoId)) throw E.validation({ photoId: 'Foto tidak ditemukan. Unggah ulang.' });
    const p = find(db.packages, h.packageId); const land = find(db.lands, p.landId);
    const l = { id: nid('listing'), harvestId: h.id, sellerId: c.user.id, title: b.title, productType: h.productType, speciesName: find(db.species, p.speciesId).name, quantity: h.quantity, availableQuantity: h.quantity, unit: h.unit, pricePerUnit: b.pricePerUnit, province: land.province, regency: land.regency, shippingNote: b.shippingNote ?? '', status: 'OPEN', photoId: b.photoId ?? null, createdAt: now() };
    db.listings.push(l);
    return out(201, vListing(l));
  });
  R('POST', '/orders', ['BUYER'], (c) => {
    const b = check(c.body).uuid('listingId').num('quantity', { min: 0.01 }).str('shippingAddress').done();
    const l = find(db.listings, b.listingId, 'Hasil panen'); if (l.status !== 'OPEN') throw E.state('Hasil panen ini sudah tidak dijual.');
    if (b.quantity > l.availableQuantity) throw E.validation({ quantity: `Stok tersisa ${l.availableQuantity} ${l.unit}.` });
    l.availableQuantity = +(l.availableQuantity - b.quantity).toFixed(2); if (l.availableQuantity === 0) l.status = 'SOLD';
    const o = { id: nid('order'), listingId: l.id, buyerId: c.user.id, quantity: b.quantity, total: Math.round(b.quantity * l.pricePerUnit), status: 'PENDING', shippingAddress: b.shippingAddress, createdAt: now() };
    db.orders.push(o);
    notify(l.sellerId, 'Pesanan baru', `Ada pesanan baru untuk ${l.title}.`, null);
    return out(201, vOrder(o));
  });
  const sellerOf = (o) => find(db.listings, o.listingId).sellerId;
  R('GET', '/orders', ANY, (c) => page(newest(db.orders.filter((o) => o.buyerId === c.user.id || sellerOf(o) === c.user.id)), c.query, vOrder));
  function orderStep(path, who, from, to, msg, after) {
    R('POST', `/orders/:id/${path}`, ANY, (c) => {
      const o = find(db.orders, c.params.id, 'Pesanan'); const isBuyer = o.buyerId === c.user.id, isSeller = sellerOf(o) === c.user.id;
      if (!((who.includes('buyer') && isBuyer) || (who.includes('seller') && isSeller))) throw E.forbidden('Anda tidak bisa mengubah pesanan ini.');
      if (!from.includes(o.status)) throw E.state(msg);
      o.status = to; after?.(o);
      return vOrder(o);
    });
  }
  orderStep('confirm', ['seller'], ['PENDING'], 'CONFIRMED', 'Hanya pesanan baru yang bisa dikonfirmasi.', (o) => notify(o.buyerId, 'Pesanan dikonfirmasi', 'Penjual sudah mengonfirmasi pesanan Anda.', '/pembeli/pesanan'));
  orderStep('ship', ['seller'], ['CONFIRMED'], 'SHIPPED', 'Pesanan harus dikonfirmasi dulu sebelum dikirim.', (o) => notify(o.buyerId, 'Pesanan dikirim', 'Pesanan Anda sedang dalam perjalanan.', '/pembeli/pesanan'));
  orderStep('complete', ['buyer'], ['SHIPPED'], 'COMPLETED', 'Pesanan baru bisa diselesaikan setelah dikirim.', (o) => settleOrder(o));
  orderStep('cancel', ['buyer', 'seller'], ['PENDING', 'CONFIRMED'], 'CANCELLED', 'Pesanan yang sudah dikirim tidak bisa dibatalkan.', (o) => { const l = find(db.listings, o.listingId); l.availableQuantity = +(l.availableQuantity + o.quantity).toFixed(2); if (l.status === 'SOLD') l.status = 'OPEN'; });
  R('GET', '/demands', ['BUYER', 'FARMER', 'ADMIN'], (c) => page(newest(db.demands.filter((d) => (c.user.role === 'BUYER' ? d.buyerId === c.user.id : d.status === 'OPEN'))), c.query, vDemand));
  R('POST', '/demands', ['BUYER'], (c) => {
    const b = check(c.body).oneOf('type', ENUM.DemandType).str('commodity').oneOf('productType', ENUM.Product).num('volume', { min: 0.01 }).str('unit').str('intensity', { optional: true }).num('targetPrice', { int: true, min: 1 }).str('specification', { optional: true }).done();
    if (b.type === 'REGULAR' && !b.intensity) throw E.validation({ intensity: 'Isi seberapa sering Anda membutuhkannya, misalnya "Setiap bulan".' });
    const d = { id: nid('demand'), buyerId: c.user.id, type: b.type, commodity: b.commodity, productType: b.productType, volume: b.volume, unit: b.unit, intensity: b.type === 'REGULAR' ? b.intensity : null, targetPrice: b.targetPrice, specification: b.specification ?? '', status: 'OPEN', createdAt: now() };
    db.demands.push(d);
    return out(201, vDemand(d));
  });
  R('POST', '/demands/:id/close', ['BUYER', 'ADMIN'], (c) => {
    const d = find(db.demands, c.params.id, 'Permintaan'); if (c.user.role !== 'ADMIN' && d.buyerId !== c.user.id) throw E.forbidden('Permintaan ini bukan milik Anda.');
    if (d.status === 'CLOSED') throw E.state('Permintaan ini sudah ditutup.');
    d.status = 'CLOSED'; return vDemand(d);
  });

  // Notifikasi
  R('GET', '/notifications', ANY, (c) => page(newest(db.notifications.filter((n) => n.userId === c.user.id)), c.query, vNotif));
  R('POST', '/notifications/:id/read', ANY, (c) => {
    const n = find(db.notifications, c.params.id, 'Notifikasi'); if (n.userId !== c.user.id) throw E.forbidden();
    n.readAt ??= now(); return vNotif(n);
  });

  // Admin
  const ADMIN = ['ADMIN'];
  R('GET', '/admin/summary', ADMIN, () => ({
    pendingFarmers: db.users.filter((u) => u.role === 'FARMER' && u.verificationStatus === 'PENDING').length, pendingLands: db.lands.filter((l) => l.status === 'SUBMITTED').length, pendingReports: db.reports.filter((r) => r.status === 'SUBMITTED').length,
    escrowTotal: db.investments.reduce((s, i) => s + i.escrowBalance, 0), fundedInvestments: db.investments.filter((i) => ['FUNDED', 'PLANTING', 'GROWING', 'HARVESTED'].includes(i.status)).length,
    treesPlanted: db.trees.filter((t) => t.status !== 'PLANNED').length, ordersInProgress: db.orders.filter((o) => ['PENDING', 'CONFIRMED', 'SHIPPED'].includes(o.status)).length,
  }));
  R('GET', '/admin/users', ADMIN, (c) => page(newest(db.users.filter((u) => (!c.query.role || u.role === c.query.role) && (!c.query.verificationStatus || u.verificationStatus === c.query.verificationStatus))), c.query, vUser));
  R('GET', '/admin/users/:id', ADMIN, (c) => {
    const u = find(db.users, c.params.id, 'Pengguna'); const v = u.verification;
    return { ...vUser(u), verification: v ? { idNumber: mask(v.idNumber), bankName: v.bankName, bankAccount: mask(v.bankAccount), bankHolder: v.bankHolder, ktpUploadId: v.ktpUploadId } : null };
  });
  function decision(body) { const b = check(body).done(); const v = check(b); if (typeof b.approve !== 'boolean') v.fail('approve', 'Pilih setujui atau tolak.'); else if (!b.approve && !(typeof b.reason === 'string' && b.reason.trim())) v.fail('reason', 'Alasan penolakan wajib diisi.'); v.done(); return b; }
  R('POST', '/admin/users/:id/verify', ADMIN, (c) => {
    const u = find(db.users, c.params.id, 'Pengguna'); const b = decision(c.body);
    if (u.verificationStatus !== 'PENDING') throw E.state('Pengguna ini tidak sedang menunggu verifikasi.');
    u.verificationStatus = b.approve ? 'VERIFIED' : 'REJECTED'; u.rejectionReason = b.approve ? null : b.reason;
    notify(u.id, b.approve ? 'Akun terverifikasi' : 'Verifikasi ditolak', b.approve ? 'Data Anda sudah diperiksa dan disetujui.' : `Alasan: ${b.reason}. Perbaiki data lalu kirim ulang.`, '/petani/verifikasi');
    return vUser(u);
  });
  R('GET', '/admin/lands', ADMIN, (c) => page(newest(db.lands.filter((l) => !c.query.status || l.status === c.query.status)), c.query, (l) => vLand(l, true)));
  R('POST', '/admin/lands/:id/review', ADMIN, (c) => {
    const l = find(db.lands, c.params.id, 'Lahan'); const b = decision(c.body);
    if (l.status !== 'SUBMITTED') throw E.state('Lahan ini tidak sedang menunggu tinjauan.');
    l.status = b.approve ? 'VERIFIED' : 'REJECTED'; l.rejectionReason = b.approve ? null : b.reason;
    notify(l.ownerId, b.approve ? 'Lahan disetujui' : 'Lahan ditolak', b.approve ? `${l.name} sudah diverifikasi.` : `${l.name} ditolak. Alasan: ${b.reason}`, '/lahan');
    return vLand(l, true);
  });
  const PKG_FIELDS = ['title', 'speciesId', 'landId', 'farmerId', 'pricePerTree', 'totalSlots', 'minTrees', 'durationMonths', 'spacingOptions', 'shareInvestorPct', 'shareFarmerPct', 'sharePlatformPct', 'projectionLowPerTree', 'projectionHighPerTree', 'description', 'reservedForUserId'];
  function pkgInput(b, partial) {
    const o = { optional: partial }; const money = { ...o, int: true, min: 1 }; const pct = { ...o, int: true, min: 0, max: 100 };
    const v = check(b).str('title', o).uuid('speciesId', o).uuid('landId', o).uuid('farmerId', o).num('pricePerTree', money).num('totalSlots', money).num('minTrees', money).num('durationMonths', money).arr('spacingOptions')
      .num('shareInvestorPct', pct).num('shareFarmerPct', pct).num('sharePlatformPct', pct).num('projectionLowPerTree', { ...o, int: true, min: 0 }).num('projectionHighPerTree', { ...o, int: true, min: 0 }).str('description', { optional: true }).uuid('reservedForUserId', { optional: true });
    if (isUuid(b?.speciesId) && !db.species.some((x) => x.id === b.speciesId)) v.fail('speciesId', 'Jenis pohon tidak ditemukan.');
    if (isUuid(b?.landId) && !db.lands.some((x) => x.id === b.landId)) v.fail('landId', 'Lahan tidak ditemukan.');
    if (isUuid(b?.farmerId) && !db.users.some((x) => x.id === b.farmerId && x.role === 'FARMER')) v.fail('farmerId', 'Cultivator Online tidak ditemukan.');
    if (isUuid(b?.reservedForUserId) && !db.users.some((x) => x.id === b.reservedForUserId)) v.fail('reservedForUserId', 'Pengguna tidak ditemukan.');
    if (typeof b?.projectionLowPerTree === 'number' && typeof b?.projectionHighPerTree === 'number' && b.projectionLowPerTree > b.projectionHighPerTree) v.fail('projectionHighPerTree', 'Proyeksi tinggi harus lebih besar dari proyeksi rendah.');
    v.done();
  }
  R('GET', '/admin/packages', ADMIN, (c) => page(db.packages.filter((p) => !c.query.status || p.status === c.query.status), c.query, vPackage));
  R('POST', '/admin/packages', ADMIN, (c) => {
    const b = c.body && typeof c.body === 'object' ? c.body : {}; pkgInput(b, false); const s = find(db.species, b.speciesId);
    const p = { id: nid('pkg'), title: b.title, status: 'DRAFT', speciesId: b.speciesId, landId: b.landId, farmerId: b.farmerId, pricePerTree: b.pricePerTree, totalSlots: b.totalSlots, availableSlots: b.totalSlots, minTrees: b.minTrees, durationMonths: b.durationMonths, spacingOptions: b.spacingOptions?.length ? b.spacingOptions : s.spacingOptions,
      shareInvestorPct: b.shareInvestorPct, shareFarmerPct: b.shareFarmerPct, sharePlatformPct: b.sharePlatformPct, projectionLowPerTree: b.projectionLowPerTree, projectionHighPerTree: b.projectionHighPerTree, description: b.description ?? '', reservedForUserId: b.reservedForUserId ?? null };
    db.packages.push(p);
    return out(201, vPackage(p));
  });
  R('PATCH', '/admin/packages/:id', ADMIN, (c) => {
    const p = find(db.packages, c.params.id, 'Paket tanam'); const b = c.body && typeof c.body === 'object' ? c.body : {};
    if (b.status !== undefined && b.status !== 'CLOSED') throw E.validation({ status: 'Status hanya bisa diubah menjadi CLOSED. Gunakan "terbitkan" untuk membuka paket.' });
    if (p.status !== 'DRAFT' && PKG_FIELDS.some((k) => b[k] !== undefined && !['title', 'description'].includes(k))) throw E.state('Paket yang sudah diterbitkan hanya bisa diubah judul dan keterangannya, atau ditutup.');
    pkgInput(b, true);
    const sold = p.totalSlots - p.availableSlots;
    for (const k of PKG_FIELDS) if (b[k] !== undefined) p[k] = b[k];
    if (b.totalSlots !== undefined) p.availableSlots = Math.max(0, p.totalSlots - sold);
    if (b.status === 'CLOSED') p.status = 'CLOSED';
    return vPackage(p);
  });
  R('POST', '/admin/packages/:id/publish', ADMIN, (c) => {
    const p = find(db.packages, c.params.id, 'Paket tanam'); if (p.status !== 'DRAFT') throw E.state('Paket ini sudah diterbitkan.');
    if (find(db.lands, p.landId).status !== 'VERIFIED') throw E.state('Lahan paket ini belum diverifikasi. Tinjau lahannya dulu.');
    if (find(db.users, p.farmerId).verificationStatus !== 'VERIFIED') throw E.state('Cultivator Online paket ini belum diverifikasi. Verifikasi Cultivator Online-nya dulu.');
    if (p.shareInvestorPct + p.shareFarmerPct + p.sharePlatformPct !== 100) throw E.state('Jumlah bagi hasil harus tepat 100%. Perbaiki angkanya dulu.');
    p.status = 'OPEN';
    return vPackage(p);
  });
  R('GET', '/admin/investments', ADMIN, (c) => page(newest(db.investments.filter((i) => !c.query.status || i.status === c.query.status)), c.query, vInvestment));
  R('POST', '/admin/investments/:id/release', ADMIN, (c) => {
    const i = find(db.investments, c.params.id, 'Investasi'); const b = check(c.body).oneOf('milestone', ENUM.Milestone).done();
    if (['PENDING_PAYMENT', 'CANCELLED'].includes(i.status)) throw E.state('Investasi ini belum dibayar atau sudah dibatalkan.');
    if (i.released.includes(b.milestone)) throw E.conflict(`Dana tahap ${MILESTONE_LABEL[b.milestone]} sudah pernah dicairkan.`);
    const approved = (acts) => db.reports.some((r) => r.investmentId === i.id && r.status === 'APPROVED' && acts.includes(r.activity));
    if (b.milestone === 'PLANTING' && !approved(['PENANAMAN'])) throw E.state('Belum ada laporan penanaman yang disetujui.');
    if (b.milestone === 'GROWING' && !approved(['PEMUPUKAN', 'PERAWATAN'])) throw E.state('Belum ada laporan pemupukan atau perawatan yang disetujui.');
    if (b.milestone === 'PRE_HARVEST' && (!approved(['PENGUKURAN']) || !['GROWING', 'HARVESTED'].includes(i.status))) throw E.state('Perlu laporan pengukuran yang disetujui dan pohon yang sedang tumbuh atau sudah dipanen.');
    const e = release(i, b.milestone);
    notify(e.userId, 'Dana dicairkan', `Pencairan tahap ${MILESTONE_LABEL[b.milestone]} untuk ${i.code} sudah dicatat.`, null);
    return vInvestment(i);
  });
  R('POST', '/admin/tasks', ADMIN, (c) => {
    const b = check(c.body).uuid('investmentId').str('title').oneOf('activity', ENUM.Activity).str('instructions', { optional: true }).date('dueDate').done();
    const i = find(db.investments, b.investmentId, 'Investasi'); if (['PENDING_PAYMENT', 'CANCELLED', 'COMPLETED'].includes(i.status)) throw E.state('Tugas hanya bisa dibuat untuk investasi yang sedang berjalan.');
    const t = makeTask(i, b.title, b.activity, b.instructions ?? '', new Date(b.dueDate).toISOString());
    notify(t.farmerId, 'Tugas baru', `${t.title} untuk ${i.code}.`, null);
    return out(201, vTask(t));
  });
  R('GET', '/admin/reports', ADMIN, (c) => page(newest(db.reports.filter((r) => !c.query.status || r.status === c.query.status)), c.query, vReport));
  R('POST', '/admin/reports/:id/review', ADMIN, (c) => {
    const r = find(db.reports, c.params.id, 'Laporan'); const b = check(c.body).oneOf('status', ['APPROVED', 'NEEDS_REVISION']).str('reviewNote', { optional: true }).str('recommendation', { optional: true }).done();
    if (b.status === 'NEEDS_REVISION' && !b.reviewNote?.trim()) throw E.validation({ reviewNote: 'Tulis apa yang perlu diperbaiki Cultivator Online.' });
    if (r.status !== 'SUBMITTED') throw E.state('Laporan ini sudah ditinjau.');
    r.status = b.status; r.reviewNote = b.reviewNote ?? null; r.recommendation = b.recommendation ?? null;
    const i = find(db.investments, r.investmentId);
    if (b.status === 'APPROVED') {
      const trees = db.trees.filter((t) => t.investmentId === i.id && (!r.treeId || t.id === r.treeId));
      if (r.activity === 'PENANAMAN') {
        if (['FUNDED', 'PLANTING'].includes(i.status)) { i.status = 'GROWING'; i.plantedAt = r.occurredAt; }
        for (const t of trees) if (t.status === 'PLANNED') { t.status = 'ALIVE'; t.plantedAt = r.occurredAt; if (r.lat != null && t.lat == null) { t.lat = r.lat; t.lng = r.lng; } }
      }
      if (r.activity === 'PENGUKURAN' && r.treeId) for (const t of trees) { if (r.heightCm != null) t.latestHeightCm = r.heightCm; if (r.diameterCm != null) t.latestDiameterCm = r.diameterCm; if (r.photoIds[0]) t.latestPhotoUrl = uploadUrl(r.photoIds[0]); }
      notify(i.userId, 'Laporan disetujui', `Laporan dari kebun untuk ${i.code} sudah diperiksa.`, `/penanam/investasi/${i.id}`);
    }
    notify(r.farmerId, b.status === 'APPROVED' ? 'Laporan disetujui' : 'Laporan perlu diperbaiki', b.status === 'APPROVED' ? `Laporan Anda untuk ${i.code} disetujui.` : `Catatan: ${b.reviewNote}`, null);
    return vReport(r);
  });
  R('GET', '/admin/ledger', ADMIN, (c) => page(newest(db.ledger), c.query));
  R('GET', '/admin/orders', ADMIN, (c) => page(newest(db.orders), c.query, vOrder));


  // ---------- khusus demo (TIDAK ada di kontrak API) ----------
  // Dua alamat ini hanya untuk demo statis di peramban, supaya alur petani bisa dijalankan
  // tanpa aplikasi ponsel. Keduanya lewat jalur kode yang sama dengan alamat kontraknya.
  function panggil(method, path, user, body) {
    for (const r of routes) {
      const m = r.method === method && r.re.exec(path); if (!m) continue;
      const params = {}; r.keys.forEach((k, i) => { params[k] = m[i + 1]; });
      const hasil = r.fn({ user, family: null, query: {}, params, body, berkas: undefined });
      return hasil?.__out ? hasil.data : hasil;
    }
    throw E.notFound('Alamat');
  }
  function petaniDemo(c) {
    if (!modeDemo) throw E.notFound('Alamat');
    if (!c.user) throw E.unauth();
    if (!c.user.demo || c.user.role !== 'FARMER') throw E.forbidden('Tindakan contoh ini hanya tersedia untuk akun contoh Cultivator Online.');
  }
  const fotoContoh = () => { const u = db.uploads.find((x) => x.id === sid(K.upload, 5) && x.visibility === 'PUBLIC') ?? db.uploads.find((x) => x.visibility === 'PUBLIC'); return u ? [u.id] : []; };
  // Demo saja: POST /demo/sample-report { investmentId } -> Report (201), lewat POST /reports.
  R('POST', '/demo/sample-report', null, (c) => {
    petaniDemo(c);
    const b = check(c.body).uuid('investmentId').done();
    const i = find(db.investments, b.investmentId, 'Investasi'); const p = find(db.packages, i.packageId);
    if (p.farmerId !== c.user.id) throw E.forbidden('Investasi ini tidak Anda kerjakan.');
    const land = find(db.lands, p.landId); const sp = find(db.species, p.speciesId);
    const dasar = { clientId: uuid(), investmentId: i.id, occurredAt: now(), photoIds: fotoContoh() };
    let isi;
    if (i.status === 'FUNDED') {
      isi = { activity: 'PENANAMAN', notes: `Contoh laporan: ${i.treeCount} bibit ${sp.name.toLowerCase()} sudah ditanam di ${land.name}. Semua bibit tampak sehat.`, condition: 'BAIK', lat: land.lat, lng: land.lng };
    } else if (i.status === 'GROWING') {
      const sudahRawat = db.reports.some((r) => r.investmentId === i.id && ['PEMUPUKAN', 'PERAWATAN'].includes(r.activity) && r.status !== 'NEEDS_REVISION');
      if (!sudahRawat) {
        isi = { activity: 'PEMUPUKAN', notes: 'Contoh laporan: pupuk susulan sudah diberikan melingkar di sekitar tajuk, lalu ditutup tanah.', inputName: 'NPK 15-15-15', inputDose: '100 gram per pohon', condition: 'BAIK' };
      } else {
        const t = db.trees.find((x) => x.investmentId === i.id && x.status === 'ALIVE') ?? db.trees.find((x) => x.investmentId === i.id);
        isi = { activity: 'PENGUKURAN', notes: 'Contoh laporan: pengukuran rutin, pohon tumbuh baik.', heightCm: (t?.latestHeightCm ?? 60) + 25, diameterCm: +((t?.latestDiameterCm ?? 1) + 0.4).toFixed(1), condition: 'BAIK', leafCondition: 'BAIK', stemCondition: 'BAIK', ...(t ? { treeId: t.id } : {}) };
      }
    } else {
      throw E.state({
        PENDING_PAYMENT: 'Investasi ini belum dibayar, jadi belum ada yang bisa dilaporkan.',
        CANCELLED: 'Investasi ini sudah dibatalkan.',
        PLANTING: 'Laporan penanaman sudah dikirim dan sedang menunggu tinjauan admin.',
        HARVESTED: 'Pohon di investasi ini sudah dipanen, jadi tidak perlu laporan kebun lagi.',
        COMPLETED: 'Investasi ini sudah selesai, jadi tidak perlu laporan kebun lagi.',
      }[i.status] ?? 'Laporan contoh belum bisa dibuat untuk investasi ini.');
    }
    return out(201, panggil('POST', '/reports', c.user, { ...dasar, ...isi }));
  });
  // Demo saja: POST /demo/sample-harvest { packageId } -> Listing (201), lewat POST /harvests lalu POST /listings.
  R('POST', '/demo/sample-harvest', null, (c) => {
    petaniDemo(c);
    const b = check(c.body).uuid('packageId').done();
    const p = find(db.packages, b.packageId, 'Paket tanam');
    if (p.farmerId !== c.user.id) throw E.forbidden('Paket ini tidak Anda kerjakan.');
    if (!db.investments.some((i) => i.packageId === p.id && i.status === 'GROWING')) throw E.state('Belum ada pohon yang sedang tumbuh di paket ini, jadi belum ada yang bisa dipanen.');
    const sp = find(db.species, p.speciesId); const land = find(db.lands, p.landId);
    const kayu = sp.productTypes.includes('KAYU') && !sp.productTypes.includes('BUAH');
    const harga = kayu ? 950000 : ({ durian: 45000, alpukat: 22000, 'kopi-arabika': 85000, 'kopi-robusta': 60000 }[sp.slug] ?? 25000);
    const h = panggil('POST', '/harvests', c.user, { packageId: p.id, productType: kayu ? 'KAYU' : 'BUAH', quantity: 20, unit: kayu ? 'm3' : 'kg', harvestedAt: now(), notes: `Contoh panen ${sp.name.toLowerCase()} dari ${land.name}.` });
    const l = panggil('POST', '/listings', c.user, { harvestId: h.id, title: `${sp.name} dari ${land.name}`, pricePerUnit: harga, shippingNote: `Dikirim dari ${land.regency}, ${land.province}. Ongkos kirim ditanggung pembeli.` });
    return out(201, l);
  });

  // ---------- pintu masuk ----------
  function proses(req) {
    const method = String(req.method || 'GET').toUpperCase();
    let path = String(req.jalur || '').split('?')[0].replace(/\/+$/, '');
    if (!path.startsWith('/')) path = '/' + path;
    let route, m;
    for (const r of routes) { if (r.method === method && (m = r.re.exec(path))) { route = r; break; } }
    if (!route) throw E.notFound('Alamat');
    perangkatKini = ringkasPerangkat(req.agen);
    const session = sesiDari(req.token); const user = session?.user ?? null;
    if (route.roles) { if (!user) throw E.unauth(); if (route.roles !== ANY && !route.roles.includes(user.role)) throw E.forbidden(); }
    const query = {}; for (const [k, v] of Object.entries(req.query || {})) if (v !== undefined && v !== null) query[k] = String(v);
    const c = { user, family: session?.family ?? null, query, params: {}, body: undefined, berkas: undefined };
    route.keys.forEach((k, i) => { try { c.params[k] = decodeURIComponent(m[i + 1]); } catch { c.params[k] = m[i + 1]; } });
    if (method !== 'GET') {
      if (req.badanTidakSah === 'BESAR') throw E.validation({ file: 'Ukuran berkas maksimal 8 MB.' }, 'Data yang dikirim terlalu besar.');
      if (req.badanTidakSah === 'JSON') throw E.validation(undefined, 'Isi permintaan bukan JSON yang sah.');
      c.body = req.body; c.berkas = req.berkas;
    }
    const hasil = route.fn(c);
    if (hasil?.__raw) return { status: 200, berkas: { bytes: hasil.buf, jenis: hasil.type, privat: hasil.private } };
    if (hasil?.__out) return hasil.status === 204 ? { status: 204 } : { status: hasil.status, body: hasil.meta ? { data: hasil.data, meta: hasil.meta } : { data: hasil.data } };
    return { status: 200, body: { data: hasil } };
  }
  /** Sinkron dan tidak pernah melempar: galat apa pun menjadi amplop { error }. */
  function tangani(req) {
    try { return proses(req && typeof req === 'object' ? req : {}); }
    catch (err) {
      if (err instanceof ApiError) return { status: err.status, body: { error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) } } };
      console.error(err);
      return { status: 500, body: { error: { code: 'INTERNAL', message: 'Terjadi gangguan di server. Coba lagi sebentar lagi.' } } };
    }
  }

  // ---------- simpan dan pulihkan ----------
  /** Salinan lepas seluruh keadaan, aman untuk JSON.stringify. Isi berkas menjadi base64. */
  function ekspor() {
    return JSON.parse(JSON.stringify({
      versi: VERSI_KEADAAN,
      db: { ...db, uploads: db.uploads.map((u) => ({ ...u, data: keB64(u.data) })) },
      auth: { access: [...auth.access], refresh: [...auth.refresh], families: [...auth.families], kode: [...auth.kode], batas: [...auth.batas] },
      stats, counters,
    }));
  }
  const TABEL = ['users', 'species', 'careItems', 'lands', 'packages', 'investments', 'trees', 'reports', 'inspections', 'tasks', 'harvests', 'listings', 'demands', 'orders', 'ledger', 'notifications', 'uploads'];
  function pulihkan(keadaan) {
    try {
      if (!keadaan || typeof keadaan !== 'object' || keadaan.versi !== VERSI_KEADAAN) return false;
      const s = JSON.parse(JSON.stringify(keadaan));
      if (s.db && s.db.inspections === undefined) s.db.inspections = []; // keadaan dari sebelum ada monitoring kondisi
      const objek = (x) => x && typeof x === 'object' && !Array.isArray(x);
      if (!objek(s.db) || !TABEL.every((t) => Array.isArray(s.db[t]) && s.db[t].every(objek)) || !s.db.users.length) return false;
      if (!objek(s.auth) || !['access', 'refresh', 'families'].every((k) => Array.isArray(s.auth[k]) && s.auth[k].every((e) => Array.isArray(e) && typeof e[0] === 'string' && objek(e[1])))) return false;
      if (!objek(s.counters) || !objek(s.stats)) return false;
      const d = {}; for (const t of TABEL) d[t] = s.db[t];
      d.uploads = d.uploads.map((u) => ({ ...u, data: dariB64(u.data) }));
      db = d;
      const kode = Array.isArray(s.auth.kode) ? s.auth.kode.filter((e) => Array.isArray(e) && typeof e[0] === 'string' && objek(e[1])) : [];
      auth = { access: new Map(s.auth.access), refresh: new Map(s.auth.refresh), families: new Map(s.auth.families), kode: new Map(kode), batas: new Map(Array.isArray(s.auth.batas) ? s.auth.batas.filter((e) => Array.isArray(e) && typeof e[0] === 'string' && objek(e[1])) : []) };
      stats = { refreshCalls: Number(s.stats.refreshCalls) || 0, reuseDetected: Number(s.stats.reuseDetected) || 0 };
      counters = s.counters;
      // Data yang tersimpan sebelum login contoh diganti: ikut login terbaru, data lain tidak berubah.
      for (const u of db.users) if (u.demo) { u.password = hashSandi(PASSWORD); if (u.role === 'INVESTOR') u.email = EMAIL_CONTOH; }
      if (!db.species.some((s) => s.slug === 'kopi-robusta')) kopiRobusta();
      if (!db.users.some((u) => u.demo && u.role === 'MONITOR')) akunMonitor();
      // Teks lama bawaan sistem memakai sebutan "Petani" untuk pelaksana budidaya; sekarang Cultivator Online.
      const sebutan = (t) => typeof t === 'string' ? t.replace(/^Petani (?=mengirim laporan|baru menunggu)/, 'Cultivator Online ').replace(/^Bagi hasil petani(?= )/, 'Bagi hasil Cultivator Online') : t;
      for (const n of db.notifications) { n.title = sebutan(n.title); n.body = sebutan(n.body); }
      for (const l of db.ledger) l.note = sebutan(l.note);
      return true;
    } catch { return false; }
  }

  if (!pulihkan(opsi.keadaan)) seed();

  return {
    tangani,
    ekspor,
    /** Kembali ke data contoh awal (semua sesi ikut hilang). */
    atur() { seed(); },
    statistik() { return { ...stats, sessions: [...auth.families.values()].filter((f) => !f.revoked).length }; },
    /** Membuat semua token akses kedaluwarsa; token refresh tetap berlaku. */
    habiskanAkses() { for (const t of auth.access.values()) t.exp = 0; },
    /** Isi berkas untuk ditampilkan langsung. PRIVATE hanya untuk pemilik atau admin; selain itu null. */
    berkasPublik(id, token) {
      const u = db.uploads.find((x) => x.id === id); if (!u) return null;
      if (u.visibility === 'PRIVATE') { const s = sesiDari(token); if (!s || (s.user.role !== 'ADMIN' && s.user.id !== u.ownerId)) return null; }
      return { bytes: u.data, jenis: u.type };
    },
  };
}
