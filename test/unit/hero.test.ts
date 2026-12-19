// @ts-nocheck
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("data hero MLBB lengkap dan semua gambarnya ada", () => {
  const d = JSON.parse(readFileSync(new URL("../../src/shared/hero-mlbb.json", import.meta.url), "utf8"));
  assert.ok(d.hero.length >= 130, "jumlah hero");
  assert.equal(new Set(d.hero.map((h) => h.nama)).size, d.hero.length, "nama unik");
  for (const h of d.hero) {
    assert.ok(h.role.length && h.lane.length, `${h.nama}: role dan lane`);
    assert.ok(existsSync(new URL(`../../public${h.gambar}`, import.meta.url)), `${h.nama}: gambar`);
  }
});

test("nama hero dicocokkan tanpa peduli huruf dan tanda baca", async () => {
  const { cariHero, rapikanHero } = await import("../../src/shared/hero.js");
  assert.equal(cariHero("yu zhong")?.nama, "Yu Zhong");
  assert.equal(rapikanHero(" xborg "), "X.Borg");
  assert.equal(rapikanHero("Hero Baru"), "Hero Baru");
  assert.equal(cariHero(""), undefined);
});

test("data counter dan build memakai nama hero yang sama dengan daftar hero", () => {
  const baca = (f) => JSON.parse(readFileSync(new URL(`../../src/shared/${f}`, import.meta.url), "utf8"));
  const nama = new Set(baca("hero-mlbb.json").hero.map((h) => h.nama)), detail = baca("hero-detail.json").hero;
  assert.deepEqual(Object.keys(detail).sort(), [...nama].sort(), "semua hero ada");
  for (const [n, d] of Object.entries(detail)) {
    for (const k of ["counter", "kuat_melawan", "sinergi"]) for (const x of d[k]) assert.ok(nama.has(x.nama), `${n}.${k}: ${x.nama}`);
    if (d.build) assert.ok(d.build.item.length > 0, `${n}: item build`);
  }
});
