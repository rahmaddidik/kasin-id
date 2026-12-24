# PostgreSQL lokal Rumta

Jalankan dari root repo dengan Docker Desktop aktif.

```bash
npm run db:up
npm run db:migrate
npm run db:verify
```

Compose menjalankan PostgreSQL 17 di `127.0.0.1:5432`, dengan database dan pengguna `rumta`. Kredensial contoh di `.env.example` hanya untuk pengembangan lokal. Untuk mengganti port atau password awal, isi `RUMTA_DB_PORT` dan `RUMTA_DB_PASSWORD` di `.env` sebelum volume dibuat.

Migrasi dijalankan sesuai urutan nama file. `schema_migrations` mencatat versi dan checksum untuk setiap file yang berhasil. Jalankan ulang `db:migrate` setelah menambah file bernomor berikutnya. Jika skema perlu berubah, tambahkan migrasi baru. Perubahan ke file yang sudah diterapkan ditolak.

`0001_initial_schema.sql` menerapkan 17 tabel domain dari DBML. `0002_period_integrity.sql` memasang `btree_gist` dan mencegah periode yang tumpang tindih dalam satu household. `0003_account_badge_color.sql` menambahkan warna badge akun. `0004_debt_payment_period.sql` menautkan pembayaran cicilan ke periode budget dan memastikan satu pembayaran per cicilan per periode. `db:verify` menggunakan data uji di dalam transaksi yang dibatalkan di akhir.

```bash
docker compose exec db psql --username rumta --dbname rumta
docker compose stop db
```

Data tetap ada di volume saat container dihentikan. Login Google memakai PostgreSQL untuk data akun, sementara dashboard demo memakai data mock.

## Login Google dan provisioning

