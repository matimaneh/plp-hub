// Semua perintah dan hak akses PLP HUB. Murni: tidak menyentuh jaringan atau penyimpanan, jadi bisa diuji langsung.
import { Auction as A, CFG, LANGKAH, NOL, PERTIER, ROLES, SSSSAJA, TIERS } from "../shared/engine.js";
import { BAGIAN_NOTIF, endpointSah, ID_BERKAS, kabari, KATEGORI, siapNotif } from "./notif.ts";
import { GRUP, GRUP_DARI_ROLE, grupLama, KUOTA_AWAL, SKILL_AWAL, STAT, SUMBER, SUMBU, saranTier, YAKIN, IKON_LC, LENCANA_AWAL, WARNA_LC } from "../shared/profil.js";
import { makeBroadcast, makeData, makeKabar, makeMerch, makeTimnas, POSISI, PROVINSI } from "../shared/contoh.js";
import { bagiGrup, buatDE, buatRR, buatSE, cekSkor, FORMAT, hapusSkor, hitungUlang, juara, KOSONG, klasemen, POIN_FFA, rondeFFA, rondeSwiss, skorAliansi, terapkanSkor } from "../shared/turnamen.js";

// biome-ignore lint/suspicious/noExplicitAny: bentuk data dijaga oleh pemeriksaan tiap perintah
type Apa = any;
export type Konteks = { kunci: string; uid: string; nama: string; peran: string[]; pid: number | null; sid: number | null; demo: boolean; now: number };
export type Data = Record<string, Apa>;
export class Tolak extends Error {}

export const PERAN = ["super", "turnamen", "caster", "merch", "pic", "member"];
export const IZIN = ["event", "turnamen", "roster", "umum", "transfer", "timnas", "kendali", "bid", "siaran", "setuju", "tier", "tag", "atur", "log", "caster", "merch", "usul", "notif"];
const AKSES: Record<string, string[]> = {
  turnamen: ["event", "turnamen", "roster", "umum", "transfer", "timnas", "kendali", "siaran", "setuju", "tier", "tag", "atur", "log", "notif"],
  caster: ["siaran", "caster", "notif"], merch: ["merch", "notif"], panelis: ["usul"], pic: ["bid"], member: [],
};
export const KUOTA: Record<string, number> = { pic: 16, inti: 80, cadangan: 32 };
export const daftarBaru = (buka: boolean) => ({ buka, batas: "", kuota: { ...KUOTA } });
/** pendaftaran event terbuka bila dibuka admin dan belum lewat batas tanggal (WIB) */
export const bukaDaftar = (e: Apa, now: number) => !!e?.daftar?.buka && (!e.daftar.batas || e.daftar.batas >= hariIni(now));
const TIM = 99, BANGKU = 2;

const tolak = (p: string): never => { throw new Tolak(p); };
const harus = (e: string | null | undefined) => { if (e) tolak(e); };
export const bisa = (g: Data, k: Konteks, izin: string) => k.peran.includes("super") ? izin !== "bid" || k.sid != null : k.peran.some((p) => g.acc[p]?.includes(izin));
const wajib = (g: Data, k: Konteks, izin: string) => { if (!bisa(g, k, izin)) tolak("Peran ini tidak punya akses."); };

/* pemeriksaan isian */
const teks = (v: Apa, label: string, max: number, min = 1) => {
  const t = typeof v === "string" ? v.trim() : "";
  if (t.length < min) tolak(`${label} wajib diisi.`);
  if (t.length > max) tolak(`${label} maksimal ${max} huruf.`);
  return t;
};
const angka = (v: Apa, label: string, min: number, max: number) => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) tolak(`${label} harus angka ${min} sampai ${max}.`);
  return v as number;
};
const pilih = <T>(v: Apa, label: string, daftar: readonly T[]): T => daftar.includes(v) ? (v as T) : tolak(`${label} tidak valid.`);
const tanggal = (v: Apa, label: string, boleh = false) => boleh && !v ? "" : typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : tolak(`${label} tidak valid.`);
const jam = (v: Apa) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : tolak("Jam tidak valid.");
const telp = (v: Apa) => { const t = teks(v, "Nomor WA", 20); return /^[0-9+ -]{8,20}$/.test(t) ? t : tolak("Nomor WA tidak valid."); };
const digit = (v: Apa, label: string) => { const t = teks(v, label, 15); return /^\d+$/.test(t) ? t : tolak(`${label} hanya boleh angka.`); };
const tautan = (v: Apa) => { const t = typeof v === "string" ? v.trim() : ""; if (!t) return ""; try { const u = new URL(t); if (u.protocol === "https:" && t.length <= 300) return u.href; } catch {} return tolak("Link harus diawali https://"); };
const berkas = (v: Apa) => v == null || v === "" ? null : typeof v === "string" && /^[a-f0-9-]{36}$/.test(v) ? v : tolak("Gambar tidak valid.");
const heroes = (v: Apa) => { const h = Array.isArray(v) ? v.map((x) => teks(x, "Hero", 24)) : []; return h.length === 3 ? h : tolak("Isi tepat tiga hero."); };

/* waktu: semua tanggal memakai WIB */
export const hariIni = (now: number) => new Date(now + 7 * 36e5).toISOString().slice(0, 10);
const tambahHari = (t: string, n: number) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);

export function buatAcak() { return crypto.getRandomValues(new Uint32Array(1))[0] % 2147483647 + 1; }
export function dataBaru(demo: boolean, now: number): Data {
  const c = demo ? makeData() : { players: [], squads: [], picBaru: [] };
  const S: Apa = A.create(c.players, c.squads, {}, buatAcak());
  const g: Data = {
    S, picBaru: c.picBaru, acc: structuredClone(AKSES), kunci: false, users: {}, tagList: ["S1 Winner", "S2 Winner", "S3 Winner", "Recommended by Admin", "MVP", "Pendatang Baru"],
    R: {}, AV: {}, NOTE: [], KB: [], SIAR: siarBaru(), TM: [], migrasi: ["izin-turnamen"], TN: { skuad: [], seleksi: [], daftar: [] }, n: 1000, dibuat: now, robot: { on: false, cepat: 1 },
    B: { events: [], apps: [], tpl: makeBroadcast(makeData().players).tpl },
    M: { produk: [], pesanan: [], rek: { bank: "", no: "", an: "" }, n: 0 },
    TR: { win: [], max: 2, bonus: 100, harga: { SSS: 100, S: 60, A: 30, B: 20, N: 10 }, list: [], bid: [], beli: [], n: 0 },
  };
  if (demo) {
    Object.assign(g, { B: makeBroadcast(S.players), M: makeMerch(S.players), TN: makeTimnas(), KB: makeKabar() });
    const jam = 36e5; g.TK = { ...traktirBaru(), list: [["Bang Dika", 50000, "Gas Season 4!", 2], ["Anonim", 20000, "", 9], ["Pak Yusuf", 25000, "Buat kopi admin yang begadang", 30], ["Om Rendi", 100000, "Semoga makin rame", 75]].map(([nama, nominal, pesan, j], i) => ({ id: `contoh-${i + 1}`, nama, nominal, pesan, t: now - (j as number) * jam, sembunyi: false })) };
    g.TR.win.push({ id: 1, mulai: "2027-02-15", selesai: "2027-02-21" });
    A.fill(S); for (const e of g.B.events) if (e.auction) e.daftar = daftarBaru(true);
    // profil contoh untuk ruang demo saja, ditandai sumber "contoh"
    const dasar: Apa = { SSS: 90, S: 78, A: 64, B: 52, N: 38 };
    for (const p of S.players) if (p.tier) {
      const acak = (i: number) => ((p.id * 37 + i * 53) % 21) - 10, sumbu = Object.fromEntries(SUMBU.map(([k], i) => [k, Math.max(5, Math.min(99, dasar[p.tier] + acak(i)))]));
      p.profil = { grup: GRUP_DARI_ROLE[p.role], sumbu, stat: Object.fromEntries(STAT.map(([k], i) => [k, Math.max(3, Math.min(99, dasar[p.tier] + acak(i + 7)))])), skill: SKILL_AWAL.filter((_, i) => (p.id + i) % 5 === 0).slice(0, 3), hero: p.heroes.slice(0, 3), gaya: "", sumber: "contoh", yakin: "sedang", catatan: "", t: now };
    }
    turnamenContoh(g, now);
  } else {
    g.B.events.push({ id: 1, nama: "Auction Season 4", kat: "Turnamen", tgl: "2027-01-30", jam: "19:30", kanal: "YouTube", link: "", butuh: 3, status: "draf", info: "Lelang pemain 16 squad.", auction: true, daftar: daftarBaru(false) });
  }
  return g;
}

/* pembantu */
const id = (g: Data) => ++g.n;
const ev = (g: Data, i: Apa) => g.B.events.find((e: Apa) => e.id === i);
const evWajib = (g: Data, i: Apa) => ev(g, i) ?? tolak("Event tidak ditemukan.");
const pl = (g: Data, i: Apa) => A.pl(g.S, i) ?? tolak("Pemain tidak ditemukan.");
const catat = (g: Data, k: Konteks | string, t: string) => A.note(g.S, typeof k === "string" ? k : k.nama, t);
export const auc = (g: Data) => g.B.events.find((e: Apa) => e.auction && e.status !== "selesai");
const aucWajib = (g: Data) => auc(g) ?? tolak("Tidak ada event auction yang aktif.");
const isi = (x: Apa): number[] => [...Object.values(x.s as Record<string, number>), ...x.c];
const dariSquad = (e: Apa) => ["Turnamen", "Persiapan S4"].includes(e.kat);
const timE = (g: Data, e: Apa): number[] => e.kat === "Sparring Timnas" ? [TIM] : e.pic ? [e.pic] : g.S.squads.map((q: Apa) => q.id);
const namaTim = (g: Data, i: number) => i === TIM ? "Timnas PLP" : A.sq(g.S, i)?.name;
const kolam = (g: Data, e: Apa, q: number): number[] => q === TIM ? g.TN.skuad.map((x: Apa) => x.pid) : dariSquad(e) ? A.owned(g.S, q).map((x: Apa) => x.pid) : g.S.players.filter((p: Apa) => p.status === "disetujui").map((p: Apa) => p.id);
const jejak = (x: Apa, w: string, now: number, t: string) => { x.h.unshift({ w, j: now, t }); x.h.length = Math.min(x.h.length, 30); x.v = (x.v ?? 0) + 1; };
/** Pemain keluar dari squad. Kalau ada pengganti (transfer 1 lawan 1), pengganti langsung menempati slotnya
 *  sehingga lineup tidak bolong. Lineup event yang sudah selesai (arsip) tidak diubah. */
