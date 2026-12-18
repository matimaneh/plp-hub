// Semua perintah dan hak akses PLP HUB. Murni: tidak menyentuh jaringan atau penyimpanan, jadi bisa diuji langsung.
import { Auction as A, CFG, NOL, PERTIER, ROLES, SSSSAJA, TIERS } from "../shared/engine.js";
import { makeBroadcast, makeData, makeKabar, makeMerch, makeTimnas, POSISI, PROVINSI } from "../shared/contoh.js";

// biome-ignore lint/suspicious/noExplicitAny: bentuk data dijaga oleh pemeriksaan tiap perintah
type Apa = any;
export type Konteks = { kunci: string; uid: string; nama: string; peran: string[]; pid: number | null; sid: number | null; demo: boolean; now: number };
export type Data = Record<string, Apa>;
export class Tolak extends Error {}

export const PERAN = ["super", "turnamen", "caster", "merch", "pic", "member"];
export const IZIN = ["event", "roster", "umum", "transfer", "timnas", "kendali", "bid", "siaran", "setuju", "tier", "tag", "atur", "log", "caster", "merch"];
const AKSES: Record<string, string[]> = {
  turnamen: ["event", "roster", "umum", "transfer", "timnas", "kendali", "siaran", "setuju", "tier", "tag", "atur", "log"],
  caster: ["siaran", "caster"], merch: ["merch"], pic: ["bid"], member: [],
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
    R: {}, AV: {}, NOTE: [], KB: [], SIAR: siarBaru(), TN: { skuad: [], seleksi: [], daftar: [] }, n: 1000, dibuat: now, robot: { on: false, cepat: 1 },
    B: { events: [], apps: [], tpl: makeBroadcast(makeData().players).tpl },
    M: { produk: [], pesanan: [], rek: { bank: "", no: "", an: "" }, n: 0 },
    TR: { win: [], max: 2, bonus: 100, harga: { SSS: 100, S: 60, A: 30, N: 10 }, list: [], bid: [], beli: [], n: 0 },
  };
  if (demo) {
    Object.assign(g, { B: makeBroadcast(S.players), M: makeMerch(S.players), TN: makeTimnas(), KB: makeKabar() });
    g.TR.win.push({ id: 1, mulai: "2027-02-15", selesai: "2027-02-21" });
    A.fill(S); for (const e of g.B.events) if (e.auction) e.daftar = daftarBaru(true);
    const dasar: Apa = { SSS: 9, S: 8, A: 6.8, N: 5.6 };
    for (const p of S.players) if (p.tier) p.nilai = Object.fromEntries(ATRIBUT.map(([k], i) => [k, Math.max(0, Math.min(10, Math.round((dasar[p.tier] + (((p.id * 7 + i * 5) % 13) - 6) / 10) * 10) / 10))]));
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
const bersih = (g: Data, q: number, pid: number, now: number, alasan: string) => {
  for (const kk in g.R) {
    const [e, s] = kk.split(":").map(Number), x = g.R[kk], E = ev(g, e);
    if (s !== q || !E || E.status === "selesai" || (q !== TIM && !dariSquad(E)) || !isi(x).includes(pid)) continue;
    for (const r of ROLES) if (x.s[r] === pid) delete x.s[r];
    x.c = x.c.filter((i: number) => i !== pid); x.st = "draf"; jejak(x, "Sistem", now, `${pl(g, pid).nick} ${alasan}, lineup kembali menjadi draf`);
  }
};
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
export function rawat(g: Data, now: number) {
  g.SIAR ??= siarBaru();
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
export const ATRIBUT: [string, string][] = [["farm", "Farming & laning"], ["fight", "Partisipasi teamfight"], ["mek", "Mekanik & hero pool"], ["rot", "Rotasi, objektif & komunikasi"]];
const nilai10 = (v: Apa, label: string) => { if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 10) tolak(`${label} harus angka 0 sampai 10.`); return Math.round(v * 10) / 10; };
export const overall = (p: Apa) => { if (typeof p.ovr === "number") return p.ovr; const v = Object.values(p.nilai ?? {}) as number[]; return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; };
const isiNilai = (a: Apa) => { const n: Apa = {}; for (const [k, l] of ATRIBUT) if (a?.[k] !== undefined && a[k] !== null && a[k] !== "") n[k] = nilai10(a[k], l); return n; };
const terapkanNilai = (p: Apa, n: Apa, ovr: Apa) => { p.nilai = { ...(p.nilai ?? {}), ...n }; if (ovr === null) delete p.ovr; else if (ovr !== undefined) p.ovr = nilai10(ovr, "Overall"); };
/** baris impor dicocokkan memakai ID pemain HUB, ID game, atau member_id web lama. Tidak pernah memakai nickname. */
export const cocokkan = (g: Data, x: Apa) => {
  const ok = (p: Apa) => p && !["ditolak", "mundur"].includes(p.status);
  if (x?.id != null && x.id !== "") { const p = A.pl(g.S, Number(x.id)); return ok(p) ? p : null; }
  if (x?.member_id != null && x.member_id !== "") { const u = Object.values(g.users ?? {}).find((z: Apa) => z.member_id != null && String(z.member_id) === String(x.member_id)) as Apa; const p = u?.pid != null ? A.pl(g.S, u.pid) : null; return ok(p) ? p : null; }
  if (x?.gid != null && /^\d+$/.test(String(x.gid))) { const p = g.S.players.find((z: Apa) => z.gid === String(x.gid) && ok(z)); return p ?? null; }
  return null;
};

/* lineup */
const roster = (g: Data, k: Konteks, a: Apa) => {
  const e = evWajib(g, a.ev), q = angka(a.sid, "Squad", 1, 999);
  if (["draf", "selesai"].includes(e.status) || e.auction || e.kat === "Khusus siaran" || !timE(g, e).includes(q)) tolak("Event ini tidak bisa disusun lineup-nya.");
  if (!bisa(g, k, "roster") && !(k.peran.includes("pic") && k.sid === q)) tolak("Kamu tidak bertugas di event ini.");
  const x = (g.R[`${e.id}:${q}`] ??= { s: {}, c: [], st: "draf", h: [], v: 0 });
  if (a.v !== undefined && a.v !== x.v) tolak("Lineup baru saja diubah di tempat lain. Tampilan sudah diperbarui, silakan ulangi.");
  return { e, q, x };
};
const rosterDraf = (g: Data, k: Konteks, a: Apa) => { const r = roster(g, k, a); if (r.x.st === "final") tolak("Lineup sudah final. Buka sebagai draf dulu."); return r; };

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
    for (const f of Object.keys(CFG)) if (a[f] !== undefined && !["inti", "cad", "akhir"].includes(f)) c[f] = angka(a[f], "Nilai pengaturan", ["budget", "step", "detik", "maks"].includes(f) ? 1 : 0, 100000);
    if (c.maks < c.detik) tolak("Batas hitungan tidak boleh di bawah detik per pemain.");
    if (["SSS", "S", "A", "N", "cadangan", "murah"].some((f) => c[f] % c.step)) tolak(`Semua harga harus kelipatan ${c.step}.`);
    const l = g.S.lot;
    for (const q of g.S.squads) { const sisa = A.gold(g.S, q.id) + c.budget - lama.budget - (l?.by === q.id && g.S.status !== "hasil" ? l.price : 0); if (sisa < 0) tolak(`Modal terlalu kecil. ${q.name} sudah memakai lebih dari itu.`); }
    g.S.cfg = c; catat(g, k, "Pengaturan auction diubah"); return "Pengaturan disimpan.";
  },
  "lelang.preset": (g, k, a) => { wajib(g, k, "atur"); g.S.cfg = { ...g.S.cfg, ...({ nol: NOL, sss: SSSSAJA, tier: PERTIER } as Apa)[pilih(a.nama, "Pilihan", ["nol", "sss", "tier"])] }; catat(g, k, "Harga awal diubah"); return "Harga awal disimpan."; },
  "lelang.kunci": (g, k, a) => { wajib(g, k, "atur"); if (g.kunci && !k.peran.includes("super")) tolak("Hanya Pengurus Utama yang bisa membuka kunci tier."); g.kunci = a.ya === true; catat(g, k, g.kunci ? "Tier dikunci" : "Kunci tier dibuka"); },
  bid: (g, k, a) => {
    aucWajib(g); wajib(g, k, "bid"); const sid = picK(g, k);
    if (g.S.lot?.pid !== a.pid) tolak("Pemain sudah berganti.");
    if (typeof a.amt === "number" && g.S.lot.by !== sid && a.amt < A.nextBid(g.S)) tolak(`Harga baru saja naik. Tekan lagi untuk bid ${A.nextBid(g.S)}.`);
    harus(A.bid(g.S, sid, a.amt));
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
    p.status = "disetujui";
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
  "rating.simpan": (g, k, a) => {
    wajib(g, k, "tier"); const p = pl(g, a.pid), n = isiNilai(a.nilai);
    terapkanNilai(p, n, a.ovr); catat(g, k, `Rating ${p.nick} diperbarui: overall ${overall(p) ?? "-"}`); return "Rating disimpan.";
  },
  "rating.impor": (g, k, a) => {
    wajib(g, k, "tier"); const rows = Array.isArray(a.rows) ? a.rows : tolak("Data impor tidak valid.");
    if (!rows.length || rows.length > 400) tolak("Impor 1 sampai 400 baris sekaligus.");
    // semua baris diperiksa dulu, baru disimpan, supaya satu baris salah tidak meninggalkan data setengah jadi
    const pakai = new Set<number>();
    const siap = rows.map((x: Apa, i: number) => {
      const p = cocokkan(g, x) ?? tolak(`Baris ${i + 2}: pemain tidak ditemukan. Pakai kolom id_pemain, id_game, atau member_id.`);
      if (pakai.has(p.id)) tolak(`Baris ${i + 2}: ${p.nick} muncul lebih dari sekali.`); pakai.add(p.id);
      const v = isiNilai(x.nilai), o = x.ovr === "" || x.ovr === undefined ? undefined : x.ovr === null ? null : nilai10(x.ovr, `Baris ${i + 2}: overall`);
      if (!Object.keys(v).length && o === undefined) tolak(`Baris ${i + 2}: belum ada nilai.`);
      return [p, v, o] as const;
    });
    for (const [p, v, o] of siap) terapkanNilai(p, v, o);
    catat(g, k, `Impor rating: ${siap.length} pemain diperbarui`); return `${siap.length} pemain diperbarui.`;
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
    const o = { id: g.M.n + 1, key: k.kunci, pid: p.id, harga: p.harga, size: pilih(a.size, "Size", p.size), qty: angka(a.qty, "Jumlah", 1, 20), nama: teks(a.nama, "Nama lengkap", 80), alamat: teks(a.alamat, "Alamat", 160), kel: teks(a.kel, "Kelurahan", 80), kec: teks(a.kec, "Kecamatan", 80), kota: teks(a.kota, "Kota", 80), prov: pilih(a.prov, "Provinsi", PROVINSI), hp: telp(a.hp), ket: teks(a.ket ?? "", "Keterangan", 160, 0), status: "ongkir", ongkir: null, bukti: null, resi: "", catatan: "" };
    g.M.n++; g.M.pesanan.push(o); catat(g, k, `Pesanan baru PLP-${String(o.id).padStart(4, "0")}`); return "Pesanan terkirim. Tunggu admin mengisi ongkir.";
  },
  "merch.batal": (g, k, a) => { const o = g.M.pesanan.find((x: Apa) => x.id === a.id); if (!o || !["ongkir", "bayar"].includes(o.status) || (o.key !== k.kunci && !bisa(g, k, "merch"))) tolak("Pesanan ini tidak bisa dibatalkan."); o.status = "batal"; o.catatan = ""; catat(g, k, `Pesanan ${o.id} dibatalkan`); return "Pesanan dibatalkan."; },
  "merch.bukti": (g, k, a) => { const o = g.M.pesanan.find((x: Apa) => x.id === a.id); if (!o || o.key !== k.kunci || o.status !== "bayar") tolak("Pesanan ini tidak menunggu pembayaran."); o.bukti = berkas(a.file) ?? tolak("Bukti transfer wajib diunggah."); o.status = "cek"; o.catatan = ""; return "Bukti terkirim, menunggu dicek admin."; },
  "merch.proses": (g, k, a) => {
    wajib(g, k, "merch"); const o = g.M.pesanan.find((x: Apa) => x.id === a.id) ?? tolak("Pesanan tidak ditemukan."), c = pilih(a.aksi, "Tindakan", ["ongkir", "lunas", "ulang", "resi"]);
    if (c === "ongkir") { if (!["ongkir", "bayar"].includes(o.status)) tolak("Ongkir pesanan ini sudah tidak bisa diubah."); o.ongkir = angka(a.ongkir, "Ongkir", 0, 5e6); o.status = "bayar"; }
    else if (c === "resi") { if (o.status !== "lunas") tolak("Pesanan ini belum lunas."); o.resi = teks(a.resi, "Nomor resi", 30); o.status = "kirim"; }
    else { if (o.status !== "cek") tolak("Pesanan ini tidak menunggu pengecekan."); o.status = c === "lunas" ? "lunas" : "bayar"; o.catatan = c === "ulang" ? "Bukti transfer belum sesuai. Silakan unggah ulang." : ""; if (c === "ulang") o.bukti = null; }
    catat(g, k, `Pesanan ${o.id}: ${{ ongkir: "ongkir diisi", lunas: "pembayaran diterima", ulang: "bukti diminta ulang", resi: "dikirim" }[c]}`); return "Pesanan diperbarui.";
  },
  "merch.rek": (g, k, a) => { wajib(g, k, "merch"); g.M.rek = { bank: teks(a.bank, "Bank", 30), no: teks(a.no, "Nomor rekening", 30), an: teks(a.an, "Atas nama", 40) }; catat(g, k, "Rekening pembayaran diubah"); return "Rekening disimpan."; },
  "merch.produk": (g, k, a) => {
    wajib(g, k, "merch"); const size = Array.isArray(a.size) ? [...new Set(a.size.map((x: Apa) => teks(x, "Size", 12)))] : []; if (!size.length || size.length > 12) tolak("Isi 1 sampai 12 size.");
    const o: Apa = { nama: teks(a.nama, "Nama produk", 40), harga: angka(a.harga, "Harga", 1000, 1e8), status: pilih(a.status, "Status", ["draf", "segera", "buka", "tutup"]), batas: tanggal(a.batas, "Batas pemesanan", true), info: teks(a.info ?? "", "Keterangan", 120, 0), size }, f = berkas(a.foto), p = g.M.produk.find((x: Apa) => x.id === a.id); if (f) o.foto = f;
    if (p) Object.assign(p, o); else g.M.produk.unshift({ id: id(g), bentuk: "kaos", warna: "#17345f", foto: null, ...o }); catat(g, k, `Produk ${o.nama} disimpan`); return "Produk disimpan.";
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
  "lineup.buka": (g, k, a) => { const { e, q, x } = roster(g, k, a); if (x.st !== "final") return; x.st = "draf"; jejak(x, k.nama, k.now, "Lineup dibuka lagi sebagai draf"); catat(g, k, `Lineup ${namaTim(g, q)} untuk ${e.nama} dibuka lagi`); },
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
    if (g.TR.list.some((z: Apa) => ["pic", "admin"].includes(z.st) && z.from === from && z.want === t.want)) tolak("Tawaran untuk pemain ini masih berjalan."); g.TR.list.push({ ...t, id: ++g.TR.n, st: "pic", win: jendela(g, k.now).id }); catat(g, k, `Mengajukan transfer ke ${A.sq(g.S, t.to).name}`); return `Tawaran terkirim ke ${A.sq(g.S, t.to).pic}.`;
  },
  "bursa.jawab": (g, k, a) => { const me = picK(g, k), t = g.TR.list.find((z: Apa) => z.id === a.id); if (!t || t.st !== "pic" || t.to !== me) tolak("Tawaran ini tidak bisa dijawab."); if (a.ya === true) { harus(cekT(g, t, k.now)); t.st = "admin"; } else t.st = "tolak"; catat(g, k, `Tawaran transfer ${A.sq(g.S, t.from).name} ${a.ya === true ? "disetujui" : "ditolak"}`); },
  "bursa.batal": (g, k, a) => { const me = picK(g, k), t = g.TR.list.find((z: Apa) => z.id === a.id); if (!t || !["pic", "admin"].includes(t.st) || t.from !== me) tolak("Tawaran ini tidak bisa dibatalkan."); t.st = "batal"; },
  "bursa.sahkan": (g, k, a) => {
    wajib(g, k, "transfer"); const t = g.TR.list.find((z: Apa) => z.id === a.id); if (!t || t.st !== "admin") tolak("Transfer ini sudah diproses."); if (a.ya !== true) { t.st = "tolak"; catat(g, k, "Transfer tidak disahkan"); return; }
    harus(cekT(g, t, k.now) || A.transfer(g.S, t, k.nama)); t.st = "sah"; t.win = jendela(g, k.now).id; bersih(g, t.to, t.want, k.now, "pindah squad"); bersih(g, t.from, t.give, k.now, "pindah squad"); return "Transfer disahkan. Squad sudah diperbarui.";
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
      g.TR.beli.push({ win: w.id, sid: b.sid, pid: p.id, amt: b.amt, drop: b.drop }); if (b.drop) bersih(g, b.sid, b.drop, k.now, "dilepas"); g.TR.bid = g.TR.bid.filter((z: Apa) => z.pid !== p.id); return `${p.nick} bergabung ke ${A.sq(g.S, b.sid).name}.`;
    }
    tolak(`Belum ada tawaran yang sah. ${gagal.join(" ")}`);
  },

  /* timnas */
  "timnas.pemain": (g, k, a) => {
    wajib(g, k, "timnas"); const p = pl(g, a.pid), x = g.TN.skuad.find((z: Apa) => z.pid === p.id);
    if (a.keluar) { g.TN.skuad = g.TN.skuad.filter((z: Apa) => z.pid !== p.id); bersih(g, TIM, p.id, k.now, "keluar dari Timnas"); catat(g, k, `${p.nick} keluar dari Timnas`); return `${p.nick} keluar dari Timnas.`; }
    const role = pilih(a.role, "Role", ROLES); if (x) { x.role = role; if (a.kapten) for (const z of g.TN.skuad) z.kapten = false; x.kapten = a.kapten === true; } else { if (a.baru !== true) tolak("Pemain ini tidak ada di Timnas."); if (!["disetujui", "bursa"].includes(p.status)) tolak("Pemain ini belum disetujui."); g.TN.skuad.push({ pid: p.id, role, kapten: false }); catat(g, k, `${p.nick} masuk Timnas`); } return "Timnas diperbarui.";
  },
  "timnas.sparring": (g, k, a) => {
    wajib(g, k, "timnas"); const e = a.id ? evWajib(g, a.id) : null; if (e && e.kat !== "Sparring Timnas") tolak("Event ini bukan sparring Timnas."); const lawan = teks(a.lawan, "Lawan", 40), st = pilih(a.status, "Status", ["draf", "terbit", "selesai"]);
    const o = { lawan, nama: `Timnas PLP vs ${lawan}`, tgl: tanggal(a.tgl, "Tanggal"), jam: jam(a.jam), info: teks(a.info ?? "", "Keterangan", 140, 0), skor: teks(a.skor ?? "", "Skor", 10, 0), status: st === "terbit" ? (["buka", "tutup"].includes(e?.status) ? e.status : "buka") : st };
    if (e) Object.assign(e, o); else g.B.events.push({ id: id(g), kat: "Sparring Timnas", kanal: "YouTube", link: "", butuh: 2, ...o }); catat(g, k, `Sparring ${o.nama} disimpan`); return "Sparring disimpan.";
  },
  "timnas.seleksi": (g, k, a) => { wajib(g, k, "timnas"); const o = { judul: teks(a.judul, "Judul", 50), role: pilih(a.role, "Role", ["Semua role", ...ROLES]), tgl: tanggal(a.tgl, "Batas pendaftaran"), status: pilih(a.status, "Status", ["draf", "buka", "tutup"]), info: teks(a.info, "Keterangan", 200) }, x = g.TN.seleksi.find((z: Apa) => z.id === a.id); if (x) Object.assign(x, o); else g.TN.seleksi.unshift({ id: id(g), ...o }); catat(g, k, `Info seleksi ${o.judul} disimpan`); return "Info seleksi disimpan."; },
  "timnas.daftar": (g, k, a) => { const x = g.TN.seleksi.find((z: Apa) => z.id === a.id); if (k.pid == null || !["disetujui", "bursa"].includes(A.pl(g.S, k.pid)?.status)) tolak("Daftar dan disetujui sebagai pemain dulu."); if (!x || x.status !== "buka" || x.tgl < hariIni(k.now)) tolak("Seleksi ini sudah ditutup."); if (g.TN.skuad.some((z: Apa) => z.pid === k.pid)) tolak("Kamu sudah di Timnas."); if (g.TN.daftar.some((d: Apa) => d.sel === x.id && d.pid === k.pid)) tolak("Kamu sudah mendaftar."); g.TN.daftar.push({ id: id(g), sel: x.id, pid: k.pid, alasan: teks(a.alasan, "Alasan", 160), status: "menunggu" }); return "Pendaftaran terkirim."; },
  "timnas.nilai": (g, k, a) => { wajib(g, k, "timnas"); const d = g.TN.daftar.find((z: Apa) => z.id === a.id) ?? tolak("Pendaftar tidak ditemukan."), p = pl(g, d.pid), x = g.TN.seleksi.find((z: Apa) => z.id === d.sel); d.status = pilih(a.st, "Hasil", ["lolos", "belum"]); if (d.status === "lolos" && !g.TN.skuad.some((z: Apa) => z.pid === p.id)) g.TN.skuad.push({ pid: p.id, role: ROLES.includes(x?.role) ? x.role : p.role, kapten: false }); catat(g, k, `Seleksi Timnas ${p.nick}: ${d.status === "lolos" ? "terpilih" : "belum lolos"}`); return d.status === "lolos" ? `${p.nick} masuk Timnas PLP.` : "Hasil seleksi disimpan."; },

  /* kabar */
  "kabar.simpan": (g, k, a) => {
    wajib(g, k, "umum"); const j = pilih(a.jenis, "Jenis", ["umum", "event", "rumor", "timnas", "merch"]), r = j === "rumor";
    const o = { jenis: j, judul: teks(a.judul, "Judul", 60), isi: teks(a.isi, "Isi", 280), sampai: tanggal(a.sampai, "Tanggal", true), pin: a.pin === true, ev: j === "event" && a.ev ? evWajib(g, a.ev).id : null, pid: r && a.pid ? pl(g, a.pid).id : null, sid: r && a.sid ? ((A.sq(g.S, a.sid) ?? tolak("Squad tidak ditemukan.")) as Apa).id : null }, x = g.KB.find((z: Apa) => z.id === a.id);
    if (x) Object.assign(x, o); else g.KB.push({ id: id(g), tgl: hariIni(k.now), ...o }); catat(g, k, `Kabar disimpan: ${o.judul}`); return x ? "Kabar diperbarui." : "Kabar sudah tampil di Beranda.";
  },
  "kabar.hapus": (g, k, a) => { wajib(g, k, "umum"); g.KB = g.KB.filter((x: Apa) => x.id !== a.id); catat(g, k, "Kabar dihapus"); return "Kabar dihapus."; },

  /* hak akses, khusus Pengurus Utama */
  akses: (g, k, a) => { if (!k.peran.includes("super")) tolak("Hanya Pengurus Utama."); const p = pilih(a.peran, "Peran", Object.keys(AKSES)), i = pilih(a.izin, "Izin", IZIN); if (i === "bid" && p !== "pic") tolak("Izin bid hanya untuk PIC."); g.acc[p] = a.ya === true ? [...new Set([...g.acc[p], i])] : g.acc[p].filter((x: string) => x !== i); catat(g, k, `Akses ${p}: ${i} ${a.ya === true ? "diberikan" : "dicabut"}`); },
  "pengguna.peran": (g, k, a) => { if (!k.peran.includes("super")) tolak("Hanya Pengurus Utama."); const u = g.users[a.uid] ?? tolak("Pengguna tidak ditemukan."); const p = Array.isArray(a.peran) ? a.peran.map((x: Apa) => pilih(x, "Peran", ["super", "turnamen", "caster", "merch"])) : tolak("Peran tidak valid."); if (a.uid === k.uid && !p.includes("super")) tolak("Kamu tidak bisa mencabut akses Pengurus Utama milikmu sendiri."); u.admin = [...new Set(p)]; catat(g, k, `Peran ${u.nama} diubah`); return "Peran disimpan."; },

  /* alat demo */
  "demo.robot": (g, k, a) => { if (!k.demo) tolak("Hanya untuk demo."); g.robot = { on: a.on === true, cepat: pilih(a.cepat ?? 1, "Kecepatan", [1, 4, 12]) }; if (g.robot.on && auc(g) && ["siap", "jeda"].includes(g.S.status)) harus(A.start(g.S, "Demo")); if (!g.robot.on) A.pause(g.S, "Demo"); },
  "demo.loncat": (g, k) => { if (!k.demo) tolak("Hanya untuk demo."); aucWajib(g); loncat(g); },
  "demo.bursa": (g, k) => { if (!k.demo) tolak("Hanya untuk demo."); const b = g.B.events.find((e: Apa) => e.auction); if (b?.status === "draf") b.status = "buka"; loncat(g); if (!jendela(g, k.now)) g.TR.win.push({ id: id(g), mulai: hariIni(k.now), selesai: tambahHari(hariIni(k.now), 6) }); rawat(g, k.now); if (!g.TR.list.length) contohBursa(g, k.now); return "Bursa dibuka."; },
};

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
    return g.S.players.filter((p: Apa) => ["disetujui", "bursa", "mundur"].includes(p.status) || p.id === k.pid || ad || (tr && ["tunggu", "daftarbursa"].includes(p.status))).map((p: Apa) => { const x = p.id === k.pid || ad ? buang(p, "key") : buang(p, "key", "wa", "gid", "server"); if (!nl) delete x.evals; return x; });
  },
  squad: (g, k) => ({ squads: g.S.squads.map((q: Apa) => buang(q, "key", "uid", ...(bisa(g, k, "setuju") || q.id === k.sid ? [] : ["wa"]))), picBaru: g.picBaru.filter((p: Apa) => bisa(g, k, "setuju") || p.key === k.kunci).map((p: Apa) => ({ ...buang(p, "key", "uid"), saya: p.key === k.kunci })) }),
  siaran: (g, k) => {
    const c = bisa(g, k, "caster"), org = c || ["event", "timnas"].some((i) => bisa(g, k, i)), events = g.B.events.filter((e: Apa) => e.status !== "draf" || org), ids = new Set(events.map((e: Apa) => e.id));
    return { events, tpl: c ? g.B.tpl : "", apps: g.B.apps.filter((a: Apa) => ids.has(a.ev) && (c || a.status === "diterima" || a.key === k.kunci)).map((a: Apa) => ({ ...(c || a.key === k.kunci ? a : buang(a, "wa", "gid", "server", "exp")), key: a.key === k.kunci ? k.kunci : c ? a.key : "" })) };
  },
  merch: (g, k) => { const m = bisa(g, k, "merch"), my = g.M.pesanan.filter((o: Apa) => o.key === k.kunci); return { produk: g.M.produk.filter((p: Apa) => m || p.status !== "draf" || my.some((o: Apa) => o.pid === p.id)), pesanan: m ? g.M.pesanan.map((o: Apa) => ({ ...o, key: o.key === k.kunci ? k.kunci : "" })) : my, rek: m || my.some((o: Apa) => o.status === "bayar") ? g.M.rek : { bank: "", no: "", an: "" } }; },
  lineup: (g, k) => { const r = bisa(g, k, "roster"), p = k.peran.includes("pic"); return { R: Object.fromEntries(Object.entries(g.R).filter(([kk, x]: Apa) => r || x.st === "final" || (p && Number(kk.split(":")[1]) === k.sid)).map(([kk, x]: Apa) => [kk, r || Number(kk.split(":")[1]) === k.sid ? x : { ...x, h: [] }])), AV: r || p ? g.AV : {}, NOTE: r ? g.NOTE : p ? g.NOTE.filter((n: Apa) => n.sid === k.sid) : [] }; },
  bursa: (g, k) => { const t = bisa(g, k, "transfer"), q = k.peran.includes("pic") ? k.sid : null; return { ...g.TR, list: g.TR.list.filter((x: Apa) => t || x.st === "sah" || (q != null && (x.from === q || x.to === q))), bid: g.TR.bid.map((b: Apa) => t || b.sid === q ? b : { pid: b.pid, sid: 0 }), demoPic: g.demoPic }; },
  timnas: (g, k) => { const t = bisa(g, k, "timnas"); return { skuad: g.TN.skuad, seleksi: g.TN.seleksi.filter((x: Apa) => t || x.status !== "draf"), daftar: g.TN.daftar.filter((d: Apa) => t || (k.pid != null && d.pid === k.pid)) }; },
  kabar: (g, k) => g.KB.filter((x: Apa) => bisa(g, k, "umum") || !x.sampai || x.sampai >= hariIni(k.now)),
  umum: (g, k) => ({ latihan: !k.demo && (k.peran.includes("super") || bisa(g, k, "kendali")) ? (g.latihan ?? []).filter((x: Apa) => x.exp > k.now) : [], kunci: g.kunci, tagList: bisa(g, k, "tag") ? g.tagList : [], acc: k.peran.includes("super") ? g.acc : null, users: k.peran.includes("super") ? Object.entries(g.users).map(([uid, u]: Apa) => ({ uid, nama: u.nama, email: u.email, admin: u.admin, sid: u.sid, pid: u.pid })) : [] }),
  log: (g, k) => (bisa(g, k, "log") ? g.S.log.slice(0, 200) : []),
  siar: (g, k) => { const x = g.SIAR ?? {}; return bisa(g, k, "siaran") ? x : k.peran.includes("tayang") ? { ...x, token: "" } : null; },
  saya: (g, k) => { const p = k.pid != null ? A.pl(g.S, k.pid) : null, q = k.sid != null ? A.sq(g.S, k.sid) : null; return { key: k.kunci, nama: k.nama, peran: k.peran, izin: Object.fromEntries(k.peran.map((p) => [p, p === "super" ? IZIN.filter((i) => i !== "bid") : (g.acc[p] ?? [])])), pid: k.pid, sid: k.sid, nick: p?.nick ?? q?.pic ?? k.nama, wa: p?.wa ?? q?.wa ?? "", gid: p?.gid ?? "", server: p?.server ?? "", demo: k.demo }; },
};
