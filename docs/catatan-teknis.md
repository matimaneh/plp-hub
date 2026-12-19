# Catatan teknis

## Susunan
- `src/shared/engine.js`: aturan auction dan transfer, tanpa jaringan
- `src/server/logika.ts`: semua perintah, pemeriksaan isian, hak akses, dan penyaringan data pribadi
- `src/server/hub.ts`: penyimpanan, koneksi live, hitung mundur, gambar, cadangan data
- `src/server/masuk.ts`: login Google dan sesi
- `src/ui/app.js`: tampilan. Dipindahkan dari demo dan belum dipecah menjadi komponen React

## Yang berbeda dari rancangan, dan alasannya
- **Satu Durable Object dengan SQLite menyimpan semua data, menggantikan D1 dan R2.** Auction butuh satu tempat yang menentukan urutan bid. Menaruh data lain di tempat yang sama membuat perubahan selalu utuh dan pemasangan lebih sederhana. Gambar dikecilkan di HP sebelum diunggah.
- **`@cloudflare/vite-plugin` dipertahankan di versi 1**, karena versi 2 mengganti format konfigurasi sementara panduan resmi masih memakai `wrangler.jsonc`.

- **Login Google hanya memakai ID token, tanpa client secret.** Tanda tangan, penerima, masa berlaku, dan nonce diperiksa di server. Lebih sedikit rahasia yang harus dijaga.

## Perilaku penting
- Klien mengirim niat, server memutuskan. Bid membawa ID pemain dan jumlah yang terlihat di layar.
- Server mati saat lelang berjalan: setelah menyala, lelang dijeda dengan waktu minimal 10 detik.
- Perintah yang gagal di tengah jalan dibatalkan seluruhnya.
- Ruang demo terpisah dari data asli dan dihapus setelah 3 hari tidak dibuka.

## Pengujian
- `npm test`: aturan, izin, kebocoran data, isian aneh
- `npm run build && test/e2e/jalan.sh 8799`, lalu `python3 test/e2e/demo.py` dan `node test/e2e/beban.mjs`
- `python3 test/e2e/asli.py`: login, peran, gambar pribadi, server mati, offline

## Belum dikerjakan
- Sambungan web lama, lihat `integrasi-web-lama.md`. Kolom `member_id` sudah disiapkan pada pengguna
- Notifikasi push ke HP
- Login Google belum dicoba dengan kredensial asli
- Uji di HP sungguhan, terutama iPhone

## Status layanan

- Sejak 16 Desember 2026 aplikasi berjalan di mode asli. Untuk uji demo di komputer, jalankan `test/e2e/jalan.sh 8799 --var MODE:demo`.

## Tahap 1 pembahasan per halaman (18 Desember 2026)
- Peran `super` tetap bernama `super` di kode, tampil sebagai **Pengurus Utama**.
- Pendaftaran milik event: `event.daftar = { buka, batas, kuota }`. Perintah `daftar.atur`. Event auction lama tanpa `daftar` dianggap tertutup.
- Ruang latihan: link `/?latihan=<kode>`. Kode adalah nilai bertanda tangan `{ jenis: "latihan", r, exp }` (45 hari) dengan SESSION_SECRET, dibuat lewat perintah `latihan.buat` oleh Pengurus Utama atau pemegang izin kendali. Router memeriksa tanda tangan lalu membuka Durable Object `latihan:<r>` berisi data contoh. Wajib login. Sesi menolak nilai bertanda tangan yang punya `jenis`, jadi link latihan tidak bisa dipakai sebagai cookie sesi.
- Logo squad: `squad.logo` disimpan sebagai berkas foto, diubah oleh PIC squad itu atau pemegang izin `setuju`.

