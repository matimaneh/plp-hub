// Halaman Turnamen: bracket, jadwal dan hasil, klasemen, tim, pendaftaran, dan alat admin.
// Semua keputusan tetap di server; berkas ini hanya menggambar dan mengirim niat.
import { buatDE, buatRR, buatSE, bagiGrup, FORMAT, hitungUlang, juara, KOSONG, klasemen, klasemenFFA, namaBabak, poinAliansi, POIN_FFA } from "../shared/turnamen.js";

const ROLES = ["EXP", "Jungle", "Mid", "Gold Lane", "Roam"];
const ST = { daftar: "Pendaftaran", jalan: "Berlangsung", selesai: "Selesai" };
const STL = { menunggu: "Menunggu lawan", siap: "Siap dimainkan", selesai: "Selesai", bye: "Lolos tanpa lawan", batal: "Tidak perlu dimainkan" };

export function buatTurnamenUI(c) {
  const { h, opsi } = c;
  let sel = null, tab = "bracket", musim = "";
  const T = () => c.st().TM ?? [], tm = (i) => T().find((t) => t.id === +i);
  const ps = (t, i) => t.peserta.find((p) => p.id === i);
  const nama = (t, i) => i === KOSONG ? "Bye" : i == null ? "Menunggu" : h(ps(t, i)?.nama ?? "?");
  const logo = (t, i, z = 28) => { const p = i > 0 && ps(t, i); return p ? c.logo({ name: p.nama, logo: p.logo }, z) : `<span class="logo-sq kosong-logo" style="width:${z}px;height:${z}px"></span>`; };
  const adm = () => c.can("turnamen"), milik = (t) => t.peserta.find((p) => p.milik && p.status === "diterima");
  const ev = (t) => c.st().B?.events?.find((e) => e.id === t.ev);
  const ikut = (t, x) => { const m = milik(t); return m && (x.ffa ? x.isi.includes(m.id) : [x.a, x.b].includes(m.id)); };
  const jadwalTeks = (x) => x.jadwal ? `${c.tglS(x.jadwal.tgl)}, ${x.jadwal.jam.replace(":", ".")} WIB` : "Jadwal belum diatur";
  const bukaDaftar = (t) => t.status === "daftar" && t.daftar?.buka && (!t.daftar.batas || t.daftar.batas >= c.hariIni());

  /* ---------- kartu pertandingan dan bracket ---------- */
  const kartuLaga = (t, x) => {
    if (x.ffa) return `<button class="laga ffa" data-a="tmlaga" data-id="${x.id}"><span class="mu">${namaBabak(t, x)}</span>${(x.urut ?? x.isi).map((i, k) => `<span class="baris-laga">${x.urut ? `<b>${k + 1}</b>` : ""}${logo(t, i, 22)}<span>${nama(t, i)}</span></span>`).join("")}</button>`;
    const sk = x.skor ?? [], w = x.pemenang, baris = (i, s) => `<span class="baris-laga ${w != null && w === i ? "menang" : w != null && i > 0 ? "kalah" : ""}">${logo(t, i)}<span>${nama(t, i)}</span><b>${s ?? ""}</b></span>`;
    return `<button class="laga st-${x.status}${ikut(t, x) ? " punyaku" : ""}${x.lapor ? " ada-lapor" : ""}" data-a="tmlaga" data-id="${x.id}" aria-label="${namaBabak(t, x)}">${baris(x.a, sk[0])}${baris(x.b, sk[1])}<span class="ket-laga">${x.status === "selesai" || x.status === "bye" || x.status === "batal" ? STL[x.status] : x.lapor ? "Skor menunggu pengesahan" : x.jadwal ? jadwalTeks(x) : `BO${x.bo}`}</span></button>`;
  };
  const kolom = (t, L, judul) => { const r = [...new Set(L.map((x) => x.babak))].sort((a, b) => a - b); return `${judul ? `<h3 class="jalur">${judul}</h3>` : ""}<div class="bagan">${r.map((b) => { const X = L.filter((x) => x.babak === b).sort((p, q) => p.no - q.no); return `<div class="babak"><p class="mu">${namaBabak(t, X[0])} · BO${X[0].bo ?? 1}</p>${X.map((x) => kartuLaga(t, x)).join("")}</div>`; }).join("")}</div>`; };
  const bracket = (t, L = t.laga) => {
    if (!L.length) return `<p class="card">Bracket dibuat saat turnamen dimulai.</p>`;
    if (t.format === "ffa") return kolom(t, L.filter((x) => x.ffa));
    if (["rr", "swiss"].includes(t.format)) return kolom(t, L.filter((x) => x.jalur === "R"));
    if (t.format === "grup") { const G = (t.grup ?? []).map((_, i) => kolom(t, L.filter((x) => x.tahap === "grup" && x.grup === i), `Grup ${String.fromCharCode(65 + i)}`)).join(""); const F = L.filter((x) => x.tahap === "final"); return G + (F.length ? kolom(t, F, "Babak gugur") : ""); }
    if (t.format === "de") return kolom(t, L.filter((x) => x.jalur === "U"), "Upper bracket") + kolom(t, L.filter((x) => x.jalur === "L"), "Lower bracket") + kolom(t, L.filter((x) => ["GF", "GF2"].includes(x.jalur) && x.status !== "batal" || x.jalur === "GF"), "Grand final");
    return kolom(t, L);
  };
  /** pratinjau bracket dari seed saat ini, sebelum turnamen dimulai (tidak disimpan) */
  const pratinjau = (t) => {
    const ids = t.urut.length ? t.urut : t.peserta.filter((p) => p.status === "diterima").map((p) => p.id); if (ids.length < 2) return "<p class=\"mu\">Pratinjau tampil setelah ada minimal 2 tim diterima.</p>";
    const b = t.aturan.bo, x = { ...t, laga: [] };
    if (t.format === "se") x.laga = buatSE(ids, b); else if (t.format === "de") x.laga = buatDE(ids, b, t.aturan.reset);
    else if (t.format === "rr") x.laga = buatRR(ids, { grup: b.grup }, null, 1, "utama");
    else if (t.format === "grup") { const G = bagiGrup(ids, Math.min(t.aturan.grup.jumlah, Math.floor(ids.length / 2))); x.grup = G; G.forEach((g, i) => x.laga.push(...buatRR(g, { grup: b.grup }, i, x.laga.length + 1, "grup"))); }
    else return `<p class="mu">${FORMAT[t.format]}: lawan tiap ronde ditentukan dari klasemen, jadi bagan baru tampil saat ronde dibuat.</p>`;
    hitungUlang(x); return bracket(x);
  };

  /* ---------- klasemen ---------- */
  const tabelK = (t, rows, ffa) => `<div class="scroll"><table class="klasemen"><thead><tr><th>#</th><th>Tim</th>${ffa ? "<th>Main</th><th>Poin</th><th>Juara 1</th>" : `<th>Main</th><th>M</th><th>K</th><th>Gim</th>${t.format === "swiss" ? "<th>Buchholz</th>" : ""}`}</tr></thead><tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td><span class="row" style="flex-wrap:nowrap">${logo(t, r.id, 24)}<b>${nama(t, r.id)}</b></span></td>${ffa ? `<td>${r.main}</td><td><b>${r.poin}</b></td><td>${r.juara}</td>` : `<td>${r.main}</td><td><b>${r.menang}</b></td><td>${r.kalah}</td><td>${r.gm}-${r.gk}</td>${t.format === "swiss" ? `<td>${r.buchholz}</td>` : ""}`}</tr>`).join("")}</tbody></table></div>`;
  const klasemenT = (t) => {
    if (!t.laga.length) return `<p class="card">Klasemen tampil setelah turnamen dimulai.</p>`;
    if (t.format === "ffa") return tabelK(t, klasemenFFA(t, t.urut), true);
    if (["rr", "swiss"].includes(t.format)) return tabelK(t, klasemen(t, t.urut));
    if (t.format === "grup") return (t.grup ?? []).map((g, i) => `<h3 class="jalur">Grup ${String.fromCharCode(65 + i)}</h3>${tabelK(t, klasemen(t, g, (x) => x.grup === i && x.tahap === "grup"))}<p class="mu">${t.aturan.grup.lolos} teratas lolos ke babak gugur.</p>`).join("");
    const j = juara(t); return j.length ? `<ol class="juara">${j.map((i, k) => `<li class="${k < 3 ? "podium" : ""}">${logo(t, i, 32)}<b>${nama(t, i)}</b><span class="mu">${["Juara 1", "Juara 2"][k] ?? `Peringkat ${k + 1}`}</span></li>`).join("")}</ol>` : `<p class="card">Peringkat akhir tampil setelah final selesai.</p>`;
  };

  /* ---------- daftar pertandingan ---------- */
  const daftarLaga = (t) => { const L = t.laga.filter((x) => !["batal"].includes(x.status) && !(x.status === "bye" && !x.ffa)); if (!L.length) return `<p class="card">Belum ada pertandingan.</p>`;
    const urut = [...L].sort((a, b) => (a.status === "selesai") - (b.status === "selesai") || ((a.jadwal?.tgl ?? "9") + (a.jadwal?.jam ?? "")).localeCompare((b.jadwal?.tgl ?? "9") + (b.jadwal?.jam ?? "")) || a.id - b.id);
    return `<div class="daftar-laga">${urut.map((x) => `<div class="baris-jadwal"><div><span class="mu">${namaBabak(t, x)} · ${jadwalTeks(x)}</span>${x.ffa ? `<b>${x.isi.length} pemain</b>` : `<b>${nama(t, x.a)} <span class="mu">vs</span> ${nama(t, x.b)}</b>`}${x.mvp ? `<span class="mu">MVP: ${h(x.mvp)}</span>` : ""}</div><span class="skor-kecil">${x.skor ? `${x.skor[0]} - ${x.skor[1]}` : x.status === "selesai" ? "Selesai" : x.lapor ? "Menunggu sah" : STL[x.status]}</span><button data-a="tmlaga" data-id="${x.id}">${(adm() || ikut(t, x)) && x.status === "siap" ? "Kelola" : "Detail"}</button></div>`).join("")}</div>`; };

  /* ---------- tim ---------- */
  const kartuTim = (t, p) => { const n = t.game === "ML" ? 5 : t.format === "ffa" ? 1 : 4;
    return `<section class="card tim"><div class="row" style="flex-wrap:nowrap">${c.logo({ name: p.nama, logo: p.logo }, 44)}<div style="margin-right:auto"><h3>${h(p.nama)}</h3><span class="mu">${p.status === "diterima" ? (t.urut.includes(p.id) ? `Seed ${t.urut.indexOf(p.id) + 1}` : "Diterima") : { menunggu: "Menunggu persetujuan", ditolak: "Ditolak", mundur: "Mundur" }[p.status]}${p.wa ? ` · WA ${h(p.wa)}` : ""}</span></div>${p.milik ? '<span class="tag">Tim kamu</span>' : ""}</div>
    <ul class="roster">${p.roster.map((r) => `<li class="${r.inti ? "" : "mu"}"><b>${h(r.nick)}</b>${r.role ? ` <span class="mu">${h(r.role)}</span>` : ""}${r.inti ? "" : " · cadangan"}${r.gid ? ` <span class="mu">ID ${h(r.gid)}</span>` : ""}</li>`).join("")}</ul>
    <div class="row">${adm() && p.status === "menunggu" && t.status === "daftar" ? `<button class="go" data-a="tmputus" data-id="${p.id}:ya">Terima</button><button data-a="tmputus" data-id="${p.id}:tidak">Tolak</button>` : ""}${adm() && p.status === "diterima" && t.status === "daftar" && t.sumber === "daftar" ? `<button data-a="tmputus" data-id="${p.id}:tidak">Keluarkan</button>` : ""}${p.milik && t.status === "daftar" && t.sumber === "daftar" ? `<button data-a="tmroster" data-id="${p.id}">Ubah roster</button><button data-a="tmmundur" data-id="${p.id}">Tarik tim</button>` : ""}</div>${n ? "" : ""}</section>`; };
  const seeding = (t) => { const L = t.urut.map((i) => ps(t, i)).filter(Boolean); return `<section class="card"><div class="row"><h2 style="margin-right:auto">Seeding</h2><button data-a="tmacak">Acak urutan</button></div><p class="mu" style="margin:4px 0 10px">Seed 1 dan 2 baru bisa bertemu di final.</p><ol class="seed">${L.map((p, i) => `<li><span class="f">${i + 1}</span>${c.logo({ name: p.nama, logo: p.logo }, 26)}<b>${h(p.nama)}</b><button data-a="tmnaik" data-id="${p.id}" ${i ? "" : "disabled"} aria-label="Naikkan ${h(p.nama)}">↑</button><button data-a="tmturun" data-id="${p.id}" ${i < L.length - 1 ? "" : "disabled"} aria-label="Turunkan ${h(p.nama)}">↓</button></li>`).join("") || "<p>Belum ada tim yang diterima.</p>"}</ol></section>`; };
  const tabTim = (t) => { const P = t.peserta, terima = P.filter((p) => p.status === "diterima"), tunggu = P.filter((p) => p.status === "menunggu"), lain = P.filter((p) => !["diterima", "menunggu"].includes(p.status));
    return `${t.status === "daftar" && adm() ? `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));margin-bottom:16px">${aturDaftar(t)}${t.sumber === "daftar" ? seeding(t) : ""}</div>` : ""}
    ${t.status === "daftar" && !milik(t) && t.sumber === "daftar" && !P.some((p) => p.milik && p.status === "menunggu") ? (bukaDaftar(t) ? `<p class="card" style="margin-bottom:16px">Pendaftaran tim dibuka${t.daftar.batas ? ` sampai ${c.tglS(t.daftar.batas)}` : ""}. <button class="go" data-a="tmdaftar" data-id="${t.id}">Daftarkan ${t.format === "ffa" ? "diri" : "tim"}</button></p>` : `<p class="card mu" style="margin-bottom:16px">Pendaftaran tim ${t.daftar?.buka ? "sudah melewati batas tanggal" : "belum dibuka"}.</p>`) : ""}
    ${tunggu.length && (adm() || tunggu.some((p) => p.milik)) ? `<h3 class="jalur">Menunggu persetujuan (${tunggu.length})</h3><div class="grid tim-grid">${tunggu.map((p) => kartuTim(t, p)).join("")}</div>` : ""}
    <h3 class="jalur">Peserta ${terima.length}${t.sumber === "daftar" ? `/${t.daftar.kuota}` : ""}</h3><div class="grid tim-grid">${terima.map((p) => kartuTim(t, p)).join("") || '<p class="card">Belum ada peserta.</p>'}</div>
    ${adm() && lain.length ? `<details style="margin-top:14px"><summary style="min-height:44px;cursor:pointer">Ditolak dan mundur (${lain.length})</summary><div class="grid tim-grid">${lain.map((p) => kartuTim(t, p)).join("")}</div></details>` : ""}`; };
  const aturDaftar = (t) => `<form class="card" id="tdaf" data-id="${t.id}"><h2>Pendaftaran tim</h2><div class="grid" style="margin-top:10px"><label>Status<select id="td-b">${opsi([["1", "Dibuka"], ["0", "Ditutup"]], t.daftar.buka ? "1" : "0")}</select></label><label>Batas, boleh kosong<input id="td-t" type="date" value="${h(t.daftar.batas)}"></label><label>Kuota tim<input id="td-k" type="number" min="2" max="256" required value="${t.daftar.kuota}"></label></div><button class="go" style="margin-top:12px">Simpan pendaftaran</button></form>`;

  /* ---------- halaman ---------- */
  const kartuTurnamen = (t) => { const e = ev(t), P = t.peserta.filter((p) => p.status === "diterima").length, j = t.status === "selesai" ? juara(t)[0] : null;
    return `<button class="card kartu-tm" data-a="tmbuka" data-id="${t.id}"><div class="row" style="flex-wrap:nowrap"><span class="tag">${t.game === "MCGG" ? "MCGG" : "Mobile Legends"}</span><span class="tag">${ST[t.status]}</span>${e?.status === "draf" ? '<span class="tag">Draf</span>' : ""}</div><h3>${h(t.nama)}</h3><p class="mu">${FORMAT[t.format]}${t.musim ? ` · ${h(t.musim)}` : ""}</p><p class="mu">${e ? c.jad(e) : ""}</p><p><b>${P}</b> ${t.format === "ffa" ? "pemain" : "tim"}${j != null && j !== KOSONG ? ` · Juara <b class="au">${nama(t, j)}</b>` : ""}${bukaDaftar(t) ? ' · <b class="siap">Pendaftaran dibuka</b>' : ""}</p></button>`; };
  const statistik = () => {
    const semua = T().filter((t) => t.musim), M = [...new Set(semua.map((t) => t.musim))]; if (!M.length) return "";
    if (!M.includes(musim)) musim = M[0];
    const row = {}, mvp = {};
    for (const t of semua.filter((t) => t.musim === musim)) for (const x of t.laga) {
      if (x.mvp) mvp[x.mvp] = (mvp[x.mvp] ?? 0) + 1;
      if (x.ffa || x.status !== "selesai") continue;
      for (const [i, s, k] of [[x.a, x.skor[0], x.skor[1]], [x.b, x.skor[1], x.skor[0]]]) { const n = ps(t, i)?.nama; if (!n) continue; const r = (row[n] ??= { n, main: 0, m: 0, k: 0, gm: 0, gk: 0 }); r.main++; r.gm += s; r.gk += k; if (x.pemenang === i) r.m++; else r.k++; }
    }
    const R = Object.values(row).sort((a, b) => b.m - a.m || (b.gm - b.gk) - (a.gm - a.gk)), V = Object.entries(mvp).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return `<section style="margin-top:28px"><div class="row" style="margin-bottom:12px"><h2 style="margin-right:auto">Statistik musim</h2>${M.length > 1 ? `<select id="tm-musim" style="width:auto" aria-label="Musim">${opsi(M, musim)}</select>` : `<span class="tag">${h(musim)}</span>`}</div><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))"><section class="card"><h3>Tim</h3>${R.length ? `<div class="scroll"><table class="klasemen"><thead><tr><th>Tim</th><th>Main</th><th>M</th><th>K</th><th>Gim</th></tr></thead><tbody>${R.map((r) => `<tr><td><b>${h(r.n)}</b></td><td>${r.main}</td><td><b>${r.m}</b></td><td>${r.k}</td><td>${r.gm}-${r.gk}</td></tr>`).join("")}</tbody></table></div>` : '<p class="mu">Belum ada pertandingan selesai.</p>'}</section><section class="card"><h3>MVP terbanyak</h3>${V.length ? `<ol class="juara">${V.map(([n, v]) => `<li><b>${h(n)}</b><span class="mu">${v} kali</span></li>`).join("")}</ol>` : '<p class="mu">Belum ada MVP tercatat.</p>'}</section></div></section>`;
  };
  const halaman = () => {
    const t = sel && tm(sel);
    if (!t) { sel = null; const L = [...T()].sort((a, b) => ["jalan", "daftar", "selesai"].indexOf(a.status) - ["jalan", "daftar", "selesai"].indexOf(b.status) || b.id - a.id);
      return `<div class="row" style="margin-bottom:6px"><h1 style="margin-right:auto">Turnamen</h1>${adm() ? '<button class="go" data-a="tmform" data-id="0">Buat turnamen</button>' : ""}</div><p class="mu" style="margin-bottom:16px">Bracket, jadwal, dan hasil semua turnamen PLP.</p><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))">${L.map(kartuTurnamen).join("") || '<p class="card">Belum ada turnamen.</p>'}</div>${statistik()}`; }
    const e = ev(t), tabs = [["bracket", "Bracket"], ["jadwal", "Jadwal dan hasil"], ["klasemen", "Klasemen"], ["tim", t.format === "ffa" ? "Pemain" : "Tim"]];
    const tunggu = t.laga.filter((x) => x.lapor).length, sisa = t.laga.some((x) => x.status === "siap" || (x.status === "menunggu" && !x.syarat));
    const lanjut = adm() && t.status === "jalan" && !sisa && (t.format === "grup" && t.fase === "grup" || t.format === "swiss" && t.ronde < t.aturan.swiss || t.format === "ffa" && t.ronde < t.aturan.ronde);
    return `<button data-a="tmtutup" class="kembali">← Semua turnamen</button><div class="row" style="margin:10px 0 4px"><h1 style="margin-right:auto">${h(t.nama)}</h1>${adm() ? `<button data-a="tmform" data-id="${t.id}">Atur</button>` : ""}</div>
    <p class="mu">${t.game === "MCGG" ? (t.aturan.aliansi ? "MCGG tim 4 lawan 4" : "MCGG") : "Mobile Legends"} · ${FORMAT[t.format]}${t.musim ? ` · ${h(t.musim)}` : ""} · ${ST[t.status]}${e ? ` · ${c.jad(e)}` : ""}</p>${t.info ? `<p style="margin-top:6px">${h(t.info)}</p>` : ""}
    ${adm() && t.status === "daftar" ? `<section class="card mulai-tm"><div><h2>Mulai turnamen</h2><p class="mu">${t.peserta.filter((p) => p.status === "diterima").length} peserta diterima. Bracket dibuat dari seeding dan roster dikunci.</p></div><button class="go" data-a="tmmulai" id="tmmb">Mulai sekarang</button></section>` : ""}
    ${adm() && tunggu ? `<p class="warn" style="margin-top:10px">${tunggu} laporan skor menunggu pengesahan. Buka tab Jadwal dan hasil.</p>` : ""}${lanjut ? `<section class="card mulai-tm"><div><h2>${t.format === "grup" ? "Fase grup selesai" : `Ronde ${t.ronde} selesai`}</h2><p class="mu">${t.format === "grup" ? "Buat babak gugur dari tim yang lolos." : "Buat pasangan ronde berikutnya dari klasemen."}</p></div><button class="go" data-a="tmlanjut">${t.format === "grup" ? "Buat babak gugur" : `Buat ronde ${t.ronde + 1}`}</button></section>` : ""}
    <div class="row tab-tm" role="tablist" style="margin:16px 0">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? "go" : ""}" data-a="tmtab" data-id="${k}">${l}</button>`).join("")}</div>
    ${tab === "bracket" ? (t.status === "daftar" ? `<p class="mu" style="margin-bottom:10px">Pratinjau dari seeding saat ini.</p>${pratinjau(t)}` : bracket(t)) : tab === "jadwal" ? daftarLaga(t) : tab === "klasemen" ? klasemenT(t) : tabTim(t)}`;
  };

  /* ---------- dialog pertandingan ---------- */
  const tombol = (t) => `<button class="go" style="width:100%;margin-top:12px">${t}</button>`;
  const lagaDialog = (id) => {
    const t = tm(sel), x = t.laga.find((z) => z.id === +id); if (!x) return;
    const a = adm(), saya = ikut(t, x), siap = x.status === "siap", m = milik(t);
    const sisi = (i) => `<div class="sisi">${logo(t, i, 56)}<b>${nama(t, i)}</b>${x.lineup?.[i] ? `<span class="mu">Lineup laga ini: ${x.lineup[i].inti.map((r) => h(ps(t, i)?.roster.find((z) => z.i === r)?.nick ?? "?")).join(", ")}</span>` : ""}</div>`;
    const formSkor = () => {
      if (x.ffa) return `<form id="tskf" data-id="${x.id}"><h3>${a ? "Isi peringkat" : "Lapor peringkat"}</h3><p class="mu">Urutkan dari juara 1. Pilih nama di tiap peringkat.</p><div class="grid">${x.isi.map((_, k) => `<label>Peringkat ${k + 1}<select id="tsu-${k}" required><option value="">Pilih</option>${opsi(x.isi.map((i) => [String(i), ps(t, i)?.nama ?? "?"]))}</select></label>`).join("")}</div>${unggahBukti()}${tombol(a ? "Sahkan hasil" : "Kirim laporan")}</form>`;
      if (t.aturan.aliansi) return `<form id="tskf" data-id="${x.id}"><h3>${a ? "Isi hasil" : "Lapor hasil"} BO${x.bo}</h3><p class="mu">Tiap gim: tulis peringkat empat pemain <b>${nama(t, x.a)}</b>, misalnya 1,3,6,8. Poin dihitung otomatis.</p>${Array.from({ length: x.bo }, (_, k) => `<label style="margin-top:8px">Gim ${k + 1}${k ? ", kosongkan kalau tidak dimainkan" : ""}<input id="tsg-${k}" ${k ? "" : "required"} placeholder="1,3,6,8" inputmode="numeric" data-aliansi></label><p class="mu" id="tsp-${k}"></p>`).join("")}${unggahBukti()}${tombol(a ? "Sahkan hasil" : "Kirim laporan")}</form>`;
      return `<form id="tskf" data-id="${x.id}"><h3>${a ? "Isi skor" : "Lapor skor"} BO${x.bo}</h3><div class="grid" style="grid-template-columns:1fr 1fr"><label>${nama(t, x.a)}<input id="tsa" type="number" min="0" max="${x.bo}" required inputmode="numeric"></label><label>${nama(t, x.b)}<input id="tsb" type="number" min="0" max="${x.bo}" required inputmode="numeric"></label></div>${a ? `<label style="margin-top:8px">MVP, boleh kosong<input id="tsm" maxlength="30" value="${h(x.mvp ?? "")}"></label>` : ""}${unggahBukti()}${tombol(a ? "Sahkan skor" : "Kirim laporan")}</form>`;
    };
    const unggahBukti = () => `<label style="margin-top:8px">Screenshot hasil, boleh kosong<input type="file" accept="image/*" id="tsbukti"></label>`;
    const lineupForm = () => { const p = a && !saya ? null : m; if (!p || x.ffa) return ""; const n = t.game === "ML" ? 5 : 4, kini = x.lineup?.[p.id]?.inti ?? p.roster.filter((r) => r.inti).map((r) => r.i);
      return `<form id="tluf" data-id="${x.id}" style="margin-top:16px"><h3>Pemain untuk laga ini</h3><p class="mu">Pilih ${n} pemain inti.${t.aturan.ganti && x.jadwal ? ` Ditutup ${t.aturan.ganti} menit sebelum laga.` : ""}</p><div class="pilih-roster">${p.roster.map((r) => `<label class="row" style="flex-wrap:nowrap;color:var(--ink)"><input type="checkbox" name="lu" value="${r.i}" ${kini.includes(r.i) ? "checked" : ""}> ${h(r.nick)} <span class="mu">${h(r.role ?? "")}</span></label>`).join("")}</div>${tombol("Simpan lineup")}</form>`; };
    const lapor = x.lapor ? `<section class="card" style="background:var(--p2);margin-top:14px"><h3>Laporan dari ${h(ps(t, x.lapor.oleh)?.nama ?? x.lapor.nama)}</h3><p style="margin:6px 0">${x.lapor.urut ? x.lapor.urut.map((i, k) => `${k + 1}. ${nama(t, i)}`).join("<br>") : `${nama(t, x.a)} <b>${x.lapor.skor[0]} - ${x.lapor.skor[1]}</b> ${nama(t, x.b)}`}</p>${x.lapor.bukti ? `<img class="bukti" src="${c.urlBerkas(x.lapor.bukti)}" alt="Screenshot hasil">` : '<p class="mu">Tanpa screenshot.</p>'}${a ? `<div class="row"><button class="go" data-a="tmsah" data-id="${x.id}:ya">Sahkan</button><button data-a="tmsah" data-id="${x.id}:tidak">Tolak laporan</button></div>` : '<p class="mu">Menunggu pengesahan admin.</p>'}</section>` : "";
    c.buka(`<h2>${namaBabak(t, x)}</h2><p class="mu" style="margin:4px 0 12px">BO${x.bo ?? 1} · ${jadwalTeks(x)} · ${STL[x.status]}${x.jadwal?.link ? ` · <a class="au" href="${h(x.jadwal.link)}" target="_blank" rel="noopener">Tonton</a>` : ""}</p>
      ${x.ffa ? `<ol class="juara">${(x.urut ?? x.isi).map((i, k) => `<li>${logo(t, i, 28)}<b>${nama(t, i)}</b>${x.urut ? `<span class="mu">${(t.aturan.poin ?? POIN_FFA)[k] ?? 0} poin</span>` : ""}</li>`).join("")}</ol>` : `<div class="vs">${sisi(x.a)}<span class="skor-besar">${x.skor ? `${x.skor[0]} - ${x.skor[1]}` : "vs"}</span>${sisi(x.b)}</div>`}
      ${x.games ? `<p class="mu" style="margin-top:8px">Poin per gim: ${x.games.map((g) => { const p = poinAliansi(g); return p ? `${p[0]}-${p[1]}` : ""; }).join(", ")}</p>` : ""}${x.mvp ? `<p style="margin-top:8px">MVP: <b>${h(x.mvp)}</b></p>` : ""}${x.bukti ? `<img class="bukti" src="${c.urlBerkas(x.bukti)}" alt="Screenshot hasil">` : ""}
      ${lapor}
      ${siap && !x.lapor && (a || saya) ? `<section style="margin-top:16px">${formSkor()}</section>` : ""}
      ${siap && !x.lapor && saya ? lineupForm() : ""}
      ${a && x.status !== "batal" ? `<form id="tjwf" data-id="${x.id}" style="margin-top:16px"><h3>Jadwal pertandingan</h3><div class="grid"><label>Tanggal<input id="tj-t" type="date" value="${h(x.jadwal?.tgl ?? "")}"></label><label>Jam (WIB)<input id="tj-j" type="time" value="${h(x.jadwal?.jam ?? "20:00")}"></label><label>Best of<select id="tj-bo" ${x.status === "selesai" ? "disabled" : ""}>${opsi(["1", "3", "5", "7"], String(x.bo ?? 1))}</select></label><label style="grid-column:1/-1">Link siaran, boleh kosong<input id="tj-l" type="url" placeholder="https://" value="${h(x.jadwal?.link ?? "")}"></label></div>${tombol("Simpan jadwal")}</form>` : ""}
      ${a && x.status === "selesai" ? `<div class="row" style="margin-top:14px">${x.ffa ? "" : `<button data-a="tmmvp" data-id="${x.id}">Ubah MVP</button>`}<button data-a="tmkoreksi" data-id="${x.id}" id="tmkb">Koreksi hasil</button></div>` : ""}
      <button data-a="tutup" style="width:100%;margin-top:16px">Tutup</button>`);
  };

  /* ---------- formulir admin dan pendaftaran ---------- */
  const formTm = (id) => {
    const t = tm(id) ?? { id: 0, nama: "", game: "ML", format: "se", sumber: "daftar", musim: "Season 4", info: "", daftar: { buka: false, batas: "", kuota: 16 }, aturan: { bo: { grup: 1, utama: 1, semifinal: 3, final: 5, grandfinal: 5 }, reset: true, grup: { jumlah: 4, lolos: 2 }, swiss: 5, ronde: 4, isi: 8, ganti: 60 }, status: "daftar" };
    const e = ev(t) ?? { tgl: "", jam: "20:00", status: "draf" }, kunci = t.status !== "daftar", b = t.aturan.bo, BO = (k, l) => `<label>${l}<select id="tf-bo-${k}">${opsi(["1", "3", "5", "7"], String(b[k] ?? 1))}</select></label>`;
    c.buka(`<form id="tmf" data-id="${t.id}"><h2 style="margin-bottom:12px">${t.id ? "Atur turnamen" : "Buat turnamen"}</h2><div class="grid">
      <label style="grid-column:1/-1">Nama turnamen<input id="tf-n" required maxlength="50" value="${h(t.nama)}"></label>
      <label>Game<select id="tf-g" ${kunci ? "disabled" : ""}>${opsi([["ML", "Mobile Legends"], ["MCGG", "MCGG"]], t.game)}</select></label>
      <label>Format<select id="tf-f" ${kunci ? "disabled" : ""}>${opsi(Object.entries(FORMAT), t.format)}</select></label>
      <label data-ml>Peserta<select id="tf-s" ${kunci ? "disabled" : ""}>${opsi([["daftar", "Pendaftaran tim"], ["squad", "16 squad Season 4"]], t.sumber)}</select></label>
      <label>Musim, untuk statistik<input id="tf-m" maxlength="30" value="${h(t.musim)}"></label>
      <label>Tanggal mulai<input id="tf-t" type="date" required value="${h(e.tgl)}"></label><label>Jam (WIB)<input id="tf-j" type="time" required value="${h(e.jam)}"></label>
      <label>Tampil di aplikasi<select id="tf-st">${opsi([["draf", "Draf, hanya admin"], ["terbit", "Terbit"]], e.status === "draf" ? "draf" : "terbit")}</select></label>
      <label data-daftar>Kuota tim<input id="tf-k" type="number" min="2" max="256" value="${t.daftar.kuota}"></label>
      <label data-fmt="grup">Jumlah grup<input id="tf-gj" type="number" min="2" max="16" value="${t.aturan.grup?.jumlah ?? 4}"></label><label data-fmt="grup">Lolos per grup<input id="tf-gl" type="number" min="1" max="8" value="${t.aturan.grup?.lolos ?? 2}"></label>
      <label data-fmt="swiss">Jumlah ronde Swiss<input id="tf-sw" type="number" min="1" max="15" value="${t.aturan.swiss ?? 5}"></label>
      <label data-fmt="ffa">Jumlah ronde<input id="tf-r" type="number" min="1" max="20" value="${t.aturan.ronde ?? 4}"></label><label data-fmt="ffa">Pemain per lobi<input id="tf-i" type="number" min="2" max="8" value="${t.aturan.isi ?? 8}"></label>
      ${BO("grup", "Best of grup atau ronde")}${BO("utama", "Best of babak awal")}${BO("semifinal", "Best of semifinal")}${BO("final", "Best of final")}<span data-fmt="de">${BO("grandfinal", "Best of grand final")}</span>
      <label data-fmt="de" class="row" style="flex-wrap:nowrap;color:var(--ink)"><input id="tf-rs" type="checkbox" ${t.aturan.reset !== false ? "checked" : ""}> Grand final reset bila juara lower menang</label>
      <label>Batas ganti pemain (menit sebelum laga)<input id="tf-gt" type="number" min="0" max="1440" value="${t.aturan.ganti ?? 60}"></label>
      <label style="grid-column:1/-1">Keterangan dan aturan singkat<input id="tf-in" maxlength="200" value="${h(t.info)}"></label></div>
      <p class="mu" style="margin-top:10px" id="tf-ket"></p>${c.KAKI}${t.id && t.status === "daftar" ? `<button type="button" data-a="tmhapus" data-id="${t.id}" id="tmhb" style="width:100%;margin-top:8px;color:var(--red)">Hapus turnamen</button>` : ""}</form>`);
    aturForm();
  };
  const aturForm = () => {
    const f = document.querySelector("#tmf"); if (!f) return; const g = f.querySelector("#tf-g").value, fm = f.querySelector("#tf-f").value, src = f.querySelector("#tf-s");
    for (const o of f.querySelectorAll("#tf-f option")) o.disabled = o.value === "ffa" && g !== "MCGG";
    if (g !== "MCGG" && fm === "ffa") f.querySelector("#tf-f").value = "se";
    const fm2 = f.querySelector("#tf-f").value;
    f.querySelector("[data-ml]").hidden = g !== "ML"; if (g !== "ML") src.value = "daftar";
    for (const el of f.querySelectorAll("[data-fmt]")) el.hidden = el.dataset.fmt !== fm2;
    f.querySelector("[data-daftar]").hidden = src.value !== "daftar";
    f.querySelector("#tf-ket").textContent = g === "MCGG" && fm2 !== "ffa" ? "MCGG tim 4 lawan 4 (Alliance Battle): pemenang tiap gim ditentukan dari jumlah poin peringkat keempat pemain." : g === "MCGG" ? "Free For All: tiap lobi berisi sampai 8 pemain, peringkat menjadi poin (juara 1 dapat 8 poin)." : "";
  };
  const formDaftar = (id, p) => {
    const t = tm(id), [mn, mx] = t.format === "ffa" ? [1, 1] : t.game === "MCGG" ? [4, 5] : [5, 7], s = c.st().SAYA, n = t.game === "ML" ? 5 : t.format === "ffa" ? 1 : 4;
    const R = p?.roster ?? [], baris = (k) => { const r = R[k] ?? {}; return `<div class="baris-roster"><input id="tr-n${k}" ${k < mn ? "required" : ""} maxlength="18" placeholder="Nickname ${k + 1}" value="${h(r.nick ?? (k === 0 && !p ? s.nick : ""))}" aria-label="Nickname pemain ${k + 1}"><input id="tr-g${k}" ${k < mn ? "required" : ""} inputmode="numeric" pattern="[0-9]+" placeholder="ID game" value="${h(r.gid ?? (k === 0 && !p ? s.gid : ""))}" aria-label="ID game pemain ${k + 1}">${t.game === "ML" ? `<select id="tr-r${k}" aria-label="Role pemain ${k + 1}">${opsi(ROLES, r.role ?? ROLES[k % 5])}</select>` : ""}${n === 1 ? "" : `<label class="row" style="flex-wrap:nowrap;color:var(--ink)"><input type="checkbox" id="tr-i${k}" ${(r.inti ?? k < n) ? "checked" : ""}> Inti</label>`}</div>`; };
    c.buka(`<form id="${p ? "trof" : "tdf"}" data-id="${t.id}" data-pid="${p?.id ?? ""}"><h2>${p ? "Ubah roster" : t.format === "ffa" ? "Daftar turnamen" : "Daftarkan tim"}</h2><p class="mu" style="margin:6px 0 12px">${h(t.nama)}. ${s.demo ? "Ini data latihan, jangan isi data asli. " : ""}${t.format === "ffa" ? "Satu pemain." : `${mn} sampai ${mx} pemain, tandai ${n} pemain inti.`} Satu pemain hanya boleh di satu tim.</p><div class="grid">${t.format === "ffa" ? "" : `<label>Nama tim<input id="tr-nm" ${p ? "disabled" : "required"} maxlength="24" value="${h(p?.nama ?? "")}"></label>`}<label>Logo tim, boleh kosong<input type="file" accept="image/*" id="tr-logo"></label><label>Nomor WA kapten<input id="tr-wa" required inputmode="tel" pattern="[0-9+ \\-]{8,}" value="${h(p?.wa ?? s.wa)}"></label></div><div class="roster-isi" style="margin-top:12px">${Array.from({ length: mx }, (_, k) => baris(k)).join("")}</div>${c.KAKI.replace("Simpan", p ? "Simpan roster" : "Kirim pendaftaran")}</form>`);
  };
  const bacaRoster = (f, t) => { const mx = t.format === "ffa" ? 1 : t.game === "MCGG" ? 5 : 7, v = (i) => f.querySelector("#" + i)?.value.trim() ?? ""; const L = []; for (let k = 0; k < mx; k++) { if (!v(`tr-n${k}`) && !v(`tr-g${k}`)) continue; L.push({ nick: v(`tr-n${k}`), gid: v(`tr-g${k}`), role: v(`tr-r${k}`) || undefined, inti: t.format === "ffa" ? true : f.querySelector(`#tr-i${k}`).checked }); } return L; };

  /* ---------- tombol ---------- */
  const geser = (i, d) => { const t = tm(sel), u = [...t.urut], k = u.indexOf(+i), j = k + d; if (j < 0 || j >= u.length) return; [u[k], u[j]] = [u[j], u[k]]; return c.kirim("tm.seed", { tm: t.id, urut: u }); };
  const act = {
    tmbuka: (i) => { sel = +i; tab = tm(i)?.status === "daftar" ? "tim" : "bracket"; c.go("turnamen"); scrollTo(0, 0); }, tmtutup: () => { sel = null; c.go(); }, tmtab: (i) => { tab = i; c.go(); },
    tmform: (i) => formTm(+i), tmlaga: lagaDialog, tmdaftar: (i) => formDaftar(+i), tmroster: (i) => formDaftar(sel, tm(sel).peserta.find((p) => p.id === +i)),
    tmputus: (v) => { const [i, y] = v.split(":"); return c.kirim("tm.putus", { tm: sel, pid: +i, ya: y === "ya" }); }, tmmundur: (i) => c.kirim("tm.mundur", { tm: sel, pid: +i }),
    tmacak: () => c.kirim("tm.seed", { tm: sel, acak: true }), tmnaik: (i) => geser(i, -1), tmturun: (i) => geser(i, 1),
    tmmulai: async () => { if (await c.yakin("Mulai turnamen?", "Bracket dikunci dan susunan peserta tidak bisa diubah lagi.", "Mulai")) { if (await c.kirim("tm.mulai", { tm: sel })) tab = "bracket"; } },
    tmlanjut: () => c.kirim("tm.lanjut", { tm: sel }), tmhapus: async (i) => { if (await c.yakin("Hapus turnamen ini?", "Turnamen yang dihapus tidak bisa dikembalikan.", "Hapus", true)) if (c.tutupDlg(await c.kirim("tm.hapus", { id: +i }))) { sel = null; c.go(); } },
    tmsah: async (v) => { const [i, y] = v.split(":"); if (await c.kirim("tm.sahkan", { tm: sel, laga: +i, ya: y === "ya" })) lagaDialog(i); },
    tmkoreksi: async (i) => { if (await c.yakin("Koreksi hasil laga ini?", "Hasil laga sesudahnya ikut dihitung ulang.", "Koreksi")) if (await c.kirim("tm.koreksi", { tm: sel, laga: +i })) lagaDialog(i); },
    tmmvp: (i) => { const x = tm(sel).laga.find((z) => z.id === +i); c.buka(`<form id="tmvf" data-id="${x.id}"><h2 style="margin-bottom:12px">MVP pertandingan</h2><label>Nama MVP, kosongkan untuk menghapus<input id="tmv" maxlength="30" value="${h(x.mvp ?? "")}"></label>${c.KAKI}</form>`); },
  };
  const FORM = {
    tmf: (f, v) => { const g = v("tf-g"), id = +f.dataset.id || undefined; return c.kirim("tm.simpan", { id, nama: v("tf-n"), game: g, format: v("tf-f"), sumber: g === "ML" ? v("tf-s") : "daftar", musim: v("tf-m"), tgl: v("tf-t"), jam: v("tf-j"), status: v("tf-st"), kuota: +v("tf-k") || 16, info: v("tf-in"), buka: tm(id)?.daftar?.buka ?? false, batas: tm(id)?.daftar?.batas ?? "", bo: Object.fromEntries(["grup", "utama", "semifinal", "final", "grandfinal"].map((k) => [k, +v(`tf-bo-${k}`)])), reset: document.querySelector("#tf-rs").checked, grup: { jumlah: +v("tf-gj"), lolos: +v("tf-gl") }, swiss: +v("tf-sw"), ronde: +v("tf-r"), isi: +v("tf-i"), ganti: +v("tf-gt") }); },
    tdaf: (f, v) => c.kirim("tm.daftaratur", { tm: +f.dataset.id, buka: v("td-b") === "1", batas: v("td-t"), kuota: +v("td-k") }),
    tdf: async (f, v) => { const t = tm(f.dataset.id); let logo = null; const g = f.querySelector("#tr-logo").files[0]; if (g && !(logo = await c.unggah(g, "foto", 400))) return false; return c.kirim("tm.daftar", { tm: t.id, nama: v("tr-nm"), wa: v("tr-wa"), logo, roster: bacaRoster(f, t) }); },
    trof: async (f, v) => { const t = tm(f.dataset.id); let logo; const g = f.querySelector("#tr-logo").files[0]; if (g && !(logo = await c.unggah(g, "foto", 400))) return false; return c.kirim("tm.roster", { tm: t.id, pid: +f.dataset.pid, wa: v("tr-wa"), roster: bacaRoster(f, t), ...(logo ? { logo } : {}) }); },
    tskf: async (f, v) => { const t = tm(sel), x = t.laga.find((z) => z.id === +f.dataset.id); let bukti = null; const g = f.querySelector("#tsbukti")?.files[0]; if (g && !(bukti = await c.unggah(g, "foto", 1300))) return false;
      const a = { tm: t.id, laga: x.id, bukti };
      if (x.ffa) a.urut = x.isi.map((_, k) => +v(`tsu-${k}`)); else if (t.aturan.aliansi) a.games = Array.from({ length: x.bo }, (_, k) => v(`tsg-${k}`)).filter(Boolean).map((s) => s.split(/[^0-9]+/).filter(Boolean).map(Number)); else { a.skor = [+v("tsa"), +v("tsb")]; if (f.querySelector("#tsm")) a.mvp = v("tsm"); }
      return c.kirim("tm.lapor", a); },
    tjwf: (f, v) => c.kirim("tm.jadwal", { tm: sel, laga: +f.dataset.id, tgl: v("tj-t"), jam: v("tj-j"), link: v("tj-l"), bo: +v("tj-bo") }),
    tmvf: (f, v) => c.kirim("tm.mvp", { tm: sel, laga: +f.dataset.id, mvp: v("tmv") }),
    tluf: (f) => c.kirim("tm.lineup", { tm: sel, laga: +f.dataset.id, inti: [...f.querySelectorAll("[name=lu]:checked")].map((x) => +x.value) }),
  };
  /** perubahan isian yang perlu ditangani langsung */
  const ubah = (t) => {
    if (["tf-g", "tf-f", "tf-s"].includes(t.id)) aturForm();
    if (t.id === "tm-musim") { musim = t.value; c.go(); }
    if (t.dataset.aliansi !== undefined) { const p = poinAliansi(t.value.split(/[^0-9]+/).filter(Boolean).map(Number)), out = document.querySelector(`#tsp-${t.id.split("-")[1]}`); if (out) out.textContent = p ? `Poin ${p[0]} lawan ${p[1]}` : t.value ? "Isi empat peringkat berbeda dari 1 sampai 8" : ""; }
  };
  /** kartu pendaftaran turnamen untuk halaman Pendaftaran */
  const kartuDaftar = () => T().filter((t) => bukaDaftar(t) && t.sumber === "daftar").map((t) => `<section class="card daftar-kartu"><div class="row"><h2 style="margin-right:auto">${h(t.nama)}</h2><span class="tag">Dibuka</span></div><p class="mu" style="margin:4px 0 10px">${FORMAT[t.format]} · ${t.game === "MCGG" ? "MCGG" : "Mobile Legends"}${t.daftar.batas ? ` · sampai ${c.tglS(t.daftar.batas)}` : ""} · ${t.peserta.filter((p) => p.status === "diterima").length}/${t.daftar.kuota} ${t.format === "ffa" ? "pemain" : "tim"}</p>${t.peserta.some((p) => p.milik && ["menunggu", "diterima"].includes(p.status)) ? `<button data-a="tmbukahal" data-id="${t.id}">Lihat ${t.format === "ffa" ? "pendaftaranku" : "timku"}</button>` : `<button class="go" data-a="tmdaftar" data-id="${t.id}">Daftar ${t.format === "ffa" ? "" : "tim "}sekarang</button>`}</section>`).join("");
  act.tmbukahal = (i) => { sel = +i; tab = "tim"; c.go("turnamen"); scrollTo(0, 0); };
  /** pilihan turnamen dan laga di ruang kendali siaran */
  const siarPilih = (SIAR) => { const L = T().filter((t) => t.status !== "daftar"), t = L.find((z) => z.id === SIAR?.tm) ?? L[0];
    if (!L.length) return `<section class="card" style="margin-top:14px"><h2>Turnamen</h2><p class="mu" style="margin-top:6px">Pertandingan, bracket, dan klasemen aktif setelah ada turnamen yang dimulai.</p></section>`;
    const X = t ? t.laga.filter((x) => !x.ffa && x.a > 0 && x.b > 0 && x.status !== "batal") : [];
    return `<section class="card" style="margin-top:14px"><h2>Turnamen di layar</h2><div class="grid" style="margin-top:10px"><label>Turnamen<select id="sp-t">${opsi(L.map((z) => [String(z.id), z.nama]), String(t?.id ?? ""))}</select></label><label>Pertandingan<select id="sp-l">${opsi(X.map((x) => [String(x.id), `${namaBabak(t, x)}: ${ps(t, x.a)?.nama} vs ${ps(t, x.b)?.nama}`]), String(SIAR?.laga ?? X.find((x) => x.status === "siap")?.id ?? ""))}</select></label></div><p class="mu" style="margin-top:6px">Pilih dulu, lalu tekan Pertandingan, Bracket, atau Klasemen.</p></section>`; };
  /** halaman MCGG: turnamen MCGG, leaderboard poin per musim, dan penjelasan format */
  const mcgg = () => {
    const L = T().filter((t) => t.game === "MCGG").sort((a, b) => ["jalan", "daftar", "selesai"].indexOf(a.status) - ["jalan", "daftar", "selesai"].indexOf(b.status) || b.id - a.id);
    const M = [...new Set(L.filter((t) => t.format === "ffa" && t.musim).map((t) => t.musim))]; if (!M.includes(musim)) musim = M[0] ?? "";
    const row = {};
    for (const t of L.filter((t) => t.format === "ffa" && t.musim === musim && t.laga.length)) for (const r of klasemenFFA(t, t.urut)) { const n = ps(t, r.id)?.nama; if (!n || !r.main) continue; const x = (row[n.toLowerCase()] ??= { n, poin: 0, main: 0, juara: 0, turnamen: 0 }); x.poin += r.poin; x.main += r.main; x.juara += r.juara; x.turnamen++; }
    const R = Object.values(row).sort((a, b) => b.poin - a.poin || b.juara - a.juara);
    return `<div class="row" style="margin-bottom:6px"><h1 style="margin-right:auto">MCGG</h1>${adm() ? '<button class="go" data-a="mcggbuat">Buat turnamen MCGG</button>' : ""}</div><p class="mu" style="margin-bottom:16px">Magic Chess Go Go di Pak Login Pak.</p>
    <div class="alur"><div><b>Free For All</b>Delapan pemain per lobi. Peringkat menjadi poin: juara 1 dapat 8, juara 8 dapat 1.</div><div><b>Leaderboard</b>Poin dari semua turnamen Free For All dijumlah per musim.</div><div><b>Tim 4 lawan 4</b>Mode Alliance Battle. Poin peringkat keempat pemain dijumlah, terbanyak menang.</div><div><b>Bracket</b>Tim 4 lawan 4 bisa dipakai di gugur, double elimination, Swiss, atau grup.</div></div>
    <h2 style="margin:20px 0 12px">Turnamen</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))">${L.map(kartuTurnamen).join("") || '<p class="card">Belum ada turnamen MCGG.</p>'}</div>
    <div class="row" style="margin:28px 0 12px"><h2 style="margin-right:auto">Leaderboard poin</h2>${M.length > 1 ? `<select id="tm-musim" style="width:auto" aria-label="Musim">${opsi(M, musim)}</select>` : musim ? `<span class="tag">${h(musim)}</span>` : ""}</div>
    ${R.length ? `<div class="card scroll"><table class="klasemen"><thead><tr><th>#</th><th>Pemain</th><th>Poin</th><th>Gim</th><th>Juara 1</th><th>Turnamen</th></tr></thead><tbody>${R.map((r, i) => `<tr><td>${i + 1}</td><td><b>${h(r.n)}</b></td><td><b class="au">${r.poin}</b></td><td>${r.main}</td><td>${r.juara}</td><td>${r.turnamen}</td></tr>`).join("")}</tbody></table></div>` : '<p class="card">Leaderboard terisi setelah ada hasil turnamen Free For All.</p>'}`;
  };
  act.mcggbuat = () => { formTm(0); const g = document.querySelector("#tf-g"); g.value = "MCGG"; document.querySelector("#tf-f").value = "ffa"; aturForm(); };
  return { halaman, act, FORM, ubah, kartuDaftar, siarPilih, mcgg, reset: () => { sel = null; } };
}
