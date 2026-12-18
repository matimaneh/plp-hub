# Pembahasan per halaman (mulai 18 Desember 2026)

Catatan permintaan Reza. Dikerjakan setelah semua halaman selesai dibahas dan urutannya disetujui.

## 1. Beranda
- Tata letak sudah oke.
- Peran "Super Admin" diganti namanya menjadi **Pengurus Utama** di seluruh aplikasi.
- Tulis kabar diperluas:
  - beberapa foto per kabar (galeri);
  - tautan dan tombol aksi (misalnya link siaran YouTube, tombol "Daftar sekarang");
  - jadwal terbit otomatis pada tanggal dan jam tertentu;
  - reaksi dari anggota.
- Panjang tulisan tetap dibatasi seperti sekarang (Reza tidak memilih tulisan panjang berformat).

## 2. Auction
- Koreksi ditunda. Reza ingin mencoba dulu.
- Siapkan **ruang latihan** di aplikasi asli: data contoh (pemain, squad, Gold), terpisah dari data asli, berlabel "Latihan" di setiap layar, bisa diulang dari awal. Dibuka oleh Pengurus Utama dan admin; PIC diajak lewat link undangan agar bisa bid dari HP sendiri. Dipakai juga untuk gladi resik.
- Ruang latihan dikerjakan lebih dulu dari daftar lain, supaya koreksi Auction bisa masuk.

## 3. Event
- Event jenis turnamen dibuat selengkap penyedia turnamen, dengan acuan Challonge (challonge.com).
- Format (semua yang ada di Challonge): Single Elimination, Double Elimination, Round Robin, Swiss, Group Stage / dua tahap (grup lalu bracket gugur), Leaderboard poin, dan Free For All. Free For All dan leaderboard poin dicatat terutama untuk MCGG (8 pemain per laga). Time Trial, Single Race, dan Grand Prix adalah format balapan; disediakan hanya jika tetap diminta.
- Peserta: pendaftaran bebas per turnamen (tim mendaftar sendiri, admin menyetujui), lengkap dengan roster, seeding, dan preview bracket sebelum dimulai.
- Skor: kapten/perwakilan tim melapor (boleh unggah screenshot hasil), Admin Turnamen mengesahkan sebelum bracket maju.
- Tambahan: jadwal per pertandingan (tanggal, jam, link siaran, tampil di Broadcast); klasemen dan statistik per musim; Best of per babak (contoh BO1 grup, BO3 semifinal, BO5 final); tampilan bracket layar penuh untuk siaran.

## 4. Lineup
- Menampilkan lineup turnamen yang sedang berlangsung. Turnamen selesai pindah ke **Riwayat** (hanya lihat). Jika lebih dari satu berjalan bersamaan, tampil tab, turnamen terdekat dibuka lebih dulu.
- Lineup utama dikunci saat turnamen dimulai. PIC boleh menukar inti dan cadangan per pertandingan sampai batas waktu sebelum laga; setiap pergantian tercatat.
- Setelah transfer disahkan, lineup ikut diperbarui otomatis: pemain keluar hilang dari squad lama, pemain masuk menempati slot yang ditinggalkan, PIC kedua squad diberi tahu dan masih bisa mengatur ulang. Lineup yang sudah diarsip tidak berubah.

## 5. Squad
- Siapkan tempat logo tim per squad (diunggah PIC atau admin). Detail aturannya dibahas nanti.

## 6. Transfer
- Sudah cukup seperti sekarang.

## 9. Pendaftaran (dibahas lebih awal)
- Setiap pendaftaran terikat ke satu event. Saat membuka pendaftaran, admin memilih untuk turnamen yang mana.
- Beberapa pendaftaran boleh buka bersamaan (misalnya dua turnamen berformat sama), masing-masing dengan batas tanggal dan kuota sendiri.
- Anggota melihat kartu pendaftaran yang buka (nama turnamen, format, jadwal, sisa kuota) lalu memilih. Admin melihat pendaftar terpisah per turnamen.

## 7. Timnas
- Halaman menjadi pusat kabar Timnas: berita/pembaruan, event, dan pertandingan Timnas.
- Roster tanpa kuota maksimal (saat ini sekitar 15-20 orang) dan bisa bertambah.
- Perombakan roster tercatat (masuk/keluar/tanggal).
- Squad seleksi: beberapa tim calon Timnas dengan daftar pemainnya, dijadwalkan sparring melawan Timnas saat ini.
- Jadwal dan hasil pertandingan Timnas (vs squad seleksi atau komunitas lain), bisa tampil di Broadcast.
- Kabar khusus Timnas memakai fitur kabar yang sama dengan Beranda (foto, tautan, reaksi).
- Reza akan mengirim daftar Timnas saat ini dan squad seleksi saat halaman dikerjakan, untuk dimasukkan langsung.