## Tahap 2 (18 Desember 2026)
- Rating pemain: `p.nilai = { farm, fight, mek, rot }` 0.0 sampai 10.0, `p.ovr` hanya ada bila admin mengoreksi. Overall = rata-rata. Perintah `rating.simpan` dan `rating.impor` (izin `tier`). Impor memeriksa semua baris dulu baru menyimpan. Baris dicocokkan lewat `id` pemain HUB, `gid` (ID game), atau `member_id` web lama, tidak pernah lewat nickname.
- File Excel dibaca di browser dengan `read-excel-file` (dimuat hanya saat dipakai). CSV dibaca sendiri, mendukung pemisah koma dan titik koma serta koma desimal.
- Tayangan OBS: route `/tayang?k=<token>` (1920x1080). Token 36 karakter hex di `g.SIAR.token`, diganti lewat `siar.token`; sambungan tayangan dengan token lama ditutup (kode 4003). Konteks tayangan berperan `tayang`: tanpa izin, tanpa data pribadi, tidak bisa mengirim perintah atau mengunggah. Adegan diatur lewat `siar.atur` (izin `siaran`). Satu fungsi `gambarAdegan` (src/ui/adegan.js) dipakai tayangan dan pratinjau ruang kendali.

## Tahap 3 (18 Desember 2026)
- Mesin turnamen murni di `src/shared/turnamen.js`: Single/Double Elimination (dengan grand final reset), Round Robin, Swiss (tanpa pertemuan ulang, bye bergilir), fase grup lalu gugur, dan Free For All untuk MCGG. Yang disimpan hanya peserta, susunan laga, dan hasil. Lawan di babak berikutnya dihitung ulang dari hasil (`hitungUlang`), jadi koreksi skor di babak awal otomatis memperbaiki babak sesudahnya.
- MCGG 4 lawan 4 (Alliance Battle): tiap gim diisi peringkat empat pemain tim pertama, poin dihitung dari tabel poin peringkat (bawaan 8..1), pemenang gim adalah total poin terbesar.
- Data turnamen di `g.TM`. Setiap turnamen punya event sendiri (kategori Turnamen atau MCGG) supaya muncul di jadwal. Izin baru `turnamen` untuk Admin Turnamen (ditambahkan otomatis ke data lama lewat `g.migrasi`).
- Peserta: pendaftaran tim (roster, satu ID game hanya di satu tim, satu kapten satu tim) atau 16 squad Season 4 (dihitung langsung dari squad, jadi transfer ikut terbawa).
- Skor: kapten melapor (boleh dengan screenshot), Admin Turnamen mengesahkan. Admin bisa mengisi langsung dan mengoreksi.
- Lineup: saat turnamen squad dimulai, lineup squad dikunci; PIC mengganti pemain per pertandingan (`tm.lineup`) sampai batas menit sebelum laga. Setelah transfer disahkan, pemain baru langsung menempati slot pemain yang keluar di lineup event dan di pergantian per pertandingan yang belum dimainkan. Lineup event yang sudah selesai tidak diubah.
- Kabar: sampai 6 foto, tombol aksi (link https atau halaman di aplikasi), jadwal terbit (server dibangunkan lewat alarm saat waktunya), reaksi lima jenis yang hanya dikirim sebagai jumlah.

## Tahap 4 (18 Desember 2026)
- Timnas: `TN.tamu` (anggota yang belum terdaftar di HUB), `TN.tim` (squad seleksi), `TN.riwayat` (perombakan roster, dicatat otomatis saat pemain masuk atau keluar). Pertandingan Timnas tetap event kategori Sparring Timnas; lawan bisa squad seleksi. Kabar jenis `timnas` tampil di halaman Timnas.
- Merch: isian pesanan per produk (`produk.opsi`: pilihan dengan tambahan harga dan stok, teks, atau angka dengan pilihan tidak boleh kembar). Produk lama tanpa `opsi` diubah otomatis menjadi isian Size. Pesanan bisa diambil di event (ongkir 0, langsung menunggu pembayaran). Batas bayar otomatis (`bayarJam`) dan pre-order (`po.min`) diputuskan di `rawat`: lewat batas bayar batal, pre-order yang tidak mencapai kuota dibatalkan semua dan yang sudah bayar ditandai `refund`. Rekap Excel dibuat di browser dengan `write-excel-file`.
- MCGG: halaman berisi turnamen MCGG dan leaderboard poin per musim dari semua turnamen Free For All.

