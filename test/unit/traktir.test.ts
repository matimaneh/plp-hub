// @ts-nocheck
import assert from "node:assert/strict";
import { test } from "node:test";
import { BAGIAN, dataBaru, perintah, rawat, Tolak, traktirMasuk } from "../../src/server/logika.ts";

const now = Date.parse("2027-01-30T13:00:00Z");
const k = (peran) => ({ kunci: `k-${peran}`, uid: peran, nama: peran, peran: [peran], pid: null, sid: null, demo: false, now });
const asli = () => { const g = dataBaru(false, now); rawat(g, now); return g; };

test("traktiran dari Sociabuzz tercatat tanpa email dan tidak dobel", () => {
  const g = asli();
  const x = { id: "sb-1", amount: 25000, supporter: "Pak Yusuf", email_supporter: "rahasia@contoh.com", message: "Buat kopi admin", created_at: "2027-01-30T12:00:00Z" };
  assert.equal(traktirMasuk(g, x, now), true);
  assert.equal(traktirMasuk(g, x, now), false, "pengiriman ulang tidak boleh dihitung dua kali");
  assert.equal(g.TK.list.length, 1);
  assert.ok(!JSON.stringify(g).includes("rahasia@contoh.com"), "email pentraktir tidak boleh disimpan");
  const t = BAGIAN.traktir(g, k("member"));
  assert.equal(t.list[0].nama, "Pak Yusuf"); assert.equal(t.list[0].nominal, 25000); assert.equal(t.bulan, undefined, "total terkumpul tidak ditampilkan");
});

test("traktiran anonim dan isi aneh", () => {
  const g = asli();
  traktirMasuk(g, { id: 7, amount: "10000", supporter: "Nama Asli", is_anonymous: true }, now);
  assert.equal(g.TK.list[0].nama, "Anonim");
  traktirMasuk(g, { id: "x2", amount: 5000, supporter: "  ", message: "<b>halo</b>\n\n" + "a".repeat(500) }, now);
  assert.equal(g.TK.list.find((t) => t.id === "x2").nama, "Anonim");
  assert.ok(g.TK.list.find((t) => t.id === "x2").pesan.length <= 140);
  for (const bad of [{}, { id: "a" }, { id: "a", amount: -5 }, { id: "a", amount: "abc" }, { id: "", amount: 100 }, { id: "a", amount: 1e12 }, null]) assert.throws(() => traktirMasuk(g, bad, now), Tolak);
});

test("hanya admin kabar yang bisa mengatur dan menyembunyikan", () => {
  const g = asli(); traktirMasuk(g, { id: "s1", amount: 1000, supporter: "A", message: "pesan kasar" }, now);
  for (const p of ["member", "pic", "caster", "merch"]) {
    assert.throws(() => perintah["traktir.atur"](g, k(p), { aktif: false, link: "", ajak: "x" }), Tolak);
    assert.throws(() => perintah["traktir.sembunyi"](g, k(p), { id: "s1" }), Tolak);
  }
  assert.throws(() => perintah["traktir.atur"](g, k("super"), { aktif: true, link: "https://contoh.com/tipu", ajak: "x" }), Tolak, "link selain Sociabuzz ditolak");
  perintah["traktir.sembunyi"](g, k("super"), { id: "s1" });
  assert.equal(BAGIAN.traktir(g, k("member")).list.length, 0, "yang disembunyikan tidak terlihat member");
  assert.equal(BAGIAN.traktir(g, k("super")).list.length, 1);
  perintah["traktir.atur"](g, k("super"), { aktif: false, link: "https://sociabuzz.com/pakloginpak/tribe", ajak: "Traktir dong" });
  assert.deepEqual(BAGIAN.traktir(g, k("member")), { aktif: false });
  assert.deepEqual(BAGIAN.traktir(g, { ...k("tayang"), peran: ["tayang"] }), { aktif: false });
});

test("impor riwayat: hanya admin, tidak dobel, isi dicek", () => {
  const g = asli(), t = Date.UTC(2026, 6, 14, 14, 41), rows = [{ nama: "Pak budi", t, nominal: 10000, pesan: "Semangat" }, { nama: "", t: t + 6e4, nominal: 5000, pesan: "" }];
  assert.throws(() => perintah["traktir.impor"](g, k("member"), { rows }), Tolak);
  perintah["traktir.impor"](g, k("super"), { rows });
  perintah["traktir.impor"](g, k("super"), { rows });
  assert.equal(g.TK.list.length, 2, "impor ulang tidak boleh dobel");
  assert.equal(g.TK.list.find((x) => x.nominal === 5000).nama, "Anonim");
  for (const bad of [[], Array(51).fill(rows[0]), [{ ...rows[0], t: "kemarin" }], [{ ...rows[0], nominal: 0 }], [{ ...rows[0], t: now + 9e9 }]]) assert.throws(() => perintah["traktir.impor"](g, k("super"), { rows: bad }), Tolak);
});
