// @ts-nocheck
import assert from "node:assert/strict";
import { test } from "node:test";
import { BAGIAN, dataBaru, perintah, rawat, Tolak } from "../../src/server/logika.ts";
import { endpointSah, kabari, penerima } from "../../src/server/notif.ts";

const now = Date.parse("2027-01-30T13:00:00Z");
const k = (peran, x = {}) => ({ kunci: `u${x.uid ?? peran}`, uid: x.uid ?? peran, nama: peran, peran: [peran, "member"], pid: x.pid ?? null, sid: x.sid ?? null, demo: false, now });
const asli = () => { const g = dataBaru(false, now); rawat(g, now); return g; };
const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/abc123", keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) } };

test("pengumuman admin sampai ke semua, member biasa ditolak", () => {
  const g = asli();
  assert.throws(() => perintah["notif.kirim"](g, k("member"), { judul: "x", isi: "y" }), Tolak);
  for (const r of ["super", "turnamen", "caster", "merch"]) assert.ok(g.acc[r] ? g.acc[r].includes("notif") : r === "super", `${r} boleh mengumumkan`);
  perintah["notif.kirim"](g, k("turnamen"), { judul: "Auction diundur", isi: "Mulai 20.30 WIB", ke: "semua", hal: "auction" });
  const b = BAGIAN.notif(g, k("member", { uid: "m1" }));
  assert.equal(b.list[0].judul, "Auction diundur"); assert.equal(b.baru, 1);
  perintah["notif.baca"](g, k("member", { uid: "m1" }), {});
  assert.equal(BAGIAN.notif(g, k("member", { uid: "m1" })).baru, 0);
  assert.throws(() => perintah["notif.kirim"](g, k("turnamen"), { judul: "x", isi: "y", kat: "penting" }), Tolak, "hanya Pengurus Utama yang boleh mengirim notifikasi penting");
});

test("pengumuman dibatasi 10 per jam", () => {
  const g = asli();
  for (let i = 0; i < 10; i++) perintah["notif.kirim"](g, k("super"), { judul: `Kabar ${i}`, isi: "isi" });
  assert.throws(() => perintah["notif.kirim"](g, k("super"), { judul: "lagi", isi: "isi" }), Tolak);
});

test("notifikasi pribadi hanya terlihat oleh pemiliknya", () => {
  const g = asli();
  kabari(g, { kat: "penting", judul: "Kamu dibeli", isi: "x", ke: { pid: [7] } }, now);
  assert.equal(BAGIAN.notif(g, k("member", { uid: "a", pid: 7 })).list.length, 1);
  assert.equal(BAGIAN.notif(g, k("member", { uid: "b", pid: 8 })).list.length, 0);
});

test("langganan HP tidak pernah ikut terkirim ke klien dan alamat asing ditolak", () => {
  const g = asli();
  perintah["notif.langganan"](g, k("member", { uid: "m1" }), sub);
  assert.equal(g.LG.m1.length, 1);
  const semua = JSON.stringify(Object.keys(BAGIAN).map((b) => { try { return BAGIAN[b](g, k("super")); } catch { return null; } }));
  assert.ok(!semua.includes("abc123"), "alamat langganan tidak boleh dikirim ke klien");
  assert.equal(BAGIAN.notif(g, k("member", { uid: "m1" })).langganan, 1);
  for (const e of ["http://fcm.googleapis.com/x", "https://contoh.com/x", "https://localhost/x", "https://fcm.googleapis.com.jahat.com/x", 5]) assert.equal(endpointSah(e), false);
  assert.throws(() => perintah["notif.langganan"](g, k("member", { uid: "m1" }), { ...sub, endpoint: "https://169.254.169.254/x" }), Tolak);
  // HP yang sama pindah akun: langganan lama dilepas
  perintah["notif.langganan"](g, k("member", { uid: "m2" }), sub);
  assert.equal(g.LG.m1.length, 0); assert.equal(g.LG.m2.length, 1);
});