const bersih = (g: Data, q: number, pid: number, now: number, alasan: string, masuk: number | null = null) => {
  for (const kk in g.R) {
    const [e, s] = kk.split(":").map(Number), x = g.R[kk], E = ev(g, e);
    if (s !== q || !E || E.status === "selesai" || (q !== TIM && !dariSquad(E)) || !isi(x).includes(pid)) continue;
    const slot = ROLES.find((r) => x.s[r] === pid);
    if (masuk != null && !isi(x).includes(masuk)) {
      if (slot) x.s[slot] = masuk; else x.c = x.c.map((i: number) => (i === pid ? masuk : i));
      jejak(x, "Sistem", now, `${pl(g, pid).nick} ${alasan}, digantikan ${pl(g, masuk).nick}${slot ? ` di ${slot}` : " di cadangan"}`);
    } else {
      if (slot) delete x.s[slot]; x.c = x.c.filter((i: number) => i !== pid);
      if (!turnamenJalan(g, e)) x.st = "draf"; jejak(x, "Sistem", now, `${pl(g, pid).nick} ${alasan}`);
    }
  }
  // pergantian per pertandingan yang belum dimainkan ikut diperbarui
  for (const t of g.TM ?? []) for (const L of t.laga ?? []) for (const [sid, y] of Object.entries(L.lineup ?? {}) as [string, Apa][]) {
    if (L.status === "selesai" || Number(sid) !== q) continue;
    y.inti = y.inti.map((i: number) => (i === pid ? masuk : i)).filter((i: Apa) => i != null); y.cad = y.cad.map((i: number) => (i === pid ? masuk : i)).filter((i: Apa) => i != null);
  }
};
/** catatan perombakan roster Timnas: siapa masuk, siapa keluar, kapan */
const rombak = (g: Data, k: Konteks, jenis: string, nick: string, role: string, ket = "") => { g.TN.riwayat ??= []; g.TN.riwayat.unshift({ t: k.now, jenis, nick, role, ket, oleh: k.nama }); g.TN.riwayat.length = Math.min(g.TN.riwayat.length, 300); catat(g, k, `${nick} ${jenis === "masuk" ? "masuk" : "keluar dari"} Timnas`); };
const turnamenJalan = (g: Data, e: number) => (g.TM ?? []).some((t: Apa) => t.ev === e && t.status === "jalan");
export const jendela = (g: Data, now: number) => { const t = hariIni(now); return g.TR.win.find((w: Apa) => w.mulai <= t && t <= w.selesai); };
const pakai = (g: Data, q: number, now: number) => { const w = jendela(g, now); return w ? g.TR.list.filter((t: Apa) => t.win === w.id && t.st === "sah" && (t.from === q || t.to === q)).length + g.TR.beli.filter((b: Apa) => b.win === w.id && b.sid === q).length : 0; };
const cekT = (g: Data, t: Apa, now: number) => {
  if (!jendela(g, now)) return "Bursa transfer sedang tutup.";
  for (const q of [t.from, t.to]) if (pakai(g, q, now) >= g.TR.max) return `${A.sq(g.S, q)?.name} sudah memakai jatah ${g.TR.max} transfer.`;
  return A.checkTransfer(g.S, t);
};
// dipanggil sebelum setiap perintah dan setiap pengiriman data
export const tokenBaru = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (x) => x.toString(16).padStart(2, "0")).join("");
export const ADEGAN = ["auction", "jadwal", "jeda", "laga", "bracket", "klasemen"];
const siarBaru = () => ({ token: tokenBaru(), adegan: "jeda", jeda: { jenis: "mulai", judul: "", sub: "Pak Login Pak", sampai: 0, mvp: null }, tm: null, laga: null, v: 0 });
/* traktir admin lewat Sociabuzz. Uang tidak lewat HUB; HUB hanya mencatat kabar traktiran yang dikirim Sociabuzz. */
export const LINK_TRAKTIR = "https://sociabuzz.com/pakloginpak/tribe";
const LINK_SB = /^https:\/\/(www\.)?sociabuzz\.com\/[a-z0-9_.-]{2,40}\/tribe\/?$/i;
const traktirBaru = () => ({ aktif: true, link: LINK_TRAKTIR, ajak: "Biar admin makin semangat ngurus turnamen dan event PLP.", list: [] as Apa[] });
const rapi = (v: Apa, n: number) => (typeof v === "string" || typeof v === "number" ? String(v) : "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
/** Mencatat satu traktiran dari webhook Sociabuzz. Email dan data pembayaran tidak pernah disimpan. Kembali false kalau sudah pernah tercatat. */
export function traktirMasuk(g: Data, x: Apa, now: number): boolean {
  g.TK ??= traktirBaru();
  const idT = rapi(x?.id, 80), nominal = Math.round(Number(x?.amount_settled ?? x?.amount));
  if (!idT) tolak("ID traktiran kosong.");
  if (!Number.isFinite(nominal) || nominal < 1 || nominal > 100_000_000) tolak("Nominal traktiran tidak valid.");
  if (g.TK.list.some((t: Apa) => t.id === idT)) return false;
  const anonim = x?.is_anonymous === true || x?.anonymous === true || x?.is_anonymous === 1;
  const nama = (!anonim && rapi(x?.supporter ?? x?.supporter_name ?? x?.name, 40)) || "Anonim";
  const t = Date.parse(rapi(x?.created_at, 40)), waktuT = Number.isFinite(t) && t <= now + 864e5 ? t : now;
  g.TK.list.unshift({ id: idT, nama, nominal, pesan: rapi(x?.message ?? x?.supporter_message, 140), t: waktuT, sembunyi: false });
  g.TK.list.sort((a: Apa, b: Apa) => b.t - a.t); g.TK.list.length = Math.min(g.TK.list.length, 1000);
  A.note(g.S, "Sociabuzz", `Traktiran masuk dari ${nama}: Rp${nominal.toLocaleString("id-ID")}`);
  return true;
}
/* pemicu notifikasi yang bergantung pada waktu atau mesin lelang (penjualan terjadi di alarm, bukan di perintah) */
function pemicuWaktu(g: Data, now: number) {
  if (!g.NX) { g.NX = { sales: g.S.sales.length, mulai: !!g.S.mulai }; for (const t of g.TM ?? []) if (t.status === "selesai") t.dikabari = true; }
  if (g.S.sales.length < g.NX.sales) g.NX.sales = g.S.sales.length;
  for (const x of g.S.sales.slice(g.NX.sales)) { const p = g.S.players.find((z: Apa) => z.id === x.pid), q = A.sq(g.S, x.sid); if (p && q) kabari(g, { kat: "penting", judul: `Kamu bergabung dengan ${q.name}`, isi: x.price ? `${q.name} membelimu di auction seharga ${x.price} Gold.` : `Kamu masuk ${q.name} lewat undian.`, hal: "squad", ke: { pid: [p.id] } }, now); }
  g.NX.sales = g.S.sales.length;
  if (g.S.mulai && !g.NX.mulai) kabari(g, { kat: "auction", judul: "Auction dimulai", isi: "Auction pemain sudah berjalan. Buka PLP HUB untuk menonton langsung.", hal: "auction", ke: { semua: true } }, now);
  g.NX.mulai = !!g.S.mulai;
  for (const x of g.KB ?? []) if (x.notif && !x.dikabari && (!x.terbit || x.terbit <= now)) { x.dikabari = true; kabari(g, { kat: "kabar", judul: x.judul, isi: x.isi, hal: "beranda", ke: { semua: true }, gambar: x.fotos?.[0] ?? x.foto ?? "" }, now); }
  for (const t of g.TM ?? []) if (t.status === "selesai" && !t.dikabari) { t.dikabari = true; const j = juara(t)[0], p = pesertaTm(g, t).find((z: Apa) => z.id === j); kabari(g, { kat: "turnamen", judul: `${t.nama} selesai`, isi: p ? `Selamat untuk ${p.nama}, juara ${t.nama}!` : `${t.nama} sudah selesai.`, hal: "turnamen", ke: { semua: true } }, now); }
}
const uidPesanan = (o: Apa) => (typeof o.key === "string" && o.key.startsWith("u") ? o.key.slice(1) : "");

export function rawat(g: Data, now: number) {
  g.SIAR ??= siarBaru(); g.TM ??= []; g.migrasi ??= []; g.TK ??= traktirBaru();
  for (const p of g.M.produk) { if (!p.opsi) p.opsi = opsiLama(p); p.fotos ??= p.foto ? [p.foto] : []; }
  for (const o of g.M.pesanan) { o.opsi ??= { size: o.size }; o.kirim ??= "kirim"; if (o.status === "bayar" && o.batasBayar && now > o.batasBayar) { o.status = "batal"; o.catatan = "Dibatalkan otomatis karena melewati batas bayar."; A.note(g.S, "Sistem", `Pesanan ${o.id} batal otomatis, lewat batas bayar`); } }
  // pre-order: setelah batas, kuota tercapai atau semua pesanan dibatalkan dan dana dikembalikan
  for (const p of g.M.produk) if (p.po && !p.po.diputus && p.batas && p.batas < hariIni(now)) {
    const L = g.M.pesanan.filter((o: Apa) => o.pid === p.id && o.status !== "batal"), n = L.reduce((s: number, o: Apa) => s + o.qty, 0);
    p.po.diputus = true; p.po.tercapai = n >= p.po.min;
    if (!p.po.tercapai) for (const o of L) { o.refund = ["cek", "lunas"].includes(o.status); o.status = "batal"; o.catatan = `Kuota pre-order ${p.po.min} pcs tidak tercapai.${o.refund ? " Dana akan dikembalikan admin." : ""}`; }
    A.note(g.S, "Sistem", `Pre-order ${p.nama} ${p.po.tercapai ? "tercapai" : "tidak tercapai, pesanan dibatalkan"}`);
  }
  // tier B ditambahkan 18 Des 2026: data lama belum punya harga B
  if (g.S.cfg.B == null) g.S.cfg.B = 50;
  for (const [k, v] of Object.entries(LANGKAH)) g.S.cfg[k] ??= v;
  g.acc.panelis ??= ["usul"];
  g.TS ??= { ...KUOTA_AWAL, sss: g.S.squads.length || KUOTA_AWAL.sss }; g.SKILL ??= [...SKILL_AWAL]; g.TV ??= [];
  // peran tiering lama (Carry, Playmaker, Fighter, Tank, Support) diganti nama lane
  for (const p of g.S.players) if (p.profil) { p.profil.grup = grupLama(p.profil.grup, p.role); if (p.profil.grup2) p.profil.grup2 = grupLama(p.profil.grup2, p.role); if (p.profil.grup2 === p.profil.grup) p.profil.grup2 = ""; }
  // nilai lama (0-10, empat atribut) dipindah ke pentagon supaya tidak hilang
  for (const p of g.S.players) if (p.nilai && !p.profil) { const n = p.nilai, x = (v: Apa) => (typeof v === "number" ? Math.round(v * 10) : 50); p.profil = { grup: GRUP_DARI_ROLE[p.role] ?? "gold", sumbu: { farm: x(n.farm), dmg: x(n.mek), tf: x(n.fight), tahan: 50, obj: x(n.rot) }, stat: {}, skill: [], hero: (p.heroes ?? []).slice(0, 3), gaya: "", sumber: "manual", yakin: "rendah", catatan: "Dipindah dari nilai lama", t: now }; delete p.nilai; delete p.ovr; }
  g.TR.harga.B ??= 20;
  // izin kirim pengumuman untuk semua admin (19 Des 2026)
  if (!g.migrasi.includes("izin-notif")) { for (const r of ["turnamen", "caster", "merch"]) if (g.acc[r] && !g.acc[r].includes("notif")) g.acc[r].push("notif"); g.migrasi.push("izin-notif"); }
  siapNotif(g); pemicuWaktu(g, now); tautOtomatis(g);
  // Ketua PLP pindah ke warna hitam emas (20 Des 2026)
  if (!g.migrasi.includes("ketua-hitamemas")) { const x = (g.LC ?? []).find((z: Apa) => z.k === "ketua" && z.warna === "ungu"); if (x) x.warna = "hitamemas"; g.migrasi.push("ketua-hitamemas"); }
  if (!g.migrasi.includes("izin-turnamen")) { if (g.acc.turnamen && !g.acc.turnamen.includes("turnamen")) g.acc.turnamen.push("turnamen"); g.migrasi.push("izin-turnamen"); }
  for (const e of g.B.events) if (e.auction && !e.daftar) e.daftar = daftarBaru(!!g.demo);
  const w = jendela(g, now);
  if (w && !w.bonus && g.S.status === "selesai") { w.bonus = true; A.bonus(g.S, g.TR.bonus, "Sistem"); }
}
const picK = (g: Data, k: Konteks): number => { if (k.sid == null || !k.peran.includes("pic") || !A.sq(g.S, k.sid)) tolak("Hanya untuk PIC."); return k.sid as number; };
const terdaftar = (g: Data, k: Konteks) => {
  if (k.demo) return; // di ruang demo, formulir boleh dicoba berulang kali
  if (k.pid != null && ["menunggu", "disetujui", "tunggu", "bursa", "daftarbursa"].includes(A.pl(g.S, k.pid)?.status)) tolak("Kamu sudah terdaftar sebagai pemain.");
  if (k.sid != null || g.picBaru.some((p: Apa) => p.key === k.kunci && ["menunggu", "tunggu"].includes(p.status))) tolak("PIC tidak bisa mendaftar sebagai pemain.");
};
const isianPemain = (a: Apa) => {
  const role = pilih(a.role, "Role utama", ROLES), cad = pilih(a.cad, "Role cadangan", ROLES);
  if (role === cad) tolak("Role cadangan harus berbeda dari role utama.");
  return { nick: teks(a.nick, "Nickname", 18), gid: digit(a.gid, "ID game"), server: digit(a.server, "Server"), wa: telp(a.wa), role, cad, heroes: heroes(a.heroes), foto: berkas(a.foto) };
};
const unik = (g: Data, o: Apa, kecuali = 0) => { if (g.S.players.some((p: Apa) => p.id !== kecuali && p.gid === o.gid && !["ditolak", "mundur"].includes(p.status))) tolak("ID game ini sudah terdaftar."); };
const daftarWajib = (g: Data, k: Konteks) => { const e = aucWajib(g); if (!bukaDaftar(e, k.now)) tolak(e.daftar?.buka ? "Pendaftaran sudah melewati batas tanggal." : "Pendaftaran event ini belum dibuka."); return e; };
const tautkan = (g: Data, k: Konteks, f: Apa) => { if (!k.demo && g.users[k.uid]) Object.assign(g.users[k.uid], f); };
const kuota = (g: Data, kind: string) => auc(g)?.daftar?.kuota?.[kind] ?? KUOTA[kind];
const disetujui = (g: Data, kind: string) => kind === "pic" ? g.S.squads.length : g.S.players.filter((p: Apa) => p.kind === kind && p.status === "disetujui").length;

/* rating pemain: nilai 0.0 sampai 10.0 per kemampuan, overall = rata-rata kecuali dikoreksi admin */
export const REAKSI = ["suka", "api", "tawa", "kaget", "tepuk"];
const HAL_KABAR = ["turnamen", "auction", "daftar", "transfer", "timnas", "broadcast", "merch", "mcgg", "squad", "pemain"];
const angka100 = (v: Apa, label: string) => { const n = typeof v === "string" && v.trim() !== "" ? Number(v.replace(",", ".")) : v; if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 100) tolak(`${label} harus angka 0 sampai 100.`); return Math.round(n); };
/** profil tiering diisi admin (atau impor data S3 nanti). Semua isian diperiksa di server. */
const isiProfil = (g: Data, a: Apa, lama: Apa = {}) => {
  const grup = pilih(a.grup, "Kelompok peran", GRUP.map((x) => x[0]));
  const grup2 = a.grup2 ? pilih(a.grup2, "Peran kedua", GRUP.map((x) => x[0])) : "";
  const sumbu = Object.fromEntries(SUMBU.map(([k, l]) => [k, angka100(a.sumbu?.[k], l)]));
  const stat: Apa = {}; for (const [k, l] of STAT) if (a.stat?.[k] !== undefined && a.stat[k] !== null && a.stat[k] !== "") stat[k] = angka100(a.stat[k], l);
  const skill = Array.isArray(a.skill) ? [...new Set(a.skill.map((x: Apa) => teks(x, "Spesial skill", 28)))] : [];
  if (skill.length > 5) tolak("Maksimal 5 spesial skill."); for (const x of skill) if (!g.SKILL.includes(x)) tolak(`Spesial skill "${x}" belum ada di daftar.`);
  const hero = Array.isArray(a.hero) ? a.hero.map((x: Apa) => teks(x, "Hero andalan", 24)).filter(Boolean) : [];
  if (hero.length > 3) tolak("Hero andalan maksimal 3.");
  const ovr = a.ovr === "" || a.ovr === null || a.ovr === undefined ? undefined : angka100(a.ovr, "Koreksi rating");
  const o: Apa = { grup, grup2: grup2 === grup ? "" : grup2, sumbu, stat, skill, hero, gaya: teks(a.gaya ?? "", "Gaya main", 40, 0), sumber: pilih(a.sumber ?? lama.sumber ?? "manual", "Sumber", SUMBER.map((x) => x[0])), yakin: pilih(a.yakin ?? lama.yakin ?? "sedang", "Keyakinan", YAKIN.map((x) => x[0])), catatan: teks(a.catatan ?? "", "Catatan", 300, 0) };
  if (ovr !== undefined) o.ovr = ovr;
  return o;
};
const bolehKoleksi = (g: Data, k: Konteks) => k.peran.includes("super") || bisa(g, k, "tier") || bisa(g, k, "event");

/* ===== Member terverifikasi dari web lama (pool tiering) =====
 * g.MP.list: { no, mid, nick, eligible, dilihat, hilang?, profil?, tier?, pid? }. Dicocokkan hanya lewat member_id. */
export const ID_POOL = 1_000_000;
const siapPool = (g: Data) => (g.MP ??= { list: [], n: 0, t: 0, galat: "" });
const poolNo = (g: Data, no: Apa) => siapPool(g).list.find((x: Apa) => x.no === Number(no)) ?? tolak("Member tidak ditemukan.");
/** gabungkan hasil feed web lama. Member yang hilang dari feed tidak dihapus, hanya ditandai, supaya nilai tiering tidak hilang. */
export function poolGabung(g: Data, rows: { member_id: string; nickname: string; eligible: boolean; email_hash?: string }[], now: number) {
  const P = siapPool(g), ada = new Map(P.list.map((x: Apa) => [x.mid, x])), lihat = new Set<string>(); let baru = 0, ganti = 0;
  for (const r of rows) {
    const mid = String(r.member_id).trim(), nick = String(r.nickname).replace(/\s+/g, " ").trim().slice(0, 40); if (!mid || !nick) continue;
    lihat.add(mid); const x: Apa = ada.get(mid);
    const eh = typeof r.email_hash === "string" && /^[a-f0-9]{64}$/.test(r.email_hash) ? r.email_hash : undefined;
    if (!x) { P.list.push({ no: ++P.n, mid, nick, eligible: !!r.eligible, dilihat: now, ...(eh ? { eh } : {}) }); baru++; }
    else { if (x.nick !== nick) { x.nick = nick; ganti++; } x.eligible = !!r.eligible; x.dilihat = now; delete x.hilang; if (eh) x.eh = eh; else delete x.eh; }
  }
  let hilang = 0; for (const x of P.list) if (!lihat.has(x.mid) && !x.hilang) { x.hilang = true; hilang++; }
  P.t = now; P.galat = ""; tautOtomatis(g);
  return { total: lihat.size, baru, ganti, hilang };
}
/** pasangkan member dengan pendaftar yang akunnya sudah membawa member_id */
export function tautOtomatis(g: Data) {
  const P = g.MP; if (!P?.list?.length) return;
  // akun HUB yang emailnya sama dengan email di web lama (dibandingkan sebagai sidik, bukan email asli)
  const dipakai = new Set(Object.values(g.users ?? {}).map((u: Apa) => u.member_id).filter((m) => m != null && m !== "").map(String));
  for (const u of Object.values(g.users ?? {}) as Apa[]) {
    if (!u.eh || (u.member_id != null && u.member_id !== "")) continue;
    const L = P.list.filter((x: Apa) => x.eh === u.eh && !x.hilang);
    if (L.length === 1 && !dipakai.has(L[0].mid)) { u.member_id = L[0].mid; u.lewat = "email"; dipakai.add(L[0].mid); }
  }
  for (const u of Object.values(g.users ?? {}) as Apa[]) {
    if (u.pid == null || u.member_id == null || u.member_id === "") continue;
    const p = A.pl(g.S, u.pid), x = P.list.find((z: Apa) => z.mid === String(u.member_id));
    if (p && x && x.pid == null && (p.member_id == null || String(p.member_id) === x.mid) && !P.list.some((z: Apa) => z.pid === p.id)) pasang(g, p, x);
  }
}
/** pasang member ke pemain: nilai tiering dari pool dipakai kalau pemain belum punya */
function pasang(g: Data, p: Apa, x: Apa) {
  p.member_id = x.mid; x.pid = p.id;
  if (x.profil && !p.profil) p.profil = { ...x.profil };
  const terjual = g.S.sales.some((s: Apa) => s.pid === p.id) || g.S.lot?.pid === p.id;
  if (x.tier && !p.tier && !terjual) { p.tier = x.tier; p.rating[p.role] = x.tier; }
  if (x.lencana?.length) p.lencana = [...new Set([...(p.lencana ?? []), ...x.lencana])];
}
/** hubungkan akun HUB ke member web lama dari link bertanda tangan. Pemeriksaan tanda tangan dilakukan hub. */
export function hubungkanAkun(g: Data, uid: string, mid: string, nonce: string, exp: number, now: number) {
  const u = g.users?.[uid] ?? tolak("Akun tidak ditemukan. Coba masuk lagi.");
  if (exp < now) tolak("Link sudah kedaluwarsa. Tekan lagi tombol Hubungkan di web lama.");
  g.NONCE = (g.NONCE ?? []).filter((x: Apa) => x.exp > now);
  if (g.NONCE.some((x: Apa) => x.n === nonce)) tolak("Link ini sudah dipakai. Tekan lagi tombol Hubungkan di web lama.");
  const lain = Object.entries(g.users).find(([id, z]: Apa) => id !== uid && String(z.member_id ?? "") === mid);
  if (lain) tolak("Member ini sudah terhubung ke akun Google lain. Hubungi admin.");
  if (u.member_id != null && u.member_id !== "" && String(u.member_id) !== mid) {
    const p = u.pid != null ? A.pl(g.S, u.pid) : null; if (p?.member_id) tolak("Akunmu sudah terhubung ke member lain. Hubungi admin.");
  }
  g.NONCE.push({ n: nonce, exp }); u.member_id = mid; u.lewat = "link"; tautOtomatis(g);
  return (g.MP?.list ?? []).find((x: Apa) => x.mid === mid)?.nick ?? "";
}

/** member yang belum terhubung ke pendaftar, dalam bentuk yang bisa dinilai seperti pemain */
export const poolBebas = (g: Data) => (g.MP?.list ?? []).filter((x: Apa) => x.pid == null && x.eligible && !x.hilang);

/** baris impor dicocokkan memakai ID pemain HUB, ID game, atau member_id web lama. Tidak pernah memakai nickname. */
export const cocokkan = (g: Data, x: Apa) => {
  const ok = (p: Apa) => p && !["ditolak", "mundur"].includes(p.status);
  if (x?.id != null && x.id !== "") { const p = A.pl(g.S, Number(x.id)); return ok(p) ? p : null; }
  if (x?.member_id != null && x.member_id !== "") { const u = Object.values(g.users ?? {}).find((z: Apa) => z.member_id != null && String(z.member_id) === String(x.member_id)) as Apa; const p = u?.pid != null ? A.pl(g.S, u.pid) : null; return ok(p) ? p : null; }
  if (x?.gid != null && /^\d+$/.test(String(x.gid))) { const p = g.S.players.find((z: Apa) => z.gid === String(x.gid) && ok(z)); return p ?? null; }
  return null;
};

/* merch: isian pesanan disusun per produk */
const isiOpsi = (g: Data, p: Apa, v: Apa, qty: number, kecuali = 0) => {
  const out: Apa = {};
  for (const x of p.opsi ?? []) {
    const nilai = v?.[x.id]; if ((nilai === undefined || nilai === null || nilai === "") && !x.wajib) continue;
    if (x.jenis === "pilihan") { const c = x.pilihan.find((y: Apa) => y.nilai === nilai) ?? tolak(`Pilih ${x.label.toLowerCase()}.`);
      if (c.stok != null) { const pakai = g.M.pesanan.filter((o: Apa) => o.pid === p.id && o.id !== kecuali && o.status !== "batal" && (o.opsi?.[x.id] ?? o.size) === c.nilai).reduce((s: number, o: Apa) => s + o.qty, 0); if (pakai + qty > c.stok) tolak(c.stok - pakai > 0 ? `${x.label} ${c.nilai} tinggal ${c.stok - pakai}.` : `${x.label} ${c.nilai} habis.`); }
      out[x.id] = c.nilai; }
    if (x.jenis === "teks") out[x.id] = teks(nilai, x.label, x.maks ?? 12).toUpperCase();
    if (x.jenis === "angka") { const n = typeof nilai === "number" ? nilai : /^\d{1,3}$/.test(String(nilai)) ? Number(nilai) : tolak(`${x.label} harus angka.`); out[x.id] = String(angka(n, x.label, x.min ?? 0, x.max ?? 99));
      if (x.unik && g.M.pesanan.some((o: Apa) => o.pid === p.id && o.id !== kecuali && o.status !== "batal" && o.opsi?.[x.id] === out[x.id])) tolak(`${x.label} ${out[x.id]} sudah dipakai pemesan lain. Pilih angka lain.`); }
  }
  return out;
};
const hargaSatuan = (p: Apa, pil: Apa) => p.harga + (p.opsi ?? []).filter((x: Apa) => x.jenis === "pilihan").reduce((s: number, x: Apa) => s + (x.pilihan.find((y: Apa) => y.nilai === pil[x.id])?.tambah ?? 0), 0);
const opsiLama = (p: Apa) => [{ id: "size", label: "Size", jenis: "pilihan", wajib: true, pilihan: (p.size?.length ? p.size : ["All size"]).map((v: string) => ({ nilai: v, tambah: 0, stok: null })) }];

/* lineup */
const roster = (g: Data, k: Konteks, a: Apa) => {
  const e = evWajib(g, a.ev), q = angka(a.sid, "Squad", 1, 999);
  if (["draf", "selesai"].includes(e.status) || e.auction || e.kat === "Khusus siaran" || !timE(g, e).includes(q)) tolak("Event ini tidak bisa disusun lineup-nya.");
  if (!bisa(g, k, "roster") && !(k.peran.includes("pic") && k.sid === q)) tolak("Kamu tidak bertugas di event ini.");
  const x = (g.R[`${e.id}:${q}`] ??= { s: {}, c: [], st: "draf", h: [], v: 0 });
  if (a.v !== undefined && a.v !== x.v) tolak("Lineup baru saja diubah di tempat lain. Tampilan sudah diperbarui, silakan ulangi.");
  return { e, q, x };
};
const rosterDraf = (g: Data, k: Konteks, a: Apa) => { const r = roster(g, k, a); if (turnamenJalan(g, r.e.id)) tolak("Lineup terkunci sejak turnamen dimulai. Ganti pemain per pertandingan di halaman Turnamen."); if (r.x.st === "final") tolak("Lineup sudah final. Buka sebagai draf dulu."); return r; };

