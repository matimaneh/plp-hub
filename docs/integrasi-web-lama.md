# Sambungan PLP HUB dengan pakloginpak.web.id

Tujuan: member mendaftar sekali di web lama, lalu data pemain, nama tim, dan PIC langsung dipakai di PLP HUB.

Dokumen ini adalah usulan. Nama tabel dan endpoint disesuaikan setelah repo web lama dibuka.

## Yang diketahui dari luar

- Login web lama: Google, Discord, atau username dan password.
- Ada halaman turnamen dengan nama, jam, dan status seperti Open, Finished, Archived.
- Data publik diambil lewat `POST /api/plp-runtime`. Isi dan aturan aksesnya belum diperiksa.
- Jenis database, penyedia login, dan cara menyimpan pendaftaran belum diketahui.

## Siapa pemilik data

| Data | Pemilik | Arah |
|---|---|---|
| Member: ID, nickname, avatar, status, ID game, server, WA | Web lama | Web ke HUB |
| Pendaftaran PIC, pemain inti, cadangan | Web lama | Web ke HUB |
| Nama tim dan PIC-nya | Web lama | Web ke HUB |
| Tier, rating, tag, Gold, hasil auction, lineup, transfer, Timnas | HUB | HUB ke web, hanya yang publik |
| Event dan jadwal baru | HUB | HUB ke web |
| Event lama | Web lama | Tetap di web lama sebagai arsip |

Database tetap dua dan terhubung lewat API. Satu data hanya punya satu pemilik, jadi tidak ada dua versi yang saling menimpa.

## Alur PIC otomatis

1. Member memilih "PIC" saat mendaftar di web lama dan mengisi nama tim.
2. Web lama mengirim kabar `registration.updated` ke HUB.
3. HUB mencari `member_id`, membuat atau memperbarui akun, squad, dan pendaftarannya.
4. Status `approved` membuat peran PIC langsung aktif tanpa persetujuan kedua. Status `pending` tampil di HUB sebagai "Menunggu persetujuan".
5. Saat member itu login ke HUB, ia langsung melihat tampilan PIC.

Pemain inti dan cadangan mengikuti alur yang sama. Setelah sambungan aktif, formulir pendaftaran di HUB diganti tautan ke web lama supaya tidak ada pendaftaran ganda.

### Kejadian khusus

| Kejadian | Yang dilakukan HUB |
|---|---|
| Nickname, avatar, atau nama tim berubah | Profil ikut berubah, histori tetap pada ID yang sama |
| Orang yang sama mendaftar PIC dan pemain | Ditahan, tampil sebagai masalah untuk Admin Turnamen |
| PIC diganti sebelum auction | Peran dipindah ke PIC baru, squad tetap sama |
| PIC atau pendaftaran berubah setelah auction dimulai | Tidak diterapkan otomatis. Admin Turnamen memutuskan |
| Kuota 16 PIC penuh | Masuk daftar tunggu |
| Member dinonaktifkan | Histori tetap ada, tidak bisa dipilih lagi |
| Dua tim bernama sama | Keduanya diterima karena dibedakan oleh `team_id`, admin diberi tanda |

## Yang dibutuhkan dari web lama

Semua endpoint hanya baca, server ke server, memakai HTTPS dan token khusus HUB yang bisa dicabut.

### 1. `GET /api/hub/members?updated_since=&cursor=&limit=200`

```json
{
  "data": [{
    "member_id": "id-tetap",
    "nickname": "PakContoh",
    "avatar_url": "https://...",
    "status": "active",
    "email": "contoh@example.com",
    "email_verified": true,
    "game_id": "123456789",
    "server_id": "1234",
    "wa": "+62...",
    "updated_at": "2026-12-16T00:00:00Z"
  }],
  "next_cursor": null
}
```

### 2. `GET /api/hub/registrations?season=4&updated_since=&cursor=`

```json
{
  "data": [{
    "registration_id": "id-tetap",
    "member_id": "id-tetap",
    "season": 4,
    "kind": "pic",
    "status": "approved",
    "team_id": "id-tetap",
    "team_name": "Nama Tim",
    "main_role": null,
    "backup_role": null,
    "signature_heroes": [],
    "updated_at": "2026-12-16T00:00:00Z"
  }],
  "next_cursor": null
}
```

`kind`: `pic`, `inti`, atau `cadangan`. `status`: `pending`, `approved`, `waitlist`, `rejected`, atau `cancelled`.

### 3. Webhook ke HUB: `POST /api/webhooks/plp`

- Kejadian: `member.updated`, `registration.updated`, `team.updated`.
- Header berisi ID kejadian, waktu, dan tanda tangan HMAC-SHA256 dari waktu dan isi pesan.
- HUB menolak tanda tangan salah, waktu yang selisihnya lebih dari 5 menit, dan mengabaikan ID kejadian yang sudah diproses.

Webhook membuat data langsung masuk. Sebagai cadangan, HUB juga mengambil perubahan setiap 5 menit dan lewat tombol "Sync sekarang". Kalau webhook belum bisa dibuat, pengambilan berkala saja sudah cukup untuk memulai.

### 4. Menampilkan event HUB di web lama

HUB menyediakan `GET /api/public/events` berisi event yang sudah terbit, tanpa data pribadi. Web lama menampilkannya di halaman jadwal dan turnamen.

## Login

