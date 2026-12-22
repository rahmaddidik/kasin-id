# Kasin.ID — Review UI, alur pengguna dan kesiapan database/API

**Rekomendasi** — Pertahankan empat tab dan satu FAB. Sebelum membekukan skema, sepakati bagaimana satu tindakan mengubah saldo, arus kas, budget dan progres. Pengguna seharusnya bisa mencatat dari layar mana pun dengan hasil yang sama.

Review statis atas [Figcraft](kasin-id.figcraft), [diagram relasi dan mutasi](database-design.drawio), [14 tabel DBML](database-schema.dbml), [rencana pengembangan](../DEVELOPMENT_PLAN.md), [komponen](../src/components/organisms), [validasi](../src/schemas) dan [service](../src/services). Figcraft memuat 29 frame produk dan 3 frame loading dalam 6 kelompok. Login dan beberapa overlay tambahan ditelusuri dari kode. Perilaku mock di bawah adalah temuan saat ini. Keputusan MVP dan kriteria uji adalah usulan. Belum ada pengujian visual pada perangkat atau pengujian API langsung.

## 1. Peta fitur dan sublayar

| Fitur | Layar dan titik masuk | Tujuan pengguna |
|---|---|---|
| Splash | 00, / | Masuk ke tujuan sesuai sesi |
| Login | /login, belum ada frame khusus | Masuk ke buku kas yang benar |
| Home | 01, /home · 18 notifikasi · 11 riwayat dan filter · 17 detail, edit dan hapus · drawer pengaturan | Cek kondisi, telusuri angka, koreksi catatan |
| Analytics | 07 laporan bulanan · 22 masuk vs keluar · 23 hari · 24 minggu · 25 tahun · 21 ekspor | Memahami perubahan dan membagikan laporan |
| Budget | 05 bulanan · 12 konfigurasi · 06 planner · 13 formulir target · 14 setor | Menentukan batas belanja dan menabung |
| Asset | 08 daftar · 19 formulir akun · 15 transfer · 28 pilih akun · 09 utang · 20 formulir cicilan · 16 bayar | Mengelola saldo dan kewajiban |
| FAB | 02 suara · 10 scan · 03 review · 04 pengeluaran · 26 pemasukan · 27 transfer | Mencatat satu atau banyak transaksi |
| Lintas fitur | 29 loading bermerek · 30 skeleton · 31 detail dan inline | Mengetahui apakah data sedang dimuat atau tindakan sudah tersimpan |

## 2. Alur dan kecocokan data per fitur

### Splash

- Buka aplikasi → periksa sesi di [halaman awal](../src/app/page.tsx) → ganti halaman ke Home atau Login. Tidak perlu tabel splash. Validasi keanggotaan saat memuat konteks pengguna.
- [SplashScreenView](../src/components/organisms/SplashScreenView.tsx) menunggu 1,35 detik atau ketukan setelah pemeriksaan sesi. Untuk kunjungan ulang, langsung lanjut jika tujuan siap. Pertahankan tautan detail saat login ulang. Bedakan sesi kedaluwarsa dan jaringan terputus agar kegagalan koneksi tidak terasa seperti logout.

### Login dan penggunaan pertama

- Username + password → autentikasi → muat profil → pilih household aktif → kembali ke halaman tujuan. Gunakan users, household_members dan households. default_household_id hanya valid jika masih ada keanggotaan. Profil juga membawa privacy_masked dan notification_settings.
- **Celah awal** — Login berhasil belum menjamin ada buku kas atau rekening. Untuk MVP dengan akun yang disediakan admin, buat household dan owner bersamaan. Jika hanya satu, langsung buka. Jika ada beberapa tanpa default valid, tampilkan pilihan. Jika tidak ada, tampilkan langkah memperoleh akses.
- Home kosong → **Tambah rekening pertama** → nama, jenis, saldo awal → **Catat transaksi**. Kode singkat dan subtitle dapat dihasilkan otomatis. Hindari memaksa setup budget, utang dan AI di awal.
- Tentukan siapa yang boleh mengubah cut-off, mengarsipkan akun dan mengoreksi transaksi anggota lain. DBML memberi default owner. Usulan default member dan owner ditetapkan eksplisit saat membuat household. Jangan menambah registrasi, undangan atau pemulihan password tanpa keputusan model distribusi akun.

