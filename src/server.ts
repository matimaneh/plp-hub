import handler from "@tanstack/react-start/server-entry";
import type { Env } from "./server/env.ts";
import { bacaSegel, rute, sesi, siap } from "./server/masuk.ts";

export { Hub } from "./server/hub.ts";

const AMAN: Record<string, string> = {
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "DENY",
  "Strict-Transport-Security": "max-age=31536000", "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

async function api(req: Request, env: Env, u: URL): Promise<Response> {
  const asli = env.MODE === "asli";
  // webhook Sociabuzz datang dari server mereka, tanpa login dan tanpa Origin, jadi diperiksa lewat token rahasia
  if (u.pathname === "/api/traktir/sociabuzz") return sociabuzz(req, env, asli);
  // permintaan dari situs lain ditolak
  const asal = req.headers.get("Origin");
  if ((req.method !== "GET" || u.pathname === "/api/ws") && asal !== u.origin) return new Response("Asal tidak diizinkan", { status: 403 });
  const m = await rute(req, env, u);
  if (m) return m;
  const s = asli ? await sesi(req, env) : null;
  // kunci publik notifikasi HP: aman dibagikan, dipakai browser untuk berlangganan
  // gambar notifikasi HP: dibuka oleh HP tanpa sesi login, hanya gambar yang memang dipasang di notifikasi
  const gm = /^\/api\/notif\/gambar\/([a-f0-9-]{36})$/.exec(u.pathname);
  if (gm && req.method === "GET") {
    if (!asli) return new Response("Tidak ditemukan", { status: 404 });
    const h = new Headers({ "X-Orang": encodeURIComponent(JSON.stringify({ uid: "notif-gambar", nama: "Notifikasi", email: "", demo: false, sistem: true })) });
    return env.HUB.get(env.HUB.idFromName("asli")).fetch(new Request(`https://hub/notif-gambar/${gm[1]}`, { headers: h }));
  }
  if (u.pathname === "/api/notif/kunci") return Response.json({ kunci: asli ? (env.VAPID_PUBLIC_KEY ?? null) : null }, { headers: { "Cache-Control": "no-store" } });
  if (u.pathname === "/api/status") return Response.json({ mode: asli ? "asli" : "demo", masuk: !asli || !!s, siap: !asli || siap(env) }, { headers: { "Cache-Control": "no-store" } });
  let ruang = "asli", orang: object | null = s && { uid: s.uid, nama: s.nama, email: s.email, demo: false };
  // layar tayangan OBS tidak login; aksesnya diperiksa lewat token tayangan di dalam ruang data
  const tayang = u.searchParams.get("tayang");
  if (tayang && !/^[a-f0-9]{36}$/.test(tayang)) return new Response("Link tayangan tidak valid", { status: 400 });
  // ruang latihan: data contoh di aplikasi asli, hanya lewat link bertanda tangan dari admin
  const lat = asli ? u.searchParams.get("latihan") : null;
  if (lat && u.pathname !== "/api/status") {
    if (!s && !tayang) return new Response("Belum masuk", { status: 401 });
    const x = lat.length < 400 ? await bacaSegel<{ r: string; jenis: string }>(lat, env.SESSION_SECRET as string) : null;
    if (!x || x.jenis !== "latihan" || typeof x.r !== "string" || !/^[a-z0-9]{10,32}$/.test(x.r)) return new Response("Link latihan tidak valid atau sudah kedaluwarsa", { status: 400 });
    ruang = `latihan:${x.r}`;
    orang = s && !tayang ? { uid: s.uid, nama: s.nama, email: s.email, demo: true, latihan: true, peran: u.searchParams.get("peran") ?? "member", me: Number(u.searchParams.get("me")) || 1 } : { uid: "tayang", nama: "Tayangan", email: "", demo: true, tayang };
  }
  if (tayang && asli && !lat) orang = { uid: "tayang", nama: "Tayangan", email: "", demo: false, tayang };
  if (!asli) {
    ruang = u.searchParams.get("ruang") ?? "";
    if (!/^[a-z0-9]{6,32}$/.test(ruang)) return new Response("Ruang demo tidak valid", { status: 400 });
    orang = tayang ? { uid: "tayang", nama: "Tayangan", email: "", demo: true, tayang } : { uid: crypto.randomUUID(), nama: "Demo", email: "", demo: true, peran: u.searchParams.get("peran") ?? "member", me: Number(u.searchParams.get("me")) || 1 };
  }
  if (!orang) return new Response("Belum masuk", { status: 401 });
  const tuju = ["/api/ws", "/api/berkas", "/api/cadangan", "/api/plp-player-preview", "/api/plp-players"].includes(u.pathname) || /^\/api\/berkas\/[a-f0-9-]{36}$/.test(u.pathname);
  if (!tuju) return new Response("Tidak ditemukan", { status: 404 });
  const h = new Headers(req.headers);
  h.set("X-Orang", encodeURIComponent(JSON.stringify(orang)));
  const t = new URL(u); t.pathname = u.pathname.slice(4);
  return env.HUB.get(env.HUB.idFromName(asli ? ruang : `demo:${ruang}`)).fetch(new Request(t, new Request(req, { headers: h })));
}

const samaRahasia = async (a: string, b: string) => {
  const e = new TextEncoder(), [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", e.encode(a)), crypto.subtle.digest("SHA-256", e.encode(b))]);
  return (crypto.subtle as SubtleCrypto & { timingSafeEqual(a: ArrayBuffer, b: ArrayBuffer): boolean }).timingSafeEqual(x, y);
};
async function sociabuzz(req: Request, env: Env, asli: boolean): Promise<Response> {
  const nc = { "Cache-Control": "no-store" };
  if (req.method !== "POST") return new Response("Gunakan POST", { status: 405, headers: nc });
  if (!asli) return new Response("Hanya untuk aplikasi asli", { status: 404, headers: nc });
  if (!env.SOCIABUZZ_TOKEN) return new Response("Webhook belum dikonfigurasi", { status: 503, headers: nc });
  const tk = req.headers.get("sb-webhook-token") ?? "";
  if (!tk || tk.length > 200 || !(await samaRahasia(tk, env.SOCIABUZZ_TOKEN))) return new Response("Token tidak valid", { status: 401, headers: nc });
  if (Number(req.headers.get("Content-Length") ?? 0) > 16_000) return new Response("Terlalu besar", { status: 413, headers: nc });
  const isi = await req.text();
  if (isi.length > 16_000) return new Response("Terlalu besar", { status: 413, headers: nc });
  let x: unknown; try { x = JSON.parse(isi); } catch { return new Response("Isi bukan JSON", { status: 400, headers: nc }); }
  const h = new Headers({ "Content-Type": "application/json", "X-Orang": encodeURIComponent(JSON.stringify({ uid: "sociabuzz", nama: "Sociabuzz", email: "", demo: false, sistem: true })) });
  return env.HUB.get(env.HUB.idFromName("asli")).fetch(new Request("https://hub/traktir-masuk", { method: "POST", headers: h, body: JSON.stringify(x) }));
}

export default {
  /** jadwal otomatis: tarik member terverifikasi dari web lama setiap 30 menit */
  async scheduled(_c: ScheduledController, env: Env, ctx: ExecutionContext) {
    if (env.MODE !== "asli" || !env.PLP_PLAYERS_URL || !env.PLP_PLAYERS_TOKEN) return;
    const h = new Headers({ "X-Orang": encodeURIComponent(JSON.stringify({ uid: "pool-sinkron", nama: "Jadwal", email: "", demo: false, sistem: true })) });
    ctx.waitUntil(env.HUB.get(env.HUB.idFromName("asli")).fetch(new Request("https://hub/pool-sinkron", { method: "POST", headers: h })).then(async (r) => { if (!r.ok) console.error("sinkron member terjadwal gagal", r.status, (await r.text()).slice(0, 200)); }));
  },
  async fetch(req: Request, env: Env): Promise<Response> {
    const u = new URL(req.url);
    const r = u.pathname.startsWith("/api/") ? await api(req, env, u) : await (handler as { fetch(r: Request): Promise<Response> }).fetch(req);
    if (r.status === 101) return r;
    const x = new Response(r.body, r);
    for (const [k, v] of Object.entries(AMAN)) if (!x.headers.has(k)) x.headers.set(k, v);
    return x;
  },
};
