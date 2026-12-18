// @ts-nocheck
import assert from "node:assert/strict";
import { test } from "node:test";
import { Auction as A } from "../../src/shared/engine.js";
import { BAGIAN, dataBaru, perintah, rawat, Tolak } from "../../src/server/logika.ts";

const now = Date.parse("2027-01-30T13:00:00Z");
const orang = (peran, x = {}) => ({ kunci: x.kunci ?? `k-${peran}`, uid: x.uid ?? peran, nama: peran, peran: [peran], pid: null, sid: null, demo: true, now, ...x });
const K = { super: orang("super"), turnamen: orang("turnamen"), caster: orang("caster"), merch: orang("merch"), pic: orang("pic", { sid: 1, kunci: "s1" }), member: orang("member", { pid: 1, kunci: "p1" }) };
const tolak = (g, k, c, a = {}) => assert.throws(() => perintah[c](g, k, a), Tolak, `${k.nama} seharusnya ditolak: ${c}`);
const baru = () => dataBaru(true, now);

test("perintah admin ditolak untuk peran yang tidak berhak", () => {
  const boleh = {
    turnamen: ["lelang.mulai", "lelang.jeda", "lelang.sold", "lelang.lewat", "lelang.batal", "lelang.putus", "lelang.koreksi", "lelang.atur", "lelang.preset", "lelang.kunci", "bidUntuk", "daftar.putus", "tier", "tag", "mundur", "event.simpan", "event.hapus", "nilai", "bursa.jadwal", "bursa.atur", "bursa.sahkan", "bebas.putus", "bebas.menang", "timnas.pemain", "timnas.sparring", "timnas.seleksi", "timnas.nilai", "kabar.simpan", "kabar.hapus"],
    caster: ["event.siaran", "caster.putus", "caster.pesan"], merch: ["merch.proses", "merch.rek", "merch.produk"], super: ["akses", "pengguna.peran"],
  };
  for (const [punya, daftar] of Object.entries(boleh)) for (const c of daftar) for (const p of ["turnamen", "caster", "merch", "pic", "member"]) if (p !== punya) { const g = baru(), s = JSON.stringify(g); tolak(g, K[p], c, { id: 1, pid: 1, ev: 1 }); assert.equal(JSON.stringify(g), s, `${p} mengubah data lewat ${c}`); }
  for (const p of ["super", "turnamen", "caster", "merch", "member"]) for (const c of ["bursa.ajukan", "bursa.jawab", "bursa.batal", "bebas.tawar", "bebas.tarik", "bid"]) tolak(baru(), K[p], c, { id: 1, pid: 1 });
});

test("perintah aneh tidak merusak data", () => {
  const aneh = [undefined, null, "", "x".repeat(5000), -1, 1.5, Number.NaN, 1e99, [], {}, "__proto__", "<script>", true];
  for (const c of Object.keys(perintah)) if (!c.startsWith("demo.")) for (const v of aneh) {
    const g = baru(); const a = Object.fromEntries(["id", "pid", "sid", "ev", "amt", "nama", "tgl", "jam", "harga", "tags", "tier", "to", "want", "give", "gold", "size", "qty", "peran", "izin", "link", "butuh", "slot", "v", "uid"].map((k) => [k, v]));
    for (const k of [K.super, K.pic, K.member]) { try { perintah[c](g, k, a); } catch (e) { assert.ok(e instanceof Tolak, `${c} gagal tidak wajar: ${e.stack}`); } }
    for (const q of g.S.squads) assert.ok(Number.isFinite(A.gold(g.S, q.id)) && A.gold(g.S, q.id) >= 0, c);
  }
});

test("data pribadi tidak terkirim ke yang tidak berhak", () => {
  const g = baru(); g.B.events[0].status = "draf";
  const lihat = (k) => Object.fromEntries(Object.entries(BAGIAN).map(([b, f]) => [b, f(g, k)]));
  const wa2 = g.S.players[1].wa, waS = g.S.squads[4].wa;
  for (const p of ["member", "pic", "caster", "merch"]) {
    const s = JSON.stringify(lihat(K[p])), d = lihat(K[p]);
    assert.ok(!s.includes(wa2), `${p} melihat WA pemain`); assert.ok(!s.includes(waS), `${p} melihat WA PIC`);
    if (p !== "caster") { assert.ok(!s.includes("Pernah caster turnamen RT"), p); assert.equal(d.siaran.events.some((e) => e.status === "draf"), false); }
    if (p !== "merch") { assert.ok(!s.includes("Jl. Contoh No. 2"), p); assert.equal(d.merch.pesanan.every((o) => o.key === K[p].kunci), true); }
    assert.deepEqual(d.log, []); assert.equal(d.umum.acc, null); assert.deepEqual(d.umum.users, []);
  }
  assert.ok(!JSON.stringify(lihat(K.turnamen)).includes("Jl. Contoh No. 2")); assert.ok(!JSON.stringify(lihat(K.super)).includes('"seed"'));
  assert.equal(lihat(K.member).lelang.queue.length, 6, "urutan lelang lengkap tidak boleh bocor");
});