### Home

| Alur | Data dan temuan | Rekomendasi |
|---|---|---|
| Pilih periode → lihat masuk, keluar, selisih → buka Analytics | transactions berdasarkan occurred_at. [Dashboard mock](../src/services/dashboard.service.ts) selalu menghitung kategori bulanan dan mengambil 10 transaksi terbaru lintas periode | Teruskan rentang ke Analytics. Beri judul eksplisit “Budget bulan ini” dan “Transaksi terbaru” bila blok ini tetap independen |
| Ketuk kategori → telusuri transaksi penyusun | category_group dan sub_category tersedia. Filter form baru mencakup tipe, akun dan sumber | Bawa kategori dan tanggal sebagai filter aktif yang bisa dilepas. Jumlah hasil harus bisa direkonsiliasi dengan kartu asal |
| Riwayat → cari/filter → detail → edit/hapus | transactions, accounts, transaction_items, bukti dan pembuat. [Filter mock](../src/services/transaction.service.ts) hanya memeriksa accountId | Sertakan target_account_id agar transfer masuk ditemukan. Tampilkan arah dan kedua rekening. Pertahankan filter dan posisi setelah kembali |
| Buka lonceng → baca satu/semua → buka tujuan | notifications.user_id kosong berarti siaran. is_read tunggal membuat status terbagi | MVP buat satu baris per penerima dengan user_id wajib. Alternatif untuk siaran besar gunakan notification_reads(notification_id, user_id, read_at). Hitung badge per pengguna |
| Pengaturan → ubah workspace, cut-off, privasi, pengingat → keluar | households untuk pengaturan bersama, users dan notification_settings untuk preferensi pribadi | Pisahkan “Keluarga” dan “Pribadi”. Tampilkan tanggal efektif perubahan siklus. Bersihkan cache dan draf saat berganti pengguna |

**Hierarki Home** — Utamakan “Sisa aman hari ini” jika budget sudah siap, disertai cara menghitung. Jika belum ada budget, prioritaskan arus kas bersih dan satu ajakan mengatur budget. Tampilkan satu insight yang bisa ditindaklanjuti. Simpan grafik lengkap di Analytics. Bedakan saldo sekarang dari hasil suatu periode.

### Analytics

- Pilih hari/minggu/bulan/tahun → geser periode → bandingkan tren bersih atau masuk vs keluar → lihat kategori, skor dan rekomendasi → ekspor PDF/CSV atau bagikan ringkasan WhatsApp.
- Agregasi transactions untuk KPI, titik grafik dan kategori. Pisahkan transfer tabungan dari komposisi belanja. Perbandingan periode berjalan harus setara, misalnya tanggal 1–12 terhadap 1–12 sebelumnya. Saat pembanding nol tampilkan “Belum ada pembanding”. Tandai proyeksi dan keluarkan dari total aktual.
- [Service Analytics](../src/services/analytics.service.ts) masih mencampur perhitungan dan angka contoh. Gunakan satu hasil agregasi untuk Home, grafik, ringkasan dan ekspor. ai_insights menyimpan hasil per household dan periode. Segarkan jika transaksi berubah termasuk periode lama saat tanggal diedit. Tampilkan laporan meski AI gagal.
- Ekspor memakai periode yang sedang dilihat, opsi tren enam bulan dan rekomendasi sesuai [schema](../src/schemas/export.schema.ts). Tampilkan pratinjau nominal sebelum berbagi, terutama saat privasi aktif. Tidak perlu tabel ekspor untuk unduhan langsung.

### Budget