## Traktir admin (Sociabuzz)

- Kartu "Traktir admin" di Beranda. Uang tidak lewat HUB: tombol membuka https://sociabuzz.com/pakloginpak/tribe.
- Webhook TRIBE Sociabuzz mengirim `POST /api/traktir/sociabuzz` dengan header `sb-webhook-token`. Token dibandingkan waktu-konstan dengan Workers secret `SOCIABUZZ_TOKEN`. Tanpa secret, webhook menjawab 503. Rute ini hanya aktif di mode asli.
- Worker meneruskan ke DO `asli` di `/traktir-masuk` dengan `X-Orang` sistem yang hanya dibuat Worker.
- `traktirMasuk` menyimpan id, nama (atau "Anonim"), nominal, pesan (maks 140), waktu. Email dan data pembayaran tidak disimpan. ID yang sama tidak dicatat dua kali. Disimpan maksimal 300 terakhir di `g.TK`.
- Nominal per traktiran tampil ke semua anggota, tapi total terkumpul tidak ditampilkan (keputusan Reza 18 Des 2026). Tidak ada target dana.
- Admin dengan izin `umum` bisa mengubah link, kalimat ajakan, menyembunyikan kartu, dan menyembunyikan traktiran tertentu (`traktir.atur`, `traktir.sembunyi`). Link wajib halaman sociabuzz.com/.../tribe.
- Uji: test/unit/traktir.test.ts, test/e2e/traktir.py.
- Riwayat lama: admin mengunggah CSV ekspor Sociabuzz (PENDUKUNG, TANGGAL, NOMINAL, PESAN) di jendela Kelola traktiran. Dibaca di browser, dikirim 40 baris per perintah `traktir.impor`. ID dibuat dari waktu, nominal, dan hash nama+pesan, jadi impor ulang tidak dobel. Ditandai `riwayat: true`. Daftar disimpan sampai 1000; admin melihat 400 terbaru, member 50.

## Panel Tiering dan kartu pemain (19 Des 2026)

- Logika bersama di `src/shared/profil.js`: 5 sumbu pentagon (farm, dmg, tf, tahan, obj, nilai 0-100), 5 peran lane (gold/Gold Laner, jungle/Jungler, mid/Mid Laner, roam/Roamer, exp/Exp Laner; diganti dari kelompok analis pada 19 Des 2026, data lama dipindah oleh `rawat`), bobot rating per kelompok, peringkat statistik (persentil, ditampilkan "Top X%"), saran tier berkuota, simulasi keseimbangan.
- Data per pemain di `p.profil`: grup, grup2, sumbu, stat, skill, hero (maks 3), gaya, ovr (koreksi), sumber, yakin, catatan. Nilai lama 0-10 (`p.nilai`) dipindah otomatis ke pentagon lewat `rawat`.
- Perintah: `profil.simpan`, `profil.hapus`, `rating.impor` (CSV/Excel, dicocokkan lewat ID), `tier.kuota`, `tier.terapkan`, `skill.atur`, `tier.usul` (peran Panelis, disiapkan tapi tidak ditampilkan). `lelang.kunci` menyimpan versi tier di `g.TV`.
- Privasi: tanpa izin tier, tier dan profil hanya dikirim setelah tier dikunci atau lelang berjalan (demo selalu tampil). Sumber, keyakinan, catatan, dan usulan tidak pernah dikirim ke member.
- `rawat` sekarang juga dipanggil saat data dibuat dan dimuat ulang di Durable Object.
- UI: `src/ui/kartu.js` (lencana heksagon, cincin rating, pentagon, kartu lengkap, kartu mini, kartu Beranda), `src/ui/tiering-ui.js` (Panel Tiering). Halaman `tiering` di menu Admin untuk izin `tier`.

