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
    turnamen: ["lelang.mulai", "lelang.jeda", "lelang.sold", "lelang.lewat", "lelang.batal", "lelang.putus", "lelang.koreksi", "lelang.atur", "lelang.preset", "lelang.kunci", "bidUntuk", "daftar.putus", "tier", "tag", "mundur", "event.simpan", "event.hapus", "nilai", "bursa.jadwal", "bursa.atur", "bursa.sahkan", "bebas.putus", "bebas.menang", "timnas.pemain", "timnas.sparring", "timnas.seleksi", "timnas.nilai", "kabar.simpan", "kabar.hapus", "traktir.atur", "traktir.sembunyi"],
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
  const lain = orang("pic", { sid: sid === 1 ? 2 : 1 }); // nominal rahasia: squad lain hanya melihat tawarannya sendiri, member tidak melihat nominal sama sekali
  assert.ok(BAGIAN.bursa(g, lain).bid.every((b) => b.sid === lain.sid || b.amt === undefined)); assert.ok(BAGIAN.bursa(g, K.member).bid.every((b) => b.amt === undefined));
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
  perintah["lelang.mulai"](g, adm, {}); const pid = g.S.lot.pid; const h0 = g.S.lot.price; tolak(g, u(1), "bid", { pid: 999, amt: h0 }); perintah.bid(g, u(1), { pid, amt: h0 }); tolak(g, u(1), "bid", { pid, amt: h0 }); perintah["lelang.sold"](g, adm, { pid }); tolak(g, adm, "lelang.sold", { pid: 999 });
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