- Pilihan utama: HUB memakai penyedia login yang sama dengan web lama, kalau mendukung. Akun yang login tetap orang yang sama.
- Kalau tidak bisa: login Google di HUB, dicocokkan sekali lewat email yang **sudah terverifikasi di kedua sisi**, lalu disimpan sebagai pasangan `member_id`. Setelah itu email tidak dipakai lagi untuk mencocokkan.
- Pengguna Discord atau username tanpa email terverifikasi dihubungkan lewat kode sekali pakai dari web lama, atau oleh admin. Jangan mencocokkan lewat nickname.
- Akses admin HUB tidak diambil otomatis dari web lama. Pengurus Utama yang memberikannya.

## Kalau web lama tidak bisa dihubungi

- HUB tetap berjalan dengan data terakhir dan menampilkan waktu sync terakhir.
- Auction memakai salinan peserta yang dikunci saat auction dimulai, jadi gangguan web lama tidak menghentikan lelang.
- Kegagalan sync diulang dengan jeda bertambah dan tampil di halaman admin.

## Urutan penyambungan

1. Baca repo web lama: database, login, model member, pendaftaran, dan halaman Members admin.
2. Buat peta data nyata dan perbarui dokumen ini.
3. Siapkan patch endpoint sebagai perubahan terpisah untuk ditinjau admin web lama.
4. Uji dengan salinan atau data uji, bukan data asli.
5. Jalankan sync dalam mode lihat saja: HUB menampilkan apa yang akan berubah, Reza memeriksa.
6. Aktifkan sync, lalu webhook, lalu matikan formulir pendaftaran HUB.

## Uji penerimaan

1. Daftar sebagai PIC di web lama, setujui, lalu login ke HUB: langsung tampil sebagai PIC dengan nama tim yang benar.
2. Ubah nickname dan nama tim di web lama: berubah di HUB pada profil yang sama.
3. Kirim webhook yang sama dua kali: hanya satu perubahan.
4. Webhook dengan tanda tangan salah ditolak.
5. Daftarkan orang yang sama sebagai PIC dan pemain: ditahan untuk diputuskan admin.
6. Nonaktifkan member: histori tetap ada, tidak bisa dipilih lagi.
7. Matikan web lama saat auction berjalan: lelang tetap jalan.

## Pertanyaan untuk admin web lama

1. Database dan penyedia login apa yang dipakai?
2. Apakah setiap member dan tim punya ID tetap?
3. Di mana pilihan PIC, pemain inti, dan cadangan disimpan, atau belum ada?
4. Apakah pendaftaran punya status persetujuan?
5. Apakah sudah ada peran admin di sana?
6. Apakah ada lingkungan uji atau salinan data?
7. Siapa yang bisa meninjau dan memasang perubahan?

## Menghubungkan akun PLP HUB dengan member web lama (20 Des 2026)

Tujuan: member yang login ke PLP HUB dengan Google langsung terhubung ke `member_id`-nya di web lama, sehingga profil tiering, tier, dan pendaftarannya menyatu tanpa admin.

Kedua sisi memakai **satu rahasia bersama** bernama `PLP_SHARED_SECRET` (minimal 32 karakter acak). Di PLP HUB disimpan sebagai Secret Cloudflare; di web lama sebagai secret Vercel. Jangan ditulis di repo, log, atau chat.

### Cara 1: sidik email di feed member (otomatis)
Tambahkan kolom opsional `email_hash` di setiap baris `GET /api/hub/members`:

```
email_hash = hex( HMAC-SHA256( key = PLP_SHARED_SECRET, pesan = "email:" + email.trim().toLowerCase() ) )
```
64 huruf hex kecil. Email asli tidak dikirim. PLP HUB menghitung sidik yang sama dari email Google saat member login. Kalau cocok dengan tepat satu member, akun terhubung. Sidik yang dipakai dua member atau lebih tidak dihubungkan otomatis.

### Cara 2: tombol "Hubungkan ke PLP HUB" di web lama
Untuk member yang sedang login di web lama, buat link:

```
https://plp-hub.pakloginpak.workers.dev/?hubungkan=<kode>
kode  = isi + "." + base64url( HMAC-SHA256( PLP_SHARED_SECRET, "hubung:" + isi ) )
isi   = base64url( JSON {"mid": "<member_id>", "exp": <ms epoch, paling lama 15 menit dari sekarang>, "n": "<nonce acak 8-64 karakter>"} )
```
base64url tanpa tanda `=`. PLP HUB memeriksa tanda tangan, masa berlaku, dan nonce (sekali pakai), lalu menghubungkan akun Google yang sedang login. Kalau member belum login di HUB, link disimpan dan diproses setelah login. Link mengalahkan cocokan email kalau keduanya berbeda, selama pendaftaran belum terhubung ke member lain.

Contoh pembuat kode (Node):
```js
const isi = Buffer.from(JSON.stringify({ mid, exp: Date.now() + 10 * 60_000, n: crypto.randomUUID() })).toString("base64url");
const ttd = crypto.createHmac("sha256", process.env.PLP_SHARED_SECRET).update(`hubung:${isi}`).digest("base64url");
const url = `https://plp-hub.pakloginpak.workers.dev/?hubungkan=${isi}.${ttd}`;
```

Cadangan terakhir: admin memakai tombol "Hubungkan member" di Panel Tiering.
