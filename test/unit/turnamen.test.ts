// @ts-nocheck
import assert from "node:assert/strict";
import { test } from "node:test";
import { bagiGrup, buatDE, buatRR, buatSE, cekSkor, hapusSkor, hitungUlang, juara, KOSONG, klasemen, klasemenFFA, namaBabak, poinAliansi, rondeFFA, rondeSwiss, skorAliansi, terapkanSkor, urutSeed } from "../../src/shared/turnamen.js";

// mainkan semua laga yang siap: peserta dengan id lebih kecil selalu menang
const mainkan = (T, kuat = (a, b) => a < b) => { for (let i = 0; i < 300; i++) { const x = T.laga.find((z) => z.status === "siap"); if (!x) return; const n = Math.floor(x.bo / 2) + 1; terapkanSkor(T, x.id, kuat(x.a, x.b) ? [n, 0] : [0, n]); } };
const ids = (n) => Array.from({ length: n }, (_, i) => i + 1);

test("urutan seed standar", () => { assert.deepEqual(urutSeed(8), [1, 8, 4, 5, 2, 7, 3, 6]); });

test("single elimination: semua ukuran, bye, juara benar", () => {
  for (const n of [2, 3, 5, 6, 8, 11, 16]) {
    const T = { format: "se", laga: buatSE(ids(n), { utama: 1, semifinal: 3, final: 5 }) }; hitungUlang(T); mainkan(T);
    assert.equal(juara(T)[0], 1, `n=${n}`); assert.ok(T.laga.every((x) => ["selesai", "bye"].includes(x.status)), `n=${n} masih ada laga tertinggal`);
    const fin = T.laga.at(-1); assert.equal(namaBabak(T, fin), "Final"); if (n >= 4) assert.equal(fin.bo, 5);
    assert.ok(T.laga.filter((x) => x.status === "selesai").every((x) => x.a !== KOSONG && x.b !== KOSONG));
  }
});

test("double elimination: tim yang kalah sekali masih bisa juara lewat reset grand final", () => {
  for (const n of [2, 4, 6, 8, 13, 16]) {
    const T = { format: "de", laga: buatDE(ids(n), { utama: 1 }) }; hitungUlang(T); mainkan(T);
    assert.equal(juara(T)[0], 1, `n=${n}`); assert.equal(T.laga.find((x) => x.jalur === "GF2").status, "batal");
    // setiap peserta kalah paling banyak dua kali sebelum tersingkir
    const kalah = {}; for (const x of T.laga.filter((z) => z.status === "selesai")) { const k = x.pemenang === x.a ? x.b : x.a; kalah[k] = (kalah[k] || 0) + 1; }
    assert.ok(Object.values(kalah).every((v) => v <= 2), `n=${n}`); assert.equal(kalah[1] ?? 0, 0);
  }
  // seed 2 kalah di upper lalu juara dari lower: grand final reset dimainkan
  const T = { format: "de", laga: buatDE(ids(4), { utama: 1 }) }; hitungUlang(T);
  mainkan(T, (a, b) => { const w = T.laga.find((x) => x.status === "siap"); if (w.jalur === "U" && w.babak === 2) return a === 1 || b !== 1 ? a < b : false; if (w.jalur === "GF" || w.jalur === "GF2") return a === 2 || b === 2 ? a === 2 : a < b; return a < b; });
  assert.equal(T.laga.find((x) => x.jalur === "GF2").status, "selesai"); assert.equal(juara(T)[0], 2);
});

test("koreksi skor di babak awal memperbaiki babak sesudahnya", () => {
  const T = { format: "se", laga: buatSE(ids(4), {}) }; hitungUlang(T); mainkan(T);
  const r1 = T.laga.find((x) => x.babak === 1 && [x.a, x.b].includes(1)); assert.equal(juara(T)[0], 1);
  hapusSkor(T, r1.id); terapkanSkor(T, r1.id, r1.a === 1 ? [0, 1] : [1, 0]);
  const fin = T.laga.at(-1); assert.equal(fin.status, "siap"); assert.ok(![fin.a, fin.b].includes(1));
});

test("round robin, grup, swiss, dan klasemen", () => {
  const T = { format: "rr", laga: buatRR(ids(5), { grup: 1 }) }; hitungUlang(T);
  assert.equal(T.laga.length, 10); const pasang = new Set(T.laga.map((x) => [x.a, x.b].sort().join(":"))); assert.equal(pasang.size, 10);
  mainkan(T); assert.deepEqual(klasemen(T, ids(5)).map((r) => r.id), [1, 2, 3, 4, 5]); assert.equal(klasemen(T, ids(5))[0].menang, 4);
  assert.deepEqual(bagiGrup(ids(8), 2), [[1, 4, 5, 8], [2, 3, 6, 7]]);
  const S = { format: "swiss", laga: [] }; for (let r = 1; r <= 3; r++) { S.laga.push(...rondeSwiss(S, ids(7), r, 1)); hitungUlang(S); mainkan(S); }
  const k = klasemen(S, ids(7)); assert.equal(k[0].id, 1); assert.equal(k[0].menang, 3);
  const temu = S.laga.filter((x) => x.status === "selesai").map((x) => [x.a, x.b].sort().join(":")); assert.equal(new Set(temu).size, temu.length, "swiss tidak boleh mempertemukan lawan yang sama");
  assert.equal(S.laga.filter((x) => x.status === "bye").length, 3); assert.equal(new Set(S.laga.filter((x) => x.status === "bye").map((x) => x.pemenang)).size, 3);
});

test("skor seri dan MCGG", () => {
  assert.equal(cekSkor(3, [2, 1]), null); assert.ok(cekSkor(3, [2, 2])); assert.ok(cekSkor(3, [3, 0])); assert.ok(cekSkor(1, [1, 1])); assert.ok(cekSkor(3, [2, -1]));
  assert.deepEqual(poinAliansi([1, 2, 3, 4]), [26, 10]); assert.equal(poinAliansi([1, 1, 2, 3]), null); assert.equal(poinAliansi([1, 2, 3, 9]), null);
  assert.deepEqual(skorAliansi(3, [[1, 2, 3, 4], [5, 6, 7, 8], [1, 3, 5, 7]]).skor, [2, 1]); assert.ok(skorAliansi(1, [[1, 3, 6, 8]]).galat);
  const F = { format: "ffa", aturan: { poin: [8, 7, 6, 5, 4, 3, 2, 1] }, laga: [] }, P = ids(12);
  for (let r = 1; r <= 2; r++) { const L = rondeFFA(F, P, r, 8); F.laga.push(...L); for (const x of L) Object.assign(x, { urut: [...x.isi].sort((a, b) => a - b), status: "selesai" }); }
  assert.equal(F.laga.filter((x) => x.babak === 1).length, 2); assert.ok(F.laga.every((x) => x.isi.length <= 8));
  const K = klasemenFFA(F, P); assert.equal(K[0].id, 1); assert.equal(K[0].main, 2);
});
