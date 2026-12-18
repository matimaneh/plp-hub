import { ROLES, TIERS } from './engine.js';
// Data contoh. Semua nama, ID, dan nomor di sini rekaan.
export const HERO = { EXP: ['Yu Zhong', 'Paquito', 'Terizla', 'Chou', 'Esmeralda', 'Lapu-Lapu'], Jungle: ['Ling', 'Fanny', 'Lancelot', 'Hayabusa', 'Baxia', 'Fredrinn'], Mid: ['Valentina', 'Pharsa', 'Kagura', 'Yve', 'Lylia', 'Vale'], 'Gold Lane': ['Beatrix', 'Claude', 'Brody', 'Karrie', 'Wanwan', 'Moskov'], Roam: ['Tigreal', 'Khufra', 'Franco', 'Angela', 'Mathilda', 'Atlas'] };
export const SQUAD = ['Ronda Malam', 'Kopi Sachet', 'Gas Melon', 'Cicilan Lunas', 'Jemuran Aman', 'Sandal Jepit', 'Token Listrik', 'Galon Penuh', 'Sarung Tempur', 'Parkir Mundur', 'Kunci Motor', 'Teras Rumah', 'Arisan Warga', 'Pos Kamling', 'Kipas Angin', 'Nasi Uduk'];
const PIC = ['Bowo', 'Dimas', 'Hendra', 'Yanto', 'Rudi', 'Agus', 'Fajar', 'Iwan', 'Tono', 'Gilang', 'Wawan', 'Joko', 'Eko', 'Bayu', 'Arif', 'Slamet'];
const N1 = ['Pak', 'Bapak', 'Ayah', 'Om', 'Papa', 'Abah', 'Babe'], N2 = ['Galon', 'Sarung', 'Kopi', 'Ronda', 'Cukur', 'Teras', 'Mudik', 'Gorengan', 'Sandal', 'Remot', 'Obeng', 'Cicilan', 'Parkir', 'Jemuran', 'Senter', 'Ember', 'Koran'];
export function makeData() {
  const tiers = (a, b, c, d, e) => [...Array(a).fill('SSS'), ...Array(b).fill('S'), ...Array(c).fill('A'), ...Array(d).fill('B'), ...Array(e).fill('N')];
  const T = [...tiers(16, 16, 24, 12, 12), ...tiers(0, 2, 8, 10, 12)], players = [];
  for (let i = 0; i < 117; i++) {
    const role = ROLES[i % 5], cad = ROLES[(i + 1 + (i % 4)) % 5], tier = T[i] || null, pend = i >= 112;
    const ti = TIERS.indexOf(tier), low = tier ? TIERS[Math.min(TIERS.length - 1, ti + 1 + (i % 3))] : null;
    const r = {}; if (tier) { r[role] = tier; if (i % 6) r[cad] = low; }
    const H = HERO[role], k = i % 6;
    players.push({ id: i + 1, nick: N1[i % 7] + N2[i % 17], gid: String(104000000 + i * 73511), server: String(2001 + i * 13), wa: '0800-555-' + String(1000 + i), role, cad, heroes: [H[k], H[(k + 1) % 6], H[(k + 3) % 6]], tier, rating: r, kind: i < 80 || (i >= 112 && i < 115) ? 'inti' : 'cadangan', status: pend ? 'menunggu' : 'disetujui', foto: null, tags: pend ? [] : [i % 7 === 0 && 'S1 Winner', i % 11 === 2 && 'S2 Winner', i % 13 === 4 && 'S3 Winner', i % 9 === 1 && 'Recommended by Admin'].filter(Boolean) });
  }
  const squads = SQUAD.map((name, i) => ({ id: i + 1, name, pic: 'Pak ' + PIC[i], wa: '0800-555-' + (2000 + i), status: 'disetujui' }));
  const picBaru = [{ id: 901, name: 'Wajan Panas', pic: 'Pak Surya', wa: '0800-555-2101', status: 'menunggu' }];
  return { players, squads, picBaru };
}
// Broadcast: contoh event dan pendaftar caster. Jam dalam WIB.
export const POSISI = ['Play-by-play', 'Analis', 'Host'];
export function makeBroadcast(players) {
  const events = [
    { id: 1, nama: 'Gladi Resik Auction S4', kat: 'Persiapan S4', tgl: '2027-01-17', jam: '20:00', kanal: 'Discord', link: '', butuh: 1, status: 'buka', info: 'Latihan bersama semua PIC sebelum malam auction.' },
    { id: 2, nama: 'Auction Season 4', auction: true, kat: 'Turnamen', tgl: '2027-01-30', jam: '19:30', kanal: 'YouTube', link: 'https://www.youtube.com/@pakloginpak', butuh: 3, status: 'buka', info: 'Lelang pemain 16 squad, disiarkan langsung.' },
    { id: 3, nama: 'Fun Match Bapak-Bapak', kat: 'Fun Match', tgl: '2027-01-10', jam: '20:30', kanal: 'TikTok', link: '', butuh: 2, status: 'buka', info: 'Mabar santai lima lawan lima.' },
    { id: 4, nama: 'Pembukaan Season 4', kat: 'Turnamen', tgl: '2027-02-06', jam: '19:30', kanal: 'YouTube', link: '', butuh: 2, status: 'buka', info: 'Pertandingan pertama Season 4.' },
  ];
  events.push({ id: 5, nama: 'Timnas PLP vs Komunitas Contoh', kat: 'Sparring Timnas', lawan: 'Komunitas Contoh', skor: '', tgl: '2027-01-23', jam: '21:00', kanal: 'YouTube', link: '', butuh: 2, status: 'buka', info: 'Sparring khusus Timnas PLP.' });
  const a = (id, ev, pl, posisi, exp, status) => { const p = players[pl]; return { id, ev, key: 'p' + p.id, nick: p.nick, gid: p.gid, server: p.server, wa: p.wa, fid: p.id, posisi, exp, status }; };
  const apps = [
    a(1, 2, 84, 'Play-by-play', 'Pernah caster turnamen RT dua kali.', 'diterima'), a(2, 2, 90, 'Analis', 'Biasa bahas draft di grup.', 'menunggu'), a(3, 2, 97, 'Host', 'MC acara kantor, belum pernah caster game.', 'menunggu'),
    a(4, 3, 90, 'Analis', 'Biasa bahas draft di grup.', 'diterima'), a(5, 3, 101, 'Play-by-play', 'Baru mau coba.', 'menunggu'), a(6, 1, 84, 'Play-by-play', 'Sekalian latihan sebelum auction.', 'menunggu'),
  ];
  return { events, apps, tpl: 'Halo {nama}, saya Admin Caster Pak Login Pak. Terima kasih sudah mendaftar jadi caster untuk {event}, {jadwal}. Apakah jadwalnya masih bisa?' };
}
// Merch: produk, harga, alamat, dan rekening di sini contoh.
export const PROVINSI = ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Bengkulu', 'Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Lampung', 'Banten', 'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Maluku', 'Maluku Utara', 'Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Selatan', 'Papua Tengah', 'Papua Pegunungan'];
export function makeMerch(players) {
  const L = ['S', 'M', 'L', 'XL', 'XXL', '3XL'];
  const produk = [
    { id: 1, nama: 'Jersey Season 4', harga: 185000, size: L, status: 'buka', batas: '2027-01-20', info: 'Jersey resmi Season 4, bahan dry-fit.', bentuk: 'jersey', warna: '#17345f', foto: null, ambil: true, ambilInfo: 'saat Gladi Resik 17 Januari', bayarJam: 48, tabel: 'S: lebar 48 cm, panjang 68 cm\nM: lebar 50 cm, panjang 70 cm\nL: lebar 52 cm, panjang 72 cm\nXL: lebar 54 cm, panjang 74 cm\nXXL: lebar 57 cm, panjang 76 cm\n3XL: lebar 60 cm, panjang 78 cm',
      opsi: [{ id: 'size', label: 'Ukuran', jenis: 'pilihan', wajib: true, pilihan: L.map(n => ({ nilai: n, tambah: n === '3XL' ? 10000 : 0, stok: null })) }, { id: 'lengan', label: 'Lengan', jenis: 'pilihan', wajib: true, pilihan: [{ nilai: 'Pendek', tambah: 0, stok: null }, { nilai: 'Panjang', tambah: 15000, stok: null }] }, { id: 'nama', label: 'Nama punggung', jenis: 'teks', wajib: true, maks: 12 }, { id: 'nomor', label: 'Nomor punggung', jenis: 'angka', wajib: true, min: 0, max: 99, unik: true }] },
    { id: 2, nama: 'Topi Bapak', harga: 95000, size: ['All size'], status: 'buka', batas: '2027-01-20', info: 'Topi bordir logo PLP.', bentuk: 'topi', warna: '#dea659', foto: null },
    { id: 3, nama: 'Kaos Urusan Beres', harga: 120000, size: L, status: 'segera', batas: '', info: 'Kaos katun untuk mabar malam.', bentuk: 'kaos', warna: '#f2f2f2', foto: null,
      opsi: [{ id: 'size', label: 'Ukuran', jenis: 'pilihan', wajib: true, pilihan: L.map(n => ({ nilai: n, tambah: 0, stok: null })) }, { id: 'lengan', label: 'Lengan', jenis: 'pilihan', wajib: true, pilihan: [{ nilai: 'Pendek', tambah: 0, stok: null }, { nilai: 'Panjang', tambah: 15000, stok: null }] }] },
    { id: 4, nama: 'Jersey Season 3', harga: 175000, size: L, status: 'tutup', batas: '', info: 'Rilisan Season 3.', bentuk: 'jersey', warna: '#6b2f3a', foto: null },
  ];
  const o = (id, pl, pid, size, qty, kota, prov, status, ongkir, x = {}) => { const p = players[pl], r = produk.find(q => q.id === pid); return { id, key: 'p' + p.id, pid, harga: r.harga, size, qty, opsi: pid === 1 ? { size, lengan: 'Pendek', nama: 'BAPAK' + id, nomor: String(id + 10) } : { size }, nama: 'Bapak Contoh ' + id, alamat: `Jl. Contoh No. ${id}`, kel: 'Kelurahan Contoh', kec: 'Kecamatan Contoh', kota, prov, hp: p.wa, ket: '', status, ongkir, bukti: status === 'cek' ? 'contoh' : null, resi: '', catatan: '', ...x }; };
  const pesanan = [
    o(1, 20, 1, 'XL', 1, 'Bekasi', 'Jawa Barat', 'ongkir', null), o(2, 33, 1, 'L', 2, 'Makassar', 'Sulawesi Selatan', 'cek', 48000), o(3, 41, 2, 'All size', 1, 'Sleman', 'DI Yogyakarta', 'bayar', 20000),
    o(4, 52, 1, 'XXL', 1, 'Medan', 'Sumatera Utara', 'lunas', 42000), o(5, 60, 2, 'All size', 3, 'Tangerang', 'Banten', 'kirim', 15000, { resi: 'CONTOH123' }), o(6, 0, 1, 'L', 1, 'Depok', 'Jawa Barat', 'bayar', 14000, { ket: 'Tolong kirim sore hari.' }),
  ];
  return { produk, pesanan, rek: { bank: 'Bank Contoh', no: '000-000-0000', an: 'Rekening Contoh PLP' }, n: 6 };
}

