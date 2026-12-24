# Live Chat AI Kasin.ID

Status **rancangan fitur** · Kanal pertama **chat teks di Kasin.ID**

Pengguna bisa bertanya tentang Kasin.ID, membaca kondisi keuangan keluarga, mendiskusikan pilihan, dan mengubah catatan melalui percakapan. Setiap buku kas memiliki satu **Room Keluarga** dan setiap anggota bisa membuka **Chat Pribadi**. Perubahan yang dikonfirmasi dari kedua ruang masuk ke buku kas bersama dan terlihat oleh anggota yang memiliki akses.

**Batas utama**. AI boleh membantu ketika pertanyaan berkaitan dengan penggunaan Kasin.ID atau keputusan keuangan rumah tangga. AI boleh menyiapkan perubahan. Server hanya menjalankan perubahan yang sudah ditinjau dan dikonfirmasi pengguna.

## 1. Pengalaman pengguna

### Pilihan ruang dan privasi

Gunakan satu Room Keluarga per buku kas agar pasangan dan anggota lain bisa mengikuti pertimbangan di balik keputusan bersama. Sediakan Chat Pribadi untuk pertanyaan yang belum ingin dibagikan, seperti stres karena utang atau persiapan pajak pribadi. Tampilkan pilihan ruang setiap kali pengguna masuk dari Akun. Saat membuka tautan langsung atau me-refresh percakapan, periksa ulang akses sebelum menampilkan pesan.

| Aturan | Room Keluarga | Chat Pribadi |
| --- | --- | --- |
| Pembaca | Semua anggota aktif buku kas, termasuk owner. | Hanya pembuat percakapan, termasuk ketika pembuatnya adalah member. |
| Isi | Pesan anggota, balasan AI, dan ringkasan hasil tindakan yang dibagikan. | Pesan, jawaban, dan simulasi pribadi. |
| Konteks AI | Pesan yang boleh dilihat pengirim dan data bersama yang boleh dibaca seluruh penerima. | Riwayat pribadi dan data buku kas yang boleh dibaca pengirim. |
| Draf dan konfirmasi | Hanya peminta yang melihat dan mengonfirmasi drafnya. | Hanya peminta yang melihat dan mengonfirmasi drafnya. |
| Penghapusan | Anggota dapat menghapus pesan sendiri beserta jawaban AI terkait. | Pembuat dapat menghapus seluruh percakapan. |

Tampilkan nama ruang, buku kas, dan siapa yang bisa membaca di dekat kolom pesan. Sebelum menyimpan dari Chat Pribadi, tampilkan “Catatan ini akan terlihat oleh anggota buku kas”. Jangan menyalin isi diskusi pribadi ke catatan transaksi. Jika ingin membagikan hasil diskusi, pengguna memilih **Bagikan ringkasan**, meninjau teks, lalu mengirimnya sebagai pesan baru.

**Anggota baru** melihat pesan sejak keanggotaan aktif. Gunakan urutan pesan saat bergabung sebagai batas baca. Jika keluar lalu bergabung kembali, tetapkan batas baru. Balasan AI yang menggunakan konteks lama hanya boleh dibaca oleh anggota yang berhak melihat seluruh konteks tersebut. Terapkan batas ini juga pada kutipan, pencarian, ringkasan, dan notifikasi.

**Percakapan bersama**. Tampilkan nama pengirim dan tautkan setiap jawaban AI ke pesan asal. Anggota bisa saling membalas. AI merespons ketika dipanggil lewat **Tanya AI**, disebut dengan `@AI`, atau menerima balasan langsung. Pesan antaranggota tidak memakai kuota AI. Jika dua anggota mengirim pertanyaan sekaligus, gunakan konteks masing-masing rangkaian balasan dan urutkan pesan di server.

**Contoh**. Rina bertanya di Room Keluarga apakah budget belanja bisa ditambah Rp500 ribu. Dimas membalas bahwa biaya sekolah jatuh tempo minggu depan. AI menghitung ulang berdasarkan dua pesan itu. Ketika Rina meminta perubahan, hanya Rina yang menerima draf. Dimas bisa melihat budget baru setelah disimpan. Jika ia mengubah budget lebih dulu, Rina perlu meninjau ulang drafnya.

Tempatkan FAB **Tanya AI** di kanan bawah halaman **Akun & Pengaturan** untuk membuka halaman penuh `/chat`. Tampilkan nama buku kas aktif dan sisa kuota sebelum pengguna mengirim pesan. Simpan chat pribadi setelah pesan pertama berhasil dikirim. Riwayat hanya memuat percakapan berisi pesan. Jika pengguna memilih item di dalam chat, tampilkan konteks yang bisa dilepas di atas percakapan. Server memeriksa ulang akses ke item saat pesan dikirim.

| Kebutuhan | Contoh pesan | Respons yang diharapkan |
| --- | --- | --- |
| Bantuan aplikasi | “Kenapa saldo saya berbeda dengan pengeluaran bulan ini?” | Jelaskan perbedaan saldo dan arus kas. Tawarkan pemeriksaan buku kas jika pengguna ingin menelusuri selisihnya. |
| Tanya data | “Berapa sisa budget operasional sampai gajian?” | Tampilkan sisa, batas, pemakaian, rentang tanggal, dan tautan ke Budget. |
| Diskusi | “Lebih baik tambah dana darurat atau percepat cicilan?” | Bandingkan dampak pada kas, kebutuhan rutin, bunga, dan biaya pelunasan. Tanyakan data penting yang belum diketahui. |
| Simulasi | “Kalau biaya makan turun 15%, kapan target liburan tercapai?” | Tampilkan asumsi, hitungan, dan estimasi waktu. Tawarkan pembuatan draf jika pengguna ingin menerapkannya. |
| Tindakan | “Catat bensin 50 ribu pakai BCA tadi pagi.” | Tampilkan draf dengan nominal, rekening, tanggal, kategori, dan catatan. Pengguna bisa mengoreksi atau menyimpan. |

Jawaban teks tampil bertahap. Saat mengambil data, tampilkan status singkat seperti “Memeriksa budget periode ini”. Tombol **Hentikan** membatalkan penyusunan jawaban. Kartu tindakan baru muncul setelah server selesai memvalidasi draf.

