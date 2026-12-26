# Kasin.ID — Development Plan & Progress Tracker

> **App:** Kasin.ID — Rumah Tangga · Cashflow & AI Hub (Mobile-First PWA)
> **Design Reference:** [docs/kasin-id.figcraft](docs/kasin-id.figcraft) (Design System · Mobile PWA Screens · Onboarding MVP)
> **Engineering Standard:** `ddc-frontend-standard` (see `AGENTS.md` and `.agents/skills/`)

---

## 1. Progress Summary

**Status per 22 Desember 2026 — MVP selesai (17/17 milestone, 100%).** Tahap aktif adalah Post-MVP — Maintenance & Optimization. Penyelesaian kolaborasi keluarga dan deployment produksi telah dikonfirmasi oleh pengguna.

| Phase | Scope | Status | Verification Gate |
|---|---|---|---|
| **Phase 0** | Repo Bootstrap, Theme Tokens, Core Shell & Mock-Ready Infra | `[x]` Completed | `npm run verify && npm run build` |
| **Phase 1** | Auth Foundation, Dashboard, Riwayat, Detail Transaksi & Notifikasi (Flow 1) | `[x]` Completed | `npm run verify && npm run build` |
| **Phase 2** | Multi-Asset Accounts, Unified Transfer & Hutang/Cicilan (Flow 5) | `[x]` Completed | `npm run verify && npm run build` |
| **Phase 3** | Budget Bulanan (incl. Sub-Kategori) & Saving Planner (Flow 4) | `[x]` Completed | `npm run verify && npm run build` |
| **Phase 4** | Quick Input Manual & Gemini AI Voice / Scan Struk / Mutasi (Flow 2) | `[x]` Completed | `npm run verify && npm run build` |
| **Phase 5** | Analytics Cashflow Charts, Export PDF/CSV/WA & PWA Hardening (Flow 3) | `[x]` Completed | `npm run verify && npm run build` |
| **Phase 6** | Skema database untuk Login Google dan onboarding MVP | `[x]` Selesai | DBML, ERD, dan aturan onboarding diselaraskan |
| **Phase 7** | Migrasi awal PostgreSQL lokal | `[x]` Selesai | `npm run db:migrate`, `npm run db:verify`, dan penerapan ulang berhasil |
| **Tahap 1 Login Google** | Provider Google, sesi Kasin.ID, dan provisioning akun serta household | `[x]` Selesai | Callback dari akun Google diverifikasi di browser. PostgreSQL memuat satu user, satu household, satu owner, dan satu draf. `npm run db:verify:auth` dan build lulus |
| **Tahap 2 Onboarding** | Wizard dan routing berdasarkan progres PostgreSQL | `[x]` Implementasi dan uji database selesai | `npm run db:verify:onboarding` dan `npm run verify && npm run build` |
| **Tahap 3 Onboarding** | Finalisasi buku kas, layar Selesai, saldo awal di Home, dan antrean undangan | `[x]` Implementasi dan uji database selesai | `npm run db:verify:onboarding` mencakup finalisasi bersamaan dan pilihan tanpa email |
| **Tahap 1 Integrasi Backend** | Validasi alur pengguna setelah login, ledger, Budget, Analytics dan isolasi buku kas | `[x]` Uji otomatis lulus | `npm run verify`, `npm run build`, seluruh `db:verify*`, dan uji browser dengan sesi Google sintetis |
| **Tahap 2 Integrasi Backend** | Hutang & Cicilan | `[x]` Selesai | Migrasi 0004, `db:verify:debts`, uji regresi database, browser, `npm run verify` dan build lulus |
| **Tahap 3 Integrasi Backend** | Gemini Voice, OCR, penyimpanan dan review transaksi AI | `[x]` Selesai | Uji Flash-Lite nyata, `db:verify:ai`, browser, regresi database, lint, typecheck dan build lulus |
| **Tahap 4 Integrasi Backend** | Notifikasi & Pengingat | `[x]` Selesai | PostgreSQL, H-3, status baca per pengguna, preferensi, badge Home, dan uji browser sintetis lulus |
| **Tahap 5 Integrasi Backend** | Undangan dan kolaborasi anggota keluarga | `[x]` Selesai | Migrasi 0011, regresi database, penerimaan undangan manual, dan switching browser lulus. Penyelesaian milestone dikonfirmasi pengguna |
| **Tahap 6 Integrasi Backend** | Final QA & Deployment MVP ([rencana deployment produksi](docs/production-deployment.md)) | `[x]` Selesai | 10 uji domain PostgreSQL, build, browser owner/member, dan Gemini nyata lulus. Penyelesaian deployment produksi dikonfirmasi pengguna |

---

### Post-MVP — Live Chat AI

**Status 26 Desember 2026** · **3/7 tahap implementasi selesai secara lokal.** Tahap 1, Tahap 2, dan Tahap 3 tersedia untuk uji internal. Berikutnya Tahap 4, data eksternal dan pencarian web. Produksi tetap memerlukan aktivasi setelah verifikasi rilis.

- [x] Rancangan produk dan batas AI di [livechat.md](livechat.md).
- [x] Prototipe [FigCraft](docs/kasin-id.figcraft) pada halaman **02. Mobile PWA Screens**, frame 30–31 untuk akses dari Akun dan 40–61 untuk chat. Render 24 frame dan pemeriksaan tujuan tautan selesai.

**Urutan pengerjaan.** Implementasikan per alur. Satu komponen percakapan menangani beberapa kondisi seperti mencari sumber, menampilkan hasil, dan gagal. Tahap 1–2 menghasilkan chat yang bisa dipakai keluarga untuk berdiskusi. Tahap 3 menambahkan pencatatan pertama. Tahap 4 dan 5 bisa berjalan paralel setelah kontrak fungsi baca dan tindakan stabil. Tahap 6 memakai mekanisme konfirmasi yang sudah diuji di Tahap 3.

| Tahap | Hasil yang bisa diuji | Frame FigCraft | Status |
| --- | --- | --- | --- |
| 1 | Akses dari Akun, pilihan ruang, obrolan antaranggota, riwayat pribadi, privasi | 30–31, 40–43, 52, 54–56 | [x] Selesai lokal |
| 2 | Tanya jawab AI, analisis buku kas, simulasi, dan kuota | 41–42, 51, 56–57 | [x] Selesai lokal |
| 3 | Draf dan konfirmasi transaksi dari kedua ruang | 44–47, 58–61 | [x] Selesai lokal |
| 4 | Data eksternal, pencarian web, sumber, dan tren | 48–50, 53 | [ ] Belum mulai |
| 5 | Tindakan budget bulanan dan planner | Pola kartu 45–46, 58–59 | [ ] Belum mulai |
| 6 | Tindakan cicilan, rekening, dan transfer | Pola kartu 45–46, 58–59 | [ ] Belum mulai |
| 7 | Uji lintas fitur, aktivasi bertahap, dan evaluasi penggunaan | Semua frame | [ ] Belum mulai |

#### Acuan UI untuk semua tahap

Gunakan FigCraft untuk alur, isi, dan hierarki informasi. Jika gaya berbeda, ikuti komponen yang sudah dipakai aplikasi dan token `src/theme/`. Terapkan skill `component-builder`, `theme-styling`, `project-structure`, `data-fetching`, dan `overlay-routing` sesuai pekerjaan.

| Bagian | Acuan implementasi dan keputusan |
| --- | --- |
| Tombol Tanya AI | Gunakan FAB MUI extended dengan ikon Lucide `Sparkles` di kanan bawah halaman Akun. `MobileAppShell` menyediakan ruang gulir agar tombol keluar tetap bisa dijangkau. |
| Header dan navigasi | Gunakan `PageHeader`, `SkeletonPageHeader`, `PATH`, dan `MobileAppShell`. Ikuti tinggi header 60 dan target sentuh minimal 44 dari `sizeTokens`. Sembunyikan BottomNav dan FAB pada rute chat. |
| Tipografi dan bentuk | Gunakan Plus Jakarta Sans dan varian MUI dari tema aplikasi. FigCraft memakai Onest dan header 56. Ikuti radius `Card`, `Button`, `Chip`, dan `Paper` yang sudah tersedia. Gunakan `generateSxStyle` untuk tata letak khusus seperti posisi balon pesan. |
| Ruang, riwayat, dan status | Gunakan `Card`, `ListItemButton`, `PreferenceIcon`, `UserAvatar`, `StatusPill`, `EmptyState`, `LoadingContentGate` dan `Snackbar` sesuai fungsi. Bedakan ruang dengan teks dan ikon. Tampilkan siapa yang bisa membaca di dekat kolom pesan. |
| Draf dan nominal | Gunakan `AmountDisplay`, `CurrencyInputCard`, `AccountChipGrid` dan field formulir yang sesuai. Ambil pola dari `AiDraftEditorCard`, `QuickInputManualTab` dan `EditTransactionSheet`. Gunakan `DialogConfirm` untuk tindakan destruktif. |
| Grafik dan sumber | Ikuti `AnalyticsChartCard`, `CashflowTrendChart` dan `ChartAxisTicks` untuk tata letak dan label. Gunakan format rupiah serta tanggal yang sama dengan halaman asal. |

**Pemeriksaan visual tiap tahap.** Bandingkan layar baru dengan Akun, Quick Input, Budget, dan Analytics sesuai konteks. Uji lebar 320, 360, 390, 430, dan 1280 px, nama buku kas panjang, nominal besar, keyboard terbuka, area aman PWA, navigasi keyboard, dan pembaca layar. Pastikan pesan terakhir dan tombol konfirmasi tetap terlihat, tanpa overflow horizontal. Catat perbedaan yang perlu ditinjau sebelum menandai tahap selesai.

#### Tahap 1 — Akses, ruang, dan riwayat

- [x] Tambahkan akses **Tanya AI** di Akun & Pengaturan dan rute penuh `/chat`. Kelola pilihan ruang, riwayat, dan percakapan lewat navigasi halaman. Gunakan `useOverlayRoute()` untuk konfirmasi penghapusan. Uji tombol kembali, refresh, dan akses langsung.
- [x] Terapkan migrasi aditif `0016_live_chat.sql` untuk percakapan, pesan, urutan, hubungan balasan, dan batas baca anggota. Satu Room Keluarga per buku kas, beberapa chat pribadi per pengguna. Sinkronkan DBML dan ERD. Uji pembuatan room bersamaan serta anggota yang keluar dan bergabung kembali.
- [x] Bangun API riwayat dan pesan dengan `resolveHomeApiEntry`, Zod, `apiClient`, dan TanStack Query. Gunakan SSE untuk pemberitahuan perubahan, lalu ambil pesan yang diizinkan. Uji sinkronisasi setelah refresh, deduplikasi ID pesan, dan urutan.
- [x] Batasi cache chat pada memori dan identitas workspace. Keluarkan isi chat dari persistensi IndexedDB. Batalkan request dan bersihkan tampilan saat ganti buku kas, keluar, atau kehilangan akses. Terapkan masa simpan dan penghapusan riwayat.
- [x] Uji owner dan member pada dua sesi. Pastikan chat pribadi, pesan sebelum bergabung, kutipan, dan nominal tersamarkan terlindungi. Pertahankan akses terbatas selama uji internal sampai Tahap 2 lulus.

