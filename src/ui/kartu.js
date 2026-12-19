// Kartu pemain bergaya mutiara platinum: lencana heksagon tier, cincin rating, pentagon, hero andalan, peringkat statistik.
import { cariHero } from '../shared/hero.js';
import { GRUP, gaya, LENCANA_AWAL, lencanaUtama, namaGrup, peringkatGrup, rataGrup, rating, STAT, SUMBU, top } from '../shared/profil.js';

/** gradasi logam dipasang sekali di halaman, lalu dipakai semua kartu lewat url(#...) */
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<linearGradient id="kpEmas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".25" stop-color="#e2b15a"/><stop offset=".5" stop-color="#9c6512"/><stop offset=".72" stop-color="#f3d391"/><stop offset="1" stop-color="#8a5712"/></linearGradient>
<linearGradient id="kpEmasT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c48a2c"/><stop offset=".5" stop-color="#7a4c0c"/><stop offset="1" stop-color="#5a3606"/></linearGradient>
<linearGradient id="kpPerak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#c4cad4"/><stop offset=".5" stop-color="#7a8494"/><stop offset=".75" stop-color="#eef1f5"/><stop offset="1" stop-color="#8790a0"/></linearGradient>
<linearGradient id="kpPerunggu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe0c4"/><stop offset=".3" stop-color="#c98a55"/><stop offset=".5" stop-color="#7c4620"/><stop offset=".75" stop-color="#e7b48a"/><stop offset="1" stop-color="#83491f"/></linearGradient>
<linearGradient id="kpAbu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset=".5" stop-color="#9a9a9a"/><stop offset="1" stop-color="#cfcfcf"/></linearGradient>
<radialGradient id="kpIsi" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f7ecd4"/></radialGradient>
<linearGradient id="kpArea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d38e" stop-opacity=".55"/><stop offset="1" stop-color="#BA7517" stop-opacity=".35"/></linearGradient>
</defs></svg>`;

const WARNA = { SSS: ['kpEmas', 'url(#kpEmasT)'], S: ['kpEmas', 'url(#kpEmasT)'], A: ['kpPerak', '#4b5563'], B: ['kpPerunggu', '#6b3a16'], N: ['kpAbu', '#5f5f5f'] };

/** lencana heksagon tier. Tanpa tier: heksagon abu-abu bertulisan "?" */
export const hexTier = (t, z = 70, label = true) => {
  const [g, isi] = WARNA[t] ?? ['kpAbu', '#8a8a8a'], f = t === 'SSS' ? 19 : 26, y = label ? (t === 'SSS' ? 54 : 57) : (t === 'SSS' ? 57 : 60);
  return `<svg class="kp-hex" width="${z}" height="${z}" viewBox="0 0 100 100" role="img" aria-label="Tier ${t ?? 'belum ada'}"><polygon points="50,6 88,28 88,72 50,94 12,72 12,28" fill="url(#${g})"/><polygon points="50,12 83,31 83,69 50,88 17,69 17,31" fill="url(#kpIsi)"/><g stroke="${t === 'A' || t === 'N' || !t ? '#d5dbe5' : t === 'B' ? '#e3b996' : '#e2c07c'}" stroke-width=".7" fill="none"><polygon points="50,22 74,36 74,64 50,78 26,64 26,36"/><path d="M50 12v10M83 31l-9 5M83 69l-9-5M50 88V78M17 69l9-5M17 31l9 5"/></g><polygon points="50,12 83,31 50,22 17,31" fill="#fff" opacity=".35"/><text x="50" y="${y}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="${f}" font-weight="700" letter-spacing="${t === 'SSS' ? 1.5 : 0}" fill="${isi}">${t ?? '?'}</text>${label ? '<text x="50" y="66" text-anchor="middle" font-size="7" letter-spacing="2.5" fill="#8a6a2c">TIER</text>' : ''}</svg>`;
};

