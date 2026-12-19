# Keputusan PLP HUB

Per 16 Desember 2026. Semua angka adalah nilai awal yang bisa diubah admin.

## Yang menggantikan rancangan awal

| Rancangan awal | Keputusan sekarang |
|---|---|
| Nama Team Builder, repo `plp-team-builder` | PLP HUB, repo `plp-hub` |
| Login MVP hanya Admin dan PIC | Enam peran, member ikut login |
| Batas 1 SSS dan 1 S per squad | Hanya maksimal 1 SSS. Sisanya dijaga harga dan Gold |
| Semua member bisa dipilih ke roster | Event Season 4 hanya dari squad sendiri. Event lain dari semua member yang disetujui |
| R2 nanti saja | R2 sejak tahap 1 |

## Peran

Satu akun boleh punya beberapa peran. Pengurus Utama mengubah izin lewat panel Hak akses, dan izin Pengurus Utama sendiri tidak bisa dicabut dari sana.

| Peran | Bisa mengubah |
|---|---|
| Pengurus Utama | Semuanya |
| Admin Turnamen | Event, pendaftaran, tier, tag, auction, rating, lineup, bursa, Timnas, kabar |
| Admin Caster | Broadcast saja |
| Admin Merch | Merch saja |
| PIC | Bid, lineup event yang ditugaskan, tawaran transfer, catatan scouting sendiri |
| Member | Profil, daftar caster, pesan merch, daftar seleksi Timnas, daftar pemain bursa |

Admin Caster dan Admin Merch bisa melihat halaman umum lain tanpa tombol edit. Admin Caster dan Admin Merch masuk ke dashboard masing-masing, peran lain masuk ke Beranda.

## Beranda

- Sorotan: auction live, atau event terdekat dengan hitungan hari.
- Daftar tindak lanjut sesuai peran, squad sendiri, jadwal, merch yang dibuka.
- Kabar PLP: Pengumuman, Event, Rumor transfer, Timnas, Merch. Bisa disematkan dan diberi batas tanggal. Rumor selalu berlabel "belum resmi" dan label itu tidak bisa dimatikan.

## Event

- Satu jadwal untuk semua halaman, dibuat Admin Turnamen. Jam ditampilkan dalam WIB.
- Status: Draf, Terbit, Selesai. Yang terbit otomatis muncul di Broadcast.
- Admin Caster mengatur kanal, link, jumlah caster, dan pendaftaran caster, tanpa mengubah jadwal. Ia boleh membuat event "Khusus siaran".
- Event bisa ditugaskan ke semua PIC atau satu PIC.
- Pilihan "memakai auction pemain" memunculkan menu Auction, Pendaftaran, dan Pengaturan. Draf hanya terlihat penyelenggara. Selesai atau dihapus membuat menu itu hilang. Hasil squad tetap ada. Hanya satu event auction aktif.

## Season 4

- 16 squad: 16 PIC, 80 pemain inti, 32 cadangan. Squad berisi 5 inti dan 2 cadangan.
- Pendaftaran terpisah untuk PIC, pemain inti, dan cadangan. Kelebihan kuota masuk daftar tunggu.
- PIC tidak bisa menjadi pemain.
- Tier SSS, S, A, N ditetapkan admin dan dikunci sebelum auction. Setelah terkunci hanya Pengurus Utama yang bisa mengubah.
- Rating per role terpisah dari tier. Kartu pemain menampilkan rating terendah dan role-nya.
- Tag bebas, maksimal 4 per pemain, misalnya "S1 Winner".

## Auction

| Hal | Nilai |
|---|---|
| Modal PIC | 1.000 PLP Gold |
| Harga awal | SSS 450, S 200, A 60, N 30, cadangan 10 |
| Kelipatan bid | 10 |
| Waktu | 20 detik. Setiap bid menambah 5 detik, batas 30 detik |