**Hasil lokal 24 Desember 2026.** `npm run db:migrate`, `npm run db:verify`, `npm run db:verify:chat`, `npm run db:verify:invitations`, `npm run lint:fix`, `npm run verify`, dan `npm run build` lulus. Chromium dengan dua sesi Google sintetis menguji kirim, balas, hapus, refresh, riwayat, privasi, akses anonim, pergantian buku kas, pencabutan keanggotaan, dan sign out. Snapshot IndexedDB tidak memuat isi chat. Uji 55 pesan panjang, paginasi, navigasi Tab, lebar 320–1280 px, dan tinggi viewport 410 px lulus setelah perbaikan tinggi area chat. Uji pembaca layar dan keyboard perangkat fisik masih terbuka.

**Revisi UI Tahap 1.** Tombol Tanya AI dipindahkan ke FAB pada halaman Akun. Frame 40 dan 41 menjadi acuan pilihan ruang dan Room Keluarga. Nama buku kas dan jumlah anggota memakai data aktual. Chat Pribadi dibuka sebagai percakapan baru. Server menyimpan percakapan dan pesan pertama dalam satu transaksi. Riwayat hanya memuat percakapan berisi pesan.

**Keputusan Tahap 1.** Pilihan ruang tampil setiap kali masuk melalui Akun. Chat Pribadi berfungsi sebagai catatan pribadi. Mode privasi menyembunyikan seluruh teks bebas dan menonaktifkan pengiriman karena nominal bisa ditulis dengan kata-kata. AI dan kuota masuk Tahap 2. Riwayat kedaluwarsa setelah 30 hari tanpa aktivitas. Fungsi pembersihan fisik lulus uji pada skema sementara. Penjadwalan produksi masih diperlukan.

#### Tahap 2 — AI baca dan diskusi

- [x] Gunakan Gemini di server untuk panduan aplikasi, pertanyaan buku kas, simulasi, dan diskusi. Terapkan batas topik dan keahlian di [rancangan Live Chat](livechat.md). Di Room Keluarga, hanya panggilan eksplisit (`@AI`, tombol **Tanya AI**, atau balasan ke Kasin AI) yang memicu model.
- [x] Gunakan fungsi baca ledger dan perhitungan server (`chatTools.ts`). Uji jawaban terhadap Home, Analytics, Budget, Planner, Cicilan dan Aset, termasuk cut-off, data kosong, transfer internal, dan periode yang berbeda.
- [x] Tambahkan kuota atomik per pengguna dan buku kas (`0017_live_chat_ai.sql`, `chatQuota.ts`), batas token, status sisa kuota, streaming SSE, tombol hentikan, dan retry. Gunakan angka uji coba di `livechat.md` sebagai konfigurasi awal. Uji klik ganda, dua anggota bersamaan, reset harian, dan kegagalan Gemini.
- [x] Pastikan pesan antaranggota tetap berjalan ketika kuota habis. Uji bahwa simulasi, jawaban AI, dan pesan “ya” tidak mengubah ledger.

**Hasil lokal 24 Desember 2026.** Migrasi `0017_live_chat_ai.sql`, `npm run db:verify`, `npm run db:verify:chat` (mencakup `chat.test.mjs` dan `chat-ai.test.mjs` dengan Gemini stream tiruan), `npm run db:verify:ledger`, `npm run db:verify:budget-analytics`, `npm run db:verify:debts`, `npm run db:verify:ai`, `npm run lint:fix`, `npm run verify`, dan `npm run build` lulus. Pengujian browser dengan sesi Google nyata / Gemini nyata untuk percakapan interaktif masih terbuka sebelum aktivasi `KASIN_CHAT_ENABLED=true`.

#### Tahap 3 — Transaksi lewat chat

- [x] Tambahkan penyimpanan draf berversi, audit, dan idempotensi. Hanya peminta dapat melihat dan mengonfirmasi draf. Uji draf kedaluwarsa, pembatalan, dan perubahan data oleh anggota lain.
- [x] Implementasikan tambah, cari, ubah, dan hapus transaksi dengan skema dan fungsi ledger yang sudah ada. Gunakan satu transaksi PostgreSQL untuk perubahan ledger dan status tindakan. Tampilkan pratinjau baru jika dampak berubah.
- [x] Uji pemilihan BCA dan Tunai, koreksi nominal, transaksi terkait, saldo awal, konfirmasi ganda, dan koneksi putus setelah commit. Verifikasi saldo, riwayat, dan sinkronisasi dua sesi dengan `npm run db:verify:ledger` dan `npm run db:verify:ai`.

**Hasil lokal 26 Desember 2026.** Migrasi `0019_live_chat_actions.sql` (`chat_actions`, `chat_action_audits`, pembersihan draf pada `expire_chat_history()`), `npm run db:migrate`, `npm run db:verify`, `npm run db:verify:chat` (mencakup `chat.test.mjs`, `chat-ai.test.mjs`, dan `chat-actions.test.mjs`), `npm run db:verify:ledger`, `npm run db:verify:ai`, `npm run lint:fix`, `npm run verify`, dan `npm run build` lulus. Pengujian browser interaktif dengan sesi Google nyata dan Gemini nyata masih terbuka sebelum aktivasi `KASIN_CHAT_ENABLED=true` di produksi.

#### Tahap 4 — Data terbaru dan pencarian web

- [ ] Verifikasi akses, cakupan, dan waktu pembaruan BI, BPS, JDIH/DJP, harga emas, dan data pasar. Aktifkan sumber per kebutuhan setelah uji data. Evaluasi MCP pasar dan dukungan Google Search pada model yang digunakan.
- [ ] Tambahkan fallback web untuk data yang kurang atau kedaluwarsa. Batasi kueri pada parameter publik. Tampilkan waktu data, tautan sumber, dan status verifikasi. Aktifkan keahlian pajak setelah uji masa berlaku aturan.
- [ ] Uji sisi beli/jual kurs, pecahan emas, buyback, tren, sumber bertentangan, data kosong, dan kegagalan pencarian. Periksa payload agar tidak membawa percakapan atau catatan keluarga.

#### Tahap 5 — Budget dan planner

- [ ] Terapkan konfigurasi budget periode aktif dengan pratinjau sebelum dan sesudah. Pertahankan kategori lain dan validasi minimum cicilan otomatis.
- [ ] Tambahkan buat, ubah, arsipkan, dan setor planner. Uji rekening tujuan saving, saldo, progres, dan transaksi terkait. Jalankan `npm run db:verify:budget-analytics` dan `npm run db:verify:ledger`.

#### Tahap 6 — Cicilan dan aset

- [ ] Tambahkan pengelolaan cicilan, pencatatan pembayaran, rekening, dan transfer internal. Tampilkan siklus, rekening, nominal aktual, dan dampak saldo. Gunakan label **Catat pembayaran** dan **Catat transfer**.
- [ ] Uji pembayaran ganda, saldo tidak cukup, arsip rekening terakhir, perubahan saldo awal, serta rollback. Jalankan `npm run db:verify:debts` dan `npm run db:verify:ledger`.

#### Tahap 7 — Rilis dan evaluasi

- [ ] Jalankan seluruh kriteria penerimaan di [livechat.md](livechat.md), pengujian lintas tab, pergantian buku kas, privasi, dan regresi fitur AI yang sudah ada. Periksa biaya, waktu respons, dan tingkat koreksi draf.
- [ ] Verifikasi migrasi dan deployment produksi sesuai alur CI/CD. Aktifkan kemampuan yang sudah lulus uji secara bertahap. Catat versi rilis, hasil verifikasi, dan masalah terbuka.
- [ ] Jadwalkan `npm run db:chat:expire -- --remote` setiap hari dan verifikasi pembersihan riwayat. Aktifkan `KASIN_CHAT_ENABLED=true` setelah migrasi dan pemeriksaan akses. Uji pembaca layar, keyboard perangkat fisik, dan pemulihan SSE setelah koneksi terputus.
- [ ] Evaluasi kuota dan kebutuhan keluarga berdasarkan penggunaan aktual sebelum memperluas sumber data atau kanal.

#### Cara memperbarui progres

Pada setiap tahap, ubah status tabel menjadi **Berjalan**, **Terblokir**, atau **Selesai**. Tandai checklist setelah pemeriksaan berhasil. Catat tanggal, hasil uji, perbedaan UI, dan pekerjaan tersisa di bawah tahap terkait. Perbarui jumlah tahap selesai di ringkasan. Pisahkan hasil lokal dari status rilis produksi.

Untuk perubahan kode jalankan `npm run verify` dan `npm run build` untuk routing/RSC. Untuk migrasi jalankan `npm run db:migrate`, `npm run db:verify`, dan uji domain yang terdampak. Pastikan migrasi aditif dan kompatibel dengan versi aplikasi sebelumnya karena deploy dan migrasi dapat berjalan paralel.

### Post-MVP — Maintenance & Optimization

- [ ] Finalisasi optimasi loading dan navigasi antar halaman, termasuk prefetch Analytics, Budget dan Asset.
- [ ] Validasi invalidasi cache, pembatalan request, pull-to-refresh, dan sign out.
- [ ] Validasi optimasi query dashboard, budget dan notifikasi.
- [ ] Jalankan build dan uji regresi browser setelah optimasi selesai.

Lint dan TypeScript lulus pada pemeriksaan working tree 22 Desember 2026. Perubahan optimasi masih dalam pengerjaan.

### Post-MVP — CI/CD Migrasi Database (24 Desember 2026)

- [x] Tambahkan GitHub Actions `.github/workflows/db-migrate.yml` yang berjalan otomatis pada setiap push ke `main` yang mengubah `database/migrations/**`: `database/manage.mjs migrate --remote` (idempotent) → `verify --remote` → `reconcile --remote`. Tidak ada lagi migrasi manual saat merilis skema baru.
- [x] `workflow_dispatch` tersedia untuk menjalankan ulang migrasi/verifikasi secara manual, termasuk mode verify-only.
- [x] Setup sekali di luar repo selesai: secret `DATABASE_DIRECT_URL` pada GitHub Environment `production` dan run pertama lulus (semua migrasi sudah ter-applied, verify dan reconcile sukses).
- [x] Evaluasi gating deploy: sempat mencoba memicu Vercel Deploy Hook dari workflow setelah migrasi, tetapi Ignored Build Step Vercel turut me-skip build dari hook dan jalur `vercel deploy --prebuilt` menambah ±2–3 menit. Diputuskan mempertahankan auto-deploy Git bawaan; migrasi dan deploy berjalan paralel, sehingga migrasi wajib backward-compatible (additive).

### Post-MVP — AI Saran Dashboard (implementasi lokal selesai, 23 Desember 2026)

**Tujuan:** Banner Home memberikan satu saran singkat, relevan, dan dapat ditindaklanjuti berdasarkan transaksi, cashflow, budget, dan target Saving buku kas aktif. Saran mengikuti periode Hari, Minggu, Bulan, atau Tahun yang dipilih. Tampilan mempertahankan komponen `AiCalloutBanner` dan tema Kasin.ID.

**Kondisi saat ini:** Saran Home diambil dari endpoint AI Dashboard terpisah. Migrasi `0014_dashboard_insights.sql` memperluas cache `ai_insights` dan menambahkan pencatatan upaya generasi. Gemini menentukan kandidat dan variasi kalimat yang sudah dihitung di server, sehingga hasil tetap berdasarkan fakta ledger. Saran lokal tersedia saat menunggu Gemini, gagal, atau mencapai cooldown/kuota. Migrasi lokal telah diterapkan; migrasi dan deployment produksi masih diperlukan.

#### 1. Agregasi dan prioritas saran