type P = (g: Data, k: Konteks, a: Apa) => string | void;
export const perintah: Record<string, P> = {
  /* auction */
  "lelang.mulai": (g, k) => { wajib(g, k, "kendali"); aucWajib(g); if (g.S.status === "siap" && !g.S.mulai) A.fill(g.S); harus(A.start(g.S, k.nama)); },
  "lelang.jeda": (g, k) => { wajib(g, k, "kendali"); A.pause(g.S, k.nama); },
  "lelang.sold": (g, k, a) => { wajib(g, k, "kendali"); if (g.S.lot?.pid !== a.pid) tolak("Pemain sudah berganti."); harus(A.sold(g.S, k.nama)); },
  "lelang.lewat": (g, k, a) => { wajib(g, k, "kendali"); if (g.S.lot?.pid !== a.pid) tolak("Pemain sudah berganti."); harus(A.pass(g.S, k.nama)); },
  "lelang.batal": (g, k) => { wajib(g, k, "kendali"); harus(A.undo(g.S, k.nama)); },
  "lelang.putus": (g, k, a) => { wajib(g, k, "kendali"); harus(A.decide(g.S, pilih(a.cara, "Pilihan", ["murah", "undi"]), k.nama)); },
  "lelang.koreksi": (g, k, a) => { wajib(g, k, "kendali"); harus(A.correct(g.S, a.id, a.harga, k.nama)); return "Harga dikoreksi."; },
  "lelang.atur": (g, k, a) => {
    wajib(g, k, "atur");
    const lama = g.S.cfg, c = { ...lama };
    for (const f of Object.keys(CFG)) if (a[f] !== undefined && !["inti", "cad", "akhir"].includes(f)) c[f] = angka(a[f], "Nilai pengaturan", ["budget", "step", "detik", "maks"].includes(f) || f.startsWith("langkah") ? 1 : 0, 100000);
    if (c.maks < c.detik) tolak("Batas hitungan tidak boleh di bawah detik per pemain.");
    for (const [t, l] of [["SSS", "langkahSSS"], ["S", "langkahS"], ["A", "langkahA"], ["B", "langkahB"], ["N", "langkahN"], ["cadangan", "langkahCad"]]) { if (!c[l]) tolak("Kelipatan bid tidak boleh 0."); if (c[t] % c[l]) tolak(`Harga awal ${t === "cadangan" ? "cadangan" : t} harus kelipatan ${c[l]}.`); }
    if (c.murah % c.step) tolak(`Harga jual murah harus kelipatan ${c.step}.`);
    const l = g.S.lot;
    for (const q of g.S.squads) { const sisa = A.gold(g.S, q.id) + c.budget - lama.budget - (l?.by === q.id && g.S.status !== "hasil" ? l.price : 0); if (sisa < 0) tolak(`Modal terlalu kecil. ${q.name} sudah memakai lebih dari itu.`); }
    g.S.cfg = c; catat(g, k, "Pengaturan auction diubah"); return "Pengaturan disimpan.";
  },
  "lelang.preset": (g, k, a) => { wajib(g, k, "atur"); g.S.cfg = { ...g.S.cfg, ...({ nol: NOL, sss: SSSSAJA, tier: PERTIER } as Apa)[pilih(a.nama, "Pilihan", ["nol", "sss", "tier"])] }; catat(g, k, "Harga awal diubah"); return "Harga awal disimpan."; },
  "lelang.kunci": (g, k, a) => { wajib(g, k, "atur"); if (g.kunci && !k.peran.includes("super")) tolak("Hanya Pengurus Utama yang bisa membuka kunci tier."); g.kunci = a.ya === true; if (g.kunci) { g.TV ??= []; g.TV.unshift({ v: (g.TV[0]?.v ?? 0) + 1, t: k.now, oleh: k.nama, tier: Object.fromEntries(g.S.players.filter((p: Apa) => p.tier).map((p: Apa) => [p.id, p.tier])) }); g.TV.length = Math.min(g.TV.length, 20); } catat(g, k, g.kunci ? "Tier dikunci" : "Kunci tier dibuka"); },
  bid: (g, k, a) => {
    aucWajib(g); wajib(g, k, "bid"); const sid = picK(g, k), dulu = g.S.lot?.by;
    if (g.S.lot?.pid !== a.pid) tolak("Pemain sudah berganti.");
    if (typeof a.amt === "number" && g.S.lot.by !== sid && a.amt < A.nextBid(g.S)) tolak(`Harga baru saja naik. Tekan lagi untuk bid ${A.nextBid(g.S)}.`);
    harus(A.bid(g.S, sid, a.amt));
    if (dulu && dulu !== sid) { const p = A.pl(g.S, g.S.lot.pid), q = A.sq(g.S, sid); kabari(g, { kat: "auction", judul: "Bid-mu dilewati", isi: `${q?.name ?? "Squad lain"} menawar ${g.S.lot.price} Gold untuk ${p?.nick ?? "pemain ini"}.`, hal: "auction", ke: { sid: [dulu] }, gabung: "dilewati" }, k.now); }
  },
  bidUntuk: (g, k, a) => { aucWajib(g); wajib(g, k, "kendali"); if (g.S.lot?.pid !== a.pid) tolak("Pemain sudah berganti."); if (!A.sq(g.S, a.sid)) tolak("Squad tidak ditemukan."); harus(A.bid(g.S, a.sid, a.amt ?? A.nextBid(g.S), k.nama)); },

  /* pendaftaran dan pemain */
  "daftar.pemain": (g, k, a) => {
    daftarWajib(g, k); terdaftar(g, k); const kind = pilih(a.kind, "Jenis", ["inti", "cadangan"]), o = isianPemain(a); unik(g, o);
    const p = { id: id(g), ...o, tier: null, tags: [], rating: {}, kind, status: "menunggu", key: k.kunci };
    g.S.players.push(p); tautkan(g, k, { pid: p.id }); catat(g, p.nick, `Mendaftar sebagai ${kind === "inti" ? "pemain inti" : "cadangan"}`); return "Pendaftaran terkirim, menunggu persetujuan admin.";
  },
  "daftar.pic": (g, k, a) => {
    daftarWajib(g, k); terdaftar(g, k); if (g.S.mulai) tolak("Auction sudah dimulai, pendaftaran PIC ditutup.");
    const o = { id: id(g), pic: teks(a.pic, "Nama PIC", 24), name: teks(a.name, "Nama squad", 24), wa: telp(a.wa), status: "menunggu", key: k.kunci, uid: k.uid };
    g.picBaru.push(o); catat(g, o.pic, "Mendaftar sebagai PIC"); return "Pendaftaran terkirim, menunggu persetujuan admin.";
  },
  "daftar.putus": (g, k, a) => {
    wajib(g, k, "setuju"); const pic = a.jenis === "pic", p = (pic ? g.picBaru : g.S.players).find((x: Apa) => x.id === a.id);
    if (!p || !["menunggu", "tunggu"].includes(p.status)) tolak("Pendaftaran ini sudah diproses.");
    const nama = p.nick || p.pic;
    if (a.ya !== true) { p.status = "ditolak"; catat(g, k, `Pendaftaran ${nama} ditolak`); return; }
    if (disetujui(g, pic ? "pic" : p.kind) >= kuota(g, pic ? "pic" : p.kind) || g.S.mulai) { p.status = "tunggu"; catat(g, k, `${nama} masuk daftar tunggu`); return `${nama} masuk daftar tunggu.`; }
    p.status = "disetujui"; if (!pic) kabari(g, { kat: "penting", judul: "Pendaftaranmu disetujui", isi: `Selamat, kamu terdaftar sebagai ${p.kind === "inti" ? "pemain inti" : "pemain cadangan"}.`, hal: "beranda", ke: { pid: [p.id] } }, k.now); else if (p.uid) kabari(g, { kat: "penting", judul: "Pendaftaran PIC disetujui", isi: `Squad ${p.name} sudah disetujui.`, hal: "beranda", ke: { uid: [p.uid] } }, k.now);
    if (pic) {
      if (g.S.players.some((x: Apa) => x.key === p.key && ["menunggu", "disetujui", "tunggu"].includes(x.status))) { p.status = "menunggu"; tolak("Orang ini juga terdaftar sebagai pemain. Tolak salah satunya dulu."); }
      const q = { id: Math.max(0, ...g.S.squads.map((x: Apa) => x.id)) + 1, name: p.name, pic: p.pic, wa: p.wa, key: p.key, uid: p.uid }; g.S.squads.push(q);
      if (g.users[p.uid]) g.users[p.uid].sid = q.id;
    } else if (g.S.status === "siap") A.fill(g.S);
    catat(g, k, `${nama} disetujui`);
  },
  "daftar.atur": (g, k, a) => {
    wajib(g, k, "event"); const e = evWajib(g, a.id), d = (e.daftar ??= daftarBaru(false)), kq: Apa = {};
    const jenis = e.auction ? ["pic", "inti", "cadangan"] : ["tim"];
    for (const j of jenis) kq[j] = angka(a.kuota?.[j], `Kuota ${j}`, 1, 500);
    Object.assign(d, { buka: a.buka === true, batas: tanggal(a.batas, "Batas pendaftaran", true), kuota: kq });
    catat(g, k, `Pendaftaran ${e.nama} ${d.buka ? "dibuka" : "ditutup"}`); return d.buka ? "Pendaftaran dibuka." : "Pendaftaran ditutup.";
  },
  "squad.logo": (g, k, a) => {
    const q = A.sq(g.S, a.sid) ?? tolak("Squad tidak ditemukan.");
    if (!bisa(g, k, "setuju") && !(k.peran.includes("pic") && k.sid === q.id)) tolak("Hanya PIC squad ini atau admin.");
    q.logo = berkas(a.file); catat(g, k, `Logo ${q.name} ${q.logo ? "diganti" : "dihapus"}`); return q.logo ? "Logo squad disimpan." : "Logo squad dihapus.";
  },
  /* panel tiering */
  "profil.simpan": (g, k, a) => {
    wajib(g, k, "tier"); if (g.kunci && !k.peran.includes("super")) tolak("Tier sudah dikunci. Hanya Pengurus Utama yang bisa mengubah profil.");
    const p = pl(g, a.pid), o = isiProfil(g, a, p.profil); p.profil = { ...o, t: k.now, oleh: k.nama }; catat(g, k, `Profil tiering ${p.nick} diperbarui`); return "Profil disimpan.";
  },
  "profil.hapus": (g, k, a) => { wajib(g, k, "tier"); if (g.kunci && !k.peran.includes("super")) tolak("Tier sudah dikunci."); const p = pl(g, a.pid); delete p.profil; catat(g, k, `Profil tiering ${p.nick} dihapus`); return "Profil dihapus."; },
  /* daftar member buatan admin untuk event ke depan (misalnya peserta fun match) */
  "koleksi.simpan": (g, k, a) => {
    if (!bolehKoleksi(g, k)) tolak("Hanya admin yang bisa membuat daftar."); const nama = teks(a.nama, "Nama daftar", 40); g.KO ??= [];
    if (a.id) { const x = g.KO.find((z: Apa) => z.id === Number(a.id)) ?? tolak("Daftar tidak ditemukan."); x.nama = nama; return "Nama daftar disimpan."; }
    if (g.KO.length >= 30) tolak("Maksimal 30 daftar. Hapus daftar lama dulu.");
    const id = (g.KOn = (g.KOn ?? 0) + 1); g.KO.push({ id, nama, isi: [], t: k.now }); catat(g, k, `Daftar member dibuat: ${nama} (#${id})`); return "Daftar dibuat.";
  },
  "koleksi.hapus": (g, k, a) => { if (!bolehKoleksi(g, k)) tolak("Hanya admin yang bisa menghapus daftar."); const x = (g.KO ?? []).find((z: Apa) => z.id === Number(a.id)) ?? tolak("Daftar tidak ditemukan."); g.KO = g.KO.filter((z: Apa) => z !== x); catat(g, k, `Daftar member dihapus: ${x.nama}`); return "Daftar dihapus."; },
  "koleksi.atur": (g, k, a) => {
    if (!bolehKoleksi(g, k)) tolak("Hanya admin yang bisa mengubah daftar."); const x = (g.KO ?? []).find((z: Apa) => z.id === Number(a.id)) ?? tolak("Daftar tidak ditemukan.");
    const ref = String(a.ref ?? ""), m = /^([mp]):(\d+)$/.exec(ref) ?? tolak("Member tidak valid.");
    if (m[1] === "m" ? !(g.MP?.list ?? []).some((z: Apa) => z.no === Number(m[2])) : !A.pl(g.S, Number(m[2]))) tolak("Member tidak ditemukan.");
    if (a.ya === true) { if (!x.isi.includes(ref)) { if (x.isi.length >= 700) tolak("Daftar sudah penuh."); x.isi.push(ref); } } else x.isi = x.isi.filter((z: string) => z !== ref);
    return;
  },
  /* lencana kehormatan (Juara S1-S3, Juara BY1, Timnas PLP) untuk pemain S4 atau member web lama */
  "lencana.atur": (g, k, a) => {
    wajib(g, k, "tier"); const L = Array.isArray(a.daftar) ? [...new Set(a.daftar.map(String))] : tolak("Daftar lencana tidak valid.");
    const D: Apa[] = g.LC ?? LENCANA_AWAL; for (const x of L) if (!D.some((z) => z.k === x)) tolak("Lencana tidak dikenal.");
    const t = a.pid != null ? pl(g, a.pid) : poolNo(g, a.no), nama = t.nick;
    if (L.length) t.lencana = L; else delete t.lencana;
    // pemain dan member yang sudah terhubung memakai lencana yang sama
    if (a.pid != null) { const x = (g.MP?.list ?? []).find((z: Apa) => z.pid === t.id); if (x) { if (L.length) x.lencana = L; else delete x.lencana; } }
    else if (t.pid != null) { const p = A.pl(g.S, t.pid); if (p) { if (L.length) p.lencana = L; else delete p.lencana; } }
    catat(g, k, `Lencana ${nama}: ${L.length ? L.map((x) => D.find((z) => z.k === x)?.nama).join(", ") : "dihapus"}`); return "Lencana disimpan.";
  },
  /* jenis lencana: tambah, ubah nama, warna, ikon, dan urutan. Khusus Pengurus Utama. */
  "lencana.daftar": (g, k, a) => {
    if (!k.peran.includes("super")) tolak("Hanya Pengurus Utama yang bisa mengatur jenis lencana.");
    const L = Array.isArray(a.daftar) ? a.daftar : tolak("Daftar lencana tidak valid."); if (!L.length || L.length > 20) tolak("Isi 1 sampai 20 jenis lencana.");
    const lama = new Set((g.LC ?? LENCANA_AWAL).map((x: Apa) => x.k)), pakai = new Set<string>();
    const baru = L.map((x: Apa) => {
      let kk = typeof x.k === "string" && lama.has(x.k) ? x.k : ""; if (!kk) { g.LCn = (g.LCn ?? 0) + 1; kk = `c${g.LCn}`; }
      if (pakai.has(kk)) tolak("Ada lencana ganda."); pakai.add(kk);
      return { k: kk, nama: teks(x.nama, "Nama lencana", 18), warna: pilih(x.warna, "Warna", Object.keys(WARNA_LC)), ikon: pilih(x.ikon, "Ikon", Object.keys(IKON_LC)) };
    });
    const nama = new Set<string>(); for (const x of baru) { const n = x.nama.toLowerCase(); if (nama.has(n)) tolak(`Nama lencana "${x.nama}" dipakai dua kali.`); nama.add(n); }
    // lencana yang dihapus ikut dilepas dari semua pemain dan member
    const hapus = [...lama].map(String).filter((x) => !pakai.has(x));
    if (hapus.length) for (const t of [...g.S.players, ...(g.MP?.list ?? [])]) if (t.lencana) { t.lencana = t.lencana.filter((x: string) => !hapus.includes(x)); if (!t.lencana.length) delete t.lencana; }
    g.LC = baru; catat(g, k, "Daftar lencana diubah"); return "Daftar lencana disimpan.";
  },
  "pool.profil": (g, k, a) => {
    wajib(g, k, "tier"); if (g.kunci && !k.peran.includes("super")) tolak("Tier sudah dikunci. Hanya Pengurus Utama yang bisa mengubah profil.");
    const x = poolNo(g, a.no); if (x.pid != null) tolak("Member ini sudah terhubung ke pendaftar. Ubah profil di baris pemainnya.");
    x.profil = { ...isiProfil(g, a, x.profil), t: k.now, oleh: k.nama }; catat(g, k, `Profil tiering ${x.nick} (member web lama) diperbarui`); return "Profil disimpan.";
  },
  "pool.profilHapus": (g, k, a) => { wajib(g, k, "tier"); if (g.kunci && !k.peran.includes("super")) tolak("Tier sudah dikunci."); const x = poolNo(g, a.no); delete x.profil; catat(g, k, `Profil tiering ${x.nick} dihapus`); return "Profil dihapus."; },
  "pool.tier": (g, k, a) => {
    wajib(g, k, "tier"); if (g.kunci && !k.peran.includes("super")) tolak("Tier sudah dikunci."); const x = poolNo(g, a.no); if (x.pid != null) tolak("Member ini sudah terhubung ke pendaftar.");
    const t = a.tier === "" ? "" : pilih(a.tier, "Tier", TIERS); catat(g, k, `Tier ${x.nick} (member web lama): ${x.tier || "belum ada"} menjadi ${t || "kosong"}`); if (t) x.tier = t; else delete x.tier; return;
  },
  /* hubungkan pendaftar dengan member web lama secara manual. Keputusan admin, tidak pernah otomatis dari nickname. */
  "pool.tautkan": (g, k, a) => {
    wajib(g, k, "tier"); const p = pl(g, a.pid), x = poolNo(g, a.no);
    if (x.pid != null && x.pid !== p.id) tolak(`Member ini sudah terhubung ke ${A.pl(g.S, x.pid)?.nick ?? "pemain lain"}.`);
    if (siapPool(g).list.some((z: Apa) => z.pid === p.id && z !== x)) tolak(`${p.nick} sudah terhubung ke member lain. Lepas dulu.`);
    const pr = !!p.profil; pasang(g, p, x); catat(g, k, `${p.nick} dihubungkan ke member web lama ${x.nick}`);
    return pr && x.profil ? "Terhubung. Pemain sudah punya profil, jadi profilnya tetap dipakai." : x.profil ? "Terhubung. Nilai tiering member dipakai untuk pemain ini." : "Terhubung.";
  },
  "pool.lepas": (g, k, a) => {
    wajib(g, k, "tier"); const p = pl(g, a.pid), x = siapPool(g).list.find((z: Apa) => z.pid === p.id) ?? tolak("Pemain ini belum terhubung ke member web lama.");
    delete x.pid; delete p.member_id; catat(g, k, `${p.nick} dilepas dari member web lama ${x.nick}`); return "Hubungan dilepas. Nilai tiering pemain tetap ada.";
  },
  // impor nilai pentagon dari CSV/Excel. Dicocokkan lewat ID, tidak pernah lewat nickname. Semua baris dicek dulu.
  "rating.impor": (g, k, a) => {
    wajib(g, k, "tier"); if (g.kunci && !k.peran.includes("super")) tolak("Tier sudah dikunci.");
    const rows = Array.isArray(a.rows) ? a.rows : tolak("Data impor tidak valid.");
    if (!rows.length || rows.length > 400) tolak("Impor 1 sampai 400 baris sekaligus.");
    const pakai = new Set<number>();
    const siap = rows.map((x: Apa, i: number) => {
      const p = cocokkan(g, x) ?? tolak(`Baris ${i + 2}: pemain tidak ditemukan. Pakai kolom id_pemain, id_game, atau member_id.`);
      if (pakai.has(p.id)) tolak(`Baris ${i + 2}: ${p.nick} muncul lebih dari sekali.`); pakai.add(p.id);
      try { return [p, isiProfil(g, { ...(p.profil ?? {}), ...x, sumbu: { ...(p.profil?.sumbu ?? {}), ...(x.sumbu ?? {}) }, grup: x.grup || p.profil?.grup }, p.profil)] as const; }
      catch (e) { if (e instanceof Tolak) tolak(`Baris ${i + 2}: ${e.message}`); throw e; }
    });
    for (const [p, o] of siap) p.profil = { ...(p.profil ?? {}), ...o, t: k.now, oleh: k.nama };
    catat(g, k, `Impor nilai: ${siap.length} pemain diperbarui`); return `${siap.length} pemain diperbarui.`;
  },
  "tier.kuota": (g, k, a) => {
    wajib(g, k, "tier"); const q = { sss: angka(a.sss, "Kuota SSS", 0, 200), s: angka(a.s, "Persen S", 0, 100), a: angka(a.a, "Persen A", 0, 100), b: angka(a.b, "Persen B", 0, 100) };
    if (q.s + q.a + q.b > 100) tolak("Jumlah persen S, A, dan B tidak boleh lebih dari 100."); g.TS = q; catat(g, k, "Kuota saran tier diubah"); return "Kuota disimpan.";
  },
  "tier.terapkan": (g, k, a) => {
    wajib(g, k, "tier"); if (g.kunci && !k.peran.includes("super")) tolak("Tier sudah dikunci.");
    const L = g.S.players.filter((p: Apa) => ["disetujui", "tunggu", "bursa", "daftarbursa"].includes(p.status)), M = poolBebas(g);
    const saran = saranTier([...L, ...M.map((x: Apa) => ({ id: ID_POOL + x.no, profil: x.profil }))], g.TS);
    const pilihan = Array.isArray(a.pid) ? new Set(a.pid.map(Number)) : null; let n = 0;
    for (const x of M) { const t = saran.get(ID_POOL + x.no); if (!t || (pilihan && !pilihan.has(ID_POOL + x.no)) || x.tier === t) continue; x.tier = t; n++; }
    for (const p of L) {
      const t = saran.get(p.id); if (!t || (pilihan && !pilihan.has(p.id)) || p.tier === t) continue;
      if (g.S.sales.some((x: Apa) => x.pid === p.id) || g.S.lot?.pid === p.id) continue;
      p.tier = t; p.rating[p.role] = t; n++;
    }
    if (g.S.status === "siap") A.fill(g.S);
    catat(g, k, `Saran tier diterapkan ke ${n} pemain`); return n ? `${n} pemain mendapat tier sesuai saran.` : "Semua tier sudah sesuai saran.";
  },
  "skill.atur": (g, k, a) => {
    wajib(g, k, "tier"); const L = Array.isArray(a.daftar) ? [...new Set(a.daftar.map((x: Apa) => teks(x, "Nama skill", 28)).filter(Boolean))] : tolak("Daftar skill tidak valid.");
    if (L.length > 40) tolak("Maksimal 40 pilihan skill."); g.SKILL = L; catat(g, k, "Daftar spesial skill diubah"); return "Daftar skill disimpan.";
  },
  // usulan panelis: disiapkan, belum ditampilkan di aplikasi
  "tier.usul": (g, k, a) => {
    wajib(g, k, "usul"); if (g.kunci) tolak("Tier sudah dikunci."); const p = pl(g, a.pid);
    p.usul ??= {}; p.usul[k.kunci] = { tier: pilih(a.tier, "Tier", TIERS), catatan: teks(a.catatan ?? "", "Catatan", 300, 0), nama: k.nama, t: k.now }; return "Usulan disimpan.";
  },
  "profil.ubah": (g, k, a) => {
    const admin = bisa(g, k, "setuju"), p = pl(g, admin && a.id ? a.id : k.pid);
    if (!admin && (g.S.mulai || p.status !== "menunggu")) tolak("Profil sudah terkunci. Minta admin untuk mengubahnya.");
    const o: Apa = isianPemain(a); unik(g, o, p.id); if (!o.foto) delete o.foto; Object.assign(p, o); catat(g, k, `Profil ${p.nick} diubah`); return "Profil disimpan.";
  },
  tier: (g, k, a) => {
    wajib(g, k, "tier"); if (g.kunci && !k.peran.includes("super")) tolak("Tier sudah dikunci."); const p = pl(g, a.id), t = pilih(a.tier, "Tier", TIERS);
    if (g.S.sales.some((x: Apa) => x.pid === p.id) || g.S.lot?.pid === p.id) tolak("Tier pemain yang sudah dilelang tidak bisa diubah.");
    catat(g, k, `Tier ${p.nick}: ${p.tier || "belum ada"} menjadi ${t}`); p.tier = t; p.rating[p.role] = t;
    if (g.S.status === "siap" && p.kind === g.S.kind && p.status === "disetujui") A.fill(g.S);
  },
  tag: (g, k, a) => {
    wajib(g, k, "tag"); const p = pl(g, a.id), t = Array.isArray(a.tags) ? [...new Set(a.tags.map((x: Apa) => teks(x, "Tag", 28)))] : tolak("Tag tidak valid.");
    if (t.length > 4) tolak("Maksimal 4 tag per pemain."); p.tags = t; for (const x of t) if (!g.tagList.includes(x) && g.tagList.length < 60) g.tagList.push(x); catat(g, k, `Tag ${p.nick}: ${t.join(", ") || "dikosongkan"}`);
  },
  mundur: (g, k, a) => {
    wajib(g, k, "setuju"); const p = pl(g, a.id), x = g.S.sales.find((z: Apa) => z.pid === p.id);
    if (g.S.lot?.pid === p.id) tolak("Pemain ini sedang dilelang.");
    if (!x) { if (g.S.mulai && g.S.status !== "selesai") tolak("Tunggu auction selesai, atau biarkan pemain ini dilelang lalu diganti."); p.status = "mundur"; if (g.S.status === "siap") A.fill(g.S); catat(g, k, `${p.nick} mundur`); return `${p.nick} ditandai mundur.`; }
    if (g.S.status !== "selesai") tolak("Penggantian bisa dilakukan setelah auction selesai."); const q = x.sid;
    harus(A.replace(g.S, p.id, a.ganti, k.nama)); bersih(g, q, p.id, k.now, "mundur"); return "Pemain sudah diganti.";
  },

  /* event dan siaran */
  "event.simpan": (g, k, a) => {
    const siar = a.siaran === true; wajib(g, k, siar ? "caster" : "event"); const old = a.id ? evWajib(g, a.id) : null;
    if (siar && old && old.kat !== "Khusus siaran") tolak("Jadwal event ini diatur Admin Turnamen.");
    const o: Apa = { nama: teks(a.nama, "Nama event", 50), tgl: tanggal(a.tgl, "Tanggal"), jam: jam(a.jam), info: teks(a.info ?? "", "Keterangan", 140, 0) };
    o.kat = siar ? "Khusus siaran" : pilih(a.kat, "Kategori", ["Fun Match", "Antar komunitas", "Persiapan S4", "Turnamen", ...(old ? [old.kat] : [])]);
    if (!siar) {
      o.pic = a.pic ? angka(a.pic, "PIC", 1, 999) : 0; if (o.pic && !A.sq(g.S, o.pic)) tolak("PIC tidak ditemukan."); o.auction = a.auction === true;
      const st = pilih(a.status, "Status", ["draf", "terbit", "selesai"]); o.status = st === "terbit" ? (["buka", "tutup"].includes(old?.status) ? old.status : "buka") : st;
      if (o.auction && o.status !== "selesai" && g.B.events.some((x: Apa) => x !== old && x.auction && x.status !== "selesai")) tolak("Masih ada event auction lain yang aktif. Selesaikan atau hapus dulu.");
      if (old?.auction && (!o.auction || o.status === "selesai")) A.pause(g.S, k.nama);
    } else o.status = old?.status ?? "buka";
    const geser = old && (old.tgl !== o.tgl || old.jam !== o.jam) && g.B.apps.some((x: Apa) => x.ev === old.id && x.status === "diterima");
    if (old) Object.assign(old, o); else g.B.events.push({ id: id(g), kanal: "YouTube", link: "", butuh: 2, ...o });
    if (siar) perintah["event.siaran"](g, k, { ...a, id: (old ?? g.B.events.at(-1)).id });
    catat(g, k, `Event ${o.nama} ${old ? "diubah" : "dibuat"}`); return geser ? "Event disimpan. Jadwal berubah, kabari caster yang sudah diterima." : "Event disimpan.";
  },
  "event.siaran": (g, k, a) => {
    wajib(g, k, "caster"); const e = evWajib(g, a.id), b = angka(a.butuh, "Jumlah caster", 1, 10);
    if (g.B.apps.filter((x: Apa) => x.ev === e.id && x.status === "diterima").length > b) tolak("Jumlah caster tidak boleh di bawah yang sudah diterima.");
    const khusus = e.kat === "Khusus siaran", o: Apa = { butuh: b, kanal: pilih(a.kanal, "Kanal", ["YouTube", "TikTok", "Discord", "Lainnya"]), link: tautan(a.link) };
    if (a.status !== undefined) { if (!khusus && !["buka", "tutup"].includes(e.status)) tolak("Status event ini diatur Admin Turnamen."); o.status = pilih(a.status, "Status", khusus ? ["draf", "buka", "tutup", "selesai"] : ["buka", "tutup"]); }
    Object.assign(e, o); catat(g, k, `Siaran ${e.nama} diatur`); return "Siaran disimpan.";
  },
  "event.hapus": (g, k, a) => {
    wajib(g, k, "event"); const e = evWajib(g, a.id); if (e.auction) A.pause(g.S, k.nama);
    g.B.events = g.B.events.filter((x: Apa) => x !== e); g.B.apps = g.B.apps.filter((x: Apa) => x.ev !== e.id); for (const kk in g.R) if (kk.startsWith(`${e.id}:`)) delete g.R[kk]; catat(g, k, `Event ${e.nama} dihapus`); return "Event dihapus.";
  },
  "caster.daftar": (g, k, a) => {
    const e = evWajib(g, a.ev); if (e.status !== "buka") tolak("Pendaftaran event ini sudah ditutup.");
    if (g.B.apps.some((x: Apa) => x.ev === e.id && x.key === k.kunci)) tolak("Kamu sudah mendaftar di event ini.");
    const main = Object.keys(g.R).some((kk) => kk.startsWith(`${e.id}:`) && k.pid != null && isi(g.R[kk]).includes(k.pid)); if (main) tolak("Kamu bertanding di event ini, jadi tidak bisa menjadi caster.");
    g.B.apps.push({ id: id(g), ev: e.id, key: k.kunci, fid: k.pid ?? k.sid ?? 0, pid: k.pid, nick: teks(a.nick, "Nama", 24), wa: telp(a.wa), gid: digit(a.gid, "ID game"), server: digit(a.server, "Server"), posisi: pilih(a.posisi, "Posisi", POSISI), exp: teks(a.exp, "Pengalaman", 140), status: "menunggu" });
    catat(g, k, `Mendaftar caster ${e.nama}`); return "Pendaftaran terkirim. Admin Caster akan menghubungi lewat WA.";
  },
  "caster.batal": (g, k, a) => { const x = g.B.apps.find((z: Apa) => z.id === a.id); if (!x || x.key !== k.kunci || x.status !== "menunggu") tolak("Pendaftaran ini tidak bisa dibatalkan."); g.B.apps = g.B.apps.filter((z: Apa) => z !== x); return "Pendaftaran dibatalkan."; },
  "caster.putus": (g, k, a) => {
    wajib(g, k, "caster"); const x = g.B.apps.find((z: Apa) => z.id === a.id) ?? tolak("Pendaftar tidak ditemukan."), e = evWajib(g, x.ev), st = pilih(a.st, "Status", ["diterima", "ditolak", "menunggu"]);
    if (st === "diterima") {
      if (g.B.apps.filter((z: Apa) => z !== x && z.ev === e.id && z.status === "diterima").length >= e.butuh) tolak("Slot caster event ini sudah penuh.");
      if (Object.keys(g.R).some((kk) => kk.startsWith(`${e.id}:`) && x.pid && isi(g.R[kk]).includes(x.pid))) tolak("Orang ini bertanding di event yang sama.");
    }
    x.status = st; catat(g, k, `Caster ${x.nick} untuk ${e.nama}: ${st}`);
  },
  "siar.atur": (g, k, a) => {
    wajib(g, k, "siaran"); const x = g.SIAR, ad = pilih(a.adegan, "Adegan", ADEGAN);
    if (ad === "auction" && !auc(g)) tolak("Tidak ada auction yang aktif.");
    if (a.jeda) {
      const j = a.jeda, m = j.menit === undefined || j.menit === null || j.menit === "" ? 0 : angka(j.menit, "Hitung mundur (menit)", 0, 600);
      x.jeda = { jenis: pilih(j.jenis, "Jenis layar", ["mulai", "istirahat", "mvp", "terimakasih"]), judul: teks(j.judul ?? "", "Judul", 60, 0), sub: teks(j.sub ?? "", "Keterangan", 90, 0), sampai: m ? k.now + m * 6e4 : 0, mvp: j.mvp ? pl(g, j.mvp).id : null };
    }
    if (a.tm !== undefined) x.tm = a.tm === null ? null : (g.TM ?? []).some((t: Apa) => t.id === a.tm) ? a.tm : tolak("Turnamen tidak ditemukan.");
    if (a.laga !== undefined) x.laga = a.laga === null ? null : angka(a.laga, "Pertandingan", 1, 1e9);
    x.adegan = ad; x.v++; return "Tayangan diganti.";
  },
  "siar.token": (g, k) => { wajib(g, k, "caster"); g.SIAR.token = tokenBaru(); catat(g, k, "Link tayangan OBS diganti"); return "Link tayangan diganti. Pasang link baru di OBS."; },
  "caster.pesan": (g, k, a) => { wajib(g, k, "caster"); g.B.tpl = teks(a.tpl, "Pesan", 500); return "Pesan disimpan."; },

  /* merch */
  "merch.pesan": (g, k, a) => {
    const p = g.M.produk.find((x: Apa) => x.id === a.pid); if (!p || p.status !== "buka" || (p.batas && p.batas < hariIni(k.now))) tolak("Pemesanan produk ini sudah ditutup.");
    const qty = angka(a.qty, "Jumlah", 1, 20), pil = isiOpsi(g, p, a.opsi, qty), cara = pilih(a.kirim ?? "kirim", "Pengiriman", p.ambil ? ["kirim", "ambil"] : ["kirim"]);
    const alamat = cara === "kirim" ? { alamat: teks(a.alamat, "Alamat", 160), kel: teks(a.kel, "Kelurahan", 80), kec: teks(a.kec, "Kecamatan", 80), kota: teks(a.kota, "Kota", 80), prov: pilih(a.prov, "Provinsi", PROVINSI) } : { alamat: "", kel: "", kec: "", kota: "", prov: "" };
    const o: Apa = { id: g.M.n + 1, key: k.kunci, pid: p.id, harga: hargaSatuan(p, pil), opsi: pil, size: pil.size ?? "", qty, nama: teks(a.nama, "Nama lengkap", 80), ...alamat, hp: telp(a.hp), ket: teks(a.ket ?? "", "Keterangan", 160, 0), kirim: cara, status: "ongkir", ongkir: null, bukti: null, resi: "", catatan: "", t: k.now };
    if (cara === "ambil") { o.ongkir = 0; o.status = "bayar"; o.batasBayar = k.now + (p.bayarJam ?? 48) * 36e5; }
    g.M.n++; g.M.pesanan.push(o); catat(g, k, `Pesanan baru PLP-${String(o.id).padStart(4, "0")}`); return cara === "ambil" ? "Pesanan terkirim. Silakan transfer, barang diambil saat event." : "Pesanan terkirim. Tunggu admin mengisi ongkir.";
  },
  "merch.ubah": (g, k, a) => {
    const o = g.M.pesanan.find((x: Apa) => x.id === a.id), p = o && g.M.produk.find((x: Apa) => x.id === o.pid);
    if (!o || o.key !== k.kunci || ["kirim", "batal"].includes(o.status)) tolak("Pesanan ini tidak bisa diubah."); if (p.batas && p.batas < hariIni(k.now)) tolak("Batas pengubahan pesanan sudah lewat.");
    const baru = { ...o.opsi }; for (const x of p.opsi.filter((z: Apa) => z.jenis !== "pilihan")) if (a.opsi?.[x.id] !== undefined) baru[x.id] = a.opsi[x.id];
    o.opsi = isiOpsi(g, p, baru, o.qty, o.id); catat(g, k, `Pesanan ${o.id} diubah`); return "Pesanan diperbarui.";
  },
  "merch.batal": (g, k, a) => { const o = g.M.pesanan.find((x: Apa) => x.id === a.id); if (!o || !["ongkir", "bayar"].includes(o.status) || (o.key !== k.kunci && !bisa(g, k, "merch"))) tolak("Pesanan ini tidak bisa dibatalkan."); o.status = "batal"; o.catatan = ""; catat(g, k, `Pesanan ${o.id} dibatalkan`); return "Pesanan dibatalkan."; },
  "merch.bukti": (g, k, a) => { const o = g.M.pesanan.find((x: Apa) => x.id === a.id); if (!o || o.key !== k.kunci || o.status !== "bayar") tolak("Pesanan ini tidak menunggu pembayaran."); o.bukti = berkas(a.file) ?? tolak("Bukti transfer wajib diunggah."); o.status = "cek"; o.catatan = ""; return "Bukti terkirim, menunggu dicek admin."; },
  "merch.proses": (g, k, a) => {
    wajib(g, k, "merch"); const o = g.M.pesanan.find((x: Apa) => x.id === a.id) ?? tolak("Pesanan tidak ditemukan."), c = pilih(a.aksi, "Tindakan", ["ongkir", "lunas", "ulang", "resi"]);
    if (c === "ongkir") { if (!["ongkir", "bayar"].includes(o.status)) tolak("Ongkir pesanan ini sudah tidak bisa diubah."); o.ongkir = angka(a.ongkir, "Ongkir", 0, 5e6); if (o.status === "ongkir") o.batasBayar = k.now + ((g.M.produk.find((x: Apa) => x.id === o.pid)?.bayarJam ?? 48) * 36e5); o.status = "bayar"; }
    else if (c === "resi") { if (o.status !== "lunas") tolak("Pesanan ini belum lunas."); o.resi = teks(a.resi, "Nomor resi", 30); o.status = "kirim"; if (uidPesanan(o)) kabari(g, { kat: "penting", judul: "Pesananmu dikirim", isi: `Pesanan PLP-${String(o.id).padStart(4, "0")} sudah dikirim.`, hal: "merch", ke: { uid: [uidPesanan(o)] } }, k.now); }
    else { if (o.status !== "cek") tolak("Pesanan ini tidak menunggu pengecekan."); o.status = c === "lunas" ? "lunas" : "bayar"; o.catatan = c === "ulang" ? "Bukti transfer belum sesuai. Silakan unggah ulang." : ""; if (c === "ulang") o.bukti = null; if (uidPesanan(o)) kabari(g, { kat: "penting", judul: c === "lunas" ? "Pembayaran diterima" : "Bukti transfer perlu diunggah ulang", isi: `Pesanan PLP-${String(o.id).padStart(4, "0")}${c === "lunas" ? " sudah lunas." : ": bukti transfer belum sesuai."}`, hal: "merch", ke: { uid: [uidPesanan(o)] } }, k.now); }
    catat(g, k, `Pesanan ${o.id}: ${{ ongkir: "ongkir diisi", lunas: "pembayaran diterima", ulang: "bukti diminta ulang", resi: "dikirim" }[c]}`); return "Pesanan diperbarui.";
  },
  "merch.rek": (g, k, a) => { wajib(g, k, "merch"); g.M.rek = { bank: teks(a.bank, "Bank", 30), no: teks(a.no, "Nomor rekening", 30), an: teks(a.an, "Atas nama", 40) }; catat(g, k, "Rekening pembayaran diubah"); return "Rekening disimpan."; },
  "merch.produk": (g, k, a) => {
    wajib(g, k, "merch"); const L = Array.isArray(a.opsi) ? a.opsi : []; if (L.length > 6) tolak("Maksimal 6 isian per produk.");
    const opsi = L.map((x: Apa, i: number) => {
      const jenis = pilih(x?.jenis, "Jenis isian", ["pilihan", "teks", "angka"]), o: Apa = { id: x?.id && /^[a-z0-9]{1,12}$/.test(x.id) ? x.id : `o${i + 1}`, label: teks(x?.label, "Nama isian", 24), jenis, wajib: x?.wajib !== false };
      if (jenis === "pilihan") { const P = Array.isArray(x.pilihan) ? x.pilihan : []; if (!P.length || P.length > 30) tolak(`${o.label}: isi 1 sampai 30 pilihan.`);
        o.pilihan = P.map((y: Apa) => ({ nilai: teks(y?.nilai, "Pilihan", 20), tambah: y?.tambah ? angka(y.tambah, "Tambahan harga", 0, 1e7) : 0, stok: y?.stok === null || y?.stok === undefined || y?.stok === "" ? null : angka(y.stok, "Stok", 0, 1e5) }));
        if (new Set(o.pilihan.map((y: Apa) => y.nilai.toLowerCase())).size !== o.pilihan.length) tolak(`${o.label}: ada pilihan ganda.`); }
      if (jenis === "angka") { o.min = angka(x.min ?? 0, "Angka terkecil", 0, 999); o.max = angka(x.max ?? 99, "Angka terbesar", o.min, 999); o.unik = x.unik === true; }
      if (jenis === "teks") o.maks = angka(x.maks ?? 12, "Panjang teks", 1, 30);
      return o;
    });
    if (new Set(opsi.map((x: Apa) => x.id)).size !== opsi.length) tolak("Isian ganda.");
    const fotos = Array.isArray(a.fotos) ? a.fotos.map(berkas).filter(Boolean) : []; if (fotos.length > 6) tolak("Maksimal 6 foto produk.");
    const o: Apa = { nama: teks(a.nama, "Nama produk", 40), harga: angka(a.harga, "Harga", 1000, 1e8), status: pilih(a.status, "Status", ["draf", "segera", "buka", "tutup"]), batas: tanggal(a.batas, "Batas pemesanan", true), info: teks(a.info ?? "", "Keterangan", 200, 0),
      opsi, tabel: teks(a.tabel ?? "", "Tabel ukuran", 600, 0), po: a.po ? { min: angka(a.po, "Kuota minimal pre-order", 1, 10000) } : null, ambil: a.ambil === true, ambilInfo: teks(a.ambilInfo ?? "", "Info pengambilan", 120, 0), bayarJam: angka(a.bayarJam ?? 48, "Batas bayar (jam)", 1, 336) };
    if (o.po && !o.batas) tolak("Pre-order wajib punya batas pemesanan.");
    o.size = opsi.find((x: Apa) => x.jenis === "pilihan")?.pilihan.map((y: Apa) => y.nilai) ?? ["All size"];
    const p = g.M.produk.find((x: Apa) => x.id === a.id); if (fotos.length) { o.fotos = fotos; o.foto = fotos[0]; } else if (a.fotos !== undefined && p && a.hapusFoto) { o.fotos = []; o.foto = null; }
    if (p) { if (p.po?.diputus) o.po = p.po; Object.assign(p, o); } else { g.M.produk.unshift({ id: id(g), bentuk: "kaos", warna: "#17345f", foto: null, fotos: [], ...o }); if (o.aktif !== false) kabari(g, { kat: "merch", judul: "Merch baru", isi: `${o.nama} sudah bisa dipesan.`, hal: "merch", ke: { semua: true } }, k.now); } catat(g, k, `Produk ${o.nama} disimpan`); return "Produk disimpan.";
  },

  /* lineup dan scouting */
  "lineup.pasang": (g, k, a) => {
    const { e, q, x } = rosterDraf(g, k, a), slot = pilih(a.slot, "Role", ["", ...ROLES]), p = pl(g, a.pid);
    if (!kolam(g, e, q).includes(p.id)) tolak("Pemain ini tidak bisa dipilih untuk event ini."); if (isi(x).includes(p.id)) tolak("Pemain ini sudah ada di lineup.");
    if (slot) { const old = x.s[slot]; x.s[slot] = p.id; if (old && x.c.length < BANGKU) x.c.push(old); } else { if (x.c.length >= BANGKU) tolak("Cadangan sudah penuh."); x.c.push(p.id); } x.v++;
  },
  "lineup.keluar": (g, k, a) => { const { x } = rosterDraf(g, k, a); for (const r of ROLES) if (x.s[r] === a.pid) delete x.s[r]; x.c = x.c.filter((i: number) => i !== a.pid); x.v++; },
  "lineup.pindah": (g, k, a) => {
    const { x } = rosterDraf(g, k, a), ke = pilih(a.ke, "Role", ["", ...ROLES]), dari = ROLES.find((r) => x.s[r] === a.pid) ?? "", lama = ke ? x.s[ke] : null;
    if (!isi(x).includes(a.pid)) tolak("Pemain tidak ada di lineup."); if (!ke && (x.c.length >= BANGKU || !dari)) tolak("Cadangan sudah penuh.");
    if (dari) delete x.s[dari]; else x.c = x.c.filter((i: number) => i !== a.pid); if (ke) { x.s[ke] = a.pid; if (lama) { if (dari) x.s[dari] = lama; else x.c.push(lama); } } else x.c.push(a.pid); x.v++;
  },
  "lineup.siap": (g, k, a) => { const { e, q } = rosterDraf(g, k, a); if (!kolam(g, e, q).includes(a.pid)) tolak("Pemain ini tidak ada di event ini."); g.AV[`${e.id}:${a.pid}`] = pilih(a.av, "Kesiapan", ["siap", "belum", "tidak"]); },
  "lineup.final": (g, k, a) => {
    const { e, q, x } = rosterDraf(g, k, a), kosong = ROLES.filter((r) => !x.s[r]); if (kosong.length) tolak(`Masih kosong: ${kosong.join(", ")}.`);
    const boleh = kolam(g, e, q), salah = isi(x).find((i) => !boleh.includes(i)); if (salah) tolak(`${pl(g, salah).nick} sudah tidak bisa dipilih untuk event ini.`); if (new Set(isi(x)).size !== isi(x).length) tolak("Ada pemain ganda.");
    const cas = g.B.apps.find((z: Apa) => z.ev === e.id && z.status === "diterima" && z.pid && isi(x).includes(z.pid)); if (cas) tolak(`${cas.nick} sudah menjadi caster di event ini.`);
    x.st = "final"; jejak(x, k.nama, k.now, "Lineup difinalisasi"); catat(g, k, `Lineup ${namaTim(g, q)} untuk ${e.nama} difinalisasi`); return "Lineup sudah final.";
  },
  "lineup.buka": (g, k, a) => { const { e, q, x } = roster(g, k, a); if (turnamenJalan(g, e.id)) tolak("Lineup terkunci sejak turnamen dimulai. Ganti pemain per pertandingan di halaman Turnamen."); if (x.st !== "final") return; x.st = "draf"; jejak(x, k.nama, k.now, "Lineup dibuka lagi sebagai draf"); catat(g, k, `Lineup ${namaTim(g, q)} untuk ${e.nama} dibuka lagi`); },
  nilai: (g, k, a) => { wajib(g, k, "roster"); const p = pl(g, a.pid), r = pilih(a.role, "Role", ROLES), n = pilih(a.nilai, "Rating", TIERS); p.rating[r] = n; p.evals = [{ role: r, n, w: k.nama, j: k.now }, ...(p.evals ?? [])].slice(0, 30); catat(g, k, `Rating ${p.nick} sebagai ${r}: ${n}`); return "Nilai disimpan."; },
  catatan: (g, k, a) => { const ad = bisa(g, k, "roster"); if (!ad) picK(g, k); g.NOTE.unshift({ pid: pl(g, a.pid).id, sid: ad ? 0 : k.sid, t: teks(a.t, "Catatan", 160), w: k.nama, j: k.now }); g.NOTE.length = Math.min(g.NOTE.length, 2000); return "Catatan disimpan."; },

  /* bursa transfer */
  "bursa.jadwal": (g, k, a) => {
    wajib(g, k, "transfer"); if (a.hapus) { g.TR.win = g.TR.win.filter((w: Apa) => w.id !== a.hapus); catat(g, k, "Jadwal bursa dihapus"); return "Jadwal dihapus."; }
    const t = hariIni(k.now), m = a.sekarang ? t : tanggal(a.mulai, "Tanggal mulai"), s = a.sekarang ? tambahHari(t, 6) : tanggal(a.selesai, "Tanggal selesai"); if (s < m) tolak("Tanggal selesai harus setelah tanggal mulai.");
    if (g.TR.win.some((w: Apa) => m <= w.selesai && s >= w.mulai)) tolak("Jadwal ini bertumpuk dengan jadwal lain."); g.TR.win.push({ id: id(g), mulai: m, selesai: s }); catat(g, k, "Jadwal bursa ditambahkan"); return "Jadwal bursa disimpan.";
  },
  "bursa.atur": (g, k, a) => { wajib(g, k, "transfer"); const h: Apa = {}; for (const t of TIERS) h[t] = angka(a.harga?.[t], `Harga ${t}`, 0, 10000); Object.assign(g.TR, { max: angka(a.max, "Jatah", 1, 7), bonus: angka(a.bonus, "Tambahan Gold", 0, 10000), harga: h }); catat(g, k, "Pengaturan bursa diubah"); return "Pengaturan bursa disimpan."; },
  "bursa.ajukan": (g, k, a) => {
    const from = picK(g, k), t = { from, to: a.to, want: a.want, give: a.give, gold: a.gold }; if (!A.sq(g.S, t.to)) tolak("Squad tidak ditemukan."); harus(cekT(g, t, k.now));
    if (g.TR.list.some((z: Apa) => ["pic", "admin"].includes(z.st) && z.from === from && z.want === t.want)) tolak("Tawaran untuk pemain ini masih berjalan."); g.TR.list.push({ ...t, id: ++g.TR.n, st: "pic", win: jendela(g, k.now).id }); catat(g, k, `Mengajukan transfer ke ${A.sq(g.S, t.to).name}`); kabari(g, { kat: "penting", judul: "Tawaran transfer masuk", isi: `${A.sq(g.S, from)?.name ?? "Squad lain"} mengajukan tawaran transfer ke squadmu.`, hal: "transfer", ke: { sid: [t.to] } }, k.now); return `Tawaran terkirim ke ${A.sq(g.S, t.to).pic}.`;
  },
  "bursa.jawab": (g, k, a) => { const me = picK(g, k), t = g.TR.list.find((z: Apa) => z.id === a.id); if (!t || t.st !== "pic" || t.to !== me) tolak("Tawaran ini tidak bisa dijawab."); if (a.ya === true) { harus(cekT(g, t, k.now)); t.st = "admin"; } else t.st = "tolak"; catat(g, k, `Tawaran transfer ${A.sq(g.S, t.from).name} ${a.ya === true ? "disetujui" : "ditolak"}`); },
  "bursa.batal": (g, k, a) => { const me = picK(g, k), t = g.TR.list.find((z: Apa) => z.id === a.id); if (!t || !["pic", "admin"].includes(t.st) || t.from !== me) tolak("Tawaran ini tidak bisa dibatalkan."); t.st = "batal"; },
  "bursa.sahkan": (g, k, a) => {
    wajib(g, k, "transfer"); const t = g.TR.list.find((z: Apa) => z.id === a.id); if (!t || t.st !== "admin") tolak("Transfer ini sudah diproses."); if (a.ya !== true) { t.st = "tolak"; catat(g, k, "Transfer tidak disahkan"); return; }
    harus(cekT(g, t, k.now) || A.transfer(g.S, t, k.nama)); t.st = "sah"; t.win = jendela(g, k.now).id; bersih(g, t.to, t.want, k.now, "pindah squad", t.give); bersih(g, t.from, t.give, k.now, "pindah squad", t.want);
    for (const [pid, ke] of [[t.want, t.from], [t.give, t.to]] as [Apa, number][]) for (const i of [pid].flat().filter(Boolean)) kabari(g, { kat: "penting", judul: "Kamu pindah squad", isi: `Transfer disahkan. Kamu sekarang bermain untuk ${A.sq(g.S, ke)?.name ?? "squad baru"}.`, hal: "squad", ke: { pid: [i] } }, k.now);
    kabari(g, { kat: "penting", judul: "Transfer disahkan", isi: "Transfer squadmu sudah disahkan admin.", hal: "transfer", ke: { sid: [t.from, t.to] } }, k.now);
    return "Transfer disahkan. Squad sudah diperbarui.";
  },
  "bebas.daftar": (g, k, a) => {
    if (!jendela(g, k.now)) tolak("Bursa transfer sedang tutup."); terdaftar(g, k); const o = isianPemain(a); unik(g, o); const p = { id: id(g), ...o, tier: null, tags: [], rating: {}, kind: "cadangan", status: "daftarbursa", key: k.kunci }; g.S.players.push(p); tautkan(g, k, { pid: p.id }); catat(g, p.nick, "Mendaftar sebagai pemain bursa"); return "Pendaftaran terkirim, menunggu admin.";
  },
  "bebas.putus": (g, k, a) => { wajib(g, k, "transfer"); const p = pl(g, a.id); if (p.status !== "daftarbursa") tolak("Pendaftaran ini sudah diproses."); if (a.ya !== true) { p.status = "ditolak"; return; } p.tier = pilih(a.tier, "Tier", TIERS); p.rating[p.role] = p.tier; p.status = "bursa"; catat(g, k, `${p.nick} masuk bursa sebagai tier ${p.tier}`); },
  "bebas.tawar": (g, k, a) => {
    const me = picK(g, k), p = pl(g, a.pid); if (!jendela(g, k.now)) tolak("Bursa transfer sedang tutup."); if (pakai(g, me, k.now) >= g.TR.max) tolak(`Jatah ${g.TR.max} transfer squadmu sudah terpakai.`);
    const t = { sid: me, pid: p.id, price: a.amt, drop: a.drop || null }; harus(A.checkFree(g.S, t, g.TR.harga[p.tier])); g.TR.bid = g.TR.bid.filter((b: Apa) => !(b.pid === p.id && b.sid === me)); g.TR.bid.push({ pid: p.id, sid: me, amt: t.price, drop: t.drop, t: k.now }); return "Tawaran rahasia terkirim.";
  },
  "bebas.tarik": (g, k, a) => { const me = picK(g, k); g.TR.bid = g.TR.bid.filter((b: Apa) => !(b.pid === a.pid && b.sid === me)); return "Tawaran ditarik."; },
  "bebas.menang": (g, k, a) => {
    wajib(g, k, "transfer"); const w = jendela(g, k.now) ?? tolak("Bursa transfer sedang tutup."), p = pl(g, a.pid), gagal: string[] = [];
    for (const b of g.TR.bid.filter((z: Apa) => z.pid === p.id).sort((x: Apa, y: Apa) => y.amt - x.amt || x.t - y.t)) {
      const e = pakai(g, b.sid, k.now) >= g.TR.max ? "jatah transfer habis" : A.takeFree(g.S, { sid: b.sid, pid: p.id, price: b.amt, drop: b.drop }, k.nama, g.TR.harga[p.tier]); if (e) { gagal.push(`${A.sq(g.S, b.sid).name}: ${e}`); continue; }
      g.TR.beli.push({ win: w.id, sid: b.sid, pid: p.id, amt: b.amt, drop: b.drop }); if (b.drop) bersih(g, b.sid, b.drop, k.now, "dilepas ke bursa", p.id); g.TR.bid = g.TR.bid.filter((z: Apa) => z.pid !== p.id); kabari(g, { kat: "penting", judul: `Kamu bergabung dengan ${A.sq(g.S, b.sid).name}`, isi: "Tawaranmu di bursa transfer diterima.", hal: "squad", ke: { pid: [p.id] } }, k.now); return `${p.nick} bergabung ke ${A.sq(g.S, b.sid).name}.`;
    }
    tolak(`Belum ada tawaran yang sah. ${gagal.join(" ")}`);
  },

  /* timnas */
  "timnas.tamu": (g, k, a) => {
    wajib(g, k, "timnas"); g.TN.tamu ??= [];
    if (a.hapus) { const x = g.TN.tamu.find((z: Apa) => z.id === a.hapus) ?? tolak("Pemain tidak ditemukan."); g.TN.tamu = g.TN.tamu.filter((z: Apa) => z !== x); rombak(g, k, "keluar", x.nick, x.role); return `${x.nick} keluar dari Timnas.`; }
    const o = { nick: teks(a.nick, "Nickname", 18), role: pilih(a.role, "Role", ROLES), kapten: a.kapten === true }, x = a.id ? g.TN.tamu.find((z: Apa) => z.id === a.id) ?? tolak("Pemain tidak ditemukan.") : null;
    if (o.kapten) { for (const z of g.TN.skuad) z.kapten = false; for (const z of g.TN.tamu) z.kapten = false; }
    if (x) Object.assign(x, o); else { g.TN.tamu.push({ id: id(g), ...o }); rombak(g, k, "masuk", o.nick, o.role); } return "Timnas diperbarui.";
  },
  "timnas.tim": (g, k, a) => {
    wajib(g, k, "timnas"); g.TN.tim ??= [];
    if (a.hapus) { g.TN.tim = g.TN.tim.filter((z: Apa) => z.id !== a.hapus); return "Squad seleksi dihapus."; }
    const L = Array.isArray(a.anggota) ? a.anggota : tolak("Anggota tidak valid."); if (L.length < 1 || L.length > 10) tolak("Isi 1 sampai 10 anggota.");
    const o = { nama: teks(a.nama, "Nama squad seleksi", 30), info: teks(a.info ?? "", "Keterangan", 140, 0), logo: berkas(a.logo), anggota: L.map((x: Apa) => ({ nick: teks(x?.nick, "Nickname", 18), role: x?.role ? pilih(x.role, "Role", ROLES) : "", pid: x?.pid ? pl(g, x.pid).id : null })) };
    const x = a.id ? g.TN.tim.find((z: Apa) => z.id === a.id) ?? tolak("Squad seleksi tidak ditemukan.") : null;
    if (x) { if (!a.logo) delete (o as Apa).logo; Object.assign(x, o); } else g.TN.tim.push({ id: id(g), ...o }); catat(g, k, `Squad seleksi ${o.nama} disimpan`); return "Squad seleksi disimpan.";
  },
  "timnas.pemain": (g, k, a) => {
    wajib(g, k, "timnas"); const p = pl(g, a.pid), x = g.TN.skuad.find((z: Apa) => z.pid === p.id);
    if (a.keluar) { g.TN.skuad = g.TN.skuad.filter((z: Apa) => z.pid !== p.id); bersih(g, TIM, p.id, k.now, "keluar dari Timnas"); rombak(g, k, "keluar", p.nick, x?.role ?? p.role); return `${p.nick} keluar dari Timnas.`; }
    const role = pilih(a.role, "Role", ROLES); if (x) { x.role = role; if (a.kapten) for (const z of g.TN.skuad) z.kapten = false; x.kapten = a.kapten === true; } else { if (a.baru !== true) tolak("Pemain ini tidak ada di Timnas."); if (!["disetujui", "bursa"].includes(p.status)) tolak("Pemain ini belum disetujui."); g.TN.skuad.push({ pid: p.id, role, kapten: false }); rombak(g, k, "masuk", p.nick, role); } return "Timnas diperbarui.";
  },
  "timnas.sparring": (g, k, a) => {
    wajib(g, k, "timnas"); const e = a.id ? evWajib(g, a.id) : null; if (e && e.kat !== "Sparring Timnas") tolak("Event ini bukan sparring Timnas."); const lawan = teks(a.lawan, "Lawan", 40), st = pilih(a.status, "Status", ["draf", "terbit", "selesai"]);
    const o = { lawan, nama: `Timnas PLP vs ${lawan}`, tgl: tanggal(a.tgl, "Tanggal"), jam: jam(a.jam), info: teks(a.info ?? "", "Keterangan", 140, 0), skor: teks(a.skor ?? "", "Skor", 10, 0), status: st === "terbit" ? (["buka", "tutup"].includes(e?.status) ? e.status : "buka") : st };
    if (e) Object.assign(e, o); else g.B.events.push({ id: id(g), kat: "Sparring Timnas", kanal: "YouTube", link: "", butuh: 2, ...o }); catat(g, k, `Sparring ${o.nama} disimpan`); return "Sparring disimpan.";
  },
  "timnas.seleksi": (g, k, a) => { wajib(g, k, "timnas"); const o = { judul: teks(a.judul, "Judul", 50), role: pilih(a.role, "Role", ["Semua role", ...ROLES]), tgl: tanggal(a.tgl, "Batas pendaftaran"), status: pilih(a.status, "Status", ["draf", "buka", "tutup"]), info: teks(a.info, "Keterangan", 200) }, x = g.TN.seleksi.find((z: Apa) => z.id === a.id); if (x) Object.assign(x, o); else g.TN.seleksi.unshift({ id: id(g), ...o }); catat(g, k, `Info seleksi ${o.judul} disimpan`); return "Info seleksi disimpan."; },
  "timnas.daftar": (g, k, a) => { const x = g.TN.seleksi.find((z: Apa) => z.id === a.id); if (k.pid == null || !["disetujui", "bursa"].includes(A.pl(g.S, k.pid)?.status)) tolak("Daftar dan disetujui sebagai pemain dulu."); if (!x || x.status !== "buka" || x.tgl < hariIni(k.now)) tolak("Seleksi ini sudah ditutup."); if (g.TN.skuad.some((z: Apa) => z.pid === k.pid)) tolak("Kamu sudah di Timnas."); if (g.TN.daftar.some((d: Apa) => d.sel === x.id && d.pid === k.pid)) tolak("Kamu sudah mendaftar."); g.TN.daftar.push({ id: id(g), sel: x.id, pid: k.pid, alasan: teks(a.alasan, "Alasan", 160), status: "menunggu" }); return "Pendaftaran terkirim."; },
  "timnas.nilai": (g, k, a) => { wajib(g, k, "timnas"); const d = g.TN.daftar.find((z: Apa) => z.id === a.id) ?? tolak("Pendaftar tidak ditemukan."), p = pl(g, d.pid), x = g.TN.seleksi.find((z: Apa) => z.id === d.sel); d.status = pilih(a.st, "Hasil", ["lolos", "belum"]); if (d.status === "lolos" && !g.TN.skuad.some((z: Apa) => z.pid === p.id)) { const role = ROLES.includes(x?.role) ? x.role : p.role; g.TN.skuad.push({ pid: p.id, role, kapten: false }); rombak(g, k, "masuk", p.nick, role, "lolos seleksi"); } catat(g, k, `Seleksi Timnas ${p.nick}: ${d.status === "lolos" ? "terpilih" : "belum lolos"}`); return d.status === "lolos" ? `${p.nick} masuk Timnas PLP.` : "Hasil seleksi disimpan."; },

  /* kabar */
  "kabar.simpan": (g, k, a) => {
    wajib(g, k, "umum"); const j = pilih(a.jenis, "Jenis", ["umum", "event", "rumor", "timnas", "merch", "turnamen"]), r = j === "rumor";
    const fotos = Array.isArray(a.fotos) ? a.fotos.map((f: Apa) => berkas(f)).filter(Boolean) : []; if (fotos.length > 6) tolak("Maksimal 6 foto per kabar.");
    const aksi = a.aksi?.label ? { label: teks(a.aksi.label, "Tulisan tombol", 24), url: a.aksi.hal ? "" : tautan(a.aksi.url) || tolak("Isi link tombol atau pilih halaman."), hal: a.aksi.hal ? pilih(a.aksi.hal, "Halaman", HAL_KABAR) : "" } : null;
    const terbit = a.terbit ? (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(a.terbit) && !Number.isNaN(Date.parse(`${a.terbit}:00+07:00`)) ? Date.parse(`${a.terbit}:00+07:00`) : tolak("Jadwal terbit tidak valid.")) : 0;
    const o = { fotos, aksi, terbit, jenis: j, judul: teks(a.judul, "Judul", 60), isi: teks(a.isi, "Isi", 280), sampai: tanggal(a.sampai, "Tanggal", true), pin: a.pin === true, notif: a.notif === true, ev: j === "event" && a.ev ? evWajib(g, a.ev).id : null, pid: r && a.pid ? pl(g, a.pid).id : null, sid: r && a.sid ? ((A.sq(g.S, a.sid) ?? tolak("Squad tidak ditemukan.")) as Apa).id : null }, x = g.KB.find((z: Apa) => z.id === a.id);
    if (x) Object.assign(x, o); else g.KB.push({ id: id(g), tgl: hariIni(terbit || k.now), reaksi: {}, ...o }); catat(g, k, `Kabar disimpan: ${o.judul}`); return terbit > k.now ? "Kabar dijadwalkan terbit." : x ? "Kabar diperbarui." : "Kabar sudah tampil di Beranda.";
  },
  "kabar.reaksi": (g, k, a) => {
    const x = g.KB.find((z: Apa) => z.id === a.id && (!z.terbit || z.terbit <= k.now)) ?? tolak("Kabar tidak ditemukan."), e = pilih(a.e, "Reaksi", REAKSI);
    x.reaksi ??= {}; const L: string[] = (x.reaksi[e] ??= []); const i = L.indexOf(k.kunci); if (i >= 0) L.splice(i, 1); else { if (L.length >= 5000) tolak("Reaksi penuh."); L.push(k.kunci); }
  },
  "kabar.hapus": (g, k, a) => { wajib(g, k, "umum"); g.KB = g.KB.filter((x: Apa) => x.id !== a.id); catat(g, k, "Kabar dihapus"); return "Kabar dihapus."; },

  /* traktir admin */
  "traktir.atur": (g, k, a) => {
    wajib(g, k, "umum"); g.TK ??= traktirBaru();
    const link = rapi(a.link, 120); if (link && !LINK_SB.test(link)) tolak("Link harus halaman Sociabuzz, contoh https://sociabuzz.com/namakamu/tribe");
    const aktif = a.aktif === true; if (aktif && !link) tolak("Isi link Sociabuzz dulu.");
    Object.assign(g.TK, { aktif, link, ajak: teks(a.ajak, "Kalimat ajakan", 120) }); catat(g, k, `Kartu traktir ${aktif ? "ditampilkan" : "disembunyikan"}`); return "Kartu traktir disimpan.";
  },
  // riwayat lama dari file ekspor Sociabuzz; dikirim bertahap karena satu pesan dibatasi 16 ribu huruf
  "traktir.impor": (g, k, a) => {
    wajib(g, k, "umum"); g.TK ??= traktirBaru();
    if (!Array.isArray(a.rows) || !a.rows.length || a.rows.length > 50) tolak("Kirim 1 sampai 50 baris sekali jalan.");
    const ada = new Set(g.TK.list.map((t: Apa) => t.id)), baru: Apa[] = [];
    for (const [i, r] of a.rows.entries()) {
      const nominal = Math.round(Number(r?.nominal)), t = Number(r?.t), nama = rapi(r?.nama, 40) || "Anonim", pesan = rapi(r?.pesan, 140);
      if (!Number.isFinite(nominal) || nominal < 1 || nominal > 100_000_000) tolak(`Baris ${i + 1}: nominal tidak valid.`);
      if (!Number.isInteger(t) || t < Date.UTC(2020, 0, 1) || t > k.now + 864e5) tolak(`Baris ${i + 1}: tanggal tidak valid.`);
      let hs = 2166136261; for (const c of `${nama}|${pesan}`) hs = Math.imul(hs ^ c.charCodeAt(0), 16777619) >>> 0;
      const idT = `riwayat-${t}-${nominal}-${hs.toString(36)}`;
      if (ada.has(idT)) continue; ada.add(idT); baru.push({ id: idT, nama, nominal, pesan, t, sembunyi: false, riwayat: true });
    }
    g.TK.list.push(...baru); g.TK.list.sort((x: Apa, y: Apa) => y.t - x.t); g.TK.list.length = Math.min(g.TK.list.length, 1000);
    if (baru.length) catat(g, k, `Riwayat traktir diimpor: ${baru.length} baris`);
    return `${baru.length} traktiran ditambahkan${a.rows.length - baru.length ? `, ${a.rows.length - baru.length} sudah ada` : ""}.`;
  },
  "traktir.sembunyi": (g, k, a) => {
    wajib(g, k, "umum"); const x = (g.TK?.list ?? []).find((t: Apa) => t.id === String(a.id)) ?? tolak("Traktiran tidak ditemukan.");
    x.sembunyi = !x.sembunyi; catat(g, k, `Traktiran dari ${x.nama} ${x.sembunyi ? "disembunyikan" : "ditampilkan lagi"}`); return x.sembunyi ? "Disembunyikan dari Beranda." : "Tampil lagi di Beranda.";
  },

  /* notifikasi */
  "notif.langganan": (g, k, a) => {
    if (k.demo) tolak("Notifikasi HP tidak tersedia di ruang demo."); siapNotif(g);
    const e = a?.endpoint, p256dh = a?.keys?.p256dh, auth = a?.keys?.auth;
    if (!endpointSah(e)) tolak("Alamat notifikasi tidak dikenal.");
    if (typeof p256dh !== "string" || !/^[A-Za-z0-9_-]{80,100}$/.test(p256dh) || typeof auth !== "string" || !/^[A-Za-z0-9_-]{16,30}$/.test(auth)) tolak("Kunci notifikasi tidak valid.");
    for (const [u, L] of Object.entries(g.LG) as [string, Apa[]][]) g.LG[u] = L.filter((x) => x.endpoint !== e);
    const L = (g.LG[k.uid] ??= []); L.unshift({ endpoint: e, keys: { p256dh, auth }, t: k.now, peran: k.peran.filter((p) => p !== "member") }); L.length = Math.min(L.length, 5);
    return a.diam ? undefined : "Notifikasi di HP ini sudah aktif.";
  },
  "notif.tes": (g, k) => {
    if (k.demo) tolak("Notifikasi HP tidak tersedia di ruang demo."); siapNotif(g);
    if (!(g.LG[k.uid] ?? []).length) tolak("HP ini belum terdaftar. Tekan Nyalakan dulu.");
    if ((g.NT ?? []).some((n: Apa) => n.gabung === "tes" && n.ke?.uid?.[0] === k.uid && n.t > k.now - 3e4)) tolak("Tunggu sebentar sebelum tes lagi.");
    kabari(g, { kat: "penting", judul: "Tes notifikasi PLP HUB", isi: "Kalau ini muncul di HP, notifikasi sudah berjalan.", hal: "beranda", ke: { uid: [k.uid] }, gabung: "tes" }, k.now);
    return "Tes dikirim. Tunggu beberapa detik.";
  },
  /* sembunyikan dari daftar sendiri; "semua" membersihkan semua yang sudah ada */
  "notif.sembunyi": (g, k, a) => {
    siapNotif(g); const kunci = k.demo ? k.kunci : k.uid, H = (g.NH[kunci] ??= { t: 0, id: [] });
    if (a?.semua === true) { H.t = k.now; H.id = []; return "Notifikasi dibersihkan."; }
    const id = Number(a?.id); if (!Number.isInteger(id)) tolak("Notifikasi tidak ditemukan.");
    if (!H.id.includes(id)) H.id.push(id); if (H.id.length > 300) H.id = H.id.slice(-300); return;
  },
  /* hapus pengumuman untuk semua orang; push yang sudah sampai di HP tidak bisa ditarik */
  "notif.hapus": (g, k, a) => {
    wajib(g, k, "notif"); siapNotif(g); const n = g.NT.find((z: Apa) => z.id === Number(a?.id)) ?? tolak("Notifikasi tidak ditemukan.");
    if (!n.oleh && !k.peran.includes("super")) tolak("Notifikasi otomatis hanya bisa dihapus Pengurus Utama.");
    g.NT = g.NT.filter((z: Apa) => z !== n); g.NQ = g.NQ.filter((i: number) => i !== n.id); catat(g, k, `Notifikasi dihapus: ${n.judul}`);
    return "Notifikasi dihapus untuk semua member.";
  },
  "notif.berhenti": (g, k, a) => { siapNotif(g); if (g.LG[k.uid]) g.LG[k.uid] = g.LG[k.uid].filter((x: Apa) => x.endpoint !== a?.endpoint); return "Notifikasi di HP ini dimatikan."; },
  "notif.pref": (g, k, a) => { siapNotif(g); const kunci = k.demo ? k.kunci : k.uid; g.NP[kunci] = Object.fromEntries(KATEGORI.map(([x, , v]) => [x, typeof a?.[x] === "boolean" ? a[x] : (g.NP[kunci]?.[x] ?? v)])); return "Pengaturan notifikasi disimpan."; },
  "notif.baca": (g, k) => { siapNotif(g); g.NB[k.demo ? k.kunci : k.uid] = k.now; return; },
  "notif.kirim": (g, k, a) => {
    wajib(g, k, "notif"); const judul = teks(a.judul, "Judul", 80), isi = teks(a.isi, "Isi", 240), ke = pilih(a.ke ?? "semua", "Penerima", ["semua", "pic", "admin", "squad"]);
    const hal = a.hal ? pilih(a.hal, "Halaman", ["beranda", "auction", "turnamen", "squad", "lineup", "transfer", "timnas", "merch", "event", "pemain"]) : "beranda";
    const sas = ke === "semua" ? { semua: true } : ke === "pic" ? { peran: ["pic"], sid: g.S.squads.map((q: Apa) => q.id) } : ke === "admin" ? { peran: ["super", "turnamen", "caster", "merch"] } : { sid: [((A.sq(g.S, +a.sid) ?? tolak("Squad tidak ditemukan.")) as Apa).id] };
    const kat = pilih(a.kat ?? "kabar", "Kategori", ["penting", ...KATEGORI.map((x) => x[0])]);
    if (kat === "penting" && !k.peran.includes("super")) tolak("Hanya Pengurus Utama yang bisa mengirim notifikasi penting.");
    const baru = (g.NT ?? []).filter((n: Apa) => n.oleh && n.t > k.now - 36e5).length; if (baru >= 10) tolak("Maksimal 10 pengumuman per jam supaya member tidak terganggu.");
    const gambar = a.gambar ? (ID_BERKAS.test(String(a.gambar)) ? String(a.gambar) : tolak("Gambar tidak valid.")) : "";
    kabari(g, { kat, judul, isi, hal, ke: sas, oleh: k.nama, gambar }, k.now); catat(g, k, `Pengumuman dikirim: ${judul}`); return "Pengumuman terkirim.";
  },

  /* hak akses, khusus Pengurus Utama */
  akses: (g, k, a) => { if (!k.peran.includes("super")) tolak("Hanya Pengurus Utama."); const p = pilih(a.peran, "Peran", Object.keys(AKSES)), i = pilih(a.izin, "Izin", IZIN); if (i === "bid" && p !== "pic") tolak("Izin bid hanya untuk PIC."); g.acc[p] = a.ya === true ? [...new Set([...g.acc[p], i])] : g.acc[p].filter((x: string) => x !== i); catat(g, k, `Akses ${p}: ${i} ${a.ya === true ? "diberikan" : "dicabut"}`); },
  "pengguna.peran": (g, k, a) => { if (!k.peran.includes("super")) tolak("Hanya Pengurus Utama."); const u = g.users[a.uid] ?? tolak("Pengguna tidak ditemukan."); const p = Array.isArray(a.peran) ? a.peran.map((x: Apa) => pilih(x, "Peran", ["super", "turnamen", "caster", "merch"])) : tolak("Peran tidak valid."); if (a.uid === k.uid && !p.includes("super")) tolak("Kamu tidak bisa mencabut akses Pengurus Utama milikmu sendiri."); u.admin = [...new Set(p)]; catat(g, k, `Peran ${u.nama} diubah`); return "Peran disimpan."; },

  /* alat demo */
  "demo.robot": (g, k, a) => { if (!k.demo) tolak("Hanya untuk demo."); g.robot = { on: a.on === true, cepat: pilih(a.cepat ?? 1, "Kecepatan", [1, 4, 12]) }; if (g.robot.on && auc(g) && ["siap", "jeda"].includes(g.S.status)) harus(A.start(g.S, "Demo")); if (!g.robot.on) A.pause(g.S, "Demo"); },
  "demo.loncat": (g, k) => { if (!k.demo) tolak("Hanya untuk demo."); aucWajib(g); loncat(g); },
  "demo.bursa": (g, k) => { if (!k.demo) tolak("Hanya untuk demo."); const b = g.B.events.find((e: Apa) => e.auction); if (b?.status === "draf") b.status = "buka"; loncat(g); if (!jendela(g, k.now)) g.TR.win.push({ id: id(g), mulai: hariIni(k.now), selesai: tambahHari(hariIni(k.now), 6) }); rawat(g, k.now); if (!g.TR.list.length) contohBursa(g, k.now); return "Bursa dibuka."; },
};

