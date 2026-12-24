# Kasin.ID — Production Deployment Plan

**Status per 22 Desember 2026 — deployment MVP selesai.** Penyelesaian Tahap 5 (Undangan dan Kolaborasi Keluarga) dan Tahap 6 (Final QA & Deployment MVP) dikonfirmasi oleh pengguna. Proyek memasuki tahap Post-MVP — Maintenance & Optimization sesuai [Development Plan](../DEVELOPMENT_PLAN.md).

Dokumen ini menjadi referensi deployment dan operasional. Checklist implementasi di bagian 2 merupakan catatan rencana awal beserta bukti yang sudah tercatat. Rincian hasil pengujian produksi per skenario belum dilengkapi.

## 1. Target dan arsitektur

Deploy Kasin.ID untuk penggunaan pribadi bersama keluarga (asumsi 2–5 pengguna aktif) dengan target biaya infrastruktur tambahan Rp0/tahun. Pertahankan fitur MVP, PostgreSQL 17, Google OAuth, pencatatan manual, AI Voice/OCR, laporan, dan kolaborasi keluarga. Batas biaya pembanding sebelumnya adalah Wallet Rp150.000/tahun atau Rp12.500/bulan.

| Komponen | Pilihan awal | Biaya tambahan |
|---|---|---:|
| Next.js dan API | Vercel Hobby | Rp0 |
| Database | Neon Free, PostgreSQL 17 | Rp0 |
| Media sementara AI | Vercel Blob private, jika diperlukan | Rp0 dalam kuota |
| URL aplikasi | Subdomain `vercel.app` | Rp0 |
| Login | Google OAuth | Rp0 |
| Email undangan | Resend Free, dengan domain pengirim terverifikasi | Rp0 dalam kuota, domain terpisah jika diperlukan |
| Scheduler dan backup | VPS household-assistant existing | Rp0 tambahan apabila kapasitas tersedia |
| AI | Gemini atau provider yang sesuai dengan penggunaan dan kebijakan data | Sesuai penggunaan |

Harga paket gratis perlu diperiksa kembali saat provisioning. Biaya AI dan pembelian domain dihitung terpisah. Target Rp0 berlaku untuk infrastruktur dalam kuota, sehingga kelayakan total biaya tahunan juga bergantung pada pemakaian AI.

```mermaid
flowchart TD
    U[Browser / PWA keluarga] --> V[Next.js dan API di Vercel]
    U -->|Direct upload terotorisasi| B[Private Blob sementara]
    V -->|Baca media terotorisasi| B
    V -->|TLS, pooled connection| D[(Neon PostgreSQL 17)]
    V --> G[Google OAuth]
    V --> A[Provider AI]
    V --> E[Resend]
    subgraph VPS[VPS household-assistant]
        S[Scheduler dan backup]
        H[Hermes dan 9Router]
    end
    S -->|POST retry undangan| V
    S -->|Direct connection untuk pg_dump| D
    H -. Integrasi API mendatang .-> V
```

Gunakan region Vercel Functions dan Neon yang berdekatan, dengan preferensi Singapura apabila tersedia pada kedua paket. Simpan transaksi dan hasil OCR di PostgreSQL. Media mentah bersifat sementara. Integrasi transaksi Hermes melalui WhatsApp merupakan pekerjaan lanjutan setelah MVP stabil.

## 2. Checklist historis implementasi

### P0 — Persiapan repository dan environment

- [x] Baseline commit dan remote Git tersedia. Branch `main` mengikuti `origin/main`. File environment, sertifikat privat dan dump database harus dikecualikan dari Git dan deployment.
- [ ] Hubungkan repository ke proyek Vercel Hobby. Pilih Next.js, build dengan `npm run build`, dan gunakan versi Node.js yang didukung Vercel serta kompatibel dengan dependency project.
- [ ] Siapkan Neon project terpisah untuk staging dan production agar preview, data uji, dan migrasi percobaan memiliki isolasi. Local development tetap memakai Docker Compose.
- [ ] Tetapkan URL staging stabil dan URL production setelah nama proyek tersedia. Gunakan konfigurasi environment yang sesuai dengan masing-masing deployment.
- [x] Jalankan `npm run verify`, `npm run build`, dan seluruh pengujian database lokal sebagai baseline. Hasil QA lokal tercatat lulus pada Development Plan.