- [x] Hitung pemasukan, pengeluaran, net cashflow, jumlah transaksi, dan pengeluaran per kategori/subkategori dari ledger di server. Gunakan batas periode household yang sama dengan Home dan Analytics, termasuk cut-off bulanan dan zona waktu.
- [x] Bandingkan pengeluaran dengan periode sebelumnya yang setara panjang waktu berjalan. Jika pembanding nol, gunakan keterangan nominal atau aktivitas baru tanpa persentase kenaikan.
- [x] Ambil realisasi dan limit budget, sisa hari periode bulanan, serta realisasi Saving dan target yang memang dikonfigurasi. Bedakan periode cashflow terpilih dari konteks budget bulanan. Transfer antar rekening dikecualikan dari pengeluaran; transfer Saving dihitung sesuai aturan budget.
- [x] Bentuk kandidat saran berdasarkan fakta terukur. Prioritas awal meliputi defisit, budget terlampaui atau mendekati batas (misalnya 80%), kenaikan pengeluaran berulang yang material, kekurangan target Saving, lalu apresiasi surplus. Ambang materialitas dapat dikalibrasi dari data uji. Bila data belum cukup, sarankan pencatatan transaksi.
- [x] Hitung semua angka dan batas penghematan di server. Saran penghematan hanya memakai pengeluaran yang relevan dan dapat dikurangi. Target Saving dinyatakan sebagai target, bukan prediksi pasti.

#### 2. Gemini dan kontrak API

- [x] Gunakan kembali client/model Gemini yang sudah dikonfigurasi. Buat generator khusus saran Dashboard dengan input agregat minimum, tanpa nama pengguna, identitas rekening, struk, catatan transaksi, atau informasi pribadi yang tidak diperlukan.
- [x] Minta Gemini memilih kandidat paling relevan dan satu dari dua variasi kalimat Bahasa Indonesia. Structured output memuat ID kandidat dan pilihan wording. Validasi pilihan dengan Zod, dan render nominal dari fakta server menggunakan formatter Rupiah. Respons tidak valid menggunakan kandidat lokal berprioritas tertinggi.
- [x] Tambahkan GET dan POST `/api/v1/ai/dashboard-insight`. GET menyediakan saran tersimpan atau fallback dari data terbaru. POST membuat/memperbarui saran dari periode yang diizinkan setelah autentikasi dan verifikasi membership server. Client mengirim periode saja. Respons mencakup saran, engine, periode, waktu generasi, status kesegaran, dan tujuan navigasi yang ditentukan server.
- [x] Gunakan label AI Saran hanya untuk hasil Gemini yang valid; label Saran untuk fallback. Kegagalan Gemini tidak menyebabkan Home gagal. Pertahankan alur refresh dan notifikasi insight manual Analytics, sementara pembaruan banner otomatis tidak menambah notifikasi.

#### 3. Cache, biaya dan konsistensi

- [x] Reuse `ai_insights` dengan kunci household dan periode aktual (awal periode sesuai kalender/cut-off household). Tambahkan metadata fingerprint input, versi prompt dan koordinasi generasi melalui migrasi bila diperlukan. Perhitungan fingerprint hanya memakai fakta yang memengaruhi saran agar perubahan status baca notifikasi atau perubahan cache tidak memicu AI.
- [x] Kebijakan awal: pakai hasil tersimpan selama input relevan sama; perbarui jika fakta material berubah atau periode berganti. Batasi generasi otomatis untuk periode yang sama paling sering sekali per jam, dengan batas total awal delapan panggilan per household per hari. Saran lokal dari data terbaru dipakai selama cooldown atau kuota habis jika saran tersimpan sudah tidak sesuai.
- [x] Terapkan klaim generasi atomik dengan cooldown satu jam untuk mencegah request bersamaan dari beberapa perangkat/anggota memanggil Gemini berulang kali. Lepaskan koneksi/transaksi database sebelum menunggu provider; cek fingerprint sebelum menyimpan hasil agar respons lama tidak menimpa fakta baru. Terapkan backoff untuk timeout atau kuota provider.
- [x] Gunakan invalidasi TanStack Query dan sinkronisasi household yang sudah ada ketika transaksi, budget, Saving, atau cut-off berubah, termasuk koreksi dan penghapusan transaksi dari perangkat anggota. Cegah loop generasi dari trigger sinkronisasi pada penyimpanan `ai_insights`.

#### 4. Integrasi Dashboard

- [x] Tambahkan service dan query hook dengan cache key workspace + periode. Ambil saran secara independen dari query summary Home, lalu minta generasi background ketika cache perlu pembaruan. Gunakan saran lokal saat menunggu; cache hasil valid dapat dipakai kembali saat navigasi dan refresh.
- [x] Tampilkan satu banner sesuai referensi dengan badge AI Saran, ikon Sparkles, dan satu saran terukur. Gunakan theme tokens dan komponen yang ada. Tautkan ke Analytics dengan periode aktif, atau Budget/Saving bila saran membahas target terkait.
- [x] Dalam mode privasi nominal, render versi saran tanpa angka sensitif atau sembunyikan nominal berdasarkan fakta terstruktur. Pastikan scope cache terisolasi dan saran dari periode atau buku kas lama tidak muncul saat pindah pilihan. Demo memakai data mock terukur tanpa panggilan Gemini.
- [x] Contoh ilustratif (angka berasal dari fixture pengujian): “Makan & Minuman naik 33% dibanding minggu sebelumnya. Usahakan hemat Rp 250.000 untuk mendekati target Saving Rp 4.000.000 bulan ini.” Angka tersebut hanya muncul bila fakta dan target yang sesuai tersedia di buku kas.

#### 5. Kriteria penerimaan dan verifikasi

- [x] Saran berubah secara masuk akal setelah transaksi, budget, atau target Saving diperbarui, mengikuti periode serta cut-off aktif.
- [x] Uji defisit, surplus, budget nol, budget melebihi limit, pembanding nol, transfer, data kosong, serta respons Gemini yang keliru, gagal, atau timeout.
- [x] Uji owner/member, pergantian household/periode, cache hit, cooldown, batas harian, dua request bersamaan, hasil lama, dan mode privasi. Pastikan Home tetap dapat digunakan ketika AI sedang memproses dan tidak ada notifikasi berulang.
- [x] Uji database dengan Gemini tiruan serta satu smoke test provider nyata memakai data sintetis. Jalankan `npm run lint:fix`, `npm run verify`, `npm run db:verify:ai`, `npm run db:verify:budget-analytics`, `npm run build`, lalu uji browser mobile.

**Hasil verifikasi:** `npm run lint:fix`, `npm run verify`, `npm run db:verify:ai`, `npm run db:verify:budget-analytics`, dan `npm run build` lulus. Gemini asli dengan fixture sintetis berhasil menghasilkan pilihan saran yang valid. Uji browser Chrome pada lebar 390 px dengan sesi sintetis memverifikasi badge AI Saran, privasi nominal, sinkronisasi transaksi menjadi saran lokal terbaru, refresh, dan perpindahan periode. Guest ditolak dan owner/member memperoleh saran household yang sama; household lain terisolasi. Satu percobaan browser ulang mencapai timeout menunggu badge AI, lalu pengulangan terdiagnostik berhasil. Tidak ada data keuangan pengguna yang dipakai untuk QA provider nyata.

- [ ] Terapkan migrasi 0014 dan deployment build terbaru ke lingkungan produksi ketika siap.

### Final QA MVP — 22 Desember 2026 (catatan pengujian lokal)

Pengujian lokal memakai build produksi Next.js, Chromium, sesi Google sintetis owner/member pada satu buku kas, dan satu owner pada buku kas terpisah. Data uji dibuat dalam skema PostgreSQL sementara dengan migrasi 0001–0011. Skema dihapus setelah setiap pengujian. Audio, gambar struk, dan PDF mutasi dibuat khusus untuk QA.

| Area | Hasil | Bukti |
|---|---|---|
| Static verification | Lulus | `npm run lint:fix`, `npm run verify`, `npm run build` |
| PostgreSQL | Lulus | `npm run db:verify` dan `node --env-file-if-exists=.env.local --test database/*.test.mjs` menghasilkan 10/10 pengujian lulus. Meliputi provisioning, onboarding, ledger, budget, planner, analytics, cicilan, AI batch, notifikasi, dan undangan dengan provider tiruan. |
| Owner dan member | Lulus (sesi sintetis) | Guest ditolak 401. Member dapat menambah transaksi dan membaca buku kas bersama. Perubahan detail buku kas dan akses daftar undangan ditolak 403 bagi member. Akses transaksi buku kas lain ditolak 404. |
| Konsistensi transaksi | Lulus | Pengeluaran member Rp25.000 menghasilkan saldo Rp975.000 dari Rp1.000.000. Buku kas kedua tetap Rp1.000.000. Pemasukan, pengeluaran, dan net cashflow Home sama dengan Analytics. Input manual tambahan Rp30.000 via FAB muncul kembali setelah refresh dan di riwayat owner. |
| Budget, planner dan cicilan | Lulus (integrasi database) | Batas periode, alokasi, penyetoran, pembayaran atomik, realisasi budget dan isolasi buku kas diperiksa oleh regresi domain. |
| Pengaturan owner | Lulus | Perkiraan pendapatan Rp2.500.000, Rp0 dan kosong disimpan berturut-turut melalui form dan diverifikasi melalui API. |
| Gemini Voice | Lulus (API nyata) | Audio Bahasa Indonesia buatan menghasilkan satu pengeluaran Rp30.000. |
| Gemini OCR struk | Lulus (API nyata) | Gambar struk dua item menghasilkan satu pengeluaran Rp70.000. |
| Gemini mutasi PDF | Lulus (API dan browser nyata) | Dua baris debit Rp50.000 dan kredit Rp200.000 diekstrak tanpa saldo awal/akhir. Upload dari Quick Input member membuka AI Review dan menyimpan dua transaksi ke PostgreSQL. |
| Export | Lulus | Unduhan PDF dan CSV, CSV periode historis yang hanya memuat transaksi periode terpilih, serta salin ringkasan WhatsApp ke clipboard diverifikasi pada browser. |
| Responsivitas | Lulus (pemeriksaan otomatis) | Home, Analytics, Budget, Asset, Riwayat, Notifikasi, dan Akun dibuka oleh kedua role pada lebar 360, 390, 430, dan 1280 px. Tidak ditemukan overflow horizontal dokumen atau page error pada skenario tersebut. |
| PWA | Lulus sebagian | Manifest standalone dan kedua ikon tersedia. Banner offline muncul saat koneksi terputus dan hilang saat tersambung kembali. Instalasi dan peluncuran pada perangkat fisik masih terbuka. Ledger membutuhkan koneksi internet. |
| Aksesibilitas | Lulus sebagian | Kontrol nominal, select dan toggle export memiliki nama aksesibel. Select cut-off dan nominal diverifikasi dengan locator berdasarkan role dan nama. Audit menyeluruh kontras, navigasi keyboard dan pembaca layar pada perangkat nyata masih terbuka. |

Perbaikan QA yang sudah diterapkan dan diverifikasi:

- Input perkiraan pendapatan sebelumnya mengubah nilai string menjadi angka, sehingga tidak sesuai schema form. Gunakan input teks dengan keyboard numerik agar nilai kosong dan Rp0 dapat dibedakan.
- Tambahkan nama aksesibel pada input nominal, select dengan label statis/tersembunyi, serta toggle ekspor.
- Sesuaikan pesan offline dengan kebutuhan koneksi ledger PostgreSQL.
- CSV mengikuti batas awal, akhir eksklusif, dan waktu pengambilan data laporan Analytics dari server, termasuk periode historis dan cut-off keluarga. Ekspor menunggu query yang diperlukan dan melaporkan kegagalan clipboard. Regresi batas waktu ditambahkan ke pengujian Budget/Analytics.

