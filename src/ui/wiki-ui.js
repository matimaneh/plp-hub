// PLP Wiki: ensiklopedia hero MLBB untuk semua member. Data statis, tidak lewat server.
// Data counter dan build (sekitar 200 KB) baru dimuat saat halaman dibuka.
import { cariHero, SEMUA_HERO } from '../shared/hero.js';

const ROLE = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
const LANE = { 'Exp Lane': 'EXP', 'Gold Lane': 'Gold', 'Mid Lane': 'Mid', Jungle: 'Jungle', Roam: 'Roam' };
const TIER = ['SS', 'S', 'A', 'B', 'C', 'D'];
const URUT = { tier: 'Tier', wr: 'Win rate', pr: 'Pick rate', br: 'Ban rate', nama: 'Nama' };
/** nama file ikon item di public/item, sama dengan cara pengambilannya */
const slugItem = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tgl = (s) => new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const pct = (v) => `${v.toFixed(1)}%`;

export function buatWikiUI(c) {
  const { h } = c;
  let det = null, muat = null, gagal = false, sel = '', q = '', r = '', lane = '', urut = 'tier';

  const ambil = () => {
    if (det || muat) return;
    muat = import('../shared/hero-detail.json').then((m) => { det = m.default; }, () => { gagal = true; }).finally(() => { muat = null; c.go(); });
  };
  const tierOf = (x) => det?.hero[x.nama]?.tier ?? '';
  const tier = (t, besar) => (t ? `<span class="wk-tier wk-t-${t.toLowerCase()}${besar ? ' besar' : ''}" title="Tier ${h(t)}">${h(t)}</span>` : '<span class="wk-tier kosong">–</span>');
  const foto = (x, uk) => `<img src="${x.gambar}" alt="" width="${uk}" height="${uk}" loading="lazy" decoding="async">`;
  const lanes = (x) => x.lane.map((l) => LANE[l] ?? h(l)).join(' · ');

  /* peringkat win rate untuk konteks di halaman hero */
  const peringkat = (x) => [...SEMUA_HERO].sort((a, b) => b.statistik.win_rate - a.statistik.win_rate).findIndex((z) => z.nama === x.nama) + 1;

  /* daftar */
  const cocok = () => {
    const k = q.toLowerCase().replace(/[^a-z0-9]/g, '');
    const L = SEMUA_HERO.filter((x) => (!r || x.role.includes(r)) && (!lane || x.lane.includes(lane)) && (!k || x.slug.replace(/-/g, '').includes(k)));
    const ti = (x) => { const i = TIER.indexOf(tierOf(x)); return i < 0 ? 9 : i; };
    const f = { nama: (a, b) => a.nama.localeCompare(b.nama), wr: (a, b) => b.statistik.win_rate - a.statistik.win_rate, pr: (a, b) => b.statistik.pick_rate - a.statistik.pick_rate, br: (a, b) => b.statistik.ban_rate - a.statistik.ban_rate, tier: (a, b) => ti(a) - ti(b) || b.statistik.win_rate - a.statistik.win_rate };
    return L.sort(f[urut] ?? f.tier);
  };
  const wrKelas = (v) => (v >= 52 ? 'naik' : v < 48 ? 'turun' : '');
  const baris = () => {
    const L = cocok();
    if (!L.length) return '<p class="mu wk-kosong">Tidak ada hero yang cocok dengan saringan ini.</p>';
    return `<p class="wk-jumlah">${L.length} hero</p><ol class="wk-tabel" aria-label="Daftar hero">${L.map((x, i) => { const s = x.statistik; return `<li><button data-a="wkbuka" data-id="${h(x.nama)}">
<span class="wk-no">${i + 1}</span>${foto(x, 40)}<span class="wk-nm"><b>${h(x.nama)}</b><small>${x.role.map(h).join(' / ')} · ${lanes(x)}</small></span>${tier(tierOf(x))}
<span class="wk-n wr ${wrKelas(s.win_rate)}"><small>WR</small>${pct(s.win_rate)}</span><span class="wk-n pr"><small>PR</small>${pct(s.pick_rate)}</span><span class="wk-n br"><small>BR</small>${pct(s.ban_rate)}</span></button></li>`; }).join('')}</ol>`;
  };
  const daftar = () => `<header class="wk-kepala"><p class="wk-label">Ensiklopedia hero</p><h1>PLP Wiki</h1><p class="mu">Statistik, matchup, dan build ${SEMUA_HERO.length} hero Mobile Legends.</p></header>
  <section class="wk-alat" aria-label="Saring dan urutkan">
    <label class="wk-cari"><span class="sr">Cari hero</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input id="wq" type="search" autocomplete="off" placeholder="Cari hero" value="${h(q)}"></label>
    <div class="wk-chip" role="group" aria-label="Saring role">${['', ...ROLE].map((x) => `<button data-a="wkrole" data-id="${x}" aria-pressed="${r === x}">${x || 'Semua role'}</button>`).join('')}</div>
    <div class="wk-pilih"><label>Lane<select id="wlane"><option value="">Semua lane</option>${Object.entries(LANE).map(([k, v]) => `<option value="${k}" ${lane === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Urutkan<select id="wurut">${Object.entries(URUT).map(([k, v]) => `<option value="${k}" ${urut === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
  </section>
  <div class="wk-kolom" aria-hidden="true"><span>#</span><span>Hero</span><span>Tier</span><span>Win rate</span><span>Pick rate</span><span>Ban rate</span></div>
  <div id="wk-kisi">${baris()}</div>${sumber()}`;

  /* satu hero */
  const matchup = (judul, ket, L, jenis) => {
    const maks = Math.max(1, ...(L ?? []).map((o) => o.skor));
    return `<section class="wk-blok wk-${jenis}"><header><h2>${judul}</h2><p>${ket}</p></header>${L?.length
      ? `<ol class="wk-mu">${L.map((o, i) => { const x = cariHero(o.nama); return `<li><button data-a="wkbuka" data-id="${h(o.nama)}"><span class="wk-no">${i + 1}</span>${x ? foto(x, 32) : '<span class="wk-ph"></span>'}<span class="wk-mn">${h(o.nama)}</span><span class="wk-bar" aria-hidden="true"><i style="width:${Math.max(4, (o.skor / maks) * 100).toFixed(0)}%"></i></span><span class="wk-sk">${o.skor.toFixed(1)}</span></button></li>`; }).join('')}</ol>`
      : '<p class="mu">Belum ada data.</p>'}</section>`;
  };
  const build = (b) => `<section class="wk-blok wk-build"><header><h2>Build inti</h2><p>Urutan item dan battle spell yang disarankan.</p></header>${b
    ? `<ol class="wk-item">${b.item.map((i, n) => `<li><span class="wk-slot"><img src="/item/${slugItem(i)}.webp" alt="" width="48" height="48" loading="lazy" decoding="async"><em>${n + 1}</em></span><span>${h(i)}</span></li>`).join('')}</ol>${b.battle_spell ? `<p class="wk-spell"><span>Battle spell</span><b>${h(b.battle_spell)}</b></p>` : ''}`
    : '<p class="mu">Belum ada build untuk hero ini.</p>'}</section>`;
  const statKotak = (label, v, ket, kelas = '') => `<div class="wk-stat ${kelas}"><dt>${label}</dt><dd>${pct(v)}</dd>${ket ? `<small>${ket}</small>` : ''}</div>`;
  const satu = () => {
    const x = cariHero(sel), d = det.hero[x.nama] ?? {}, s = x.statistik, sel50 = s.win_rate - 50;
    return `<button class="wk-balik" data-a="wkbuka" data-id=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Semua hero</button>
    <section class="wk-profil">
      <div class="wk-id">${foto(x, 96)}<div><p class="wk-label">${x.role.map(h).join(' / ')}</p><h1>${h(x.nama)}</h1><p class="mu">${x.lane.map(h).join(', ')}</p>
      <ul class="wk-tag">${x.spesialis.map((t) => `<li>${h(t)}</li>`).join('')}</ul></div>${tier(d.tier, true)}</div>
      <dl class="wk-stats">${statKotak('Win rate', s.win_rate, `${sel50 >= 0 ? '+' : ''}${sel50.toFixed(1)} dari 50% · peringkat ${peringkat(x)} dari ${SEMUA_HERO.length}`, wrKelas(s.win_rate))}${statKotak('Pick rate', s.pick_rate)}${statKotak('Ban rate', s.ban_rate)}</dl>
    </section>
    <div class="wk-grid">
      ${matchup('Counter', `Hero yang unggul melawan ${h(x.nama)}. Hindari atau ban.`, d.counter, 'lawan')}
      ${matchup('Unggul melawan', `Hero yang biasa dikalahkan ${h(x.nama)}.`, d.kuat_melawan, 'unggul')}
      ${matchup('Sinergi', `Rekan satu tim dengan hasil terbaik.`, d.sinergi, 'sinergi')}
      ${build(d.build)}
    </div>${sumber(true)}`;
  };
  const sumber = (skor) => (det ? `<p class="wk-sumber">Sumber: mlbb.io, diambil ${tgl(det.diambil)}. Win, pick, dan ban rate untuk semua rank, 1 hari terakhir.${skor ? ' Angka di samping bar adalah skor matchup: makin besar, makin kuat pengaruhnya.' : ''} Gambar hero dan item milik Moonton.</p>` : '');

  const halaman = () => {
    if (!det) { ambil(); return `<header class="wk-kepala"><p class="wk-label">Ensiklopedia hero</p><h1>PLP Wiki</h1></header><p class="card">${gagal ? 'Data wiki gagal dimuat. Periksa koneksi lalu buka halaman ini lagi.' : 'Memuat data hero...'}</p>`; }
    return sel && cariHero(sel) ? satu() : daftar();
  };
  const segarDaftar = () => { const k = document.getElementById('wk-kisi'); if (k) k.innerHTML = baris(); };
  const act = {
    wkbuka: (n) => { sel = n ?? ''; c.go(); scrollTo(0, 0); },
    wkrole: (x) => { r = x ?? ''; c.go(); },
  };
  /* ketikan dan pilihan hanya mengganti daftar, supaya kotak cari tidak kehilangan fokus */
  const ubah = (t) => {
    if (t.id === 'wq') { q = t.value; segarDaftar(); return true; }
    if (t.id === 'wlane') { lane = t.value; segarDaftar(); return true; }
    if (t.id === 'wurut') { urut = t.value; segarDaftar(); return true; }
    return false;
  };
  /** dipanggil dari tautan hero andalan di kartu pemain */
  const pilih = (n) => { sel = cariHero(n)?.nama ?? ''; };
  return { halaman, act, ubah, pilih };
}
