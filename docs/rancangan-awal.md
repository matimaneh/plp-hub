/grill-with-docs

Gue mau bikin web app internal bernama “PLP HUB” untuk Pak Login Pak. Konsepnya adalah sebuah platform dimana awalnya persiapan turnamen internal untuk season 4, terinspirasi dari squad builder di game sepak bola. pic bisa scouting player, bandingin kandidat, lalu nyusun lineup Mobile Legends berdasarkan role, kesiapan main, dan hasil evaluasi. namun pada awalnya PIC harus mendaftar dan melakukan lelang bid untuk mendapatkan playernya yang sudah mendaftar. jadi bikinkan platform untuk auctionnya. kedua saya ingin setiap admin diberikan tampilan dashboard yang berbeda. untuk admin merch sendiri, untuk admin turnamen dashboard sendiri, untuk admin caster sendiri. makata pilannya akan berbeda beda sesuai admin yang login. lalu ada super admin yang bisa mengatur dan mengontrol tanpa batasan.

bagian halaman event. awalnya kita fokus ke auction dimana pic yang mendaftar tidak bisa ikut bertanding, dan harus memilih 5 player inti dan 2 player cadangan, dimana ada plp gold sebagai mata uang utamanya. pemain dibedakan menjadi 4 tier, sss , s , a , n . hitungkan juga pastikan untuk stabil dimana jika mengambil tier sss dipastikan tidak bisa mengambil tier sss lagi dan hanya bisa mengambil 1 tier s dan sisanya tier bawahnya. tampilan ui ada foto peserta yang bisa diinput dan keterangan role utama yang bisa diisi oleh member itu sendiri dan di edit oleh admin, serta hero signature mereka.

halaman broadcast adalah untuk member mengetahui event apa yang akan berlangsung dan bisa mendaftar untuk mejadi caster di event tersebut, sehingga admin caster bisa mendapatkan notif dan menghubungi langsung melalui wa dan game id

halaman merch menampilkan merch yang sudah lalu dan yang akan datang. dimana jika ada merch baru rilis mereka bisa memesan dan akan terdata. format pemesanan adalah nama lengkap, alamat pengiriman, kelurahan, kecamatan, kota, provinsi (pilihan dropdown dari semua provinsi yang ada di indo), no hp, size, jumlah, keterangan tambahan, dan upload bukti tf

halaman mcgg comingsoon namun siapkan saja dengan keterangan comingsoon

## Batas proyek

- Bikin sebagai web app standalone dengan repo GitHub private plp-hub, database sendiri, dan deployment sendiri.
- Website pakloginpak.web.id dan repo TeamSplitter PLP tetap menjadi sumber identitas dan status keanggotaan. Team Builder menyimpan data kompetitif, penilaian, event lokal, dan roster.
- Repo TeamSplitter boleh dibaca untuk memetakan integrasi kalau akses tersedia. Kalau butuh perubahan di sana, siapkan spesifikasi atau patch terpisah untuk tim PLP. Implementasi app utama dikerjakan di repo plp-team-builder.
- Entry point awal lewat URL app sendiri. Menu “hub” di Admin Dashboard PLP bisa ditambahkan sebagai link ketika app siap. Menampilkan lineup di Member Hub masuk tahap berikutnya.

## Mulai dari sesi discovery

Baca dokumentasi dan repo yang tersedia sebelum mengunci arsitektur. Tanyakan keputusan yang berdampak ke alur atau data satu per satu, sambil kasih rekomendasi dan alasannya.

Prioritaskan keputusan ini:
- Siapa yang boleh membuat event, menilai player, menyusun roster, dan memfinalisasi lineup?
- Untuk MVP, event dibuat langsung di Team Builder atau perlu diambil juga dari website PLP? Default gue, buat event lokal dulu.
- Apakah manajer S4 butuh beberapa kandidat lineup untuk satu event, atau satu roster draft yang bisa diedit sudah cukup? Default MVP, satu roster per event.
- Apakah availability cukup diinput pic, atau player perlu konfirmasi sendiri? Default MVP, pic yang input.
- Apakah API member dan skema login PLP yang aktif sudah bisa dipakai? Kalau belum terverifikasi, catat apa yang masih dibutuhkan dan lanjutkan dengan data demo.

Untuk pilihan teknis rutin, ambil keputusan yang wajar dan dokumentasikan. Setelah scope dan aturan akses utama jelas, lanjut implementasi sampai MVP bisa dicoba.

## Modul dan fitur MVP

### 1. Event

- Admin bisa membuat event dengan nama, kategori, tanggal dan jam, serta pic yang ditugaskan. Kategori awal berupa Fun Match, pertandingan antar kantor atau komunitas, dan persiapan S4.
- Tampilkan jadwal dalam WIB. Availability player dicatat per event karena pemain yang siap untuk satu jadwal belum tentu siap di jadwal lain.
- Admin bisa membuka semua event. pic hanya bisa membuka dan mengelola event yang ditugaskan kepadanya.