Checklist historis sebelum deployment (rincian bukti per skenario belum diperbarui saat milestone dikonfirmasi selesai):

1. [ ] Uji penerimaan menggunakan akun Google owner dan member nyata pada build terbaru, termasuk login ulang, kolaborasi, dan pengaturan privasi.
2. [ ] Uji penerimaan pada perangkat Android/iOS untuk instalasi PWA, izin mikrofon/kamera, serta keyboard dan pembaca layar. Pengujian Gemini lokal telah memakai media sintetis yang dikirim ke provider asli.
3. [ ] Siapkan production environment, PostgreSQL, migrasi, URL publik HTTPS, callback Google, dan secret produksi sesuai rencana deployment.
4. [ ] Verifikasi pengiriman Resend nyata dan penjadwalan worker undangan.
5. [ ] Deployment dan smoke test production.

### Hasil pengerjaan 22 Desember 2026

- Pengujian manual pengguna pada 21 Desember membuktikan penerimaan tautan undangan melalui Google asli dan akses anggota tanpa onboarding. Login ulang membuka onboarding karena default lama masih menunjuk buku kas pribadi yang belum selesai.
- Keputusan produk: penerima undangan (pengguna baru maupun lama) memakai household anggota sebagai default. Akun tetap dapat mempunyai household owner. Akun & Pengaturan menampilkan Ganti buku kas; anggota tanpa buku kas pribadi dapat membuatnya secara eksplisit. Pilihan buku kas hanya berlaku di sesi aktif, termasuk saat refresh. Login biasa kembali ke household default. Saat buku kas pribadi masih berupa draf, pemilihan owner membuka onboarding dan pengguna dapat kembali ke buku kas anggota.
- Migrasi 0011 memperbaiki default household pengguna yang sudah menerima undangan. PostgreSQL lokal memperbarui satu akun terdampak. Pemilihan membership diverifikasi di server; pembuatan buku kas pribadi yang bersamaan menghasilkan satu household. Seluruh migrasi 0001–0011, sepuluh pengujian database domain, lint, typecheck dan build lulus. Chromium mobile dengan sesi Google sintetis akun uji membuktikan default anggota, pemilihan owner, onboarding, refresh pemilihan owner, kembali ke anggota dan sesi aktif yang benar.
- Pada saat pengujian lokal, pengiriman melalui tautan manual sudah terbukti berhasil. Penyelesaian milestone kolaborasi keluarga kemudian dikonfirmasi pengguna.

### Redesign Notification Center 21 Desember 2026

- Notification Center menampilkan maksimal 10 aktivitas dalam 30 hari terakhir, dengan pengingat cicilan aktif dan budget yang mencapai batas pada bagian Perlu perhatian. Aktivitas transaksi anggota lain dikelompokkan per pengguna dan hari. Transaksi sendiri tidak lagi menghasilkan notifikasi baru; catatan notifikasi transaksi lama tetap dapat dibuka dari riwayat.
- Riwayat menggunakan SearchInput dengan debounce, filter kategori dan bottom sheet tanggal/status baca sesuai pola Riwayat Transaksi. PostgreSQL menjalankan pencarian dan cursor pagination 20 item per halaman, termasuk rentang tahun sebelumnya.
- Pengaturan Notifikasi dapat dibuka dari Akun & Pengaturan atau ikon settings di Notification Center. Preferensi H-3, peringatan budget, aktivitas anggota keluarga dan ringkasan mingguan disimpan per pengguna. Migrasi 0008 sudah diterapkan pada PostgreSQL lokal.
- Verifikasi: uji database domain dan `db:verify:notifications` lulus, termasuk deduplikasi aktivitas, status baca, batas budget, isolasi, riwayat lama dan cursor dengan timestamp identik. Uji Chromium mobile dengan sesi Google sintetis mencakup kartu prioritas, pencarian, filter, tiga halaman riwayat, tandai semua dibaca dan preferensi.

### Hasil pengerjaan 21 Desember 2026

- Halaman Akun & Pengaturan, avatar pada AppBar empat tab, dan halaman katalog kategori telah mengikuti rancangan FigCraft.
- Notifikasi PostgreSQL tersedia untuk sesi Google. Aktivitas transaksi, pengingat cicilan H-3, ringkasan mingguan berdasarkan agregat ledger, serta insight yang diminta melalui Gemini masuk daftar pengguna. Home dan Notifikasi membentuk pengingat ketika dibuka. Status baca dan preferensi bersifat per pengguna; identitas tetap mencegah duplikasi saat refresh.
- Pemilik dapat mengubah nama buku kas, perkiraan pendapatan, dan cut-off tanggal 1–31. Cut-off baru langsung mengubah rentang laporan dan Budget Bulanan, dan semua query ledger terkait diinvalidasi setelah penyimpanan.
- Pemilik dapat membuat undangan melalui Akun & Pengaturan → Undangan keluarga. Tautan bertanda tangan mengikat ID dan versi; login Google memeriksa email penerima serta membuat membership dalam transaksi provisioning. Pengguna baru langsung memperoleh buku kas undangan; keputusan 22 Desember menjadikan buku kas undangan sebagai default juga untuk pengguna lama.
- Migrasi `0007_invitation_delivery_started_at.sql` diterapkan. Worker Resend menggunakan klaim sementara dan idempotency key. Pengujian memakai provider tiruan; email nyata memerlukan `RESEND_API_KEY`, `INVITATION_FROM_EMAIL`, URL publik aplikasi, serta penjadwalan worker. Uji penerimaan dengan callback OAuth asli masih terbuka.

Verifikasi 21 Desember lulus untuk `npm run verify`, `npm run build`, `db:verify`, seluruh uji database domain termasuk `db:verify:invitations`, dan Chromium mobile dengan sesi Google sintetis. Browser memeriksa badge dan status baca notifikasi, isolasi, perubahan nama buku kas, navigasi Analytics dan Riwayat, antrean undangan, serta persiapan autentikasi tautan undangan.

### Review 19 Desember 2026

Login Google, progres wizard enam langkah, finalisasi buku kas, dan layar Selesai sudah terhubung. Home memakai dashboard asli dan mengambil ringkasan buku kas dari PostgreSQL melalui `/api/v1/dashboard/summary`. Saldo awal onboarding masuk satu kali ke Total Pemasukan pada bulan pencatatan. Undangan baru masuk antrean.

Status selesai pada Phase 1–5 mencakup UI dan alur demo. Integrasi Google dan PostgreSQL masih perlu diverifikasi per fitur. `npm run verify` lulus dengan satu peringatan lama untuk `shortDebtLabel` di `BudgetMonthlyPanel.tsx`. Review navigasi dilakukan lewat kode. Uji browser dengan akun Google masih terbuka.

| Prioritas | Temuan | Dampak |
|---|---|---|
| P0 | [Layout aplikasi](src/app/(app)/layout.tsx) hanya menerima `demo`. [Resolver sesi](src/lib/appEntry.ts) menghasilkan `home` dan `/home` untuk akun Google yang sudah selesai onboarding. | Analytics, Budget, Asset, riwayat, detail transaksi, notifikasi, dan review AI mengarahkan pengguna kembali ke Home. |
| P0 | [Layanan transaksi](src/services/transaction.service.ts) dan layanan domain lain masih memilih mock lewat konfigurasi global. FAB dapat dibuka langsung dari Home. | Dalam mode mock, pengguna Google berisiko melihat aset contoh atau menerima konfirmasi simpan untuk transaksi yang hanya ada di memori. |
| P1 | [Dashboard](src/components/organisms/dashboard/DashboardView.tsx) menyimpan pilihan privasi Google di state lokal. Persentase surplus bernilai nol saat pemasukan nol. | Nominal bisa muncul lagi setelah refresh. Pengeluaran tanpa pemasukan dapat menampilkan “Defisit +0%”. |

### Rencana 20 Desember 2026

**Target utama** — Pengguna Google yang sudah selesai onboarding dapat berpindah halaman dan kembali ke Home. Setiap halaman menampilkan data buku kas aktif atau status ketersediaan yang jelas.

1. [x] **P0 · Perbaiki akses halaman.** Izinkan hasil resolver `home` dan `demo` di layout. Pertahankan tujuan Login, wizard, menunggu owner, dan pemulihan untuk status lain. Verifikasi akses langsung dan perpindahan tab.
2. [x] **P0 · Pisahkan data Google dan demo dalam perubahan yang sama.** Batasi mock ke sesi demo. Periksa keanggotaan di server dan sertakan identitas buku kas pada cache. Untuk fitur yang belum punya API, tampilkan status belum tersedia dan cegah aksi simpan semu, termasuk FAB. Bedakan kondisi ini dari data kosong atau gagal dimuat.
3. [x] **P1 · Hubungkan data secara bertahap.** Mulai dari daftar Asset, riwayat dan detail transaksi, lalu input manual FAB. Setelah itu hubungkan Budget dan Analytics. Gunakan periode dan aturan saldo awal yang sama dengan Home untuk ringkasan bulanan. Uji tiap tahap sebelum lanjut.
4. [ ] **P1 · Rapikan Home.** Simpan preferensi privasi, tampilkan label defisit tanpa persentase saat pemasukan nol, dan cek hasil perubahan saldo awal di browser. Selaraskan node Figcraft 6468 dengan keputusan Total Pemasukan dan Net Cashflow.

**Uji penerimaan P0**

| Skenario | Hasil yang diharapkan |
|---|---|
| Google selesai onboarding, buka Home → Analytics → Budget → Asset → Home | URL, tab aktif, dan isi halaman sesuai. Refresh, tombol kembali, serta tautan langsung mempertahankan tujuan yang benar. |
| Ketuk kartu cashflow, kategori, Lihat Semua, satu transaksi, lonceng, dan akses review AI | Tujuan terbuka sesuai tautan, termasuk parameter tab atau periode. |
| Buka FAB dari Home | Daftar aset sesuai buku kas. Konfirmasi sukses hanya muncul setelah transaksi tersimpan dan terlihat lagi setelah refresh. |
| Tanpa sesi, owner belum selesai, member menunggu, atau pembacaan sesi gagal | Masing-masing mengikuti resolver tanpa putaran redirect. |
| Bandingkan demo dan dua buku kas Google | Data demo hanya muncul pada demo. Saldo, transaksi, dan cache terpisah per buku kas. |

Jalankan `npm run verify` dan `npm run build` setelah perubahan routing. Catat hasil uji browser per skenario. Pekerjaan lanjutan mencakup worker email undangan, retry pengiriman, dan penerimaan undangan.

### Hasil validasi integrasi backend 20 Desember 2026

PostgreSQL lokal sehat. Pengujian browser Chromium menggunakan viewport 390 × 844, dua buku kas uji siap pakai, satu owner dengan onboarding belum selesai, member yang menunggu owner, sesi Google sintetis, sesi demo, dan satu sesi tanpa login. Data uji berada pada skema PostgreSQL sementara yang dihapus setelah pengujian.

