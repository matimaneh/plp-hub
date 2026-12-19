export type PlpPlayer = {
  member_id: string;
  nickname: string;
  eligible: boolean;
  /** HMAC-SHA256 email (huruf kecil, tanpa spasi) dengan PLP_SHARED_SECRET, 64 huruf hex. Opsional. */
  email_hash?: string;
};

export async function readPlpPlayers(endpoint: string, token: string, request = fetch): Promise<PlpPlayer[]> {
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid PLP API URL");
  const players = new Map<string, PlpPlayer>();
  const cursors = new Set<string>();
  url.searchParams.set("limit", "200");
  url.searchParams.delete("cursor");

  const signal = AbortSignal.timeout(10000);
  for (let page = 0; page < 100; page++) {
    const response = await request(url.toString(), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      redirect: "manual",
      signal,
    });
    if (!response.ok || !response.headers.get("Content-Type")?.includes("application/json")) {
      throw new Error("Invalid PLP API response");
    }
    const body = await response.json() as { data?: unknown; next_cursor?: unknown } | null;
    if (!body || !Array.isArray(body.data) || body.data.length > 200) throw new Error("Invalid PLP player page");
    for (const row of body.data) {
      if (typeof row?.member_id !== "string" || !row.member_id.trim() ||
          typeof row.nickname !== "string" || !row.nickname.trim() ||
          typeof row.eligible !== "boolean" || players.has(row.member_id)) {
        throw new Error("Invalid or duplicate PLP player");
      }
      const eh = typeof row.email_hash === "string" && /^[a-f0-9]{64}$/.test(row.email_hash) ? row.email_hash : undefined;
      players.set(row.member_id, { member_id: row.member_id, nickname: row.nickname, eligible: row.eligible, ...(eh ? { email_hash: eh } : {}) });
    }

    const cursor = body.next_cursor;
    if (cursor === null) return [...players.values()];
    if (typeof cursor !== "string" || !cursor || cursors.has(cursor)) throw new Error("Invalid PLP cursor");
    cursors.add(cursor);
    url.searchParams.set("cursor", cursor);
  }
  throw new Error("PLP API page limit exceeded");
}

export function summarizePlpPlayers(players: PlpPlayer[], linkedMemberIds: ReadonlySet<string>) {
  const summary = { matched: 0, unmatched: 0, ineligible: 0, missingFromFeed: linkedMemberIds.size };
  for (const player of players) {
    if (linkedMemberIds.has(player.member_id)) {
      summary.matched++;
      summary.missingFromFeed--;
    } else summary.unmatched++;
    if (!player.eligible) summary.ineligible++;
  }
  return summary;
}