/** cincin rating 0 sampai 100 dengan garis skala seperti jam */
export const cincin = (r, z = 72) => {
  const k = 2 * Math.PI * 29, isi = r == null ? 0 : Math.max(0, Math.min(100, r)) / 100 * k;
  const skala = Array.from({ length: 12 }, (_, i) => { const a = (i * 30 - 90) * Math.PI / 180; return `<line x1="${(40 + 35 * Math.cos(a)).toFixed(1)}" y1="${(40 + 35 * Math.sin(a)).toFixed(1)}" x2="${(40 + 32 * Math.cos(a)).toFixed(1)}" y2="${(40 + 32 * Math.sin(a)).toFixed(1)}"/>`; }).join('');
  return `<svg class="kp-cincin" width="${z}" height="${z}" viewBox="0 0 80 80" role="img" aria-label="Rating ${r ?? 'belum ada'} dari 100"><circle cx="40" cy="40" r="37" fill="none" stroke="url(#kpPerak)" stroke-width="1.4"/><g stroke="#b8c0cc" stroke-width="1">${skala}</g><circle cx="40" cy="40" r="29" fill="#fff"/><circle cx="40" cy="40" r="29" fill="none" stroke="#e6e9ef" stroke-width="5"/>${r == null ? '' : `<circle cx="40" cy="40" r="29" fill="none" stroke="url(#kpEmas)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${isi.toFixed(1)} ${k.toFixed(1)}" transform="rotate(-90 40 40)"/>`}<text x="40" y="29" text-anchor="middle" font-size="6" letter-spacing="1.8" fill="#56627a">RATING</text><text x="40" y="47" text-anchor="middle" font-family="'Times New Roman',serif" font-size="20" font-weight="700" fill="#0b1c38">${r ?? '-'}</text><text x="40" y="56" text-anchor="middle" font-size="6.5" fill="#8790a0">/ 100</text></svg>`;
};

/* skala pentagon dimulai dari 50, bukan 0: nilai pemain umumnya 50 sampai 100, jadi selisih kecil (87 dan 90) tetap terlihat.
 * nilai di bawah 50 dipadatkan ke 8% bagian tengah. */
