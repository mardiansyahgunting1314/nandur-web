# Kontrak API NANDUR v1

Base URL `http://localhost:4000/v1`. JSON camelCase. ID = UUID. Tanggal ISO 8601 UTC. Uang = integer rupiah.
Sukses: `{ "data": ..., "meta"?: { "page", "pageSize", "total" } }`. Daftar menerima `?page=1&pageSize=20` (maks 100).
Gagal: `{ "error": { "code", "message", "details"? } }`; message berbahasa Indonesia. Kode: VALIDATION_ERROR 400, UNAUTHENTICATED 401, FORBIDDEN 403, NOT_FOUND 404, CONFLICT 409, INVALID_STATE 409, RATE_LIMITED 429.
Auth: `Authorization: Bearer <accessToken>` (15 menit). Refresh token berputar, 30 hari, disimpan sebagai hash.

## Enum
Role INVESTOR|FARMER|BUYER|ADMIN
VerificationStatus UNSUBMITTED|PENDING|VERIFIED|REJECTED
SpeciesCategory KAYU|MULTIGUNA
ElevationZone RENDAH|MENENGAH|TINGGI
LandStatus DRAFT|SUBMITTED|VERIFIED|REJECTED
LandPurpose PARTNER|OWN_SERVICE (OWN_SERVICE = lahan milik penanam)
PackageStatus DRAFT|OPEN|FULL|CLOSED
InvestmentStatus PENDING_PAYMENT|FUNDED|PLANTING|GROWING|HARVESTED|COMPLETED|CANCELLED
FertilizerPlan HEMAT|STANDAR|INTENSIF (pengali 0.9|1.0|1.2)
CarePlan DASAR|LENGKAP (pengali 1.0|1.15)
HarvestMethod SEKALIGUS|BERTAHAP
TreeStatus PLANNED|ALIVE|SICK|DEAD|HARVESTED
ActivityType PENANAMAN|PEMUPUKAN|PERAWATAN|PENGENDALIAN_HAMA|PENGUKURAN|PANEN
ReportStatus SUBMITTED|APPROVED|NEEDS_REVISION
TaskStatus TODO|DONE
Condition BAIK|CUKUP|BURUK
CareCategory PUPUK|SUPLEMEN|HERBISIDA|PESTISIDA|FUNGISIDA|PERAWATAN
ProductType BUAH|KAYU|LAIN
ListingStatus OPEN|SOLD|CLOSED
DemandType ONE_TIME|REGULAR
DemandStatus OPEN|MATCHED|CLOSED
OrderStatus PENDING|CONFIRMED|SHIPPED|COMPLETED|CANCELLED
LedgerType DEPOSIT|MANAGEMENT_FEE|RELEASE_TO_FARMER|REFUND|SALE_COMMISSION|PAYOUT_INVESTOR|PAYOUT_FARMER|PAYOUT_PLATFORM
Milestone PLANTING|GROWING|PRE_HARVEST

## Objek
User { id, name, email, phone, role, verificationStatus, createdAt }
Species { id, slug, name, latinName, category, description, elevationMin, elevationMax, elevationZones[], soil, phMin, phMax, harvestYearsMin, harvestYearsMax, productTypes[], yieldPerTree (teks), marketNote, risks[], spacingOptions[] (mis. "3x3"), imageUrl|null }
CareItem { id, category, name, purpose, benefit, dosage, method, timing, priceNote, speciesSlugs[] }
Land { id, ownerId, ownerName, name, purpose, status, province, regency, district, address, areaHa, elevationM, zone, soilType, soilPh|null, lat, lng, access, infrastructure[], existingTrees, photoIds[], documents[{type, uploadId}] (hanya pemilik/admin), rejectionReason|null, createdAt }
  document type: SERTIFIKAT|SURAT_PENGANTAR|SURAT_PERNYATAAN|KTP
