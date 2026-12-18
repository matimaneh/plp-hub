// Mesin aturan auction dan transfer PLP HUB. Murni: tanpa DOM, tanpa jaringan.
// Dipakai server sebagai penentu, dan dipakai tampilan hanya untuk menghitung.
export const TIERS = ['SSS', 'S', 'A', 'B', 'N'], ROLES = ['EXP', 'Jungle', 'Mid', 'Gold Lane', 'Roam'];
export const NOL = { SSS: 0, S: 0, A: 0, B: 0, N: 0, cadangan: 0, murah: 0 }, SSSSAJA = { SSS: 300, S: 0, A: 0, B: 0, N: 0, cadangan: 0, murah: 0 }, PERTIER = { SSS: 300, S: 200, A: 80, B: 50, N: 30, cadangan: 10, murah: 10 };
export const LANGKAH = { langkahSSS: 25, langkahS: 25, langkahA: 10, langkahB: 10, langkahN: 10, langkahCad: 5 };
const PASAR = { SSS: 450, S: 200, A: 80, B: 50, N: 30 }; // perkiraan nilai untuk PIC simulasi
export const CFG = { budget: 1000, ...PERTIER, detik: 20, akhir: 5, tambah: 5, maks: 30, step: 10, ...LANGKAH, inti: 5, cad: 2 };

