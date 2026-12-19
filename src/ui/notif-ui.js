// Lonceng notifikasi, pengaturan kategori, pengumuman admin, dan notifikasi HP (push).
// Server tetap memeriksa izin setiap perintah; tampilan ini hanya menyembunyikan yang tidak relevan.

const KAT = { penting: ['Penting untukmu', 'M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16.3 6.6 19.2l1.3-6-4.5-4 6-.6z'], auction: ['Auction', 'M5 20h10M7 16l8-8M12 4l6 6M9 6l6 6'], turnamen: ['Turnamen', 'M7 4h10v4a5 5 0 0 1-10 0zM4 5h3v3a3 3 0 0 1-3-3M20 5h-3v3a3 3 0 0 0 3-3M12 13v4M8 20h8'], kabar: ['Kabar PLP', 'M4 6h12v12H6a2 2 0 0 1-2-2zM16 9h4v8a1 1 0 0 1-2 0M7 9h6M7 12h6M7 15h4'], merch: ['Merch', 'M8 4l-4 3 2 3 2-1v11h8V9l2 1 2-3-4-3a4 4 0 0 1-8 0'] };
const PENJELAS = { auction: 'Auction akan mulai, bid-mu dilewati', turnamen: 'Turnamen dimulai, juara', kabar: 'Kabar baru dari admin', merch: 'Produk baru' };
const HAL = { beranda: 'Beranda', auction: 'Auction', turnamen: 'Turnamen', squad: 'Squad', lineup: 'Lineup', transfer: 'Transfer', timnas: 'Timnas', merch: 'Merch', event: 'Event', pemain: 'Pemain' };
const LS = 'plp-notif-tutup';

const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
const ub64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ikon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${(KAT[k] ?? KAT.kabar)[1]}"/></svg>`;
const BEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/></svg>';