### P0 — PostgreSQL production

Entry point saat ini adalah [`src/lib/db.ts`](../src/lib/db.ts) menggunakan `pg.Pool` (maksimal lima koneksi per instance). [`database/manage.mjs`](../database/manage.mjs) menjalankan migrasi dan verifikasi melalui `docker compose exec db psql`, sehingga perlu dukungan koneksi remote.

- [x] Tambahkan pemilihan target migrasi secara eksplisit untuk PostgreSQL lokal dan remote. Untuk remote, gunakan koneksi direct dari Neon melalui `psql`. Jaga urutan file, transaksi, advisory lock, checksum, dan tabel `schema_migrations` yang sudah ada. Pertahankan perintah lokal.
- [ ] Buat database PostgreSQL 17 dan verifikasi dukungan `btree_gist` yang dibutuhkan migrasi 0002. Neon mencantumkan extension ini sebagai extension yang didukung. [Daftar extension Neon](https://neon.com/docs/extensions/pg-extensions).
- [ ] Jalankan migrasi 0001–0011 pada staging, periksa `schema_migrations`, lalu jalankan ulang untuk membuktikan idempotensi. Jalankan pengujian domain pada staging dengan koneksi direct yang mendukung operasi skema sementara.
- [ ] Gunakan URL pooled melalui TLS pada runtime Vercel, dengan pool kecil dan timeout koneksi yang diuji terhadap cold start Neon. Pastikan transaksi ledger, request paralel, dan rollback bekerja melalui pooler mode transaksi. [Connection pooling Neon](https://neon.com/docs/connect/connection-pooling).
- [ ] Gunakan role migrasi tersendiri dan role runtime dengan izin tabel serta sequence yang diperlukan. Siapkan URL direct untuk release dan backup di lingkungan operasional.
- [ ] Mulai dari database kosong sebagai default MVP. Jika ada data keuangan lokal yang perlu dipertahankan, inventarisasi data dan tentukan sumber kebenaran sebelum cutover. Gunakan dump/restore yang diuji pada staging, rekonsiliasi jumlah akun/transaksi dan saldo, kemudian impor ke production dengan jeda penulisan data sumber. Pertahankan riwayat migrasi beserta checksum.
- [ ] Jalankan migrasi production satu kali pada proses release setelah staging lulus. Pastikan aplikasi versi sebelumnya tetap kompatibel selama deployment. Verifikasi perubahan skema dan backup sebelum promosi aplikasi.
- [x] Release production (`.github/workflows/release.yml`) berjalan otomatis pada setiap push ke `main`: `manage.mjs migrate --remote` (idempotent, skip migrasi yang sudah diterapkan) → `verify --remote` → `reconcile --remote` → trigger Vercel Deploy Hook. Deploy Vercel hanya terjadi jika migrasi dan verifikasi lulus, sehingga aplikasi versi baru tidak pernah live di atas skema yang gagal migrasi. Auto-deploy Git bawaan Vercel untuk `main` harus dimatikan agar tidak ada deploy ganda di luar jalur ini. Secret yang dibutuhkan pada GitHub Environment `production`: `DATABASE_DIRECT_URL` dan `VERCEL_DEPLOY_HOOK_URL` (dari Vercel Project Settings → Git → Deploy Hooks). `workflow_dispatch` tersedia untuk menjalankan ulang secara manual, termasuk mode verify-only tanpa trigger deploy.

### P0 — Autentikasi dan akses aplikasi

- [ ] Siapkan Google OAuth client untuk staging dan production. Daftarkan origin dan redirect URI `https://<host>/api/auth/callback/google`, sesuai nilai `NEXTAUTH_URL` pada masing-masing environment.
- [x] Konfigurasikan consent screen dan akun pengguna yang diperbolehkan untuk pengujian. Tentukan pembatasan akses server-side untuk keluarga sebelum membuka aplikasi pada URL publik, termasuk cara anggota undangan memperoleh akses.
- [x] Tetapkan secret NextAuth yang unik dan stabil per environment. Cegah produksi berjalan menggunakan fallback secret development dari `src/constants/env.ts` apabila secret belum tersedia.
- [ ] Matikan mock API dan login demo. Verifikasi setiap fitur memakai data household aktif, kueri dan respons autentikasi bersifat privat, serta API menolak pengguna tanpa sesi dan akses lintas household.
- [ ] Uji callback Google nyata, onboarding, refresh, sign out, penerimaan undangan oleh akun baru dan lama, serta perpindahan buku kas.

### P0 — Kompatibilitas upload OCR dan Voice

Saat ini [`ai.schema.ts`](../src/schemas/ai.schema.ts) menerima file hingga 6 MiB sebagai Base64 di dalam JSON. File 6 MiB menjadi sekitar 8 MiB setelah encoding, sehingga melewati batas request Vercel Hobby sebesar 4,5 MB. [`ai.service.ts`](../src/services/ai.service.ts) juga memiliki timeout 75 detik untuk ekstraksi voice dan receipt.

- [x] Pertahankan alur upload file kecil dan validasi media yang ada. Kompres foto struk di browser jika hasil tetap terbaca, dengan target ukuran JSON di bawah 4 MB. Ukur ukuran request aktual sebelum dikirim; tampilkan pesan yang sesuai bila media terlalu besar.
- [x] Untuk media yang tetap besar (terutama PDF mutasi dan audio), gunakan client upload ke Vercel Blob private. Rute token upload harus memeriksa sesi, keanggotaan, ukuran 6 MiB, dan tipe media. Terbitkan path unik dengan cakupan household dan waktu berlaku terbatas.
- [x] Kirim referensi media ke endpoint parse yang ada, validasi kepemilikan serta metadata file di server, lalu ambil isi media untuk pipeline Gemini. Gunakan referensi storage yang diterbitkan server untuk membatasi sumber file. Pertahankan mode Base64 untuk media kecil dan pengembangan lokal.
- [x] Hapus media setelah parsing selesai, termasuk kegagalan, dan siapkan expiry untuk upload yang terputus atau ditinggalkan. Simpan draft hasil parsing untuk review dengan perilaku ledger yang sama.
- [ ] Uji gambar JPEG/PNG/HEIC, PDF, teks/CSV mutasi, audio sampai 120 detik, ukuran mendekati 6 MiB, izin kamera dan mikrofon, retry, serta file invalid. Pastikan request besar ditangani tanpa HTTP 413 dan percobaan ulang transaksi tetap idempoten.
- [ ] Ukur durasi AI nyata dan sesuaikan timeout client/server bila diperlukan dalam batas Function. Verifikasi kuota dan ketersediaan model utama serta fallback pada akun production.
- [ ] Tentukan penggunaan provider AI sebelum memproses data keuangan nyata. Gemini unpaid services membatasi pengiriman informasi pribadi/sensitif dan dapat menggunakannya untuk peningkatan produk. Tinjau kesesuaian ketentuan penggunaan aplikasi keluarga, pilih layanan yang mengizinkan penggunaan tersebut serta pemrosesan data keuangan, dan ukur biaya. Gunakan dokumen sintetis selama pengujian dan sediakan input manual jika AI produksi belum siap. [Ketentuan Gemini API](https://ai.google.dev/gemini-api/terms) · [Harga Gemini](https://ai.google.dev/gemini-api/docs/pricing).

Referensi upload: [Vercel Functions limits](https://vercel.com/docs/functions/limitations), [Private Blob](https://vercel.com/docs/vercel-blob/private-storage), [Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing).

### P0 — Undangan email dan scheduler

Endpoint [`POST /api/v1/invitations/deliver`](../src/app/api/v1/invitations/deliver/route.ts) sudah memvalidasi Bearer token dan menjalankan worker Resend. Endpoint pembuatan undangan juga mencoba pengiriman langsung. Worker mempertahankan identitas pengiriman untuk retry yang hasilnya belum pasti.

- [ ] Konfigurasikan Resend API key dan alamat pengirim pada domain yang telah diverifikasi. Gunakan domain existing jika tersedia. Apabila belum punya domain, tautan undangan manual menjadi alternatif sementara dan status pengiriman email tetap dicatat sebagai pending.
- [ ] Jadwalkan retry melalui VPS existing dengan HTTP POST ke URL production dan Bearer secret. Usulan interval awal 60 menit karena percobaan langsung sudah tersedia. Pastikan undangan dari onboarding juga mendapat percobaan langsung atau dapat dikirim lewat tautan. Uji retry sebelum jendela idempotensi 23 jam berakhir.
- [ ] Hindari polling setiap menit secara terus menerus karena dapat mempertahankan compute Neon aktif dan menghabiskan kuota compute bulanan. Ukur latensi serta pemakaian sebelum mengubah interval retry.
- [ ] Uji pengiriman email nyata ke dua akun Google yang berwenang, klik tautan, email yang tidak sesuai, undangan kedaluwarsa, retry, dan permintaan tanpa cron secret. Pastikan nilai secret tidak tercatat di log scheduler.

Vercel Hobby Cron Jobs memiliki interval minimum satu hari. Penjadwalan dari VPS menggunakan endpoint yang sudah tersedia serta memungkinkan retry lebih cepat. [Batas Cron Jobs](https://vercel.com/docs/cron-jobs/usage-and-pricing) · [Paket Resend](https://resend.com/pricing).

### P1 — Build, staging, dan release

- [ ] Jalankan build dari commit yang akan dirilis. Periksa public asset, font, manifest, route API, middleware/proxy, environment yang digunakan saat build, dan ukuran bundle Functions pada Vercel.
- [ ] Deploy staging dengan seluruh env staging, jalankan uji penerimaan pada bagian 4, dan cek log Functions untuk error database, cold start, serta timeout.
- [ ] Siapkan backup production dan bukti pemulihan sebelum memasukkan data keuangan nyata. Terapkan migrasi yang sudah diuji dan deploy commit yang sama ke production.
- [ ] Verifikasi `/healthz` dan API terautentikasi dengan query database sederhana. `/healthz` saat ini membuktikan proses aplikasi merespons; verifikasi koneksi database dilakukan melalui smoke test terpisah.
- [ ] Lakukan pilot owner dan satu anggota keluarga pada perangkat nyata. Jika hasil sesuai, lanjutkan penggunaan rutin. Ulangi uji penerimaan utama saat promosi.

## 3. Environment variables

Gunakan Vercel Project Settings untuk nilai runtime dan build. Simpan rahasia database direct pada lingkungan migrasi/backup. Berikut nama variabel dan contoh placeholder, tanpa nilai kredensial.

| Variabel | Production | Catatan |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `/api/v1` | Same origin, cek seluruh pemanggilan API dari server dan browser |
| `NEXT_PUBLIC_USE_MOCK_API` | `false` | Nilai build-time |
| `RUMTA_ENABLE_DEMO_LOGIN` | `false` | Nonaktifkan demo |
| `NEXTAUTH_URL` | `https://<production-host>` | Origin kanonis, cocok dengan OAuth dan tautan undangan |
| `NEXTAUTH_SECRET` | Secret acak stabil | Berbeda antara preview dan production |
| `DATABASE_URL` | URL pooled Neon dengan TLS | Role runtime |
| `DATABASE_DIRECT_URL` / `DATABASE_URL_UNPOOLED` | URL direct Neon dengan TLS | Untuk migration/backup tooling (`DATABASE_URL_UNPOOLED` otomatis dari integrasi Neon di Vercel) |
| `GOOGLE_CLIENT_ID` | Client ID production | Google Cloud |
| `GOOGLE_CLIENT_SECRET` | Secret production | Google Cloud |
| `GEMINI_API_KEY` | Key server-side | Setelah keputusan layanan AI |
| `GEMINI_MODEL` | Model yang sudah diuji | Periksa model yang tersedia saat deployment |
| `GEMINI_FALLBACK_MODEL` | Model fallback yang sudah diuji | Periksa model yang tersedia saat deployment |
| `RESEND_API_KEY` | Key pengiriman | Diperlukan untuk email nyata |
| `INVITATION_FROM_EMAIL` | Pengirim terverifikasi | Resend |
| `CRON_SECRET` | Secret acak stabil | Worker scheduler pada VPS memakai nilai yang sama |
| Blob credentials | Integrasi store private Vercel | Gunakan konfigurasi store sesuai SDK saat implementasi |

Perbarui `.env.example` serta dokumentasi database saat perubahan tooling diterapkan. Pertahankan konfigurasi lokal pada `.env.local` dan Docker Compose. Production dan staging memiliki database, secret autentikasi, kredensial provider, serta store media tersendiri.

## 4. Referensi uji penerimaan dan regresi release

| Skenario | Hasil yang diharapkan |
|---|---|
| Build, lint dan TypeScript | `npm run verify` serta `npm run build` lulus |
| Migrasi PostgreSQL | Semua versi diterapkan tepat sekali, checksum cocok, uji ulang tidak mengubah data |
| Login owner | Google OAuth nyata, onboarding dapat dilanjutkan setelah refresh dan login ulang |
| Login anggota | Undangan diterima, household anggota menjadi default dan data langsung tersedia |
| Saldo dan cashflow | Input pemasukan, pengeluaran, transfer, edit, hapus dan refresh menghasilkan saldo serta laporan konsisten |
| Budget, saving dan hutang | Realisasi sesuai kategori, periode, cut-off dan pembayaran cicilan |
| AI | Voice, scan struk, mutasi PDF/CSV, review, koreksi, simpan, dan retry tanpa transaksi ganda |
| Notifikasi | H-3, budget, aktivitas anggota, preferensi dan status baca sesuai household |
| Email | Pengiriman nyata, tautan production, retry serta penolakan secret salah |
| Isolasi | Pengguna lain tidak dapat membaca atau menulis ledger, draft dan media household lain |
| PWA | Install/reopen pada perangkat mobile, HTTPS, kamera, mikrofon dan pembaruan deployment |
| Cold start | Login dan API tetap berhasil setelah database idle lebih dari lima menit |
| Recovery | Backup dapat dipulihkan ke database terpisah dan data penting cocok |

Jalankan pada lokal atau staging seluruh perintah domain berikut dengan target database uji yang eksplisit. Setelah production tersedia, gunakan smoke test dan alur nyata yang terbatas untuk membuktikan kesiapan layanan.

```bash
npm run verify
npm run build
npm run db:verify
npm run db:verify:auth
npm run db:verify:onboarding
npm run db:verify:ledger
npm run db:verify:budget-analytics
npm run db:verify:debts
npm run db:verify:notifications
npm run db:verify:invitations
npm run db:verify:ai
```

## 5. Operasional dan biaya jangka panjang

Kuota yang perlu dimonitor pada saat pilot (berdasarkan paket yang dipublikasikan pada 22 Desember 2026).

| Layanan | Batas awal | Pantau |
|---|---|---|
| Vercel Hobby | 4 jam CPU aktif, 360 GB-jam memory, 1 juta invocation, 100 GB transfer cepat per bulan | Function usage, request lambat dan error |
| Neon Free | 1 GB storage/project, 100 CU-hours/project, 5 GB public transfer per bulan | Ukuran DB, compute dan traffic, terutama akibat scheduler |
| Blob Hobby | 1 GB storage, 2.000 advanced operations, 10 GB Blob transfer per bulan | Upload sementara, file tidak terhapus, dan jumlah upload |
| Resend Free | 3.000 email/bulan, 100/hari | Percobaan pengiriman dan kegagalan |
| AI | Berdasarkan model, token dan provider | Biaya dan jumlah request, termasuk fallback/retry |

Ambil baseline selama tujuh hari pilot, proyeksikan pemakaian 30 hari, lalu evaluasi mingguan pada bulan pertama. Ketika pemakaian mendekati 70% dari kuota, periksa query, polling, ukuran media, dan retry. Apabila kuota mendekati habis dan optimasi tidak mencukupi, bandingkan kenaikan paket dengan kapasitas VPS existing sebelum menambah biaya langganan.

Referensi kuota: [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Neon plans](https://neon.com/docs/introduction/plans), [Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing), [Resend pricing](https://resend.com/pricing).

### Backup dan rollback

- [ ] Jadwalkan `pg_dump` harian menggunakan koneksi direct Neon pada VPS. Gunakan format custom, enkripsi backup, dan simpan salinan di lokasi terpisah dari VPS. Usulan retensi awal 7 backup harian dan 4 backup mingguan, disesuaikan dengan storage.
- [ ] Uji `pg_restore` ke database terpisah sebelum go-live, lalu berkala. Cocokkan schema version, rekening, jumlah transaksi, saldo, membership, dan budget. Target awal kehilangan data maksimal 24 jam berdasarkan jadwal backup dan pemulihan dalam 2 jam, dikonfirmasi melalui simulasi.
- [ ] Simpan identitas commit/deployment yang berhasil dan backup sebelum migrasi. Jika release aplikasi gagal dan skema kompatibel, kembali ke deployment sebelumnya. Untuk kegagalan skema, prioritaskan migrasi korektif atau pulihkan data ke database terpisah, verifikasi, lalu ubah koneksi production dengan mempertimbangkan transaksi baru setelah backup.
- [ ] Siapkan prosedur fallback ke Docker/VPS bila kuota hosting atau database tidak memadai. Gunakan dump PostgreSQL standar, restore ke PostgreSQL 17, `DATABASE_URL` baru, konfigurasi OAuth yang cocok, DNS/URL, dan pindahkan scheduler setelah cutover. Lakukan satu cutover penulisan agar saldo tetap konsisten.

## 6. Estimasi awal pengerjaan dan kriteria release

| Tahap | Estimasi waktu kerja |
|---|---:|
| Repository, Vercel, Neon dan konfigurasi dasar | 0,5 hari |
| Tooling migrasi remote, pooling dan verifikasi database | 0,5–1 hari |
| OAuth, akses environment dan pengujian autentikasi | 0,5 hari |
| Media upload, AI, pengujian kompatibilitas | 1–2 hari |
| Resend, scheduler dan backup/restore | 0,5–1 hari |
| Staging, release production dan QA penerimaan | 1 hari |
| **Total estimasi** | **4–6 hari kerja** |

Estimasi merupakan waktu pengerjaan, di luar waktu menunggu akses akun provider, DNS atau keputusan pemakaian AI dan data lokal. Estimasi ini merupakan catatan perencanaan awal. Milestone deployment sudah selesai berdasarkan konfirmasi pengguna. Pemantauan penggunaan selama operasional berlanjut pada tahap Post-MVP.

Untuk release berikutnya, gunakan checklist P0 dan release sebagai referensi verifikasi, pastikan transaksi nyata dapat dilakukan owner serta anggota setelah OAuth, batas upload terpenuhi, pengiriman undangan dan retry terbukti atau penundaan email disetujui dengan tautan manual, backup dapat direstore, dan penggunaan sumber daya dipantau. Penggunaan AI dengan data keuangan nyata dilakukan setelah layanan yang sesuai siap. Catat hasil untuk setiap pengujian di tracker pengembangan.
