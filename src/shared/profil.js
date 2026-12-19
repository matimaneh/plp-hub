// Profil tiering pemain: pentagon, peringkat statistik, spesial skill, hero andalan, dan saran tier.
// Dipakai bersama oleh server (validasi, saran) dan tampilan (kartu, panel).

/** lima sumbu pentagon, nilai 0 sampai 100 dibanding pemain di kelompok peran yang sama */
/** lencana kehormatan yang diberi admin. Urutan = prioritas bingkai kartu kalau seseorang punya lebih dari satu. */
/** warna lencana: [aksen, terang]. "merah" memakai bingkai merah-putih */
export const WARNA_LC = { hitamemas: ['#f5c451', '#fff3c4'], emas: ['#f5c451', '#ffe9a6'], platina: ['#c9d4e6', '#ffffff'], perunggu: ['#e0915a', '#ffc89b'], toska: ['#2fe0b4', '#a5ffe6'], merah: ['#ff3b55', '#ffffff'], ungu: ['#b38bff', '#ead9ff'], biru: ['#4da3ff', '#d2e8ff'], oranye: ['#ff9a3c', '#ffdcb8'], hijau: ['#4ade80', '#d1fadf'], langit: ['#38d9ff', '#cdf6ff'], pink: ['#ff6fb5', '#ffd6ea'], kuning: ['#ffe14a', '#fff6c2'], merahtua: ['#e1314b', '#ffb3be'], obsidian: ['#8e9ab0', '#e3e8f0'] };
export const NAMA_WARNA_LC = { hitamemas: 'Hitam emas', emas: 'Emas', platina: 'Platina', perunggu: 'Perunggu', toska: 'Toska', merah: 'Merah-putih', ungu: 'Ungu', biru: 'Biru', oranye: 'Oranye', hijau: 'Hijau', langit: 'Biru langit', pink: 'Merah muda', kuning: 'Kuning', merahtua: 'Merah', obsidian: 'Obsidian' };
export const IKON_LC = { piala: 'Piala', medali: 'Medali', perisai: 'Perisai', mahkota: 'Mahkota', bintang: 'Bintang', petir: 'Petir', kunci: 'Kunci', api: 'Api', pedang: 'Pedang', target: 'Target', permata: 'Permata', roket: 'Roket', hati: 'Hati', mikrofon: 'Mikrofon', topi: 'Topi wisuda', jempol: 'Jempol' };
/** daftar awal. Urutan = prioritas bingkai kartu kalau seseorang punya lebih dari satu lencana. Bisa diubah Pengurus Utama. */
export const LENCANA_AWAL = [
  { k: 'ketua', nama: 'Ketua PLP', warna: 'hitamemas', ikon: 'mahkota' },
  { k: 's1', nama: 'Juara S1', warna: 'emas', ikon: 'piala' }, { k: 's2', nama: 'Juara S2', warna: 'platina', ikon: 'piala' }, { k: 's3', nama: 'Juara S3', warna: 'perunggu', ikon: 'piala' },
  { k: 'by1', nama: 'Juara BY1', warna: 'toska', ikon: 'piala' }, { k: 'timnas', nama: 'Timnas PLP', warna: 'merah', ikon: 'perisai' },
  { k: 'admin', nama: 'Admin PLP', warna: 'biru', ikon: 'kunci' },
];
export const lencanaUtama = (L, daftar = LENCANA_AWAL) => daftar.find((x) => L?.includes(x.k)) ?? null;
export const SUMBU = [['farm', 'Farming'], ['dmg', 'Damage'], ['tf', 'Teamfight'], ['tahan', 'Ketahanan'], ['obj', 'Objektif']];