/* ===================== turnamen ===================== */
const GAME = ["ML", "MCGG"];
const ukuranRoster = (t: Apa) => t.format === "ffa" ? [1, 1] : t.game === "MCGG" ? [4, 5] : [5, 7];
const tmWajib = (g: Data, i: Apa) => (g.TM.find((t: Apa) => t.id === i) as Apa) ?? tolak("Turnamen tidak ditemukan.");
const lagaWajib = (t: Apa, i: Apa) => (t.laga.find((x: Apa) => x.id === i) as Apa) ?? tolak("Pertandingan tidak ditemukan.");
const bo = (v: Apa, label: string) => pilih(v ?? 1, label, [1, 3, 5, 7]);
const bukaTm = (t: Apa, now: number) => t.status === "daftar" && t.daftar.buka && (!t.daftar.batas || t.daftar.batas >= hariIni(now));
/** peserta dari squad Season 4 dihitung langsung dari squad, jadi transfer ikut terbawa */
export const pesertaTm = (g: Data, t: Apa) => t.sumber === "squad"
  ? g.S.squads.map((q: Apa) => ({ id: q.id, sid: q.id, nama: q.name, logo: q.logo ?? null, status: "diterima", roster: A.owned(g.S, q.id).map((x: Apa) => { const p = A.pl(g.S, x.pid); return { i: p.id, pid: p.id, nick: p.nick, role: p.role, inti: x.kind === "inti" }; }) }))
  : t.peserta;