Isi `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`, dan `GOOGLE_CLIENT_SECRET` di `.env.local`. Untuk pengembangan dengan `NEXTAUTH_URL=http://localhost:3000`, daftarkan `http://localhost:3000/api/auth/callback/google` sebagai Authorized redirect URI di Google Cloud. Samakan origin yang dibuka di browser dengan `NEXTAUTH_URL`. [Panduan Google Provider NextAuth](https://next-auth.js.org/providers/google)

Login Google menyimpan user, household, owner, dan draf onboarding dalam satu transaksi PostgreSQL. Akun yang berhasil masuk membuka `/onboarding` pada langkah tersimpan. Pada langkah terakhir, `Nanti saja` menyelesaikan buku kas tanpa undangan dan `Selesai & undang` juga menambahkan undangan ke antrean. Pengiriman email memerlukan worker. Jika perlu melihat dashboard mock secara lokal, aktifkan `RUMTA_ENABLE_DEMO_LOGIN=true` bersama `NEXT_PUBLIC_USE_MOCK_API=true` dan jalankan aplikasi dengan `npm run dev`.

```bash
npm run db:verify:auth
npm run db:verify:onboarding
```

Uji memakai skema PostgreSQL sementara. Uji login memeriksa provisioning bersamaan, perubahan profil, dan rollback. Uji onboarding memeriksa penyimpanan antar langkah, konflik revisi, akses member, serta draft yang sudah selesai.

## Uji Hutang & Cicilan

```bash
npm run db:verify:debts
```

Uji memakai skema sementara dan mencakup pembayaran paralel, rollback saat saldo kurang, isolasi rumah tangga, tenor terbayar, perbedaan tanggal cashflow dengan periode realisasi budget, edit jadwal, serta pengarsipan dengan riwayat pembayaran yang tetap tersedia. Migrasi `0005_debt_categories.sql` menambahkan kategori Bank, KTA dan Other agar pemilihan kategori cicilan konsisten dengan input manual.

## Uji integrasi Voice dan OCR

Konfigurasikan `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite` dan `GEMINI_FALLBACK_MODEL=gemini-3.8-flash` di `.env.local` mengikuti `.env.example`.

```bash
npm run db:verify:ai
```

Uji otomatis menggunakan respons provider sintetis dan skema PostgreSQL sementara sehingga tidak membutuhkan panggilan Gemini berbayar. Skenario mencakup validasi media, normalisasi draft, fallback model, transaksi massal atomik, rincian item OCR, saldo tidak cukup, retry paralel dan isolasi buku kas.

## Notifikasi dan undangan

Pengingat H-3, aktivitas anggota keluarga, peringatan budget dan ringkasan mingguan disusun ketika pengguna membuka Home atau Notifikasi. Status baca dan preferensi tersimpan per pengguna. Insight Gemini yang diminta lewat Analytics juga dicatat pada daftar notifikasi. Migrasi 0008 menambahkan preferensi aktivitas keluarga dan peringatan budget, jumlah aktivitas pada grup harian serta index cursor riwayat. Uji dengan `npm run db:verify:notifications`. Riwayat lama tetap tersedia melalui pencarian dan filter tanggal.

Migrasi 0007 menambahkan waktu awal percobaan pengiriman untuk membatasi retry dalam jendela idempotensi provider. Pemilik buku kas dapat membuat atau mengirim ulang undangan dari Akun & Pengaturan → Undangan keluarga.

Untuk mengaktifkan worker Resend, isi `RESEND_API_KEY`, `INVITATION_FROM_EMAIL` dengan alamat pengirim terverifikasi, dan `NEXTAUTH_URL` dengan origin aplikasi yang dapat diakses penerima. Perintah berikut memproses maksimal 10 undangan jatuh tempo sekali jalan. Pada deployment, jadwalkan proses ini secara periodik (misalnya setiap menit).

```bash
npm run db:verify:invitations
npm run invitations:deliver
```

Uji undangan menggunakan provider tiruan dan skema PostgreSQL sementara. Retry hasil tidak pasti mempertahankan idempotency key maksimal 23 jam sejak klaim awal. Setelah jendela habis, percobaan otomatis dihentikan hingga tautan kedaluwarsa dan pemilik dapat menerbitkan ulang.

Migrasi 0011 memperbarui default household untuk pengguna yang telah menerima undangan. Login biasa membuka household anggota. Akun & Pengaturan → Ganti buku kas memungkinkan pengguna mengakses household owner yang sudah dimiliki atau membuat buku kas pribadi. Pilihan aktif tersimpan di sesi, sedangkan login baru kembali ke default anggota.

## Live Chat

Migrasi `0016_live_chat.sql` menambahkan room, pesan, dan batas baca keanggotaan. Jalankan `npm run db:verify:chat` untuk uji isolasi pada skema sementara di PostgreSQL lokal. Chat tersedia untuk buku kas Google di development kecuali `KASIN_CHAT_ENABLED=false`. Produksi memerlukan `KASIN_CHAT_ENABLED=true` setelah migrasi.

Bacaan chat otomatis mengecualikan riwayat yang melewati 30 hari tanpa aktivitas. Jadwalkan `npm run db:chat:expire` setiap hari untuk menghapus data kedaluwarsa secara fisik. Pada lingkungan remote gunakan `npm run db:chat:expire -- --remote` dengan koneksi direct sesuai aturan di bawah. Pembersihan mempertahankan identitas Room Keluarga dan urutan pesan agar batas baca anggota tetap berlaku.

## Migrasi Remote & Transfer Data ke Neon

Untuk staging dan production (Neon PostgreSQL 17), gunakan `DATABASE_DIRECT_URL` atau `DATABASE_URL_UNPOOLED` (default integrasi Neon di Vercel) untuk koneksi direct non-pooler dengan TLS. Tooling menolak target `localhost` / `127.0.0.1` saat memakai flag `--remote`.

```bash
npm run db:migrate:remote
npm run db:verify:remote
```

Untuk menyalin data keuangan lokal ke PostgreSQL remote:

```bash
npm run db:dump:local
npm run db:reconcile
npm run db:restore:remote -- /tmp/kasin-local-backup.dump --confirm-remote
npm run db:reconcile:remote
```

Bandingkan output JSON `db:reconcile` dan `db:reconcile:remote` (jumlah akun, transaksi, saldo total, dan total per tipe) sebelum membuka akses produksi.