| Pemeriksaan | Hasil |
|---|---|
| `npm run verify` dan `npm run build` | Lulus tanpa peringatan lint setelah dua import yang tidak digunakan dihapus. |
| `db:verify`, `db:verify:auth`, `db:verify:onboarding` | Lulus. Constraint, provisioning, progres dan finalisasi onboarding diverifikasi. |
| `db:verify:ledger` | Lulus. CRUD aset, pengeluaran, pemasukan, transfer, koreksi saldo awal, serta isolasi household diverifikasi. |
| `db:verify:budget-analytics` | Lulus. Budget, Planner, Analytics dan Home memakai periode serta perhitungan saldo awal yang konsisten. |
| Home → Analytics → Budget → Asset → Home | Lulus. URL, tab aktif dan refresh diverifikasi. |
| Tautan Home dan tombol kembali | Lulus. Kartu cashflow, kategori Operasional, Lihat Semua, baris transaksi dan lonceng membuka tujuan yang sesuai, termasuk parameter periode dan kategori. Tombol kembali membuka Home. |
| Riwayat, detail transaksi, notifikasi, review AI | Lulus akses langsung. Notifikasi dan review AI menampilkan status belum tersedia. |
| FAB manual dan privasi Home | Lulus. Pengeluaran Rp25.000 mengurangi saldo Rp950.000 menjadi Rp925.000 setelah refresh. Home menampilkan pemasukan Rp950.000, pengeluaran Rp25.000, dan net cashflow Rp925.000. Pilihan privasi tersimpan. Voice menampilkan status belum tersedia. |
| Isolasi dan otorisasi | Lulus. Buku kas kedua tetap Rp950.000, akses transaksi lintas household ditolak dengan 404, guest mendapat 401, draft serta demo mendapat 403 pada API ledger. |
| Redirect guest, owner belum selesai onboarding, dan member menunggu | Lulus. Masing-masing menuju Login, wizard, dan layar buku kas belum siap. API ledger member yang menunggu mengembalikan 403. |

Circular import antara `ThemeRegistry`, `SnackbarProvider`, dan `Snackbar` menyebabkan error `sizeTokens` di browser. Import token langsung dari `theme/tokens` memperbaikinya dan uji ulang lulus tanpa page error.

Callback OAuth Google asli sudah diverifikasi pada tahap Login Google. Pengujian kali ini memakai sesi sintetis sehingga login ulang dengan akun Google asli serta simulasi kegagalan pembacaan sesi di browser masih menjadi bagian uji penerimaan lanjutan. Penyesuaian Figcraft node 6468 juga masih terbuka.

### Hasil integrasi Hutang & Cicilan 20 Desember 2026

Pengguna Google dapat membuka tab Hutang & Cicilan, menambahkan jadwal dengan tenor terbayar yang opsional, melihat sisa angsuran, rasio cicilan dan jatuh tempo, serta mencatat pembayaran menggunakan rekening aktif. API `/api/v1/debts` dan `/api/v1/debts/[id]/pay` memeriksa household pada sesi. Arsip pembayaran tetap dapat dibuka melalui Riwayat Transaksi.

- Pembayaran penuh mengurangi saldo, memperbarui tenor dan status lunas, serta membuat transaksi dan catatan `debt_payments` dalam satu commit. Migrasi `0004_debt_payment_period.sql` mengikat pembayaran ke `household_periods`. Kombinasi cicilan dan periode unik. API meminta identitas awal periode untuk menolak pengiriman ulang dari formulir yang sudah kedaluwarsa. Pembayaran lama tanpa periode mempertahankan kunci siklus sebelumnya.
- Cashflow mencatat tanggal pembayaran aktual. Realisasi kategori Cicilan di Home dan Budget mengikuti periode yang dipilih, termasuk pembayaran di muka ke periode berikutnya. Analytics menggunakan periode aktif pada tanggal laporan, meskipun periode mendatang sudah dibuat.
- Auto-sync menjadi batas minimal budget Cicilan berdasarkan angsuran otomatis aktif dan pembayaran yang dialokasikan ke periode tersebut. Limit yang sudah diatur pengguna dipertahankan jika lebih besar. Pembayaran yang sudah termasuk batas otomatis dihitung sekali. Rasio cicilan memakai pemasukan aktual pada periode yang sama, tanpa saldo awal aset.
- Pembayaran cicilan terikat pada progres utang. Aksi edit dan hapus dari detail transaksi dibatasi agar saldo, pembayaran dan tenor tetap konsisten. Alur koreksi pembayaran khusus masih menjadi pekerjaan lanjutan.

| Verifikasi | Hasil |
|---|---|
| `npm run db:migrate` dan penerapan ulang | Lulus. Migrasi 0004 sudah diterapkan pada PostgreSQL lokal. |
| `npm run db:verify:debts` | Lulus. Pembayaran paralel duplikat ditolak, saldo tidak cukup tidak mengubah ledger, periode mendatang dan pelunasan diverifikasi, akses lintas household ditolak. |
| Uji regresi `db:verify`, `db:verify:auth`, `db:verify:onboarding`, `db:verify:ledger`, `db:verify:budget-analytics` | Lulus. |
| Uji browser mobile dengan sesi Google sintetis | Lulus. Jadwal bertahan setelah refresh. Dua pembayaran Rp100.000 menurunkan saldo Rp950.000 menjadi Rp750.000. Cashflow mencatat Rp200.000 dan realisasi budget periode berjalan Rp100.000. Detail pembayaran, otorisasi API dan isolasi buku kas diverifikasi. |
| `npm run verify` dan `npm run build` | Lulus. |

Tahap berikutnya adalah integrasi Gemini Voice, Scan OCR, review dan penyimpanan transaksi AI.

### Penyesuaian form Hutang & Cicilan

- Form menggunakan pilihan Bank, Paylater, Credit Card, KTA, dan Other dari sumber yang sama dengan sub-kategori Cicilan pada input manual. Pembayaran baru mencatat sub-kategori sesuai pilihan tersebut. Kategori KPR lama ditampilkan sebagai Bank dan Kendaraan lama sebagai Other, sehingga jadwal lama tetap dapat dibuka. Migrasi `0005_debt_categories.sql` menambah tiga nilai enum tanpa mengubah data historis.
- Tanggal jatuh tempo memakai field angka tersendiri dengan validasi 1–31. Tanggal pada bulan yang lebih pendek mengikuti hari terakhir bulan tersebut.
- Tombol Edit pada setiap jadwal membuka form terisi. Perubahan nama, kategori, nominal, tenor, rekening utama, jatuh tempo, dan auto-sync disimpan melalui `PUT /api/v1/debts/[id]`. Tenor yang telah tercatat melalui pembayaran dipertahankan, sedangkan sisa angsuran dihitung ulang jika ketentuan cicilan berubah.
- Tombol Hapus dengan konfirmasi mengarsipkan jadwal melalui `DELETE /api/v1/debts/[id]`. Jadwal hilang dari daftar dan kewajiban mendatang, sementara pembayaran, saldo rekening, serta realisasi budget yang sudah tercatat tetap terjaga.
- Migrasi lokal, `db:verify:debts`, seluruh uji regresi database, lint, typecheck, build, dan uji browser mobile dengan sesi Google sintetis lulus. Browser mencakup edit sebelum dan sesudah bayar, pembatalan konfirmasi hapus, pengarsipan, refresh, dan pemeriksaan transaksi historis.

### Rencana refactor komponen interaktif MUI

**Status** — Implementasi selesai. Seluruh 35 penggunaan langsung `ButtonBase` pada 24 komponen telah dimigrasikan. `AiFab` juga menggunakan MUI `Fab`. Konfigurasi variant terpusat di `src/theme/interactiveComponents.ts`, dengan `ChoiceChip`, `AccountBadge`, dan `AccountColorSwatch` sebagai komponen reusable.

| Tahap | Komponen | Pendekatan | Penggunaan |
|---|---|---|---:|
| 1 | `src/theme/components.ts` | Gunakan override `MuiButton`, `MuiChip`, `MuiTabs`, `MuiTab`, `MuiIconButton` yang sudah ada. Tambahkan variant terlingkup serta konfigurasi `MuiFab`, `MuiListItemButton` atau `MuiBottomNavigation` sesuai kebutuhan. | — |
| 2 | `AccountChipGrid`, `AmountPresetChips`, `FilterChipRow`, `ManualExpensePanel`, `ManualIncomePanel`, `TransactionsView`, `PlannerFormSheet` (pilihan ikon), `QuickInputVoiceTab` (contoh ucapan) | `Chip` dengan styling status pilihan di theme. Ekstrak komponen pilihan generik hanya bila komposisi atau perilaku bersama diperlukan, termasuk warna kategori. | 9 |
| 3 | `PeriodSwitcher`, `AnalyticsChartCard`, `QuickInputManualTab` | Gunakan `SegmentedTabGroup` yang sudah membungkus `Tabs` dan `Tab`. Tambahkan variant terlingkup jika segmen membutuhkan warna berdasarkan tipe transaksi. | 6 |
| 4 | `AiDraftEditorCard`, `DebtDashboardPanel`, `DashboardView` (dua aksi), `NotificationsView` (tandai dibaca), `PlannerFormSheet` (estimasi) | `Button` dengan variant `text` atau variant aksi kompak yang dikonfigurasi melalui theme. Pertahankan tautan Next.js, fokus input, pembukaan overlay, dan status disabled. | 6 |
| 5 | `AccountBadgeRow`, `TransactionRow`, `NotificationsView` (baris notifikasi), `TransferAccountPicker` | `ListItemButton` dengan dukungan tautan, status pilihan dan disabled. Pertimbangkan komponen baris generik jika struktur konten memang sama. | 4 |
| 6 | `TransferAssetForm`, `ExportReportSheet`, `QuickInputScanTab`, `QuickInputVoiceTab` (dua pintasan) | Gunakan `Button` dengan variant kartu atau komponen pilihan generik berbasis MUI. Simpan label, deskripsi, ikon, tone dan status pilihan dalam props bertipe. | 6 |
| 7 | `AccountFormSheet`, `SheetGrabber`, `QuickInputVoiceTab` (mikrofon), `BottomNav` | `IconButton` atau kontrol pilihan untuk swatch, `Button`/`IconButton` khusus pegangan sheet, `Fab` untuk mikrofon, `BottomNavigation`/`BottomNavigationAction` untuk navigasi utama. | 4 |
| | **Total** | | **35** |

**Urutan pengerjaan**

1. [x] Audit baseline styling dari kode, theme tokens, variant yang sudah tersedia, dan consumer yang terdampak oleh override global.
2. [x] Siapkan konfigurasi theme dan komponen generik yang terbukti dibutuhkan. Gunakan module augmentation TypeScript untuk variant tambahan dan `styled` berbasis theme untuk komposisi generik.
3. [x] Migrasikan pilihan, tab dan tombol teks terlebih dahulu, kemudian seluruh baris/opsi kartu, lalu kontrol khusus. Pertahankan API props komponen, handler, routing overlay, dan state form yang digunakan caller.
4. [x] Hapus import, style aktif/idle dan Typography pembungkus yang menjadi redundan. Gunakan props bawaan MUI untuk ukuran, warna dan variant. Batasi `sx` dan `generateSxStyle` pada layout atau posisi unik.
5. [x] Uji per tahap dengan `npm run lint`, `npm run typecheck`, lalu verifikasi keseluruhan dengan `npm run verify` dan `npm run build`. Jalankan `npm run lint:fix` bila ada perbaikan lint/format yang diperlukan pada file yang diubah.

**Kriteria penerimaan**

