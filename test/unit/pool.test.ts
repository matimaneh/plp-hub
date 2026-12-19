// @ts-nocheck
import assert from "node:assert/strict";
import { test } from "node:test";
import { BAGIAN, dataBaru, ID_POOL, perintah, poolGabung, rawat, Tolak } from "../../src/server/logika.ts";

const now = Date.parse("2026-12-20T02:00:00Z");
const k = (peran, x = {}) => ({ kunci: `u${x.uid ?? peran}`, uid: x.uid ?? peran, nama: peran, peran: [peran, "member"], pid: x.pid ?? null, sid: x.sid ?? null, demo: false, now });
const feed = [{ member_id: "101", nickname: "Galon", eligible: true }, { member_id: "102", nickname: "Om Kumis", eligible: true }, { member_id: "103", nickname: "Belum Lolos", eligible: false }];
const profil = { grup: "gold", sumbu: { farm: 80, dmg: 75, tf: 70, tahan: 60, obj: 65 }, sumber: "manual", yakin: "sedang" };
/** data contoh dengan satu pendaftar yang disetujui */
const siap = () => { const g = dataBaru(true, now); g.demo = false; rawat(g, now); return g; };

test("sinkron menambah, memperbarui nickname, dan menandai member yang hilang tanpa menghapus nilainya", () => {
  const g = siap();
  assert.deepEqual(poolGabung(g, feed, now), { total: 3, baru: 3, ganti: 0, hilang: 0 });
  perintah["pool.profil"](g, k("turnamen"), { no: 1, ...profil });
  const r = poolGabung(g, [{ member_id: "101", nickname: "Galon Baru", eligible: true }, feed[2]], now + 1);
  assert.deepEqual(r, { total: 2, baru: 0, ganti: 1, hilang: 1 });
  const x = g.MP.list.find((z) => z.mid === "101");
  assert.equal(x.nick, "Galon Baru"); assert.ok(x.profil, "nilai tetap ada");
  assert.equal(g.MP.list.find((z) => z.mid === "102").hilang, true);
});

test("hanya admin tiering yang bisa menilai member dan melihat daftar member", () => {
  const g = siap(); poolGabung(g, feed, now);
  assert.throws(() => perintah["pool.profil"](g, k("member"), { no: 1, ...profil }), Tolak);
  assert.throws(() => perintah["pool.tier"](g, k("caster"), { no: 1, tier: "S" }), Tolak);
  perintah["pool.tier"](g, k("turnamen"), { no: 1, tier: "S" });
  assert.equal(g.MP.list[0].tier, "S");
  assert.equal(BAGIAN.pool(g, k("member")), null, "member tidak menerima daftar member web lama");
  assert.equal(BAGIAN.pool(g, k("turnamen")).list.length, 3);
});

test("menghubungkan pendaftar membawa nilai tiering member, lalu bisa dilepas", () => {
  const g = siap(); poolGabung(g, feed, now);
  const p = g.S.players.find((z) => z.status === "disetujui" && !g.S.sales.some((s) => s.pid === z.id));
  delete p.profil; delete p.tier;
  perintah["pool.profil"](g, k("turnamen"), { no: 2, ...profil }); perintah["pool.tier"](g, k("turnamen"), { no: 2, tier: "A" });
  perintah["pool.tautkan"](g, k("turnamen"), { pid: p.id, no: 2 });
  assert.equal(p.member_id, "102"); assert.equal(p.profil.sumbu.farm, 80); assert.equal(p.tier, "A");
  assert.throws(() => perintah["pool.profil"](g, k("turnamen"), { no: 2, ...profil }), Tolak, "profil member terhubung diubah lewat pemainnya");
  const q = g.S.players.find((z) => z.id !== p.id && z.status === "disetujui");
  assert.throws(() => perintah["pool.tautkan"](g, k("turnamen"), { pid: q.id, no: 2 }), Tolak, "satu member hanya untuk satu pemain");
  assert.throws(() => perintah["pool.tautkan"](g, k("turnamen"), { pid: p.id, no: 1 }), Tolak, "satu pemain hanya satu member");
  perintah["pool.lepas"](g, k("turnamen"), { pid: p.id });
  assert.equal(p.member_id, undefined); assert.equal(g.MP.list[1].pid, undefined); assert.ok(p.profil, "nilai pemain tetap ada");
});

test("pendaftar yang akunnya membawa member_id terhubung otomatis, tidak pernah lewat nickname", () => {
  const g = siap(); const p = g.S.players.find((z) => z.status === "disetujui"); delete p.profil;
  const sama = { member_id: "201", nickname: p.nick, eligible: true }, benar = { member_id: "202", nickname: "Nama Lain", eligible: true };
  poolGabung(g, [sama, benar], now);
  assert.equal(g.MP.list.find((z) => z.mid === "201").pid, undefined, "nickname sama tidak membuat terhubung");
  g.users = { a: { pid: p.id, member_id: "202" } };
  perintah["pool.profil"](g, k("turnamen"), { no: 2, ...profil });
  rawat(g, now);
  assert.equal(p.member_id, "202"); assert.equal(g.MP.list.find((z) => z.mid === "202").pid, p.id); assert.ok(p.profil);
});