Package { id, title, status, species: Species, land: Land(tanpa dokumen), farmer:{id,name}, pricePerTree, totalSlots, availableSlots, minTrees, durationMonths, spacingOptions[], shareInvestorPct, shareFarmerPct, sharePlatformPct, projectionLowPerTree, projectionHighPerTree, description, reservedForUserId|null }
Quote { treeCount, unitPrice, subtotal, managementFee, total, projectionLow, projectionHigh, disclaimer }
Investment { id, code, package: Package, treeCount, spacing, fertilizerPlan, carePlan, harvestMethod, unitPrice, subtotal, managementFee, total, status, shareInvestorPct, shareFarmerPct, sharePlatformPct, escrowBalance, agreedAt, paidAt|null, plantedAt|null, progressPct, createdAt }
Tree { id, code (NDR-XXXXXX-001), investmentId, speciesName, status, lat|null, lng|null, plantedAt|null, latestHeightCm|null, latestDiameterCm|null, latestPhotoUrl|null }
Report { id, clientId, investmentId, treeId|null, farmer:{id,name}, activity, occurredAt, notes, heightCm|null, diameterCm|null, condition|null, leafCondition|null, stemCondition|null, hasFlower, hasFruit, inputName|null, inputDose|null, lat|null, lng|null, photos[{id,url}], status, reviewNote|null, recommendation|null, createdAt }
Task { id, investmentId, investmentCode, title, activity, instructions, dueDate, status, farmerId }
Harvest { id, packageId, packageTitle, productType, quantity, unit, harvestedAt, notes, listingId|null }
Listing { id, harvestId, title, productType, speciesName, quantity, availableQuantity, unit, pricePerUnit, province, regency, shippingNote, status, photoUrl|null, createdAt }
Demand { id, buyer:{id,name}, type, commodity, productType, volume, unit, intensity|null, targetPrice, specification, status, createdAt }
Order { id, listing: Listing, buyer:{id,name}, quantity, total, status, shippingAddress, createdAt }
LedgerEntry { id, type, amount, investmentId|null, orderId|null, userId|null, note, createdAt }
Notification { id, title, body, link|null, readAt|null, createdAt }

## Endpoint
### Auth
POST /auth/register {name,email,phone,password(min 8),role: INVESTOR|FARMER|BUYER} -> {user, accessToken, refreshToken}. ADMIN tidak bisa lewat sini.
POST /auth/login {email,password} -> sama
POST /auth/refresh {refreshToken} -> {accessToken, refreshToken}
POST /auth/logout {refreshToken} -> 204
POST /auth/forgot-password {email} -> 202 {sent:true, demoCode?}. Jawaban sama untuk email terdaftar atau tidak. demoCode (6 angka) HANYA saat DEMO_MODE dan email terdaftar. Tanpa DEMO_MODE dan tanpa pengirim email: 503 EMAIL_NOT_CONFIGURED untuk semua email.
POST /auth/reset-password {email, code, password(min 8)} -> 204. Kode salah/kedaluwarsa/habis percobaan: 400 INVALID_CODE. Kode berlaku 15 menit, 5 percobaan, sekali pakai, disimpan sebagai hash; kode baru membatalkan yang lama; sukses mencabut semua refresh token. Akun demo bersama (demo@nandor.com dan akun contoh ganti peran) -> 409 DEMO_ACCOUNT di kedua endpoint, supaya kata sandi demo tidak berubah.
POST /auth/change-password {currentPassword, newPassword(min 8)} dengan token -> 204; refresh token lain dicabut; 400 WRONG_PASSWORD; akun demo 409 DEMO_ACCOUNT.
PATCH /me {name?, phone?} -> User (bila belum ada)
GET /me ; PATCH /me {name?,phone?}
POST /me/verification {idNumber, bankName, bankAccount, bankHolder, ktpUploadId} (FARMER) -> User; status jadi PENDING

### Berkas
POST /uploads multipart `file` + `visibility` PUBLIC|PRIVATE -> {id,url}. JPG/PNG/WEBP/PDF maks 8 MB, jenis dicek dari isi berkas.
GET /uploads/:id. PRIVATE hanya pemilik/admin. PUBLIC bisa tanpa token.

### Publik (tanpa token)
GET /species?category=&zone=&q= ; GET /species/:slug
GET /care-items?category=&species=
GET /packages?category=&zone=&province=&speciesSlug= (hanya OPEN dan tidak direservasi; pemilik reservasi yang login juga melihat miliknya) ; GET /packages/:id
GET /listings?productType=&q= ; GET /listings/:id
GET /stats/public -> {treesPlanted, farmers, hectares, provinces}

### Lahan (FARMER, INVESTOR)
GET /lands (milik sendiri) ; GET /lands/:id ; POST /lands ; PATCH /lands/:id (DRAFT/REJECTED) ; POST /lands/:id/submit. purpose ditentukan server dari peran.