const pesertaKu = (g: Data, t: Apa, k: Konteks) => pesertaTm(g, t).find((p: Apa) => (t.sumber === "squad" ? k.peran.includes("pic") && k.sid === p.sid : p.kapten === k.kunci) && p.status === "diterima");
const isiRoster = (t: Apa, a: Apa) => {
  const [mn, mx] = ukuranRoster(t), L = Array.isArray(a) ? a : tolak("Roster tidak valid.");
  if (L.length < mn || L.length > mx) tolak(`Roster berisi ${mn === mx ? mn : `${mn} sampai ${mx}`} pemain.`);
  const r = L.map((x: Apa, i: number) => ({ i: i + 1, nick: teks(x?.nick, "Nickname", 18), gid: digit(x?.gid, "ID game"), role: t.game === "ML" ? pilih(x?.role, "Role", ROLES) : "", inti: x?.inti !== false }));
  if (new Set(r.map((x: Apa) => x.gid)).size !== r.length) tolak("Ada ID game ganda di roster.");
  const inti = t.game === "ML" ? 5 : t.format === "ffa" ? 1 : 4; if (r.filter((x: Apa) => x.inti).length !== inti) tolak(`Tandai tepat ${inti} pemain inti.`);
  return r;
};
const selesaikan = (g: Data, t: Apa, k: Konteks | string) => {
  hitungUlang(t);
  const semua = t.laga.length && t.laga.every((x: Apa) => ["selesai", "bye", "batal"].includes(x.status));
  const habis = t.format === "grup" ? t.fase === "final" : t.format === "swiss" ? t.ronde >= t.aturan.swiss : t.format === "ffa" ? t.ronde >= t.aturan.ronde : true;
  if (semua && habis && t.status === "jalan") { t.status = "selesai"; const j = juara(t)[0], p = pesertaTm(g, t).find((z: Apa) => z.id === j); catat(g, k, `${t.nama} selesai. Juara: ${p?.nama ?? "-"}`); const e = ev(g, t.ev); if (e) e.status = "selesai"; }
};
const pakaiSkor = (t: Apa, x: Apa, a: Apa) => {
  if (x.ffa) {
    const u = Array.isArray(a.urut) ? a.urut : tolak("Isi peringkat semua pemain di lobi.");
    if (u.length !== x.isi.length || new Set(u).size !== u.length || !u.every((i: Apa) => x.isi.includes(i))) tolak("Peringkat harus berisi semua peserta lobi, masing-masing sekali.");
    return { urut: u };
  }
  if (t.game === "MCGG" && t.aturan.aliansi) { const r = skorAliansi(x.bo, a.games); if (r.galat) tolak(r.galat); return { skor: r.skor, games: a.games }; }
  const sk = Array.isArray(a.skor) ? a.skor.map(Number) : tolak("Skor tidak valid."); harus(cekSkor(x.bo, sk)); return { skor: sk };
};
const terapkan = (t: Apa, x: Apa, h: Apa) => { if (x.ffa) { Object.assign(x, { urut: h.urut, status: "selesai" }); hitungUlang(t); } else { if (h.games) x.games = h.games; terapkanSkor(t, x.id, h.skor); } };

