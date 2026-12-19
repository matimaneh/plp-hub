// Daftar hero MLBB dan pencarian gambar. Nama dicocokkan tanpa huruf besar, spasi, dan tanda baca.
import DATA from './hero-mlbb.json' with { type: 'json' };

const kunci = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const PETA = new Map(DATA.hero.map((x) => [kunci(x.nama), x]));

export const SEMUA_HERO = DATA.hero;
export const NAMA_HERO = DATA.hero.map((x) => x.nama);
export const cariHero = (nama) => PETA.get(kunci(nama));
/** nama resmi kalau dikenal, selain itu teks aslinya */
export const rapikanHero = (nama) => cariHero(nama)?.nama ?? String(nama ?? '').trim();
