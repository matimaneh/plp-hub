// Panel Tiering: khusus Pengurus Utama dan Admin Turnamen. Semua keputusan tetap diperiksa server.
import { GRUP, gaya, KUOTA_AWAL, namaGrup, rating, saranTier, simulasi, STAT, SUMBER, SUMBU, YAKIN } from '../shared/profil.js';
import { hexTier, kartuLengkap, pentagon } from './kartu.js';

const STATUS_CALON = ['disetujui', 'tunggu', 'bursa', 'daftarbursa'];
const NSTATUS = { disetujui: 'Disetujui', tunggu: 'Daftar tunggu', bursa: 'Bursa', daftarbursa: 'Daftar bursa' };

export function buatTieringUI(c) {
  const { h, opsi } = c;
  let tab = 'pemain', f = { q: '', grup: '', tier: '', ket: '' };
  const calon = () => c.st().S.players.filter((p) => STATUS_CALON.includes(p.status));
  const bolehUbah = () => c.can('tier') && (!c.st().locked || c.st().role === 'super');
  const saran = () => saranTier(calon(), c.st().U.ts ?? KUOTA_AWAL);
  const terjual = (p) => c.st().S.sales.some((x) => x.pid === p.id) || c.st().S.lot?.pid === p.id;

  const kepala = () => {
    const { locked, U } = c.st(), v = U.tv?.[0];
    return `<div class="row" style="align-items:flex-end;margin-bottom:6px"><div style="margin-right:auto"><h1>Panel Tiering</h1><p class="mu" style="margin-top:4px">${locked ? `Tier <b>terkunci</b>${v ? ` sebagai versi ${v.v}, ${c.waktu(v.t)}` : ''}. Member sudah bisa melihat kartu pemain.` : 'Tier belum dikunci. Member belum bisa melihat tier dan kartu pemain.'}</p></div>${c.can('atur') ? `<button class="${locked ? '' : 'go'}" data-a="lock">${locked ? 'Buka kunci tier' : 'Kunci tier'}</button>` : ''}</div>
    <div class="row tab-tm" role="tablist" style="margin:14px 0 4px">${[['pemain', 'Pemain'], ['saran', 'Saran dan simulasi'], ['atur', 'Pengaturan'], ['versi', 'Riwayat versi']].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'go' : ''}" data-a="tttab" data-id="${k}">${l}</button>`).join('')}</div>`;
  };

  /* tab pemain */
  const daftar = () => {
    const sar = saran(), ed = bolehUbah();
    const L = calon().filter((p) => (!f.q || p.nick.toLowerCase().includes(f.q.toLowerCase())) && (!f.grup || p.profil?.grup === f.grup || (f.grup === '-' && !p.profil)) && (!f.tier || (f.tier === '-' ? !p.tier : p.tier === f.tier)) && (!f.ket || (f.ket === 'beda' ? sar.get(p.id) && sar.get(p.id) !== p.tier : f.ket === 'rendah' ? p.profil?.yakin === 'rendah' : f.ket === 'kosong' ? !p.profil : true)))
      .sort((a, b) => (rating(b.profil) ?? -1) - (rating(a.profil) ?? -1) || a.nick.localeCompare(b.nick));
    const n = calon().length, dinilai = calon().filter((p) => p.profil).length;
    return `<div class="tt-metrik" style="margin:14px 0 6px"><div class="metrik"><small>Calon pemain</small><b>${n}</b></div><div class="metrik"><small>Sudah dinilai</small><b>${dinilai}</b></div><div class="metrik"><small>Belum dinilai</small><b>${n - dinilai}</b></div><div class="metrik"><small>Beda dari saran</small><b>${calon().filter((p) => sar.get(p.id) && sar.get(p.id) !== p.tier).length}</b></div></div>
    <div class="grid" style="margin:12px 0"><label>Cari nickname<input id="ttq" value="${h(f.q)}"></label><label>Kelompok peran<select id="ttg"><option value="">Semua</option>${GRUP.map(([k, l]) => `<option value="${k}" ${f.grup === k ? 'selected' : ''}>${l}</option>`).join('')}<option value="-" ${f.grup === '-' ? 'selected' : ''}>Belum dinilai</option></select></label><label>Tier<select id="ttt"><option value="">Semua</option>${c.TIERS.map((t) => `<option ${f.tier === t ? 'selected' : ''}>${t}</option>`).join('')}<option value="-" ${f.tier === '-' ? 'selected' : ''}>Belum ada tier</option></select></label><label>Perlu perhatian<select id="ttk">${opsi([['', 'Semua'], ['beda', 'Beda dari saran'], ['rendah', 'Keyakinan rendah'], ['kosong', 'Belum dinilai']], f.ket)}</select></label></div>
    ${L.length ? `<table class="stack tt-tabel"><thead><tr><th></th><th>Pemain</th><th>Kelompok</th><th>Rating</th><th>Tier</th><th>Saran</th><th>Data</th><th></th></tr></thead><tbody>${L.map((p) => {
      const r = rating(p.profil), s = sar.get(p.id), x = terjual(p);
      return `<tr><td>${c.face(p)}</td><td data-l="Pemain"><b>${h(p.nick)}</b><br><span class="mu">${h(p.role)} · ${NSTATUS[p.status] ?? ''}${p.kind === 'cadangan' ? ' · cadangan' : ''}</span>${p.tags?.length ? `<div>${c.tg(p)}</div>` : ''}</td>
      <td data-l="Kelompok">${p.profil ? h(namaGrup(p.profil.grup)) + (p.profil.grup2 ? `<br><span class="mu">+ ${h(namaGrup(p.profil.grup2))}</span>` : '') : '<span class="mu">Belum dinilai</span>'}</td>
      <td data-l="Rating"><b class="tt-r">${r ?? '-'}</b>${typeof p.profil?.ovr === 'number' ? '<br><span class="mu">dikoreksi</span>' : ''}</td>
      <td data-l="Tier">${ed && !x ? `<select data-tier="${p.id}" aria-label="Tier ${h(p.nick)}" style="width:96px">${[p.tier ? '' : '<option value="">-</option>', ...c.TIERS.map((t) => `<option ${t === p.tier ? 'selected' : ''}>${t}</option>`)].join('')}</select>` : `${hexTier(p.tier, 40, false)}${x ? '<br><span class="mu">sudah dilelang</span>' : ''}`}</td>
      <td data-l="Saran">${s ? `<b>${s}</b>${s !== p.tier && ed && !x ? `<br><button data-a="ttpakai" data-id="${p.id}" style="padding:4px 10px">Pakai</button>` : s === p.tier ? '<br><span class="mu">sesuai</span>' : ''}` : '<span class="mu">-</span>'}</td>
      <td data-l="Data">${p.profil ? `${h(SUMBER.find((z) => z[0] === p.profil.sumber)?.[1] ?? '')}<br><span class="tt-yakin ${p.profil.yakin}">${h(YAKIN.find((z) => z[0] === p.profil.yakin)?.[1] ?? '')}</span>` : '-'}</td>
      <td data-l="Aksi"><div class="row" style="gap:6px">${c.can('tier') ? `<button data-a="ttedit" data-id="${p.id}" style="padding:4px 10px">${p.profil ? 'Edit profil' : 'Beri nilai'}</button>` : ''}${p.profil ? `<button data-a="kartu" data-id="${p.id}" style="padding:4px 10px">Kartu</button>` : ''}${c.can('tag') ? `<button data-a="tag" data-id="${p.id}" style="padding:4px 10px">Tag</button>` : ''}${c.can('setuju') && p.status === 'disetujui' && !x ? `<button data-a="mundur" data-id="${p.id}" style="padding:4px 10px">Mundur</button>` : ''}</div></td></tr>`;
    }).join('')}</tbody></table>` : '<p class="card">Tidak ada pemain yang cocok dengan filter.</p>'}`;
  };

  /* tab saran dan simulasi */
  const tabSaran = () => {
    const { S, U } = c.st(), sar = saran(), q = U.ts ?? KUOTA_AWAL, L = calon(), sim = simulasi(S.players, S.squads.length, S.cfg, c.TIERS);
    const hitung = (fn) => Object.fromEntries(c.TIERS.map((t) => [t, L.filter((p) => fn(p) === t).length]));
    const kini = hitung((p) => p.tier), usul = hitung((p) => sar.get(p.id)), beda = L.filter((p) => sar.get(p.id) && sar.get(p.id) !== p.tier && !terjual(p)).length;
    const lane = c.ROLES.map((r) => [r, S.players.filter((p) => p.kind === 'inti' && p.status === 'disetujui' && p.role === r).length]);
    return `<section class="card" style="margin-top:14px"><h2>Aturan saran tier</h2><p class="mu" style="margin:4px 0 12px">Pemain diurutkan dari rating tertinggi. SSS diambil sejumlah kuota (sebaiknya sama dengan jumlah squad, ${S.squads.length}). Sisanya dibagi S, A, dan B sesuai persen, lalu N. Pemain yang belum dinilai tidak diberi saran.</p>
    <form id="ttkuota" class="grid">${[['sss', 'Jumlah SSS', q.sss], ['s', 'Persen S', q.s], ['a', 'Persen A', q.a], ['b', 'Persen B', q.b]].map(([k, l, v]) => `<label>${l}<input id="tq-${k}" type="number" min="0" max="${k === 'sss' ? 200 : 100}" required value="${v}"></label>`).join('')}<div style="align-self:end"><button class="go" ${c.can('tier') ? '' : 'disabled'}>Simpan aturan</button></div></form></section>
    <section class="card" style="margin-top:14px"><div class="row"><h2 style="margin-right:auto">Saran dibanding tier sekarang</h2>${bolehUbah() && beda ? `<button class="go" data-a="ttsemua">Terapkan ${beda} saran</button>` : ''}</div>
    <div class="scroll"><table style="margin-top:10px"><thead><tr><th></th>${c.TIERS.map((t) => `<th>${t}</th>`).join('')}<th>Belum</th></tr></thead><tbody><tr><td>Tier sekarang</td>${c.TIERS.map((t) => `<td>${kini[t]}</td>`).join('')}<td>${L.filter((p) => !p.tier).length}</td></tr><tr><td>Saran</td>${c.TIERS.map((t) => `<td><b>${usul[t]}</b></td>`).join('')}<td>${L.filter((p) => !sar.get(p.id)).length}</td></tr></tbody></table></div></section>
    <section class="card" style="margin-top:14px"><h2>Simulasi keseimbangan lelang</h2><p class="mu" style="margin:4px 0 12px">Dihitung dari pemain inti dan cadangan yang sudah disetujui, memakai harga awal di Pengaturan auction.</p>
    <div class="tt-metrik"><div class="metrik"><small>Total harga awal</small><b>${sim.biaya}</b></div><div class="metrik"><small>Total modal ${S.squads.length} squad</small><b>${sim.modal}</b></div><div class="metrik"><small>Gold untuk perang bid</small><b>${sim.lebih}</b></div><div class="metrik"><small>Rata-rata per squad</small><b>${sim.perSquad}</b></div></div>
    <div class="scroll"><table style="margin-top:12px"><thead><tr><th>Tier (inti)</th>${c.TIERS.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody><tr><td>Jumlah pemain</td>${c.TIERS.map((t) => `<td>${sim.per[t] ?? 0}</td>`).join('')}</tr><tr><td>Harga awal</td>${c.TIERS.map((t) => `<td>${S.cfg[t] ?? '-'}</td>`).join('')}</tr></tbody></table></div>
    <div class="scroll"><table style="margin-top:12px"><thead><tr><th>Lane (inti)</th>${lane.map(([r]) => `<th>${h(r)}</th>`).join('')}</tr></thead><tbody><tr><td>Jumlah pemain</td>${lane.map(([, n]) => `<td class="${n < S.squads.length ? 'tidak' : 'siap'}">${n}</td>`).join('')}</tr></tbody></table></div>
    ${sim.peringatan.length || lane.some(([, n]) => n < S.squads.length) ? `<ul class="tt-warn">${sim.peringatan.map((w) => `<li>${h(w)}</li>`).join('')}${lane.filter(([, n]) => n < S.squads.length).map(([r, n]) => `<li>Lane ${h(r)} hanya ${n} pemain inti untuk ${S.squads.length} squad. Sebagian squad harus memakai pemain di luar lane-nya.</li>`).join('')}</ul>` : '<p class="siap" style="margin-top:12px">Semua pemeriksaan aman. Tier siap dikunci.</p>'}</section>`;
  };

  /* tab pengaturan */
  const tabAtur = () => `<section class="card" style="margin-top:14px"><h2>Daftar spesial skill</h2><p class="mu" style="margin:4px 0 12px">Satu skill per baris. Pilihan ini yang muncul saat mengisi profil pemain.</p><form id="ttskill"><textarea id="tsk" rows="8" style="width:100%">${h((c.st().U.skill ?? []).join('\n'))}</textarea><button class="go" style="margin-top:10px">Simpan daftar</button></form></section>${c.impor()}
    <section class="card" style="margin-top:14px"><h2>Cara rating dihitung</h2><p class="mu" style="margin-top:4px">Rating 0 sampai 100 adalah rata-rata berbobot lima sumbu pentagon, dengan bobot berbeda untuk setiap kelompok peran. Contoh Carry: Farming 30%, Damage 30%, Teamfight 20%, Ketahanan 10%, Objektif 10%. Admin bisa mengoreksi rating di profil pemain bila perlu.</p></section>`;

  /* tab versi */
  const tabVersi = () => {
    const tv = c.st().U.tv ?? [], S = c.st().S;
    return `<section class="card" style="margin-top:14px"><h2>Riwayat versi tier</h2><p class="mu" style="margin:4px 0 12px">Setiap kali tier dikunci, susunan tier saat itu disimpan sebagai versi.</p>${tv.length ? `<table><thead><tr><th>Versi</th><th>Waktu</th><th>Oleh</th><th>Isi</th><th>Berubah sejak versi ini</th></tr></thead><tbody>${tv.map((v) => { const ubah = S.players.filter((p) => v.tier[p.id] && v.tier[p.id] !== p.tier); const isi = c.TIERS.map((t) => `${t} ${Object.values(v.tier).filter((x) => x === t).length}`).join(' · '); return `<tr><td><b>v${v.v}</b></td><td>${c.waktu(v.t)}</td><td>${h(v.oleh)}</td><td>${isi}</td><td>${ubah.length ? ubah.slice(0, 6).map((p) => `${h(p.nick)} ${v.tier[p.id]} → ${p.tier ?? '-'}`).join('<br>') + (ubah.length > 6 ? `<br><span class="mu">dan ${ubah.length - 6} lainnya</span>` : '') : '<span class="mu">Tidak ada</span>'}</td></tr>`; }).join('')}</tbody></table>` : '<p>Belum ada versi. Versi pertama tersimpan saat tier dikunci.</p>'}</section>`;
  };

  const halaman = () => `${kepala()}${tab === 'pemain' ? daftar() : tab === 'saran' ? tabSaran() : tab === 'atur' ? tabAtur() : tabVersi()}`;

  /* formulir profil */
  const formulir = (i) => {
    const S = c.st().S, p = S.players.find((x) => x.id === +i), pr = p.profil ?? { grup: { 'Gold Lane': 'farm', Mid: 'farm', Jungle: 'play', EXP: 'exp', Roam: 'roam' }[p.role] ?? 'farm', sumbu: {}, stat: {}, skill: [], hero: (p.heroes ?? []).slice(0, 3), sumber: 'manual', yakin: 'sedang' };
    const sk = c.st().U.skill ?? [];
    c.buka(`<form id="ttf" data-id="${p.id}" class="tt-form"><h2>Profil tiering: ${h(p.nick)}</h2><p class="mu" style="margin:4px 0 14px">${h(p.role)}, cadangan ${h(p.cad ?? '-')}. Nilai 0 sampai 100 dibanding pemain lain di kelompok peran yang sama.</p>
    <div class="grid"><label>Kelompok peran utama<select id="tf-grup">${opsi(GRUP.map(([k, l, d]) => [k, `${l} (${d})`]), pr.grup)}</select></label><label>Bisa juga main<select id="tf-grup2">${opsi([['', 'Tidak ada'], ...GRUP.map(([k, l]) => [k, l])], pr.grup2 ?? '')}</select></label></div>
    <div class="tt-penta"><div id="tf-prev">${pentagon(pr.sumbu, null, { label: h(p.nick) })}</div><div class="grid tt-sumbu">${SUMBU.map(([k, l]) => `<label>${l}<input id="tf-s-${k}" data-sumbu="1" type="number" min="0" max="100" required value="${pr.sumbu?.[k] ?? ''}"></label>`).join('')}<label>Koreksi rating<input id="tf-ovr" type="number" min="0" max="100" placeholder="Otomatis: ${rating(pr) ?? '-'}" value="${typeof pr.ovr === 'number' ? pr.ovr : ''}"></label></div></div>
    <h3 class="tt-h3">Peringkat statistik <span class="mu">(persentil 0 sampai 100, member hanya melihat "Top X%")</span></h3><div class="grid">${STAT.map(([k, l]) => `<label>${l}<input id="tf-t-${k}" type="number" min="0" max="100" value="${pr.stat?.[k] ?? ''}"></label>`).join('')}</div>
    <h3 class="tt-h3">Spesial skill <span class="mu">(maksimal 5)</span></h3><div class="tt-cek">${sk.map((x) => `<label><input type="checkbox" name="tf-skill" value="${h(x)}" ${pr.skill?.includes(x) ? 'checked' : ''}> ${h(x)}</label>`).join('') || '<span class="mu">Daftar skill masih kosong. Isi di tab Pengaturan.</span>'}</div>
    <h3 class="tt-h3">Hero andalan</h3><div class="grid">${[0, 1, 2].map((j) => `<label>Hero ${j + 1}<input id="tf-h${j}" list="tf-hero" maxlength="24" value="${h(pr.hero?.[j] ?? '')}"></label>`).join('')}</div><datalist id="tf-hero">${c.HERO.map((x) => `<option value="${h(x)}">`).join('')}</datalist>
    <div class="grid" style="margin-top:12px"><label>Gaya main<input id="tf-gaya" maxlength="40" placeholder="Otomatis: ${h(gaya({ ...pr, gaya: '' }))}" value="${h(pr.gaya ?? '')}"></label><label>Sumber data<select id="tf-sumber">${opsi(SUMBER, pr.sumber)}</select></label><label>Keyakinan<select id="tf-yakin">${opsi(YAKIN, pr.yakin)}</select></label></div>
    <label style="margin-top:12px;display:block">Catatan panel <span class="mu">(hanya terlihat admin)</span><textarea id="tf-cat" rows="2" maxlength="300" style="width:100%">${h(pr.catatan ?? '')}</textarea></label>
    <div class="row" style="margin-top:16px"><button class="go" style="flex:1">Simpan profil</button>${p.profil ? `<button type="button" data-a="tthapus" data-id="${p.id}">Hapus profil</button>` : ''}<button type="button" data-a="tutup">Tutup</button></div></form>`);
  };
  const bacaSumbu = () => Object.fromEntries(SUMBU.map(([k]) => [k, document.querySelector(`#tf-s-${k}`)?.value]));

  const act = {
    tttab: (k) => { tab = k; c.go(); },
    ttedit: (i) => formulir(i),
    ttpakai: (i) => c.kirim('tier.terapkan', { pid: [+i] }),
    ttsemua: async () => (await c.yakin('Terapkan semua saran tier?', 'Tier pemain yang berbeda dari saran akan diganti. Pemain yang sudah dilelang tidak berubah.', 'Terapkan')) && c.kirim('tier.terapkan', {}),
    tthapus: async (i) => { if (!(await c.yakin('Hapus profil tiering?', 'Nilai pentagon, statistik, dan skill pemain ini akan dihapus.', 'Hapus', true))) return; c.tutupDlg(await c.kirim('profil.hapus', { pid: +i })); },
  };
  const FORM = {
    ttf: (fm, v) => {
      const num = (x) => (x === '' ? undefined : +x), skill = [...fm.querySelectorAll('[name=tf-skill]:checked')].map((x) => x.value);
      if (skill.length > 5) { c.say('Pilih maksimal 5 spesial skill.'); return false; }
      return c.kirim('profil.simpan', { pid: +fm.dataset.id, grup: v('tf-grup'), grup2: v('tf-grup2'), sumbu: Object.fromEntries(SUMBU.map(([k]) => [k, num(v(`tf-s-${k}`))])), stat: Object.fromEntries(STAT.map(([k]) => [k, num(v(`tf-t-${k}`))]).filter(([, x]) => x !== undefined)), skill, hero: [0, 1, 2].map((j) => v(`tf-h${j}`)).filter(Boolean), gaya: v('tf-gaya'), ovr: v('tf-ovr') === '' ? null : +v('tf-ovr'), sumber: v('tf-sumber'), yakin: v('tf-yakin'), catatan: v('tf-cat') });
    },
    ttkuota: (_, v) => c.kirim('tier.kuota', { sss: +v('tq-sss'), s: +v('tq-s'), a: +v('tq-a'), b: +v('tq-b') }),
    ttskill: (_, v) => c.kirim('skill.atur', { daftar: v('tsk').split('\n').map((x) => x.trim()).filter(Boolean) }),
  };
  /** perubahan filter dan pratinjau pentagon tanpa menggambar ulang halaman */
  const ubah = (t) => {
    if (['ttq', 'ttg', 'ttt', 'ttk'].includes(t.id)) { f = { ...f, [{ ttq: 'q', ttg: 'grup', ttt: 'tier', ttk: 'ket' }[t.id]]: t.value }; c.go(); return true; }
    if (t.dataset?.sumbu) { const x = document.querySelector('#tf-prev'); if (x) x.innerHTML = pentagon(Object.fromEntries(Object.entries(bacaSumbu()).map(([k, n]) => [k, Math.max(0, Math.min(100, +n || 0))])), null); return true; }
    return false;
  };
  return { halaman, act, FORM, ubah, kartu: kartuLengkap };
}