- Tidak ada penggunaan langsung `ButtonBase` pada kode aplikasi (`rg -n '\bButtonBase\b' src`).
- Styling visual kontrol dan state interaksi memakai theme atau komponen generik yang dapat digunakan kembali. Override terlingkup menjaga konsistensi consumer lama.
- Tampilan mobile tetap sesuai desain, termasuk ukuran kontrol, spacing, warna kategori, fokus, hover, selected dan disabled.
- Pemilihan akun, kategori, filter, periode, format ekspor dan tipe input tetap bekerja. Uji perekaman mikrofon, pergantian mode scan, sumber/tujuan transfer, aksi notifikasi, serta submit form.
- Uji keyboard dan fokus untuk chip, tab, link dan baris. Verifikasi tab aktif pada route turunan, klik ulang navigasi untuk scroll ke atas, serta gesture drag/klik pegangan bottom sheet.

**Hasil verifikasi**

- Pencarian kode sumber menunjukkan nol referensi langsung `ButtonBase`.
- Lint, typecheck, dan build lulus. Terdapat dua peringatan import lama pada `AssetListPanel.tsx`.
- Uji browser menggunakan demo lokal dengan viewport 390 × 844 mencakup Home, navigasi, Quick Input (Voice, Manual, Scan), pilihan kategori, penutupan bottom sheet, mode grafik Analytics, pilihan format ekspor, pemilihan rekening sumber transfer, dan pilihan warna avatar. Warna kategori terpilih pada layar sentuh juga diverifikasi. Pemeriksaan screenshot dilakukan setelah transisi UI.
- Perbandingan pixel dengan screenshot sebelum refactor dan seluruh skenario integrasi Google belum dilakukan.

## 2. Architecture & Technical Decisions

### 2.1 Mock-First API Layer (`NEXT_PUBLIC_USE_MOCK_API`)
Login Google, onboarding, dan ringkasan Home sudah menggunakan PostgreSQL. Layanan yang masih memakai mock mengikuti pola berikut.

```
Component / Page
  → TanStack Query Hooks (src/hooks/queries/)
  → Domain Services (src/services/*.service.ts)
  → apiClient (src/services/apiClient.ts)  OR  Mock Store (src/data/*.mock.ts when NEXT_PUBLIC_USE_MOCK_API=true)
```

- **Keuntungan:** UI, Zod validation, cache invalidation, dan error/loading states bekerja seperti produksi. Saat endpoint backend siap, cukup ubah `NEXT_PUBLIC_USE_MOCK_API=false` & `NEXT_PUBLIC_API_BASE_URL`, lalu hapus cabang mock di `src/services/*.service.ts` tanpa menyentuh komponen.
- **Auth Mode:** `next-auth` + `src/proxy.ts` tetap terpasang sesuai standar, dengan dukungan demo credentials saat `NEXT_PUBLIC_USE_MOCK_API=true`.

### 2.2 Unified Cashflow & Multi-Asset Accounting Model
Sesuai keputusan produk **"semua asset mempengaruhi cashflow secara keseluruhan"**:

1. **Asset Pool (Net Worth):** Agregasi seluruh akun aktif dengan `includeInNetWorth: true` (Bank Jago, BNI, Mandiri, Jenius, Bibit, E-Wallet GoPay/OVO/SPay, Tunai).
2. **Pemasukan (Inflow):** Menambah saldo akun tujuan + menambah `Cashflow Masuk` + menaikkan `Net Cashflow`.
3. **Pengeluaran (Outflow — Operasional, Cicilan, Pendidikan):** Mengurangi saldo akun sumber + menambah `Cashflow Keluar` + menurunkan `Net Cashflow`.
4. **Transfer Antar Aset & Alokasi Saving:** Memindahkan saldo antar akun internal (misal Bank Jago -> Bibit / Jenius). Total aset tetap (netral pada `Keluar`), namun dicatat untuk realisasi pos `Saving` & `Planner`.
5. **Rekonsiliasi Data Baseline:** Semua angka mock di `src/data/` diseragamkan untuk memperbaiki inkonsistensi angka pada desain (`20 Nov 2026`, `SPP Sekolah`, `Dana Darurat`, `E-Wallet GoPay/OVO/SPay`, dan persentase kategori di Report Mingguan/Tahunan).

### 2.3 Pertimbangan Chart Library: `@mui/x-charts` vs `recharts`
Berdasarkan hasil pengecekan peer dependencies terhadap stack (`@mui/material@^9.5.0`, `react@19.3.0`) dan kebutuhan chart pada Flow 3 (`07`, `22`, `23`, `24`, `25`):

| Kriteria | `@mui/x-charts` | `recharts` |
|---|---|---|
| **Kompatibilitas Stack** | Native MUI v9 (`@mui/material: ^7.3.0 \|\| ^9.0.0`, `react: ^19.0.0`) | Butuh `react-is` versi React 19; styling terpisah dari MUI theme |
| **Theme-First (`src/theme/`)** | Otomatis ikut `ThemeProvider`, palette, dan font `Plus Jakarta Sans` | Harus pass manual `theme.palette` & custom CSS/SVG styles |
| **Kebutuhan Desain Kasin.ID** | Cocok untuk Line/Area (`07`, `23`, `24`, `25`) & Bar (`22`). Custom dashed bar (`21–30 Est`) dan badge label di atas titik (`+9,2jt`) butuh custom SVG slot | Sangat fleksibel untuk custom dashed bar (`shape`), label di atas bar (`LabelList`), dan split positive/negative area (`23`, `24`) |
| **Bundle & Kompleksitas** | Konsisten dengan aturan `Theme-First` & tanpa CSS luar | Lebih ringan untuk custom fintech chart kompleks, tapi perlu wrapper khusus agar patuh rule MUI |

**Keputusan Final (Phase 5):** Menggunakan **`recharts` (`3.11.3`) + `react-is` (`19.3.1`)** yang di-wrap lewat komponen terisolasi (`CashflowTrendChart.tsx` & `IncomeExpenseBarChart.tsx`) dengan token warna/tipografi dari `useTheme()`, agar anotasi fintech pada mockup (`+9,2jt`, garis vertikal berhenti di checkpoint, label axis aktif pink, bar melengkung atas + `21–30 Est` putus-putus berongga + `"Est."` terpusat) dapat dirender persis seperti desain.

### 2.4 Integrasi AI Voice & OCR dengan Gemini

- **SDK dan model.** `@google/genai` berjalan di server melalui `/api/v1/ai/parse-voice`, `/api/v1/ai/parse-receipt` dan `/api/v1/ai/insights`. Konfigurasi `GEMINI_API_KEY` berada pada environment server. Model utama `gemini-3.5-flash-lite` dan fallback ekstraksi `gemini-3.8-flash` dapat diatur lewat `GEMINI_MODEL` serta `GEMINI_FALLBACK_MODEL`.
- **Input dan review.** Voice menerima rekaman sampai 120 detik atau teks yang diketik. Transkrip langsung memakai pengenal suara browser Bahasa Indonesia selama perekaman. Gemini memproses rekaman dan menghasilkan transkrip untuk review. OCR menerima foto struk, gambar atau PDF mutasi, serta teks/CSV mutasi. Foto HEIC/HEIF dikonversi ke JPEG di browser untuk preview, dengan media asli dipakai untuk ekstraksi OCR. Media dibatasi 6 MB. Structured output divalidasi dengan Zod dan draf memakai rekening buku kas aktif. Pengguna dapat mengoreksi nominal, kategori, rekening, tanggal dan judul, serta menghapus draft sebelum menyimpan.
- **Penyimpanan.** `POST /api/v1/transactions/batch` memvalidasi sesi, rekening aktif, kategori, saldo, dan identitas draft. Semua perubahan saldo, transaksi, serta rincian item struk tersimpan dalam satu transaksi PostgreSQL. ID draft UUID menjadi ID transaksi agar retry tidak membuat transaksi ganda. Transfer internal tetap netral pada cashflow kecuali realisasi pos saving mengikuti kategori yang dipilih.
- **Penanganan kegagalan.** Mode demo memakai data contoh. Buku kas Google mengembalikan pesan gagal bila Gemini tidak tersedia atau dokumen tidak terbaca. Pengguna dapat mencoba ulang atau memakai input manual ketika ekstraksi gagal. AI insight sebelumnya memakai fallback saran deterministik.

**Verifikasi Tahap 3**

| Skenario | Hasil |
|---|---|
| Gemini Flash-Lite nyata, rekaman Bahasa Indonesia sintetis | HTTP 200, transkrip sesuai, pengeluaran Rp25.000 dan rekening yang disebut teridentifikasi. |
| Gemini Flash-Lite nyata, gambar struk sintetis | HTTP 200, satu pengeluaran Rp55.000, dua rincian item, serta akun Tunai teridentifikasi. |
| Chromium mobile dengan respons Gemini sintetis | Lulus perekaman mikrofon, unggah struk, masukan mutasi teks, review, koreksi, refresh, simpan dan pengecekan cashflow serta isolasi dua household. |
| Regresi preview HEIC dan transkrip langsung di Chromium | Lulus konversi file HEIC nyata, preview JPEG, pengiriman media asli, pembaruan transkrip dengan event pengenal suara sintetis, restart sesi dan fallback saat pengenal suara tidak tersedia. |
| `npm run db:verify:ai` | Lulus validasi output, fallback antar model sintetis, simpan batch atomik, retry paralel, saldo tidak cukup, rincian OCR dan akses lintas household. |
| `npm run db:migrate`, `db:verify`, `db:verify:auth`, `db:verify:onboarding`, `db:verify:ledger`, `db:verify:budget-analytics`, `db:verify:debts` | Lulus dengan semua migrasi hingga 0006. |
| `npm run verify` dan `npm run build` | Lulus. |

Pengujian Gemini memakai audio dan gambar buatan tanpa catatan keuangan pengguna. Layar browser diuji dengan sesi Google sintetis. PDF mutasi didukung pada kontrak API dan pemilihan file, sementara pengujian dokumen nyata kali ini berfokus pada audio dan gambar struk. Tahap berikutnya adalah Notifikasi & Pengingat.

### 2.5 Rancangan Login Google dan Onboarding MVP

Rancangan ini mengikuti halaman **03. Onboarding MVP** di [FigCraft](docs/kasin-id.figcraft), dengan [DBML](docs/database-schema.dbml) dan [diagram](docs/database-design.drawio) sebagai acuan skema. Cara menjalankan PostgreSQL lokal dan migrasinya ada di [panduan database](database/README.md).

Login Google membuka `/onboarding` pada langkah yang tersimpan atau `/home` jika onboarding selesai. `/account` membuka halaman Akun & Pengaturan dalam layout aplikasi setelah onboarding selesai. Langkah terakhir menyelesaikan aset, budget, dan pengeluaran pilihan dalam satu transaksi PostgreSQL. Dari layar Selesai, pengguna membuka dashboard Home yang menampilkan arus kas, empat kategori budget, dan transaksi terbaru. Undangan yang diminta tersimpan di antrean. Worker email sudah tersedia melalui `npm run invitations:deliver`. Konfigurasi pengiriman email dan penjadwalan worker mengikuti [panduan deployment produksi](docs/production-deployment.md).

#### Sesi, keanggotaan, dan tujuan setelah login

