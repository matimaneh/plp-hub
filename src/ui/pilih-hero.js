// Pemilih hero: tiga slot bergambar. Mengetuk slot membuka panel di bawahnya berisi pencarian,
// saringan role, dan kisi potret 134 hero. Nilai tersimpan di input dengan id tetap (id0, id1, id2).
import { cariHero, rapikanHero, SEMUA_HERO } from '../shared/hero.js';

const ROLE = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isiSlot = (nama, j) => {
  const x = cariHero(nama);
  return x ? `<img src="${x.gambar}" alt="" width="40" height="40"><span class="ph-nm"><small>Hero ${j + 1}</small><b>${esc(x.nama)}</b></span>`
    : `<span class="ph-kos" aria-hidden="true">+</span><span class="ph-nm"><small>Hero ${j + 1}</small><b class="ph-plh">Pilih hero</b></span>`;
};

/** id: awalan input (id0, id1, id2). nilai: hero tersimpan. wajib: ketiganya harus diisi. */
export const pilihHero = (id, nilai, h = esc, { judul = 'Tiga hero signature', wajib = true } = {}) => `<fieldset class="ph" data-ph="${id}" style="grid-column:1/-1"><legend>${judul}</legend><div class="ph-isi">${[0, 1, 2].map((j) => {
  const v = cariHero(nilai?.[j])?.nama ?? '';
  return `<div class="ph-k"><input class="ph-nilai" id="${id}${j}" value="${h(v)}" ${wajib ? 'required' : ''} tabindex="-1" aria-hidden="true" data-pesan="Pilih hero ${j + 1}"><button type="button" class="ph-btn" data-phslot="${id}:${j}" aria-expanded="false">${isiSlot(v, j)}</button></div>`;
}).join('')}</div><div class="ph-panel" hidden></div></fieldset>`;