- Bulanan → lihat alokasi, realisasi dan sisa → buka kategori → atur empat pos → simpan per siklus. monthly_budgets mendukung ini. monthly_sub_category_budgets tersedia tetapi [form](../src/schemas/budget.schema.ts) hanya menyimpan empat total. MVP tampilkan rincian aktual tanpa input batas per subkategori. Bedakan belum diatur dengan batas sengaja nol.
- Cicilan tersinkron → tampilkan komponen otomatis dari utang aktif dengan auto_sync_budget → pengguna mengatur sisanya. Jangan menjumlahkan angsuran dua kali jika sudah masuk total. [Mock](../src/services/budget.service.ts) mencocokkan nama. Gunakan debt_id dan siklus agar ganti nama tetap aman.
- Usulan “Sisa aman hari ini” = sisa pos operasional dibagi hari tersisa termasuk hari ini, dibulatkan ke bawah dan minimum nol. Tampilkan kelebihan belanja terpisah. Jelaskan bahwa ini batas budget, bukan saldo rekening.
- Planner → tambah/edit target → pilih bulan tujuan → lihat estimasi per bulan → setor dari A ke B → progres dan realisasi Saving bertambah sekali. planners.target_date cukup. Simpan akhir bulan pilihan dan turunkan durasi serta label. Saat ini durasi dan estimasi bulan bisa saling bertentangan.
- Setoran memerlukan dua akun berbeda. Jika hanya satu, tawarkan tambah tujuan. Definisikan progres MVP sebagai total setoran terhubung melalui planner_id. Jika pengguna bisa memakai saldo tujuan lagi, beri label “Total disetor”. Untuk menampilkan dana yang masih tersedia per target diperlukan alur penarikan atau realokasi.

### Asset

- Daftar akun → tambah/edit → pilih apakah masuk total → arsipkan. accounts sudah memuat jenis, saldo, tanda inklusi dan archived_at. Sebut “Total aset” karena [kalkulasi](../src/utils/cashflow.ts) belum mengurangi kewajiban. Saat arsip, minta pindahkan sisa saldo dan ganti rekening default cicilan. Pertahankan nama akun di riwayat.
- Transfer → pilih asal dan tujuan → masukkan nominal → periksa saldo sesudah → simpan. Gunakan operasi yang sama dari Asset dan FAB. Transfer internal netral untuk arus kas. Total yang ditampilkan bisa berubah jika hanya satu akun masuk total. Jelaskan ini di pratinjau.
- Utang → tambah cicilan → pilih nominal, tenor, jatuh tempo, akun dan sinkronisasi → bayar → pilih siklus → lihat tenor, sisa dan status. debts + debt_payments + transactions sesuai untuk satu pembayaran penuh per siklus. Kunci unik saat ini tidak mendukung pembayaran parsial.
- [Mock utang](../src/services/debt.service.ts) menghitung remaining_principal dari angsuran × tenor. Untuk cicilan berbunga nilai itu mencakup bunga. Gunakan “Sisa angsuran” dan remaining_installment_total untuk model sederhana. Dukung utang yang sudah berjalan dengan input tenor terbayar. Jangan menyiratkan autodebit bank bila aplikasi hanya mencatat manual.
- Tampilkan “Bayar sekarang untuk Desember” dengan tanggal debit aktual. Simpan periode tagihan di debt_payments dan tanggal uang keluar di transactions. Bedakan “Sudah dibayar bulan ini” dengan “Lunas” untuk seluruh utang.

### FAB Input Transaction

| Jalur | Alur minimum | Kontrak data |
|---|---|---|
| Manual keluar | Nominal → kategori → cek akun → simpan | expense, account_id sumber, subkategori, occurred_at. Catatan opsional |
| Manual masuk | Nominal → sumber pemasukan → cek tujuan → simpan | income, account_id penerima. Sumber seperti Gaji terpisah dari pos Saving |
| Transfer | Asal → tujuan → nominal → simpan | transfer, account_id dan target_account_id berbeda. Tawarkan kaitkan target bila relevan |
| Suara | Ketuk rekam → izinkan mikrofon → bicara → tinjau → simpan | voice_ai, satu atau beberapa draf. Konfirmasi rekening yang belum pasti |
| Scan | Struk atau mutasi → kamera/unggah → tinjau item atau beberapa baris → simpan | scan_ai, transaction_items untuk rincian struk, satu transaksi per mutasi yang dipilih. Hindari menghitung item sebagai transaksi tambahan |
| Review AI | Koreksi nominal, tipe, tanggal dan akun → buang baris salah → simpan pilihan | [Draf](../src/lib/aiReviewStore.ts) di sessionStorage cukup untuk MVP satu tab. Validasi ulang di server. Kosongkan setelah sukses dan pertahankan saat gagal |