## Notifikasi (19 Des 2026)
- Data di Durable Object: `NT` riwayat (maks 300), `NB` waktu terakhir dibaca per pengguna, `NP` pilihan kategori, `LG` langganan push per uid (tidak pernah dikirim ke klien), `NQ` antrean push, `NX` penanda pemicu berbasis waktu.
- Pemicu: bid dilewati (digabung, satu per squad), dibeli di auction (dideteksi dari `S.sales` di `rawat`), auction mulai, pendaftaran disetujui, tawaran dan pengesahan transfer, menang bursa bebas, turnamen mulai/selesai, merch baru, status pesanan, kabar bercentang notifikasi, pengumuman admin.
- Pengumuman: izin `notif`, bawaan untuk semua peran admin lewat migrasi `izin-notif`. Kategori "penting" hanya Pengurus Utama. Batas 10 per jam.
- Push: `@block65/webcrypto-web-push` (aes128gcm). Dikirim di latar dengan `waitUntil`; per orang satu push per gelombang (digabung jadi ringkasan). Langganan yang dibalas 404/410 dihapus. Alamat langganan dibatasi ke penyedia push resmi (FCM, Mozilla, Apple, Windows).
- Kunci VAPID dibuat di browser Pengurus Utama (halaman Hak akses) dan disimpan Reza sendiri sebagai Secret `VAPID_PUBLIC_KEY` dan `VAPID_PRIVATE_KEY`. `/api/notif/kunci` hanya memberi kunci publik. Tanpa kunci, lonceng tetap jalan tanpa push.
- Ruang demo: lonceng jalan, push mati.
- Gambar notifikasi (19 Des 2026): pengumuman boleh membawa satu foto. Di HP dibuka lewat `/api/notif/gambar/<id>` tanpa login, tetapi hanya untuk foto yang memang dipasang di notifikasi. Kabar bercentang notifikasi memakai foto pertamanya. iPhone tidak menampilkan gambar di notifikasi.
- Penerima "Semua admin" memakai `u.admin` dan peran yang dicatat saat berlangganan (Pengurus Utama berasal dari daftar email).

## Hapus ruang latihan (19 Des 2026)
- `latihan.hapus` (Pengurus Utama atau izin kendali) mengosongkan Durable Object `latihan:<r>` dan menandainya `dihapus`. Link lama ditolak dengan kode tutup 4004 dan layar "Ruang latihan sudah dihapus".
- Hapus notifikasi: tiap orang bisa menyembunyikan satu atau semua dari daftarnya (NH). Admin dengan izin notif bisa menghapus pengumuman untuk semua; notifikasi otomatis hanya oleh Pengurus Utama. Push yang sudah sampai tidak bisa ditarik.

