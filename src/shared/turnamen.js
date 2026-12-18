// Mesin turnamen PLP HUB: bracket, skor, dan klasemen. Murni: tanpa jaringan, tanpa tanggal sistem.
// Yang disimpan hanya peserta, susunan laga, dan hasil. Siapa melawan siapa di babak berikutnya
// selalu dihitung ulang dari hasil, jadi koreksi skor di babak awal ikut memperbaiki babak sesudahnya.

export const FORMAT = {
  se: 'Single Elimination', de: 'Double Elimination', rr: 'Round Robin', swiss: 'Swiss', grup: 'Fase grup lalu gugur', ffa: 'Free For All (poin peringkat)',
};
export const KOSONG = -1; // slot tanpa lawan (bye)
export const POIN_FFA = [8, 7, 6, 5, 4, 3, 2, 1];

const pangkat2 = (n) => { let p = 1; while (p < n) p *= 2; return p; };
/** urutan seed standar: 1 dan 2 hanya bisa bertemu di final */
export function urutSeed(n) {
  let s = [1];
  while (s.length < n) { const m = s.length * 2 + 1; s = s.flatMap((x) => [x, m - x]); }
  return s;
}
const butuh = (bo) => Math.floor(bo / 2) + 1;

/* ---------- pembuat laga ---------- */
let nomor = 0;
const laga = (x) => ({ id: ++nomor, skor: null, pemenang: null, status: 'menunggu', jadwal: null, lapor: null, ...x });

/** bo: { utama, semifinal, final, grandfinal } */
function boUntuk(bo, sisaBabak, jalur) {
  if (jalur === 'GF' || jalur === 'GF2') return bo.grandfinal ?? bo.final ?? bo.utama ?? 1;
  if (sisaBabak === 0) return bo.final ?? bo.utama ?? 1;
  if (sisaBabak === 1) return bo.semifinal ?? bo.utama ?? 1;
  return bo.utama ?? 1;
}

/** Single Elimination. ids sudah urut seed. Mengembalikan laga babak demi babak. */
export function buatSE(ids, bo = {}, mulai = 1, tahap = 'utama') {
  nomor = mulai - 1;
  const n = pangkat2(Math.max(2, ids.length)), seed = urutSeed(n), babak = Math.log2(n), L = [];
  let lalu = [];
  for (let r = 1; r <= babak; r++) {
    const kini = [];
    for (let i = 0; i < n / 2 ** r; i++) {
      const x = r === 1
        ? laga({ tahap, jalur: 'U', babak: r, no: i + 1, a: ids[seed[2 * i] - 1] ?? KOSONG, b: ids[seed[2 * i + 1] - 1] ?? KOSONG })
        : laga({ tahap, jalur: 'U', babak: r, no: i + 1, dariA: { laga: lalu[2 * i].id, hasil: 'menang' }, dariB: { laga: lalu[2 * i + 1].id, hasil: 'menang' } });
      x.bo = boUntuk(bo, babak - r, 'U'); kini.push(x);
    }
    L.push(...kini); lalu = kini;
  }
  return L;
}

/** Double Elimination: upper bracket, lower bracket, grand final, dan reset bila juara lower menang. */
export function buatDE(ids, bo = {}, reset = true) {
  const U = buatSE(ids, bo, 1), n = pangkat2(Math.max(2, ids.length)), k = Math.log2(n), L = [...U];
  const ub = (r) => U.filter((x) => x.babak === r);
  let lb = [], rLb = 0;
  if (k >= 2) {
    // ronde 1 lower: sesama yang kalah di ronde 1 upper
    const k1 = ub(1); rLb++;
    lb = []; for (let i = 0; i < k1.length / 2; i++) lb.push(laga({ tahap: 'utama', jalur: 'L', babak: rLb, no: i + 1, dariA: { laga: k1[2 * i].id, hasil: 'kalah' }, dariB: { laga: k1[2 * i + 1].id, hasil: 'kalah' } }));
    L.push(...lb);
    for (let r = 2; r <= k; r++) {
      // yang kalah di upper turun dan bertemu pemenang lower; urutannya dibalik tiap ronde supaya tidak cepat bertemu lagi
      const turun = ub(r).map((x) => x.id), urut = r % 2 === 0 ? [...turun].reverse() : turun; rLb++;
      const temu = lb.map((x, i) => laga({ tahap: 'utama', jalur: 'L', babak: rLb, no: i + 1, dariA: { laga: x.id, hasil: 'menang' }, dariB: { laga: urut[i], hasil: 'kalah' } }));
      L.push(...temu); lb = temu;
      if (r < k) { rLb++; const sat = []; for (let i = 0; i < lb.length / 2; i++) sat.push(laga({ tahap: 'utama', jalur: 'L', babak: rLb, no: i + 1, dariA: { laga: lb[2 * i].id, hasil: 'menang' }, dariB: { laga: lb[2 * i + 1].id, hasil: 'menang' } })); L.push(...sat); lb = sat; }
    }
  } else {
    // dua peserta: yang kalah di upper langsung ke grand final
    lb = [{ id: ub(1)[0].id, palsu: true }];
  }
  for (const x of L.filter((z) => z.jalur === 'L')) x.bo = x === L.filter((z) => z.jalur === 'L').at(-1) ? bo.semifinal ?? bo.utama ?? 1 : bo.utama ?? 1;
  const ubFinal = U.at(-1), lbFinal = lb.at(-1);
  const gf = laga({ tahap: 'utama', jalur: 'GF', babak: 1, no: 1, dariA: { laga: ubFinal.id, hasil: 'menang' }, dariB: { laga: lbFinal.id, hasil: lbFinal.palsu ? 'kalah' : 'menang' } });
  gf.bo = boUntuk(bo, 0, 'GF'); L.push(gf);
  if (reset) { const g2 = laga({ tahap: 'utama', jalur: 'GF2', babak: 2, no: 1, dariA: { laga: gf.id, hasil: 'menang' }, dariB: { laga: gf.id, hasil: 'kalah' }, syarat: { laga: gf.id, menang: 'b' } }); g2.bo = gf.bo; L.push(g2); }
  // final upper tetap semifinal (bukan final), karena masih ada grand final
  ubFinal.bo = bo.semifinal ?? bo.utama ?? 1;
  return L;
}

