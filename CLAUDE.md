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

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