- [QuickInputSheet](../src/components/organisms/QuickInputSheet.tsx) mulai di suara bila mode kosong. Ingat metode terakhir. Untuk pengguna baru uji Manual dengan fokus nominal, tanggal hari ini dan rekening terakhir yang masih aktif. Tampilkan akun sebelum simpan. Minta izin ketika pengguna memilih rekam atau kamera.
- [Schema AI](../src/schemas/ai.schema.ts) belum membawa tanggal pada hasil parser awal, sementara review mewajibkannya. Tambahkan tanggal opsional per baris dan tandai tanggal hasil asumsi. Sorot nominal, rekening atau tanggal yang perlu dicek. Waspadai dua sisi mutasi transfer yang diimpor dari dua bank.
- Jika izin ditolak, sediakan Manual atau Unggah. Jika saldo tidak cukup, tunjukkan kekurangan tepat di dekat akun. Setelah berhasil tampilkan “Rp50.000 dicatat dari BNI · Lihat detail”. Hindari konfirmasi kedua untuk pengeluaran biasa.

## 3. Keputusan prioritas sebelum migrasi

| Prioritas | Bukti dan risiko | Keputusan yang disarankan |
|---|---|---|
| P0 · Saldo awal | [Asset service](../src/services/asset.service.ts) membuat income saat tambah akun dan menimpa saldo saat edit. Saldo lama Rp5 juta terlihat seperti pemasukan baru | Simpan opening_balance terpisah, inisialisasi balance sekali. Kunci edit saldo langsung setelah ada mutasi. Jika koreksi diperlukan, catat penyesuaian dengan alasan di luar arus kas |
| P0 · Klasifikasi | [Income](../src/components/organisms/quick-input/ManualIncomePanel.tsx) memakai saving. [Expense](../src/components/organisms/quick-input/ManualExpensePanel.tsx) menawarkan Saving tetapi realisasi hanya menghitung transfer. Mock transfer memakai jenis investasi atau ID Jenius | Izinkan category_group kosong untuk income dan transfer biasa. Arahkan pilihan Menabung ke transfer. Ekspos is_saving_destination di form akun sebagai default, simpan klasifikasi final di transaksi. Hindari menghitung perpindahan antartabungan sebagai tabungan baru |
| P0 · Koreksi | [Form edit](../src/schemas/transaction.schema.ts) bisa mengganti tipe tanpa targetAccountId. Edit/hapus biasa dapat meninggalkan tenor atau progres lama | Batasi perubahan tipe ke/dari transfer hingga kedua akun tersedia. Untuk transaksi terkait, gunakan pembatalan khusus yang memulihkan saldo, siklus, status dan progres secara atomik. Sementara itu kunci aksi generik |
| P0 · Siklus | [Utilitas](../src/utils/cashflow.ts) memakai tujuh hari terakhir dan bulan kalender. Desain mingguan Sen–Min. households menyimpan cutoff_day tanpa zona waktu | Satu resolver rentang untuk semua laporan. Usulan Sen–Min, zona household default Asia/Jakarta, cut-off sebagai hari pertama, tanggal 29–31 dijepit ke akhir bulan pendek. Gunakan awal inklusif dan akhir eksklusif. Labeli siklus dengan bulan awal. Bekukan riwayat bila cut-off berubah |
| P0 · Integritas | Diagram sudah menggambarkan penguncian untuk transfer, bayar dan setor. FK satu kolom belum memastikan kesamaan household. Banyak CHECK masih berupa note | Validasi membership dan semua referensi dalam household yang sama. Terapkan constraint nyata, mutasi atomik, kunci akun dalam urutan tetap dan kunci idempotensi unik per household untuk retry termasuk batch AI |
| P1 · Data turunan | balance, paid_tenor, current_amount dan nilai pembayaran dapat berbeda dari transaksi | Tetapkan transaksi sebagai sumber mutasi. Rekonsiliasi saldo awal + mutasi, tenor awal + pembayaran, progres dari setoran. Pertahankan hubungan unik pembayaran dan transaksi |
| P1 · Kontrak form | merchant dan title wajib di DB tetapi tidak selalu diminta di input cepat. Batas nominal berbeda antarform | Bentuk judul dari subkategori bila kosong, izinkan merchant kosong. Gunakan rupiah bulat dan validasi konsisten untuk operasi sejenis. Pakai kode subkategori stabil jika label bisa diganti |