/** Round robin dengan metode lingkaran. Setiap peserta bertemu semua peserta lain sekali. */
export function jadwalRR(ids) {
  const a = [...ids]; if (a.length % 2) a.push(KOSONG);
  const n = a.length, ronde = [];
  for (let r = 0; r < n - 1; r++) {
    const p = []; for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; if (x !== KOSONG && y !== KOSONG) p.push(r % 2 ? [y, x] : [x, y]); }
    ronde.push(p); a.splice(1, 0, a.pop());
  }
  return ronde;
}
/** @param {number[]} ids @param {any} bo @param {number|null} [grup] @param {number} [mulai] @param {string} [tahap] */
export function buatRR(ids, bo = {}, grup = null, mulai = 1, tahap = 'grup') {
  nomor = mulai - 1;
  return jadwalRR(ids).flatMap((p, r) => p.map(([a, b], i) => Object.assign(laga({ tahap, jalur: 'R', grup, babak: r + 1, no: i + 1, a, b }), { bo: bo.grup ?? bo.utama ?? 1 })));
}
/** bagi peserta ke grup secara ular: 1 2 3 4 4 3 2 1 ... supaya kekuatan grup merata */
export function bagiGrup(ids, jumlah) {
  const G = Array.from({ length: jumlah }, () => []);
  ids.forEach((x, i) => { const r = Math.floor(i / jumlah), j = i % jumlah; G[r % 2 ? jumlah - 1 - j : j].push(x); });
  return G;
}

/* ---------- menghitung ulang bracket dari hasil ---------- */
const sisi = (T, d) => {
  const L = T.laga.find((x) => x.id === d.laga); if (!L) return null;
  if (L.status !== 'selesai' && L.status !== 'bye') return null;
  if (L.pemenang === KOSONG) return KOSONG;
  return d.hasil === 'menang' ? L.pemenang : L.pemenang === L.a ? L.b : L.a;
};
/** Mengisi lawan tiap laga dari hasil laga sebelumnya. Hasil yang tidak lagi cocok dihapus. */
export function hitungUlang(T) {
  for (const x of T.laga) {
    if (x.ffa) continue;
    if (x.dariA) x.a = sisi(T, x.dariA);
    if (x.dariB) x.b = sisi(T, x.dariB);
    if (x.syarat) {
      // grand final reset hanya dimainkan bila juara lower bracket memenangi grand final pertama
      const g = T.laga.find((z) => z.id === x.syarat.laga);
      if (g?.status === 'selesai' && g.pemenang === g.a) { Object.assign(x, { status: 'batal', pemenang: null, skor: null }); continue; }
      if (x.status === 'batal') x.status = 'menunggu';
    }
    if (x.a == null || x.b == null) { if (x.status !== 'menunggu') Object.assign(x, { status: 'menunggu', pemenang: null, skor: null }); continue; }
    if (x.a === KOSONG || x.b === KOSONG) { Object.assign(x, { status: 'bye', pemenang: x.a === KOSONG ? x.b : x.a, skor: null }); continue; }
    if (x.status === 'selesai' && ![x.a, x.b].includes(x.pemenang)) Object.assign(x, { status: 'siap', pemenang: null, skor: null, lapor: null });
    if (x.status === 'menunggu' || x.status === 'bye') x.status = 'siap';
  }
  return T;
}

