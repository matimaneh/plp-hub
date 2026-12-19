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