/** peran tiering mengikuti lane yang benar-benar dimainkan. Pemain dibandingkan dengan pemain di lane yang sama. */
export const GRUP = [
  ['gold', 'Gold Laner', 'Gold lane'],
  ['jungle', 'Jungler', 'Jungle'],
  ['mid', 'Mid Laner', 'Mid lane'],
  ['roam', 'Roamer', 'Roam'],
  ['exp', 'Exp Laner', 'Exp lane'],
];
/** lane pendaftaran ke peran tiering, dipakai sebagai isian awal */
/** @type {Record<string, string>} */
export const GRUP_DARI_ROLE = { 'Gold Lane': 'gold', Jungle: 'jungle', Mid: 'mid', Roam: 'roam', EXP: 'exp' };
/** kunci lama (sebelum 19 Des 2026) ke kunci lane */
export const grupLama = (g, role) => ({ farm: role === 'Mid' ? 'mid' : 'gold', play: 'jungle', sup: 'roam' })[g] ?? g;
export const namaGrup = (g) => GRUP.find((x) => x[0] === g)?.[1] ?? '';

/** bobot rating per kelompok, disesuaikan dari rumus analis S3 */
export const BOBOT = {
  gold: { farm: 0.3, dmg: 0.3, tf: 0.2, tahan: 0.1, obj: 0.1 },
  jungle: { dmg: 0.3, tf: 0.3, farm: 0.2, obj: 0.1, tahan: 0.1 },
  mid: { dmg: 0.35, tf: 0.25, farm: 0.2, tahan: 0.1, obj: 0.1 },
  roam: { tf: 0.4, tahan: 0.35, obj: 0.1, dmg: 0.1, farm: 0.05 },
  exp: { tahan: 0.3, tf: 0.25, obj: 0.25, dmg: 0.1, farm: 0.1 },
};

/** statistik yang ditampilkan hanya sebagai peringkat, disimpan sebagai persentil 0 sampai 100 */
export const STAT = [['gpm', 'Gold per menit'], ['dmgshare', 'Porsi damage tim'], ['kp', 'Kill participation'], ['kda', 'KDA'], ['dpd', 'Damage per kematian']];
export const top = (pct) => `Top ${Math.max(1, Math.min(100, Math.round(100 - pct)))}%`;

export const SKILL_AWAL = ['Shotcaller', 'Initiator', 'Late game carry', 'Early game pressure', 'Clutch', 'Map awareness', 'Flex player', 'Mentor', 'Hero pool luas', 'Objective control'];
export const SUMBER = [['manual', 'Penilaian admin'], ['s3', 'Data S3'], ['s4', 'Data S4'], ['panel', 'Penilaian panel'], ['contoh', 'Data contoh (demo)']];
export const YAKIN = [['rendah', 'Belum pasti'], ['sedang', 'Cukup'], ['tinggi', 'Yakin']];

/** rating 0 sampai 100: koreksi admin bila ada, selain itu rata-rata berbobot pentagon */
export const rating = (pr) => {
  if (!pr) return null;
  if (typeof pr.ovr === 'number') return pr.ovr;
  const b = BOBOT[pr.grup], ax = pr.sumbu ?? {};
  if (!b || SUMBU.some(([k]) => typeof ax[k] !== 'number')) return null;
  return Math.round(SUMBU.reduce((s, [k]) => s + ax[k] * b[k], 0));
};

const FRASA = { farm: 'Spesialis farming', dmg: 'Penghasil damage', tf: 'Penggerak teamfight', tahan: 'Tembok pertahanan', obj: 'Pendorong objektif' };
/** gaya main: isian admin, atau dirangkai dari sumbu terkuat */
export const gaya = (pr) => {
  if (!pr) return '';
  if (pr.gaya) return pr.gaya;
  const ax = pr.sumbu ?? {}, k = SUMBU.map(([x]) => x).filter((x) => typeof ax[x] === 'number').sort((a, b) => ax[b] - ax[a])[0];
  return k ? `${namaGrup(pr.grup)} ${FRASA[k].toLowerCase()}`.trim() : '';
};

