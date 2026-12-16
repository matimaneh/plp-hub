// @ts-nocheck
import assert from "node:assert/strict";
import { test } from "node:test";
import { bacaSegel, periksaToken, segel } from "../../src/server/masuk.ts";

const b = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url"), now = 1.8e12;
const buat = () => crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const tanda = async (k, isi, kep = { alg: "RS256", kid: "a" }) => { const t = `${b(kep)}.${b(isi)}`; return `${t}.${Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k.privateKey, new TextEncoder().encode(t))).toString("base64url")}`; };

test("hanya token Google yang sah diterima", async () => {
  const k = await buat(), lain = await buat(), jwk = await crypto.subtle.exportKey("jwk", k.publicKey), cari = async (kid) => (kid === "a" ? jwk : undefined);
  const isi = { iss: "https://accounts.google.com", aud: "klien", nonce: "n", sub: "7", email: "a@b.id", email_verified: true, name: "José", iat: now / 1000 - 5, exp: now / 1000 + 3600 }, cek = (t, n = "n") => periksaToken(t, "klien", n, now, cari);
  assert.equal((await cek(await tanda(k, isi))).name, "José");
  for (const u of [{ aud: "lain" }, { iss: "https://jahat.example" }, { nonce: "x" }, { nonce: undefined }, { exp: now / 1000 - 1 }, { exp: undefined }, { iat: now / 1000 + 900 }, { email_verified: false }, { email_verified: "true" }, { sub: undefined }]) assert.equal(await cek(await tanda(k, { ...isi, ...u })), null, JSON.stringify(u));
  assert.equal(await cek(await tanda(lain, isi)), null, "tanda tangan kunci lain");
  assert.equal(await cek(await tanda(k, isi, { alg: "RS256", kid: "b" })), null); assert.equal(await cek(await tanda(k, isi, { alg: "HS256", kid: "a" })), null); assert.equal(await cek(await tanda(k, isi, { alg: "none", kid: "a" })), null);
  const t = (await tanda(k, isi)).split("."); t[1] = b({ ...isi, email: "reza@b.id" }); assert.equal(await cek(t.join(".")), null, "isi diubah");
  for (const x of [null, "", "a.b", "a.b.c", "a.b.c.d"]) assert.equal(await cek(x), null); assert.equal(await cek(await tanda(k, { ...isi, nonce: "" }), ""), null);
});
test("sesi tidak bisa dipalsukan", async () => {
  const s = await segel({ uid: "1", exp: Date.now() + 1e5 }, "r".repeat(40)); assert.equal((await bacaSegel(s, "r".repeat(40))).uid, "1");
  assert.equal(await bacaSegel(s, "x".repeat(40)), null); assert.equal(await bacaSegel(`${b({ uid: "2", exp: 9e15 })}.${s.split(".")[1]}`, "r".repeat(40)), null); assert.equal(await bacaSegel(await segel({ exp: 1 }, "r".repeat(40)), "r".repeat(40)), null);
});