- Google menjadi metode masuk MVP. Pada callback yang berhasil, cocokkan `users.google_subject` dari claim `sub` yang sudah diverifikasi. Email disimpan sebagai profil dan dipakai untuk undangan. [Dokumentasi Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect#an-id-tokens-payload)
- Login mandiri pertama membuat user, household **Keuangan Keluarga**, keanggotaan owner, dan draf onboarding dalam satu transaksi. Tetapkan default setelah membership dibuat. Permintaan paralel untuk akun Google yang sama harus memakai hasil yang sama.
- Simpan `activeHouseholdId` di sesi Kasin.ID. Login biasa memakai `users.default_household_id` jika membership masih ada. Jika tautan undangan dibawa saat login, selesaikan penerimaan dulu. Pengguna baru dan pengguna lama menjadikan household undangan sebagai default dan sesi aktif. Pengaturan menyediakan Ganti buku kas untuk membuka membership owner yang sudah ada atau membuat buku kas pribadi secara eksplisit bila belum ada. Switch mengubah sesi aktif tanpa mengubah default anggota. Refresh mempertahankan pilihan sesi dan login baru tanpa undangan kembali memakai default. Bila default sudah tidak valid, gunakan satu membership yang masih ada atau tampilkan pilihan jika ada beberapa. Jika tidak ada akses, tampilkan kondisi tanpa akses.
- Gunakan satu resolver server untuk Splash, callback login, akses langsung ke Home atau wizard, dan API yang memerlukan konteks household. Hasilnya adalah Login jika belum ada sesi, wizard pada `next_step` jika owner belum selesai, atau Home jika selesai. Member yang membuka household belum siap mendapat layar menunggu owner. Jika pembacaan gagal, tampilkan pemulihan. Sesi menyimpan pilihan household dan server tetap memeriksa membership pada setiap akses yang dilindungi.
- Gunakan sesi Kasin.ID untuk mengotorisasi API Kasin.ID. Saat household aktif berganti, sertakan ID household pada query key dan batalkan request sebelumnya sebelum menampilkan data household baru.
- Saat integrasi, samakan kontrak frontend dengan schema. ID pengguna adalah UUID dalam bentuk string, `username` tidak wajib, dan Google hanya dipakai untuk masuk. `other` termasuk dalam tipe, daftar, total per jenis, dan editor aset. Label UI **Belum dikategorikan**, dengan `subtitle` opsional.
- Onboarding dilakukan sekali per household oleh owner. Saat mengimpor household lama yang sudah memiliki aset, catat onboarding selesai dengan referensi ke salah satu aset yang valid. Household tanpa aset tetap memulai wizard. Seed demo perlu mengikuti aturan yang sama ketika database lokal dibuat.

#### Draf wizard dan finalisasi

| Kejadian | Rancangan penyimpanan |
|---|---|
| Kembali, lanjut, atau lewati langkah | Simpan draf dan `next_step` di server dengan nomor `revision`. Jika perangkat lain sudah menyimpan versi baru, muat ulang draf terbaru. Simpan saat pengguna berpindah langkah dan jelaskan bila penyimpanan gagal. |
| Isi perkiraan pendapatan | Setelah selesai, simpan ke `households.estimated_monthly_income`. Pendapatan perkiraan memberi rekomendasi **60%, 15%, 10%, 15%** untuk Operasional, Cicilan, Pendidikan dan Saving. Bulatkan setiap alokasi ke bawah dalam rupiah dan tambahkan sisanya ke Operasional. Pendapatan yang dilewati membuka budget manual. |
| Simpan budget atau atur nanti | Simpan empat baris `monthly_budgets` untuk satu `period_id` bila pengguna menyimpan. Nol berarti pengguna menetapkan batas nol. Bila periode yang ditinjau sudah berganti saat finalisasi, minta pengguna mengonfirmasi rentang baru sebelum commit. |
| Tambah aset utama | Nama dan saldo merupakan isian wajib, termasuk saldo Rp0. Gunakan jenis `other` dan hasilkan kode singkat dari nama. Simpan waktu saat saldo dimasukkan atau diubah dan pertahankan saat wizard dilanjutkan. |
| Catat pengeluaran pertama | Opsional. Simpan kategori, nominal, dan tanggal sebagai pengeluaran manual yang memakai aset utama sebagai sumber. Pilihan kategori adalah Operasional, Cicilan, dan Pendidikan. Jika nama kosong, gunakan label kategori. Merchant boleh kosong. Jika pengeluaran belum tercermin dan melebihi saldo, tampilkan kesalahan di langkah transaksi. |
| Selesaikan wizard | Kunci baris onboarding, periksa keanggotaan owner, revisi terbaru, dan isi draf. Dalam satu transaksi buat aset, simpan pilihan budget dan transaksi, catat undangan jika diminta, lalu isi `completed_at` dan hapus draf. Permintaan ulang yang sudah selesai mengembalikan hasil tersimpan tanpa membuat aset atau transaksi kedua. |

`draft_data` membawa hanya isian wizard yang sudah divalidasi sesuai langkah. Isinya mencakup perkiraan pendapatan, alokasi pilihan, nama dan saldo aset, detail pengeluaran dengan pilihan apakah sudah termasuk saldo, serta email undangan opsional. Sebelum finalisasi, perubahan draf belum terlihat di dashboard.

#### Saldo pertama dan arus kas

Saldo yang diisi pengguna tersimpan di `accounts.reported_opening_balance` dan masuk ke **Total Pemasukan** pada ringkasan Home untuk bulan saldo tersebut dicatat. `accounts.opening_balance` adalah basis perhitungan saldo sebelum mutasi tercatat. Saldo aktif dan transaksi ditulis dalam commit yang sama.

| Pilihan dengan saldo input Rp950.000 | Basis ledger | Pengeluaran tercatat | Saldo tersedia |
|---|---:|---:|---:|
| Lewati transaksi | Rp950.000 | — | Rp950.000 |
| Rp50.000 sudah termasuk | Rp1.000.000 | Rp50.000 | Rp950.000 |
| Rp50.000 belum termasuk | Rp950.000 | Rp50.000 | Rp900.000 |

Arus kas di Home membaca transaksi pemasukan dan pengeluaran. Ringkasan bulanan Home menambahkan saldo awal onboarding ke total pemasukan dan arus kas bersih pada periode saldo itu dicatat (`opening_funds` memakai `reported_opening_balance` ditambah `included_opening_expense` bila pengeluaran tersebut berada di periode bulanan yang sama, sehingga Net Cashflow sama dengan saldo tersedia). Saldo awal maupun perkiraan pendapatan tidak menghasilkan transaksi pemasukan. Pengeluaran historis dihitung pada periodenya meskipun onboarding selesai pada periode lain.

Untuk pilihan **Sudah termasuk**, simpan referensi pengeluaran di `household_onboarding.included_opening_expense_id`. Pengeluaran harus berasal dari aset utama dan tanggalnya tidak boleh melewati tanggal saldo input. Tipe dan aset pengeluaran tersebut tetap saat koreksi. Saat nominal Rp50.000 dikoreksi menjadi Rp70.000, basis ledger naik Rp20.000 dan pengeluaran naik Rp20.000 dalam satu transaksi database. Saat catatan itu dihapus, kosongkan referensi dan turunkan basis ledger sebesar nominal catatan yang dihapus. Pada kedua contoh saldo yang dikonfirmasi tetap Rp950.000, ditambah atau dikurangi mutasi lain yang memang terjadi. Pengeluaran yang **Belum termasuk** memakai mutasi edit atau hapus biasa. Pertahankan `reported_opening_balance` dan `reported_opening_at` sebagai catatan saldo yang dikonfirmasi pengguna.

#### Satu periode untuk Budget, Home, dan Analytics

- Home, Analytics, Insight bulanan, ekspor, dan Budget Bulanan menghitung rentang gajian dari cut-off serta zona waktu household. Awal rentang inklusif dan akhir eksklusif. Untuk cut-off 29–31, gunakan tanggal terakhir saat bulan lebih pendek.
- Setelah perubahan cut-off disimpan, laporan bulanan aktif dan historis langsung dikelompokkan ulang menurut rentang gajian yang baru. Alokasi Budget Bulanan aktif dibawa ke rentang yang baru. Tanggal transaksi dan saldo tetap mengikuti ledger.
- Siklus Cicilan memakai jadwal independen dan pembayaran yang sudah tertaut tetap pada siklus semula. Target dan durasi Planner mengikuti data target masing-masing. Kuota Saving bulanan yang ditampilkan di Planner mengikuti Budget Bulanan.
- `household_periods` menyimpan siklus Cicilan dan periode alokasi Budget Bulanan. Pembuatan periode berjalan di bawah kunci household. Exclusion constraint PostgreSQL mencegah rentang tumpang tindih di siklus Cicilan atau dalam jadwal cut-off yang sama untuk satu household.

#### Undangan dan pemulihan pengiriman

- Finalisasi dengan email menyimpan undangan `pending` dan jadwal pengiriman dalam commit yang sama. Worker mengambil undangan yang sudah jatuh tempo dengan klaim berbatas waktu dan melewati undangan yang sudah diterima, dicabut atau kedaluwarsa. Bila proses terhenti, klaim yang habis dapat diambil ulang. Simpan hasil hanya jika versi dan ID klaim masih cocok.
- Gunakan identitas pengiriman `invitation.id + link_version + delivery_attempt` pada provider yang mendukung idempotensi. Jika terjadi timeout dengan hasil belum pasti, ulangi dengan identitas yang sama. Naikkan `delivery_attempt` hanya jika provider mengonfirmasi email belum diterima untuk diproses. UI menampilkan **Sedang dikirim**, **Terkirim**, atau **Gagal**, dan pengguna tetap bisa masuk Home.
- Tautan undangan yang berumur terbatas mengikat ID undangan dan `link_version`. Penerbitan ulang setelah kedaluwarsa memakai versi baru. Saat menerima, cek tautan dan kecocokan email akun Google yang terverifikasi, lalu buat membership dan tandai penerimaan dalam satu transaksi. Permintaan ulang yang sah dari penerima yang sama mengembalikan membership yang masih aktif.

#### Referensi transaksi terkait

Relasi transaksi ke utang, planner, dan rekening default cicilan memakai pasangan ID household dan objek. Pembayaran cicilan mengacu ke transaksi dengan household dan utang yang sama. Pengeluaran manual kategori Cicilan tetap bisa dicatat tanpa mengaitkannya ke utang terdaftar.

#### Skenario verifikasi database dan integrasi aplikasi

`npm run db:verify` menjalankan uji constraint, perubahan progres draf, perhitungan koreksi saldo, dan batas periode pada PostgreSQL lokal. Skenario yang perlu sesi, permintaan API paralel, atau worker email menjadi uji integrasi ketika komponen terkait tersedia.

| Skenario | Hasil yang diharapkan |
|---|---|
| Login ulang atau pindah perangkat setelah menyimpan langkah 4 | Progres dan saldo draf tersedia pada langkah berikutnya. |
| Refresh Home setelah onboarding selesai | Tetap di Home. |
| Pengguna lama menerima undangan lalu refresh atau login ulang | Buku kas undangan menjadi default. Ganti buku kas membuka buku kas pribadi dan onboarding jika belum selesai. Refresh mempertahankan pilihan sesi, login ulang membuka buku kas anggota. |
| Dua permintaan finalisasi bersamaan | Satu aset utama, maksimal satu pengeluaran pertama, dan satu set budget per periode. |
| Saldo input Rp950.000, pengeluaran Rp50.000 sudah termasuk | Total pemasukan Home Rp1.000.000, pengeluaran Rp50.000, arus kas bersih Rp950.000, saldo Rp950.000. |
| Saldo input Rp950.000, pengeluaran Rp50.000 belum termasuk | Total pemasukan Home Rp950.000, pengeluaran Rp50.000, arus kas bersih Rp900.000, saldo Rp900.000. |
| Koreksi atau hapus pengeluaran yang sudah termasuk saldo | Pengeluaran dan budget mengikuti perubahan. Saldo yang dilaporkan tetap sama. |
| Cut-off berubah dan pengguna membuka laporan periode lama | Laporan langsung memakai rentang gajian baru. Transaksi pada batas akhir periode masuk periode berikutnya. |
| Email undangan gagal dikirim | Owner tetap bisa membuka Home dan mencoba kirim lagi. |
| Worker berhenti setelah provider menerima permintaan | Klaim dapat diambil ulang dengan identitas percobaan yang sama. |
| Id aset, planner, atau utang berasal dari household lain | Referensi ditolak. Pembayaran juga ditolak jika transaksi terhubung ke utang berbeda. |

---

## 3. Route & Overlay Map (`overlay-routing`)

- **Routes (`src/app/`):**
  - `/login`, `/token`, `/healthz`
  - `/` (redirect → `/home`), `/home` (`01`), `/analytics` (`07/22/23/24/25`), `/budget` (`05/06`), `/assets` (`08/09`)
  - `/transactions` (`11`), `/transactions/[id]` (`17`), `/notifications` (redesign `34`), `/notifications/history` (`37`), `/ai/review` (`03`), `/account`, `/account/notifications` (`38`)
- **URL SearchParam Overlays (Tanpa folder route `page.tsx`):**
  - Global: `?sheet=quick-input&mode=voice|scan|manual&type=expense|income|transfer` (`02/10/04/26/27`)
  - `/analytics`: `?modal=export` (`21`)
  - `/budget`: `?modal=configure` (`12`), `?modal=planner-form&id=...` (`13`), `?modal=planner-deposit&id=...` (`14`)
  - `/assets`: `?modal=account-form&id=...` (`19`), `?modal=transfer` (`15` + step `28`), `?modal=debt-form&id=...` (`20`), `?modal=pay-debt&id=...` (`16`)
  - Shared: `?modal=filter`, `?modal=confirm-delete`

---

## 4. Detailed Phase Checklist

### Phase 0 — Repo Bootstrap, Theme Tokens & Core Shell
- [x] Copy/adapt `.agents/skills/`, `AGENTS.md`, `biome.json`, `Dockerfile`, `.dockerignore`, `.gitignore`, `next.config.ts`, `tsconfig.json`, `package.json`
- [x] Create `DEVELOPMENT_PLAN.md` & `.env.example`
- [x] Install npm dependencies & verify `node_modules/next/dist/docs/`
- [x] Configure Kasin.ID `src/theme/` (`tokens.ts`, `palette.ts`, `typography.ts`, `components.ts`, `fonts.ts`, `ThemeRegistry.tsx`). Font awal Onest, saat ini menggunakan Plus Jakarta Sans untuk evaluasi tampilan.
- [x] Build core `src/constants/`, `src/types/`, `src/schemas/`, `src/utils/` (`generateSxStyle`, `formatCurrency`)
- [x] Build `src/services/apiClient.ts`, `src/lib/auth.ts`, `src/proxy.ts`, `src/providers/*`
- [x] Build base atoms & molecules (`Logo`, `StatusPill`, `AmountDisplay`, `LoadingSpinner`, `SheetGrabber`, `FormTextField`, `FormSelectField`, `SearchInput`, `EmptyState`, `PageHeader`, `Snackbar`)
- [x] Build `MobileAppShell` template (`BottomNav`, `AiFab`, `BottomSheet`, `QuickInputSheet`, `useOverlayRoute`) + PWA `manifest.ts` + `/healthz` + `public/kasin-icon.*`
- [x] Create starter routes (`/login`, `/home`, `/analytics`, `/budget`, `/assets`, `/transactions`, `/notifications`, `/ai/review`) so navigation & build pass cleanly
- [x] Verify `npm run verify && npm run build`

### Phase 1 — Auth, Dashboard, Riwayat & Detail Transaksi (Flow 1)
- [x] Finalize mock dataset (`src/data/ledger.mock.ts`) with reconciled numbers across all accounts & dates
- [x] Implement `dashboard.service.ts`, `transaction.service.ts`, `notification.service.ts`, `settings.service.ts` + TanStack Query hooks
- [x] Build `01 - Dashboard (Home)` (Period switcher Hari/Minggu/Bulan/Tahun, Hero Net Cashflow, Privacy hide-balance toggle, AI Insight banner, 4 Kategori Group cards, Recent Transactions)
- [x] Build `11 - Riwayat Transaksi` (Search debounce, Category filter chips, `?modal=filter` advanced filter sheet, grouped timeline list)
- [x] Build `17 - Detail Transaksi` (Receipt itemization, OCR badge, Edit pre-filled sheet, `?modal=confirm-delete` confirmation)
- [x] Build `18 - Notifikasi & Pengingat` (Filter tabs, Mark all read, Due reminder CTA, Notification toggles)
- [x] Build halaman `/account` (Profil, informasi buku kas, privasi, katalog kategori, sign out). Edit nama, pendapatan dan cut-off bagi pemilik buku kas Google serta preferensi notifikasi sudah terintegrasi. Kategori kustom masih tahap lanjutan.
- [x] Verify `npm run verify && npm run build`

### Phase 2 — Multi-Asset Accounts, Unified Transfer & Cicilan (Flow 5)
- [x] Implement `asset.service.ts` & `debt.service.ts` + Zod schemas + Query mutations updating net worth & transactions
- [x] Build `08 - Bank List & Assets` (Total Net Worth summary, individual E-Wallet breakdown GoPay/OVO/SPay, account detail drawer)
- [x] Build `?modal=account-form` (`19` create & edit account, `includeInNetWorth` toggle)
- [x] Build unified `?modal=transfer` (`15` & `27` Transfer Aset + internal Account Picker step `28`)
- [x] Build `09 - Dashboard Hutang Cicilan` (Total debt, monthly installment, DTI ratio indicator, active debt progress cards)
- [x] Build `?modal=debt-form` (`20` create) & `?modal=pay-debt` (`16` pay installment with clear period sync rule)
- [x] Verify `npm run verify && npm run build`

### Phase 3 — Budget Bulanan & Saving Planner (Flow 4)
- [x] Implement `budget.service.ts` (Budget Monthly & Planner) + Zod schemas + Query hooks (`useBudget.ts`)
- [x] Build `05 - Budget Bulanan` (Realization progress, daily safe-spend indicator, 4 parent groups + sub-categories)
- [x] Build `?modal=configure` (`12 - Atur Budget Bulanan` including sub-category limit configuration)
- [x] Build `06 - Budget Planner` (Planner list, total allocated vs target, Saving quota banner)
- [x] Build `?modal=planner-form` (`13` create/edit/delete target) & `?modal=planner-deposit` (`14` allocate from Saving)
- [x] Verify `npm run verify && npm run build`

### Phase 4 — Quick Input Manual & Gemini AI Voice / Scan (Flow 2)
- [x] Install `@google/genai` & configure `src/lib/gemini.ts` + server route handlers (`/api/v1/ai/parse-voice`, `/api/v1/ai/parse-receipt`, `/api/v1/ai/insights`)
- [x] Build `QuickInputSheet` (`?sheet=quick-input`):
  - [x] Manual tab (`04` Pengeluaran, `26` Pemasukan, `27` Transfer terunifikasi)
  - [x] Voice tab (`02` Mic permission prompt/denied, MediaRecorder capture, live/simulated transcript, processing & error retry)
  - [x] Scan tab (`10` Camera permission/photo capture, receipt preview, Upload Mutasi tab/picker, OCR error fallback)
- [x] Build `03 - AI Confirmation Review` (`/ai/review` multi-transaction editor, field correction, batch save to ledger)
- [x] Verify `npm run verify && npm run build`

### Phase 5 — Analytics Charts, Export & PWA Hardening (Flow 3 + QA)
- [x] Finalize chart library choice (`recharts` v3.11.3 + `react-is` v19.3.1 untuk presisi anotasi & custom SVG fintech chart dengan token `useTheme()`) and install
- [x] Build `07 / 22 / 23 / 24 / 25 - Report Cashflow` (Period switchers, Cashflow vs Masuk/Keluar charts, Date range navigator, Category comparison, AI Health Score + Gemini insight refresh)
- [x] Build `?modal=export` (`21 - Export Laporan`: client CSV download, PDF summary generation, WhatsApp share text copy, Switch options)
- [x] PWA & A11y audit (`OfflineBanner`, `appleWebApp` metadata, touch targets `>= 44px`, contrast WCAG AA, mobile `360px–430px` & desktop responsive frame)
- [x] Final static verification: `npm run verify`, `npm run build` (Docker build skipped as local Docker daemon was not running)

### Phase 6 — Persistent Cache & Household Synchronization

- [x] Simpan hasil query ledger yang berhasil di IndexedDB dengan retensi 24 jam dan versi format cache. Pulihkan setelah autentikasi dan verifikasi household di server, menggunakan identitas user, household dan role. Cache demo tetap in-memory dan data undangan dikecualikan dari penyimpanan persisten.
- [x] Pertahankan konten saat background revalidation, aktifkan refetch on focus/reconnect, dan hapus cache persisten saat logout atau pergantian household.
- [x] Migrasi 0012–0013 mencatat revision household pada akhir transaksi PostgreSQL. Endpoint `/api/v1/sync` memeriksa revision setiap lima detik melalui pool database, mengirim event SSE saat berubah, dan memvalidasi membership serta role. Event menginvalidasi query ledger aktif, termasuk notifikasi dan unread count.
- [x] SSE aktif saat aplikasi terlihat dan online, memperbarui koneksi setiap 50 detik, serta menggunakan refetch setiap 30 detik saat koneksi gagal. Query yang dipulihkan selalu direvalidasi; data terakhir dipertahankan jika kegagalan refetch bersifat sementara.
- [x] Pengujian lokal dengan skema PostgreSQL sementara dan Chrome headless memakai sesi sintetis owner/member membuktikan cache IndexedDB pada refresh dengan API diblokir, transaksi anggota muncul otomatis di perangkat owner, notifikasi aktivitas diperbarui, penolakan SSE untuk household lain, dan penghapusan cache saat logout. Pengujian Notification Center, lint, typecheck dan build produksi lulus.
- [x] Review sebelum commit: pertahankan mutation pergantian akun/household hingga redirect selesai, gunakan satu konstanta retensi cache, dan hapus snapshot/query kedaluwarsa dari IndexedDB ketika restore. Request ledger membawa identitas user, household dan role dari workspace terverifikasi. Server menolak identitas lama dengan status 409 dan SSE mengirim event perubahan akses ketika reconnect. Regresi browser dua household membuktikan switching, cabut akses, penolakan baca/tulis dengan identitas lama, recovery ke household default tanpa redirect loop, dan expiry cache. Lint, typecheck dan build produksi lulus.
- [x] Migrasi 0012–0013 diterapkan pada Neon production pada 22 Desember 2026. Verifikasi skema remote lulus.
- [ ] Deploy aplikasi dan uji SSE di hosting produksi.

Cache persisten tersedia setelah server memverifikasi sesi. Shell household menunggu restore IndexedDB pada hydration agar query awal memakai snapshot yang sesuai dan menghindari flash konten. Startup PWA sepenuhnya offline dan Web Push ketika aplikasi ditutup berada di luar cakupan fase ini.
