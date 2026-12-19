// Hubungan akun PLP HUB dengan member web lama. Memakai satu rahasia bersama (PLP_SHARED_SECRET).
// Sidik email : hex(HMAC-SHA256(rahasia, "email:" + email huruf kecil tanpa spasi))
// Kode link   : base64url(JSON {mid, exp, n}) + "." + base64url(HMAC-SHA256(rahasia, "hubung:" + bagian pertama))
import { Tolak } from "./logika.ts";

const enc = new TextEncoder();
const kunci = (rahasia: string) => crypto.subtle.importKey("raw", enc.encode(rahasia), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const tanda = async (rahasia: string, isi: string) => new Uint8Array(await crypto.subtle.sign("HMAC", await kunci(rahasia), enc.encode(isi)));
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
const dariB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

/** perbandingan waktu tetap, supaya tanda tangan tidak bisa ditebak dari lama respons */
const samaPersis = (a: Uint8Array, b: Uint8Array) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
export const rapikanEmail = (e: string) => e.trim().toLowerCase();
export const sidikEmail = async (rahasia: string, email: string) => hex(await tanda(rahasia, `email:${rapikanEmail(email)}`));

/** periksa kode dari tombol Hubungkan di web lama. Berlaku paling lama 15 menit. */
export async function bacaKodeHubung(rahasia: string, kode: string) {
  const m = /^([A-Za-z0-9_-]{10,600})\.([A-Za-z0-9_-]{43})$/.exec(kode); if (!m) throw new Tolak("Link tidak valid.");
  const harus = await tanda(rahasia, `hubung:${m[1]}`), ada = dariB64(m[2]);
  if (!samaPersis(ada, harus)) throw new Tolak("Link tidak valid.");
  let x: { mid?: unknown; exp?: unknown; n?: unknown };
  try { x = JSON.parse(new TextDecoder().decode(dariB64(m[1]))); } catch { throw new Tolak("Link tidak valid."); }
  const mid = typeof x.mid === "string" ? x.mid.trim() : "", exp = Number(x.exp), n = typeof x.n === "string" ? x.n : "";
  if (!mid || mid.length > 64 || !Number.isFinite(exp) || n.length < 8 || n.length > 64) throw new Tolak("Link tidak valid.");
  if (exp > Date.now() + 15 * 60_000) throw new Tolak("Link tidak valid.");
  return { mid, exp, n };
}
