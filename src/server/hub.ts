import { readPlpPlayers, summarizePlpPlayers } from "./plp-players.ts";
import { DurableObject } from "cloudflare:workers";
import { Auction as A } from "../shared/engine.js";
import { BAGIAN, bisa, type Data, dataBaru, hubungkanAkun, type Konteks, perintah, poolGabung, rawat, Tolak, tautOtomatis, traktirMasuk } from "./logika.ts";
import { bacaKodeHubung, sidikEmail } from "./hubung.ts";
import type { Env } from "./env.ts";
import { kirimPush } from "./push.ts";
import { segel } from "./masuk.ts";

// biome-ignore lint/suspicious/noExplicitAny: isi pesan diperiksa oleh tiap perintah
type Apa = any;
type Orang = { uid: string; nama: string; email: string; demo: boolean; latihan?: boolean; tayang?: string; peran?: string; me?: number; sistem?: boolean };
type Simpanan = { orang: Orang };

const MAKS_PESAN = 16_000;
const MAKS_GAMBAR = 900_000;
const HARI = 864e5;
const bagianS = { lelang: (S: Apa) => ({ ...S, players: undefined, squads: undefined, log: undefined }), pemain: (S: Apa) => S.players, squad: (S: Apa) => S.squads, log: (S: Apa) => S.log } as const;