Object.assign(perintah, {
  "tm.simpan": (g, k, a) => {
    wajib(g, k, "turnamen"); const old = a.id ? tmWajib(g, a.id) : null;
    const o: Apa = { nama: teks(a.nama, "Nama turnamen", 50), game: pilih(a.game, "Game", GAME), musim: teks(a.musim ?? "", "Musim", 30, 0), info: teks(a.info ?? "", "Keterangan", 200, 0) };
    const fmt = pilih(a.format, "Format", Object.keys(FORMAT)), src = pilih(a.sumber ?? "daftar", "Peserta", ["daftar", "squad"]);
    if (old && old.status !== "daftar" && (fmt !== old.format || src !== old.sumber || o.game !== old.game)) tolak("Format, game, dan sumber peserta tidak bisa diubah setelah turnamen dimulai.");
    if (fmt === "ffa" && o.game !== "MCGG") tolak("Free For All hanya untuk MCGG.");
    if (src === "squad" && (o.game !== "ML" || fmt === "ffa")) tolak("Peserta dari squad Season 4 hanya untuk Mobile Legends.");
    const at: Apa = { bo: { grup: bo(a.bo?.grup, "Best of grup"), utama: bo(a.bo?.utama, "Best of babak awal"), semifinal: bo(a.bo?.semifinal, "Best of semifinal"), final: bo(a.bo?.final, "Best of final"), grandfinal: bo(a.bo?.grandfinal, "Best of grand final") }, reset: a.reset !== false, aliansi: o.game === "MCGG" && fmt !== "ffa", ganti: angka(a.ganti ?? 60, "Batas ganti pemain (menit)", 0, 1440) };
    if (fmt === "grup") at.grup = { jumlah: angka(a.grup?.jumlah, "Jumlah grup", 2, 16), lolos: angka(a.grup?.lolos, "Lolos per grup", 1, 8) };
    if (fmt === "swiss") at.swiss = angka(a.swiss, "Jumlah ronde Swiss", 1, 15);
    if (fmt === "ffa") { at.ronde = angka(a.ronde, "Jumlah ronde", 1, 20); at.isi = angka(a.isi ?? 8, "Isi lobi", 2, 8); }
    at.poin = Array.isArray(a.poin) && a.poin.length === 8 ? a.poin.map((v: Apa) => angka(v, "Poin peringkat", 0, 100)) : POIN_FFA;
    const daftar = { buka: a.buka === true, batas: tanggal(a.batas, "Batas pendaftaran", true), kuota: angka(a.kuota ?? 16, "Kuota tim", 2, 256) };
    const evo = { nama: o.nama, tgl: tanggal(a.tgl, "Tanggal mulai"), jam: jam(a.jam), info: o.info, kat: o.game === "MCGG" ? "MCGG" : "Turnamen", status: pilih(a.status ?? "draf", "Status", ["draf", "terbit"]) };
    let e = old ? ev(g, old.ev) : null;
    if (e) Object.assign(e, { nama: evo.nama, tgl: evo.tgl, jam: evo.jam, info: evo.info, ...(e.status === "draf" || evo.status === "draf" ? { status: evo.status === "terbit" ? "buka" : "draf" } : {}) });
    else { e = { id: id(g), kanal: "YouTube", link: "", butuh: 2, pic: 0, ...evo, status: evo.status === "terbit" ? "buka" : "draf" }; g.B.events.push(e); }
    if (old) Object.assign(old, o, { format: fmt, sumber: src, aturan: at, daftar });
    else g.TM.push({ id: id(g), ev: e.id, ...o, format: fmt, sumber: src, aturan: at, daftar, status: "daftar", peserta: [], urut: [], laga: [], ronde: 0, fase: null, n: 0 });
    catat(g, k, `Turnamen ${o.nama} ${old ? "diubah" : "dibuat"}`); return "Turnamen disimpan.";
  },
  "tm.hapus": (g, k, a) => { wajib(g, k, "turnamen"); const t = tmWajib(g, a.id); g.TM = g.TM.filter((x: Apa) => x !== t); perintah["event.hapus"](g, k, { id: t.ev }); catat(g, k, `Turnamen ${t.nama} dihapus`); return "Turnamen dihapus."; },
  "tm.daftar": (g, k, a) => {
    const t = tmWajib(g, a.tm); if (t.sumber !== "daftar") tolak("Peserta turnamen ini adalah squad Season 4.");
    if (!bukaTm(t, k.now)) tolak(t.daftar.buka ? "Pendaftaran sudah melewati batas tanggal." : "Pendaftaran turnamen ini belum dibuka.");
    const lama = t.peserta.find((p: Apa) => p.kapten === k.kunci && ["menunggu", "diterima"].includes(p.status)); if (lama && !k.demo) tolak("Kamu sudah mendaftarkan tim di turnamen ini.");
    const roster = isiRoster(t, a.roster), nama = t.format === "ffa" ? roster[0].nick : teks(a.nama, "Nama tim", 24);
    const dipakai = new Set(t.peserta.filter((p: Apa) => ["menunggu", "diterima"].includes(p.status)).flatMap((p: Apa) => p.roster.map((x: Apa) => x.gid)));
    const dobel = roster.find((x: Apa) => dipakai.has(x.gid)); if (dobel) tolak(`${dobel.nick} sudah terdaftar di tim lain pada turnamen ini.`);
    if (t.peserta.some((p: Apa) => p.nama.toLowerCase() === nama.toLowerCase() && ["menunggu", "diterima"].includes(p.status))) tolak("Nama tim sudah dipakai.");
    t.peserta.push({ id: ++t.n, nama, logo: berkas(a.logo), wa: telp(a.wa), kapten: k.kunci, roster, status: "menunggu", t: k.now });
    catat(g, k, `Tim ${nama} mendaftar ke ${t.nama}`); return "Pendaftaran tim terkirim, menunggu persetujuan admin.";
  },
  "tm.roster": (g, k, a) => {
    const t = tmWajib(g, a.tm), p = t.peserta.find((x: Apa) => x.id === a.pid) ?? tolak("Tim tidak ditemukan.");
    if (p.kapten !== k.kunci && !bisa(g, k, "turnamen")) tolak("Hanya kapten tim atau admin."); if (t.status !== "daftar") tolak("Roster terkunci sejak turnamen dimulai.");
    const r = isiRoster(t, a.roster), lain = new Set(t.peserta.filter((x: Apa) => x !== p && ["menunggu", "diterima"].includes(x.status)).flatMap((x: Apa) => x.roster.map((z: Apa) => z.gid)));
    const d = r.find((x: Apa) => lain.has(x.gid)); if (d) tolak(`${d.nick} sudah terdaftar di tim lain.`);
    p.roster = r; if (a.logo !== undefined) p.logo = berkas(a.logo); if (a.wa) p.wa = telp(a.wa); return "Roster disimpan.";
  },
  "tm.mundur": (g, k, a) => { const t = tmWajib(g, a.tm), p = t.peserta.find((x: Apa) => x.id === a.pid && x.kapten === k.kunci) ?? tolak("Tim tidak ditemukan."); if (t.status !== "daftar") tolak("Turnamen sudah dimulai."); p.status = "mundur"; t.urut = t.urut.filter((i: number) => i !== p.id); return "Tim ditarik dari turnamen."; },
  "tm.putus": (g, k, a) => {
    wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm), p = t.peserta.find((x: Apa) => x.id === a.pid) ?? tolak("Tim tidak ditemukan."); if (t.status !== "daftar") tolak("Turnamen sudah dimulai.");
    if (a.ya === true) { if (t.peserta.filter((x: Apa) => x.status === "diterima" && x !== p).length >= t.daftar.kuota) tolak("Kuota tim sudah penuh."); p.status = "diterima"; if (!t.urut.includes(p.id)) t.urut.push(p.id); }
    else { p.status = "ditolak"; t.urut = t.urut.filter((i: number) => i !== p.id); }
    catat(g, k, `Tim ${p.nama} ${p.status} di ${t.nama}`);
  },
  "tm.seed": (g, k, a) => {
    wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm); if (t.status !== "daftar") tolak("Seeding terkunci sejak turnamen dimulai.");
    const ok = pesertaTm(g, t).filter((p: Apa) => p.status === "diterima").map((p: Apa) => p.id);
    if (a.acak) { const x = [...ok]; for (let i = x.length - 1; i > 0; i--) { const j = buatAcak() % (i + 1); [x[i], x[j]] = [x[j], x[i]]; } t.urut = x; return "Urutan diacak."; }
    const u = Array.isArray(a.urut) ? a.urut : tolak("Urutan tidak valid."); if (u.length !== ok.length || !ok.every((i: number) => u.includes(i))) tolak("Urutan harus berisi semua tim yang diterima."); t.urut = [...u]; return "Seeding disimpan.";
  },
  "tm.daftaratur": (g, k, a) => { wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm); t.daftar = { buka: a.buka === true, batas: tanggal(a.batas, "Batas pendaftaran", true), kuota: angka(a.kuota, "Kuota tim", 2, 256) }; return t.daftar.buka ? "Pendaftaran tim dibuka." : "Pendaftaran tim ditutup."; },
  "tm.mulai": (g, k, a) => {
    wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm); if (t.status !== "daftar") tolak("Turnamen sudah dimulai.");
    const P = pesertaTm(g, t).filter((p: Apa) => p.status === "diterima"), urut = t.sumber === "squad" ? (t.urut.length === P.length ? t.urut : P.map((p: Apa) => p.id)) : t.urut.filter((i: number) => P.some((p: Apa) => p.id === i));
    if (urut.length < 2) tolak("Butuh minimal 2 peserta yang diterima.");
    if (t.sumber === "squad" && P.some((p: Apa) => p.roster.filter((x: Apa) => x.inti).length < 5)) tolak("Ada squad yang belum lengkap 5 pemain inti.");
    const b = t.aturan.bo; t.urut = urut; t.laga = []; t.ronde = 0;
    if (t.format === "se") t.laga = buatSE(urut, b);
    if (t.format === "de") t.laga = buatDE(urut, b, t.aturan.reset);
    if (t.format === "rr") t.laga = buatRR(urut, { grup: b.grup }, null, 1, "utama");
    if (t.format === "swiss") { t.ronde = 1; t.laga = rondeSwiss(t, urut, 1, b.grup); }
    if (t.format === "ffa") { if (urut.length < 2) tolak("Butuh minimal 2 pemain."); t.ronde = 1; t.laga = rondeFFA(t, urut, 1, t.aturan.isi); }
    if (t.format === "grup") {
      const G = bagiGrup(urut, Math.min(t.aturan.grup.jumlah, Math.floor(urut.length / 2))); if (G.some((x) => x.length <= t.aturan.grup.lolos)) tolak("Peserta per grup harus lebih banyak dari jumlah yang lolos.");
      t.grup = G; t.fase = "grup"; for (const [i, x] of G.entries()) t.laga.push(...buatRR(x, { grup: b.grup }, i, t.laga.length + 1, "grup"));
    }
    hitungUlang(t); t.status = "jalan";
    // lineup squad dikunci saat turnamen dimulai
    if (t.sumber === "squad") for (const p of P) { const x = g.R[`${t.ev}:${p.sid}`]; if (x) x.st = "final"; }
    const e = ev(g, t.ev); if (e && e.status === "draf") e.status = "buka";
    catat(g, k, `${t.nama} dimulai dengan ${urut.length} peserta`); kabari(g, { kat: "turnamen", judul: `${t.nama} dimulai`, isi: "Bracket dan jadwal sudah bisa dilihat.", hal: "turnamen", ke: { semua: true } }, k.now); return "Turnamen dimulai. Bracket sudah dibuat.";
  },
  "tm.lanjut": (g, k, a) => {
    wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm); if (t.status !== "jalan") tolak("Turnamen tidak sedang berjalan.");
    if (t.laga.some((x: Apa) => x.status === "siap" || (x.status === "menunggu" && !x.syarat))) tolak("Masih ada pertandingan yang belum selesai.");
    const mulai = Math.max(0, ...t.laga.map((x: Apa) => x.id)) + 1;
    if (t.format === "grup" && t.fase === "grup") {
      const lolos: number[][] = t.grup.map((x: number[], i: number) => klasemen(t, x, (z: Apa) => z.grup === i).slice(0, t.aturan.grup.lolos).map((r: Apa) => r.id));
      const ids = Array.from({ length: t.aturan.grup.lolos }, (_, r) => lolos.map((x) => x[r])).flat();
      t.laga.push(...buatSE(ids, t.aturan.bo, mulai, "final")); t.fase = "final"; hitungUlang(t); catat(g, k, `${t.nama}: babak gugur dimulai`); return "Babak gugur dibuat.";
    }
    if (t.format === "swiss") { if (t.ronde >= t.aturan.swiss) tolak("Semua ronde sudah dimainkan."); t.ronde++; t.laga.push(...rondeSwiss(t, t.urut, t.ronde, t.aturan.bo.grup)); hitungUlang(t); return `Ronde ${t.ronde} dibuat.`; }
    if (t.format === "ffa") { if (t.ronde >= t.aturan.ronde) tolak("Semua ronde sudah dimainkan."); t.ronde++; t.laga.push(...rondeFFA(t, t.urut, t.ronde, t.aturan.isi)); return `Ronde ${t.ronde} dibuat.`; }
    tolak("Tidak ada tahap berikutnya.");
  },
  "tm.jadwal": (g, k, a) => { wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm), x = lagaWajib(t, a.laga); x.jadwal = a.tgl ? { tgl: tanggal(a.tgl, "Tanggal"), jam: jam(a.jam), link: tautan(a.link) } : null; if (a.bo !== undefined && x.status !== "selesai") x.bo = bo(a.bo, "Best of"); return "Jadwal pertandingan disimpan."; },
  "tm.lapor": (g, k, a) => {
    const t = tmWajib(g, a.tm), x = lagaWajib(t, a.laga), adm = bisa(g, k, "turnamen"); if (t.status !== "jalan" || x.status !== "siap") tolak("Pertandingan ini tidak sedang menunggu skor.");
    const saya = pesertaKu(g, t, k), ikut = saya && (x.ffa ? x.isi.includes(saya.id) : [x.a, x.b].includes(saya.id));
    if (!adm && !ikut) tolak("Hanya kapten tim yang bertanding atau admin.");
    const h = pakaiSkor(t, x, a), bukti = berkas(a.bukti);
    if (adm) { terapkan(t, x, h); x.lapor = null; if (a.mvp !== undefined) x.mvp = teks(a.mvp ?? "", "MVP", 30, 0); selesaikan(g, t, k); catat(g, k, `Skor ${t.nama} disahkan`); return "Skor disahkan."; }
    x.lapor = { ...h, bukti, oleh: saya.id, nama: k.nama, t: k.now }; return "Skor terkirim, menunggu pengesahan admin.";
  },
  "tm.sahkan": (g, k, a) => {
    wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm), x = lagaWajib(t, a.laga); if (!x.lapor || x.status !== "siap") tolak("Tidak ada laporan skor yang menunggu.");
    if (a.ya !== true) { x.lapor = null; return "Laporan skor ditolak."; }
    terapkan(t, x, x.lapor); x.bukti = x.lapor.bukti ?? null; x.lapor = null; selesaikan(g, t, k); catat(g, k, `Skor ${t.nama} disahkan`); return "Skor disahkan.";
  },
  "tm.koreksi": (g, k, a) => {
    wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm), x = lagaWajib(t, a.laga); if (x.status !== "selesai") tolak("Pertandingan ini belum punya hasil.");
    if (t.format === "grup" && t.fase === "final" && x.tahap === "grup") tolak("Babak gugur sudah dibuat dari hasil grup.");
    if (x.ffa) { x.urut = null; x.status = "siap"; } else hapusSkor(t, x.id);
    if (t.status === "selesai") { t.status = "jalan"; const e = ev(g, t.ev); if (e) e.status = "buka"; }
    catat(g, k, `Hasil pertandingan ${t.nama} dibuka untuk dikoreksi`); return "Hasil dihapus. Masukkan skor yang benar.";
  },
  "tm.mvp": (g, k, a) => { wajib(g, k, "turnamen"); const t = tmWajib(g, a.tm), x = lagaWajib(t, a.laga); x.mvp = teks(a.mvp ?? "", "MVP", 30, 0); return "MVP disimpan."; },
  "tm.lineup": (g, k, a) => {
    const t = tmWajib(g, a.tm), x = lagaWajib(t, a.laga), saya = pesertaKu(g, t, k), adm = bisa(g, k, "turnamen");
    const p = adm && a.pid ? pesertaTm(g, t).find((z: Apa) => z.id === a.pid) : saya; if (!p || !(x.ffa ? x.isi.includes(p.id) : [x.a, x.b].includes(p.id))) tolak("Tim ini tidak bertanding di pertandingan ini.");
    if (x.status !== "siap" || x.lapor) tolak("Pergantian ditutup karena skor sudah dilaporkan.");
    if (!adm && x.jadwal) { const mulai = Date.parse(`${x.jadwal.tgl}T${x.jadwal.jam}:00+07:00`); if (k.now > mulai - t.aturan.ganti * 6e4) tolak(`Pergantian ditutup ${t.aturan.ganti} menit sebelum pertandingan.`); }
    const semua = p.roster.map((z: Apa) => z.i), n = t.game === "ML" ? 5 : 4, inti = Array.isArray(a.inti) ? a.inti : tolak("Pilih pemain inti.");
    if (inti.length !== n || new Set(inti).size !== n || !inti.every((i: Apa) => semua.includes(i))) tolak(`Pilih tepat ${n} pemain inti dari roster.`);
    x.lineup ??= {}; x.lineup[p.id] = { inti, cad: semua.filter((i: number) => !inti.includes(i)), oleh: k.nama, t: k.now };
    catat(g, k, `Lineup ${p.nama} untuk satu pertandingan ${t.nama} diganti`); return "Lineup pertandingan ini disimpan.";
  },
} satisfies Record<string, P>);