test("saran tier ikut menghitung member yang belum mendaftar", () => {
  const g = siap(); poolGabung(g, feed, now);
  perintah["pool.profil"](g, k("turnamen"), { no: 1, ...profil, sumbu: { farm: 100, dmg: 100, tf: 100, tahan: 100, obj: 100 } });
  perintah["tier.terapkan"](g, k("turnamen"), { pid: [ID_POOL + 1] });
  assert.equal(g.MP.list[0].tier, "SSS");
});

test("kartu semua member terlihat oleh member biasa tanpa data internal panel dan tanpa member_id", () => {
  const g = siap(); poolGabung(g, feed, now);
  perintah["pool.profil"](g, k("turnamen"), { no: 1, ...profil, catatan: "rahasia panel" });
  const b = BAGIAN.anggota(g, k("member"));
  assert.equal(b.list.length, 2, "member yang belum memenuhi syarat tidak ditampilkan");
  assert.equal(b.list[0].profil.catatan, undefined); assert.equal(b.list[0].profil.sumber, undefined);
  assert.ok(!JSON.stringify(b).includes("101"), "member_id tidak dikirim ke member biasa");
});

test("daftar buatan admin: dibuat, diisi, dikosongkan, dan hanya admin yang boleh", () => {
  const g = siap(); poolGabung(g, feed, now);
  assert.throws(() => perintah["koleksi.simpan"](g, k("member"), { nama: "Fun Match" }), Tolak);
  perintah["koleksi.simpan"](g, k("turnamen"), { nama: "Fun Match Januari" });
  const id = g.KO[0].id, p = g.S.players[0];
  perintah["koleksi.atur"](g, k("turnamen"), { id, ref: "m:1", ya: true });
  perintah["koleksi.atur"](g, k("turnamen"), { id, ref: `p:${p.id}`, ya: true });
  perintah["koleksi.atur"](g, k("turnamen"), { id, ref: "m:1", ya: true });
  assert.deepEqual(g.KO[0].isi, ["m:1", `p:${p.id}`]);
  assert.throws(() => perintah["koleksi.atur"](g, k("turnamen"), { id, ref: "m:999", ya: true }), Tolak);
  assert.throws(() => perintah["koleksi.atur"](g, k("turnamen"), { id, ref: "x:1", ya: true }), Tolak);
  perintah["koleksi.atur"](g, k("turnamen"), { id, ref: "m:1", ya: false });
  assert.deepEqual(g.KO[0].isi, [`p:${p.id}`]);
  assert.equal(BAGIAN.anggota(g, k("member")).koleksi[0].nama, "Fun Match Januari");
  perintah["koleksi.hapus"](g, k("super"), { id }); assert.equal(g.KO.length, 0);
});

test("lencana: hanya admin tiering, hanya yang dikenal, dan ikut saat member terhubung", () => {
  const g = siap(); poolGabung(g, feed, now);
  assert.throws(() => perintah["lencana.atur"](g, k("member"), { no: 1, daftar: ["s1"] }), Tolak);
  assert.throws(() => perintah["lencana.atur"](g, k("turnamen"), { no: 1, daftar: ["juara-palsu"] }), Tolak);
  perintah["lencana.atur"](g, k("turnamen"), { no: 1, daftar: ["timnas", "s1"] });
  assert.deepEqual(BAGIAN.anggota(g, k("member")).list[0].lencana, ["timnas", "s1"]);
  const p = g.S.players.find((z) => z.status === "disetujui"); delete p.lencana;
  perintah["pool.tautkan"](g, k("turnamen"), { pid: p.id, no: 1 });
  assert.deepEqual(p.lencana.sort(), ["s1", "timnas"]);
  perintah["lencana.atur"](g, k("turnamen"), { pid: p.id, daftar: [] });
  assert.equal(p.lencana, undefined); assert.equal(g.MP.list[0].lencana, undefined);
});

test("jenis lencana: Pengurus Utama bisa menambah, mengubah, menghapus; lencana terhapus dilepas dari pemain", () => {
  const g = siap(); poolGabung(g, feed, now);
  assert.ok(BAGIAN.umum(g, k("member")).lencana.some((x) => x.k === "ketua"), "Ketua PLP dan Admin PLP ada sejak awal");
  perintah["lencana.atur"](g, k("turnamen"), { no: 1, daftar: ["admin", "s1"] });
  assert.throws(() => perintah["lencana.daftar"](g, k("turnamen"), { daftar: [] }), Tolak, "hanya Pengurus Utama");
  const L = BAGIAN.umum(g, k("super")).lencana.filter((x) => x.k !== "admin").map((x) => ({ ...x }));
  L.push({ nama: "MVP Final", warna: "oranye", ikon: "bintang" });
  perintah["lencana.daftar"](g, k("super"), { daftar: L });
  const baru = g.LC.find((x) => x.nama === "MVP Final");
  assert.match(baru.k, /^c\d+$/); assert.deepEqual(g.MP.list[0].lencana, ["s1"], "lencana Admin dilepas");
  perintah["lencana.atur"](g, k("turnamen"), { no: 1, daftar: ["s1", baru.k] });
  assert.throws(() => perintah["lencana.daftar"](g, k("super"), { daftar: [{ nama: "A", warna: "pelangi", ikon: "bintang" }] }), Tolak);
  assert.throws(() => perintah["lencana.daftar"](g, k("super"), { daftar: [{ nama: "Sama", warna: "emas", ikon: "piala" }, { nama: "sama", warna: "biru", ikon: "piala" }] }), Tolak);
});
