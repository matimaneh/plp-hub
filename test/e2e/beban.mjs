// 16 PIC dan 100 penonton dalam satu lelang. Memeriksa harga, pemenang, dan kecepatan.
const U = process.argv[2] ?? "http://localhost:8799", W = U.replace("http", "ws"), R = `beban${Date.now().toString(36)}`;
const orang = (peran, me = 1) => new Promise((ok, no) => {
  const w = new WebSocket(`${W}/api/ws?ruang=${R}&peran=${peran}&me=${me}`, { headers: { Origin: U } }), o = { d: {}, n: 0, i: 0, t: new Map(), w, lambat: [] };
  w.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === "jawab") { const [f, t] = o.t.get(m.i); o.lambat.push(performance.now() - t); f(m); return; } o.n++; Object.assign(o.d, m.d); if (o.n === 1) ok(o); };
  w.onerror = no; o.kirim = (c, a = {}) => new Promise((f) => { o.t.set(++o.i, [f, performance.now()]); w.send(JSON.stringify({ i: o.i, c, a })); });
});
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const adm = await orang("turnamen"), pic = await Promise.all(Array.from({ length: 16 }, (_, i) => orang("pic", i + 1))), tonton = await Promise.all(Array.from({ length: 100 }, () => orang("member")));
await adm.kirim("lelang.mulai"); await tidur(200);
let salah = 0, terima = 0, tolak = 0, jual = 0;
for (let k = 0; k < 14; k++) {
  while (adm.d.lelang.status !== "jalan") await tidur(50);
  const pid = adm.d.lelang.lot.pid;
  for (let r = 0; r < 5; r++) {
    // semua PIC menekan angka yang sama pada saat yang sama: paling banyak satu yang boleh diterima
    const l = adm.d.lelang.lot, amt = l.by ? l.price + 10 : l.price, j = await Promise.all(pic.map((p) => p.kirim("bid", { pid, amt }))), ya = j.filter((x) => x.ok).length;
    terima += ya; tolak += 16 - ya; if (ya > 1) salah++; if (j.some((x) => !x.ok && !x.pesan)) salah++; await tidur(60);
  }
  const l = adm.d.lelang.lot; if (!l.by) { await adm.kirim("lelang.lewat", { pid }); continue; }
  const dobel = await Promise.all([adm.kirim("lelang.sold", { pid }), adm.kirim("lelang.sold", { pid })]); if (dobel.filter((x) => x.ok).length !== 1) salah++;
  jual++; await tidur(100); const s = adm.d.lelang.sales.at(-1); if (s.pid !== pid || s.sid !== l.by || s.price !== l.price) salah++;
}
await tidur(500);
const s = JSON.stringify(adm.d.lelang.sales); for (const o of [...pic, ...tonton]) if (JSON.stringify(o.d.lelang.sales) !== s) salah++;
const L = pic.flatMap((p) => p.lambat).sort((a, b) => a - b);
console.log({ jual, terima, tolak, salah, jawabTengahMs: Math.round(L[L.length >> 1]), jawab99Ms: Math.round(L[Math.floor(L.length * 0.99)]), ruang: R });
process.exit(salah ? 1 : 0);