test("kategori yang dimatikan tidak dikirim ke HP, kecuali yang penting", () => {
  const g = asli();
  g.users = { m1: { pid: 3 }, m2: {} };
  perintah["notif.pref"](g, k("member", { uid: "m1" }), { kabar: false });
  const a = kabari(g, { kat: "kabar", judul: "x", isi: "", ke: { semua: true } }, now), b = kabari(g, { kat: "penting", judul: "y", isi: "", ke: { pid: [3] } }, now);
  assert.deepEqual(penerima(g, a), ["m2"]);
  assert.deepEqual(penerima(g, b), ["m1"]);
  assert.equal(BAGIAN.notif(g, k("member", { uid: "m1" })).pref.kabar, false);
});

test("bid dilewati digabung, tidak menumpuk", () => {
  const g = asli();
  for (let i = 0; i < 5; i++) kabari(g, { kat: "auction", judul: "Bid-mu dilewati", isi: `${i}`, ke: { sid: [2] }, gabung: "dilewati" }, now + i);
  assert.equal(g.NT.filter((n) => n.gabung === "dilewati").length, 1);
});

test("kabar dengan centang notifikasi dikirim sekali saat terbit", () => {
  const g = asli();
  perintah["kabar.simpan"](g, k("super"), { jenis: "umum", judul: "Pendaftaran S4 dibuka", isi: "Daftar sekarang", notif: true });
  rawat(g, now); rawat(g, now + 1000);
  assert.equal(g.NT.filter((n) => n.judul === "Pendaftaran S4 dibuka").length, 1);
});

test("ruang demo tidak menerima langganan HP", () => {
  const g = dataBaru(true, now); g.demo = true; rawat(g, now);
  assert.throws(() => perintah["notif.langganan"](g, { ...k("member"), demo: true }, sub), Tolak);
  const n = g.NQ.length; kabari(g, { kat: "kabar", judul: "x", isi: "", ke: { semua: true } }, now);
  assert.equal(g.NQ.length, n, "demo tidak pernah mengantre push");
});

test("pengumuman untuk admin sampai ke Pengurus Utama dan admin turnamen", () => {
  const g = asli();
  g.users = { reza: {}, budi: { admin: ["turnamen"] }, asep: {} };
  perintah["notif.langganan"](g, { ...k("super", { uid: "reza" }) }, sub);
  perintah["notif.kirim"](g, k("super", { uid: "reza" }), { judul: "Uji", isi: "uji", ke: "admin" });
  assert.deepEqual(penerima(g, g.NT[0]).sort(), ["budi", "reza"]);
});

test("gambar pengumuman hanya menerima ID berkas yang sah", () => {
  const g = asli();
  assert.throws(() => perintah["notif.kirim"](g, k("super"), { judul: "x", isi: "y", gambar: "../../rahasia" }), Tolak);
  perintah["notif.kirim"](g, k("super"), { judul: "Jersey baru", isi: "y", gambar: "0123abcd-0123-4567-89ab-0123456789ab" });
  assert.equal(BAGIAN.notif(g, k("member", { uid: "m" })).list[0].gambar, "0123abcd-0123-4567-89ab-0123456789ab");
});

test("member bisa menyembunyikan notifikasi, admin bisa menghapus pengumuman untuk semua", () => {
  const g = asli(), m = k("member", { uid: "m" }), n = k("member", { uid: "n" });
  perintah["notif.kirim"](g, k("turnamen"), { judul: "A", isi: "a" });
  perintah["notif.kirim"](g, k("turnamen"), { judul: "B", isi: "b" });
  const [b, a] = g.NT;
  perintah["notif.sembunyi"](g, m, { id: b.id });
  assert.deepEqual(BAGIAN.notif(g, m).list.map((x) => x.judul), ["A"]);
  assert.equal(BAGIAN.notif(g, n).list.length, 2, "orang lain tidak terpengaruh");
  perintah["notif.sembunyi"](g, m, { semua: true });
  assert.equal(BAGIAN.notif(g, m).list.length, 0);
  assert.throws(() => perintah["notif.hapus"](g, m, { id: a.id }), Tolak);
  perintah["notif.hapus"](g, k("caster"), { id: a.id });
  assert.deepEqual(BAGIAN.notif(g, n).list.map((x) => x.judul), ["B"]);
  kabari(g, { kat: "turnamen", judul: "Otomatis", isi: "", ke: { semua: true } }, now);
  assert.throws(() => perintah["notif.hapus"](g, k("caster"), { id: g.NT[0].id }), Tolak, "notifikasi otomatis hanya Pengurus Utama");
  perintah["notif.hapus"](g, k("super"), { id: g.NT[0].id });
});