test("tawaran bursa tetap rahasia dan pemenangnya benar", () => {
  const g = baru(), k = { ...K.super, now }; perintah["demo.bursa"](g, k, {}); rawat(g, now);
  const p = g.S.players.find((x) => x.status === "bursa" && g.TR.bid.some((b) => b.pid === x.id)), sid = g.S.squads.map((q) => q.id).find((i) => !g.TR.bid.some((b) => b.sid === i) && A.gold(g.S, i) >= 90), pic = orang("pic", { sid, kunci: `s${sid}` });
  const penuh = A.empty(g.S, sid, "cadangan") <= 0, jumlah = g.S.sales.length;
  perintah["bebas.tawar"](g, pic, { pid: p.id, amt: 89, drop: penuh ? A.owned(g.S, sid, "cadangan")[0].pid : null });
  const lain = orang("pic", { sid: sid === 1 ? 2 : 1 }); assert.ok(!JSON.stringify(BAGIAN.bursa(g, lain).bid).includes("89")); assert.ok(!JSON.stringify(BAGIAN.bursa(g, K.member)).includes('"amt":89'));
  perintah["bebas.menang"](g, K.turnamen, { pid: p.id }); assert.equal(g.S.sales.find((x) => x.pid === p.id).sid, sid); assert.equal(g.S.sales.length, jumlah + (penuh ? 0 : 1));
});

test("aplikasi asli: mendaftar, disetujui menjadi PIC, lelang, dan pemain mundur diganti", () => {
  const g = dataBaru(false, now), adm = { ...K.turnamen, demo: false }; g.users = {};
  const u0 = { uid: "g0", kunci: "ug0", nama: "Calon", peran: ["member"], pid: null, sid: null, demo: false, now };
  tolak(g, u0, "daftar.pic", { pic: "Pak Nol", name: "Tim Nol", wa: "08001234567" });
  perintah["daftar.atur"](g, adm, { id: 1, buka: true, batas: "2027-01-29", kuota: { pic: 16, inti: 80, cadangan: 32 } });
  tolak(g, { ...u0, now: Date.parse("2027-01-30T00:00:00Z") }, "daftar.pic", { pic: "Pak Nol", name: "Tim Nol", wa: "08001234567" });
  perintah["daftar.atur"](g, adm, { id: 1, buka: true, batas: "", kuota: { pic: 16, inti: 80, cadangan: 32 } });
  assert.equal(g.S.players.length, 0);
  const u = (i) => { const uid = `g${i}`; g.users[uid] ??= { nama: `Orang ${i}`, admin: [], pid: null, sid: null }; const z = g.users[uid]; return { uid, kunci: `u${uid}`, nama: z.nama, peran: z.sid ? ["pic", "member"] : ["member"], pid: z.pid, sid: z.sid, demo: false, now }; };
  const profil = (i) => ({ kind: "inti", nick: `Pemain${i}`, gid: String(1000 + i), server: "1", wa: "08001234567", role: "EXP", cad: "Mid", heroes: ["a", "b", "c"] });
  perintah["daftar.pic"](g, u(1), { pic: "Pak Satu", name: "Tim Satu", wa: "08001234567" }); tolak(g, u(1), "daftar.pemain", profil(1)); tolak(g, u(1), "bid", { pid: 1, amt: 450 });
  perintah["daftar.putus"](g, adm, { jenis: "pic", id: g.picBaru[0].id, ya: true }); assert.equal(g.users.g1.sid, 1); assert.deepEqual(u(1).peran, ["pic", "member"]);
  for (let i = 2; i < 5; i++) perintah["daftar.pemain"](g, u(i), profil(i)); tolak(g, u(2), "daftar.pemain", profil(9)); tolak(g, u(2), "daftar.pic", { pic: "a", name: "b", wa: "08001234567" }); tolak(g, u(6), "daftar.pemain", { ...profil(6), gid: "1002" });
  const P = g.S.players; for (const p of P.slice(0, 2)) perintah["daftar.putus"](g, adm, { jenis: "inti", id: p.id, ya: true }); tolak(g, adm, "lelang.mulai"); for (const p of P) perintah.tier(g, adm, { id: p.id, tier: "A" });
  tolak(g, u(2), "profil.ubah", { ...profil(2), nick: "Ganti" });
  perintah["lelang.kunci"](g, adm, { ya: true }); tolak(g, adm, "tier", { id: P[0].id, tier: "S" }); tolak(g, adm, "lelang.kunci", { ya: false });
  perintah["lelang.mulai"](g, adm, {}); const pid = g.S.lot.pid; tolak(g, u(1), "bid", { pid: 999, amt: 60 }); perintah.bid(g, u(1), { pid, amt: 60 }); tolak(g, u(1), "bid", { pid, amt: 60 }); perintah["lelang.sold"](g, adm, { pid }); tolak(g, adm, "lelang.sold", { pid: 999 });
  perintah["daftar.putus"](g, adm, { jenis: "inti", id: P[2].id, ya: true }); assert.equal(P[2].status, "tunggu");
  for (let i = 0; i < 400 && g.S.status !== "selesai"; i++) { A.tick(g.S, 5); if (g.S.status === "putusan") A.decide(g.S, "undi", "x"); if (g.S.status === "siap") { g.S.status = "selesai"; } }
  const dulu = A.gold(g.S, 1); perintah.mundur(g, adm, { id: pid, ganti: P[2].id }); assert.ok(g.S.sales.some((x) => x.pid === P[2].id && x.sid === 1)); assert.equal(A.gold(g.S, 1), dulu); assert.equal(P.find((x) => x.id === pid).status, "mundur");
});