- Satu pemain per giliran, urut SSS, S, A, N, diacak di dalam tiap tier. Pemain inti dulu, lalu sesi cadangan dengan sisa Gold.
- Maksimal 1 SSS per squad. Sisa Gold yang berisiko kurang dan role ganda hanya diberi peringatan.
- Admin bisa SOLD langsung, jeda, menandai belum terjual, membatalkan penjualan terakhir, koreksi harga, dan bid atas nama PIC. Semuanya tercatat.
- Belum terjual dilelang ulang, lalu admin memilih dijual murah atau diundi ke slot kosong tanpa biaya.
- Panel bid PIC ringkas, menempel di bawah layar. Bid yang dikirim adalah angka yang terlihat saat tombol ditekan. Kalau harga sudah naik, bid ditolak dan PIC diberi tahu.
- Nama squad selalu tampil bersama nama PIC. Ada layar siaran dan daftar pemain berikutnya.

## Lineup

- Lima starter satu per role dan dua cadangan, tanpa pemain ganda.
- Kesiapan per event: Siap, Belum konfirmasi, Tidak tersedia. Peringatan untuk jadwal bentrok.
- Draf tersimpan otomatis. Final terkunci dan bisa dibuka lagi. Riwayat mencatat siapa dan kapan.
- Perubahan dari dua tab: simpan nomor versi dan tolak versi lama dengan pesan yang jelas.

## Bursa transfer

- Dibuka pada rentang tanggal yang ditentukan admin, setelah auction selesai.
- Setiap bursa dibuka, setiap PIC mendapat tambahan 100 Gold sekali. Sisa Gold terbawa ke bursa berikutnya.
- Jatah 2 per squad per bursa, gabungan tukar pemain dan ambil pemain bursa.
- **Tukar antar-squad**: wajib satu pemain ditukar satu pemain, boleh ditambah Gold. Pemain yang datang mengisi posisi yang ditinggalkan. PIC tujuan menyetujui, lalu admin mengesahkan.
- **Pemain bursa**: pemain tanpa squad mendaftar, admin menetapkan tier, PIC mengirim tawaran rahasia, yang tertinggi menang. Hanya mengisi slot cadangan. Kalau penuh, satu cadangan dilepas ke bursa dan Gold lamanya tidak kembali. Harga awal SSS 100, S 60, A 30, N 10.
- Batas 1 SSS selalu berlaku. Pemain yang pindah mengembalikan lineup Season 4 terkait menjadi draf.

## Timnas PLP

- Skuad pilihan dengan role dan kapten, info seleksi dengan pendaftaran, dan sparring. Dikelola Admin Turnamen.
- Pemain Timnas tetap boleh ikut auction. Sparring masuk ke Event dan Broadcast, dan lineup-nya dari skuad Timnas.

## Broadcast

- Member dan PIC mendaftar caster: posisi, pengalaman, WA, ID game. Pemain boleh menjadi caster, kecuali di pertandingannya sendiri.
- Admin menerima atau menolak, menghubungi lewat WA dengan pesan otomatis, dan diperingatkan soal caster ganda di hari yang sama.
- Notifikasi push PWA ke Admin Caster saat ada pendaftar baru.

## Merch

- Alur: pesan, admin mengisi ongkir, pemesan mentransfer dan mengunggah bukti, admin mencocokkan dengan mutasi rekening, lunas, resi, dikirim.
- Isi pesanan: nama lengkap, alamat, kelurahan, kecamatan, kota, provinsi (38), no HP, size, jumlah, keterangan, bukti transfer. Size wajib dipilih.
- Status produk: Draf, Segera rilis, Dibuka, Rilisan lalu. Ada rekap per size dari pesanan lunas.

## MCGG

Halaman Coming soon.

## Belum ada di demo, perlu dibuat

- Bid live antar-perangkat, penyimpanan tetap, dan login sungguhan
- Penggantian pemain yang mundur dari daftar tunggu dengan tier sama atau lebih rendah
- Larangan pemain menjadi caster di pertandingannya sendiri
- Penguncian profil setelah pendaftaran ditutup
- Notifikasi push dan pemasangan sebagai PWA

## Tampilan (18 Desember 2026)

- Reza meminta tema cerah dan elegan menggantikan tema gelap: dasar putih hangat, teks navy, aksen emas dari logo. Tulisan emas memakai emas tua (`--em`) supaya terbaca.