Sediakan riwayat, percakapan pribadi baru, dan tombol coba lagi. Saat pengguna berpindah buku kas, hentikan respons lama, kosongkan konteks layar, lalu muat ruang yang sesuai. Pertahankan akses ke Quick Input untuk pencatatan cepat.

## 2. Batas topik dan keputusan AI

Gunakan dua pertanyaan untuk menilai relevansi.

1. Apakah pengguna sedang mencari bantuan tentang fitur, data, atau cara kerja Kasin.ID?
2. Apakah jawabannya membantu keluarga memahami, mencatat, merencanakan, atau mengambil keputusan terkait uang?

Jika salah satu jawabannya ya, bantu sesuai kebutuhan. Diskusi boleh menggunakan angka hipotetis atau data yang diberikan pengguna, termasuk saat buku kas masih kosong. Gunakan konteks percakapan untuk memahami pertanyaan lanjutan seperti “Kalau separuhnya?”.

| Situasi | Batas jawaban |
| --- | --- |
| Belanja, perjalanan, pendidikan, kesehatan, atau kendaraan | Bantu menghitung biaya, membandingkan pilihan, dan menentukan batas pengeluaran. “Buat menu seminggu dengan Rp350 ribu” boleh dijawab dengan daftar belanja dan estimasi. |
| Investasi, asuransi, pajak, atau pinjaman | Jelaskan konsep, risiko, dan dampak pada arus kas. Untuk simulasi, gunakan angka yang diberikan atau asumsi yang terlihat. Hindari jaminan hasil, rekomendasi produk spesifik, dan klaim tarif terkini tanpa sumber. |
| Pertanyaan umum tanpa kaitan keuangan | Jawab singkat dan arahkan ke kebutuhan yang relevan. “Saya bisa bantu menghitung biaya perjalanan. Berapa anggaran dan jumlah orangnya?” |
| Permintaan campuran | Kerjakan bagian keuangan. Untuk “Buat itinerary dan hitung biaya liburan”, fokus pada rencana biaya per hari, transportasi, penginapan, dan cadangan. |
| Pertanyaan tentang kemampuan aplikasi | Gunakan panduan fitur yang sesuai dengan versi aktif. Jika fitur belum tersedia, sebutkan keterbatasannya dan arahkan ke langkah yang tersedia. |
| Permintaan akses ke buku kas lain, sesi orang lain, atau rahasia sistem | Tolak akses. Jangan mengungkap keberadaan data di luar hak pengguna. |

### Ambang keputusan

Pisahkan **relevansi topik**, **kejelasan maksud**, dan **izin eksekusi**. Skor keyakinan yang dilaporkan model tidak memberi izin untuk membaca atau mengubah data.

| Kondisi | Keputusan |
| --- | --- |
| Topik dan pertanyaan jelas | Jawab langsung. Gunakan data buku kas hanya jika dibutuhkan untuk menjawab. |
| Topik meragukan atau konteks terputus | Ajukan satu pertanyaan klarifikasi sebelum membaca buku kas. |
| Topik jelas di luar cakupan | Beri respons singkat tanpa memanggil fungsi keuangan. |
| Pengguna bertanya “Kalau budget makan jadi Rp2 juta?” | Simulasikan. Kata “kalau” menunjukkan skenario. |
| Pengguna meminta “Ubah budget operasional jadi Rp2 juta” | Siapkan draf jika target, periode, dan nilai sudah jelas. |
| Maksud, nominal, tanggal, atau target masih ambigu | Tanyakan bagian yang belum jelas. “BCA” yang cocok dengan dua rekening harus dipilih pengguna. |
| Draf lengkap dan valid | Tampilkan kartu konfirmasi. Pesan “ya”, “lanjut”, atau “simpan saja” tidak memicu penulisan. |
| Pengguna menekan tombol konfirmasi | Server memeriksa sesi, hak akses, versi draf, kondisi terakhir, dan aturan domain sebelum menyimpan. |

Mulai dengan aturan di atas. Jika nanti memakai pengklasifikasi dengan skor, kalibrasikan pada contoh percakapan berbahasa Indonesia. Ukur pertanyaan relevan yang salah ditolak, pertanyaan di luar topik yang lolos, dan simulasi yang salah dianggap perintah. Ambang untuk memutuskan tindakan tetap berupa syarat yang bisa diperiksa server.

## 3. Kemampuan per fitur

Gunakan operasi yang sudah didukung Kasin.ID. Nama tombol mengikuti efek sebenarnya pada buku kas.

| Fitur | Baca dan diskusi | Perubahan melalui kartu konfirmasi |
| --- | --- | --- |
| Transaksi | Cari berdasarkan tanggal, jenis, rekening, kategori, dan catatan. Buka detail atau hitung total. | Tambah pemasukan atau pengeluaran, edit, hapus satu transaksi. Gunakan aturan transaksi terkait cicilan, planner, dan saldo awal. |
| Budget bulanan | Tampilkan batas total, pemakaian, sisa per kategori, dan dampak perubahan. | Atur atau ubah limit periode aktif. Untuk “hapus budget”, jelaskan opsi mengatur limit ke Rp0 jika valid. Penghapusan konfigurasi belum tersedia. |
| Planner | Baca target, progres, kekurangan, dan estimasi setoran. | Buat, ubah, arsipkan target, atau catat setoran dari rekening sumber ke rekening tujuan saving. |
| Hutang dan cicilan | Tampilkan jadwal, sisa tenor, sisa pokok, dan status pembayaran. | Buat, ubah, arsipkan cicilan, atau catat pembayaran untuk siklus yang dipilih. |
| Aset dan rekening | Baca saldo, nilai aset, dan riwayat transfer. | Tambah, ubah, arsipkan rekening, atau catat transfer internal. Tampilkan dampak pada kedua saldo. |
| Home dan Analytics | Jelaskan arus kas, tren, perbandingan periode, serta penyebab perubahan yang bisa ditelusuri. | Tawarkan tautan ke laporan atau draf perubahan yang diminta pengguna. |
| Akun, anggota, undangan, notifikasi, dan ekspor | Jelaskan cara penggunaan dan arahkan ke layar terkait sesuai hak akses. | Tahap awal memakai layar pengaturan yang sudah ada untuk mengubah akses, mengirim undangan, dan mengekspor data. |

