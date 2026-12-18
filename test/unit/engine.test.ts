// @ts-nocheck
import assert from "node:assert/strict";
import { test } from "node:test";
import { Auction as A, NOL, PERTIER, ROLES, SSSSAJA, TIERS } from "../../src/shared/engine.js";
import { makeData } from "../../src/shared/contoh.js";

test("aturan auction dan transfer", () => {

const mk = (seed, c = PERTIER) => { const d = makeData(); return A.create(d.players, d.squads, c, seed); };
assert.equal(new Set(makeData().players.map(p => p.nick)).size, 117, 'nick unik');
for (const [nm, C] of [['nol', NOL], ['SSS 300 saja', SSSSAJA], ['per tier', PERTIER]]) {
let stat = [];
for (let seed = 1; seed <= 60; seed++) {
  const s = mk(seed, C); let t = 0, undi = 0;
  while (s.status !== 'selesai') {
    if (s.status === 'siap') assert.equal(A.start(s, 'x'), null);
    if (s.status === 'putusan') A.decide(s, seed % 2 || s.phase !== 'putusan' || s.murahDone ? 'undi' : (s.murahDone = 1, 'murah'), 'x');
    A.tick(s, .25); A.bots(s, .25); t += .25; assert(t < 4e4);
    for (const q of s.squads) { assert(A.gold(s, q.id) >= 0); assert(A.empty(s, q.id, 'inti') >= 0 && A.empty(s, q.id, 'cadangan') >= 0); assert(A.owned(s, q.id).filter(x => A.pl(s, x.pid).tier === 'SSS').length <= 1); }
  }
  assert.equal(new Set(s.sales.map(x => x.pid)).size, s.sales.length);
  const sss = s.sales.filter(x => A.pl(s, x.pid).tier === 'SSS' && x.how === 'lelang').map(x => x.price); stat.push([Math.round(t / 60), s.sales.filter(x => x.how === 'undian').length, s.sales.length, s.sisa.length, Math.round(s.squads.reduce((a, q) => a + A.gold(s, q.id), 0) / 16), Math.min(...sss), Math.max(...sss)]);
}
const m = i => { const a = stat.map(x => x[i]); return [Math.min(...a), Math.round(a.reduce((x, y) => x + y) / a.length), Math.max(...a)]; };
console.log(nm, '[min, rata, maks] menit', m(0), 'undian', m(1), 'terisi/112', m(2), 'sisa', m(3), 'rata sisa gold', m(4), 'SSS termurah', m(5), 'termahal', m(6)); }
// aturan satu per satu
const s = mk(3); A.start(s, 'adm'); assert.equal(A.pl(s, s.lot.pid).tier, 'SSS');
assert(A.check(s, 1, 275)); assert(A.check(s, 1, 310)); assert(A.check(s, 1, 1025)); assert(A.sold(s, 'a'));
assert.equal(A.bid(s, 1, 300), null); assert(A.check(s, 1, 325)); assert(A.check(s, 2, 300)); assert(A.check(s, 2, 310));
s.lot.left = 4; A.bid(s, 2, 325); assert.equal(s.lot.left, 9); s.lot.left = 28; A.bid(s, 1, 350); assert.equal(s.lot.left, 30);
const pid = s.lot.pid; A.sold(s, 'a'); assert.equal(A.gold(s, 1), 650); A.advance(s); assert(/SSS/.test(A.check(s, 1, 450)));
assert.equal(A.correct(s, 1, 500, 'a'), null); assert.equal(A.gold(s, 1), 500); assert(A.correct(s, 1, 1001, 'a'));
const next = s.lot.pid; A.undo(s, 'a'); assert.equal(s.lot.pid, pid); assert.equal(s.queue[0], next); assert.equal(A.gold(s, 1), 1000); assert.equal(s.status, 'jeda');
assert(A.check(s, 1, 450)); A.start(s, 'a'); assert.equal(A.check(s, 1, 450), null);
assert(A.warn(s, 1, 950).length === 1 && A.warn(s, 1, 450).length === 0);
const z = mk(5); z.players[0].tier = null; assert(/tier/.test(A.start(z, 'a')));
const o = mk(4, NOL); A.start(o, 'a'); assert.equal(o.lot.price, 0); assert(A.check(o, 1, 0)); assert(A.check(o, 1, 10)); assert.equal(A.bid(o, 1, 25), null);
// transfer
{ const s = mk(9); while (s.status !== 'selesai') { if (s.status === 'siap') A.start(s, 'x'); if (s.status === 'putusan') A.decide(s, 'undi', 'x'); A.tick(s, .25); A.bots(s, .25); }
  const sum = () => s.squads.reduce((a, q) => a + A.gold(s, q.id), 0), tot = sum(); let ok = 0, no = 0, r = 5; const rnd = n => (r = (r * 1103515245 + 12345) % 2147483648) && (r >>> 9) % n;
  for (let i = 0; i < 4000; i++) { const from = 1 + rnd(16), to = 1 + rnd(16), a = A.owned(s, from), b = A.owned(s, to); if (!a.length || !b.length) continue; const n = s.squads.map(q => A.owned(s, q.id, 'inti').length + '/' + A.owned(s, q.id, 'cadangan').length).join();
    const e = A.transfer(s, { from, to, want: b[rnd(b.length)].pid, give: rnd(5) ? a[rnd(a.length)].pid : null, gold: rnd(4) * 10 }, 'x'); e ? no++ : ok++;
    assert.equal(s.squads.map(q => A.owned(s, q.id, 'inti').length + '/' + A.owned(s, q.id, 'cadangan').length).join(), n, 'jumlah pemain berubah');
    assert.equal(sum(), tot); for (const q of s.squads) { assert(A.gold(s, q.id) >= 0 && A.empty(s, q.id, 'inti') >= 0 && A.empty(s, q.id, 'cadangan') >= 0); assert(A.owned(s, q.id).filter(x => A.pl(s, x.pid).tier === 'SSS').length <= 1); } }
  assert(ok > 100 && no > 100); assert(/satu pemain/.test(A.checkTransfer(s, { from: 1, to: 2, want: A.owned(s, 2)[0].pid, give: null, gold: 0 }))); assert(A.undo(s, 'x')); console.log('transfer sah', ok, 'ditolak', no);
  // pemain bursa
  s.players.slice(112).forEach((p, i) => { p.status = 'bursa'; p.tier = TIERS[i % 4]; }); A.bonus(s, 100, 'x'); assert.equal(sum(), tot + 1600);
  const isi = () => s.squads.map(q => A.owned(s, q.id, 'inti').length + '/' + A.owned(s, q.id, 'cadangan').length); let beli = 0;
  for (let i = 0; i < 3000; i++) { const sid = 1 + rnd(16), F = s.players.filter(p => p.status === 'bursa'), C = A.owned(s, sid, 'cadangan'), g0 = A.gold(s, sid), a = isi(), t = { sid, pid: F[rnd(F.length)].pid ?? F[rnd(F.length)].id, price: rnd(6) * 10, drop: rnd(6) ? C[rnd(C.length)]?.pid : null };
    const semua = s.squads.map(q => A.gold(s, q.id)), e = A.takeFree(s, t, 'x', 10); if (e) { assert.deepEqual(isi(), a); continue; } beli++;
    if (t.drop) assert.deepEqual(isi(), a); assert.equal(A.gold(s, sid), g0 - t.price); s.squads.forEach((q, j) => q.id !== sid && assert.equal(A.gold(s, q.id), semua[j]));
    assert(A.owned(s, sid).filter(x => A.pl(s, x.pid).tier === 'SSS').length <= 1); assert.equal(new Set(s.sales.map(x => x.pid)).size, s.sales.length); }
  assert(beli > 30); console.log('pemain bursa diambil', beli); }
console.log('semua aturan lolos');

});
