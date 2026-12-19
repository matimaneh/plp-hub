// @ts-nocheck
import assert from "node:assert/strict";
import { test } from "node:test";
import { bacaKodeHubung, sidikEmail } from "../../src/server/hubung.ts";
import { BAGIAN, dataBaru, hubungkanAkun, poolGabung, rawat, Tolak } from "../../src/server/logika.ts";

const R = "rahasia-bersama-uji-0123456789abcdef", now = Date.now();
const b64 = (b) => Buffer.from(b).toString("base64url");
/** cara web lama membuat link Hubungkan ke PLP HUB */
const buatKode = async (isi, rahasia = R) => { const a = b64(JSON.stringify(isi)); const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(rahasia), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return `${a}.${b64(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`hubung:${a}`))))}`; };
const siap = () => { const g = dataBaru(true, now); g.demo = false; rawat(g, now); return g; };

test("sidik email tidak peka huruf besar dan spasi, dan berbeda per rahasia", async () => {
  assert.equal(await sidikEmail(R, " Reza@Contoh.ID "), await sidikEmail(R, "reza@contoh.id"));
  assert.notEqual(await sidikEmail(R, "reza@contoh.id"), await sidikEmail("rahasia-lain-0123456789abcdefghij", "reza@contoh.id"));
  assert.match(await sidikEmail(R, "a@b.c"), /^[a-f0-9]{64}$/);
});

test("akun HUB terhubung otomatis lewat email yang sama, lalu pendaftarannya ikut terhubung", async () => {
  const g = siap(), p = g.S.players.find((z) => z.status === "disetujui"); delete p.profil;
  poolGabung(g, [{ member_id: "501", nickname: "Siapa Saja", eligible: true, email_hash: await sidikEmail(R, "galon@contoh.id") }, { member_id: "502", nickname: p.nick, eligible: true }], now);
  g.MP.list[0].profil = { grup: "gold", sumbu: { farm: 90, dmg: 90, tf: 90, tahan: 90, obj: 90 } };
  g.users = { a: { pid: p.id, member_id: null, eh: await sidikEmail(R, "Galon@contoh.id") }, b: { pid: null, member_id: null, eh: await sidikEmail(R, "lain@contoh.id") } };
  rawat(g, now);
  assert.equal(g.users.a.member_id, "501"); assert.equal(p.member_id, "501"); assert.equal(p.profil.sumbu.farm, 90);
  assert.equal(g.users.b.member_id, null, "email lain tidak terhubung, walau nickname pemain sama dengan member 502");
  assert.equal(BAGIAN.umum(g, { kunci: "ua", uid: "a", nama: "a", peran: ["member"], demo: false, now }).akun.member.nick, "Siapa Saja");
});

test("email yang dipakai dua member tidak dihubungkan otomatis", async () => {
  const g = siap(), eh = await sidikEmail(R, "kembar@contoh.id");
  poolGabung(g, [{ member_id: "601", nickname: "A", eligible: true, email_hash: eh }, { member_id: "602", nickname: "B", eligible: true, email_hash: eh }], now);
  g.users = { a: { pid: null, member_id: null, eh } }; rawat(g, now);
  assert.equal(g.users.a.member_id, null);
});

test("link Hubungkan: sah sekali pakai, ditolak kalau dipalsukan, kedaluwarsa, atau dipakai ulang", async () => {
  const g = siap(); poolGabung(g, [{ member_id: "701", nickname: "Om Link", eligible: true }], now); g.users = { a: { pid: null, member_id: null }, b: { pid: null, member_id: null } };
  const kode = await buatKode({ mid: "701", exp: now + 600_000, n: "nonce-12345" });
  const x = await bacaKodeHubung(R, kode);
  assert.equal(hubungkanAkun(g, "a", x.mid, x.n, x.exp, now), "Om Link"); assert.equal(g.users.a.member_id, "701");
  assert.throws(() => hubungkanAkun(g, "a", x.mid, x.n, x.exp, now), Tolak, "dipakai ulang");
  const k2 = await bacaKodeHubung(R, await buatKode({ mid: "701", exp: now + 600_000, n: "nonce-lain-99" }));
  assert.throws(() => hubungkanAkun(g, "b", k2.mid, k2.n, k2.exp, now), Tolak, "member sudah dipakai akun lain");
  await assert.rejects(bacaKodeHubung(R, await buatKode({ mid: "701", exp: now + 600_000, n: "nonce-12345" }, "rahasia-palsu-0123456789abcdefgh")), Tolak);
  await assert.rejects(bacaKodeHubung(R, await buatKode({ mid: "701", exp: now + 3_600_000, n: "nonce-12345" })), Tolak, "masa berlaku terlalu panjang");
  const lama = await bacaKodeHubung(R, await buatKode({ mid: "701", exp: now - 1, n: "nonce-basi-1" }));
  assert.throws(() => hubungkanAkun(g, "b", lama.mid, lama.n, lama.exp, now), Tolak, "kedaluwarsa");
  await assert.rejects(bacaKodeHubung(R, "bukan.kode"), Tolak);
});