const DASAR = 50, skala = (v) => (v <= DASAR ? (Math.max(0, v) / DASAR) * 8 : 8 + ((Math.min(100, v) - DASAR) / (100 - DASAR)) * 92);
const titik = (i, v, R = 105, cx = 170, cy = 150) => { const a = (-90 + i * 72) * Math.PI / 180, r = R * skala(v) / 100; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
const poli = (vals) => vals.map((v, i) => titik(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');

/** pentagon lima sumbu. rata = garis putus-putus rata-rata kelompok. mini = tanpa angka */
export const pentagon = (sumbu, rata, { mini = false, label = '', lawan = null } = {}) => {
  const V = SUMBU.map(([k]) => sumbu?.[k] ?? 0), W = lawan ? SUMBU.map(([k]) => lawan?.[k] ?? 0) : null, cincinL = [60, 70, 80, 90, 100].map((p) => `<polygon points="${poli([p, p, p, p, p])}"${p === 100 ? ' stroke="#c4cad4" stroke-width="1.2"' : p === 80 ? ' stroke="#d3d8e0"' : ''}/>`).join('');
  const sumbuL = SUMBU.map((_, i) => { const [x, y] = titik(i, 100); return `<line x1="170" y1="150" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('');
  const pos = [[170, 22], [298, 104], [250, 252], [90, 252], [40, 104]];
  const teks = mini ? '' : SUMBU.map(([, l], i) => `<text x="${pos[i][0]}" y="${pos[i][1]}" font-size="12" fill="#56627a" text-anchor="middle">${l}</text>${W ? `<text x="${pos[i][0]}" y="${pos[i][1] + 15}" font-size="14" font-weight="700" text-anchor="middle"><tspan fill="#a8650f">${V[i]}</tspan><tspan fill="#8a93a3" font-weight="400"> · </tspan><tspan fill="#2f5bb7">${W[i]}</tspan></text>` : `<text x="${pos[i][0]}" y="${pos[i][1] + 15}" font-size="14" font-weight="500" fill="#0b1c38" text-anchor="middle">${V[i]}</text>`}`).join('');
  const titikL = mini ? '' : V.map((v, i) => { const [x, y] = titik(i, v); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5"/>`; }).join('');
  return `<svg class="kp-penta${mini ? ' mini' : ''}" viewBox="${mini ? '60 40 220 205' : '0 0 340 275'}" role="img" aria-label="Pentagon kemampuan${label ? ' ' + label : ''}: ${SUMBU.map(([, l], i) => `${l} ${V[i]}`).join(', ')}"><g fill="none" stroke="#e1e5ec" stroke-width=".8">${cincinL}${mini ? '' : sumbuL}</g>${mini ? '' : `<g font-size="9" fill="#a0a8b5">${[60, 70, 80, 90].map((n) => `<text x="174" y="${(150 - 105 * skala(n) / 100 + 3).toFixed(1)}">${n}</text>`).join('')}</g>`}<polygon points="${poli(V)}" fill="url(#kpArea)" stroke="#BA7517" stroke-width="${mini ? 2.5 : 2}"/>${rata && !mini && !W ? `<polygon points="${poli(SUMBU.map(([k]) => rata[k]))}" fill="#2f5bb7" fill-opacity=".07" stroke="#2f5bb7" stroke-width="1.8" stroke-dasharray="6 4" stroke-linejoin="round"/><g fill="#2f5bb7">${SUMBU.map(([k], i) => { const [x, y] = titik(i, rata[k]); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4"/>`; }).join('')}</g>` : ''}${W ? `<polygon points="${poli(W)}" fill="#2f5bb7" fill-opacity=".16" stroke="#2f5bb7" stroke-width="2"/><g fill="#fff" stroke="#2f5bb7" stroke-width="2">${W.map((v, i) => { const [x, y] = titik(i, v); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2"/>`; }).join('')}</g>` : ''}<g fill="#fff" stroke="#BA7517" stroke-width="2">${titikL}</g>${teks}</svg>`;
};

/** label lencana di samping nama, dan kelas bingkai kartu sesuai lencana paling tinggi */
const GAMBAR_LC = {
  piala: '<path d="M7 4h10v3a5 5 0 0 1-10 0zM7 5H4v1a3 3 0 0 0 3 3M17 5h3v1a3 3 0 0 1-3 3M12 12v4M8.5 20h7M10 16h4l.5 4h-5z"/>',
  perisai: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M8.5 11.5l2.3 2.3 4.7-4.6"/>',
  mahkota: '<path d="M4 8l4 4 4-7 4 7 4-4-2 10H6z"/><path d="M6 21h12"/>',
  bintang: '<path d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16.3 6.6 19.2l1.3-6-4.5-4 6-.6z"/>',
  petir: '<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>',
  kunci: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
  medali: '<circle cx="12" cy="15" r="5"/><path d="M8.5 11L6 3h4l2 4 2-4h4l-2.5 8M12 13l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z"/>',
  api: '<path d="M12 21c-4 0-6.5-2.7-6.5-6.3 0-3.2 2.2-5 3.5-7.2.6 1.5 1.6 2.5 2.6 2.9C11.6 7.8 12.5 5 14.5 3c.4 3 4 5.3 4 10.2C18.5 18.3 15.9 21 12 21z"/><path d="M12 21c-1.8 0-3-1.2-3-2.9 0-1.8 1.5-2.6 2.2-4.1.9 1.2 3.8 2.2 3.8 4.3 0 1.6-1.3 2.7-3 2.7z"/>',
  pedang: '<path d="M14.5 3H21v6.5L10 20.5 3.5 14z"/><path d="M6.5 17.5L3 21M5 12.5l6.5 6.5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  permata: '<path d="M6 4h12l4 5-10 11L2 9z"/><path d="M2 9h20M9 4l3 16M15 4l-3 16"/>',
  roket: '<path d="M12 2c4 2.5 6 6.5 5.5 11.5L15 16H9l-2.5-2.5C6 8.5 8 4.5 12 2z"/><circle cx="12" cy="9" r="1.8"/><path d="M9 16l-2 5 3.5-2.5M15 16l2 5-3.5-2.5"/>',
  hati: '<path d="M12 20.5S3.5 15.5 3.5 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8.5 2.3c0 6.2-8.5 11.2-8.5 11.2z"/>',
  mikrofon: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  topi: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v5"/>',
  jempol: '<path d="M7 11v9H3.5v-9zM7 11l4-7.5c1.5 0 2.5 1 2.2 2.6L12.5 10H19a2 2 0 0 1 2 2.3l-1.2 6A2.5 2.5 0 0 1 17.4 20H7"/>',
};
/* daftar lencana yang berlaku, dikirim server. Sebelum data datang memakai daftar awal. */
let DAFTAR_LC = LENCANA_AWAL;
export const aturDaftarLencana = (L) => { if (Array.isArray(L) && L.length) DAFTAR_LC = L; };
export const daftarLencana = () => DAFTAR_LC;
/** label lencana bergaya futuristik: ikon, teks huruf besar, garis aksen berwarna */
export const tagLencana = (L, h) => (L?.length ? `<span class="lc-tag-w">${DAFTAR_LC.filter((x) => L.includes(x.k)).map((x) => tagSatu(x, h)).join('')}</span>` : '');
export const tagSatu = (x, h) => `<span class="lc-tag lc-w-${x.warna}" title="${h(x.nama)}"><svg viewBox="0 0 24 24" aria-hidden="true">${GAMBAR_LC[x.ikon] ?? GAMBAR_LC.bintang}</svg><b>${h(x.nama)}</b></span>`;
export const kelasLencana = (L) => { const x = lencanaUtama(L, DAFTAR_LC); return x ? ` lc lc-w-${x.warna}` : ''; };

/** potret kecil hero; kosong kalau nama tidak dikenal */
export const fotoHero = (nama, uk = 32) => { const x = cariHero(nama); return x ? `<img class="kp2-hero-img" src="${x.gambar}" alt="" width="${uk}" height="${uk}" loading="lazy" decoding="async">` : ''; };
/** hero yang dikenal jadi tombol ke halamannya di PLP Wiki; nama lain tetap teks biasa */
const keWiki = (nama, isi, h) => (cariHero(nama) ? `<button type="button" class="kp2-wiki" data-a="wikihero" data-id="${h(nama)}" aria-label="Buka ${h(nama)} di PLP Wiki">${isi}</button>` : isi);
export const heroNo = (n) => `<svg width="24" height="24" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,6 88,28 88,72 50,94 12,72 12,28" fill="#fff" stroke="url(#kpEmas)" stroke-width="7"/><text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-family="'Times New Roman',serif" font-size="46" font-weight="700" fill="#7a4c0c">${n}</text></svg>`;

/** kartu lengkap untuk pop-up. semua = daftar pemain untuk pembanding kelompok */
export const kartuLengkap = (p, semua, { h, wajah, tim }) => {
  const pr = p.profil, r = rating(pr), nm = namaGrup(pr?.grup);
  const kepala = `<div class="kp2-kepala"><div class="kp2-foto">${wajah(p)}</div><div class="kp2-nama"><b>${h(p.nick)}</b>${tagLencana(p.lencana, h)}<span>${h(p.role)}${p.cad ? ' · ' + h(p.cad) : ''}${tim ? ' · ' + tim : ''}</span></div>${hexTier(p.tier)}${cincin(r)}</div>`;
  if (!pr) return `<div class="kp2${kelasLencana(p.lencana)}">${kepala}<div class="kp2-isi"><p class="mu">Kartu statistik pemain ini belum tersedia.</p></div></div>`;
  const rata = rataGrup(semua, pr.grup), rk = peringkatGrup(semua, p);
  const stat = STAT.filter(([k]) => typeof pr.stat?.[k] === 'number');
  return `<div class="kp2${kelasLencana(p.lencana)}">${kepala}<div class="kp2-isi">
  <div class="kp2-atas">${pentagon(pr.sumbu, rata, { label: h(p.nick) })}<div class="kp2-samping">${pr.skill?.length ? `<p class="kp2-lb">Spesial skill</p><div class="kp2-skill">${pr.skill.map((x) => `<span>${h(x)}</span>`).join('')}</div>` : ''}${pr.hero?.length ? `<p class="kp2-lb">Hero andalan</p>${pr.hero.map((x, i) => `<div class="kp2-hero">${heroNo(i + 1)}${keWiki(x, `${fotoHero(x)}<span>${h(x)}</span>`, h)}</div>`).join('')}` : ''}</div></div>
  <div class="kp2-leg"><span><i class="g"></i> ${h(p.nick)}</span>${rata ? `<span><i class="d"></i> Rata-rata ${h(nm)}</span>` : ''}</div>
  ${stat.length ? `<p class="kp2-lb">Peringkat di antara ${h(nm)}</p>${stat.map(([k, l]) => `<div class="kp2-rk"><span>${l}</span><i><u style="width:${pr.stat[k]}%"></u></i><b>${top(pr.stat[k])}</b></div>`).join('')}` : ''}
  <div class="kp2-ringkas"><div><small>Gaya main</small><b>${h(gaya(pr))}</b></div><div><small>${pr.grup2 ? 'Bisa juga main' : 'Peringkat peran'}</small><b>${pr.grup2 ? h(namaGrup(pr.grup2)) : rk ? `Top ${rk}% ${h(nm)}` : '-'}</b></div></div>
  </div></div>`;
};

/** kartu ringkas untuk daftar di tab Pemain */
export const kartuMini = (p, { h, wajah }) => {
  const pr = p.profil;
  return `<button class="kp2-mini${kelasLencana(p.lencana)}" data-a="kartu" data-id="${p.id}" aria-label="Kartu ${h(p.nick)}"><div class="kp2-mini-atas">${wajah(p)}${hexTier(p.tier, 46, false)}</div><b>${h(p.nick)}</b>${tagLencana(p.lencana, h)}<span>${pr ? h(namaGrup(pr.grup)) : h(p.role)}</span>${pr ? `<em>${rating(pr) ?? '-'}<small>/100</small></em>` : '<span class="kp2-kosong">Belum ada kartu</span>'}</button>`;
};

/** kartu Statistik kamu di Beranda */
export const kartuBeranda = (p, { h }) => {
  const pr = p.profil, r = rating(pr), nm = namaGrup(pr.grup), st = STAT.filter(([k]) => typeof pr.stat?.[k] === 'number').sort((a, b) => pr.stat[b[0]] - pr.stat[a[0]]).slice(0, 3);
  return `<section class="kp2-beranda${kelasLencana(p.lencana)}"><div class="kp2-b-kiri">${hexTier(p.tier, 64)}${cincin(r, 64)}${pentagon(pr.sumbu, null, { mini: true })}</div><div class="kp2-b-tengah"><small>STATISTIK KAMU</small><b>${h(p.nick)} · ${h(nm)}</b>${st.length ? `<div class="kp2-b-stat">${st.map(([k, l]) => `<div><strong>${top(pr.stat[k])}</strong><span>${l}</span></div>`).join('')}</div>` : ''}${pr.hero?.length ? `<p class="kp2-b-hero">Andalan: ${pr.hero.map((x) => `<span>${keWiki(x, `${fotoHero(x, 22)}${h(x)}`, h)}</span>`).join('')}</p>` : ''}</div><button class="go" data-a="kartu" data-id="${p.id}">Lihat kartu lengkap</button></section>`;
};

/** dua kartu berdampingan: pentagon bertumpuk, angka per sumbu, dan siapa yang unggul */
export const kartuBanding = (a, b, { h, wajah }) => {
  const ra = rating(a.profil), rb = rating(b.profil), sel = (x, y) => (x == null || y == null ? '' : x > y ? 'a' : y > x ? 'b' : 's');
  const kepala = (p, r, sisi) => `<div class="bd-org bd-${sisi}${kelasLencana(p.lencana)}"><div class="kp2-foto">${wajah(p)}</div><b>${h(p.nick)}</b>${tagLencana(p.lencana, h)}<span>${p.profil ? h(namaGrup(p.profil.grup)) : 'Belum ada kartu'}</span><div class="bd-tr">${hexTier(p.tier, 44, false)}${cincin(r, 48)}</div></div>`;
  const baris = (l, x, y, f = (v) => v ?? '-') => { const s = sel(x, y); return `<tr><td class="${s === 'a' ? 'unggul' : ''}">${f(x)}</td><th>${l}</th><td class="${s === 'b' ? 'unggul' : ''}">${f(y)}</td></tr>`; };
  const menang = SUMBU.reduce((n, [k]) => { const s = sel(a.profil?.sumbu?.[k], b.profil?.sumbu?.[k]); return s === 'a' ? [n[0] + 1, n[1]] : s === 'b' ? [n[0], n[1] + 1] : n; }, [0, 0]);
  return `<div class="bd"><div class="bd-atas">${kepala(a, ra, 'a')}<span class="bd-vs">VS</span>${kepala(b, rb, 'b')}</div>
  ${a.profil && b.profil ? `<div class="bd-penta">${pentagon(a.profil.sumbu, null, { lawan: b.profil.sumbu, label: `${h(a.nick)} dan ${h(b.nick)}` })}<div class="kp2-leg"><span><i class="g"></i> ${h(a.nick)}</span><span><i class="b"></i> ${h(b.nick)}</span></div></div>` : '<p class="mu" style="padding:12px 16px">Salah satu pemain belum punya kartu statistik, jadi pentagon tidak bisa dibandingkan.</p>'}
  <table class="bd-tabel"><tbody>${baris('Rating', ra, rb)}${SUMBU.map(([k, l]) => baris(l, a.profil?.sumbu?.[k], b.profil?.sumbu?.[k])).join('')}</tbody></table>
  ${a.profil && b.profil ? `<p class="bd-hasil">${menang[0] === menang[1] ? `Seimbang: masing-masing unggul di ${menang[0]} sumbu.` : `<b>${h(menang[0] > menang[1] ? a.nick : b.nick)}</b> unggul di ${Math.max(...menang)} dari ${SUMBU.length} sumbu.`}</p>` : ''}
  <div class="bd-dua"><div>${(a.profil?.hero ?? []).map((x) => fotoHero(x, 30)).join('')}</div><small>Hero andalan</small><div>${(b.profil?.hero ?? []).map((x) => fotoHero(x, 30)).join('')}</div></div></div>`;
};

export const GRUP_OPSI = GRUP;