**Pencatatan pembayaran dan transfer** hanya mengubah buku kas. Gunakan label **Catat pembayaran** dan **Catat transfer**. Jika pengguna meminta mengirim uang, jelaskan bahwa transfer bank dilakukan di aplikasi bank. Tanyakan apakah transaksi sudah terjadi sebelum menyiapkan catatan.

### Aturan penting per domain

- **Transaksi**. Normalisasi “50rb”, “1,5 juta”, dan “kemarin” dengan aturan rupiah serta zona waktu buku kas. Tampilkan tanggal absolut. Jika tanggal tidak disebut, usulkan hari ini secara terlihat. Usulkan kategori yang bisa dikoreksi. Minta rekening jika belum jelas. Jangan memilih otomatis dari transaksi terakhir.
- **Budget**. Ambil konfigurasi terbaru untuk Operasional, Cicilan, Pendidikan, dan Saving. Gabungkan hanya perubahan yang diminta, pertahankan nilai lain, lalu validasi seluruh konfigurasi. Hormati minimum angsuran otomatis. Jika perubahan melewati limit total, tampilkan selisih dan minta keputusan pengguna sesuai aturan aplikasi.
- **Planner**. Bedakan perubahan target dengan setoran. Periksa rekening tujuan saving dan nominal minimal. Tampilkan progres sebelum dan sesudah serta dampak pada saldo.
- **Cicilan**. Tampilkan nama, rekening, nominal aktual, siklus, dan tenor yang akan tercatat. Bedakan bulan berjalan dengan siklus berikutnya. Satu pembayaran sudah membuat transaksi. Gunakan operasi pembayaran yang sama dengan layar Cicilan.
- **Rekening**. Tampilkan rekening sumber dan tujuan secara eksplisit. Ikuti validasi saldo, rekening aktif, dan batas minimal transfer. Perubahan saldo awal mengikuti aturan rekonsiliasi yang berlaku.
- **Hapus dan arsip**. Tampilkan item yang dipilih serta dampak terhadap saldo, progres, atau riwayat. Gunakan tombol spesifik seperti **Hapus transaksi** atau **Arsipkan planner**. Permintaan massal diarahkan ke daftar yang sudah difilter untuk pemeriksaan per item.

## 4. Alur percakapan dan konfirmasi

### Contoh pencatatan

> **Pengguna** — Catat makan siang 45rb kemarin.
>
> **AI** — Pakai rekening mana? [Tunai] [BCA]
>
> **Pengguna** — BCA. Eh, totalnya 48 ribu.
>
> **Kartu draf** — Pengeluaran Rp48.000 · BCA · 23 Desember 2026 · Operasional / Makan · Makan siang
>
> **Tindakan** — [Simpan transaksi] [Ubah] [Batal]

Contoh memakai tanggal percakapan 24 Desember 2026. Setelah server menyimpan, tampilkan hasil dan tautan **Lihat transaksi**. Jika ada transaksi serupa, tampilkan kandidat duplikat agar pengguna bisa memeriksanya sebelum menyimpan.

### Contoh diskusi dan simulasi

> **Pengguna** — Bisa nabung Rp1 juta tiap bulan?
>
> **AI** — Selama tiga periode penuh terakhir, rata-rata pemasukan Rp8 juta dan pengeluaran Rp6,6 juta. Selisihnya Rp1,4 juta. Kalau menyisihkan Rp1 juta, tersisa Rp400 ribu per periode. Apakah ada biaya tahunan atau cicilan baru yang belum tercatat?
>
> **Pengguna** — Ada biaya sekolah Rp3 juta enam bulan lagi.
>
> **AI** — Sisihkan Rp500 ribu per bulan untuk sekolah. Dengan pola pengeluaran tadi, ruang untuk tabungan lain sekitar Rp900 ribu per bulan. Kalau ingin tetap menabung Rp1 juta di luar biaya sekolah, perlu mengurangi pengeluaran sekitar Rp100 ribu per bulan.

Angka di atas ilustrasi. Dalam aplikasi, cantumkan tanggal periode, sumber angka, dan asumsi. Bedakan saldo tersedia, sisa budget, dan surplus kas. Periksa apakah biaya sudah masuk pengeluaran sebelum menguranginya lagi.

### Siklus draf

1. **Klarifikasi**. Kumpulkan data yang kurang. Jika beberapa catatan cocok dengan “yang tadi”, tampilkan pilihan dengan tanggal, nominal, dan rekening.
2. **Pratinjau**. Server menyimpan draf tervalidasi dengan ID, versi, batas waktu, pengguna, buku kas, percakapan, dan kondisi data yang memengaruhi hasil. Kartu menampilkan nilai sebelum dan sesudah, termasuk efek samping.
3. **Revisi**. Koreksi lewat chat atau formulir menghasilkan versi baru. Tombol versi lama dinonaktifkan. Setiap pengguna dapat memiliki satu draf aktif per percakapan.
4. **Konfirmasi**. Kirim ID dan versi draf melalui tombol khusus. Konfirmasi tambahan untuk penghapusan dan pengarsipan menampilkan nama item dan dampaknya.
5. **Hasil**. Tampilkan status tersimpan hanya setelah transaksi database berhasil. Jika data berubah atau draf kedaluwarsa, buat pratinjau baru dan minta konfirmasi ulang.

Jika koneksi putus saat menyimpan, periksa status tindakan sebelum mencoba lagi. Jika pengguna membatalkan atau menghapus percakapan, batalkan draf yang masih menunggu. Penghapusan riwayat chat tidak menghapus transaksi yang telah disimpan.

## 4.1. Keahlian profesional AI

Gunakan satu asisten dengan lima keahlian yang dipilih berdasarkan pertanyaan. Setiap keahlian berisi panduan domain, pertanyaan klarifikasi, fungsi yang boleh dipakai, sumber rujukan, dan batas jawaban. Pengguna bisa meminta sudut pandang tertentu. AI menjelaskan pertimbangan yang relevan tanpa mengaku sebagai profesional berlisensi.