### 2. Player Pool

- Tampilkan member PLP yang eligible untuk dipilih. Setiap kartu menampilkan nickname, avatar jika ada, role utama, role cadangan, rating untuk role yang sedang dilihat, dan availability untuk event terpilih.
- Sediakan pencarian nickname dan filter role, availability, serta status penilaian.
- Detail player menampilkan hero pool per role, riwayat evaluasi scrim, dan catatan scouting. Catatan scouting hanya bisa dibaca admin dan pic yang berwenang.
- Dalam mode demo, seed data yang cukup untuk menyusun lineup dan cadangan. Sertakan contoh player tanpa rating, player dengan dua role, dan player yang belum konfirmasi availability.

### 3. Rating, score, dan statistik

- Rating bintang memakai skala sss, s , a, n dan disimpan per role. Contoh, player bisa punya rating sss bintang sebagai Roam dan n bintang sebagai EXP.
- Setiap evaluasi menyimpan evaluator, role, tanggal, dan referensi scrim jika tersedia. Untuk MVP, tampilkan evaluasi terbaru per role beserta tanggalnya.
- Kalau tim mau pakai score 0–100, sepakati dulu rubrik dan siapa yang mengisi. Kandidat kriterianya antara lain penguasaan role, komunikasi, dan konsistensi. Tampilkan score setelah rubrik disepakati dan datanya tersedia.
- Statistik seperti jumlah game, win rate, atau KDA hanya ditampilkan kalau ada hasil match individual yang valid. Kalau data Squad Clash yang tersedia berupa skor dan Kill Diff tim, tampilkan sebagai statistik tim.
- Bedakan “Belum dinilai”, “Belum ada statistik”, dan nilai 0. Tampilkan jumlah game atau evaluasi yang mendasari angka kalau datanya tersedia.
- 

### 4. Roster Builder

- pic pilih event, buka Player Pool, lalu isi lima slot starter: EXP, Jungle, Mid, Gold, dan Roam. Tambahkan player cadangan di bawah lineup.
- Boleh pakai drag-and-drop kalau membantu, tapi sediakan tombol “Tambahkan ke lineup” dan “Pindah role” supaya tetap bisa dipakai dari HP dan keyboard.
- Satu player hanya boleh muncul sekali dalam satu roster, baik sebagai starter maupun cadangan. Player boleh dipilih di event lain. Tampilkan peringatan jika jadwal dua event bentrok.
- Tampilkan status availability: “Siap”, “Belum konfirmasi”, atau “Tidak tersedia”. Untuk MVP, pic yang memperbarui statusnya.
- Draft boleh disimpan saat lineup belum lengkap. Finalisasi membutuhkan lima starter yang unik, satu untuk setiap role. Tampilkan nama event, waktu main, dan lineup sebelum finalisasi.
- Roster final bisa dibuka kembali sebagai draft oleh pengguna yang berwenang. Catat siapa dan kapan roster difinalisasi atau dibuka ulang. Terapkan validasi di server dan tangani perubahan dari dua tab agar lineup terbaru tidak tertimpa diam-diam.

## Integrasi dengan website PLP

- Gunakan ID member kanonis dari TeamSplitter sebagai referensi profil player. Nickname dan avatar boleh berubah, histori evaluasi dan roster tetap terhubung ke member yang sama.
- Mulai dari kontrak API read-only. Field minimum yang dibutuhkan Team Builder adalah ID member, nickname/display name, avatar jika ada, dan status eligibility. Cek API yang ada sebelum mengusulkan endpoint baru.
- Akses API PLP lewat server Team Builder. Simpan kredensial server di environment secrets. Kalau butuh endpoint baru di TeamSplitter, siapkan kontraknya, field yang dikirim, metode autentikasi, pagination bila perlu, dan respons saat request gagal.
- Pisahkan mode demo dan integrasi live. Demo pakai data seed yang jelas diberi label. Uji integrasi live baru dianggap selesai setelah Team Builder berhasil membaca member dari sumber resmi PLP.
- Saat API member gagal, beri status dan opsi coba lagi. Roster yang sudah tersimpan tetap bisa dibuka. Saat akses kembali, refresh data profil. Kalau member kemudian jadi tidak eligible, pertahankan histori roster dan cegah pemilihan baru sampai statusnya berubah.
- Untuk MVP, gunakan login internal app dengan role Admin dan pic. Kalau PLP memang punya identity provider yang mendukung login lintas app, evaluasi SSO sebagai integrasi lanjutan. Akses portal PLP dan akses mengelola event di Team Builder tetap punya aturan masing-masing.

## Arah desain

