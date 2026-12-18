// Login Google dan sesi. Sesi adalah cookie bertanda tangan, jadi tidak perlu tabel sesi.
// Yang dipakai hanya ID token (OpenID Connect), jadi tidak ada client secret yang harus disimpan:
// keaslian token dibuktikan lewat tanda tangan Google, dan nonce mengikatnya ke browser yang memulai login.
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
export const siap = (env: Env) => !!(env.GOOGLE_CLIENT_ID && (env.SESSION_SECRET?.length ?? 0) >= 32);
export const sesi = async (req: Request, env: Env) => {
  const x = siap(env) ? await bacaSegel<Sesi & { jenis?: string }>(kue(req, "__Host-plp"), env.SESSION_SECRET as string) : null;
  // nilai bertanda tangan lain (misalnya link latihan) tidak boleh dipakai sebagai sesi
  return x && !x.jenis && typeof x.uid === "string" && typeof x.email === "string" ? x : null;
};

export async function rute(req: Request, env: Env, u: URL): Promise<Response | null> {
  const balik = `${u.origin}/api/masuk/google/selesai`;
  if (u.pathname === "/api/keluar" && req.method === "POST") return new Response(null, { status: 204, headers: { "Set-Cookie": tulis("__Host-plp", "", 0) } });
  if (!u.pathname.startsWith("/api/masuk/google")) return null;
  if (!siap(env)) return new Response("Login Google belum dikonfigurasi.", { status: 503 });
  const rahasia = env.SESSION_SECRET as string;
  if (u.pathname === "/api/masuk/google") {
    const state = acak(), nonce = acak(), g = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    g.search = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID as string, redirect_uri: balik, response_type: "id_token", scope: "openid email profile", state, nonce, prompt: "select_account" }).toString();
    return new Response(null, { status: 302, headers: { Location: g.href, "Cache-Control": "no-store", "Set-Cookie": tulis("__Host-plp-o", await segel({ state, nonce, exp: Date.now() + 6e5 }, rahasia), 600) } });
  }
  if (u.pathname !== "/api/masuk/google/selesai") return null;
  // Google mengirim token di belakang tanda #, yang tidak pernah sampai ke server. Halaman kecil ini meneruskannya.
  if (req.method === "GET") return new Response(HALAMAN, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  if (req.method !== "POST") return new Response("Tidak diizinkan", { status: 405 });
  const gagal = () => Response.json({ ok: false }, { status: 400, headers: { "Cache-Control": "no-store", "Set-Cookie": tulis("__Host-plp-o", "", 0) } });
  const badan = await req.text();
  if (badan.length > 8000) return gagal();
  const q = new URLSearchParams(badan), o = await bacaSegel<{ state: string; nonce: string }>(kue(req, "__Host-plp-o"), rahasia);
  if (!o || !o.state || o.state !== q.get("state")) return gagal();
  const d = await periksaToken(q.get("id_token"), env.GOOGLE_CLIENT_ID as string, o.nonce, Date.now(), kunciGoogle);
  if (!d) return gagal();
  const s: Sesi = { uid: `g${d.sub}`, nama: String(d.name ?? d.email).slice(0, 40), email: d.email, exp: Date.now() + 30 * 864e5 };
  const h = new Headers({ "Cache-Control": "no-store" });
  h.append("Set-Cookie", tulis("__Host-plp", await segel(s, rahasia), 30 * 86400));
  h.append("Set-Cookie", tulis("__Host-plp-o", "", 0));
  return Response.json({ ok: true }, { headers: h });
}

const HALAMAN = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PLP HUB</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;background:#faf8f4;color:#0b1c38;font:17px system-ui,sans-serif}</style></head><body><p>Memeriksa login</p><script>const t=location.hash.slice(1);history.replaceState(null,"",location.pathname);fetch(location.pathname,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:t}).then(r=>location.replace(r.ok?"/":"/?gagal=1"),()=>location.replace("/?gagal=1"))</script></body></html>`;

type Kunci = JsonWebKey & { kid?: string };
type Klaim = { sub: string; email: string; name?: string };
let simpanan: { t: number; k: Kunci[] } | null = null;
/** Kunci publik Google, disimpan satu jam. Kalau ada kunci baru yang belum dikenal, diambil ulang paling sering semenit sekali. */
async function kunciGoogle(kid: string): Promise<Kunci | undefined> {
  const umur = simpanan ? Date.now() - simpanan.t : Number.POSITIVE_INFINITY;
  if (umur > 36e5 || (umur > 6e4 && !simpanan?.k.some((x) => x.kid === kid))) {
    const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
    if (r.ok) simpanan = { t: Date.now(), k: ((await r.json()) as { keys: Kunci[] }).keys };
  }
  return simpanan?.k.find((x) => x.kid === kid);
}
export async function periksaToken(t: string | null, klien: string, nonce: string, now: number, cari: (kid: string) => Promise<Kunci | undefined>): Promise<Klaim | null> {
  try {
    const [a, b, c, sisa] = (t ?? "").split(".");
    if (!a || !b || !c || sisa !== undefined || !nonce) return null;
    const baca = (x: string) => JSON.parse(new TextDecoder().decode(buka64(x))), kep = baca(a);
    if (kep.alg !== "RS256" || typeof kep.kid !== "string") return null;
    const k = await cari(kep.kid);
    if (!k || k.kty !== "RSA") return null;
    const pub = await crypto.subtle.importKey("jwk", { kty: k.kty, n: k.n, e: k.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pub, buka64(c), enc.encode(`${a}.${b}`)))) return null;
    const d = baca(b);
    if (!["https://accounts.google.com", "accounts.google.com"].includes(d.iss) || d.aud !== klien || d.nonce !== nonce || !(d.exp * 1000 > now) || d.iat * 1000 > now + 3e5) return null;
    return d.email_verified === true && typeof d.sub === "string" && typeof d.email === "string" ? d : null;
  } catch { return null; }
}