- Menu: di laptop menjadi menu samping berkelompok (Turnamen, Komunitas, Admin) dengan ikon. Di HP menjadi bar bawah berisi 4 menu utama dan tombol Menu yang membuka laci (18 Desember 2026).
- Menu samping di laptop diganti bilah ikon mengambang yang melebar dan menampilkan nama saat disorot kursor (18 Desember 2026).

## Tiering dan kartu pemain (18 Des 2026)

- Tier lelang menjadi 5 tingkat: SSS, S, A, B, N. Urutan lelang SSS, S, A, B, N. Batas 1 SSS per squad tetap.
- Harga awal auction: SSS 300, S 200, A 80, B 50, N 30, cadangan 10. Bursa: SSS 100, S 60, A 30, B 20, N 10. Batas tetap hanya 1 SSS per squad.
- Kelipatan bid berjenjang: SSS 25, S 25, A 10, B 10, N 10, cadangan 5. Jual murah memakai kelipatan umum (10). Semua bisa diubah di Pengaturan auction.
- Panel Tiering khusus Pengurus Utama dan Admin Turnamen: impor Excel S3, pencocokan IGN ke member_id oleh admin, detektor duplikat dengan snapshot dampak, mesin skor 5 kelompok peran (metode analis S3), tingkat keyakinan, saran tier, simulasi keseimbangan, kunci dan versi. Peran Panelis disiapkan tetapi disembunyikan.
- Pentagon menggantikan 4 atribut lama. Sumbu: Farming, Damage, Teamfight, Ketahanan, Objektif. Nilai 0-100 dibanding pemain di peran yang sama, dengan garis rata-rata peran.
- Spesial skill (Shotcaller, Initiator, dll.) diisi admin, tampil di samping pentagon.
- Kartu tidak menyebut sumber data atau musim, tidak menampilkan jumlah match, MVP, atau angka mentah. Statistik hanya berupa peringkat "Top X%" di peran yang sama.
- Hero andalan: 3 nama saja, bernomor heksagon mini bergaris emas.
- Desain: palet Mutiara platinum (putih keperakan), aksen emas. Tier dalam lencana heksagon emas berlabel TIER; rating dalam cincin emas berskala dengan label RATING dan /100. Warna tier: SSS dan S emas, A perak, B perunggu, N abu-abu.
- Member hanya melihat tier yang sudah dikunci. Beranda menampilkan kartu "Statistik kamu" setelah tier dikunci.

## Notifikasi (19 Des 2026)
- Notifikasi HP (push) ditambah panel lonceng di aplikasi.
- Kategori: Penting untukmu (selalu nyala), Auction, Turnamen, Kabar PLP (nyala), Merch (mati). Member bisa mengatur kecuali Penting.
- Semua admin boleh mengirim pengumuman manual ke semua member, semua PIC, semua admin, atau satu squad.
- Kabar bisa sekaligus dikirim sebagai notifikasi.

## Tiering member web lama (20 Des 2026)
- Member terverifikasi web lama bisa dinilai di Panel Tiering sebelum mendaftar S4. Nilainya dipakai otomatis saat ia terhubung ke pendaftarannya.
- Sinkron otomatis setiap 30 menit, plus tombol Sinkron sekarang.

## Halaman Pemain untuk semua member (20 Des 2026)
- Kartu statistik dan tier terlihat oleh semua member kapan saja. Tidak lagi menunggu tier dikunci. Kunci tier tetap dipakai untuk menyimpan versi dan membatasi perubahan.
- Tampilan: Semua member (member terverifikasi web lama dan pemain S4), Pemain S4, dan daftar buatan admin untuk event ke depan.

## Lencana dan banding kartu (20 Des 2026)
- Lencana kehormatan diberi admin tiering di Panel Tiering: Juara S1, Juara S2, Juara S3, Juara BY1, Timnas PLP. Tampil sebagai label di samping nama dan bingkai khusus kartu. Kalau lebih dari satu, bingkai mengikuti urutan itu.
- Setiap member bisa membandingkan kartu dengan member lain (tombol Bandingkan di kartu).
