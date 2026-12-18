// Adegan siaran PLP HUB. Satu fungsi menggambar seluruh layar 1920x1080 dari data yang sama
// dengan aplikasi, dipakai oleh halaman tayangan OBS dan pratinjau di ruang kendali caster.
import { Auction as A } from "../shared/engine.js";

const tglPanjang = (t) => new Date(t + "T00:00:00Z").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const jamWib = (j) => j.replace(":", ".") + " WIB";
const dua = (n) => String(n).padStart(2, "0");
const ovrOf = (p) => { if (typeof p.ovr === "number") return p.ovr; const v = Object.values(p.nilai ?? {}); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; };
export const hitung = (ms) => { const d = Math.max(0, Math.ceil(ms / 1000)); return d >= 3600 ? `${Math.floor(d / 3600)}:${dua(Math.floor(d / 60) % 60)}:${dua(d % 60)}` : `${dua(Math.floor(d / 60))}:${dua(d % 60)}`; };

/** x: { S, B, SIAR, TM, now (waktu server), face, h, logo(q, ukuran), logoPlp } */
export function gambarAdegan(x) {
  const ad = x.SIAR?.adegan ?? "jeda", f = ADEGAN[ad] ?? ADEGAN.jeda;
  return `<div class="tyg tyg-a-${ad}"><div class="tyg-latar"></div>${f(x)}<div class="tyg-merek"><img src="${x.logoPlp}" alt=""><span>PAK LOGIN PAK</span></div></div>`;
}

export const ADEGAN = {
  auction(x) {
    const { S, h, face } = x, e = x.B?.events?.find((z) => z.auction && z.status !== "selesai");
    if (!S?.players || !e) return `<div class="tyg-tengah"><h1>Auction belum dimulai</h1></div>`;
    const l = S.lot, r = S.hasil, p = l ? A.pl(S, l.pid) : r ? A.pl(S, r.pid) : null;
    const strip = `<div class="tyg-strip">${S.squads.map((q) => `<div class="${l && l.by === q.id && S.status !== "hasil" ? "on" : ""}">${x.logo(q, 44)}<span><b>${h(q.name)}</b><i>${A.gold(S, q.id)}</i></span></div>`).join("")}</div>`;
    if (!p) return `<div class="tyg-kepala"><span>${h(e.nama)}</span></div><div class="tyg-tengah"><h1>${S.status === "selesai" ? "Auction selesai" : S.status === "putusan" ? "Menunggu keputusan admin" : "Lelang segera dimulai"}</h1><p>${S.status === "selesai" ? `${S.sales.length} pemain sudah punya squad` : `${S.qn ?? S.queue.length} pemain menunggu`}</p></div>${strip}`;
    const by = r ? r.sid : l.by, q = by && A.sq(S, by);
    return `<div class="tyg-kepala"><span>${h(e.nama)}</span><span class="tyg-tier t ${p.tier}">${p.tier ?? ""}</span></div>
      <div class="tyg-auc"><div class="tyg-wajah">${face(p)}</div><div class="tyg-info"><p class="tyg-role">${h(p.role)} <em>cadangan ${h(p.cad)}</em>${ovrOf(p) != null ? `<span class="tyg-ovr">OVR ${ovrOf(p).toFixed(1)}</span>` : ""}</p><h1>${h(p.nick)}</h1><p class="tyg-hero">${p.heroes.map(h).join(" · ")}</p>
      <div class="tyg-harga"><span>${r ? (r.sid ? "TERJUAL" : "BELUM TERJUAL") : l.by ? "BID TERTINGGI" : "HARGA AWAL"}</span><b>${r ? (r.sid ? r.price : "-") : l.price}</b><em>GOLD</em></div>
      <div class="tyg-pimpin">${q ? `${x.logo(q, 72)}<span><b>${h(q.name)}</b><i>PIC ${h(q.pic)}</i></span>` : `<span><b>Menunggu bid pertama</b></span>`}${r?.sid ? `<strong class="tyg-sold">SOLD</strong>` : ""}</div>
      ${r ? "" : `<div class="tyg-waktu"><b data-detik>${S.status === "jeda" ? "JEDA" : ""}</b><i data-batang><u></u></i></div>`}</div></div>${strip}`;
  },
  jadwal(x) {
    const { h } = x, hari = new Date(x.now + 252e5).toISOString().slice(0, 10);
    const L = (x.B?.events ?? []).filter((e) => !["draf", "selesai"].includes(e.status) && e.tgl >= hari).sort((a, b) => (a.tgl + a.jam).localeCompare(b.tgl + b.jam)).slice(0, 6);
    return `<div class="tyg-kepala"><span>Jadwal berikutnya</span></div><div class="tyg-jadwal">${L.map((e) => `<div><span class="tyg-tgl"><b>${new Date(e.tgl + "T00:00:00Z").getUTCDate()}</b><i>${new Date(e.tgl + "T00:00:00Z").toLocaleDateString("id-ID", { month: "short", timeZone: "UTC" })}</i></span><span><b>${h(e.nama)}</b><i>${tglPanjang(e.tgl)}, ${jamWib(e.jam)} · ${h(e.kat)}</i></span></div>`).join("") || `<p>Belum ada jadwal.</p>`}</div>`;
  },
  jeda(x) {
    const { h } = x, j = x.SIAR?.jeda ?? {}, p = j.jenis === "mvp" && j.mvp && x.S?.players ? A.pl(x.S, j.mvp) : null;
    const judul = j.judul || { mulai: "Segera dimulai", istirahat: "Istirahat sebentar", mvp: "Pemain terbaik", terimakasih: "Terima kasih sudah menonton" }[j.jenis] || "";
    return `<div class="tyg-jeda ${p ? "ada-mvp" : ""}">${p ? `<div class="tyg-wajah">${x.face(p)}</div>` : `<img class="tyg-logo-besar" src="${x.logoPlp}" alt="">`}<div><p class="tyg-label">${{ mulai: "SEBENTAR LAGI", istirahat: "JEDA", mvp: "MVP", terimakasih: "SAMPAI JUMPA" }[j.jenis] ?? ""}</p><h1>${h(judul)}</h1>${p ? `<h2>${h(p.nick)} <em>${h(p.role)}</em></h2>` : ""}${j.sub ? `<p class="tyg-sub">${h(j.sub)}</p>` : ""}${j.sampai ? `<p class="tyg-mundur" data-sampai="${j.sampai}"></p>` : ""}</div></div>`;
  },
};

/** bagian yang bergerak tiap 100 ms: hitung mundur lelang dan layar jeda */
export function detak(akar, x) {
  const S = x.S, b = akar.querySelector("[data-batang]");
  if (b && S?.lot) {
    const sisa = S.status === "jalan" ? Math.max(0, S.lot.left - (x.now - S.at) / 1000) : S.lot.left, panas = sisa <= S.cfg.akhir;
    const d = akar.querySelector("[data-detik]"); if (d) d.textContent = S.status === "jeda" ? "JEDA" : String(Math.ceil(sisa));
    b.firstElementChild.style.width = `${Math.min(100, (sisa / S.cfg.detik) * 100)}%`; b.classList.toggle("panas", panas); d?.classList.toggle("panas", panas);
  }
  for (const m of akar.querySelectorAll("[data-sampai]")) { const t = +m.dataset.sampai - x.now; m.textContent = t > 0 ? hitung(t) : ""; }
}