## Data hero MLBB (19 Des 2026)
- `src/shared/hero-mlbb.json`: 134 hero (nama, role, lane, spesialis, win/pick/ban rate) diambil dari mlbb.io/id/hero-statistics, rank semua, 1 hari terakhir. Waktu pengambilan ada di `diambil`. Statistiknya cepat basi; perbarui sebelum dipakai.
- `public/hero/<slug>.webp`: potret hero 128 px dari CDN resmi Moonton, diubah ke WebP (total sekitar 1 MB). Gambar milik Moonton.
- `src/shared/hero.js`: `NAMA_HERO`, `cariHero`, `rapikanHero`. Nama dicocokkan tanpa huruf besar, spasi, dan tanda baca ("xborg" jadi "X.Borg").
- Dipakai di form Hero andalan (Panel Tiering, pilihan 134 hero, nama dirapikan saat disimpan) dan di kartu lengkap serta kartu Beranda (potret bulat bergaris emas). Nama yang tidak dikenal tetap boleh, tampil tanpa gambar. Server tidak memeriksa nama hero.
- Form pendaftaran pemain, pendaftaran bursa, dan Ubah profil memakai `src/ui/pilih-hero.js`: tiga kotak (rh0-2, dh0-2, qh0-2) dengan daftar 134 hero dan potret yang berganti saat diketik. Nama dirapikan saat dikirim. `HERO` di `contoh.js` tetap untuk data demo.
- `src/shared/hero-detail.json` (sekitar 200 KB): per hero, tier, 7-10 counter (hero yang mengalahkannya), hingga 10 hero yang dikalahkan, sinergi, dan satu build komunitas pilihan mlbb.io (6 item, battle spell, penyusun). Diambil dari mlbb.io/id/hero/<nama> pada 19 Des 2026. Hylos tidak punya build dan Cyclops tidak punya sinergi di sumbernya. Belum dipakai di tampilan; jangan diimpor ke bundel klien tanpa dipangkas.
- PLP Wiki (halaman `wiki`, grup Komunitas, semua peran): `src/ui/wiki-ui.js`. Daftar hero dengan pencarian dan saring role, lalu halaman satu hero (Diwaspadai = counter, Mangsa empuk = kuat melawan, Teman satu tim = sinergi, Build pilihan). Murni di klien, tanpa server. `hero-detail.json` dimuat dengan import dinamis saat halaman dibuka (sekitar 22 KB setelah gzip).
- `public/item/<slug>.webp`: 54 ikon item build (96 px, sekitar 280 KB) dari mlbb.io/images/items, dipakai di Build pilihan PLP Wiki. Slug = nama huruf kecil, selain huruf dan angka jadi "-".
- Hero andalan di kartu lengkap dan kartu Beranda yang dikenal jadi tombol `data-a="wikihero"`: menutup jendela, memilih hero di PLP Wiki (`WK.pilih`), lalu pindah ke halaman `wiki`. Nama yang tidak dikenal tetap teks biasa.

## Sync direktori member PLP (19 Des 2026)
- Status rilis: belum live. Source production masih deployment `dpl_7hNbB1VuTDp9uZkPmiDz8WJMcxdM`. Baseline TeamSplitter `ec94b58c0945f3e8ec1788525bdd0b91ccd6c8c6` cocok untuk 1.946 dari 1.948 file source deployment; dua beda adalah catatan optimasi dan lock scheduler lokal. PR source #30 dipindahkan sebagai patch ke baseline itu.
- URL production `https://pakloginpak.web.id/api/hub/members`. Pasangan token hanya di secret manager (`PLP_HUB_PLAYERS_TOKEN` di Vercel, `PLP_PLAYERS_TOKEN` di Worker akun berakhiran 988567).
- Worker menolak redirect upstream tanpa mengikuti Location karena runtime Cloudflare ini menolak nilai `redirect: error`. Direktori dan preview kecocokan berbagi satu snapshot, satu fetch aktif, cache lima menit, dan jeda retry 30 detik.
- `npm test` (43), `npm run typecheck`, `npm run build`, dan `node --test test/integration/plp-players-worker.test.ts` setelah build lulus dengan fixture dan penyimpanan Worker lokal. Tes runtime memeriksa 401/403, Pengurus Utama/PIC/roster, pagination, deduplikasi fetch, backoff dan recovery. Lint menemukan aturan noAssignInExpressions pada baris registrasi pengguna yang sudah ada sebelum patch.
- Akses Cloudflare pemilik berhasil; rollback Worker `fce16ade-a26b-4df5-b308-b8010c1aae3b`. Tertunda: tes production API berizin, perubahan profil uji dan reimport, browser akun asli, deployment staging terisolasi, smoke production. Jangan promosikan source hingga pasangan secret dan Hub siap diuji.