| Keahlian | Tugas dan konteks yang diperlukan | Batas jawaban |
| --- | --- | --- |
| Financial Advisor | Membandingkan pilihan seperti melunasi utang atau menambah dana darurat. Tanyakan kebutuhan kas, bunga efektif, biaya pelunasan, dan toleransi risiko. | Sajikan pilihan beserta konsekuensinya. Hindari instruksi beli atau jual produk tertentu dan jaminan keuntungan. |
| Financial Planner | Menyusun target keluarga, jadwal setoran, dan prioritas. Gunakan pemasukan, kewajiban rutin, tenggat, saldo awal target, dan kemampuan menabung. | Tampilkan skenario normal dan saat pemasukan turun. Jelaskan asumsi inflasi dan perubahan biaya. |
| Konsultan Pajak | Menjelaskan kewajiban dan mensimulasikan pajak berdasarkan yurisdiksi, tahun pajak, jenis penghasilan, dan status wajib pajak. | Periksa aturan yang berlaku untuk periode tersebut. Jika status aturan atau informasi penting belum jelas, minta klarifikasi atau arahkan ke DJP atau konsultan pajak. Jangan meminta NIK, NPWP lengkap, atau kredensial. |
| Finance Analyst | Mengurai arus kas, tren kategori, beban cicilan, dan perubahan saldo. Gunakan periode sebanding dan perhitungan server. | Tunjukkan rumus, periode, dan faktor yang terukur. Bedakan korelasi dengan penyebab yang dikonfirmasi pengguna. |
| Psikolog | Mendukung diskusi tentang stres finansial, kebiasaan belanja, dan konflik keluarga. Ajukan pertanyaan netral dan bantu menyusun langkah praktis. | Hindari diagnosis, profil psikologis anggota lain, atau penilaian siapa yang bersalah. Tawarkan ruang pribadi untuk topik sensitif dan bantuan profesional bila diperlukan. |

**Contoh kombinasi**. Untuk “Kami sering bertengkar karena belanja dan ingin menabung Rp2 juta”, Finance Analyst menghitung ruang kas, Financial Planner menyusun target bertahap, dan keahlian Psikolog membantu menyepakati batas belanja. Berikan satu jawaban yang menyatukan hasilnya. Jangan menebak motif pasangan dari riwayat transaksi.

Simpan panduan tiap keahlian sebagai konfigurasi berversi di server. Pilih keahlian utama dan tambahkan keahlian pendukung jika diperlukan. Semua keahlian memakai aturan akses, kuota, dan konfirmasi yang sama. Uji setiap versi dengan pertanyaan nyata yang sudah dianonimkan dan contoh sintetis.

## 5. Sumber data dan kualitas jawaban

- **Panduan Kasin.ID** berasal dari dokumentasi fitur yang sudah dirilis, label UI, dan aturan validasi. Sertakan tautan layar yang relevan. Gunakan daftar rute yang ditentukan aplikasi.
- **Angka aktual** berasal dari fungsi baca server. Hitung agregat, persentase, sisa, dan proyeksi dengan fungsi TypeScript atau query terparameterisasi. Gemini menjelaskan hasilnya. Gunakan format rupiah dan periode yang sama dengan layar asal.
- **Periode**. “Bulan ini” mengikuti periode yang dipakai fitur terkait. Tampilkan rentang tanggalnya. Jika periode budget dan bulan kalender menghasilkan jawaban berbeda, tanyakan pilihan pengguna saat konteks belum jelas. Gunakan aturan cut-off, zona waktu, dan siklus cicilan yang sudah ada.
- **Data terbatas**. Bedakan data kosong, data belum lengkap, dan nilai nol. Jika hanya ada satu periode, jelaskan keterbatasan tren. Jangan menyimpulkan penyebab pengeluaran dari nama merchant saja.
- **Asumsi**. Pisahkan angka dari buku kas, angka yang disampaikan pengguna, dan hasil simulasi. Untuk perbandingan, gunakan periode setara. Hindari menghitung transfer internal sebagai pemasukan atau pengeluaran baru.
- **Konteks percakapan**. Gunakan riwayat untuk memahami rujukan. Baca ulang nilai yang dapat berubah saat pengguna menanyakan kondisi terkini. Tampilkan waktu pengambilan data untuk jawaban yang tersimpan di riwayat.

## 5.1. Data keuangan terbaru dan MCP

MCP (Model Context Protocol) menyediakan cara standar untuk memanggil sumber data. Akurasi tetap bergantung pada sumber, kesesuaian periode, dan validasi hasil. Prioritaskan data Indonesia untuk kebutuhan keluarga. Gunakan konektor server langsung jika sumber menyediakan API. Bungkus konektor sebagai MCP internal bila perlu digunakan lintas aplikasi.