## 8. Pemain
- Pengurus Utama dan Admin Turnamen dapat mengunggah data ranking dari CSV atau Excel (dengan pratinjau dan laporan baris yang gagal sebelum disimpan). Penilaian manual per pemain tetap tersedia. Pencocokan pemain memakai member_id, bukan nickname.
- Atribut (skala 0.0-10.0): Farming & laning, Partisipasi teamfight, Mekanik & hero pool, Rotasi/objektif/komunikasi. Atribut lain boleh ditambah admin.
- Overall rating format satu desimal (contoh 9.6), dihitung otomatis dari rata-rata atribut, admin boleh mengoreksi angka akhirnya (koreksi tercatat di Log).
- Rating dan nilai kemampuan terlihat oleh semua anggota, tampil seperti kartu pemain.
- Template file contoh disediakan untuk diunduh.

## 10. Broadcast
- Admin Caster mendapat **ruang kendali siaran**: satu halaman untuk mengendalikan semua tayangan tanpa membuka tab lain, dengan tampilan khusus yang nyaman dan profesional.
- Alat siaran: OBS/Streamlabs. Disediakan link tayangan khusus untuk Browser Source (16:9, 1920x1080, tanpa menu, latar bisa transparan). Isi tayangan berganti mengikuti pilihan di ruang kendali secara langsung, tanpa caster menyentuh OBS. Tetap bisa dipakai lewat share screen.
- Adegan: Auction langsung; Pertandingan (Tim A vs Tim B, lineup, skor seri BO, bracket); Klasemen dan jadwal; Layar jeda (segera dimulai, istirahat, MVP, terima kasih, dengan hitung mundur).
- Link tayangan bersifat rahasia (bisa diganti bila bocor) dan tidak menampilkan data pribadi.

## 11. Merch
- Isian pesanan disusun per produk oleh Admin Merch: daftar pilihan (ukuran, lengan pendek/panjang, warna), isian teks (nama punggung), isian angka (nomor punggung), masing-masing boleh menambah harga. Pemesan hanya melihat isian produk itu. Contoh: kaos = ukuran + lengan; topi = tanpa pilihan/warna; jersey = ukuran + lengan + nama dan nomor punggung (cek nomor kembar per squad, batas tanggal ubah); stiker/mug = jumlah saja.
- Tabel ukuran dan galeri beberapa foto per produk.
- Pre-order dengan kuota minimal dan batang kemajuan; bila kuota tidak tercapai, pesanan batal dan dana dikembalikan (dicatat).
- Pilihan ambil di event (tanpa ongkir) selain dikirim.
- Rekap produksi untuk vendor menyesuaikan isian produk, unduh Excel.
- Batas waktu bayar otomatis dengan pengingat, lalu batal.
- Varian dan stok; stok berkurang otomatis, tanda habis.
- Laporan penjualan: pemasukan, pesanan per produk, yang belum lunas.

## 12. MCGG
- Tidak lagi "segera hadir". Tiga format:
  1. Free For All solo: 8 pemain per laga, peringkat menjadi poin (bawaan 1st=8 ... 8th=1, bisa diatur), dijumlah beberapa ronde.
  2. Leaderboard poin kumulatif per musim.
  3. Tim 4v4 (mode Alliance Battle di game): 8 pemain dibagi dua aliansi berisi 4; tiap pemain main papan sendiri; poin peringkat dijumlah per aliansi, total terbanyak menang. Laga 4v4 bisa dipakai di semua format bracket Event (SE/DE/Swiss/grup) dengan Best of per babak. Contoh referensi: turnamen TOC Malaysia memakai 4v4 Draft Pick, 16 tim, Double Elimination, BO1 dan Grand Final BO3.
- Lapor skor: kapten melapor peringkat tiap pemain + screenshot, admin mengesahkan.

## Status pengerjaan
- 18 Desember 2026: semua butir di atas dikerjakan dan dipasang dalam empat tahap. Koreksi halaman Auction menunggu Reza mencoba di ruang latihan.