test("panel tiering: profil pentagon, impor lewat ID, saran tier, kunci, dan privasi", () => {
  const g = baru(); rawat(g, now); g.demo = false; const p = g.S.players[5], q = g.S.players[6];
  const isi = { pid: p.id, grup: "gold", sumbu: { farm: 90, dmg: 95, tf: 81, tahan: 70, obj: 77 }, stat: { gpm: 91, kp: 80 }, skill: ["Shotcaller"], hero: ["Cecilion", "Zhask"], sumber: "s3", yakin: "tinggi", catatan: "rahasia panel" };
  for (const r of ["caster", "merch", "pic", "member"]) { tolak(g, K[r], "profil.simpan", isi); tolak(g, K[r], "rating.impor", { rows: [{ id: p.id, sumbu: { farm: 9 } }] }); tolak(g, K[r], "tier.terapkan"); tolak(g, K[r], "skill.atur", { daftar: ["x"] }); }
  perintah["profil.simpan"](g, K.turnamen, isi);
  assert.equal(p.profil.sumbu.dmg, 95); assert.deepEqual(p.profil.hero, ["Cecilion", "Zhask"]);
  tolak(g, K.turnamen, "profil.simpan", { ...isi, sumbu: { ...isi.sumbu, farm: 101 } });
  tolak(g, K.turnamen, "profil.simpan", { ...isi, skill: ["Skill karangan"] });
  tolak(g, K.turnamen, "profil.simpan", { ...isi, hero: ["a", "b", "c", "d"] });
  const sebelum = JSON.stringify(g.S.players);
  tolak(g, K.turnamen, "rating.impor", { rows: [{ id: p.id, sumbu: { farm: 50 } }, { nick: q.nick, grup: "farm", sumbu: { farm: 50 } }] });
  tolak(g, K.turnamen, "rating.impor", { rows: [{ id: p.id, sumbu: { farm: 50 } }, { gid: q.gid, grup: "exp", sumbu: { farm: 120, dmg: 1, tf: 1, tahan: 1, obj: 1 } }] });
  assert.equal(JSON.stringify(g.S.players), sebelum, "impor gagal tidak boleh mengubah sebagian data");
  perintah["rating.impor"](g, K.turnamen, { rows: [{ id: p.id, sumbu: { farm: 50 } }, { gid: q.gid, grup: "exp", sumbu: { farm: 40, dmg: 40, tf: 40, tahan: 40, obj: 40 }, ovr: 60 }] });
  assert.equal(p.profil.sumbu.farm, 50); assert.equal(p.profil.sumbu.dmg, 95); assert.equal(q.profil.ovr, 60);
  // kartu terbuka kapan saja (keputusan 20 Des 2026), tetapi data internal panel tidak pernah terkirim ke member
  let lihat = BAGIAN.pemain(g, K.member).find((x) => x.id === p.id); assert.ok(lihat.profil); assert.equal(lihat.profil.catatan, undefined); assert.equal(lihat.profil.sumber, undefined);
  perintah["tier.kuota"](g, K.turnamen, { sss: 1, s: 10, a: 20, b: 30 }); tolak(g, K.turnamen, "tier.kuota", { sss: 1, s: 50, a: 40, b: 30 });
  perintah["tier.terapkan"](g, K.turnamen, {}); assert.ok(["SSS", "S", "A", "B", "N"].includes(p.tier));
  perintah["lelang.kunci"](g, K.turnamen, { ya: true }); assert.equal(g.TV[0].v, 1); assert.equal(g.TV[0].tier[p.id], p.tier);
  tolak(g, K.turnamen, "profil.simpan", isi); tolak(g, K.turnamen, "tier.terapkan");
  lihat = BAGIAN.pemain(g, K.member).find((x) => x.id === p.id);
  assert.equal(lihat.profil.sumbu.dmg, 95); assert.equal(lihat.profil.sumber, undefined); assert.equal(lihat.profil.yakin, undefined); assert.equal(lihat.profil.catatan, undefined); assert.equal(lihat.wa, undefined);
  assert.equal(BAGIAN.pemain(g, K.turnamen).find((x) => x.id === p.id).profil.catatan, "rahasia panel");
  // usulan panelis disiapkan tapi hanya untuk peran panelis
  tolak(g, K.turnamen, "tier.usul", { pid: p.id, tier: "S" });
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

test("turnamen: daftar tim, seeding, lapor skor oleh kapten, disahkan admin, sampai juara", () => {
  const g = dataBaru(false, now); rawat(g, now);
  const adm = { ...K.turnamen, demo: false }, kap = (i) => ({ uid: `u${i}`, kunci: `k${i}`, nama: `Kapten ${i}`, peran: ["member"], pid: null, sid: null, demo: false, now });
  const tm = { nama: "Piala Bapak", game: "ML", format: "se", sumber: "daftar", tgl: "2027-02-10", jam: "20:00", status: "terbit", kuota: 4, bo: { utama: 1, semifinal: 3, final: 3 } };
  tolak(g, kap(1), "tm.simpan", tm); perintah["tm.simpan"](g, adm, tm); const t = g.TM[0];
  assert.equal(g.B.events.find((e) => e.id === t.ev).nama, "Piala Bapak");
  const roster = (i) => Array.from({ length: 6 }, (_, j) => ({ nick: `P${i}${j}`, gid: String(5000 + i * 10 + j), role: ["EXP", "Jungle", "Mid", "Gold Lane", "Roam", "EXP"][j], inti: j < 5 }));
  const daftar = (i) => perintah["tm.daftar"](g, kap(i), { tm: t.id, nama: `Tim ${i}`, wa: "08001234567", roster: roster(i) });
  assert.throws(() => daftar(1), Tolak, "pendaftaran belum dibuka");
  perintah["tm.daftaratur"](g, adm, { tm: t.id, buka: true, batas: "", kuota: 4 });
  for (const i of [1, 2, 3, 4, 5]) daftar(i);
  assert.throws(() => daftar(1), Tolak, "satu kapten satu tim");
  tolak(g, kap(9), "tm.daftar", { tm: t.id, nama: "Curang", wa: "08001234567", roster: roster(1) });
  tolak(g, kap(9), "tm.daftar", { tm: t.id, nama: "Kurang", wa: "08001234567", roster: roster(9).slice(0, 4) });
  for (const p of t.peserta.slice(0, 4)) perintah["tm.putus"](g, adm, { tm: t.id, pid: p.id, ya: true });
  tolak(g, adm, "tm.putus", { tm: t.id, pid: 5, ya: true });
  const lihat = JSON.stringify(BAGIAN.turnamen(g, kap(2))); assert.ok(!lihat.includes("5010"), "ID game tim lain tidak terlihat"); assert.ok(lihat.includes("5020"), "roster sendiri terlihat lengkap"); assert.equal((lihat.match(/08001234567/g) || []).length, 1, "WA tim lain tidak terlihat");
  perintah["tm.seed"](g, adm, { tm: t.id, urut: [4, 3, 2, 1] }); perintah["tm.mulai"](g, adm, { tm: t.id });
  assert.equal(t.status, "jalan"); assert.equal(t.laga.length, 3);
  const L1 = t.laga.find((x) => x.babak === 1 && [x.a, x.b].includes(1)), lawan = L1.a === 1 ? L1.b : L1.a;
  tolak(g, kap(lawan === 2 ? 3 : 2), "tm.lapor", { tm: t.id, laga: L1.id, skor: [2, 0] });
  assert.equal(L1.bo, 3, "babak pertama dari 4 tim adalah semifinal");
  tolak(g, kap(1), "tm.lapor", { tm: t.id, laga: L1.id, skor: [1, 1] });
  perintah["tm.lapor"](g, kap(1), { tm: t.id, laga: L1.id, skor: L1.a === 1 ? [2, 0] : [0, 2] }); assert.equal(L1.status, "siap"); assert.ok(L1.lapor);
  perintah["tm.sahkan"](g, adm, { tm: t.id, laga: L1.id, ya: true }); assert.equal(L1.pemenang, 1);
  const L2 = t.laga.find((x) => x.babak === 1 && x !== L1); perintah["tm.lapor"](g, adm, { tm: t.id, laga: L2.id, skor: [2, 1] });
  const F = t.laga.find((x) => x.babak === 2); assert.equal(F.bo, 3); assert.equal(F.status, "siap");
  perintah["tm.lineup"](g, kap(1), { tm: t.id, laga: F.id, inti: [1, 2, 3, 4, 6] }); assert.deepEqual(F.lineup[1].cad, [5]);
  tolak(g, kap(1), "tm.lineup", { tm: t.id, laga: F.id, inti: [1, 2, 3, 4] });
  perintah["tm.lapor"](g, adm, { tm: t.id, laga: F.id, skor: F.a === 1 ? [2, 1] : [1, 2], mvp: "P10" }); assert.equal(t.status, "selesai");
  perintah["tm.koreksi"](g, adm, { tm: t.id, laga: L1.id }); assert.equal(t.status, "jalan"); assert.equal(F.status, "menunggu");
});

test("turnamen squad Season 4: transfer memperbarui lineup tanpa bolong, arsip tetap", () => {
  // hasil lelang contoh memakai benih acak; pilih benih tetap yang membuat semua squad lengkap
  const k = { ...K.super, now }; let g;
  for (let s = 1; s < 60; s++) { g = baru(); g.S.seed = s; A.fill(g.S); perintah["demo.bursa"](g, k, {}); if (g.S.squads.every((q) => A.owned(g.S, q.id, "inti").length === 5)) break; }
  rawat(g, now);
  perintah["tm.simpan"](g, K.turnamen, { nama: "Liga S4", game: "ML", format: "rr", sumber: "squad", tgl: "2027-02-06", jam: "19:30", status: "terbit" });
  const t = g.TM.at(-1); perintah["tm.mulai"](g, K.turnamen, { tm: t.id });
  const x = t.laga.find((z) => z.status === "siap"), q = x.a, P = BAGIAN.turnamen(g, K.turnamen).at(-1).peserta.find((p) => p.id === q);
  const inti = P.roster.filter((r) => r.inti).map((r) => r.i); perintah["tm.lineup"](g, orang("pic", { sid: q, kunci: `s${q}` }), { tm: t.id, laga: x.id, inti });
  // tukar pemain inti squad q dengan squad lain
  const lain = g.S.squads.find((s) => s.id !== q && s.id !== x.b).id, keluar = inti.find((i) => A.pl(g.S, i).tier !== "SSS"), bisa = A.owned(g.S, lain, "inti").filter((y) => A.pl(g.S, y.pid).tier !== "SSS"), masuk = (bisa.find((y) => A.pl(g.S, y.pid).role === A.pl(g.S, keluar).role) ?? bisa[0]).pid;
  g.TR.list.push({ id: 999, from: q, to: lain, want: masuk, give: keluar, gold: 0, st: "admin", win: g.TR.win[0].id });
  perintah["bursa.sahkan"](g, K.turnamen, { id: 999, ya: true });
  assert.ok(x.lineup[q].inti.includes(masuk) && !x.lineup[q].inti.includes(keluar), "lineup pertandingan memakai pemain baru");
  assert.equal(x.lineup[q].inti.length, 5);
  tolak(g, orang("pic", { sid: q, kunci: `s${q}` }), "lineup.buka", { ev: t.ev, sid: q });
});

test("kabar: foto, tombol aksi, jadwal terbit, dan reaksi tanpa membocorkan siapa", () => {
  const g = baru(), id = "0123abcd-0123-4567-89ab-0123456789ab";
  tolak(g, K.member, "kabar.simpan", { jenis: "umum", judul: "x", isi: "y" });
  tolak(g, K.turnamen, "kabar.simpan", { jenis: "umum", judul: "x", isi: "y", fotos: Array(7).fill(id) });
  tolak(g, K.turnamen, "kabar.simpan", { jenis: "umum", judul: "x", isi: "y", aksi: { label: "Klik", url: "http://jahat.example" } });
  perintah["kabar.simpan"](g, K.turnamen, { jenis: "umum", judul: "Nanti", isi: "Rahasia dulu", fotos: [id, id], aksi: { label: "Daftar", hal: "daftar" }, terbit: "2027-01-30T22:00" });
  const x = g.KB.at(-1); assert.equal(x.terbit, Date.parse("2027-01-30T22:00:00+07:00"));
  assert.ok(!BAGIAN.kabar(g, K.member).some((z) => z.id === x.id), "belum terbit"); assert.ok(BAGIAN.kabar(g, K.turnamen).some((z) => z.id === x.id), "admin melihat jadwal");
  tolak(g, K.member, "kabar.reaksi", { id: x.id, e: "suka" });
  const nanti = { ...K.member, now: x.terbit + 1 }; assert.ok(BAGIAN.kabar(g, nanti).some((z) => z.id === x.id));
  perintah["kabar.reaksi"](g, nanti, { id: x.id, e: "api" }); perintah["kabar.reaksi"](g, { ...K.pic, now: x.terbit + 1 }, { id: x.id, e: "api" });
  const v = BAGIAN.kabar(g, nanti).find((z) => z.id === x.id); assert.equal(v.reaksi.api, 2); assert.deepEqual(v.saya, ["api"]); assert.ok(!JSON.stringify(v).includes(K.pic.kunci));
  perintah["kabar.reaksi"](g, nanti, { id: x.id, e: "api" }); assert.equal(BAGIAN.kabar(g, nanti).find((z) => z.id === x.id).reaksi.api, 1);
  tolak(g, nanti, "kabar.reaksi", { id: x.id, e: "<b>" });
});

test("merch: isian per produk, nomor punggung unik, stok, ambil di event, batas bayar, dan pre-order", () => {
  const g = baru(); rawat(g, now); const M = K.merch;
  const jersey = { nama: "Jersey Uji", harga: 150000, status: "buka", batas: "2027-02-01", opsi: [
    { id: "size", label: "Ukuran", jenis: "pilihan", pilihan: [{ nilai: "L", stok: 2 }, { nilai: "XL", tambah: 10000 }] },
    { id: "lengan", label: "Lengan", jenis: "pilihan", pilihan: [{ nilai: "Pendek" }, { nilai: "Panjang", tambah: 15000 }] },
    { id: "nama", label: "Nama punggung", jenis: "teks", maks: 12 }, { id: "nomor", label: "Nomor punggung", jenis: "angka", min: 0, max: 99, unik: true }], ambil: true, bayarJam: 24 };
  tolak(g, K.member, "merch.produk", jersey); perintah["merch.produk"](g, M, jersey); const p = g.M.produk[0];
  const pesan = (k, x = {}) => perintah["merch.pesan"](g, k, { pid: p.id, qty: 1, nama: "Uji", hp: "08001234567", kirim: "ambil", opsi: { size: "XL", lengan: "Panjang", nama: "budi", nomor: 7 }, ...x });
  pesan(K.member); const o = g.M.pesanan.at(-1); assert.equal(o.harga, 175000); assert.equal(o.opsi.nama, "BUDI"); assert.equal(o.status, "bayar"); assert.equal(o.ongkir, 0);
  assert.throws(() => pesan(K.pic), Tolak, "nomor 7 sudah dipakai");
  assert.throws(() => pesan(K.pic, { opsi: { size: "S", lengan: "Pendek", nama: "x", nomor: 8 } }), Tolak, "pilihan tidak ada");
  pesan(K.pic, { opsi: { size: "L", lengan: "Pendek", nama: "x", nomor: 8 }, qty: 2 });
  assert.throws(() => pesan(K.caster, { opsi: { size: "L", lengan: "Pendek", nama: "y", nomor: 9 } }), Tolak, "stok L habis");
  tolak(g, K.pic, "merch.ubah", { id: o.id, opsi: { nomor: 1 } }); perintah["merch.ubah"](g, K.member, { id: o.id, opsi: { nomor: 10 } }); assert.equal(o.opsi.nomor, "10");
  rawat(g, now + 25 * 36e5); assert.equal(o.status, "batal", "lewat batas bayar 24 jam");
  // pre-order tidak tercapai: pesanan dibatalkan, yang sudah bayar ditandai dikembalikan
  perintah["merch.produk"](g, M, { nama: "Topi PO", harga: 90000, status: "buka", batas: "2027-01-31", opsi: [], po: 10 }); const t = g.M.produk[0];
  perintah["merch.pesan"](g, K.member, { pid: t.id, qty: 2, nama: "Uji", hp: "08001234567", alamat: "Jl", kel: "a", kec: "b", kota: "c", prov: "Bali", opsi: {} });
  const q = g.M.pesanan.at(-1); q.status = "lunas"; rawat(g, Date.parse("2027-02-02T05:00:00Z")); assert.equal(q.status, "batal"); assert.equal(q.refund, true); assert.equal(t.po.tercapai, false);
  assert.ok(!JSON.stringify(BAGIAN.merch(g, K.caster)).includes("Jl"), "alamat pemesan lain tidak terlihat");
});

test("tier B dan kelipatan bid berjenjang", () => {
  const g = baru(); rawat(g, now);
  assert.deepEqual([g.S.cfg.SSS, g.S.cfg.S, g.S.cfg.A, g.S.cfg.B, g.S.cfg.N], [300, 200, 80, 50, 30]);
  const p = g.S.players.find((x) => x.tier === "SSS"); g.S.lot = { pid: p.id, price: 300, by: null, left: 20, bids: [] }; g.S.status = "jalan";
  assert.equal(A.stepOf(g.S), 25); assert.equal(A.nextBid(g.S), 300);
  g.S.lot.by = 1; assert.equal(A.nextBid(g.S), 325); assert.match(A.check(g.S, 2, 335) ?? "", /kelipatan 25/);
  const a = g.S.players.find((x) => x.tier === "A"); g.S.lot = { pid: a.id, price: 80, by: 1, left: 20, bids: [] }; assert.equal(A.nextBid(g.S), 90);
  tolak(g, K.super, "lelang.atur", { SSS: 310 });
  const lama = dataBaru(false, now); delete lama.S.cfg.B; delete lama.S.cfg.langkahSSS; delete lama.TR.harga.B; rawat(lama, now);
  assert.equal(lama.S.cfg.B, 50); assert.equal(lama.S.cfg.langkahSSS, 25); assert.equal(lama.TR.harga.B, 20);
});

test("peran tiering memakai nama lane, data lama dipindah otomatis", () => {
  const g = baru(); rawat(g, now); const [a, b, c] = g.S.players;
  a.role = "Mid"; a.profil = { ...a.profil, grup: "farm" }; b.profil = { ...b.profil, grup: "play", grup2: "sup" }; c.profil = { ...c.profil, grup: "sup" };
  rawat(g, now); assert.equal(a.profil.grup, "mid"); assert.equal(b.profil.grup, "jungle"); assert.equal(b.profil.grup2, "roam"); assert.equal(c.profil.grup, "roam");
  tolak(g, K.turnamen, "profil.simpan", { pid: a.id, grup: "farm", sumbu: { farm: 1, dmg: 1, tf: 1, tahan: 1, obj: 1 } });
  perintah["profil.simpan"](g, K.turnamen, { pid: a.id, grup: "mid", sumbu: { farm: 1, dmg: 1, tf: 1, tahan: 1, obj: 1 } }); assert.equal(a.profil.grup, "mid");
});
