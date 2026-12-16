# Cara membuat PLP HUB online

Aplikasi sudah jadi dan teruji di komputer. Untuk online dibutuhkan akun GitHub dan Cloudflare, sebaiknya milik komunitas.

## 1. Simpan kode di GitHub
Buat repo private bernama `plp-hub`, lalu masukkan semua isi folder ini.

## 2. Pasang di Cloudflare
1. Masuk ke dashboard Cloudflare, buka Workers & Pages, lalu buat aplikasi dari repo `plp-hub`.
2. Perintah build: `npm run build`. Perintah deploy: `npx wrangler deploy`.
3. Setelah selesai, Cloudflare memberi alamat berakhiran `workers.dev`. Aplikasi terbuka dalam **mode demo**, jadi aman untuk dicoba.

Cara lain dari komputer yang punya Node.js: `npm install`, `npx wrangler login`, lalu `npm run deploy`.

## 3. Aktifkan login Google
1. Di Google Cloud Console, buat OAuth Client jenis Web application dengan Authorized redirect URI `https://ALAMAT-APLIKASI/api/masuk/google/selesai`.
2. Isi Client ID (bukan rahasia) sebagai `GOOGLE_CLIENT_ID` di `wrangler.jsonc`. Client secret **tidak dipakai**.
3. Di pengaturan Worker, simpan sebagai Secret: `SESSION_SECRET` (teks acak minimal 32 huruf) dan `SUPER_ADMIN_EMAILS` (email Google ketua, pisahkan dengan koma).

## 4. Pindah ke mode asli
Sudah dilakukan 16 Desember 2026. Kalau perlu kembali ke demo, ubah `"MODE": "asli"` di `wrangler.jsonc` menjadi `"demo"` lalu pasang ulang. Data asli tetap tersimpan terpisah.

## 5. Mulai dipakai
1. Login dengan email ketua. Aplikasi terbuka sebagai Super Admin.
2. Minta admin lain login sekali, lalu beri perannya di menu Hak akses.
3. Terbitkan event Auction Season 4 supaya pendaftaran terbuka.
4. Pasang di HP: di Android pilih "Instal aplikasi" di Chrome, di iPhone pilih Bagikan lalu "Tambah ke Layar Utama" di Safari.

## Sebelum malam auction
Lakukan gladi resik bersama semua PIC dan unduh cadangan data dari menu Hak akses.
