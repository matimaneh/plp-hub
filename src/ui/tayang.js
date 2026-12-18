// Halaman tayangan untuk OBS: tanpa menu, tanpa tombol, hanya mengikuti adegan yang dipilih caster.
import { buatWajah } from "./wajah.js";
import { detak, gambarAdegan, pasPas } from "./adegan.js";

export function pasangTayang(wadah) {
  const q = new URLSearchParams(location.search), k = q.get("k") ?? "", ruang = q.get("ruang"), latihan = q.get("latihan");
  const sambungan = `tayang=${encodeURIComponent(k)}${ruang ? `&ruang=${encodeURIComponent(ruang)}` : ""}${latihan ? `&latihan=${encodeURIComponent(latihan)}` : ""}`;
  const h = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const urlBerkas = (i) => `/api/berkas/${encodeURIComponent(i)}?${sambungan}`;
  const face = buatWajah(urlBerkas, h);
  const inisial = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const logo = (x, z) => x?.logo ? `<img class="logo-sq" src="${urlBerkas(x.logo)}" alt="" style="width:${z}px;height:${z}px">` : `<span class="logo-sq" style="width:${z}px;height:${z}px;font-size:${Math.round(z * 0.38)}px">${h(inisial(x?.name ?? x?.nama))}</span>`;
  let S = null, B = null, SIAR = null, TM = [], selisih = 0, ws = null, tutup = false, coba = 0, ulang;
  const x = () => ({ S, B, SIAR, TM, now: Date.now() + selisih, face, h, logo, logoPlp: "/logo.webp" });
  wadah.innerHTML = `<div class="tyg-bingkai"><div id="tyg"></div></div><p id="tyg-pesan" hidden></p>`;
  if (q.get("latar") === "transparan") document.documentElement.classList.add("tyg-bening");
  const skala = () => { const z = Math.min(innerWidth / 1920, innerHeight / 1080); const b = wadah.querySelector(".tyg-bingkai"); b.style.transform = `scale(${z})`; b.style.left = `${(innerWidth - 1920 * z) / 2}px`; b.style.top = `${(innerHeight - 1080 * z) / 2}px`; };
  const gambar = () => { if (!SIAR) return; const el = wadah.querySelector("#tyg"); el.innerHTML = gambarAdegan(x()); if (q.get("latar") === "transparan") el.firstElementChild.classList.add("bening"); detak(el, x()); pasPas(el); };
  const pesan = (t) => { const p = wadah.querySelector("#tyg-pesan"); p.hidden = !t; p.textContent = t; };
  const sambung = () => {
    if (tutup) return;
    ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws?${sambungan}`);
    ws.onopen = () => { coba = 0; pesan(""); };
    ws.onmessage = (e) => {
      if (e.data === "pong") return; const m = JSON.parse(e.data); if (m.t !== "data") return; selisih = m.now - Date.now(); const d = m.d;
      if (d.lelang) S = { ...S, ...d.lelang }; if (d.pemain) S = { ...S, players: d.pemain }; if (d.squad) S = { ...S, squads: d.squad.squads };
      if (d.siaran) B = d.siaran; if (d.siar) SIAR = d.siar; if (d.turnamen) TM = d.turnamen;
      gambar();
    };
    ws.onclose = (e) => { if (tutup) return; if (e.code === 4003) return pesan("Link tayangan sudah diganti. Pasang link baru dari ruang kendali caster."); pesan(""); ulang = setTimeout(sambung, Math.min(10e3, 500 * 2 ** ++coba)); };
  };
  if (!/^[a-f0-9]{36}$/.test(k)) pesan("Link tayangan tidak lengkap. Salin ulang dari ruang kendali caster."); else sambung();
  skala(); addEventListener("resize", skala);
  const jam = setInterval(() => { const el = wadah.querySelector("#tyg"); if (el?.firstElementChild) detak(el, x()); }, 100);
  const nadi = setInterval(() => ws?.readyState === 1 && ws.send("ping"), 25e3);
  return () => { tutup = true; clearInterval(jam); clearInterval(nadi); clearTimeout(ulang); ws?.close(); removeEventListener("resize", skala); };
}
