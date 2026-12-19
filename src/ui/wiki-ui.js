// PLP Wiki: ensiklopedia hero MLBB untuk semua member. Data statis, tidak lewat server.
// Data counter dan build (sekitar 200 KB) baru dimuat saat halaman dibuka.
import { cariHero, SEMUA_HERO } from '../shared/hero.js';

const ROLE = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
const LANE = { 'Exp Lane': 'EXP', 'Gold Lane': 'Gold', 'Mid Lane': 'Mid', Jungle: 'Jungle', Roam: 'Roam' };
const KELAS_TIER = { SS: 'ss', S: 's', A: 'a', B: 'b', C: 'c', D: 'd' };
/** nama file ikon item di public/item, sama dengan cara pengambilannya */
const slugItem = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tgl = (s) => new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

export function buatWikiUI(c) {
  const { h } = c;
  let det = null, muat = null, gagal = false, sel = '', q = '', r = '';

  const ambil = () => {
    if (det || muat) return;
    muat = import('../shared/hero-detail.json').then((m) => { det = m.default; }, () => { gagal = true; }).finally(() => { muat = null; c.go(); });
  };
  const tier = (t) => (t ? `<span class="wk-tier wk-t-${KELAS_TIER[t] ?? 'c'}" aria-label="Tier ${h(t)}">${h(t)}</span>` : '');
  const foto = (x, uk) => `<img src="${x.gambar}" alt="" width="${uk}" height="${uk}" loading="lazy" decoding="async">`;

  /* daftar */
  const cocok = () => {
    const k = q.toLowerCase().replace(/[^a-z0-9]/g, '');
    return SEMUA_HERO.filter((x) => (!r || x.role.includes(r)) && (!k || x.slug.replace(/-/g, '').includes(k)));
  };
  const kisi = () => {
    const L = cocok();
    return L.length
      ? L.map((x) => `<button class="wk-kartu" data-a="wkbuka" data-id="${h(x.nama)}">${foto(x, 64)}<b>${h(x.nama)}</b><span>${x.lane.map((l) => LANE[l] ?? h(l)).join(' · ')}</span>${tier(det?.hero[x.nama]?.tier)}</button>`).join('')
      : '<p class="mu">Tidak ada hero yang cocok.</p>';
  };
  const daftar = () => `<div class="wk-kepala"><h1>PLP Wiki</h1><p class="mu">${SEMUA_HERO.length} hero Mobile Legends: siapa yang mengalahkan siapa, teman satu tim terbaik, dan build pilihan.</p></div>
  <div class="wk-saring"><label class="wk-cari">Cari hero<input id="wq" type="search" autocomplete="off" placeholder="Misalnya Ling" value="${h(q)}"></label>
  <div class="wk-chip" role="group" aria-label="Saring role">${['', ...ROLE].map((x) => `<button data-a="wkrole" data-id="${x}" aria-pressed="${r === x}">${x || 'Semua'}</button>`).join('')}</div></div>
  <div class="wk-kisi" id="wk-kisi">${kisi()}</div>${sumber()}`;

  /* satu hero */
  const barisan = (judul, ket, L) => `<section class="card wk-blok"><h2>${judul}</h2><p class="mu">${ket}</p>${L?.length
    ? `<ol class="wk-lawan">${L.map((o) => { const x = cariHero(o.nama); return `<li><button data-a="wkbuka" data-id="${h(o.nama)}">${x ? foto(x, 44) : ''}<span>${h(o.nama)}</span></button></li>`; }).join('')}</ol>`
    : '<p class="mu">Belum ada data.</p>'}</section>`;
  const build = (b) => `<section class="card wk-blok"><h2>Build pilihan</h2>${b
    ? `<ol class="wk-item">${b.item.map((i) => `<li><img src="/item/${slugItem(i)}.webp" alt="" width="40" height="40" loading="lazy" decoding="async"><span>${h(i)}</span></li>`).join('')}</ol><p class="wk-meta">${b.battle_spell ? `Battle spell <b>${h(b.battle_spell)}</b> · ` : ''}Disusun ${h(b.penyusun ?? 'komunitas')}${b.dibuat ? `, ${tgl(b.dibuat)}` : ''}</p>`
    : '<p class="mu">Belum ada build untuk hero ini.</p>'}</section>`;
  const satu = () => {
    const x = cariHero(sel), d = det.hero[x.nama] ?? {}, s = x.statistik;
    return `<button class="wk-balik" data-a="wkbuka" data-id="">← Semua hero</button>
    <section class="wk-profil">${foto(x, 112)}<div><p class="wk-role">${x.role.map(h).join(' · ')}</p><h1>${h(x.nama)} ${tier(d.tier)}</h1>
    <p class="mu">${x.lane.map(h).join(', ')} · ${x.spesialis.map(h).join(', ')}</p>
    <dl class="wk-angka"><div><dt>Win rate</dt><dd>${s.win_rate.toFixed(1)}%</dd></div><div><dt>Pick rate</dt><dd>${s.pick_rate.toFixed(1)}%</dd></div><div><dt>Ban rate</dt><dd>${s.ban_rate.toFixed(1)}%</dd></div></dl></div></section>
    <div class="wk-dua">${barisan('Diwaspadai', `Hero yang paling sering mengalahkan ${h(x.nama)}, dari yang paling berat.`, d.counter)}
    ${barisan('Mangsa empuk', `Hero yang biasa dikalahkan ${h(x.nama)}.`, d.kuat_melawan)}
    ${barisan('Teman satu tim', `Hero yang tampil lebih baik satu tim dengan ${h(x.nama)}.`, d.sinergi)}
    ${build(d.build)}</div>${sumber()}`;
  };
  const sumber = () => (det ? `<p class="wk-sumber">Data dari mlbb.io, diambil ${tgl(det.diambil)}. Angka win, pick, dan ban rate untuk semua rank, 1 hari terakhir. Gambar hero milik Moonton.</p>` : '');

  const halaman = () => {
    if (!det) { ambil(); return `<div class="wk-kepala"><h1>PLP Wiki</h1></div><p class="card">${gagal ? 'Data wiki gagal dimuat. Periksa koneksi lalu buka halaman ini lagi.' : 'Membuka kitab hero...'}</p>`; }
    return sel && cariHero(sel) ? satu() : daftar();
  };
  const act = {
    wkbuka: (n) => { sel = n ?? ''; c.go(); scrollTo(0, 0); },
    wkrole: (x) => { r = x ?? ''; c.go(); },
  };
  /* ketikan pencarian hanya mengganti kisi, supaya kotak cari tidak kehilangan fokus */
  const ubah = (t) => { if (t.id !== 'wq') return; q = t.value; const k = document.getElementById('wk-kisi'); if (k) k.innerHTML = kisi(); };
  /** dipanggil dari tautan hero andalan di kartu pemain */
  const pilih = (n) => { sel = cariHero(n)?.nama ?? ''; };
  return { halaman, act, ubah, pilih };
}