### Penanam
POST /investments/quote {packageId,treeCount,spacing,fertilizerPlan,carePlan,harvestMethod} -> Quote
POST /investments {…sama, agree:true} -> Investment (PENDING_PAYMENT, slot dipesan secara atomik)
GET /investments (INVESTOR: miliknya; FARMER: yang dikerjakan) ; GET /investments/:id
POST /investments/:id/pay-simulated -> FUNDED. Mati bila PAYMENTS_MODE != simulated.
POST /investments/:id/cancel (hanya PENDING_PAYMENT)
GET /investments/:id/trees ; /reports ; /ledger ; GET /trees/:id -> Tree + reports[]
GET /me/portfolio -> {totalInvested, activeTrees, activeInvestments, totalPayout, escrowBalance}

### Petani
GET /farmer/summary -> {activeInvestments, openTasks, overdueTasks, reportsNeedingRevision, totalReleased}
GET /tasks?status= ; POST /tasks/:id/done
PATCH /trees/:id/location {lat,lng}
POST /reports {clientId(UUID, idempoten), investmentId, treeId?, activity, occurredAt, notes, …, photoIds[]}. clientId yang sama mengembalikan laporan lama dengan 200.
PATCH /reports/:id (hanya NEEDS_REVISION; kembali SUBMITTED)
GET /reports (milik sendiri)
POST /harvests {packageId, productType, quantity, unit, harvestedAt, notes} ; GET /harvests

### Pasar
POST /listings {harvestId,title,pricePerUnit,shippingNote,photoId?} (FARMER pemilik panen/ADMIN)
POST /orders {listingId, quantity, shippingAddress} (BUYER) ; GET /orders (pembeli atau penjual) ; POST /orders/:id/confirm (penjual) ; /ship (penjual) ; /complete (pembeli, memicu bagi hasil sekali saja) ; /cancel (sebelum SHIPPED, stok kembali)
GET /demands (BUYER: miliknya; FARMER/ADMIN: OPEN) ; POST /demands ; POST /demands/:id/close

### Notifikasi
GET /notifications ; POST /notifications/:id/read

### Admin
GET /admin/summary -> {pendingFarmers, pendingLands, pendingReports, escrowTotal, fundedInvestments, treesPlanted, ordersInProgress}
GET /admin/users?role=&verificationStatus= ; GET /admin/users/:id (termasuk data verifikasi, nomor disamarkan) ; POST /admin/users/:id/verify {approve, reason?}
GET /admin/lands?status= ; POST /admin/lands/:id/review {approve, reason?}
GET/POST /admin/packages ; PATCH /admin/packages/:id ; POST /admin/packages/:id/publish (lahan dan petani harus VERIFIED, bagi hasil = 100). Body memakai speciesId, landId, farmerId dan kolom Package.
GET /admin/investments?status=
POST /admin/investments/:id/release {milestone} (perlu laporan APPROVED yang sesuai; tiap tahap sekali)
POST /admin/tasks {investmentId,title,activity,instructions,dueDate}
GET /admin/reports?status= ; POST /admin/reports/:id/review {status: APPROVED|NEEDS_REVISION, reviewNote?, recommendation?}
GET /admin/ledger ; GET /admin/orders

## Transisi
- pay-simulated: ledger DEPOSIT(total), MANAGEMENT_FEE; investasi FUNDED; pohon PLANNED dibuat; tugas penanaman, pengukuran, pemupukan dibuat.
- Laporan PENANAMAN dikirim: FUNDED -> PLANTING. Disetujui: -> GROWING, plantedAt terisi, pohon ALIVE (treeId tertentu atau semua).
- Laporan PENGUKURAN disetujui memperbarui ukuran terakhir pohon.
- Harvest dibuat: investasi GROWING pada paket itu -> HARVESTED.
- Order COMPLETED: komisi 5%, sisanya dibagi tiga; investasi COMPLETED bila seluruh stok panen terjual.
- Milestone: PLANTING butuh laporan PENANAMAN; GROWING butuh PEMUPUKAN atau PERAWATAN; PRE_HARVEST butuh PENGUKURAN dan status GROWING/HARVESTED.

## Mode demo (hanya bila DEMO_MODE=true, selalu mati di produksi)
Akun utama untuk web dan mobile: `demo@nandor.com`, sandi `password123`, peran awal INVESTOR.
Objek User mendapat kolom opsional `demo: true` untuk empat akun contoh. Bila ada, klien menampilkan "Ganti peran".
POST /demo/switch-role {role: INVESTOR|FARMER|BUYER|ADMIN} dengan token akun demo -> {user, accessToken, refreshToken} milik akun contoh peran itu. Refresh token lama dicabut. Selain akun demo: 403. Bila mode demo mati: 404.
Akun contoh lain dengan sandi yang sama: admin@nandur.test, petani@nandur.test, pembeli@nandur.test. Semua data fiktif.
