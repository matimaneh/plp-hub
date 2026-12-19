import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync } from "node:fs";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { segel } from "../../src/server/masuk.ts";
import { dataBaru } from "../../src/server/logika.ts";

test("real Worker checks access, shares upstream backoff and recovers with a complete snapshot", async () => {
  const origin = "https://hub.example.test";
  const secret = "local-fixture-session-secret-only-123456";
  let calls = 0;
  let down = true;
  const mf = new Miniflare(convertV4MiniflareOptions({
    name: "plp-hub-fixture",
    unsafeInspectDurableObjects: true,
    modulesRoot: "dist/server",
    modules: ["index.js", ...readdirSync("dist/server/assets").filter(name => name.endsWith(".js")).map(name => `assets/${name}`)]
      .map(path => ({ type: "ESModule" as const, path: `dist/server/${path}` })),
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    durableObjects: { HUB: { className: "Hub", useSQLite: true } },
    bindings: {
      MODE: "asli", GOOGLE_CLIENT_ID: "fixture", SESSION_SECRET: secret,
      SUPER_ADMIN_EMAILS: "admin@example.test", PLP_PLAYERS_URL: "https://feed.example.test/api/hub/members",
      PLP_PLAYERS_TOKEN: "fixture-token",
    },
    outboundService: async (req) => {
      calls++;
      assert.equal(req.headers.get("Authorization"), "Bearer fixture-token");
      if (down) return new Response("Unavailable", { status: 503 });
      const cursor = new URL(req.url).searchParams.get("cursor");
      return Response.json(cursor ? { data: [{ member_id: "b", nickname: "Fixture B", eligible: true }], next_cursor: null }
        : { data: [{ member_id: "a", nickname: "Fixture A", eligible: true }], next_cursor: "a" });
    },
  }));
  const cookie = async (email: string) => `__Host-plp=${await segel({ uid: email, nama: "Fixture", email, exp: Date.now() + 120_000 }, secret)}`;
  try {
    const admin = await cookie("admin@example.test"), member = await cookie("member@example.test");
    const get = (cookie?: string) => mf.dispatchFetch(`${origin}/api/plp-players`, { headers: cookie ? { Cookie: cookie } : {} });
    const preview = () => mf.dispatchFetch(`${origin}/api/plp-player-preview`, { method: "POST", headers: { Cookie: admin, Origin: origin } });
    assert.equal((await get()).status, 401);
    assert.equal((await get(member)).status, 403);
    assert.equal(calls, 0);
    const g = dataBaru(false, Date.now());
    g.users = {
      "pic@example.test": { nama: "Fixture PIC", sid: 1, admin: [] },
      "roster@example.test": { nama: "Fixture Roster", admin: ["turnamen"] },
      "caster@example.test": { nama: "Fixture Caster", admin: ["caster"] },
    };
    const store = await mf.unsafeGetDurableObjectStorage("plp-hub-fixture", "Hub", { name: "asli" });
    const { S, ...state } = g;
    const { players, squads, log, ...auction } = S;
    for (const [key, value] of Object.entries({ ...state, "S.lelang": auction, "S.pemain": players, "S.squad": squads, "S.log": log })) {
      await store.exec("INSERT INTO data (k, v) VALUES (?, ?)", key, JSON.stringify(value ?? null));
    }
    await mf.unsafeEvictDurableObject("plp-hub-fixture", "Hub", { name: "asli" });
    assert.equal((await get(await cookie("caster@example.test"))).status, 403);
    assert.equal(calls, 0);
    const failed = await Promise.all([get(admin), get(admin)]);
    assert.deepEqual(failed.map(r => r.status), [502, 502]);
    assert.equal(calls, 1);
    assert.equal((await preview()).status, 502);
    assert.equal(calls, 1, "preview must respect the same upstream backoff");
    down = false;
    await new Promise(resolve => setTimeout(resolve, 30_100));
    const ok = await get(admin);
    assert.equal(ok.status, 200);
    const json = await ok.json() as { players: unknown[]; syncedAt: number };
    assert.deepEqual(json.players, [{ nickname: "Fixture A" }, { nickname: "Fixture B" }]);
    assert.ok(json.syncedAt > 0);
    assert.equal(calls, 3);
    assert.equal((await get(admin)).status, 200);
    assert.equal((await get(await cookie("pic@example.test"))).status, 200);
    assert.equal((await get(await cookie("roster@example.test"))).status, 200);
    assert.equal(calls, 3, "fresh cache avoids upstream traffic");
  } finally {
    await mf.dispose();
  }
});
