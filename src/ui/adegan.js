// Adegan siaran PLP HUB. Satu fungsi menggambar seluruh layar 1920x1080 dari data yang sama
// dengan aplikasi, dipakai oleh halaman tayangan OBS dan pratinjau di ruang kendali caster.
import { Auction as A } from "../shared/engine.js";
import { juara, KOSONG, klasemen, klasemenFFA, namaBabak } from "../shared/turnamen.js";

const tglPanjang = (t) => new Date(t + "T00:00:00Z").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const jamWib = (j) => j.replace(":", ".") + " WIB";
const dua = (n) => String(n).padStart(2, "0");
const ovrOf = (p) => { if (typeof p.ovr === "number") return p.ovr; const v = Object.values(p.nilai ?? {}); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; };
const tmAktif = (x) => (x.TM ?? []).find((t) => t.id === x.SIAR?.tm) ?? (x.TM ?? []).find((t) => t.status === "jalan");
const ps = (t, i) => t.peserta.find((p) => p.id === i);
const kosong = (t) => `<div class="tyg-tengah"><h1>${t}</h1></div>`;
/** perkecil isi bracket atau tabel supaya selalu muat di layar 1920x1080 */
export function pasPas(akar) { for (const el of akar.querySelectorAll("[data-pas]")) { el.style.transform = ""; const w = el.scrollWidth, hh = el.scrollHeight, z = Math.min(1.5, 1792 / w, 860 / hh); el.style.transform = `scale(${z})`; } }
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
    const laga = (x.TM ?? []).filter((t) => t.status === "jalan").flatMap((t) => t.laga.filter((z) => z.jadwal && z.status !== "selesai" && z.jadwal.tgl >= hari && !z.ffa && z.a > 0 && z.b > 0).map((z) => ({ nama: `${ps(t, z.a)?.nama} vs ${ps(t, z.b)?.nama}`, tgl: z.jadwal.tgl, jam: z.jadwal.jam, kat: `${t.nama} · ${namaBabak(t, z)}` })));
    const L = [...(x.B?.events ?? []).filter((e) => !["draf", "selesai"].includes(e.status) && e.tgl >= hari), ...laga].sort((a, b) => (a.tgl + a.jam).localeCompare(b.tgl + b.jam)).slice(0, 6);
    return `<div class="tyg-kepala"><span>Jadwal berikutnya</span></div><div class="tyg-jadwal">${L.map((e) => `<div><span class="tyg-tgl"><b>${new Date(e.tgl + "T00:00:00Z").getUTCDate()}</b><i>${new Date(e.tgl + "T00:00:00Z").toLocaleDateString("id-ID", { month: "short", timeZone: "UTC" })}</i></span><span><b>${h(e.nama)}</b><i>${tglPanjang(e.tgl)}, ${jamWib(e.jam)} · ${h(e.kat)}</i></span></div>`).join("") || `<p>Belum ada jadwal.</p>`}</div>`;
  },
  laga(x) {
    const { h } = x, t = tmAktif(x); if (!t) return kosong("Belum ada turnamen berjalan");
    const L = t.laga.find((z) => z.id === x.SIAR?.laga) ?? t.laga.find((z) => z.status === "siap" && !z.ffa) ?? t.laga.filter((z) => z.status === "selesai" && !z.ffa).at(-1);
    if (!L) return kosong("Belum ada pertandingan");
    const sk = L.skor ?? [0, 0], tim = (i, k) => { const p = ps(t, i), lu = L.lineup?.[i]?.inti, R = p ? (lu ? lu.map((r) => p.roster.find((z) => z.i === r)).filter(Boolean) : p.roster.filter((r) => r.inti)) : [];
      return `<div class="tyg-tim ${L.pemenang != null && L.pemenang === i ? "menang" : ""}">${p ? x.logo({ name: p.nama, logo: p.logo }, 200) : ""}<h2>${h(p?.nama ?? "Menunggu")}</h2><ul>${R.map((r) => `<li><b>${h(r.nick)}</b>${r.role ? `<i>${h(r.role)}</i>` : ""}</li>`).join("")}</ul></div>`; };
    return `<div class="tyg-kepala"><span>${h(t.nama)}</span></div><div class="tyg-laga">${tim(L.a, 0)}<div class="tyg-skor"><p>${namaBabak(t, L)}</p><b>${sk[0]}<i>-</i>${sk[1]}</b><p>BEST OF ${L.bo ?? 1}</p>${L.status === "selesai" && L.mvp ? `<p class="tyg-mvp">MVP ${h(L.mvp)}</p>` : ""}</div>${tim(L.b, 1)}</div>`;
  },
  bracket(x) {
    const { h } = x, t = tmAktif(x); if (!t || !t.laga.length) return kosong("Bracket belum dibuat");
    const kartu = (L) => L.ffa ? `<div class="tyg-kl">${(L.urut ?? L.isi).slice(0, 8).map((i, k) => `<span><b>${L.urut ? k + 1 : ""}</b>${h(ps(t, i)?.nama ?? "")}</span>`).join("")}</div>` : `<div class="tyg-kl st-${L.status}">${[[L.a, L.skor?.[0]], [L.b, L.skor?.[1]]].map(([i, v]) => `<span class="${L.pemenang != null && L.pemenang === i ? "menang" : ""}">${i > 0 ? x.logo({ name: ps(t, i)?.nama, logo: ps(t, i)?.logo }, 30) : ""}<em>${i === KOSONG ? "Bye" : i == null ? "-" : h(ps(t, i)?.nama ?? "")}</em><b>${v ?? ""}</b></span>`).join("")}</div>`;
    const kol = (L, judul) => { const r = [...new Set(L.map((z) => z.babak))].sort((a, b) => a - b); return L.length ? `<div class="tyg-jalur">${judul ? `<p class="tyg-label">${judul}</p>` : ""}<div class="tyg-bagan">${r.map((b) => `<div><p>${namaBabak(t, L.find((z) => z.babak === b))}</p>${L.filter((z) => z.babak === b).sort((p, q) => p.no - q.no).map(kartu).join("")}</div>`).join("")}</div></div>` : ""; };
    let isi;
    if (t.format === "de") isi = kol(t.laga.filter((z) => z.jalur === "U"), "UPPER") + kol(t.laga.filter((z) => z.jalur === "L"), "LOWER") + kol(t.laga.filter((z) => z.jalur === "GF" || (z.jalur === "GF2" && z.status !== "batal")), "GRAND FINAL");
    else if (t.format === "grup") { const F = t.laga.filter((z) => z.tahap === "final"); isi = F.length ? kol(F) : kol(t.laga.filter((z) => z.tahap === "grup").filter((z) => z.babak === Math.max(...t.laga.filter((y) => y.status !== "selesai").map((y) => y.babak), 1))); }
    else if (["rr", "swiss", "ffa"].includes(t.format)) isi = kol(t.laga.filter((z) => z.babak === (t.ronde || Math.min(...t.laga.filter((y) => y.status === "siap").map((y) => y.babak), Math.max(...t.laga.map((y) => y.babak))))));
    else isi = kol(t.laga);
    return `<div class="tyg-kepala"><span>${h(t.nama)}</span></div><div class="tyg-isi-bagan" data-pas>${isi}</div>`;
  },
  klasemen(x) {
    const { h } = x, t = tmAktif(x); if (!t || !t.laga.length) return kosong("Klasemen belum tersedia");
    const tabel = (R, ffa, judul = "") => `<div class="tyg-tabel">${judul ? `<p class="tyg-label">${judul}</p>` : ""}<div class="tyg-tr tyg-th"><span>#</span><span>${t.format === "ffa" ? "PEMAIN" : "TIM"}</span>${ffa ? "<span>MAIN</span><span>POIN</span>" : "<span>M</span><span>K</span><span>GIM</span>"}</div>${R.map((r, i) => `<div class="tyg-tr"><span>${i + 1}</span><span>${x.logo({ name: ps(t, r.id)?.nama, logo: ps(t, r.id)?.logo }, 40)}<b>${h(ps(t, r.id)?.nama ?? "")}</b></span>${ffa ? `<span>${r.main}</span><span><b>${r.poin}</b></span>` : `<span><b>${r.menang}</b></span><span>${r.kalah}</span><span>${r.gm}-${r.gk}</span>`}</div>`).join("")}</div>`;
    let isi;
    if (t.format === "ffa") isi = tabel(klasemenFFA(t, t.urut).slice(0, 12), true);
    else if (["rr", "swiss"].includes(t.format)) isi = tabel(klasemen(t, t.urut).slice(0, 12));
    else if (t.format === "grup") isi = `<div class="tyg-grup">${(t.grup ?? []).map((g, i) => tabel(klasemen(t, g, (z) => z.grup === i && z.tahap === "grup"), false, `GRUP ${String.fromCharCode(65 + i)}`)).join("")}</div>`;
    else { const j = juara(t); isi = j.length ? tabel(j.map((id) => ({ id, menang: "", kalah: "", gm: "", gk: "" })).slice(0, 8)) : ADEGAN.bracket(x).replace(/<div class="tyg-kepala">.*?<\/div>/, ""); }
    return `<div class="tyg-kepala"><span>${h(t.nama)} · Klasemen</span></div><div class="tyg-isi-tabel" data-pas>${isi}</div>`;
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