## Member web lama di Panel Tiering (20 Des 2026)
- `g.MP.list`: member terverifikasi dari feed web lama `{ no, mid, nick, eligible, dilihat, hilang?, profil?, tier?, pid? }`. Dicocokkan hanya lewat `member_id`. Member yang hilang dari feed ditandai, nilainya tidak dihapus.
- Sinkron: tombol "Sinkron sekarang" (Panel Tiering dan halaman Pemain, izin `tier`, perintah `pool.sinkron` di hub) dan cron Workers `*/30 * * * *` yang memanggil `/pool-sinkron` pada Durable Object asli. Memakai snapshot dan backoff yang sama dengan `/api/plp-players`.
- Member yang belum terhubung tampil di Panel Tiering dengan ID semu `1_000_000 + no`, bisa dinilai (`pool.profil`), diberi tier (`pool.tier`), dan ikut saran tier.
- Pendaftar dihubungkan ke member lewat `pool.tautkan` (pilihan admin, nickname hanya alat bantu cari) atau otomatis kalau akunnya membawa `member_id`. Nilai dan tier member dipakai kalau pemain belum punya. `pool.lepas` melepas hubungan tanpa menghapus nilai.
- Daftar pool hanya dikirim ke pemegang izin `tier` (bagian `pool`).
- Hubungan akun (20 Des 2026): `src/server/hubung.ts`. Saat login, hub menyimpan `u.eh` (sidik email HMAC) lalu `tautOtomatis` mencocokkan dengan `eh` di pool. Link bertanda tangan diproses perintah `member.hubungkan`; nonce disimpan di `g.NONCE` sampai kedaluwarsa. Kontrak untuk web lama ada di `docs/integrasi-web-lama.md`.
- Halaman Pemain (20 Des 2026): bagian `anggota` (semua yang login) berisi member pool yang memenuhi syarat tanpa member_id dan tanpa data internal panel, plus `g.KO` daftar buatan admin `{id, nama, isi: ["m:<no>" | "p:<pid>"]}`. Perintah `koleksi.simpan|hapus|atur` untuk Pengurus Utama, izin `tier`, atau izin `event`. `umumkan` selalu true.
- Pentagon (20 Des 2026): skala dimulai dari 50 (nilai di bawah 50 dipadatkan ke 8% tengah), cincin 60-100, supaya selisih kecil terlihat. Pemilih hero (`src/ui/pilih-hero.js`): slot bergambar dengan panel cari, saring role, dan kisi potret; dipakai di pendaftaran, Ubah profil, dan Panel Tiering.
- Lencana (20 Des 2026): `LENCANA` di `src/shared/profil.js`, perintah `lencana.atur` (izin tier) untuk pemain atau member pool, ikut terbawa saat `pasang`. Bingkai lewat kelas `lc lc-<kunci>`. Banding kartu: `kartuBanding` di kartu.js, pentagon dengan opsi `lawan`. Angka di lencana hero dan cincin rating memakai Times New Roman supaya angka tidak turun seperti angka Georgia.
- Jenis lencana (20 Des 2026): `g.LC` [{k, nama, warna, ikon}], awal dari `LENCANA_AWAL` (Ketua PLP, Juara S1-S3, Juara BY1, Timnas PLP, Admin PLP). Perintah `lencana.daftar` khusus Pengurus Utama; lencana yang dihapus dilepas dari semua pemain. Kelas bingkai sekarang per warna `lc-w-<warna>`.
- Video latar Ketua PLP (20 Des 2026): `public/latar/ketua.mp4` (6 detik berulang, 720x1280, sekitar 360 KB) dan poster, dibuat dengan `tools/video-ketua.py`. Diputar di belakang kartu lewat elemen `.dlg-latar` (position fixed di dalam dialog). Mode hemat data atau tanpa animasi memakai poster. Warna lencana baru `hitamemas`; Ketua PLP dipindah dari ungu lewat migrasi `ketua-hitamemas`.