/** dua turnamen contoh untuk ruang demo dan latihan; semua nama dan ID rekaan */
function turnamenContoh(g: Data, now: number) {
  const adm: Konteks = { kunci: "demo-turnamen", uid: "demo", nama: "Admin Turnamen", peran: ["turnamen"], pid: null, sid: null, demo: true, now };
  const P = g.S.players, nama = ["Bapak Tangguh", "Ayah Siaga", "Om Rebahan", "Papa Begadang", "Abah Santuy", "Babe Gercep", "Pak Kumis", "Kopi Tubruk"];
  perintah["tm.simpan"](g, adm, { nama: "Piala Bapak Contoh", game: "ML", format: "se", sumber: "daftar", musim: "Season 4", tgl: "2027-01-23", jam: "20:00", status: "terbit", kuota: 8, bo: { utama: 1, semifinal: 3, final: 5, grandfinal: 5, grup: 1 }, info: "Turnamen contoh dengan pendaftaran tim terbuka." });
  const t = g.TM.at(-1); perintah["tm.daftaratur"](g, adm, { tm: t.id, buka: true, batas: "", kuota: 8 });
  nama.forEach((n, i) => {
    const r = Array.from({ length: 6 }, (_, j) => { const p = P[(i * 6 + j) % P.length]; return { nick: p.nick, gid: String(700000 + i * 10 + j), role: ROLES[j % 5], inti: j < 5 }; });
    perintah["tm.daftar"](g, { ...adm, kunci: `contoh${i}`, peran: ["member"] }, { tm: t.id, nama: n, wa: "0800-555-3000", roster: r });
    perintah["tm.putus"](g, adm, { tm: t.id, pid: t.peserta.at(-1).id, ya: true });
  });
  perintah["tm.mulai"](g, adm, { tm: t.id });
  t.laga.filter((x: Apa) => x.babak === 1).forEach((x: Apa, i: number) => { x.jadwal = { tgl: "2027-01-23", jam: ["19:30", "20:30", "21:30", "22:30"][i], link: "" }; if (i < 2) perintah["tm.lapor"](g, adm, { tm: t.id, laga: x.id, skor: i ? [0, 1] : [1, 0], mvp: t.peserta.find((p: Apa) => p.id === (i ? x.b : x.a)).roster[1].nick }); });
  perintah["tm.simpan"](g, adm, { nama: "MCGG Malam Minggu", game: "MCGG", format: "ffa", musim: "Season 4", tgl: "2027-02-13", jam: "21:00", status: "terbit", kuota: 16, ronde: 3, isi: 8, bo: {}, info: "Free For All, peringkat menjadi poin." });
  const m = g.TM.at(-1); perintah["tm.daftaratur"](g, adm, { tm: m.id, buka: true, batas: "", kuota: 16 });
  for (let i = 0; i < 6; i++) { const p = P[60 + i]; perintah["tm.daftar"](g, { ...adm, kunci: `mcgg${i}`, peran: ["member"] }, { tm: m.id, nama: p.nick, wa: "0800-555-3100", roster: [{ nick: p.nick, gid: String(800000 + i), inti: true }] }); perintah["tm.putus"](g, adm, { tm: m.id, pid: m.peserta.at(-1).id, ya: true }); }
  g.S.log = [];
}