### Aturan satu tindakan, satu hasil

| Tindakan | Saldo | Arus kas | Efek lain |
|---|---|---|---|
| Saldo awal | Inisialisasi A | 0 | Tidak masuk budget |
| Gaji | A naik | Masuk | Tidak menambah Saving |
| Belanja | A turun | Keluar | Realisasi pos naik |
| Transfer biasa | A turun, B naik | 0 | Tidak menambah belanja |
| Setor planner | A turun, B naik | 0 | Saving dan progres naik satu kali |
| Bayar cicilan | A turun | Keluar sekali | Satu pembayaran, tenor dan realisasi siklus diperbarui |

Untuk FAB dan AI, saat pengguna memilih cicilan yang terdaftar, buka pembayaran dengan akun dan nominal terisi. Pengeluaran cicilan tanpa kaitan tidak boleh otomatis melunasi utang berdasarkan nama. Saat menyimpan satu batch, semua baris valid disimpan bersama atau seluruh batch dibatalkan dengan penanda baris gagal.

## 4. Urutan implementasi dan uji penerimaan

1. **Fondasi** — Sesi, household aktif, preferensi, periode dan rekening pertama. Uji dua anggota dengan status baca berbeda dan akses rekening lintas household ditolak.
2. **Transaksi inti** — Manual, transfer, riwayat, koreksi dan Home. Uji saldo awal A Rp5 juta dan B Rp0, gaji Rp2 juta, belanja Rp300 ribu, transfer biasa Rp500 ribu ke B. Hasil A Rp6,2 juta, B Rp500 ribu, total Rp6,7 juta, arus kas bersih Rp1,7 juta, Saving nol. Transfer muncul di riwayat kedua akun.
3. **Budget, planner dan utang** — Setor Rp200 ribu dari A ke B untuk target. Total aset dan arus kas tetap, progres naik Rp200 ribu. Ulangi request yang sama, hasil tetap. Batalkan dan verifikasi semua nilai kembali. Uji bayar siklus berikutnya hari ini dan dua anggota membayar siklus sama bersamaan.
4. **Analytics dan ekspor** — Uji cut-off 25. Transaksi 24 Desember pukul 23.59 WIB dan 25 Desember pukul 00.00 WIB masuk siklus berbeda. Uji Februari, pendapatan nol dan koreksi tanggal lintas periode. Cocokkan KPI Home, detail, grafik dan ekspor pada rentang identik.
5. **AI dan pemulihan** — Uji izin ditolak, struk buram, mutasi duplikat, saldo kurang pada baris terakhir dan timeout sesudah commit. Tidak ada catatan ganda. Data yang sudah diketik tetap tersedia ketika pengguna memperbaiki kesalahan.

**Uji usability sebelum perluasan fitur** — Minta pengguna baru mencatat makan, memindahkan uang ke tabungan dan menemukan pembayaran cicilan tanpa panduan. Amati apakah mereka tahu akun yang berubah, apakah transfer dianggap belanja dan bagaimana membatalkan kesalahan. Uji keyboard nominal terbuka, teks besar, kontras, area sentuh, tombol kembali, koneksi lambat dan kondisi kosong. Gunakan skeleton untuk muat awal, pertahankan angka sebelumnya saat refresh dan tunjukkan progres hanya pada aksi yang sedang diproses.