// Timnas: susunan contoh, bukan hasil seleksi asli.
export function makeTimnas() {
  return { skuad: [[16, 'EXP'], [2, 'Jungle'], [3, 'Mid'], [4, 'Gold Lane'], [5, 'Roam'], [12, 'Jungle'], [8, 'Mid']].map(([pid, role], i) => ({ pid, role, kapten: i === 2 })),
    seleksi: [{ id: 1, judul: 'Seleksi Roamer Timnas', role: 'Roam', tgl: '2027-01-15', info: 'Mencari satu roamer cadangan. Wajib bisa sparring dua malam per minggu.', status: 'buka' }, { id: 2, judul: 'Seleksi gelombang pertama', role: 'Semua role', tgl: '2026-12-05', info: 'Seleksi awal pembentukan Timnas PLP.', status: 'tutup' }],
    daftar: [{ id: 1, sel: 1, pid: 10, alasan: 'Siap latihan rutin.', status: 'menunggu' }, { id: 2, sel: 1, pid: 25, alasan: 'Ingin belajar draft.', status: 'menunggu' }], n: 2,
    tamu: [{ id: 901, nick: 'PakTamuContoh', role: 'Roam', kapten: false }],
    tim: [{ id: 902, nama: 'Seleksi Merah', info: 'Calon Timnas gelombang dua.', logo: null, anggota: [['PakRonda', 'EXP'], ['OmKopi', 'Jungle'], ['AyahTeras', 'Mid'], ['BabeSenter', 'Gold Lane'], ['PapaEmber', 'Roam']].map(([nick, role]) => ({ nick, role, pid: null })) },
      { id: 903, nama: 'Seleksi Biru', info: 'Diadu melawan Timnas pekan depan.', logo: null, anggota: [['AbahGalon', 'EXP'], ['PakSarung', 'Jungle'], ['OmMudik', 'Mid'], ['BapakKoran', 'Gold Lane'], ['AyahObeng', 'Roam']].map(([nick, role]) => ({ nick, role, pid: null })) }],
    riwayat: [{ t: Date.parse('2026-12-10T12:00:00Z'), jenis: 'masuk', nick: 'PakTamuContoh', role: 'Roam', ket: '' }, { t: Date.parse('2026-12-01T12:00:00Z'), jenis: 'keluar', nick: 'OmPensiun', role: 'Mid', ket: 'Fokus keluarga' }] };
}
// Kabar PLP: contoh pengumuman.
export function makeKabar() {
  return [
    { id: 1, jenis: 'event', judul: 'Auction Season 4 tinggal sebentar lagi', isi: 'Semua PIC wajib ikut gladi resik supaya lancar di malam auction.', ev: 2, pid: null, sid: null, sampai: '', pin: true, tgl: '2026-12-15' },
    { id: 2, jenis: 'rumor', judul: 'Jungler ini diincar dua squad?', isi: 'Kabarnya ada PIC yang siap menukar dua nama demi dia di bursa nanti.', ev: null, pid: 2, sid: 5, sampai: '', pin: false, tgl: '2026-12-14' },
    { id: 3, jenis: 'umum', judul: 'Jam mabar malam dimajukan', isi: 'Mulai minggu ini mabar rutin dimulai pukul 21.00 WIB.', ev: null, pid: null, sid: null, sampai: '', pin: false, tgl: '2026-12-13' },
  ];
}