test("super admin tidak bisa mengunci dirinya sendiri", () => {
  const g = baru(); g.users = { super: { nama: "x", admin: ["super"] } }; tolak(g, K.super, "pengguna.peran", { uid: "super", peran: [] }); for (const p of ["turnamen", "caster"]) perintah.akses(g, K.super, { peran: p, izin: "log", ya: false }); tolak(g, K.super, "akses", { peran: "super", izin: "log", ya: false });
});

test("pendaftaran mengikuti event, kuota event, dan logo squad hanya oleh yang berhak", () => {
  const g = baru(), e = g.B.events.find((x) => x.auction);
  for (const p of ["caster", "merch", "pic", "member"]) tolak(g, K[p], "daftar.atur", { id: e.id, buka: false, kuota: { pic: 1, inti: 1, cadangan: 1 } });
  perintah["daftar.atur"](g, K.turnamen, { id: e.id, buka: true, batas: "", kuota: { pic: 17, inti: 2, cadangan: 32 } });
  assert.equal(e.daftar.kuota.pic, 17);
  const n = g.S.players.filter((p) => p.kind === "inti" && p.status === "disetujui").length; assert.ok(n > 2);
  perintah["daftar.pemain"](g, K.member, { kind: "inti", nick: "Baru", gid: "77777", server: "1", wa: "08001234567", role: "EXP", cad: "Mid", heroes: ["a", "b", "c"] });
  const b = g.S.players.at(-1); perintah["daftar.putus"](g, K.turnamen, { id: b.id, ya: true }); assert.equal(b.status, "tunggu", "kuota event penuh, masuk daftar tunggu");
  perintah["daftar.atur"](g, K.turnamen, { id: e.id, buka: false, batas: "", kuota: { pic: 16, inti: 80, cadangan: 32 } });
  tolak(g, K.member, "daftar.pemain", { kind: "inti", nick: "Lagi", gid: "88888", server: "1", wa: "08001234567", role: "EXP", cad: "Mid", heroes: ["a", "b", "c"] });
  const id = "0123abcd-0123-4567-89ab-0123456789ab";
  tolak(g, orang("pic", { sid: 2, kunci: "s2" }), "squad.logo", { sid: 1, file: id }); tolak(g, K.member, "squad.logo", { sid: 1, file: id });
  perintah["squad.logo"](g, K.pic, { sid: 1, file: id }); assert.equal(g.S.squads[0].logo, id);
  perintah["squad.logo"](g, K.turnamen, { sid: 3, file: id }); assert.equal(g.S.squads[2].logo, id);
  assert.ok(!JSON.stringify(BAGIAN.squad(g, K.member)).includes(g.S.squads[4].wa));
});