function loncat(g: Data) {
  g.robot.on = false;
  for (let i = 0; i < 2e5 && g.S.status !== "selesai"; i++) { if (["siap", "jeda"].includes(g.S.status)) harus(A.start(g.S, "Demo")); if (g.S.status === "putusan") A.decide(g.S, "undi", "Demo"); A.tick(g.S, 0.25); A.bots(g.S, 0.25, 0); }
}
function contohBursa(g: Data, now: number) {
  const S = g.S, w = jendela(g, now), q = [...S.squads].sort((a: Apa, b: Apa) => A.gold(S, b.id) - A.gold(S, a.id)).map((x: Apa) => x.id);
  S.players.slice(112, 117).forEach((p: Apa, i: number) => { if (i < 3) { p.tier = ["S", "A", "N"][i]; p.rating = { [p.role]: p.tier }; p.status = "bursa"; } else p.status = "daftarbursa"; p.kind = "cadangan"; });
  const inti = (x: number) => A.owned(S, x, "inti").map((y: Apa) => A.pl(S, y.pid).role);
  const cari = (from: number, to: number, gold: number) => { let best: Apa = null, nb = -99; const fi = inti(from), ti = inti(to); for (const a of A.owned(S, to, "inti")) for (const b of A.owned(S, from, "inti")) { const t = { from, to, want: a.pid, give: b.pid, gold }; if (A.checkTransfer(S, t)) continue; const x = A.pl(S, a.pid), y = A.pl(S, b.pid), n = (fi.includes(x.role) ? 0 : 3) + (ti.includes(y.role) ? 0 : 3) - Math.abs(TIERS.indexOf(x.tier) - TIERS.indexOf(y.tier)); if (n > nb) { nb = n; best = t; } } return best; };
  const add = (f: number, t: number, st: string) => { const x = cari(f, t, Math.min(20, A.gold(S, f))); if (!x || (st === "sah" && A.transfer(S, x, "Demo"))) return; g.TR.list.push({ ...x, id: ++g.TR.n, st, win: w.id }); };
  g.demoPic = q[0]; add(q[3], q[4], "sah"); add(q[1], q[2], "admin"); add(q[5], q[0], "pic");
  const f = S.players.filter((p: Apa) => p.status === "bursa")[0];
  [6, 7, 8].forEach((n, i) => { const t = { sid: q[n], pid: f.id, price: g.TR.harga[f.tier] + i * 5, drop: A.empty(S, q[n], "cadangan") > 0 ? null : A.owned(S, q[n], "cadangan")[0].pid }; if (!A.checkFree(S, t, g.TR.harga[f.tier])) g.TR.bid.push({ pid: t.pid, sid: t.sid, amt: t.price, drop: t.drop, t: i }); });
}

/* yang dikirim ke tiap orang. Data pribadi disaring di sini, bukan di tampilan */
const buang = (o: Apa, ...f: string[]) => { const x = { ...o }; for (const z of f) delete x[z]; return x; };
export const BAGIAN: Record<string, (g: Data, k: Konteks) => Apa> = {
  lelang: (g, k) => {
    const S = g.S, e = auc(g), org = bisa(g, k, "kendali") || bisa(g, k, "event"), lihat = S.status === "selesai" || (e && (e.status !== "draf" || org)), l = lihat ? S.lot : null;
    return { cfg: S.cfg, kind: S.kind, phase: S.phase, status: lihat ? S.status : "siap", mulai: lihat && S.mulai, lot: l && { ...l, bids: l.bids.slice(0, 6) }, hasil: lihat ? S.hasil : null, sales: S.sales, kas: S.kas, at: S.at, queue: lihat ? S.queue.slice(0, 6) : [], qn: S.queue.length, unsold: bisa(g, k, "kendali") ? S.unsold : S.unsold.map(() => 0), sisa: S.sisa.map(() => 0), ops: S.ops.length ? [0] : [], robot: g.robot };
  },
  pemain: (g, k) => {
    const ad = bisa(g, k, "setuju"), tr = bisa(g, k, "transfer"), nl = bisa(g, k, "roster") || k.peran.includes("pic");
    // tier dan profil hanya terlihat setelah tier dikunci (atau lelang sudah berjalan); sumber data, keyakinan, catatan, dan usulan hanya untuk admin tier
    // kartu pemain terbuka untuk semua member kapan saja (keputusan 20 Des 2026); data internal panel tetap disembunyikan
    const tr2 = bisa(g, k, "tier"), umumkan = true;
    return g.S.players.filter((p: Apa) => ["disetujui", "bursa", "mundur"].includes(p.status) || p.id === k.pid || ad || (tr && ["tunggu", "daftarbursa"].includes(p.status))).map((p: Apa) => {
      const x = p.id === k.pid || ad ? buang(p, "key") : buang(p, "key", "wa", "gid", "server"); if (!nl) delete x.evals;
      if (!tr2) { delete x.usul; if (!umumkan) { delete x.tier; delete x.profil; x.rating = {}; } else if (x.profil) x.profil = buang(x.profil, "sumber", "yakin", "catatan", "oleh", "t"); }
      return x;
    });
  },
  squad: (g, k) => ({ squads: g.S.squads.map((q: Apa) => buang(q, "key", "uid", ...(bisa(g, k, "setuju") || q.id === k.sid ? [] : ["wa"]))), picBaru: g.picBaru.filter((p: Apa) => bisa(g, k, "setuju") || p.key === k.kunci).map((p: Apa) => ({ ...buang(p, "key", "uid"), saya: p.key === k.kunci })) }),
  siaran: (g, k) => {
    const c = bisa(g, k, "caster"), org = c || ["event", "timnas"].some((i) => bisa(g, k, i)), events = g.B.events.filter((e: Apa) => e.status !== "draf" || org), ids = new Set(events.map((e: Apa) => e.id));
    return { events, tpl: c ? g.B.tpl : "", apps: g.B.apps.filter((a: Apa) => ids.has(a.ev) && (c || a.status === "diterima" || a.key === k.kunci)).map((a: Apa) => ({ ...(c || a.key === k.kunci ? a : buang(a, "wa", "gid", "server", "exp")), key: a.key === k.kunci ? k.kunci : c ? a.key : "" })) };
  },
  merch: (g, k) => { const m = bisa(g, k, "merch"), my = g.M.pesanan.filter((o: Apa) => o.key === k.kunci); return { pakai: Object.fromEntries(g.M.produk.map((p: Apa) => [p.id, { qty: g.M.pesanan.filter((o: Apa) => o.pid === p.id && o.status !== "batal").reduce((s: number, o: Apa) => s + o.qty, 0), nilai: Object.fromEntries((p.opsi ?? []).map((x: Apa) => [x.id, Object.entries(g.M.pesanan.filter((o: Apa) => o.pid === p.id && o.status !== "batal").reduce((acc: Apa, o: Apa) => { const v = o.opsi?.[x.id]; if (v != null) acc[v] = (acc[v] ?? 0) + o.qty; return acc; }, {})).filter(() => x.jenis === "pilihan" || x.unik)]).filter(([, v]: Apa) => v.length)) }])), produk: g.M.produk.filter((p: Apa) => m || p.status !== "draf" || my.some((o: Apa) => o.pid === p.id)), pesanan: m ? g.M.pesanan.map((o: Apa) => ({ ...o, key: o.key === k.kunci ? k.kunci : "" })) : my, rek: m || my.some((o: Apa) => o.status === "bayar") ? g.M.rek : { bank: "", no: "", an: "" } }; },
  lineup: (g, k) => { const r = bisa(g, k, "roster"), p = k.peran.includes("pic"); return { R: Object.fromEntries(Object.entries(g.R).filter(([kk, x]: Apa) => r || x.st === "final" || (p && Number(kk.split(":")[1]) === k.sid)).map(([kk, x]: Apa) => [kk, r || Number(kk.split(":")[1]) === k.sid ? x : { ...x, h: [] }])), AV: r || p ? g.AV : {}, NOTE: r ? g.NOTE : p ? g.NOTE.filter((n: Apa) => n.sid === k.sid) : [] }; },
  bursa: (g, k) => { const t = bisa(g, k, "transfer"), q = k.peran.includes("pic") ? k.sid : null; return { ...g.TR, list: g.TR.list.filter((x: Apa) => t || x.st === "sah" || (q != null && (x.from === q || x.to === q))), bid: g.TR.bid.map((b: Apa) => t || b.sid === q ? b : { pid: b.pid, sid: 0 }), demoPic: g.demoPic }; },
  timnas: (g, k) => { const t = bisa(g, k, "timnas"); return { tamu: g.TN.tamu ?? [], tim: g.TN.tim ?? [], riwayat: (g.TN.riwayat ?? []).map((x: Apa) => buang(x, "oleh")), skuad: g.TN.skuad, seleksi: g.TN.seleksi.filter((x: Apa) => t || x.status !== "draf"), daftar: g.TN.daftar.filter((d: Apa) => t || (k.pid != null && d.pid === k.pid)) }; },
  kabar: (g, k) => g.KB.filter((x: Apa) => bisa(g, k, "umum") || ((!x.sampai || x.sampai >= hariIni(k.now)) && (!x.terbit || x.terbit <= k.now))).map((x: Apa) => ({ ...x, reaksi: Object.fromEntries(REAKSI.map((e) => [e, x.reaksi?.[e]?.length ?? 0])), saya: REAKSI.filter((e) => x.reaksi?.[e]?.includes(k.kunci)) })),
  umum: (g, k) => ({ lencana: g.LC ?? LENCANA_AWAL, akun: k.demo ? null : (() => { const u = g.users?.[k.uid]; if (!u?.member_id) return { member: null }; const x = (g.MP?.list ?? []).find((z: Apa) => z.mid === String(u.member_id)); return { member: { mid: String(u.member_id), no: x?.no ?? null, nick: x?.nick ?? "", lewat: u.lewat ?? "" } }; })(), ts: bisa(g, k, "tier") ? g.TS : null, skill: bisa(g, k, "tier") ? g.SKILL : [], tv: bisa(g, k, "tier") ? (g.TV ?? []) : [], umumkan: true, latihan: !k.demo && (k.peran.includes("super") || bisa(g, k, "kendali")) ? (g.latihan ?? []).filter((x: Apa) => x.exp > k.now) : [], kunci: g.kunci, tagList: bisa(g, k, "tag") ? g.tagList : [], acc: k.peran.includes("super") ? g.acc : null, users: k.peran.includes("super") ? Object.entries(g.users).map(([uid, u]: Apa) => ({ uid, nama: u.nama, email: u.email, admin: u.admin, sid: u.sid, pid: u.pid, member_id: u.member_id ?? null })) : [] }),
  log: (g, k) => (bisa(g, k, "log") ? g.S.log.slice(0, 200) : []),
  notif: (g, k) => BAGIAN_NOTIF(g, k),
  /* kartu semua member PLP dan daftar buatan admin, untuk semua yang login */
  anggota: (g, k) => ({
    list: k.demo ? [] : (g.MP?.list ?? []).filter((x: Apa) => x.eligible && !x.hilang).map((x: Apa) => ({ no: x.no, nick: x.nick, tier: x.tier, pid: x.pid, lencana: x.lencana, profil: x.profil ? buang(x.profil, "sumber", "yakin", "catatan", "oleh", "t") : undefined })),
    koleksi: g.KO ?? [],
  }),
  pool: (g, k) => (bisa(g, k, "tier") && !k.demo ? { t: g.MP?.t ?? 0, galat: g.MP?.galat ?? "", list: (g.MP?.list ?? []).map((x: Apa) => ({ no: x.no, mid: x.mid, nick: x.nick, eligible: x.eligible, hilang: !!x.hilang, profil: x.profil, tier: x.tier, pid: x.pid, lencana: x.lencana })) } : null),
  traktir: (g, k) => {
    const T = g.TK, ad = bisa(g, k, "umum"); if (!T || k.peran.includes("tayang") || (!T.aktif && !ad)) return { aktif: false };
    const V = T.list.filter((x: Apa) => ad || !x.sembunyi);
    return { aktif: T.aktif, link: T.link, ajak: T.ajak, list: V.slice(0, ad ? 400 : 50) };
  },

  turnamen: (g, k) => {
    const adm = bisa(g, k, "turnamen");
    return (g.TM ?? []).filter((t: Apa) => adm || ev(g, t.ev)?.status !== "draf").map((t: Apa) => ({ ...t, peserta: pesertaTm(g, t).map((p: Apa) => {
      const milik = p.kapten && p.kapten === k.kunci, o = buang(p, "kapten", ...(adm || milik ? [] : ["wa"]));
      return { ...o, milik: !!milik || (t.sumber === "squad" && k.peran.includes("pic") && k.sid === p.sid), roster: p.roster.map((x: Apa) => (adm || milik ? x : buang(x, "gid"))) };
    }).filter((p: Apa) => adm || p.status === "diterima" || p.milik) }));
  },
  siar: (g, k) => { const x = g.SIAR ?? {}; return bisa(g, k, "siaran") ? x : k.peran.includes("tayang") ? { ...x, token: "" } : null; },
  saya: (g, k) => { const p = k.pid != null ? A.pl(g.S, k.pid) : null, q = k.sid != null ? A.sq(g.S, k.sid) : null; return { key: k.kunci, nama: k.nama, peran: k.peran, izin: Object.fromEntries(k.peran.map((p) => [p, p === "super" ? IZIN.filter((i) => i !== "bid") : (g.acc[p] ?? [])])), pid: k.pid, sid: k.sid, nick: p?.nick ?? q?.pic ?? k.nama, wa: p?.wa ?? q?.wa ?? "", gid: p?.gid ?? "", server: p?.server ?? "", demo: k.demo }; },
};