/** Satu objek memegang satu ruang data: "asli" untuk komunitas, atau satu ruang demo. */
export class Hub extends DurableObject<Env> {
  private g!: Data;
  private tersimpan = new Map<string, string>();
  private terkirim = new WeakMap<WebSocket, Map<string, string>>();
  private retryPlpPlayersAfter = 0;
  private refreshPlpPlayers?: Promise<{ players: Awaited<ReturnType<typeof readPlpPlayers>>; syncedAt: number }>;
  private laju = new Map<string, { t: number; n: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const sql = ctx.storage.sql;
      sql.exec("CREATE TABLE IF NOT EXISTS data (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
      sql.exec("CREATE TABLE IF NOT EXISTS berkas (id TEXT PRIMARY KEY, jenis TEXT NOT NULL, kunci TEXT NOT NULL, tipe TEXT NOT NULL, isi BLOB NOT NULL, t INTEGER NOT NULL)");
      const rows = sql.exec("SELECT k, v FROM data").toArray() as { k: string; v: string }[];
      if (rows.some((r) => r.k === "dihapus")) { this.dihapus = true; return; }
      if (rows.length) {
        const d: Data = {};
        for (const r of rows) { d[r.k] = JSON.parse(r.v); this.tersimpan.set(r.k, r.v); }
        this.g = { ...d, S: { ...d["S.lelang"], players: d["S.pemain"], squads: d["S.squad"], log: d["S.log"] } };
        for (const k of Object.keys(bagianS)) delete this.g[`S.${k}`];
        this.pulih(Date.now());
        rawat(this.g, Date.now());
      }
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  /** Kalau server sempat mati saat lelang berjalan, lelang dijeda supaya tidak ada pemain terjual tanpa diketahui. */
  private pulih(now: number) {
    const S = this.g.S;
    // sambungan tetap ada saat server hanya tertidur, dan hilang semua saat server benar-benar mati
    const putus = !this.ctx.getWebSockets().length;
    if (S.status === "jalan" && (putus || now > S.at + S.lot.left * 1000 + 3000)) {
      S.status = "jeda"; S.lot.left = Math.max(S.lot.left, 10); S.at = now; this.g.robot.on = false;
      A.note(S, "Sistem", "Koneksi server sempat terputus, lelang dijeda");
    }
  }
  private mulai(demo: boolean) { if (!this.g) { this.g = dataBaru(demo, Date.now()); this.g.demo = demo; if (demo) this.g.NQ = []; rawat(this.g, Date.now()); this.simpan(); } }

  private async antarPush() {
    const Q: number[] = this.g.NQ.splice(0); this.simpan(["NQ"]);
    const mati = await kirimPush(this.g, Q, this.env);
    if (mati.length) { for (const [u, L] of Object.entries(this.g.LG) as [string, Apa[]][]) this.g.LG[u] = L.filter((x) => !mati.includes(x.endpoint)); this.simpan(["LG"]); }
  }
  private simpan(hanya?: string[]) {
    const { S, ...lain } = this.g, isi: Record<string, Apa> = { ...lain };
    for (const [k, f] of Object.entries(bagianS)) isi[`S.${k}`] = f(S);
    this.ctx.storage.transactionSync(() => {
      for (const k of hanya ?? Object.keys(isi)) {
        const v = JSON.stringify(isi[k] ?? null);
        if (this.tersimpan.get(k) === v) continue;
        this.ctx.storage.sql.exec("INSERT INTO data (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", k, v);
        this.tersimpan.set(k, v);
      }
    });
  }

  private konteks(o: Orang): Konteks {
    const now = Date.now();
    // layar tayangan OBS: hanya menonton, tanpa data pribadi dan tanpa izin apa pun
    if (o.tayang) return { uid: "tayang", kunci: "tayang", nama: "Tayangan", peran: ["tayang"], pid: null, sid: null, demo: o.demo, now };
    if (o.demo) {
      const pic = o.peran === "pic", q = pic ? A.sq(this.g.S, o.me) : null;
      return { uid: o.uid, kunci: pic ? `s${o.me}` : o.peran === "member" ? "p1" : `demo-${o.peran}`, nama: pic && q ? `PIC ${q.name}` : ({ super: "Pengurus Utama", turnamen: "Admin Turnamen", caster: "Admin Caster", merch: "Admin Merch", member: A.pl(this.g.S, 1)?.nick ?? "Member" } as Apa)[o.peran ?? "member"], peran: [o.peran ?? "member"], pid: o.peran === "member" ? 1 : null, sid: pic && q ? (o.me as number) : null, demo: true, now };
    }
    const u = this.g.users[o.uid] ?? {}, peran = [...(u.admin ?? [])];
    if (this.superAdmin(o.email) && !peran.includes("super")) peran.push("super");
    if (u.sid != null) peran.push("pic");
    return { uid: o.uid, kunci: `u${o.uid}`, nama: u.nama ?? o.nama, peran: [...peran, "member"], pid: u.pid ?? null, sid: u.sid ?? null, demo: false, now };
  }
  private superAdmin(email: string) { return !!email && (this.env.SUPER_ADMIN_EMAILS ?? "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean).includes(email.toLowerCase()); }

  private maju(now: number) {
    const S = this.g.S, dt = Math.max(0, (now - (S.at ?? now)) / 1000);
    S.at = now;
    if (!["jalan", "hasil"].includes(S.status)) return;
    A.tick(S, dt);
  }
  private async jadwalkan() {
    const S = this.g.S, now = Date.now();
    let t: number | null = null;
    if (S.status === "jalan") t = now + S.lot.left * 1000;
    if (S.status === "hasil") t = now + S.hasil.left * 1000;
    if (t && this.g.robot.on) t = Math.min(t, now + 400);
    // kabar terjadwal: bangunkan server saat waktunya terbit supaya langsung tampil
    const kb = (this.g.KB ?? []).map((x: Apa) => x.terbit).filter((x: number) => x > now).sort((a: number, b: number) => a - b)[0];
    if (kb) t = t ? Math.min(t, kb) : kb;
    if (!t && this.g.demo) t = now + 3 * HARI;
    if (t) await this.ctx.storage.setAlarm(Math.max(t, now + 20));
  }

  private ntSimpan = -1;
  private dihapus = false;
  private kirimSemua(bagian?: string[]) {
    rawat(this.g, Date.now());
    if ((this.g.NTn ?? 0) !== this.ntSimpan || this.g.NQ?.length) {
      // notifikasi baru: simpan, ikut siarkan bagian lonceng, lalu kirim push di latar
      const hanyaBid = this.ntSimpan >= 0 && this.g.NT.slice(0, Math.max(0, this.g.NTn - this.ntSimpan)).every((n: Apa) => n.gabung === "dilewati");
      this.ntSimpan = this.g.NTn; this.simpan(hanyaBid ? ["NT", "NTn", "NQ", "NX"] : undefined);
      if (bagian && !bagian.includes("notif")) bagian = [...bagian, "notif"];
      if (this.g.NQ?.length) this.ctx.waitUntil(this.antarPush());
    }
    const kelas = new Map<string, string>();
    for (const ws of this.ctx.getWebSockets()) this.kirim(ws, bagian, kelas);
  }
  private kirim(ws: WebSocket, bagian?: string[], kelas?: Map<string, string>) {
    const o = (ws.deserializeAttachment() as Simpanan).orang;
    if (o.tayang && o.tayang !== this.g.SIAR?.token) { try { ws.close(4003, "Link tayangan diganti"); } catch {} return; }
    const k = this.konteks(o), dulu = this.terkirim.get(ws) ?? new Map<string, string>();
    const potong: string[] = [];
    for (const b of bagian ?? Object.keys(BAGIAN)) {
      // bagian lelang sama untuk semua orang dengan izin yang sama, jadi cukup dihitung sekali
      const c = b === "lelang" ? `lelang:${bisa(this.g, k, "kendali")}:${bisa(this.g, k, "event")}` : "";
      let v = c ? kelas?.get(c) : undefined;
      if (v === undefined) { v = JSON.stringify(BAGIAN[b](this.g, k)) ?? "null"; if (c) kelas?.set(c, v); }
      if (dulu.get(b) === v) continue;
      dulu.set(b, v); potong.push(`${JSON.stringify(b)}:${v}`);
    }
    this.terkirim.set(ws, dulu);
    if (potong.length) try { ws.send(`{"t":"data","now":${Date.now()},"d":{${potong.join(",")}}}`); } catch {}
  }

  private async daftarPemainPlp(endpoint: string, token: string, segar = false) {
    const key = "verified-plp-player-feed";
    const cached = await this.ctx.storage.get<{ players: Awaited<ReturnType<typeof readPlpPlayers>>; syncedAt: number }>(key);
    if (cached && Date.now() - cached.syncedAt < (segar ? 30_000 : 300_000)) return cached;
    if (Date.now() < this.retryPlpPlayersAfter) throw new Error("PLP feed temporarily unavailable");
    this.refreshPlpPlayers ??= (async () => {
      try {
        const players = await readPlpPlayers(endpoint, token);
        const snapshot = { players, syncedAt: Date.now() };
        await this.ctx.storage.put(key, snapshot);
        return snapshot;
      } catch (error) {
        this.retryPlpPlayersAfter = Date.now() + 30_000;
        throw error;
      }
    })().finally(() => { this.refreshPlpPlayers = undefined; });
    return this.refreshPlpPlayers;
  }

  /** tarik member terverifikasi dari web lama ke pool tiering. Dipanggil tombol Sinkron dan jadwal otomatis. */
  private async sinkronPool(segar: boolean) {
    const { PLP_PLAYERS_URL, PLP_PLAYERS_TOKEN } = this.env;
    if (!PLP_PLAYERS_URL || !PLP_PLAYERS_TOKEN) throw new Tolak("Sinkron member web lama belum disiapkan.");
    this.mulai(false);
    try {
      const { players } = await this.daftarPemainPlp(PLP_PLAYERS_URL, PLP_PLAYERS_TOKEN, segar);
      const r = poolGabung(this.g, players, Date.now()); this.simpan(); this.kirimSemua(); return r;
    } catch (e) {
      if (e instanceof Tolak) throw e;
      (this.g.MP ??= { list: [], n: 0, t: 0, galat: "" }).galat = "Web lama tidak bisa dihubungi saat sinkron terakhir."; this.simpan(["MP"]); this.kirimSemua(["pool"]);
      throw new Tolak("Sinkron gagal. Web lama tidak bisa dihubungi, coba lagi sebentar.");
    }
  }

  async fetch(req: Request): Promise<Response> {
    const u = new URL(req.url), o = JSON.parse(decodeURIComponent(req.headers.get("X-Orang") ?? "null")) as Orang | null;
    if (!o) return new Response("Belum masuk", { status: 401 });
    // kabar traktiran dari webhook Sociabuzz; X-Orang hanya bisa dibuat oleh Worker, tidak oleh pengunjung
    if (o.sistem && o.uid === "pool-sinkron") {
      try { return Response.json({ ok: true, ...(await this.sinkronPool(false)) }); } catch (e) { return Response.json({ ok: false, pesan: e instanceof Error ? e.message : "gagal" }, { status: 502 }); }
    }
    if (o.sistem && o.uid === "notif-gambar") {
      const id = u.pathname.slice(14);
      if (!this.g || !(this.g.NT ?? []).some((n: Apa) => n.gambar === id)) return new Response("Tidak ditemukan", { status: 404 });
      const r = this.ctx.storage.sql.exec("SELECT tipe, isi FROM berkas WHERE id = ? AND jenis = 'foto'", id).toArray()[0] as Apa;
      if (!r) return new Response("Tidak ditemukan", { status: 404 });
      return new Response(r.isi, { headers: { "Content-Type": r.tipe, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox", "Cache-Control": "public, max-age=604800" } });
    }
    // ruang latihan dihapus admin dari ruang utama
    if (o.sistem && o.uid === "latihan-hapus") {
      for (const w of this.ctx.getWebSockets()) { try { w.close(4004, "Ruang latihan dihapus"); } catch {} }
      const sql = this.ctx.storage.sql; sql.exec("DELETE FROM data"); sql.exec("DELETE FROM berkas"); sql.exec("INSERT INTO data (k, v) VALUES ('dihapus', 'true')");
      await this.ctx.storage.deleteAlarm(); this.g = undefined as Apa; this.dihapus = true; this.tersimpan.clear();
      return Response.json({ ok: true });
    }
    if (this.dihapus) {
      if (u.pathname !== "/ws") return new Response("Ruang latihan sudah dihapus", { status: 410 });
      const p = new WebSocketPair(); p[1].accept(); p[1].close(4004, "Ruang latihan dihapus");
      return new Response(null, { status: 101, webSocket: p[0] });
    }
    if (o.sistem) {
      if (o.uid !== "sociabuzz" || u.pathname !== "/traktir-masuk" || req.method !== "POST") return new Response("Tidak ditemukan", { status: 404 });
      this.mulai(false); rawat(this.g, Date.now());
      try {
        const baru = traktirMasuk(this.g, await req.json(), Date.now());
        if (baru) { this.simpan(["TK", "S.log"]); this.kirimSemua(["traktir", "log"]); }
        return Response.json({ ok: true, baru }, { headers: { "Cache-Control": "no-store" } });
      } catch (e) { return Response.json({ ok: false, pesan: e instanceof Tolak ? e.message : "Isi tidak valid" }, { status: 400 }); }
    }
    if (u.pathname === "/plp-players") {
      const headers = { "Cache-Control": "private, no-store" };
      if (req.method !== "GET" || o.demo || o.tayang ||
          (!this.superAdmin(o.email) && (!this.g || !bisa(this.g, this.konteks(o), "roster") && this.g.users[o.uid]?.sid == null))) {
        return Response.json({ error: "Akses ditolak" }, { status: 403, headers });
      }
      const { PLP_PLAYERS_URL, PLP_PLAYERS_TOKEN } = this.env;
      if (!PLP_PLAYERS_URL || !PLP_PLAYERS_TOKEN) {
        return Response.json({ error: "Sync pemain PLP belum dikonfigurasi." }, { status: 503, headers });
      }
      try {
        const snapshot = await this.daftarPemainPlp(PLP_PLAYERS_URL, PLP_PLAYERS_TOKEN);
        return Response.json({
          players: snapshot.players.filter((p) => p.eligible).map(({ nickname }) => ({ nickname })),
          syncedAt: snapshot.syncedAt,
        }, { headers });
      } catch {
        return Response.json({ error: "Sync pemain PLP gagal. Coba buka halaman Pemain lagi." }, { status: 502, headers });
      }
    }
    if (u.pathname === "/plp-player-preview") {
      const headers = { "Cache-Control": "no-store" };
      if (req.method !== "POST" || o.demo || o.tayang || !this.superAdmin(o.email)) {
        return Response.json({ error: "Akses ditolak" }, { status: 403, headers });
      }
      const { PLP_PLAYERS_URL, PLP_PLAYERS_TOKEN } = this.env;
      if (!PLP_PLAYERS_URL || !PLP_PLAYERS_TOKEN) {
        return Response.json({ error: "Integrasi PLP belum dikonfigurasi" }, { status: 503, headers });
      }
      try {
        const { players } = await this.daftarPemainPlp(PLP_PLAYERS_URL, PLP_PLAYERS_TOKEN);
        const linked = new Set<string>();
        for (const user of Object.values(this.g?.users ?? {}) as Apa[]) {
          if (user.pid != null && typeof user.member_id === "string" && A.pl(this.g.S, user.pid)) {
            linked.add(user.member_id);
          }
        }
        return Response.json(summarizePlpPlayers(players, linked), { headers });
      } catch {
        return Response.json({ error: "Data pemain PLP gagal dimuat" }, { status: 502, headers });
      }
    }
    this.mulai(o.demo);
    if (o.tayang) { rawat(this.g, Date.now()); if (!this.g.SIAR?.token || o.tayang !== this.g.SIAR.token) return new Response("Link tayangan tidak valid", { status: 403 }); }
    else if (!o.demo) {
      const x = (this.g.users[o.uid] ??= { nama: o.nama, admin: [], sid: null, pid: null, member_id: null, dibuat: Date.now() });
      if (x.email !== o.email) { x.email = o.email; delete x.eh; this.simpan(["users"]); }
      // sidik email untuk dicocokkan dengan member web lama; email asli tidak pernah dikirim ke mana pun
      if (!x.eh && o.email && this.env.PLP_SHARED_SECRET) { x.eh = await sidikEmail(this.env.PLP_SHARED_SECRET, o.email); const m = x.member_id; tautOtomatis(this.g); this.simpan(m !== x.member_id ? undefined : ["users"]); }
    }
    const k = this.konteks(o);
    if (u.pathname === "/ws") {
      if (this.ctx.getWebSockets().length > 900) return new Response("Penuh", { status: 503 });
      const p = new WebSocketPair();
      this.ctx.acceptWebSocket(p[1]);
      p[1].serializeAttachment({ orang: o } satisfies Simpanan);
      this.maju(Date.now());
      this.kirim(p[1]);
      await this.jadwalkan();
      return new Response(null, { status: 101, webSocket: p[0] });
    }
    if (u.pathname === "/berkas" && req.method === "POST") { if (o.tayang) return new Response("Tidak punya akses", { status: 403 }); return this.unggah(req, u, k); }
    if (u.pathname.startsWith("/berkas/")) return this.ambil(u.pathname.slice(8), k);
    if (u.pathname === "/cadangan") {
      if (!k.peran.includes("super")) return new Response("Tidak punya akses", { status: 403 });
      return new Response(JSON.stringify(this.g, null, 1), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="plp-hub-${new Date().toISOString().slice(0, 16).replace(":", "")}.json"`, "Cache-Control": "no-store" } });
    }
    return new Response("Tidak ditemukan", { status: 404 });
  }

  private async unggah(req: Request, u: URL, k: Konteks) {
    const jenis = u.searchParams.get("jenis");
    if (jenis !== "foto" && jenis !== "bukti") return new Response("Jenis gambar tidak valid", { status: 400 });
    if (!this.boleh(`f${k.kunci}`, 10, 60_000)) return new Response("Terlalu banyak unggahan. Tunggu sebentar.", { status: 429 });
    const isi = await req.arrayBuffer(), b = new Uint8Array(isi);
    if (!b.length || b.length > MAKS_GAMBAR) return new Response("Gambar terlalu besar", { status: 413 });
    const tipe = b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : b[0] === 0x89 && b[1] === 0x50 ? "image/png" : b[0] === 0x52 && b[8] === 0x57 ? "image/webp" : null;
    if (!tipe) return new Response("Gunakan gambar JPG, PNG, atau WebP", { status: 415 });
    const id = crypto.randomUUID();
    this.ctx.storage.sql.exec("INSERT INTO berkas (id, jenis, kunci, tipe, isi, t) VALUES (?, ?, ?, ?, ?, ?)", id, jenis, k.kunci, tipe, isi, Date.now());
    return Response.json({ id });
  }
  private ambil(id: string, k: Konteks) {
    const r = this.ctx.storage.sql.exec("SELECT jenis, kunci, tipe, isi FROM berkas WHERE id = ?", id).toArray()[0] as Apa;
    if (!r || (r.jenis === "bukti" && r.kunci !== k.kunci && !bisa(this.g, k, "merch"))) return new Response("Tidak ditemukan", { status: 404 });
    return new Response(r.isi, { headers: { "Content-Type": r.tipe, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox", "Cache-Control": r.jenis === "bukti" ? "private, no-store" : "private, max-age=86400" } });
  }
  private boleh(kunci: string, maks: number, ms: number) {
    const now = Date.now(), x = this.laju.get(kunci);
    if (!x || now - x.t > ms) { if (this.laju.size > 5000) this.laju.clear(); this.laju.set(kunci, { t: now, n: 1 }); return true; }
    return ++x.n <= maks;
  }

  async webSocketMessage(ws: WebSocket, m: string | ArrayBuffer) {
    if (typeof m !== "string" || m.length > MAKS_PESAN) return;
    let p: Apa;
    try { p = JSON.parse(m); } catch { return; }
    if (!p || typeof p.c !== "string") return;
    const s = ws.deserializeAttachment() as Simpanan;
    if (s.orang.tayang) return;
    const jawab = (ok: boolean, pesan = "") => { try { ws.send(JSON.stringify({ t: "jawab", i: p.i, ok, pesan })); } catch {} };
    if (p.c === "demo.peran" && s.orang.demo) {
      s.orang.peran = ["super", "turnamen", "caster", "merch", "pic", "member"].includes(p.a?.peran) ? p.a.peran : "member"; s.orang.me = Number(p.a?.me) || 1;
      ws.serializeAttachment(s); this.kirim(ws); jawab(true); return;
    }
    if (p.c === "demo.ulang" && s.orang.demo) { this.g = dataBaru(true, Date.now()); this.g.demo = true; this.simpan(); this.kirimSemua(); jawab(true, "Demo diulang dari awal."); await this.jadwalkan(); return; }
    const k = this.konteks(s.orang);
    if (p.c === "member.hubungkan") {
      if (k.demo) return jawab(false, "Tidak tersedia di ruang demo.");
      const sec = this.env.PLP_SHARED_SECRET; if (!sec) return jawab(false, "Fitur hubungkan akun belum disiapkan.");
      try {
        const x = await bacaKodeHubung(sec, String(p.a?.kode ?? ""));
        const nick = hubungkanAkun(this.g, k.uid, x.mid, x.n, x.exp, Date.now());
        this.simpan(); this.kirimSemua(); return jawab(true, nick ? `Akunmu terhubung dengan member PLP ${nick}.` : "Akunmu terhubung dengan member PLP.");
      } catch (e) { return jawab(false, e instanceof Tolak ? e.message : "Link tidak valid."); }
    }
    if (p.c === "pool.sinkron") {
      if (k.demo || !bisa(this.g, k, "tier")) return jawab(false, "Hanya admin tiering yang bisa sinkron member web lama.");
      try { const r = await this.sinkronPool(true); return jawab(true, `Sinkron selesai: ${r.total} member terverifikasi${r.baru ? `, ${r.baru} baru` : ""}${r.ganti ? `, ${r.ganti} ganti nickname` : ""}${r.hilang ? `, ${r.hilang} tidak ada lagi di web lama` : ""}.`); }
      catch (e) { return jawab(false, e instanceof Tolak ? e.message : "Sinkron gagal."); }
    }
    if (p.c === "latihan.hapus") {
      if (k.demo || !(k.peran.includes("super") || bisa(this.g, k, "kendali"))) return jawab(false, "Hanya Pengurus Utama dan admin yang bisa menghapus ruang latihan.");
      const r = String(p.a?.r ?? ""), x = (this.g.latihan ?? []).find((z: Apa) => z.r === r);
      if (!/^[a-z0-9]{10,32}$/.test(r) || !x) return jawab(false, "Ruang latihan tidak ditemukan.");
      const h = new Headers({ "X-Orang": encodeURIComponent(JSON.stringify({ uid: "latihan-hapus", nama: "Sistem", email: "", demo: true, sistem: true })) });
      try { await this.env.HUB.get(this.env.HUB.idFromName(`latihan:${r}`)).fetch(new Request("https://hub/hapus-ruang", { method: "POST", headers: h })); } catch { return jawab(false, "Ruang latihan gagal dihapus. Coba lagi."); }
      this.g.latihan = this.g.latihan.filter((z: Apa) => z.r !== r);
      A.note(this.g.S, k.nama, "Ruang latihan auction dihapus"); this.simpan(["latihan", "S.log"]); this.kirimSemua(["umum", "log"]); return jawab(true, "Ruang latihan dihapus. Linknya tidak bisa dipakai lagi.");
    }
    if (p.c === "latihan.buat") {
      if (k.demo || !(k.peran.includes("super") || bisa(this.g, k, "kendali"))) return jawab(false, "Hanya Pengurus Utama dan admin yang bisa membuat ruang latihan.");
      if (!this.boleh(`l${k.kunci}`, 5, 60_000)) return jawab(false, "Terlalu cepat. Tunggu sebentar.");
      const r = Array.from(crypto.getRandomValues(new Uint8Array(14)), (x) => (x % 36).toString(36)).join(""), exp = Date.now() + 45 * HARI;
      const kode = await segel({ jenis: "latihan", r, exp }, this.env.SESSION_SECRET as string);
      this.g.latihan = [{ r, kode, oleh: k.nama, t: Date.now(), exp }, ...(this.g.latihan ?? [])].filter((x: Apa) => x.exp > Date.now()).slice(0, 10);
      A.note(this.g.S, k.nama, "Ruang latihan auction dibuat"); this.simpan(); this.kirimSemua(["umum", "log"]); return jawab(true, "Ruang latihan dibuat. Salin linknya untuk mengajak PIC.");
    }
    if (!this.boleh(`w${k.kunci}${s.orang.uid}`, 25, 5000)) return jawab(false, "Terlalu cepat. Tunggu sebentar.");
    const f = Object.hasOwn(perintah, p.c) ? perintah[p.c] : null;
    if (!f) return jawab(false, "Perintah tidak dikenal.");
    const sebelum = this.g.S.status;
    this.maju(k.now);
    rawat(this.g, k.now);
    const cepat = p.c === "bid" || p.c === "bidUntuk", salinan = cepat ? null : structuredClone(this.g);
    try {
      const pesan = f(this.g, k, p.a && typeof p.a === "object" ? p.a : {}) ?? "";
      const hanya = cepat && this.g.S.status === sebelum ? ["S.lelang", "S.log"] : undefined;
      this.simpan(hanya);
      // data dikirim lebih dulu, supaya tampilan pengirim sudah terbaru saat menerima jawaban
      this.kirimSemua(hanya ? ["lelang", "log"] : undefined);
      jawab(true, pesan);
    } catch (e) {
      // perintah yang gagal di tengah jalan tidak boleh meninggalkan perubahan setengah jadi
      if (salinan) this.g = salinan;
      if (!(e instanceof Tolak)) console.error("perintah gagal", p.c, e);
      jawab(false, e instanceof Tolak ? e.message : "Terjadi kesalahan di server. Coba lagi.");
      if (this.g.S.status !== sebelum) { this.simpan(); this.kirimSemua(); } else this.kirim(ws);
    }
    await this.jadwalkan();
  }
  async webSocketClose(ws: WebSocket, kode: number) { try { ws.close(kode === 1005 || kode === 1006 ? 1000 : kode); } catch {} }
  async webSocketError() {}

  async alarm() {
    if (!this.g) return;
    const now = Date.now(), S = this.g.S, v = S.v, st = S.status;
    if (this.g.demo && !this.ctx.getWebSockets().length) {
      if (["jalan", "hasil"].includes(S.status)) { if (S.status === "hasil") A.advance(S); if (S.status === "jalan") S.status = "jeda"; this.g.robot.on = false; this.simpan(); await this.ctx.storage.setAlarm(now + 3 * HARI); return; }
      await this.ctx.storage.deleteAll(); this.ctx.abort("ruang demo dihapus"); return;
    }
    if (this.g.robot.on && this.g.demo) {
      const dt = Math.min(2, (now - (S.at ?? now)) / 1000) * this.g.robot.cepat, orang = new Set(this.ctx.getWebSockets().map((w) => (w.deserializeAttachment() as Simpanan).orang).filter((o) => o.peran === "pic").map((o) => o.me));
      S.at = now;
      for (let r = dt; r > 0; r -= 0.25) { A.tick(S, Math.min(0.25, r)); A.bots(S, Math.min(0.25, r), orang.size ? [...orang][0] : 0); }
      if (S.status === "putusan" && !this.ctx.getWebSockets().some((w) => bisa(this.g, this.konteks((w.deserializeAttachment() as Simpanan).orang), "kendali"))) A.decide(S, "undi", "Admin simulasi");
      if (["siap", "selesai"].includes(S.status)) this.g.robot.on = false;
    } else this.maju(now);
    if ((this.g.KB ?? []).some((x: Apa) => x.terbit && x.terbit <= now && x.terbit > now - 6e4)) this.kirimSemua(["kabar"]);
    if (S.v !== v || S.status !== st) { this.simpan(); this.kirimSemua(S.status === "selesai" || S.sales.length ? undefined : ["lelang", "log"]); }
    await this.jadwalkan();
  }
}