/** rata-rata sumbu pemain lain di kelompok yang sama, untuk garis pembanding pentagon */
export const rataGrup = (players, grup) => {
  const L = players.map((p) => p.profil).filter((pr) => pr?.grup === grup && SUMBU.every(([k]) => typeof pr.sumbu?.[k] === 'number'));
  if (!L.length) return null;
  return Object.fromEntries(SUMBU.map(([k]) => [k, Math.round(L.reduce((s, pr) => s + pr.sumbu[k], 0) / L.length)]));
};

/** peringkat rating di kelompok yang sama, dalam persen teratas */
export const peringkatGrup = (players, p) => {
  const r = rating(p.profil); if (r == null) return null;
  const L = players.map((x) => x.profil?.grup === p.profil.grup ? rating(x.profil) : null).filter((x) => x != null);
  const atas = L.filter((x) => x > r).length;
  return Math.max(1, Math.round(((atas + 1) / L.length) * 100));
};

export const KUOTA_AWAL = { sss: 16, s: 20, a: 25, b: 25 };
/**
 * Saran tier dari rating. SSS = sejumlah kuota teratas (bawaan sama dengan jumlah squad, karena 1 SSS per squad),
 * lalu S, A, B dibagi persentase dari sisa pemain yang sudah dinilai, sisanya N. Pemain belum dinilai tidak diberi saran.
 */
export const saranTier = (players, kuota = KUOTA_AWAL) => {
  const L = players.map((p) => [p, rating(p.profil)]).filter(([, r]) => r != null).sort((a, b) => b[1] - a[1] || (b[0].profil.yakin === 'tinggi') - (a[0].profil.yakin === 'tinggi') || a[0].id - b[0].id);
  const out = new Map(), nSSS = Math.min(Math.max(0, kuota.sss | 0), L.length), sisa = L.length - nSSS;
  const nS = Math.round((sisa * (kuota.s ?? 0)) / 100), nA = Math.round((sisa * (kuota.a ?? 0)) / 100), nB = Math.round((sisa * (kuota.b ?? 0)) / 100);
  L.forEach(([p], i) => { out.set(p.id, i < nSSS ? 'SSS' : i < nSSS + nS ? 'S' : i < nSSS + nS + nA ? 'A' : i < nSSS + nS + nA + nB ? 'B' : 'N'); });
  return out;
};

/** pemeriksaan keseimbangan sebelum tier dikunci */
export const simulasi = (players, squads, cfg, tiers) => {
  const inti = players.filter((p) => p.kind === 'inti' && p.status === 'disetujui'), cad = players.filter((p) => p.kind === 'cadangan' && p.status === 'disetujui');
  const per = Object.fromEntries(tiers.map((t) => [t, inti.filter((p) => p.tier === t).length]));
  const belum = inti.filter((p) => !p.tier).length + cad.filter((p) => !p.tier).length;
  const biaya = inti.reduce((s, p) => s + (cfg[p.tier] ?? 0), 0) + cad.length * (cfg.cadangan ?? 0), modal = squads * (cfg.budget ?? 0);
  const peringatan = [];
  if (per.SSS > squads) peringatan.push(`SSS ada ${per.SSS} orang, padahal hanya ${squads} squad. ${per.SSS - squads} pemain SSS tidak akan bisa dibeli.`);
  if (per.SSS < squads) peringatan.push(`SSS hanya ${per.SSS} orang untuk ${squads} squad. ${squads - per.SSS} squad tidak akan kebagian SSS.`);
  if (belum) peringatan.push(`${belum} pemain belum punya tier.`);
  if (biaya > modal) peringatan.push(`Total harga awal ${biaya} Gold melebihi total modal ${modal} Gold.`);
  if (inti.length < squads * (cfg.inti ?? 5)) peringatan.push(`Pemain inti ${inti.length} orang, kurang dari ${squads * (cfg.inti ?? 5)} slot.`);
  return { per, belum, biaya, modal, lebih: modal - biaya, perSquad: squads ? Math.round((modal - biaya) / squads) : 0, peringatan, nInti: inti.length, nCad: cad.length };
};
