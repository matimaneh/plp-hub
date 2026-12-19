import assert from "node:assert/strict";
import test from "node:test";
import { readPlpPlayers, summarizePlpPlayers } from "../../src/server/plp-players.ts";

const endpoint = "https://example.test/api/hub/members";
const player = { member_id: "member-1", nickname: "Nama Baru", eligible: false };
test("reads all pages and matches by member ID without returning private fields", async () => {
  const players = await readPlpPlayers(endpoint, "fixture", async (url, options) => {
    assert.equal(new Headers(options?.headers).get("Authorization"), "Bearer fixture");
    assert.equal(options?.redirect, "manual");
    const cursor = new URL(String(url)).searchParams.get("cursor");
    return cursor
      ? Response.json({ data: [{ ...player, member_id: "member-2", eligible: true }], next_cursor: null })
      : Response.json({ data: [{ ...player, email: "private@example.test" }], next_cursor: "next" });
  });
  assert.deepEqual(players[0], player);
  assert.deepEqual(summarizePlpPlayers(players, new Set(["member-1", "member-no-longer-in-feed"])), {
    matched: 1, unmatched: 1, ineligible: 1, missingFromFeed: 1,
  });
});

test("rejects HTML, missing eligibility, duplicate IDs and repeated cursors", async () => {
  await assert.rejects(readPlpPlayers(endpoint, "fixture", async () => new Response(null, { status: 302, headers: { Location: "https://other.example.test" } })));
  await assert.rejects(readPlpPlayers(endpoint, "fixture", async () => new Response("<html>")));
  for (const body of [
    { data: [{ ...player, eligible: undefined }], next_cursor: null },
    { data: [player, player], next_cursor: null },
    { data: [], next_cursor: "repeat" },
  ]) {
    await assert.rejects(readPlpPlayers(endpoint, "fixture", async () => Response.json(body)));
  }
});
