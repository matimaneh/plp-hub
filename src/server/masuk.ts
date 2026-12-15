// Login Google dan sesi. Sesi adalah cookie bertanda tangan, jadi tidak perlu tabel sesi.
import type { Env } from "./env.ts";

const enc = new TextEncoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const buka64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const acak = (n = 32) => b64(crypto.getRandomValues(new Uint8Array(n)));
const kunci = (r: string) => crypto.subtle.importKey("raw", enc.encode(r), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export async function segel(isi: object, rahasia: string) {
  const b = b64(enc.encode(JSON.stringify(isi)));
  return `${b}.${b64(await crypto.subtle.sign("HMAC", await kunci(rahasia), enc.encode(b)))}`;
}
export async function bacaSegel<T>(s: string | undefined, rahasia: string): Promise<T | null> {
  try {
    const [b, t] = (s ?? "").split(".");
    if (!b || !t || !(await crypto.subtle.verify("HMAC", await kunci(rahasia), buka64(t), enc.encode(b)))) return null;
    const d = JSON.parse(new TextDecoder().decode(buka64(b)));
    return d.exp > Date.now() ? d : null;
  } catch { return null; }
}
export const kue = (req: Request, nama: string) => req.headers.get("Cookie")?.split(/;\s*/).find((c) => c.startsWith(`${nama}=`))?.slice(nama.length + 1);
const tulis = (nama: string, isi: string, detik: number) => `${nama}=${isi}; Path=/; Max-Age=${detik}; HttpOnly; Secure; SameSite=Lax`;

export type Sesi = { uid: string; nama: string; email: string; exp: number };
export const siap = (env: Env) => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && (env.SESSION_SECRET?.length ?? 0) >= 32);
export const sesi = async (req: Request, env: Env) => siap(env) ? bacaSegel<Sesi>(kue(req, "__Host-plp"), env.SESSION_SECRET as string) : null;

export async function rute(req: Request, env: Env, u: URL): Promise<Response | null> {
  const balik = `${u.origin}/api/masuk/google/selesai`;
  if (u.pathname === "/api/keluar" && req.method === "POST") return new Response(null, { status: 204, headers: { "Set-Cookie": tulis("__Host-plp", "", 0) } });
  if (!u.pathname.startsWith("/api/masuk/google")) return null;
  if (!siap(env)) return new Response("Login Google belum dikonfigurasi.", { status: 503 });
  const rahasia = env.SESSION_SECRET as string;
  if (u.pathname === "/api/masuk/google") {
    const state = acak(), ver = acak(48), g = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    g.search = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID as string, redirect_uri: balik, response_type: "code", scope: "openid email profile", state, code_challenge: b64(await crypto.subtle.digest("SHA-256", enc.encode(ver))), code_challenge_method: "S256", prompt: "select_account" }).toString();
    return new Response(null, { status: 302, headers: { Location: g.href, "Set-Cookie": tulis("__Host-plp-o", await segel({ state, ver, exp: Date.now() + 6e5 }, rahasia), 600) } });
  }
  if (u.pathname !== "/api/masuk/google/selesai") return null;
  const gagal = () => new Response(null, { status: 302, headers: { Location: "/?gagal=1", "Set-Cookie": tulis("__Host-plp-o", "", 0) } });
  const o = await bacaSegel<{ state: string; ver: string }>(kue(req, "__Host-plp-o"), rahasia), code = u.searchParams.get("code");
  if (!o || !code || o.state !== u.searchParams.get("state")) return gagal();
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID as string, client_secret: env.GOOGLE_CLIENT_SECRET as string, redirect_uri: balik, grant_type: "authorization_code", code_verifier: o.ver }) });
  if (!r.ok) return gagal();
  // token diterima langsung dari Google lewat HTTPS, jadi cukup diperiksa isinya
  const t = (await r.json()) as { id_token?: string }, d = klaim(t.id_token);
  if (!d || !["https://accounts.google.com", "accounts.google.com"].includes(d.iss) || d.aud !== env.GOOGLE_CLIENT_ID || d.exp * 1000 < Date.now() || d.email_verified !== true) return gagal();
  const s: Sesi = { uid: `g${d.sub}`, nama: String(d.name ?? d.email).slice(0, 40), email: d.email, exp: Date.now() + 30 * 864e5 };
  const h = new Headers({ Location: "/" });
  h.append("Set-Cookie", tulis("__Host-plp", await segel(s, rahasia), 30 * 86400));
  h.append("Set-Cookie", tulis("__Host-plp-o", "", 0));
  return new Response(null, { status: 302, headers: h });
}
function klaim(t?: string) { try { return JSON.parse(new TextDecoder().decode(buka64((t as string).split(".")[1]))); } catch { return null; } }