- Ambil identitas visual dari Pak Login Pak. Gunakan logo, palet, dan tipografi yang sudah disetujui untuk PLP kalau asetnya tersedia.
- Jadikan kartu player dan lima slot role sebagai visual utama. Nickname, role, rating, dan availability harus terbaca cepat saat pic membandingkan kandidat.
- Desktop memakai Player Pool dan lineup berdampingan. Di mobile, prioritaskan lineup dan buka pemilihan player lewat panel atau layar yang nyaman dipakai dengan satu tangan.
- Siapkan tampilan loading, pencarian kosong, profil belum lengkap, data member gagal dimuat, draft belum lengkap, dan roster final.
- Pakai Affect UI via MCP kalau tersedia dan komponennya cocok dengan identitas PLP. Gunakan komponen di repo yang mudah dirawat kalau konektornya tidak tersedia.

## Stack dan setup

- Pakai TanStack Start, TypeScript, dan Bun untuk app baru ini.
- Targetkan Cloudflare Workers untuk hosting dan D1 untuk database Team Builder. Verifikasi kompatibilitas versi dan kebutuhan auth dari dokumentasi resmi sebelum setup. Pakai R2 jika nanti memang ada kebutuhan upload aset.
- Pakai Ultracite/Biome untuk linting dan formatting. Gunakan Context7 bila tersedia untuk mencari referensi, dengan dokumentasi resmi sebagai acuan implementasi.
- Buat repo private plp-team-builder di akun atau organisasi yang berwenang. Kalau GitHub atau Cloudflare MCP gagal, pakai gh dan wrangler jika sudah tersedia dan terautentikasi. Lanjutkan setup lokal kalau akses remote masih kurang.
- Sertakan schema migration, demo seed, .env.example, dan README singkat untuk run lokal, preview deployment, dan konfigurasi integrasi PLP.
- Siapkan preview app untuk uji internal. Domain publik, endpoint TeamSplitter, dan integrasi login PLP bisa diaktifkan masing-masing setelah aksesnya tersedia.

## Verifikasi sebelum handoff

Jalankan lint, typecheck, build, dan E2E lewat agent-browser atau browser testing yang tersedia. Uji skenario berikut:

1. Admin membuat event auction dan memantau pic melakukan lelang dengan sistem live dengan pic lain.
2. jika sudah terkumpul,pic masuk, membuka eventnya, filter player berdasarkan role, lalu menyusun lima starter dan cadangan.
3. Draft tersimpan dan tetap sama setelah reload.
4. Player yang sama ditolak jika ditambahkan dua kali. Roster dengan slot kosong tidak bisa difinalisasi.
5. pic gagal mengakses atau mengubah event yang tidak ditugaskan, termasuk saat membuka URL langsung.
6. Player tanpa rating tampil sebagai “Belum dinilai”. Rating per role dapat dibedakan untuk player yang sama.
7. Roster lengkap berhasil difinalisasi. Saat dibuka ulang, perubahan status dan pengguna yang melakukannya tercatat.
8. Uji mobile untuk pencarian, pemilihan player, pergantian role, dan penyimpanan draft.
9. Kalau API live sudah tersedia, verifikasi bahwa perubahan nickname tetap terhubung ke player yang sama dan member yang tidak eligible tidak bisa dipilih untuk roster baru.

## Deliverables

- Ringkasan keputusan discovery, scope MVP, dan aturan akses.
- Peta data dan kontrak integrasi antara Team Builder dan website PLP.
- Repo standalone yang bisa dijalankan dengan data demo.
- Preview untuk tim internal jika akses deployment tersedia.
- Hasil verifikasi dengan status yang jelas untuk demo, integrasi member live, dan akses Admin Dashboard PLP.


Integrasi data member live adalah bagian dari deliverable. Mulai dengan
menelusuri route dan mekanisme auth yang dipakai halaman Members di Admin
Dashboard TeamSplitter. Reuse API existing jika mendukung akses server-to-server
dengan izin baca member. Jika halaman itu memakai sesi admin atau query internal,
siapkan endpoint read-only di TeamSplitter dengan memakai ulang logika member
yang sudah ada. Team Builder tetap di repo dan deployment sendiri.

Terapkan sync satu arah PLP → hub berdasarkan ID member kanonis.
Refresh saat Player Pool dibuka jika data lebih dari 5 menit, sediakan tombol
“Sync sekarang” untuk admin, dan tampilkan waktu sync terakhir. Cek ulang
eligibility member saat finalisasi roster.

Verifikasi end-to-end dengan perubahan nickname dan status member dari Admin
Dashboard PLP. Nickname baru harus muncul di Team Builder dalam profil yang sama.
Member yang dinonaktifkan tetap muncul di histori roster dan tidak bisa dipilih
untuk lineup baru. Kalau akses API belum tersedia, lanjutkan demo dan tandai
integrasi live sebagai pending, dengan endpoint atau kredensial yang dibutuhkan.