// Pengiriman push ke HP member. Dijalankan di latar setelah notifikasi dibuat.
import { buildPushPayload } from "@block65/webcrypto-web-push";
import type { Env } from "./env.ts";
import type { Data } from "./logika.ts";
import { penerima } from "./notif.ts";

// biome-ignore lint/suspicious/noExplicitAny: data dinamis
type Apa = any;

/** kirim push untuk notifikasi di antrean. Mengembalikan alamat langganan yang sudah tidak berlaku */
export async function kirimPush(g: Data, antrean: number[], env: Env): Promise<string[]> {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || g.demo) { if (!g.demo) console.error("push: kunci VAPID belum lengkap"); return []; }
  const vapid = { subject: "https://plp-hub.pakloginpak.workers.dev", publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
  const kerja: Promise<void>[] = [], mati: string[] = [], hasil: number[] = [];
  // per pengguna cukup satu push per gelombang: kalau banyak, digabung jadi ringkasan
  const perOrang = new Map<string, Apa[]>();
  for (const id of antrean) {
    const n = g.NT.find((z: Apa) => z.id === id); if (!n) continue;
    for (const uid of penerima(g, n)) { const L = perOrang.get(uid) ?? []; L.push(n); perOrang.set(uid, L); }
  }
  for (const [uid, L] of perOrang) {
    const n = L[0], data = L.length === 1 ? { judul: n.judul, isi: n.isi, hal: n.hal, tag: n.gabung || `n${n.id}`, ...(n.gambar ? { gambar: `/api/notif/gambar/${n.gambar}` } : {}) } : { judul: `${L.length} kabar baru di PLP HUB`, isi: L.slice(0, 3).map((x) => x.judul).join(" · "), hal: "notif", tag: "ringkas" };
    for (const sub of g.LG?.[uid] ?? []) {
      kerja.push((async () => {
        try {
          const p = await buildPushPayload({ data: JSON.stringify(data), options: { ttl: 6 * 3600, urgency: n.kat === "penting" ? "high" : "normal", topic: data.tag.slice(0, 32) } }, { endpoint: sub.endpoint, expirationTime: null, keys: sub.keys }, vapid);
          const r = await fetch(sub.endpoint, p as RequestInit);
          hasil.push(r.status);
          if (r.status === 404 || r.status === 410) mati.push(sub.endpoint);
          else if (!r.ok) console.error("push ditolak", r.status, new URL(sub.endpoint).hostname, (await r.text()).slice(0, 200));
        } catch (e) { console.error("push gagal", e instanceof Error ? e.message : "?"); }
      })());
    }
  }
  await Promise.all(kerja);
  console.log("push", JSON.stringify({ notif: antrean.length, orang: perOrang.size, hp: kerja.length, hasil }));
  return mati;
}