export function buatNotifUI(c) {
  const { h } = c;
  let N = { list: [], baru: 0, pref: {}, langganan: 0 }, buka = false, tulis = false, hp = 'cek', sinkron = false;
  const st = () => c.st();
  const dukung = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
  const lalu = (t) => { const d = (Date.now() - t) / 6e4; return d < 1 ? 'baru saja' : d < 60 ? `${Math.floor(d)} menit lalu` : d < 1440 ? `${Math.floor(d / 60)} jam lalu` : d < 10080 ? `${Math.floor(d / 1440)} hari lalu` : c.waktu(t); };

  async function cekHP() {
    if (st().SAYA?.demo || !dukung()) { hp = 'tidak'; return; }
    try {
      const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription();
      hp = s && Notification.permission === 'granted' ? 'aktif' : Notification.permission === 'denied' ? 'ditolak' : 'mati';
      // HP yang sudah berlangganan dikabarkan lagi ke server sekali per sesi, supaya tidak hilang
      if (s && hp === 'aktif' && !sinkron && st().SAYA) { sinkron = true; const j = s.toJSON(); c.kirim('notif.langganan', { endpoint: j.endpoint, keys: j.keys, diam: true }); }
    } catch { hp = 'tidak'; }
  }

  async function aktifkan() {
    if (iphone()) { c.say('Di iPhone, pasang PLP HUB ke Layar Utama dulu, lalu buka dari ikonnya.'); return; }
    if (!dukung()) { c.say('Browser ini belum bisa menerima notifikasi. Coba Chrome di Android.'); return; }
    const r = await fetch('/api/notif/kunci').then((x) => x.json()).catch(() => null);
    if (!r?.kunci) { c.say('Notifikasi HP belum disiapkan Pengurus Utama.'); return; }
    const izin = await Notification.requestPermission();
    if (izin !== 'granted') { hp = izin === 'denied' ? 'ditolak' : 'mati'; c.say(izin === 'denied' ? 'Notifikasi diblokir. Buka pengaturan situs di browser untuk mengizinkan.' : 'Notifikasi belum diizinkan.'); segar(); return; }
    try {
      const reg = await navigator.serviceWorker.ready;
      const s = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(r.kunci) }));
      const j = s.toJSON();
      if (await c.kirim('notif.langganan', { endpoint: j.endpoint, keys: j.keys })) { hp = 'aktif'; sinkron = true; }
    } catch { c.say('Gagal menyalakan notifikasi. Coba lagi sebentar.'); }
    segar();
  }
  async function matikan() {
    try { const reg = await navigator.serviceWorker.ready, s = await reg.pushManager.getSubscription(); if (s) { await c.kirim('notif.berhenti', { endpoint: s.endpoint }); await s.unsubscribe(); } } catch {}
    hp = 'mati'; segar();
  }

  const lencana = () => {
    const b = document.querySelector('#lonceng'); if (!b) return;
    const n = Math.min(N.baru, 99);
    b.querySelector('.nb').textContent = n ? (N.baru > 99 ? '99+' : String(n)) : '';
    b.querySelector('.nb').hidden = !n;
    b.setAttribute('aria-label', n ? `Notifikasi, ${n} baru` : 'Notifikasi');
  };

  const kotakHP = () => {
    if (st().SAYA?.demo) return '<p class="nt-hp mu">Notifikasi HP tidak tersedia di ruang demo. Daftar di bawah tetap berjalan.</p>';
    if (hp === 'aktif') return `<div class="nt-hp ok"><span>Notifikasi HP ini <b>menyala</b>.</span><button type="button" data-a="nttes">Kirim tes</button><button type="button" data-a="ntmati">Matikan</button></div>`;
    if (iphone()) return `<div class="nt-hp"><b>Pakai iPhone?</b><ol><li>Buka PLP HUB di Safari.</li><li>Ketuk tombol Bagikan, pilih <b>Tambahkan ke Layar Utama</b>.</li><li>Buka PLP HUB dari ikon di Layar Utama, lalu nyalakan notifikasi di sini.</li></ol><span class="mu">Perlu iOS 16.4 atau lebih baru.</span></div>`;
    if (hp === 'tidak') return '<p class="nt-hp mu">Browser ini belum bisa menerima notifikasi HP.</p>';
    if (hp === 'ditolak') return '<p class="nt-hp">Notifikasi diblokir di browser ini. Buka pengaturan situs, izinkan Notifikasi, lalu muat ulang.</p>';
    return `<div class="nt-hp"><span>Dapatkan kabar langsung di HP, walau aplikasi ditutup.</span><button type="button" class="go" data-a="ntnyala">Nyalakan</button></div>`;
  };

  const admin = () => c.can('notif'), sup = () => st().SAYA?.peran?.includes('super');
  const daftar = () => !N.list.length ? '<p class="mu nt-kosong">Belum ada notifikasi.</p>' : `<div class="nt-bersih"><button type="button" data-a="ntbersih">Bersihkan semua</button></div><ul class="nt-list">${N.list.map((n) => `<li class="nt-li${n.t > (N.bacaDulu ?? 0) ? ' baru' : ''}"><button type="button" class="nt-x" data-a="ntsembunyi" data-id="${n.id}" aria-label="Hapus dari daftarku" title="Hapus dari daftarku"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button type="button" data-a="ntbuka" data-id="${h(n.hal || 'beranda')}" class="nt-i"><span class="nt-ik k-${h(n.kat)}">${ikon(n.kat)}</span><span class="nt-tx"><b>${h(n.judul)}</b>${n.isi ? `<span>${h(n.isi)}</span>` : ''}${n.gambar ? `<img class="nt-img" src="/api/berkas/${h(n.gambar)}${c.tanya?.() ?? ''}" alt="" loading="lazy">` : ''}<small>${(KAT[n.kat] ?? KAT.kabar)[0]} · ${lalu(n.t)}${n.oleh ? ` · dari ${h(n.oleh)}` : ''}</small></span></button>${admin() && (n.oleh || sup()) ? `<button type="button" class="nt-hps" data-a="nthapus" data-id="${n.id}">Hapus untuk semua member</button>` : ''}</li>`).join('')}</ul>`;

  const atur = () => `<details class="nt-atur"><summary>Atur jenis notifikasi</summary><div class="nt-sw"><label class="dis"><input type="checkbox" checked disabled><span><b>Penting untukmu</b><small>Kamu dibeli squad, tawaran transfer, pendaftaran disetujui, pesanan. Selalu menyala.</small></span></label>${Object.entries(PENJELAS).map(([k, l]) => `<label><input type="checkbox" data-ntpref="${k}" ${N.pref[k] !== false ? 'checked' : ''}><span><b>${KAT[k][0]}</b><small>${l}</small></span></label>`).join('')}</div></details>`;

  const formTulis = () => {
    const S = st().S, sup = st().SAYA?.peran?.includes('super');
    return `<form id="ntf" class="nt-form"><h2>Kirim pengumuman</h2><p class="mu">Langsung masuk ke lonceng dan HP penerima. Maksimal 10 pengumuman per jam.</p>
<label>Judul<input id="ntj" maxlength="80" required placeholder="Contoh: Auction diundur 30 menit"></label>
<label>Isi<textarea id="nti" maxlength="240" rows="3" required placeholder="Tulis singkat dan jelas"></textarea></label>
<label>Gambar (boleh dikosongkan)<input type="file" id="ntg" accept="image/jpeg,image/png,image/webp"><span class="mu nt-catat">Tampil besar di notifikasi HP Android. Di iPhone, gambar hanya terlihat di panel lonceng.</span></label><img id="ntgp" class="nt-gp" alt="" hidden>
<div class="nt-2"><label>Untuk<select id="ntke"><option value="semua">Semua member</option><option value="pic">Semua PIC</option><option value="admin">Semua admin</option><option value="squad">Satu squad</option></select></label>
<label id="ntsqw" hidden>Squad<select id="ntsq">${(S?.squads ?? []).map((q) => `<option value="${q.id}">${h(q.name)}</option>`).join('')}</select></label>
<label>Saat diketuk buka<select id="nthal">${Object.entries(HAL).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
<label>Jenis<select id="ntkat"><option value="kabar">Kabar PLP</option><option value="auction">Auction</option><option value="turnamen">Turnamen</option><option value="merch">Merch</option>${sup ? '<option value="penting">Penting (tidak bisa dimatikan)</option>' : ''}</select></label></div>
<div class="row nt-kaki"><button type="button" data-a="nttulis">Batal</button><button class="go">Kirim pengumuman</button></div></form>`;
  };

  const isiPanel = () => tulis ? formTulis() : `<div class="nt-kepala"><h2>Notifikasi</h2>${c.can('notif') ? '<button type="button" data-a="nttulis">Kirim pengumuman</button>' : ''}</div>${kotakHP()}${daftar()}${atur()}<button type="button" class="go nt-tutup" data-a="tutup">Tutup</button>`;

  function segar() {
    lencana();
    const d = document.querySelector('#dlg');
    if (buka && d?.open && d.querySelector('.nt-panel') && !d.querySelector('#ntf')?.contains(document.activeElement)) d.querySelector('.nt-panel').innerHTML = isiPanel();
    if (st().page === 'beranda' && document.querySelector('#ntajak')) document.querySelector('#ntajak').outerHTML = ajakan();
  }

  async function bukaPanel() {
    tulis = false; buka = true; N.bacaDulu = N.dibaca ?? 0;
    c.buka(`<div class="nt-panel">${isiPanel()}</div>`);
    if (N.baru) c.kirim('notif.baca', {});
    cekHP().then(segar);
  }

  /** kartu ajakan di Beranda: muncul sampai notifikasi menyala atau ditutup */
  const ajakan = () => {
    if (st().SAYA?.demo || hp === 'aktif' || hp === 'cek' || hp === 'tidak' && !iphone()) return '<span id="ntajak" hidden></span>';
    try { if (localStorage.getItem(LS)) return '<span id="ntajak" hidden></span>'; } catch {}
    return `<section class="card nt-ajak" id="ntajak"><span class="nt-ik k-kabar">${BEL}</span><div><b>Jangan ketinggalan kabar PLP</b><span class="mu">${iphone() ? 'Pasang PLP HUB ke Layar Utama iPhone, lalu nyalakan notifikasi dari ikon lonceng.' : hp === 'ditolak' ? 'Notifikasi diblokir di browser ini. Izinkan lewat pengaturan situs.' : 'Nyalakan notifikasi supaya tahu saat kamu dibeli squad, jadwal laga, dan kabar baru.'}</span></div><div class="row">${iphone() || hp === 'ditolak' ? '<button type="button" data-a="ntlonceng">Lihat caranya</button>' : '<button type="button" class="go" data-a="ntnyala">Nyalakan</button>'}<button type="button" data-a="ntnanti" aria-label="Tutup ajakan">Nanti</button></div></section>`;
  };

  /** kartu Pengurus Utama: membuat pasangan kunci notifikasi di browser ini, tidak pernah dikirim ke server */
  const kartuKunci = () => !st().SAYA?.peran?.includes('super') || st().SAYA?.demo ? '' : `<section class="card" style="margin-top:16px" id="ntkunci"><h2>Kunci notifikasi HP</h2><p class="mu" style="margin:6px 0 12px">Dibuat sekali saja. Kunci dibuat di browser ini dan tidak dikirim ke mana pun. Simpan keduanya di Cloudflare sebagai <b>Secret</b>.</p><div id="ntks"><button type="button" data-a="ntcekkunci">Cek status</button></div></section>`;
  async function cekKunci() {
    const r = await fetch('/api/notif/kunci').then((x) => x.json()).catch(() => null), w = document.querySelector('#ntks'); if (!w) return;
    w.innerHTML = r?.kunci ? '<p class="nt-hp ok">Kunci sudah terpasang. Notifikasi HP siap dipakai.</p>' : '<p class="mu">Kunci belum terpasang.</p><button type="button" class="go" data-a="ntbuatkunci">Buat kunci baru</button>';
  }
  async function buatKunci() {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), j = await crypto.subtle.exportKey('jwk', k.privateKey);
    const pub = ub64(new Uint8Array([4, ...b64(j.x), ...b64(j.y)])), w = document.querySelector('#ntks'); if (!w) return;
    const kolom = (n, v, l) => `<label class="nt-kunci">${l}<span class="row"><input readonly value="${v}" id="ntk-${n}" aria-label="${l}"><button type="button" data-a="ntsalin" data-id="${n}">Salin</button></span></label>`;
    w.innerHTML = `<ol class="nt-langkah"><li>Buka Cloudflare, masuk ke <b>Workers &amp; Pages</b>, pilih <b>plp-hub</b>, lalu <b>Settings</b> dan <b>Variables and Secrets</b>.</li><li>Tekan <b>Add</b>, pilih jenis <b>Secret</b>, nama <code>VAPID_PUBLIC_KEY</code>, tempel kunci publik.</li><li>Tekan <b>Add</b> lagi, jenis <b>Secret</b>, nama <code>VAPID_PRIVATE_KEY</code>, tempel kunci rahasia.</li><li>Tekan <b>Deploy</b>. Setelah itu tekan Cek status di sini.</li></ol>${kolom('pub', pub, 'Kunci publik')}${kolom('priv', j.d, 'Kunci rahasia (jangan dikirim ke siapa pun, termasuk lewat chat)')}<p class="mu" style="margin-top:10px">Kalau halaman ini ditutup sebelum disimpan, buat kunci baru saja.</p><button type="button" data-a="ntcekkunci">Cek status</button>`;
  }

  const act = {
    ntlonceng: () => bukaPanel(),
    ntnyala: () => aktifkan(),
    ntmati: () => matikan(),
    nttes: () => c.kirim('notif.tes', {}),
    ntsembunyi: (id) => { N.list = N.list.filter((n) => n.id !== +id); segar(); c.kirim('notif.sembunyi', { id: +id }); },
    ntbersih: async () => { if (!await c.yakin('Bersihkan semua notifikasi?', 'Daftar notifikasimu dikosongkan. Notifikasi baru tetap masuk seperti biasa.', 'Bersihkan')) return; N.list = []; segar(); c.kirim('notif.sembunyi', { semua: true }); },
    nthapus: async (id) => { const n = N.list.find((x) => x.id === +id); if (!await c.yakin('Hapus untuk semua member?', `"${n?.judul ?? 'Notifikasi ini'}" hilang dari lonceng semua orang. Notifikasi yang sudah muncul di HP mereka tidak bisa ditarik.`, 'Hapus', true)) return; c.kirim('notif.hapus', { id: +id }); },
    ntnanti: () => { try { localStorage.setItem(LS, '1'); } catch {} segar(); },
    ntbuka: (hal) => {
      // tutup panel dulu (ikut mundur satu langkah riwayat), baru pindah halaman
      const tuju = HAL[hal] ? hal : 'beranda', d = document.querySelector('#dlg'), mundur = history.state?.dlg;
      buka = false; if (mundur) addEventListener('popstate', () => setTimeout(() => c.pindah(tuju)), { once: true }); d?.close(); if (!mundur) c.pindah(tuju);
    },
    nttulis: () => { tulis = !tulis; const p = document.querySelector('.nt-panel'); if (p) { p.innerHTML = isiPanel(); if (tulis) document.querySelector('#ntj')?.focus(); } },
    ntcekkunci: () => cekKunci(),
    ntbuatkunci: () => buatKunci(),
    ntsalin: async (n) => { const i = document.querySelector(`#ntk-${n}`); try { await navigator.clipboard.writeText(i.value); c.say('Tersalin.'); } catch { i.select(); c.say('Tekan lama lalu salin.'); } },
  };
  const FORM = {
    ntf: async (_f, v) => {
      const f = document.querySelector('#ntg')?.files?.[0]; let gambar = '';
      if (f) { c.say('Mengunggah gambar.'); gambar = await c.unggah(f, 'foto', 1200); if (!gambar) return false; }
      const ok = await c.kirim('notif.kirim', { judul: v('ntj'), isi: v('nti'), ke: v('ntke'), sid: +v('ntsq'), hal: v('nthal'), kat: v('ntkat'), gambar }); if (ok) { tulis = false; const p = document.querySelector('.nt-panel'); if (p) p.innerHTML = isiPanel(); } return false; },
  };
  /** perubahan isian di dalam panel; mengembalikan true kalau sudah ditangani */
  const ubah = (t) => {
    if (t.dataset.ntpref) { c.kirim('notif.pref', { [t.dataset.ntpref]: t.checked }); return true; }
    if (t.id === 'ntg') { const p = document.querySelector('#ntgp'), f = t.files?.[0]; if (p) { if (p.src) URL.revokeObjectURL(p.src); p.hidden = !f; if (f) p.src = URL.createObjectURL(f); } return true; }
    if (t.id === 'ntke') { document.querySelector('#ntsqw').hidden = t.value !== 'squad'; return true; }
    return false;
  };
  const terima = (d) => { if (d) { const awal = !N.diterima; N = { ...N, ...d, diterima: true }; segar(); if (awal && !sinkron) cekHP().then(segar); } };
  const mulai = () => { cekHP().then(segar); navigator.serviceWorker?.addEventListener('message', (e) => { const hal = e.data?.buka; if (typeof hal === 'string' && HAL[hal]) c.pindah(hal); else if (hal === 'notif') bukaPanel(); }); };

  return { act, FORM, ubah, terima, lencana, ajakan, kartuKunci, mulai, tutup: () => { buka = false; tulis = false; }, BEL };
}