/** periksa skor seri: pemenang tepat mencapai jumlah kemenangan yang dibutuhkan */
export function cekSkor(bo, skor) {
  if (!Array.isArray(skor) || skor.length !== 2 || !skor.every((v) => Number.isInteger(v) && v >= 0)) return 'Skor tidak valid.';
  const n = butuh(bo), [a, b] = skor;
  if (Math.max(a, b) !== n || Math.min(a, b) >= n) return `Skor Best of ${bo} harus salah satu tim mencapai ${n} kemenangan.`;
  return null;
}
/** mode MCGG 4 lawan 4: tiap gim berisi peringkat empat pemain tim A, sisanya milik tim B */
export function poinAliansi(posisiA, poin = POIN_FFA) {
  if (!Array.isArray(posisiA) || posisiA.length !== 4 || new Set(posisiA).size !== 4 || !posisiA.every((p) => Number.isInteger(p) && p >= 1 && p <= 8)) return null;
  const a = posisiA.reduce((s, p) => s + poin[p - 1], 0), b = poin.reduce((s, x) => s + x, 0) - a;
  return [a, b];
}
export function skorAliansi(bo, games) {
  if (!Array.isArray(games) || !games.length || games.length > bo) return { galat: 'Isi hasil tiap gim.' };
  const w = [0, 0], detail = [];
  for (const g of games) {
    const p = poinAliansi(g); if (!p) return { galat: 'Tiap gim berisi empat peringkat berbeda dari 1 sampai 8 untuk tim pertama.' };
    if (p[0] === p[1]) return { galat: 'Poin sama. Ulangi gim penentu.' };
    w[p[0] > p[1] ? 0 : 1]++; detail.push(p);
  }
  const e = cekSkor(bo, w); if (e) return { galat: e };
  return { skor: w, detail };
}
export function terapkanSkor(T, id, skor) {
  const x = T.laga.find((z) => z.id === id);
  x.skor = skor; x.pemenang = skor[0] > skor[1] ? x.a : x.b; x.status = 'selesai';
  hitungUlang(T);
}
export function hapusSkor(T, id) {
  const x = T.laga.find((z) => z.id === id);
  Object.assign(x, { skor: null, pemenang: null, status: 'siap', lapor: null });
  hitungUlang(T);
}

/* ---------- klasemen ---------- */
/** klasemen round robin, grup, dan swiss: menang, selisih gim, gim menang, lalu seed */
/** @param {any} T @param {number[]} ids @param {(x: any) => boolean} [filter] */
export function klasemen(T, ids, filter = (_x) => true) {
  const row = Object.fromEntries(ids.map((i) => [i, { id: i, main: 0, menang: 0, kalah: 0, gm: 0, gk: 0, lawan: [], bye: 0 }]));
  for (const x of T.laga.filter((z) => !z.ffa && filter(z))) {
    if (x.status === 'bye' && row[x.pemenang]) { row[x.pemenang].menang++; row[x.pemenang].bye++; continue; }
    if (x.status !== 'selesai' || !row[x.a] || !row[x.b]) continue;
    const [sa, sb] = x.skor, A = row[x.a], B = row[x.b];
    A.main++; B.main++; A.gm += sa; A.gk += sb; B.gm += sb; B.gk += sa; A.lawan.push(x.b); B.lawan.push(x.a);
    if (x.pemenang === x.a) { A.menang++; B.kalah++; } else { B.menang++; A.kalah++; }
  }
  const L = Object.values(row);
  for (const r of L) r.buchholz = r.lawan.reduce((s, i) => s + (row[i]?.menang ?? 0), 0);
  const seed = (i) => ids.indexOf(i);
  return L.sort((a, b) => b.menang - a.menang || (T.format === 'swiss' ? b.buchholz - a.buchholz : 0) || (b.gm - b.gk) - (a.gm - a.gk) || b.gm - a.gm || seed(a.id) - seed(b.id));
}

/* ---------- swiss ---------- */
export function rondeSwiss(T, ids, ronde, bo = 1) {
  const K = klasemen(T, ids, (x) => x.jalur === 'R'), sudah = new Set(T.laga.filter((x) => x.jalur === 'R').map((x) => [x.a, x.b].sort().join(':')));
  const urut = K.map((r) => r.id), pasang = [];
  let sisa = [...urut];
  if (sisa.length % 2) {
    // bye untuk peringkat terbawah yang belum pernah bye
    const byeSiapa = [...sisa].reverse().find((i) => !T.laga.some((x) => x.status === 'bye' && x.jalur === 'R' && x.pemenang === i)) ?? sisa.at(-1);
    sisa = sisa.filter((i) => i !== byeSiapa); pasang.push([byeSiapa, KOSONG]);
  }
  const cari = (L) => {
    if (!L.length) return [];
    const [a, ...r] = L;
    for (let j = 0; j < r.length; j++) { if (sudah.has([a, r[j]].sort().join(':'))) continue; const t = cari(r.filter((_, k) => k !== j)); if (t) return [[a, r[j]], ...t]; }
    return null;
  };
  const hasil = cari(sisa) ?? sisa.reduce((acc, x, i) => (i % 2 ? (acc.at(-1).push(x), acc) : [...acc, [x]]), []);
  nomor = Math.max(0, ...T.laga.map((x) => x.id));
  return [...hasil, ...pasang].map(([a, b], i) => Object.assign(laga({ tahap: 'utama', jalur: 'R', babak: ronde, no: i + 1, a, b }), { bo }));
}