/* panel pilihan untuk satu slot */
let aktif = null, cari = '', role = '';
const daftar = (fs) => {
  const pakai = [0, 1, 2].map((j) => fs.querySelector(`#${fs.dataset.ph}${j}`)?.value).filter(Boolean), k = cari.trim().toLowerCase();
  const L = SEMUA_HERO.filter((x) => (!role || x.role.includes(role)) && (!k || x.nama.toLowerCase().includes(k)));
  return L.length ? L.map((x) => `<button type="button" class="ph-h${pakai.includes(x.nama) ? ' dipakai' : ''}" data-phpilih="${esc(x.nama)}" ${pakai.includes(x.nama) ? 'aria-pressed="true"' : ''}><img src="${x.gambar}" alt="" width="52" height="52" loading="lazy" decoding="async"><span>${esc(x.nama)}</span></button>`).join('') : '<p class="ph-kosong">Hero tidak ditemukan.</p>';
};
const tutup = () => {
  if (!aktif) return; const { fs } = aktif, p = fs.querySelector('.ph-panel');
  if (p) { p.hidden = true; p.innerHTML = ''; } fs.querySelectorAll('.ph-btn').forEach((b) => { b.setAttribute('aria-expanded', 'false'); b.classList.remove('aktif'); }); aktif = null;
};
const buka = (btn) => {
  const [id, j] = btn.dataset.phslot.split(':'), fs = btn.closest('.ph');
  if (aktif && aktif.fs === fs && aktif.j === +j) { tutup(); return; }
  tutup(); aktif = { fs, id, j: +j }; cari = ''; role = '';
  btn.setAttribute('aria-expanded', 'true'); btn.classList.add('aktif');
  const p = fs.querySelector('.ph-panel'), ada = fs.querySelector(`#${id}${j}`).value;
  p.hidden = false;
  p.innerHTML = `<div class="ph-atas"><b>Pilih hero ${+j + 1}</b>${ada ? '<button type="button" class="ph-hapus" data-phhapus="1">Kosongkan</button>' : ''}<button type="button" class="ph-x" data-phtutup="1" aria-label="Tutup pilihan hero">×</button></div>
  <input type="search" class="ph-cari" placeholder="Cari nama hero" autocomplete="off" aria-label="Cari nama hero">
  <div class="ph-role" role="group" aria-label="Saring role">${['', ...ROLE].map((r) => `<button type="button" data-phrole="${r}" aria-pressed="${r === ''}">${r || 'Semua'}</button>`).join('')}</div>
  <div class="ph-kisi">${daftar(fs)}</div>`;
  const c = p.querySelector('.ph-cari'); if (matchMedia('(hover:hover)').matches) c.focus({ preventScroll: true });
  p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
const pasang = (nama) => {
  if (!aktif) return; const { fs, id, j } = aktif, x = cariHero(nama), inp = fs.querySelector(`#${id}${j}`);
  // hero yang sudah dipakai di slot lain ditukar, supaya tidak dobel
  const lain = [0, 1, 2].find((z) => z !== j && fs.querySelector(`#${id}${z}`).value === (x?.nama ?? ''));
  if (x && lain !== undefined) { const L = fs.querySelector(`#${id}${lain}`); L.value = inp.value; fs.querySelector(`[data-phslot="${id}:${lain}"]`).innerHTML = isiSlot(L.value, lain); }
  inp.value = x?.nama ?? ''; fs.querySelector(`[data-phslot="${id}:${j}"]`).innerHTML = isiSlot(inp.value, j);
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  const berikut = x ? [0, 1, 2].find((z) => z > j && !fs.querySelector(`#${id}${z}`).value) : undefined;
  tutup(); if (berikut !== undefined) buka(fs.querySelector(`[data-phslot="${id}:${berikut}"]`));
};

/** pasang pendengar sekali untuk seluruh halaman */
export const pasangPilihHero = (akar = document) => {
  akar.addEventListener('click', (e) => {
    const t = e.target.closest('[data-phslot],[data-phpilih],[data-phrole],[data-phtutup],[data-phhapus]'); if (!t) { if (aktif && !e.target.closest('.ph')) tutup(); return; }
    e.preventDefault();
    if (t.dataset.phslot) buka(t);
    else if (t.dataset.phpilih) pasang(t.dataset.phpilih);
    else if (t.dataset.phhapus) pasang('');
    else if (t.dataset.phtutup) tutup();
    else if (t.dataset.phrole !== undefined && aktif) { role = t.dataset.phrole; aktif.fs.querySelectorAll('[data-phrole]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.phrole === role)); }); aktif.fs.querySelector('.ph-kisi').innerHTML = daftar(aktif.fs); }
  });
  akar.addEventListener('input', (e) => { if (e.target.classList?.contains('ph-cari') && aktif) { cari = e.target.value; aktif.fs.querySelector('.ph-kisi').innerHTML = daftar(aktif.fs); } });
  akar.addEventListener('keydown', (e) => {
    if (!aktif) return;
    if (e.key === 'Escape' && e.target.closest('.ph')) { e.preventDefault(); e.stopPropagation(); const b = aktif.fs.querySelector(`[data-phslot="${aktif.id}:${aktif.j}"]`); tutup(); b?.focus(); }
    if (e.key === 'Enter' && e.target.classList?.contains('ph-cari')) { e.preventDefault(); const p = aktif.fs.querySelector('[data-phpilih]'); if (p) pasang(p.dataset.phpilih); }
  });
  // pesan yang jelas kalau slot wajib masih kosong
  akar.addEventListener('invalid', (e) => { const t = e.target; if (t.classList?.contains('ph-nilai')) { t.setCustomValidity(t.value ? '' : t.dataset.pesan); t.closest('.ph-k')?.querySelector('.ph-btn')?.classList.add('salah'); } }, true);
  akar.addEventListener('input', (e) => { const t = e.target; if (t.classList?.contains('ph-nilai')) { t.setCustomValidity(''); t.closest('.ph-k')?.querySelector('.ph-btn')?.classList.remove('salah'); } });
};

/** tidak dipakai lagi oleh slot baru; dipertahankan supaya pemanggil lama tetap jalan */
export const segarHero = () => {};
export const bacaHero = (id) => [0, 1, 2].map((j) => rapikanHero(document.getElementById(id + j)?.value)).filter(Boolean);
