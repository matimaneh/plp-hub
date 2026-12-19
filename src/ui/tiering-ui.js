// Panel Tiering: khusus Pengurus Utama dan Admin Turnamen. Semua keputusan tetap diperiksa server.
import { GRUP, GRUP_DARI_ROLE, gaya, IKON_LC, KUOTA_AWAL, NAMA_WARNA_LC, namaGrup, rating, saranTier, simulasi, STAT, SUMBER, SUMBU, YAKIN } from '../shared/profil.js';
import { daftarLencana, hexTier, kartuLengkap, pentagon, tagLencana, tagSatu } from './kartu.js';
import { rapikanHero } from '../shared/hero.js';
import { pilihHero } from './pilih-hero.js';

const STATUS_CALON = ['disetujui', 'tunggu', 'bursa', 'daftarbursa'];
const NSTATUS = { disetujui: 'Disetujui', tunggu: 'Daftar tunggu', bursa: 'Bursa', daftarbursa: 'Daftar bursa' };
/** member web lama yang belum mendaftar memakai ID tersendiri supaya tidak bentrok dengan ID pemain */
const ID_POOL = 1_000_000;

export function buatTieringUI(c) {
  const { h, opsi } = c;
  let tab = 'pemain', f = { q: '', grup: '', tier: '', ket: '', asal: '' }, cariTaut = '', batas = 100;
  const calon = () => c.st().S.players.filter((p) => STATUS_CALON.includes(p.status));
  const bolehUbah = () => c.can('tier') && (!c.st().locked || c.st().role === 'super');
  const pool = () => c.st().POOL;
  /* member web lama yang belum terhubung ke pendaftar, dibentuk seperti pemain supaya bisa dinilai */
  const bebas = () => (pool()?.list ?? []).filter((x) => x.pid == null && x.eligible && !x.hilang).map((x) => ({ id: ID_POOL + x.no, no: x.no, mid: x.mid, nick: x.nick, profil: x.profil, tier: x.tier, lencana: x.lencana, pool: true }));
  const semua = () => [...calon(), ...bebas()];
  const tautan = (p) => (pool()?.list ?? []).find((x) => x.pid === p.id);
  const saran = () => saranTier(semua(), c.st().U.ts ?? KUOTA_AWAL);
  const terjual = (p) => c.st().S.sales.some((x) => x.pid === p.id) || c.st().S.lot?.pid === p.id;

  const kepala = () => {
    const { locked, U } = c.st(), v = U.tv?.[0];
    return `<div class="row" style="align-items:flex-end;margin-bottom:6px"><div style="margin-right:auto"><h1>Panel Tiering</h1><p class="mu" style="margin-top:4px">${locked ? `Tier <b>terkunci</b>${v ? ` sebagai versi ${v.v}, ${c.waktu(v.t)}` : ''}. Member sudah bisa melihat kartu pemain.` : 'Tier belum dikunci. Member belum bisa melihat tier dan kartu pemain.'}</p></div>${c.can('atur') ? `<button class="${locked ? '' : 'go'}" data-a="lock">${locked ? 'Buka kunci tier' : 'Kunci tier'}</button>` : ''}</div>
    ${kotakSinkron()}
    <div class="row tab-tm" role="tablist" style="margin:14px 0 4px">${[['pemain', 'Pemain'], ['saran', 'Saran dan simulasi'], ['atur', 'Pengaturan'], ['versi', 'Riwayat versi']].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'go' : ''}" data-a="tttab" data-id="${k}">${l}</button>`).join('')}</div>`;
  };

  /* status sinkron member web lama */
  const kotakSinkron = () => {
    const P = pool(); if (!P) return '';
    const L = P.list ?? [], ok = L.filter((x) => x.eligible && !x.hilang).length, terhubung = L.filter((x) => x.pid != null).length;
    return `<div class="tt-sync"><div><b>Member web lama</b><span class="mu">${P.t ? `${ok} terverifikasi · ${terhubung} sudah terhubung ke pendaftar · sinkron ${c.waktu(P.t)}` : 'Belum pernah disinkron.'} Otomatis setiap 30 menit.</span>${P.galat ? `<span class="warn-t">${h(P.galat)}</span>` : ''}</div><button data-a="ttsinkron">Sinkron sekarang</button></div>`;
  };

  const barisPool = (p, s, ed) => {
    const r = rating(p.profil);
    return `<tr class="tt-pool"><td><span class="tt-ini" aria-hidden="true">${h(p.nick.slice(0, 1).toUpperCase())}</span></td><td data-l="Pemain"><b>${h(p.nick)}</b>${tagLencana(p.lencana, h)}<br><span class="tt-web">Web lama</span> <span class="mu">belum daftar S4</span></td>
      <td data-l="Lane">${p.profil ? h(namaGrup(p.profil.grup)) + (p.profil.grup2 ? `<br><span class="mu">+ ${h(namaGrup(p.profil.grup2))}</span>` : '') : '<span class="mu">Belum dinilai</span>'}</td>
      <td data-l="Rating"><b class="tt-r">${r ?? '-'}</b></td>
      <td data-l="Tier">${ed ? `<select data-ptier="${p.no}" aria-label="Tier ${h(p.nick)}" style="width:96px"><option value="">-</option>${c.TIERS.map((t) => `<option ${t === p.tier ? 'selected' : ''}>${t}</option>`).join('')}</select>` : hexTier(p.tier, 40, false)}</td>
      <td data-l="Saran">${s ? `<b>${s}</b>${s !== p.tier && ed ? `<br><button data-a="ttpakai" data-id="${p.id}" style="padding:4px 10px">Pakai</button>` : s === p.tier ? '<br><span class="mu">sesuai</span>' : ''}` : '<span class="mu">-</span>'}</td>
      <td data-l="Data">${p.profil ? `${h(SUMBER.find((z) => z[0] === p.profil.sumber)?.[1] ?? '')}<br><span class="tt-yakin ${p.profil.yakin}">${h(YAKIN.find((z) => z[0] === p.profil.yakin)?.[1] ?? '')}</span>` : '-'}</td>
      <td data-l="Aksi"><div class="row" style="gap:6px">${c.can('tier') ? `<button data-a="ttedit" data-id="m${p.no}" style="padding:4px 10px">${p.profil ? 'Edit profil' : 'Beri nilai'}</button><button data-a="ttlencana" data-id="m${p.no}" style="padding:4px 10px">Lencana</button>` : ''}</div></td></tr>`;
  };

  /* tab pemain */
  const daftar = () => {
    const sar = saran(), ed = bolehUbah();
    const L = semua().filter((p) => (!f.asal || (f.asal === 'web' ? p.pool : !p.pool)) && (!f.q || p.nick.toLowerCase().includes(f.q.toLowerCase())) && (!f.grup || p.profil?.grup === f.grup || (f.grup === '-' && !p.profil)) && (!f.tier || (f.tier === '-' ? !p.tier : p.tier === f.tier)) && (!f.ket || (f.ket === 'beda' ? sar.get(p.id) && sar.get(p.id) !== p.tier : f.ket === 'rendah' ? p.profil?.yakin === 'rendah' : f.ket === 'kosong' ? !p.profil : true)))
      .sort((a, b) => (rating(b.profil) ?? -1) - (rating(a.profil) ?? -1) || a.nick.localeCompare(b.nick));
    const A = semua(), n = A.length, dinilai = A.filter((p) => p.profil).length;
    return `<div class="tt-metrik" style="margin:14px 0 6px"><div class="metrik"><small>Pendaftar</small><b>${calon().length}</b></div><div class="metrik"><small>Member web lama</small><b>${bebas().length}</b></div><div class="metrik"><small>Sudah dinilai</small><b>${dinilai}</b></div><div class="metrik"><small>Belum dinilai</small><b>${n - dinilai}</b></div><div class="metrik"><small>Beda dari saran</small><b>${A.filter((p) => sar.get(p.id) && sar.get(p.id) !== p.tier).length}</b></div></div>
    <div class="grid" style="margin:12px 0"><label>Cari nickname<input id="ttq" value="${h(f.q)}"></label><label>Asal<select id="tta">${opsi([['', 'Semua'], ['daftar', 'Pendaftar'], ['web', 'Member web lama (belum daftar)']], f.asal)}</select></label><label>Lane<select id="ttg"><option value="">Semua</option>${GRUP.map(([k, l]) => `<option value="${k}" ${f.grup === k ? 'selected' : ''}>${l}</option>`).join('')}<option value="-" ${f.grup === '-' ? 'selected' : ''}>Belum dinilai</option></select></label><label>Tier<select id="ttt"><option value="">Semua</option>${c.TIERS.map((t) => `<option ${f.tier === t ? 'selected' : ''}>${t}</option>`).join('')}<option value="-" ${f.tier === '-' ? 'selected' : ''}>Belum ada tier</option></select></label><label>Perlu perhatian<select id="ttk">${opsi([['', 'Semua'], ['beda', 'Beda dari saran'], ['rendah', 'Keyakinan rendah'], ['kosong', 'Belum dinilai']], f.ket)}</select></label></div>
    ${L.length > batas ? `<p class="mu" style="margin:0 0 8px">Menampilkan ${batas} dari ${L.length}. Pakai pencarian atau saringan untuk mempersempit.</p>` : ''}${L.length ? `<table class="stack tt-tabel"><thead><tr><th></th><th>Pemain</th><th>Lane</th><th>Rating</th><th>Tier</th><th>Saran</th><th>Data</th><th></th></tr></thead><tbody>${L.slice(0, batas).map((p) => {
      if (p.pool) return barisPool(p, sar.get(p.id), ed);
      const r = rating(p.profil), s = sar.get(p.id), x = terjual(p), tt = tautan(p);
      return `<tr><td>${c.face(p)}</td><td data-l="Pemain"><b>${h(p.nick)}</b>${tagLencana(p.lencana, h)}<br><span class="mu">${h(p.role)} · ${NSTATUS[p.status] ?? ''}${p.kind === 'cadangan' ? ' · cadangan' : ''}</span>${tt ? `<br><span class="tt-web" title="member_id ${h(tt.mid)}">Web lama: ${h(tt.nick)}</span>` : ''}${p.tags?.length ? `<div>${c.tg(p)}</div>` : ''}</td>
      <td data-l="Lane">${p.profil ? h(namaGrup(p.profil.grup)) + (p.profil.grup2 ? `<br><span class="mu">+ ${h(namaGrup(p.profil.grup2))}</span>` : '') : '<span class="mu">Belum dinilai</span>'}</td>
      <td data-l="Rating"><b class="tt-r">${r ?? '-'}</b>${typeof p.profil?.ovr === 'number' ? '<br><span class="mu">dikoreksi</span>' : ''}</td>
      <td data-l="Tier">${ed && !x ? `<select data-tier="${p.id}" aria-label="Tier ${h(p.nick)}" style="width:96px">${[p.tier ? '' : '<option value="">-</option>', ...c.TIERS.map((t) => `<option ${t === p.tier ? 'selected' : ''}>${t}</option>`)].join('')}</select>` : `${hexTier(p.tier, 40, false)}${x ? '<br><span class="mu">sudah dilelang</span>' : ''}`}</td>
      <td data-l="Saran">${s ? `<b>${s}</b>${s !== p.tier && ed && !x ? `<br><button data-a="ttpakai" data-id="${p.id}" style="padding:4px 10px">Pakai</button>` : s === p.tier ? '<br><span class="mu">sesuai</span>' : ''}` : '<span class="mu">-</span>'}</td>
      <td data-l="Data">${p.profil ? `${h(SUMBER.find((z) => z[0] === p.profil.sumber)?.[1] ?? '')}<br><span class="tt-yakin ${p.profil.yakin}">${h(YAKIN.find((z) => z[0] === p.profil.yakin)?.[1] ?? '')}</span>` : '-'}</td>
      <td data-l="Aksi"><div class="row" style="gap:6px">${c.can('tier') ? `<button data-a="ttedit" data-id="${p.id}" style="padding:4px 10px">${p.profil ? 'Edit profil' : 'Beri nilai'}</button>` : ''}${p.profil ? `<button data-a="kartu" data-id="${p.id}" style="padding:4px 10px">Kartu</button>` : ''}${c.can('tier') ? `<button data-a="ttlencana" data-id="${p.id}" style="padding:4px 10px">Lencana</button>` : ''}${c.can('tier') && pool() ? (tt ? `<button data-a="ttlepas" data-id="${p.id}" style="padding:4px 10px">Lepas member</button>` : `<button data-a="tttaut" data-id="${p.id}" style="padding:4px 10px">Hubungkan member</button>`) : ''}${c.can('tag') ? `<button data-a="tag" data-id="${p.id}" style="padding:4px 10px">Tag</button>` : ''}${c.can('setuju') && p.status === 'disetujui' && !x ? `<button data-a="mundur" data-id="${p.id}" style="padding:4px 10px">Mundur</button>` : ''}</div></td></tr>`;
    }).join('')}</tbody></table>${L.length > batas ? `<button data-a="ttlagi" style="width:100%;margin-top:10px">Tampilkan 100 lagi</button>` : ''}` : '<p class="card">Tidak ada pemain yang cocok dengan filter.</p>'}`;
  };

  /* tab saran dan simulasi */
  const tabSaran = () => {
    const { S, U } = c.st(), sar = saran(), q = U.ts ?? KUOTA_AWAL, L = semua(), sim = simulasi(S.players, S.squads.length, S.cfg, c.TIERS);
    const hitung = (fn) => Object.fromEntries(c.TIERS.map((t) => [t, L.filter((p) => fn(p) === t).length]));
    const kini = hitung((p) => p.tier), usul = hitung((p) => sar.get(p.id)), beda = L.filter((p) => sar.get(p.id) && sar.get(p.id) !== p.tier && (p.pool || !terjual(p))).length;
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
  /* jenis lencana: hanya Pengurus Utama. Disunting di salinan lokal, lalu disimpan sekaligus. */
  let lcEdit = null;
  const barisLc = (x, i, n) => `<div class="lc-baris" data-i="${i}"><div class="lc-prev">${tagSatu(x, h)}</div><input data-lcf="nama" maxlength="18" value="${h(x.nama)}" aria-label="Nama lencana ${i + 1}" required><select data-lcf="warna" aria-label="Warna">${Object.entries(NAMA_WARNA_LC).map(([k, l]) => `<option value="${k}" ${x.warna === k ? 'selected' : ''}>${l}</option>`).join('')}</select><select data-lcf="ikon" aria-label="Ikon">${Object.entries(IKON_LC).map(([k, l]) => `<option value="${k}" ${x.ikon === k ? 'selected' : ''}>${l}</option>`).join('')}</select><div class="lc-aksi"><button type="button" data-a="lcgeser" data-id="${i}:-1" ${i ? '' : 'disabled'} aria-label="Naikkan">↑</button><button type="button" data-a="lcgeser" data-id="${i}:1" ${i < n - 1 ? '' : 'disabled'} aria-label="Turunkan">↓</button><button type="button" data-a="lchapus" data-id="${i}" class="bahaya" aria-label="Hapus">Hapus</button></div></div>`;
  const isiLc = () => { const L = lcEdit ?? daftarLencana(); return `${L.map((x, i) => barisLc(x, i, L.length)).join('')}<button type="button" data-a="lctambah" class="lc-tambah">+ Tambah lencana</button>`; };
  const kartuLc = () => c.st().role !== 'super' ? '' : `<section class="card" style="margin-top:14px"><h2>Jenis lencana</h2><p class="mu" style="margin:4px 0 12px">Urutan menentukan bingkai kartu kalau seseorang punya lebih dari satu lencana: yang paling atas dipakai. Menghapus lencana juga melepasnya dari semua pemain.</p><form id="ttlcd"><div id="lc-daftar">${isiLc()}</div><div class="row" style="margin-top:12px"><button class="go">Simpan jenis lencana</button><button type="button" data-a="lcbatal">Batalkan perubahan</button></div></form></section>`;
  const segarLc = () => { const w = document.querySelector('#lc-daftar'); if (w) w.innerHTML = isiLc(); };
  const salinLc = () => (lcEdit ??= daftarLencana().map((x) => ({ ...x })));

  const tabAtur = () => `${kartuLc()}<section class="card" style="margin-top:14px"><h2>Daftar spesial skill</h2><p class="mu" style="margin:4px 0 12px">Satu skill per baris. Pilihan ini yang muncul saat mengisi profil pemain.</p><form id="ttskill"><textarea id="tsk" rows="8" style="width:100%">${h((c.st().U.skill ?? []).join('\n'))}</textarea><button class="go" style="margin-top:10px">Simpan daftar</button></form></section>${c.impor()}
    <section class="card" style="margin-top:14px"><h2>Cara rating dihitung</h2><p class="mu" style="margin-top:4px">Rating 0 sampai 100 adalah rata-rata berbobot lima sumbu pentagon, dengan bobot berbeda untuk setiap lane. Contoh Gold Laner: Farming 30%, Damage 30%, Teamfight 20%, Ketahanan 10%, Objektif 10%. Admin bisa mengoreksi rating di profil pemain bila perlu.</p></section>`;

  /* tab versi */
  const tabVersi = () => {
    const tv = c.st().U.tv ?? [], S = c.st().S;
    return `<section class="card" style="margin-top:14px"><h2>Riwayat versi tier</h2><p class="mu" style="margin:4px 0 12px">Setiap kali tier dikunci, susunan tier saat itu disimpan sebagai versi.</p>${tv.length ? `<table><thead><tr><th>Versi</th><th>Waktu</th><th>Oleh</th><th>Isi</th><th>Berubah sejak versi ini</th></tr></thead><tbody>${tv.map((v) => { const ubah = S.players.filter((p) => v.tier[p.id] && v.tier[p.id] !== p.tier); const isi = c.TIERS.map((t) => `${t} ${Object.values(v.tier).filter((x) => x === t).length}`).join(' · '); return `<tr><td><b>v${v.v}</b></td><td>${c.waktu(v.t)}</td><td>${h(v.oleh)}</td><td>${isi}</td><td>${ubah.length ? ubah.slice(0, 6).map((p) => `${h(p.nick)} ${v.tier[p.id]} → ${p.tier ?? '-'}`).join('<br>') + (ubah.length > 6 ? `<br><span class="mu">dan ${ubah.length - 6} lainnya</span>` : '') : '<span class="mu">Tidak ada</span>'}</td></tr>`; }).join('')}</tbody></table>` : '<p>Belum ada versi. Versi pertama tersimpan saat tier dikunci.</p>'}</section>`;
  };

  const halaman = () => `${kepala()}${tab === 'pemain' ? daftar() : tab === 'saran' ? tabSaran() : tab === 'atur' ? tabAtur() : tabVersi()}`;

  /* formulir profil */
  const formulir = (i) => {
    const mp = String(i).startsWith('m') ? bebas().find((x) => x.no === +String(i).slice(1)) : null;
    const S = c.st().S, p = mp ?? S.players.find((x) => x.id === +i), pr = p.profil ?? { grup: GRUP_DARI_ROLE[p.role] ?? 'gold', sumbu: {}, stat: {}, skill: [], hero: (p.heroes ?? []).slice(0, 3), sumber: 'manual', yakin: 'sedang' };
    const sk = c.st().U.skill ?? [];
    c.buka(`<form id="ttf" data-id="${mp ? `m${mp.no}` : p.id}" class="tt-form"><h2>Profil tiering: ${h(p.nick)}</h2><p class="mu" style="margin:4px 0 14px">${mp ? `Member web lama, belum daftar S4. Nilai ini otomatis dipakai saat ia mendaftar dan terhubung.` : `${h(p.role)}, cadangan ${h(p.cad ?? '-')}.`} Nilai 0 sampai 100 dibanding pemain lain di lane yang sama.</p>
    <div class="grid"><label>Lane utama<select id="tf-grup">${opsi(GRUP.map(([k, l]) => [k, l]), pr.grup)}</select></label><label>Bisa juga main<select id="tf-grup2">${opsi([['', 'Tidak ada'], ...GRUP.map(([k, l]) => [k, l])], pr.grup2 ?? '')}</select></label></div>
    <div class="tt-penta"><div id="tf-prev">${pentagon(pr.sumbu, null, { label: h(p.nick) })}</div><div class="grid tt-sumbu">${SUMBU.map(([k, l]) => `<label>${l}<input id="tf-s-${k}" data-sumbu="1" type="number" min="0" max="100" required value="${pr.sumbu?.[k] ?? ''}"></label>`).join('')}<label>Koreksi rating<input id="tf-ovr" type="number" min="0" max="100" placeholder="Otomatis: ${rating(pr) ?? '-'}" value="${typeof pr.ovr === 'number' ? pr.ovr : ''}"></label></div></div>
    <h3 class="tt-h3">Peringkat statistik <span class="mu">(persentil 0 sampai 100, member hanya melihat "Top X%")</span></h3><div class="grid">${STAT.map(([k, l]) => `<label>${l}<input id="tf-t-${k}" type="number" min="0" max="100" value="${pr.stat?.[k] ?? ''}"></label>`).join('')}</div>
    <h3 class="tt-h3">Spesial skill <span class="mu">(maksimal 5)</span></h3><div class="tt-cek">${sk.map((x) => `<label><input type="checkbox" name="tf-skill" value="${h(x)}" ${pr.skill?.includes(x) ? 'checked' : ''}> ${h(x)}</label>`).join('') || '<span class="mu">Daftar skill masih kosong. Isi di tab Pengaturan.</span>'}</div>
    <div class="tt-hero">${pilihHero('tf-h', pr.hero, h, { judul: 'Hero andalan', wajib: false })}</div>
    <div class="grid" style="margin-top:12px"><label>Gaya main<input id="tf-gaya" maxlength="40" placeholder="Otomatis: ${h(gaya({ ...pr, gaya: '' }))}" value="${h(pr.gaya ?? '')}"></label><label>Sumber data<select id="tf-sumber">${opsi(SUMBER, pr.sumber)}</select></label><label>Keyakinan<select id="tf-yakin">${opsi(YAKIN, pr.yakin)}</select></label></div>
    <label style="margin-top:12px;display:block">Catatan panel <span class="mu">(hanya terlihat admin)</span><textarea id="tf-cat" rows="2" maxlength="300" style="width:100%">${h(pr.catatan ?? '')}</textarea></label>
    <div class="row" style="margin-top:16px"><button class="go" style="flex:1">Simpan profil</button>${p.profil ? `<button type="button" data-a="tthapus" data-id="${mp ? `m${mp.no}` : p.id}">Hapus profil</button>` : ''}<button type="button" data-a="tutup">Tutup</button></div></form>`);
  };
  /* pilih member web lama untuk dihubungkan. Nickname hanya membantu mencari; yang disimpan adalah member_id. */
  const isiTaut = (pid) => {
    const p = c.st().S.players.find((x) => x.id === pid), q = cariTaut.trim().toLowerCase(), sama = (x) => x.nick.toLowerCase() === p.nick.toLowerCase();
    const L = (pool()?.list ?? []).filter((x) => x.pid == null && !x.hilang && (!q || x.nick.toLowerCase().includes(q) || x.mid.toLowerCase() === q)).sort((a, b) => sama(b) - sama(a) || a.nick.localeCompare(b.nick)).slice(0, 30);
    return L.length ? `<ul class="tt-taut">${L.map((x) => `<li><button type="button" data-a="ttpasang" data-id="${pid}:${x.no}"><b>${h(x.nick)}</b><span class="mu">member_id ${h(x.mid)}${x.eligible ? '' : ' · belum memenuhi syarat'}${x.profil ? ' · sudah dinilai' : ''}</span>${sama(x) ? '<em>Nickname sama</em>' : ''}</button></li>`).join('')}</ul>` : '<p class="mu">Tidak ada member yang cocok.</p>';
  };
  const dialogTaut = (pid) => {
    const p = c.st().S.players.find((x) => x.id === pid); if (!p) return;
    c.buka(`<div class="tt-tautw"><h2>Hubungkan ${h(p.nick)}</h2><p class="mu" style="margin:4px 0 12px">Pilih member web lama yang sama dengan pendaftar ini. Pastikan orangnya benar, karena nickname bisa sama. Nilai tiering member dipakai kalau pemain belum punya profil.</p><label>Cari nickname atau member_id<input id="tt-cari" data-pid="${pid}" type="search" autocomplete="off"></label><div id="tt-hasil" style="margin-top:10px">${isiTaut(pid)}</div><button type="button" data-a="tutup" style="width:100%;margin-top:12px">Batal</button></div>`);
  };
  const bacaSumbu = () => Object.fromEntries(SUMBU.map(([k]) => [k, document.querySelector(`#tf-s-${k}`)?.value]));

  const act = {
    tttab: (k) => { tab = k; c.go(); },
    ttedit: (i) => formulir(i),
    ttpakai: (i) => c.kirim('tier.terapkan', { pid: [+i] }),
    ttlagi: () => { batas += 100; c.go(); },
    lctambah: () => { salinLc().push({ nama: 'Lencana baru', warna: 'oranye', ikon: 'bintang' }); segarLc(); document.querySelector('#lc-daftar .lc-baris:last-of-type input')?.select(); },
    lcgeser: (x) => { const [i, d] = String(x).split(':').map(Number), L = salinLc(); [L[i], L[i + d]] = [L[i + d], L[i]]; segarLc(); },
    lchapus: async (i) => { const L = salinLc(), x = L[+i]; if (!(await c.yakin('Hapus lencana ini?', `"${x.nama}" akan dilepas dari semua pemain setelah disimpan.`, 'Hapus', true))) return; L.splice(+i, 1); segarLc(); },
    lcbatal: () => { lcEdit = null; segarLc(); },
    ttlencana: (i) => {
      const m = String(i).startsWith('m'), p = m ? bebas().find((x) => x.no === +String(i).slice(1)) ?? (pool()?.list ?? []).find((x) => x.no === +String(i).slice(1)) : c.st().S.players.find((x) => x.id === +i); if (!p) return;
      c.buka(`<form id="ttlc" data-id="${i}"><h2>Lencana ${h(p.nick)}</h2><p class="mu" style="margin:4px 0 12px">Lencana tampil di samping nama dan memberi bingkai khusus pada kartu. Kalau lebih dari satu, bingkai mengikuti yang paling atas.</p><div class="lc-pilih">${daftarLencana().map((x) => `<label class="lc-opsi"><input type="checkbox" name="lc" value="${h(x.k)}" ${p.lencana?.includes(x.k) ? 'checked' : ''}>${tagSatu(x, h)}</label>`).join('')}</div>${c.st().role === 'super' ? '<p class="mu" style="margin-top:10px;font-size:13px">Jenis lencana bisa ditambah di tab Pengaturan.</p>' : ''}<div class="row" style="margin-top:16px"><button class="go" style="flex:1">Simpan lencana</button><button type="button" data-a="tutup">Batal</button></div></form>`);
    },
    ttsinkron: () => { c.say('Mengambil data dari web lama.'); c.kirim('pool.sinkron', {}); },
    tttaut: (i) => { cariTaut = ''; dialogTaut(+i); },
    ttpasang: async (x) => { const [pid, no] = String(x).split(':').map(Number); const ok = await c.kirim('pool.tautkan', { pid, no }); if (ok) c.tutupDlg(true); },
    ttlepas: async (i) => { const p = c.st().S.players.find((x) => x.id === +i), t = p && tautan(p); if (!(await c.yakin('Lepas dari member web lama?', `${p?.nick ?? 'Pemain ini'} tidak lagi terhubung ke ${t?.nick ?? 'member'}. Nilai tiering pemain tetap ada.`, 'Lepas'))) return; c.kirim('pool.lepas', { pid: +i }); },
    ttsemua: async () => (await c.yakin('Terapkan semua saran tier?', 'Tier pemain yang berbeda dari saran akan diganti. Pemain yang sudah dilelang tidak berubah.', 'Terapkan')) && c.kirim('tier.terapkan', {}),
    tthapus: async (i) => { if (!(await c.yakin('Hapus profil tiering?', 'Nilai pentagon, statistik, dan skill pemain ini akan dihapus.', 'Hapus', true))) return; c.tutupDlg(await (String(i).startsWith('m') ? c.kirim('pool.profilHapus', { no: +String(i).slice(1) }) : c.kirim('profil.hapus', { pid: +i }))); },
  };
  const FORM = {
    ttf: (fm, v) => {
      const num = (x) => (x === '' ? undefined : +x), skill = [...fm.querySelectorAll('[name=tf-skill]:checked')].map((x) => x.value);
      if (skill.length > 5) { c.say('Pilih maksimal 5 spesial skill.'); return false; }
      const id = fm.dataset.id, kunci = id.startsWith('m') ? ['pool.profil', { no: +id.slice(1) }] : ['profil.simpan', { pid: +id }];
      return c.kirim(kunci[0], { ...kunci[1], grup: v('tf-grup'), grup2: v('tf-grup2'), sumbu: Object.fromEntries(SUMBU.map(([k]) => [k, num(v(`tf-s-${k}`))])), stat: Object.fromEntries(STAT.map(([k]) => [k, num(v(`tf-t-${k}`))]).filter(([, x]) => x !== undefined)), skill, hero: [0, 1, 2].map((j) => rapikanHero(v(`tf-h${j}`))).filter(Boolean), gaya: v('tf-gaya'), ovr: v('tf-ovr') === '' ? null : +v('tf-ovr'), sumber: v('tf-sumber'), yakin: v('tf-yakin'), catatan: v('tf-cat') });
    },
    ttlc: (fm) => { const i = fm.dataset.id, daftar = [...fm.querySelectorAll('[name=lc]:checked')].map((x) => x.value); return c.kirim('lencana.atur', { ...(i.startsWith('m') ? { no: +i.slice(1) } : { pid: +i }), daftar }); },
    ttlcd: async () => { const ok = await c.kirim('lencana.daftar', { daftar: salinLc() }); if (ok) lcEdit = null; return false; },
    ttkuota: (_, v) => c.kirim('tier.kuota', { sss: +v('tq-sss'), s: +v('tq-s'), a: +v('tq-a'), b: +v('tq-b') }),
    ttskill: (_, v) => c.kirim('skill.atur', { daftar: v('tsk').split('\n').map((x) => x.trim()).filter(Boolean) }),
  };
  /** perubahan filter dan pratinjau pentagon tanpa menggambar ulang halaman */
  const ubah = (t) => {
    if (t.dataset?.lcf) { const i = +t.closest('.lc-baris').dataset.i, L = salinLc(); L[i][t.dataset.lcf] = t.value; const pv = t.closest('.lc-baris').querySelector('.lc-prev'); if (pv) pv.innerHTML = tagSatu(L[i], h); return true; }
    if (['ttq', 'ttg', 'ttt', 'ttk', 'tta'].includes(t.id)) { f = { ...f, [{ ttq: 'q', ttg: 'grup', ttt: 'tier', ttk: 'ket', tta: 'asal' }[t.id]]: t.value }; batas = 100; c.go(); return true; }
    if (t.id === 'tt-cari') { if (t.value === cariTaut) return true; cariTaut = t.value; const w = document.querySelector('#tt-hasil'); if (w) w.innerHTML = isiTaut(+t.dataset.pid); return true; }
    if (t.dataset?.sumbu) { const x = document.querySelector('#tf-prev'); if (x) x.innerHTML = pentagon(Object.fromEntries(Object.entries(bacaSumbu()).map(([k, n]) => [k, Math.max(0, Math.min(100, +n || 0))])), null); return true; }
    return false;
  };
  return { halaman, act, FORM, ubah, kartu: kartuLengkap };
}