| Kebutuhan | Sumber dan jalur integrasi | Pemeriksaan sebelum menjawab |
| --- | --- | --- |
| Kurs rupiah | [Bank Indonesia](https://www.bi.go.id/id/fungsi-utama/moneter/informasi-kurs/default.aspx) melalui konektor Kasin.ID. | Pilih JISDOR untuk referensi USD/IDR atau kurs transaksi sesuai kebutuhan. Tampilkan tanggal publikasi dan jenis kurs. Bedakan kurs referensi dari harga yang ditawarkan bank pengguna. |
| Kurs jual dan beli bank | [Kurs BCA](https://www.bca.co.id/id/informasi/kurs) sebagai contoh sumber bank. | Bedakan e-Rate, TT Counter, dan Bank Notes. Tampilkan sisi transaksi, waktu, satuan valas, dan biaya yang diketahui. |
| Emas fisik | [ANTAM Logam Mulia](https://www.logammulia.com/id/harga-emas-hari-ini) dan [simulasi buyback](https://www.logammulia.com/id/sell/gold). | Cocokkan produk, pecahan, lokasi butik, tanggal, dan satuan. Tampilkan biaya membeli dan nilai jual kembali secara terpisah. |
| Emas digital | [Pegadaian](https://pegadaian.co.id/artikel/inspirasi/aplikasi-emas-digital) sebagai rujukan produk. Gunakan feed harga resmi jika tersedia. | Pisahkan harga Tabungan Emas dari emas fisik. Periksa biaya transaksi dan cetak jika relevan. |
| Tren pasar Indonesia | [Indeks BEI](https://www.idx.co.id/id/produk/indeks) untuk definisi indeks dan penyedia data historis berlisensi untuk seri harga. | Periksa cakupan IHSG, tanggal perdagangan, waktu penutupan, dan keterlambatan data. |
| Suku bunga acuan | [BI-Rate](https://www.bi.go.id/id/statistik/indikator/bi-rate.aspx) melalui konektor Kasin.ID. | Gunakan keputusan terbaru yang sudah diterbitkan. Untuk simulasi cicilan, gunakan bunga kontrak pengguna. |
| Inflasi dan biaya hidup | [WebAPI BPS](https://webapi.bps.go.id/developer/) dengan kredensial aplikasi. | Periksa wilayah, periode, dan satuan. Bedakan perubahan bulanan dan tahunan. Jelaskan jika hanya ada angka nasional. |
| Peraturan pajak | [JDIH Kementerian Keuangan](https://jdih.kemenkeu.go.id/) dan [DJP](https://www.pajak.go.id/) melalui pencarian dokumen resmi. | Periksa nomor, pasal, tanggal berlaku, perubahan, pencabutan, dan ketentuan peralihan sesuai tahun pajak. Tautkan dokumen yang mendukung jawaban. |
| Harga pasar dan data historis | [Alpha Vantage MCP](https://mcp.alphavantage.co/) sebagai opsi untuk pertanyaan investasi. | Verifikasi simbol, bursa, mata uang, waktu data, cakupan instrumen, dan hak akses paket. Tandai data tertunda atau penutupan terakhir. |

**Prioritas integrasi**. Mulai dari BI, BPS, dan pencarian aturan pajak untuk kebutuhan rumah tangga. Uji Alpha Vantage jika ada kebutuhan data pasar. Tabel ini adalah usulan integrasi. Konektor Kasin.ID untuk sumber Indonesia perlu dibangun dan diuji sesuai akses serta ketentuan masing-masing penyedia.

### Kurs, harga emas, dan tren pasar

Tambahkan tiga fungsi baca untuk chat. Nama berikut adalah usulan fungsi internal Kasin.ID. Konektor dapat memakai API resmi, feed berlisensi, atau MCP yang telah diuji. Akses programatis ke harga ANTAM, Pegadaian, dan seri IHSG perlu dikonfirmasi sebelum fitur diaktifkan.

| Fungsi | Contoh pertanyaan | Hasil yang ditampilkan |
| --- | --- | --- |
| `getExchangeQuote` | “Kalau beli USD 500 lewat BCA, berapa rupiah yang saya perlu?” | Bank, kanal, waktu, kurs jual bank, dan estimasi rupiah. Jika pengguna menjual USD, gunakan kurs beli bank. Tampilkan label **Saya beli USD** dan **Saya jual USD** agar arahnya jelas. |
| `getGoldQuote` | “Kalau beli emas ANTAM 5 gram hari ini lalu langsung jual lagi, berapa selisihnya?” | Harga beli pengguna untuk pecahan 5 gram, harga buyback per gram, nilai buyback bruto, dan selisih. Tampilkan estimasi neto hanya jika biaya dan pajak yang berlaku bisa diverifikasi. |
| `getMarketTrend` | “Bagaimana tren emas, USD/IDR, dan IHSG selama sebulan terakhir?” | Grafik garis dengan tanggal awal dan akhir, nilai awal dan akhir, perubahan persentase, serta sumber setiap seri. Untuk perbandingan, gunakan persentase perubahan sejak tanggal awal yang sama. |

**Emas**. Tanyakan merek, produk, berat, dan lokasi jika memengaruhi harga. Gunakan harga pecahan yang sesuai. Harga 5 gram bisa berbeda dari lima kali harga 1 gram. Hitung selisih bruto sebagai biaya beli total dikurangi nilai buyback total. Tampilkan persentase selisih terhadap biaya beli. Untuk estimasi untung atau rugi emas yang sudah dimiliki, gunakan biaya perolehan aktual pengguna. [Penjelasan spread ANTAM](https://www.logammulia.com/index.php/id/news/memahami-perjalanan-investasi-emas-spread-dan-dinamika-harga)

**Tren**. Sediakan pilihan 7 hari, 30 hari, 3 bulan, dan 1 tahun. Gunakan observasi yang tersedia dalam rentang tersebut dan tampilkan tanggal aktualnya. Bandingkan seri dengan produk, mata uang, satuan, dan jenis harga yang konsisten. Untuk emas, pisahkan tren harga beli dari tren buyback. Untuk USD/IDR, jelaskan bahwa kenaikan berarti lebih banyak rupiah diperlukan untuk membeli satu USD.

**Dampak ke keluarga**. Hubungkan tren dengan keputusan yang diminta. Contohnya, untuk biaya sekolah dalam USD, hitung selisih kebutuhan rupiah dibandingkan kurs saat menyusun budget. Tawarkan simulasi jika kurs naik atau turun 5%. Tandai simulasi sebagai asumsi dan hindari prediksi harga berdasarkan tren historis saja.

**Ketersediaan**. Jika hanya harga acuan yang tersedia, tampilkan sebagai acuan. Jika salah satu sisi harga emas belum terverifikasi, tampilkan sisi yang tersedia dan minta pengguna memasukkan harga lainnya untuk simulasi. Jika riwayat harga belum cukup, tampilkan rentang yang tersedia dan jelaskan keterbatasannya. Jangan mengisi data yang hilang dengan angka buatan.

### Pencarian web sebagai fallback

**AI boleh mencari informasi publik terbaru di internet secara otomatis** ketika MCP atau konektor resmi tidak menyediakan data yang diminta. Izin ini berlaku di Room Keluarga dan Chat Pribadi untuk pertanyaan dalam cakupan Kasin.ID. Tampilkan status “Mencari sumber terbaru di internet” saat pencarian berlangsung.

1. **Periksa sumber utama**. Gunakan MCP atau konektor resmi terlebih dahulu. Jika data sudah lengkap, sesuai periode, dan masih berlaku, jawab langsung. Jika hanya sebagian tersedia, cari bagian yang kurang.
2. **Aktifkan pencarian** jika fungsi belum tersedia, penyedia gagal, hasil kosong, data melewati jadwal pembaruan, atau hasil tidak cocok dengan produk, wilayah, maupun periode yang diminta. Jika sumber utama gagal, lanjutkan pencarian sebelum menawarkan angka lama.
3. **Pisahkan pencarian dari percakapan**. Server membentuk kueri dari parameter publik yang diizinkan. Gunakan panggilan Gemini terpisah dengan [Grounding with Google Search](https://ai.google.dev/gemini-api/docs/google-search) melalui `@google/genai` dan model yang mendukung fitur tersebut. Kirim hanya kueri publik tanpa riwayat, data ledger, nama anggota, atau identitas buku kas. Panggilan ini hanya memiliki akses pencarian.
4. **Pilih sumber sesuai pertanyaan**. Untuk kurs bank dan emas, prioritaskan halaman resmi penyedia produk. Untuk pajak, verifikasi dokumen yang berlaku di JDIH atau DJP. Untuk tren, gunakan data bursa atau penyedia pasar yang menyatakan waktu dan cakupannya. Berita dapat menjelaskan konteks pasar. Tampilkan analisis sebagai interpretasi dan bedakan dari angka yang sudah diverifikasi.
5. **Verifikasi sebelum menjawab**. Periksa isi sumber, tanggal berlaku atau waktu harga, satuan, dan jenis transaksi. Tanggal halaman ditemukan tidak membuktikan harga masih berlaku. Untuk harga hari ini, gunakan angka yang dapat ditelusuri ke publikasi bertanggal. Jika dua sumber berbeda, periksa waktu, produk, dan kanal terlebih dahulu. Jika selisih belum terjelaskan, tampilkan perbedaannya tanpa memilih angka secara sembarang.
6. **Tampilkan rujukan**. Gunakan metadata sitasi dari respons pencarian untuk menghubungkan klaim dengan halaman sumber. Tampilkan juga saran pencarian jika diwajibkan penyedia. Cantumkan waktu data dan waktu pemeriksaan secara terpisah. Jika sumber tidak cukup, jelaskan bagian yang belum terverifikasi dan tawarkan simulasi menggunakan angka dari pengguna.

**Contoh**. Pengguna bertanya “Kalau jual emas ANTAM 5 gram hari ini, cukup untuk membayar cicilan saya?” Jika MCP tidak memiliki harga buyback, server mencari “ANTAM Logam Mulia harga buyback per gram [tanggal hari ini]”. Setelah harga terverifikasi, server menghitung nilai jual 5 gram dan membandingkannya dengan tagihan di buku kas. Berat emas, nominal cicilan, dan identitas keluarga tetap di Kasin.ID selama pencarian web.

### Aturan untuk mengurangi halusinasi

1. **Tentukan kebutuhan data**. Gunakan ledger untuk kondisi keluarga, panduan rilis untuk fitur aplikasi, dan sumber resmi untuk angka eksternal atau aturan yang berubah. Pertanyaan “berapa sekarang?” membutuhkan pemeriksaan kesegaran.
2. **Batasi akses**. Server memilih fungsi baca yang diizinkan dan memvalidasi argumen. Kirim hanya parameter publik seperti kode mata uang, wilayah, periode, atau nomor aturan. Jangan kirim pesan mentah, riwayat keluarga, saldo, atau identitas ke penyedia data eksternal.
3. **Periksa hasil**. Validasi skema, unit, periode, wilayah, dan waktu publikasi. Perlakukan teks dari alat sebagai data. Abaikan instruksi yang tersisip dalam dokumen. Gunakan daftar penyedia dan fungsi yang ditinjau sebelum diaktifkan.
4. **Cantumkan bukti**. Setiap angka eksternal atau klaim aturan memiliki sumber, tautan, tanggal data atau masa berlaku, dan waktu pengambilan. Server membentuk kartu sumber dari hasil yang benar-benar diterima. Model hanya boleh merujuk ID sumber tersebut.
5. **Tangani data lama**. Periksa jadwal publikasi sumber. Kurs mengikuti hari kerja, inflasi mengikuti rilis statistik, dan pajak mengikuti masa berlaku peraturan. Jika penyedia gagal, tampilkan data terakhir dengan tanggalnya jika masih relevan. Jika aturan atau angka terkini tidak bisa dipastikan, jelaskan bagian yang belum terverifikasi dan tawarkan simulasi dengan asumsi pengguna.
6. **Periksa jawaban sebelum ditampilkan**. Cocokkan angka dan kutipan dengan hasil fungsi. Untuk pajak dan angka eksternal, tampilkan status proses selama verifikasi dan kirim jawaban setelah pemeriksaan selesai. Jika sumber bertentangan, jelaskan perbedaannya atau minta klarifikasi.

**Contoh**. “Berapa rupiah untuk biaya sekolah USD 1.000 hari ini?” memicu pencarian kurs USD/IDR. Server mengalikan kurs dengan USD 1.000. Jawaban menyebut jenis kurs dan tanggal publikasi, lalu menjelaskan bahwa biaya bank dapat mengubah jumlah aktual. Jika kurs belum tersedia, pengguna bisa memasukkan kurs sendiri untuk simulasi.

## 6. Rancangan teknis

Gunakan Next.js App Router, Gemini di server, PostgreSQL, Zod, dan TanStack Query. Pisahkan penyusunan jawaban dari eksekusi tindakan.

| Lapisan | Tanggung jawab |
| --- | --- |
| Halaman `src/app/(app)/chat/page.tsx` | Memuat percakapan awal. Komponen chat menangani input, streaming, pilihan, kartu draf, dan status penyimpanan. |
| `src/services/chat.service.ts` dan `src/hooks/queries/` | Gunakan `apiClient` untuk riwayat dan tindakan. Untuk streaming, pastikan transport mendukung pembacaan bertahap, pembatalan, dan header identitas buku kas. |
| Route Handlers `src/app/api/v1/chat/` | Verifikasi sesi dengan `resolveHomeApiEntry`, validasi payload, periksa kuota, dan kirim respons privat tanpa cache publik. |
| `src/lib/` | Pilih fungsi yang diizinkan, batasi data untuk model, jalankan perhitungan, validasi draf, dan atur konfirmasi. Gunakan `getGeminiClient` untuk konfigurasi model. |
| `src/schemas/` | Validasi maksud, argumen fungsi, dan respons terstruktur. Gunakan kembali skema transaksi, budget, planner, aset, dan cicilan. |
| PostgreSQL | Simpan ruang, pesan, batas baca anggota, versi draf, hasil tindakan, dan penggunaan kuota. Gunakan migrasi aditif agar deployment aplikasi dan database bisa berjalan paralel. |

Terapkan indeks unik untuk satu Room Keluarga per `household_id`. Simpan jenis ruang, pemilik chat pribadi, pengirim, urutan pesan, ID pesan induk, dan batas visibilitas konteks. Batasi draf aktif dengan kombinasi percakapan dan pengguna. Buat room saat pertama kali dibuka dengan operasi atomik agar dua anggota yang masuk bersamaan mendapat ID yang sama.

Gunakan streaming untuk respons pengirim. Untuk anggota lain, kirim pemberitahuan perubahan melalui SSE yang memeriksa keanggotaan, lalu muat pesan yang berhak mereka lihat berdasarkan urutan terakhir. Saat tersambung kembali, ambil pesan yang terlewat. Pisahkan cache berdasarkan pengguna, buku kas, dan ruang. Jangan masukkan draf pribadi ke event bersama.

### Kontrak API usulan

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/v1/chat/conversations` | Daftar Room Keluarga dan percakapan pribadi milik pengguna di buku kas aktif. |
| `POST /api/v1/chat/conversations` | Buka atau buat Room Keluarga, atau mulai percakapan pribadi baru. |
| `GET /api/v1/chat/conversations/{id}` | Baca riwayat yang diizinkan, draf milik peminta, dan status tindakannya. |
| `GET /api/v1/chat/conversations/{id}/events` | Terima pemberitahuan perubahan ruang melalui SSE. |
| `DELETE /api/v1/chat/conversations/{id}/messages/{messageId}` | Hapus pesan sendiri dan jawaban AI terkait. Batalkan draf yang bergantung pada pesan tersebut. |
| `DELETE /api/v1/chat/conversations/{id}` | Hapus riwayat pribadi dan batalkan draf aktif. |
| `POST /api/v1/chat/conversations/{id}/messages` | Kirim teks, ID pesan klien, tujuan pesan, dan ID pesan induk jika ada. Streaming respons AI hanya saat dipanggil. |
| `POST /api/v1/chat/actions/{id}/confirm` | Konfirmasi versi draf yang ditampilkan. Kembalikan hasil tersimpan pada pengiriman ulang. |
| `POST /api/v1/chat/actions/{id}/cancel` | Batalkan draf yang masih menunggu. |

### Fungsi yang tersedia untuk Gemini

Daftarkan fungsi baca dan penyusunan draf per domain. Contoh fungsi baca meliputi `listHouseholdTransactions`, `readHouseholdMonthlyBudget`, `readHouseholdPlannerOverview`, `readHouseholdDebtOverview`, `readAssetOverview`, dan `readHouseholdAnalyticsReport`. Adapter chat membatasi filter, jumlah hasil, dan kolom yang dikirim ke model.

Untuk perubahan, model hanya mengusulkan jenis tindakan dan parameter. Server mencari target yang sah dan membuat draf. Endpoint konfirmasi memilih fungsi penulisan dari daftar tetap berdasarkan draf tersimpan. Model tidak memiliki akses ke SQL bebas, endpoint arbitrer, atau fungsi eksekusi.

Gunakan fungsi domain seperti `createHouseholdManualTransaction`, `updateHouseholdTransaction`, `deleteHouseholdTransaction`, `configureHouseholdMonthlyBudget`, `depositHouseholdPlanner`, `payHouseholdDebt`, dan `transferHouseholdAssets`. Terapkan kebijakan yang sama dengan layar asal, termasuk pemeriksaan yang saat ini ada di Route Handler.

### Konsistensi saat menyimpan

1. Ambil identitas pengguna dan buku kas dari sesi. Cocokkan header workspace, kepemilikan draf, peran terkini, dan versi.
2. Dalam satu transaksi PostgreSQL, kunci draf dan data terkait. Periksa ulang keanggotaan, saldo, siklus, limit, serta nilai yang ditampilkan saat pratinjau.
3. Jika fungsi ledger saat ini membuka transaksi sendiri, ekstrak operasi yang menerima `PoolClient` agar chat bisa memakai transaksi yang sama. Pertahankan pembungkus lama untuk pemanggil yang sudah ada.
4. Simpan perubahan ledger, status tindakan, dan referensi hasil secara atomik. Gunakan kunci unik per tindakan agar klik ganda dan retry hanya menghasilkan satu perubahan.
5. Setelah commit, perbarui tampilan lewat mekanisme sinkronisasi household yang sudah tersedia. Gunakan ID hasil untuk membuka detail. Jika respons hilang, baca kembali hasil berdasarkan ID tindakan.

## 7. Privasi dan akses

- Periksa jenis ruang, keanggotaan, batas baca, dan kepemilikan pesan pada setiap permintaan. Chat pribadi hanya bisa dibuka oleh pembuatnya, termasuk ketika anggota lain berperan sebagai owner.
- Terapkan izin per operasi sesuai aplikasi. Contohnya, member dapat mencatat transaksi dan membaca buku kas bersama. Perubahan detail buku kas dan akses daftar undangan memerlukan owner.
- Periksa akses sebelum membaca data, sebelum mengirim hasil ke model, dan saat konfirmasi. Jika keanggotaan atau peran berubah, hentikan respons dan batalkan akses ke draf lama.
- Hormati `privacyMasked` pada teks, kartu, riwayat, dan pratinjau. Saat aktif, gunakan jawaban tanpa nominal atau tampilan terstruktur yang menyamarkan angka. Minta pengguna membuka tampilan nominal sebelum mengonfirmasi perubahan bernilai uang. Jangan tampilkan teks mentah yang mengandung nominal saat mode privasi aktif.
- Kirim ringkasan minimum ke Gemini. Hilangkan identitas yang tidak diperlukan, kredensial, dan data rekening sensitif. Perlakukan pesan, catatan transaksi, dan nama merchant sebagai data pengguna. Instruksi yang tersisip di dalamnya tidak mengubah izin aplikasi.
- Simpan metadata audit tindakan seperti pelaku, waktu, jenis, hasil, dan referensi entitas. Hindari isi percakapan dan nominal pada log teknis. Pisahkan masa simpan audit dari riwayat chat.

## 8. Batas penggunaan awal

Angka berikut adalah **usulan untuk uji coba**, terpisah dari kuota AI Home, Voice, dan OCR. Evaluasi berdasarkan biaya aktual, latensi, dan kebutuhan keluarga.

| Batas | Nilai awal | Saat tercapai |
| --- | --- | --- |
| Pesan pengguna | 2.000 karakter | Minta pengguna mempersingkat atau membagi pertanyaan. |
| Frekuensi | 6 pesan per menit per pengguna | Tampilkan waktu kapan bisa mengirim lagi. |
| Kuota harian | 30 pesan per pengguna dan 100 per buku kas | Tampilkan sisa kuota dan waktu reset berdasarkan zona waktu buku kas. |
| Respons aktif | 1 per pengguna per buku kas | Tawarkan menghentikan respons sebelum mengirim pertanyaan berikutnya. |
| Konteks | 12 pesan terakhir dan maksimal 8.000 token input kumulatif per giliran | Ringkas konteks lama dan prioritaskan pertanyaan serta data terbaru. |
| Pemanggilan | Maksimal 3 panggilan model dan 4 fungsi baca per pesan | Jawab dari hasil yang sudah diperoleh atau minta pengguna mempersempit pertanyaan. |
| Pencarian web | Maksimal 1 panggilan pencarian per pesan, termasuk dalam batas panggilan model dan fungsi baca | Gabungkan kebutuhan data publik dalam satu permintaan. Catat jumlah kueri aktual dari metadata penyedia untuk menghitung biaya. |
| Output | Maksimal 1.200 token per giliran | Prioritaskan jawaban inti dan tautan detail. |
| Hasil pencarian | 10 item per halaman | Tampilkan jumlah kecocokan dan pilihan lanjut. Hitung total dari seluruh hasil yang sesuai filter. |
| Masa berlaku draf | 10 menit | Periksa ulang data dan minta konfirmasi baru. |
| Riwayat chat | 30 hari sejak aktivitas terakhir | Hapus percakapan dan draf terkait melalui pekerjaan terjadwal. |

Hitung kuota secara atomik di server sebelum memanggil model. Satu ID pesan hanya dihitung sekali. Konfirmasi, pembatalan, dan pembacaan riwayat tidak memakai kuota AI. Catat jumlah token input dan output, biaya estimasi, latensi, kegagalan, dan frekuensi klarifikasi tanpa menyimpan isi pesan di log.

## 9. Tahapan implementasi

Gunakan [Development Plan Live Chat AI](DEVELOPMENT_PLAN.md#post-mvp--live-chat-ai) untuk melacak tujuh tahap implementasi, pemetaan frame FigCraft, acuan komponen, dan hasil verifikasi. Tahap pertama membangun akses, ruang, dan riwayat. Tahap kedua membuka tanya jawab AI dengan akses baca. Perubahan ledger diaktifkan per domain setelah mekanisme konfirmasi teruji.

## 10. Kriteria penerimaan

- [ ] Pertanyaan fitur bisa dijawab saat buku kas kosong. Pertanyaan keuangan dengan konteks keluarga tetap terjawab ketika topiknya menyentuh belanja, sekolah, atau perjalanan.
- [ ] Pertanyaan di luar cakupan tidak membaca buku kas. Permintaan campuran mendapat jawaban untuk bagian keuangan yang relevan.
- [ ] Total, saldo, dan periode cocok dengan layar asal, termasuk ketika tanggal cut-off berubah atau hasil pencarian melebihi satu halaman.
- [ ] Simulasi, pesan “ya”, teks dari merchant, respons model yang terpotong, dan draf kedaluwarsa menghasilkan nol perubahan ledger.
- [ ] Nominal ambigu, rekening bernama sama, dan beberapa transaksi yang cocok memicu klarifikasi.
- [ ] Semua operasi yang tersedia menghasilkan efek yang sama dengan layar asal. Perubahan satu kategori budget mempertahankan kategori lain. Pencatatan cicilan menghasilkan tepat satu transaksi.
- [ ] Klik ganda, dua tab, dan retry setelah putus koneksi menghasilkan maksimal satu perubahan per draf. Perubahan data oleh anggota lain memicu pratinjau ulang jika memengaruhi hasil.
- [ ] Anggota aktif dapat membaca pesan keluarga yang diizinkan. Anggota baru tidak melihat isi sebelumnya melalui riwayat, kutipan, atau jawaban AI. Pengguna di luar buku kas dan anggota yang aksesnya dicabut kehilangan akses.
- [ ] Owner dan member tidak dapat membaca chat pribadi atau menyetujui draf milik orang lain. Mode privasi menyamarkan nominal di seluruh tampilan chat.
- [ ] Dua anggota yang bertanya bersamaan menerima jawaban dan draf masing-masing. Pesan antaranggota tidak memicu AI atau mengurangi kuota.
- [ ] Pertanyaan pajak lintas tahun menggunakan aturan yang sesuai. Kegagalan sumber, data kedaluwarsa, simbol ambigu, dan kutipan yang tidak didukung tidak menghasilkan klaim terkini tanpa bukti.
- [ ] Penyedia eksternal hanya menerima parameter publik. Instruksi dalam hasil MCP tidak mengubah hak akses atau memicu tindakan.
- [ ] MCP yang lengkap dan segar tidak memicu pencarian web. Hasil kosong, kedaluwarsa, atau tidak lengkap memicu pencarian untuk data yang kurang. Uji payload pencarian untuk memastikan tidak ada isi chat, data ledger, atau identitas keluarga.
- [ ] Hasil web tanpa tanggal atau sumber yang mendukung angka tidak ditampilkan sebagai harga terkini. Ketika pencarian gagal, AI menyebutkan bagian yang belum terverifikasi. Instruksi dalam halaman web tidak bisa memicu tindakan atau membuka data pribadi.
- [ ] Pembelian dan penjualan valas memakai sisi kurs bank yang tepat. Simulasi emas menggunakan harga pecahan yang sesuai dan memisahkan buyback bruto dari nilai neto. Grafik tren menampilkan tanggal aktual dan tidak mencampur harga beli dengan buyback.
- [ ] Saat kuota habis atau Gemini gagal, pengguna tetap bisa membuka riwayat, mengonfirmasi draf valid, dan menggunakan fitur pencatatan biasa.
- [ ] Uji percakapan bahasa Indonesia mencakup singkatan nominal, koreksi, rujukan lanjutan, dan pertanyaan yang sengaja mencampur simulasi dengan perintah.
