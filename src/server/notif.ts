// Notifikasi: riwayat di panel lonceng, plus antrean push ke HP. Data langganan push tidak pernah dikirim ke klien.
import type { Data, Konteks } from "./logika.ts";

// biome-ignore lint/suspicious/noExplicitAny: data dinamis
type Apa = any;

/** kategori yang bisa diatur member. "penting" selalu dikirim dan tidak bisa dimatikan */
export const KATEGORI: [string, string, boolean][] = [["auction", "Auction", true], ["turnamen", "Turnamen", true], ["kabar", "Kabar PLP", true], ["merch", "Merch", false]];
export const KAT_SEMUA = ["penting", ...KATEGORI.map((x) => x[0])];
/** sasaran: semua, sejumlah pemain (pid), squad (sid), pengguna (uid), atau peran */
export type Sasaran = { semua?: boolean; pid?: number[]; sid?: number[]; uid?: string[]; peran?: string[] };
export type Kabar = { kat: string; judul: string; isi: string; hal?: string; ke: Sasaran; gabung?: string; oleh?: string; gambar?: string };
export const ID_BERKAS = /^[a-f0-9-]{36}$/;

const MAKS = 300;
const rapi = (s: Apa, n: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export function siapNotif(g: Data) {
  g.NT ??= []; g.NTn ??= 0; g.NB ??= {}; g.NP ??= {}; g.LG ??= {}; g.NQ ??= []; g.NH ??= {};
}

/** buat notifikasi baru. gabung = kunci untuk mengganti notifikasi sejenis yang belum dibaca (misalnya bid dilewati) */
export function kabari(g: Data, x: Kabar, now: number) {
  siapNotif(g);
  const n = { id: ++g.NTn, t: now, kat: KAT_SEMUA.includes(x.kat) ? x.kat : "kabar", judul: rapi(x.judul, 80), isi: rapi(x.isi, 240), hal: x.hal ? rapi(x.hal, 20) : "", ke: x.ke, gabung: x.gabung ?? "", oleh: x.oleh ?? "", gambar: x.gambar && ID_BERKAS.test(x.gambar) ? x.gambar : "" };
  if (n.gabung) g.NT = g.NT.filter((z: Apa) => !(z.gabung === n.gabung && JSON.stringify(z.ke) === JSON.stringify(n.ke)));
  g.NT.unshift(n); if (g.NT.length > MAKS) g.NT.length = MAKS;
  if (!g.demo) g.NQ.push(n.id);
  return n;
}

/** apakah notifikasi ini ditujukan ke orang dalam konteks k */
export const untuk = (_g: Data, n: Apa, k: Konteks) => {
  const ke: Sasaran = n.ke ?? {};
  if (ke.semua) return true;
  if (ke.uid?.includes(k.uid)) return true;
  if (k.pid != null && ke.pid?.includes(k.pid)) return true;
  if (k.sid != null && ke.sid?.includes(k.sid)) return true;
  if (ke.peran?.some((p) => k.peran.includes(p))) return true;
  return false;
};

/** daftar pengguna penerima push untuk satu notifikasi, sudah disaring pengaturan kategori */
export function penerima(g: Data, n: Apa): string[] {
  const ke: Sasaran = n.ke ?? {}, U = g.users ?? {}, out = new Set<string>();
  for (const [uid, u] of Object.entries(U) as [string, Apa][]) {
    // peran admin disimpan di u.admin; Pengurus Utama dari daftar email, jadi ikut dicatat saat berlangganan
    const peran = [...(u.admin ?? []), ...(u.sid != null ? ["pic"] : []), ...(g.LG?.[uid] ?? []).flatMap((x: Apa) => x.peran ?? []), "member"];
    if (ke.semua || ke.uid?.includes(uid) || (u.pid != null && ke.pid?.includes(u.pid)) || (u.sid != null && ke.sid?.includes(u.sid)) || ke.peran?.some((p) => peran.includes(p))) out.add(uid);
  }
  for (const sid of ke.sid ?? []) { const q = g.S.squads.find((s: Apa) => s.id === sid); if (q?.uid) out.add(q.uid); }
  return [...out].filter((uid) => n.kat === "penting" || prefDari(g, uid)[n.kat] !== false);
}

export const prefDari = (g: Data, uid: string) => ({ ...Object.fromEntries(KATEGORI.map(([k, , v]) => [k, v])), ...(g.NP?.[uid] ?? {}) });

/** penyedia push resmi saja, supaya server tidak bisa disuruh mengirim ke alamat sembarang */
const PENYEDIA = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^(web|api)\.push\.apple\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/, /^push\.services\.mozilla\.com$/];
export const endpointSah = (e: Apa) => {
  if (typeof e !== "string" || e.length > 1000) return false;
  try { const u = new URL(e); return u.protocol === "https:" && PENYEDIA.some((r) => r.test(u.hostname)); } catch { return false; }
};

export const BAGIAN_NOTIF = (g: Data, k: Konteks) => {
  siapNotif(g);
  const kunci = k.demo ? k.kunci : k.uid, baca = g.NB[kunci] ?? 0, H = g.NH[kunci] ?? { t: 0, id: [] };
  const L = g.NT.filter((n: Apa) => n.t > H.t && !H.id.includes(n.id) && untuk(g, n, k)).slice(0, 60);
  return {
    list: L.map((n: Apa) => ({ id: n.id, t: n.t, kat: n.kat, judul: n.judul, isi: n.isi, hal: n.hal, oleh: n.oleh, gambar: n.gambar || undefined })),
    baru: L.filter((n: Apa) => n.t > baca).length,
    dibaca: baca,
    pref: prefDari(g, kunci),
    langganan: (g.LG[k.uid] ?? []).length,
  };
};