export const Auction = {
  create(players, squads, cfg = {}, seed = 7) {
    return { cfg: { ...CFG, ...cfg }, players, squads, seed, kind: 'inti', phase: 'utama', status: 'siap', mulai: false,
      queue: [], unsold: [], sisa: [], lot: null, hasil: null, sales: [], ops: [], log: [], n: 0, v: 0, t: 0 };
  },
  rnd(s) { s.seed = (s.seed * 1103515245 + 12345) % 2147483648; return s.seed / 2147483648; },
  shuffle(s, a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  note(s, who, text) { s.v++; s.log.unshift({ t: Date.now(), who, text }); if (s.log.length > 400) s.log.pop(); },
  pl(s, id) { return s.players.find(p => p.id === id); },
  sq(s, id) { return s.squads.find(q => q.id === id); },
  owned(s, sid, kind) { return s.sales.filter(x => x.sid === sid && (!kind || x.kind === kind)); },
  // pembeli di auction tetap yang membayar, walau pemainnya sudah pindah squad lewat transfer
  gold(s, sid) { return s.cfg.budget - s.sales.filter(x => (x.pay ?? x.sid) === sid).reduce((a, x) => a + x.price, 0) + (s.kas || []).filter(k => k.sid === sid).reduce((a, k) => a + k.amt, 0); },
  empty(s, sid, kind = s.kind) { return (kind === 'inti' ? s.cfg.inti : s.cfg.cad) - this.owned(s, sid, kind).length; },
  hasSSS(s, sid) { return this.owned(s, sid).some(x => this.pl(s, x.pid).tier === 'SSS'); },
  base(s, p) { return s.phase === 'murah' ? s.cfg.murah : s.kind === 'cadangan' ? s.cfg.cadangan : s.cfg[p.tier]; },
  // kelipatan bid berjenjang: tier atas naik lebih besar supaya perebutan cepat selesai
  stepOf(s, p = s.lot && this.pl(s, s.lot.pid)) { if (s.phase === 'murah') return s.cfg.step; const k = s.kind === 'cadangan' ? 'langkahCad' : p ? `langkah${p.tier}` : ''; return s.cfg[k] || s.cfg.step; },
  nextBid(s) { const st = this.stepOf(s); return s.lot.by ? s.lot.price + st : Math.max(s.lot.price, st); },

  // null jika bid boleh, atau alasan penolakannya
  check(s, sid, amt) {
    const l = s.lot; if (!l || s.status !== 'jalan') return 'Lelang sedang tidak berjalan.';
    if (l.by === sid) return 'Squad ini sudah menjadi penawar tertinggi.';
    if (this.empty(s, sid) <= 0) return 'Slot squad untuk sesi ini sudah penuh.';
    if (this.pl(s, l.pid).tier === 'SSS' && this.hasSSS(s, sid)) return 'Squad ini sudah punya 1 pemain SSS.';
    if (!Number.isInteger(amt) || amt % this.stepOf(s)) return `Bid harus kelipatan ${this.stepOf(s)}.`;
    if (amt < this.nextBid(s)) return `Bid minimal ${this.nextBid(s)} Gold.`;
    if (amt > this.gold(s, sid)) return 'PLP Gold tidak cukup.';
    return null;
  },
  // peringatan saja, bid tetap boleh
  warn(s, sid, amt) {
    const w = [], l = s.lot; if (!l) return w;
    const left = this.gold(s, sid) - amt, slots = this.empty(s, sid) - 1, min = Math.max(s.cfg.step, s.kind === 'inti' ? s.cfg.N : s.cfg.cadangan);
    if (slots > 0 && left < slots * min) w.push(`Sisa ${left} Gold berisiko kurang untuk ${slots} slot kosong.`);
    if (s.kind === 'inti') {
      const have = this.owned(s, sid, 'inti').map(x => this.pl(s, x.pid).role), need = ROLES.filter(r => !have.includes(r)), r = this.pl(s, l.pid).role;
      if (have.includes(r)) w.push(`Role ${r} sudah terisi. Masih kosong: ${need.join(', ')}.`);
    }
    return w;
  },
  bid(s, sid, amt, who) {
    const e = this.check(s, sid, amt); if (e) return e;
    const l = s.lot; l.price = amt; l.by = sid; l.bids.unshift({ sid, amt });
    l.left = Math.max(l.left, Math.min(s.cfg.maks, l.left + s.cfg.tambah));
    s.v++; if (who) this.note(s, who, `Bid ${amt} Gold atas nama ${this.sq(s, sid).name} untuk ${this.pl(s, l.pid).nick}`);
    return null;
  },

  start(s, who) {
    if (s.status === 'jeda') { s.status = 'jalan'; this.note(s, who, 'Lelang dilanjutkan'); return null; }
    if (s.status !== 'siap') return 'Lelang tidak bisa dimulai sekarang.';
    const pool = s.players.filter(p => p.kind === s.kind && p.status === 'disetujui');
    const no = pool.filter(p => !p.tier); if (no.length) return `${no.length} pemain belum punya tier: ${no.slice(0, 3).map(p => p.nick).join(', ')}.`;
    if (!pool.length) return 'Belum ada pemain yang disetujui.';
    if (!s.queue.length) this.fill(s);
    s.mulai = true; this.note(s, who, `Sesi pemain ${s.kind} dimulai`); this.advance(s); return null;
  },
  fill(s) {
    const pool = s.players.filter(p => p.kind === s.kind && p.status === 'disetujui');
    s.queue = TIERS.flatMap(t => this.shuffle(s, pool.filter(p => p.tier === t))).map(p => p.id);
  },
  pause(s, who) { if (s.status === 'jalan') { s.status = 'jeda'; this.note(s, who, 'Lelang dijeda'); } },
  snap(s) { return { queue: [...s.queue], unsold: [...s.unsold], sisa: [...s.sisa], kind: s.kind, phase: s.phase }; },

  advance(s) {
    s.hasil = null; s.lot = null; s.v++;
    for (;;) {
      if (!s.squads.some(q => this.empty(s, q.id) > 0)) { s.sisa.push(...s.unsold, ...s.queue); s.unsold = []; s.queue = []; return this.endKind(s); }
      if (!s.queue.length) {
        if (!s.unsold.length) return this.endKind(s);
        if (s.phase === 'utama') { s.phase = 'ulang'; s.queue = s.unsold; s.unsold = []; this.note(s, 'Sistem', `Lelang ulang untuk ${s.queue.length} pemain`); continue; }
        s.phase = 'putusan'; s.status = 'putusan'; return;
      }
      const id = s.queue.shift(), p = this.pl(s, id), b = this.base(s, p);
      const bisa = s.squads.some(q => this.empty(s, q.id) > 0 && this.gold(s, q.id) >= Math.max(b, s.cfg.step) && !(p.tier === 'SSS' && this.hasSSS(s, q.id)));
      if (!bisa) { s.unsold.push(id); this.note(s, 'Sistem', `${p.nick} dilewati, tidak ada squad yang bisa menawar`); continue; }
      s.lot = { pid: id, price: b, by: null, left: s.cfg.detik, bids: [] }; s.status = 'jalan'; return;
    }
  },
  endKind(s) {
    if (s.kind === 'inti') { s.kind = 'cadangan'; s.phase = 'utama'; s.status = 'siap'; this.fill(s); this.note(s, 'Sistem', 'Sesi pemain inti selesai'); }
    else { s.status = 'selesai'; s.phase = 'selesai'; this.note(s, 'Sistem', 'Auction selesai'); }
  },
  sold(s, who) {
    const l = s.lot; if (!l || !['jalan', 'jeda'].includes(s.status)) return 'Tidak ada pemain yang sedang dilelang.';
    if (!l.by) return 'Belum ada bid untuk pemain ini.';
    const sale = { id: ++s.n, pid: l.pid, sid: l.by, price: l.price, kind: s.kind, how: 'lelang' };
    s.ops.push({ pid: l.pid, ids: [sale.id], snap: this.snap(s) }); s.sales.push(sale);
    s.hasil = { pid: l.pid, sid: l.by, price: l.price, left: 3 }; s.status = 'hasil';
    this.note(s, who, `SOLD: ${this.pl(s, l.pid).nick} ke ${this.sq(s, l.by).name}, ${l.price} Gold`); return null;
  },
  pass(s, who) {
    const l = s.lot; if (!l || !['jalan', 'jeda'].includes(s.status)) return 'Tidak ada pemain yang sedang dilelang.';
    if (l.by) return 'Sudah ada bid. Tekan SOLD, atau batalkan setelahnya.';
    s.unsold.push(l.pid); s.hasil = { pid: l.pid, sid: null, left: 2 }; s.status = 'hasil';
    this.note(s, who, `${this.pl(s, l.pid).nick} belum terjual`); return null;
  },
  undo(s, who) {
    if (s.kas) return 'Sudah ada transfer, penjualan auction tidak bisa dibatalkan lagi.';
    const op = s.ops.pop(); if (!op) return 'Belum ada penjualan yang bisa dibatalkan.';
    s.sales = s.sales.filter(x => !op.ids.includes(x.id)); Object.assign(s, op.snap); s.hasil = null;
    if (op.pid) { const p = this.pl(s, op.pid); s.lot = { pid: op.pid, price: this.base(s, p), by: null, left: s.cfg.detik, bids: [] }; s.status = 'jeda'; this.note(s, who, `Penjualan ${p.nick} dibatalkan, dilelang ulang dari harga awal`); }
    else { s.lot = null; s.status = 'putusan'; this.note(s, who, 'Undian terakhir dibatalkan'); }
    return null;
  },
  correct(s, saleId, price, who) {
    const x = s.sales.find(x => x.id === saleId); if (!x) return 'Penjualan tidak ditemukan.';
    if (s.kas) return 'Sudah ada transfer, harga auction tidak bisa dikoreksi lagi.';
    if (!Number.isInteger(price) || price < 0) return 'Harga harus angka bulat, minimal 0.';
    if (this.gold(s, x.sid) + x.price - price < 0) return 'Gold squad tidak cukup untuk harga itu.';
    if (s.lot && s.status !== 'hasil' && s.lot.by === x.sid && this.gold(s, x.sid) + x.price - price < s.lot.price) return 'Squad ini sedang memimpin bid dan Gold-nya jadi tidak cukup.';
    this.note(s, who, `Harga ${this.pl(s, x.pid).nick} dikoreksi dari ${x.price} menjadi ${price}`); x.price = price; return null;
  },
  decide(s, how, who) {
    if (s.status !== 'putusan') return 'Tidak ada keputusan yang ditunggu.';
    if (how === 'murah') {
      s.phase = 'murah'; s.queue = s.unsold; s.unsold = []; this.note(s, who, `${s.queue.length} pemain dijual murah mulai ${s.cfg.murah} Gold`); this.advance(s); return null;
    }
    const snap = this.snap(s), ids = [], left = [];
    const list = this.shuffle(s, s.unsold).sort((a, b) => (this.pl(s, b).tier === 'SSS') - (this.pl(s, a).tier === 'SSS'));
    for (const pid of list) {
      const sss = this.pl(s, pid).tier === 'SSS', ok = s.squads.filter(q => this.empty(s, q.id) > 0 && !(sss && this.hasSSS(s, q.id)));
      if (!ok.length) { left.push(pid); continue; }
      const q = ok[Math.floor(this.rnd(s) * ok.length)]; s.sales.push({ id: ++s.n, pid, sid: q.id, price: 0, kind: s.kind, how: 'undian' }); ids.push(s.n);
    }
    s.unsold = []; s.sisa.push(...left); s.ops.push({ pid: null, ids, snap });
    this.note(s, who, `${ids.length} pemain dibagikan lewat undian${left.length ? `, ${left.length} pemain belum mendapat squad` : ''}`);
    this.endKind(s); return null;
  },
  // Transfer: `from` meminta pemain `want` milik `to`, menukarnya dengan `give` (wajib, satu lawan satu) dan boleh menambah `gold`
  checkTransfer(s, { from, to, want, give, gold }) {
    if (s.status !== 'selesai') return 'Transfer baru bisa dilakukan setelah auction selesai.';
    const w = s.sales.find(x => x.pid === want), g = give ? s.sales.find(x => x.pid === give) : null;
    if (from === to || !w || w.sid !== to) return 'Pemain yang diminta sudah tidak ada di squad itu.';
    if (give && (!g || g.sid !== from)) return 'Pemain yang ditawarkan sudah tidak ada di squad ini.';
    if (!Number.isInteger(gold) || gold < 0) return 'Gold harus angka bulat, minimal 0.';
    if (!g) return 'Transfer harus satu pemain ditukar satu pemain. Gold hanya sebagai tambahan.';
    if (gold > this.gold(s, from)) return 'PLP Gold tidak cukup.';
    const sss = (sid, out, inn) => this.owned(s, sid).filter(x => x !== out && this.pl(s, x.pid).tier === 'SSS').length + (inn && this.pl(s, inn.pid).tier === 'SSS' ? 1 : 0);
    if (sss(from, g, w) > 1 || sss(to, w, g) > 1) return 'Transfer ini membuat satu squad punya lebih dari 1 SSS.';
    return null;
  },
  transfer(s, t, who) {
    const e = this.checkTransfer(s, t); if (e) return e;
    const w = s.sales.find(x => x.pid === t.want), g = t.give ? s.sales.find(x => x.pid === t.give) : null, kw = w.kind;
    w.pay ??= w.sid; w.sid = t.from; w.how = 'transfer';
    if (g) { g.pay ??= g.sid; g.sid = t.to; g.how = 'transfer'; w.kind = g.kind; g.kind = kw; }
    s.kas ??= []; if (t.gold) s.kas.push({ sid: t.from, amt: -t.gold }, { sid: t.to, amt: t.gold });
    this.note(s, who, `Transfer disahkan: ${this.pl(s, t.want).nick} ke ${this.sq(s, t.from).name}${g ? `, ${this.pl(s, t.give).nick} ke ${this.sq(s, t.to).name}` : ''}${t.gold ? `, ${t.gold} Gold` : ''}`); return null;
  },
  // Pemain bursa (tanpa squad) selalu mengisi slot cadangan. Kalau slot penuh, satu cadangan dilepas.
  checkFree(s, { sid, pid, price, drop }, min = 0) {
    if (s.status !== 'selesai') return 'Pemain bursa baru bisa diambil setelah auction selesai.';
    const p = this.pl(s, pid), d = drop ? s.sales.find(x => x.pid === drop) : null;
    if (!p || p.status !== 'bursa' || s.sales.some(x => x.pid === pid)) return 'Pemain ini sudah tidak ada di bursa.';
    if (!Number.isInteger(price) || price < min) return `Tawaran minimal ${min} Gold.`;
    if (price > this.gold(s, sid)) return 'PLP Gold tidak cukup.';
    if (drop && (!d || d.sid !== sid || d.kind !== 'cadangan')) return 'Pemain yang dilepas harus cadangan squad ini.';
    const kosong = this.empty(s, sid, 'cadangan');
    if (!d && kosong <= 0) return 'Cadangan sudah penuh. Pilih satu cadangan yang dilepas.';
    if (d && kosong > 0) return 'Masih ada slot cadangan kosong, tidak perlu melepas pemain.';
    if (p.tier === 'SSS' && this.owned(s, sid).some(x => x !== d && this.pl(s, x.pid).tier === 'SSS')) return 'Squad ini sudah punya 1 pemain SSS.';
    return null;
  },
  takeFree(s, t, who, min = 0) {
    const e = this.checkFree(s, t, min); if (e) return e;
    s.kas ??= [];
    if (t.drop) { // Gold yang dulu dibayar untuk pemain ini tidak kembali
      const d = s.sales.find(x => x.pid === t.drop); if (d.price) s.kas.push({ sid: d.pay ?? d.sid, amt: -d.price });
      s.sales = s.sales.filter(x => x !== d); this.pl(s, t.drop).status = 'bursa';
    }
    s.sales.push({ id: ++s.n, pid: t.pid, sid: t.sid, price: t.price, kind: 'cadangan', how: 'bursa' }); this.pl(s, t.pid).status = 'disetujui';
    this.note(s, who, `Bursa: ${this.pl(s, t.pid).nick} ke ${this.sq(s, t.sid).name}, ${t.price} Gold${t.drop ? `, melepas ${this.pl(s, t.drop).nick}` : ''}`); return null;
  },
  // Pemain mundur diganti dari daftar tunggu dengan tier sama atau lebih rendah. Harga ikut pindah.
  replace(s, pid, baru, who) {
    const x = s.sales.find(x => x.pid === pid), p = this.pl(s, pid), b = this.pl(s, baru);
    if (!x) return 'Pemain ini tidak ada di squad mana pun.';
    if (!b || b.status !== 'tunggu') return 'Pengganti harus dari daftar tunggu.';
    if (!b.tier) return 'Pengganti belum punya tier.';
    if (TIERS.indexOf(b.tier) < TIERS.indexOf(p.tier)) return 'Tier pengganti tidak boleh lebih tinggi.';
    x.pid = baru; x.how = 'pengganti'; p.status = 'mundur'; b.status = 'disetujui'; b.kind = x.kind;
    this.note(s, who, `${p.nick} mundur dari ${this.sq(s, x.sid).name}, digantikan ${b.nick}`); return null;
  },
  bonus(s, amt, who) { if (!amt) return; s.kas ??= []; for (const q of s.squads) s.kas.push({ sid: q.id, amt }); this.note(s, who, `Tambahan ${amt} Gold untuk setiap PIC`); },
  tick(s, dt) {
    if (s.status === 'jalan') { s.lot.left -= dt; if (s.lot.left <= 0) { s.lot.left = 0; s.lot.by ? this.sold(s, 'Sistem') : this.pass(s, 'Sistem'); } }
    else if (s.status === 'hasil') { s.hasil.left -= dt; if (s.hasil.left <= 0) this.advance(s); }
  },
  // PIC simulasi untuk demo
  bots(s, dt, human) {
    if (s.status !== 'jalan' || this.rnd(s) > dt * 1.1) return;
    const l = s.lot, p = this.pl(s, l.pid), q = s.squads[Math.floor(this.rnd(s) * s.squads.length)]; if (q.id === human) return;
    const amt = this.nextBid(s) + (p.tier === 'SSS' || p.tier === 'S' ? Math.floor(this.rnd(s) * 2) * this.stepOf(s) : 0); if (this.check(s, q.id, amt)) return;
    const h = ((q.id * 7919 + p.id * 104729) % 101) / 100, slots = this.empty(s, q.id), min = Math.max(s.cfg.step, s.kind === 'inti' ? s.cfg.N : s.cfg.cadangan);
    const room = this.gold(s, q.id) - (slots - 1) * min;
    let val = PASAR[p.tier] * (1 + h * { SSS: .4, S: .6, A: 1.5, B: 2, N: 2.5 }[p.tier]);
    if (s.kind === 'cadangan') val = 10 + h * 60;
    if (s.phase === 'utama' && s.kind === 'inti' && this.owned(s, q.id, 'inti').some(x => this.pl(s, x.pid).role === p.role)) val *= .55;
    if (amt <= val && amt <= room) this.bid(s, q.id, amt);
  },
};