test("rating: hanya admin turnamen, cocok lewat ID bukan nickname, gagal satu baris batal semua", () => {
  const g = baru(), p = g.S.players[5], q = g.S.players[6];
  for (const r of ["caster", "merch", "pic", "member"]) { tolak(g, K[r], "rating.simpan", { pid: p.id, nilai: { farm: 9 } }); tolak(g, K[r], "rating.impor", { rows: [{ id: p.id, nilai: { farm: 9 } }] }); }
  perintah["rating.simpan"](g, K.turnamen, { pid: p.id, nilai: { farm: 9.04, fight: 8, mek: 7, rot: 6 }, ovr: null });
  assert.deepEqual(p.nilai, { farm: 9, fight: 8, mek: 7, rot: 6 }); assert.equal(p.ovr, undefined);
  perintah["rating.simpan"](g, K.turnamen, { pid: p.id, nilai: {}, ovr: 9.6 }); assert.equal(p.ovr, 9.6);
  tolak(g, K.turnamen, "rating.simpan", { pid: p.id, nilai: { farm: 11 } });
  const sebelum = JSON.stringify(g.S.players);
  tolak(g, K.turnamen, "rating.impor", { rows: [{ id: p.id, nilai: { farm: 5 } }, { nick: q.nick, nilai: { farm: 5 } }] });
  tolak(g, K.turnamen, "rating.impor", { rows: [{ id: p.id, nilai: { farm: 5 } }, { gid: q.gid, nilai: { mek: 12 } }] });
  tolak(g, K.turnamen, "rating.impor", { rows: [{ id: p.id, nilai: { farm: 5 } }, { id: p.id, nilai: { farm: 6 } }] });
  assert.equal(JSON.stringify(g.S.players), sebelum, "impor gagal tidak boleh mengubah sebagian data");
  perintah["rating.impor"](g, K.turnamen, { rows: [{ id: p.id, nilai: { farm: 5 } }, { gid: q.gid, nilai: { mek: 7.25 }, ovr: 8 }] });
  assert.equal(p.nilai.farm, 5); assert.equal(q.nilai.mek, 7.3); assert.equal(q.ovr, 8);
  const lihat = BAGIAN.pemain(g, K.member).find((x) => x.id === q.id); assert.equal(lihat.ovr, 8); assert.equal(lihat.wa, undefined);
});

test("siaran: hanya pemegang izin siaran mengganti adegan, token tidak bocor, layar tayangan tanpa data pribadi", () => {
  const g = baru(); rawat(g, now);
  for (const p of ["merch", "pic", "member"]) tolak(g, K[p], "siar.atur", { adegan: "jadwal" });
  for (const p of ["turnamen", "merch", "pic", "member"]) tolak(g, K[p], "siar.token", {});
  perintah["siar.atur"](g, K.caster, { adegan: "jeda", jeda: { jenis: "mvp", judul: "", sub: "", menit: 5, mvp: 3 } });
  assert.equal(g.SIAR.adegan, "jeda"); assert.equal(g.SIAR.jeda.mvp, 3); assert.equal(g.SIAR.jeda.sampai, now + 5 * 6e4);
  perintah["siar.atur"](g, K.turnamen, { adegan: "auction" }); assert.equal(g.SIAR.adegan, "auction");
  const lama = g.SIAR.token; perintah["siar.token"](g, K.caster, {}); assert.notEqual(g.SIAR.token, lama); assert.match(g.SIAR.token, /^[a-f0-9]{36}$/);
  for (const p of ["merch", "pic", "member"]) assert.equal(BAGIAN.siar(g, K[p]), null);
  const tay = { kunci: "tayang", uid: "tayang", nama: "Tayangan", peran: ["tayang"], pid: null, sid: null, demo: true, now };
  const semua = JSON.stringify(Object.fromEntries(Object.entries(BAGIAN).map(([b, f]) => [b, f(g, tay)])));
  assert.ok(!semua.includes(g.SIAR.token)); assert.ok(!semua.includes(g.S.players[1].wa)); assert.ok(!semua.includes(g.S.squads[3].wa)); assert.ok(!semua.includes("Jl. Contoh"));
  for (const c of ["bid", "siar.atur", "kabar.simpan", "lelang.mulai"]) tolak(g, tay, c, { adegan: "jadwal", pid: 1 });
});
