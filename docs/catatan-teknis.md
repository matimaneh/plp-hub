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
