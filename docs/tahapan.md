# Tahapan

> Status 16 Desember 2026: isi tahap 0, 1, 2, 4, 5, 6, dan 7 sudah dibuat dan diuji di komputer, kecuali notifikasi push. Tahap 3 (web lama) dan pemasangan online belum.

Target auction: Sabtu, 30 Januari 2027, malam. Yang wajib siap hanya tahap 0 sampai 3. Sisanya boleh menyusul.

| Tahap | Isi | Target |
|---|---|---|
| 0 | Repo, CI, skema D1, login, enam peran, panel akses, mode demo | 20 Desember |
| 1 | Event, profil, pendaftaran, foto, tier, tag, Beranda | 27 Desember |
| 2 | Auction live, layar siaran, kendali admin, catatan aktivitas | 10 Januari |
| 3 | Sambungan web lama, uji beban, gladi resik 17 dan 24 Januari | 24 Januari |
| 4 | Lineup, Kabar PLP, Timnas | Awal Februari |
| 5 | Broadcast dan notifikasi push | Awal Februari |
| 6 | Bursa transfer | 10 Februari |
| 7 | Merch | Februari |

Pendaftaran dijadwalkan 28 Desember sampai 10 Januari. Kalau sambungan web lama belum siap pada 28 Desember, pakai formulir HUB lebih dulu dan simpan data yang cukup untuk dicocokkan nanti.

## Syarat selesai

**Tahap 0.** Semua izin diuji lewat permintaan langsung ke server, bukan hanya lewat tampilan. Pengurus Utama tidak bisa terkunci di luar.

**Tahap 1.** Event draf tidak terlihat member, termasuk lewat URL langsung. PIC tidak bisa mendaftar sebagai pemain.

**Tahap 2.**
- Semua pengujian `npm test` lolos.
- 16 PIC dan 100 penonton simulasi selama satu auction penuh. Tidak ada bid ganda, Gold minus, atau dua pemenang.
- Dua bid di waktu yang sama: satu diterima, satu mendapat alasan yang jelas.
- HP yang terputus dan tersambung lagi langsung menampilkan status terbaru.
- Server dimulai ulang di tengah lelang: status kembali dalam keadaan jeda, tanpa kehilangan penjualan.
- Cadangan hasil lelang bisa diunduh admin kapan saja.

**Tahap 3.** Semua uji di `integrasi-web-lama.md` lolos.

**Tahap 4 sampai 7.** Perilaku sama dengan demo, dan aturan di `keputusan.md` diperiksa di server.

## Rencana cadangan malam auction

Kalau aplikasi bermasalah, admin menekan Jeda, mengunduh hasil terakhir, dan melanjutkan secara manual. Uji prosedur ini saat gladi resik.
