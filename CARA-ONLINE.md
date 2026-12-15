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
1. Di Google Cloud Console, buat OAuth Client jenis Web application.
2. Isi Authorized redirect URI: `https://ALAMAT-APLIKASI/api/masuk/google/selesai`
3. Di pengaturan Worker `plp-hub`, tambahkan empat nilai berikut sebagai **Secret**. Jangan kirim nilainya lewat chat.

| Nama | Isi |
|---|---|
| `GOOGLE_CLIENT_ID` | dari Google |
| `GOOGLE_CLIENT_SECRET` | dari Google |
| `SESSION_SECRET` | teks acak minimal 32 huruf |
| `SUPER_ADMIN_EMAILS` | email Google ketua. Pisahkan dengan koma kalau lebih dari satu |

## 4. Pindah ke mode asli
Di `wrangler.jsonc`, ubah `"MODE": "demo"` menjadi `"MODE": "asli"`, lalu pasang ulang. Data mulai kosong, dengan satu event Auction Season 4 berstatus draf.

## 5. Mulai dipakai
1. Login dengan email ketua. Aplikasi terbuka sebagai Super Admin.
2. Minta admin lain login sekali, lalu beri perannya di menu Hak akses.
3. Terbitkan event Auction Season 4 supaya pendaftaran terbuka.
4. Pasang di HP: di Android pilih "Instal aplikasi" di Chrome, di iPhone pilih Bagikan lalu "Tambah ke Layar Utama" di Safari.

## Sebelum malam auction
Lakukan gladi resik bersama semua PIC dan unduh cadangan data dari menu Hak akses.
