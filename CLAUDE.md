# PLP HUB

Aplikasi web (PWA) untuk komunitas Mobile Legends Pak Login Pak. Pemilik produk: Reza, ketua komunitas. Bahasa antarmuka dan komunikasi: Indonesia santai, jelas, tanpa istilah teknis yang tidak perlu.

## Urutan acuan

Kalau ada yang bertentangan, ikuti urutan ini:
1. `docs/keputusan.md`, keputusan terbaru
2. `docs/integrasi-web-lama.md`
3. `docs/catatan-teknis.md` untuk susunan kode yang sekarang
4. `docs/rancangan-awal.md`, brief pertama. Sebagian isinya sudah diganti

## Teknologi

- TanStack Start, TypeScript, npm atau Bun
- Cloudflare Workers untuk hosting. Satu Durable Object dengan SQLite menyimpan data dan gambar
- Objek yang sama memegang status lelang, menyiarkan lewat WebSocket, dan memakai alarm untuk hitung mundur
- Cek versi dan konfigurasi di dokumentasi resmi Cloudflare dan TanStack sebelum setup. Jangan mengandalkan ingatan

## Aturan yang tidak boleh dilanggar

- Setiap izin diperiksa di server. Menyembunyikan tombol bukan pengamanan.
- Server yang menentukan waktu, harga, dan pemenang. Klien hanya mengirim niat bid beserta jumlah yang terlihat di layar.
- Setiap bid membawa ID unik supaya pengiriman ulang tidak dihitung dua kali.
- Gold dihitung dari catatan transaksi, bukan disimpan sebagai angka yang ditimpa.
- Pencocokan orang selalu memakai `member_id` dari web lama, tidak pernah dari nickname atau nama tim.
- Nomor WA, alamat, nomor HP, dan bukti transfer tidak ikut terkirim dari server ke peran yang tidak berhak.
- Nominal tawaran rahasia pemain bursa hanya dikirim ke PIC pemiliknya dan pemegang izin transfer.
- Data demo selalu diberi label dan tidak pernah tercampur dengan data asli.
- Rahasia hanya di Workers secrets. Jangan pernah ditulis ke repo, log, atau chat.

## Cara kerja

- Kerjakan per tahap sesuai `docs/tahapan.md`. Selesaikan dan tunjukkan satu tahap sebelum lanjut.
- Jalankan `npm test` sebelum dan sesudah setiap perubahan.
- Tanya Reza hanya untuk keputusan produk. Keputusan teknis rutin diambil sendiri dan dicatat di `docs/catatan-teknis.md`.
- Jangan deploy ke domain asli, mengubah repo web lama, atau menghapus data tanpa persetujuan Reza.
- Sebelum menyatakan selesai: lint, typecheck, build, unit test, dan uji browser di lebar 375 px dan 1280 px.
