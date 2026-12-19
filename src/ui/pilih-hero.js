// Tiga kotak hero signature dengan daftar 134 hero dan potret yang ikut berganti saat diketik.
import { cariHero, NAMA_HERO, rapikanHero } from '../shared/hero.js';

// lingkaran selalu ada supaya kotak tidak bergeser; gambarnya muncul kalau nama dikenal
const foto = (nama) => { const x = cariHero(nama); return `<span class="ph-img"><img src="${x ? x.gambar : ''}" alt="" width="36" height="36" ${x ? '' : 'hidden'}></span>`; };

/** id: awalan kotak (id0, id1, id2). nilai: hero yang sudah tersimpan */
export const pilihHero = (id, nilai, h) => `<fieldset class="ph" style="grid-column:1/-1"><legend>Tiga hero signature</legend><div class="ph-isi">${[0, 1, 2].map((j) => `<label class="ph-k">${foto(nilai?.[j])}<span class="ph-tx"><span>Hero ${j + 1}</span><input id="${id}${j}" list="daftar-hero" data-hero="1" required maxlength="24" autocomplete="off" value="${h(nilai?.[j] ?? '')}"></span></label>`).join('')}</div><datalist id="daftar-hero">${NAMA_HERO.map((x) => `<option value="${h(x)}">`).join('')}</datalist></fieldset>`;

/** dipanggil dari pendengar input global */
export const segarHero = (t) => { const img = t.closest('.ph-k')?.querySelector('.ph-img img'), x = cariHero(t.value); if (!img) return; img.hidden = !x; if (x) img.src = x.gambar; };

export const bacaHero = (id) => [0, 1, 2].map((j) => rapikanHero(document.getElementById(id + j)?.value)).filter(Boolean);