/* ---------- free for all (MCGG solo) ---------- */
/** satu ronde: peserta dibagi ke lobi berisi paling banyak `isi` orang, urut klasemen secara ular */
export function rondeFFA(T, ids, ronde, isi = 8) {
  const K = ronde === 1 ? ids : klasemenFFA(T, ids).map((r) => r.id), n = Math.ceil(K.length / isi), lobi = Array.from({ length: n }, () => []);
  K.forEach((x, i) => { const r = Math.floor(i / n), j = i % n; lobi[r % 2 ? n - 1 - j : j].push(x); });
  nomor = Math.max(0, ...T.laga.map((x) => x.id));
  return lobi.map((p, i) => laga({ tahap: 'utama', jalur: 'F', ffa: true, babak: ronde, no: i + 1, isi: p, urut: null, status: 'siap' }));
}
export function klasemenFFA(T, ids, poin = T.aturan?.poin ?? POIN_FFA) {
  const row = Object.fromEntries(ids.map((i) => [i, { id: i, main: 0, poin: 0, juara: 0, posisi: [] }]));
  for (const x of T.laga.filter((z) => z.ffa && z.status === 'selesai')) x.urut.forEach((i, k) => { const r = row[i]; if (!r) return; r.main++; r.poin += poin[k] ?? 0; r.posisi.push(k + 1); if (k === 0) r.juara++; });
  return Object.values(row).sort((a, b) => b.poin - a.poin || b.juara - a.juara || Math.min(...a.posisi, 99) - Math.min(...b.posisi, 99) || ids.indexOf(a.id) - ids.indexOf(b.id));
}

/* ---------- label ---------- */
export function namaBabak(T, x) {
  if (x.ffa) return `Ronde ${x.babak}, lobi ${x.no}`;
  if (x.jalur === 'GF') return 'Grand Final';
  if (x.jalur === 'GF2') return 'Grand Final (reset)';
  if (x.jalur === 'R') return x.grup != null ? `Grup ${String.fromCharCode(65 + x.grup)} · ronde ${x.babak}` : `Ronde ${x.babak}`;
  const sama = T.laga.filter((z) => z.jalur === x.jalur && z.tahap === x.tahap), maks = Math.max(...sama.map((z) => z.babak));
  if (x.jalur === 'L') return x.babak === maks ? 'Final lower' : `Lower ronde ${x.babak}`;
  const sisa = maks - x.babak, de = T.format === 'de';
  if (sisa === 0) return de ? 'Final upper' : 'Final';
  if (sisa === 1) return de ? 'Semifinal upper' : 'Semifinal';
  if (sisa === 2) return de ? 'Perempat final upper' : 'Perempat final';
  return `${de ? 'Upper ronde' : 'Babak'} ${x.babak}`;
}

/** juara dan urutan akhir untuk format gugur */
export function juara(T) {
  if (T.format === 'ffa') return klasemenFFA(T, T.urut ?? []).map((r) => r.id);
  if (['rr', 'swiss'].includes(T.format)) return klasemen(T, T.urut ?? []).map((r) => r.id);
  const akhir = T.laga.filter((x) => x.tahap === 'utama' && x.jalur !== 'R' && x.status === 'selesai');
  const gf2 = T.laga.find((x) => x.jalur === 'GF2' && x.status === 'selesai'), gf = T.laga.find((x) => x.jalur === 'GF' && x.status === 'selesai');
  const fin = gf2 ?? gf ?? T.laga.filter((x) => x.jalur === 'U' && x.tahap === 'utama').at(-1);
  if (!fin || fin.status !== 'selesai') return [];
  const kalah = fin.pemenang === fin.a ? fin.b : fin.a;
  return [fin.pemenang, kalah, ...akhir.filter((x) => x !== fin).sort((a, b) => b.babak - a.babak).map((x) => (x.pemenang === x.a ? x.b : x.a)).filter((i) => i !== KOSONG && i !== fin.pemenang && i !== kalah)].filter((v, i, a) => a.indexOf(v) === i);
}
