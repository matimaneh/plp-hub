import re, sys
from playwright.sync_api import sync_playwright
def pilih(g, hal):
    if not g.is_visible('#nav'): g.click('#menub')
    g.click(f'#nav [data-p={hal}]'); g.mouse.move(1, 1)
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8799'
import random; R = 'uji%08d' % random.randrange(10**8)
LAMA = 'lama' in sys.argv  # meniru iPhone sebelum iOS 17
with sync_playwright() as p:
    b = p.chromium.launch(); err = []
    def buka(w=1280, h=900, ruang=R):
        c = b.new_context(viewport={'width': w, 'height': h}); g = c.new_page()
        if LAMA: g.add_init_script("delete HTMLElement.prototype.popover;const m=Element.prototype.matches;Element.prototype.matches=function(s){if(s.includes(':popover-open'))throw new SyntaxError('tidak dikenal');return m.call(this,s)}")
        g.on('pageerror', lambda e: err.append(str(e)))
        g.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'fonts' not in m.text and 'ERR_' not in m.text else None)
        g.route('**/fonts.g*/**', lambda r: r.abort()); g.goto(f'{U}/?ruang={ruang}'); g.wait_for_selector('#main h1', timeout=15000); return g
    a = buka(); t = lambda g: g.inner_text('#main'); toast = lambda g: g.inner_text('#toast')
    def peran(g, r, hal=None, me=None):
        g.select_option('#role', r); g.wait_for_timeout(120)
        if me: g.select_option('#me', str(me)); g.wait_for_timeout(120)
        if hal: pilih(g, hal); g.wait_for_timeout(60)
    assert 'Halo' in t(a); a.screenshot(path='/tmp/u1.png')
    peran(a, 'turnamen', 'auction'); a.click('[data-a=start]'); a.wait_for_selector('#bar')
    # dua PIC di perangkat berbeda
    x, y = buka(375, 812), buka(375, 812); peran(x, 'pic', 'auction', 3); peran(y, 'pic', 'auction', 5)
    x.click('#bidb'); a.wait_for_function("document.querySelector('#stage').innerText.includes('Gas Melon')", timeout=3000); assert 'Memimpin' in x.inner_text('#bidb')
    y.click('#k50'); y.click('#bidb'); x.wait_for_function("document.querySelector('.price').innerText==='375'", timeout=3000); assert x.is_enabled('#bidb'); x.screenshot(path='/tmp/u2.png')
    a.click('[data-a=sold]'); a.wait_for_function("document.querySelector('#stage').innerText.includes('SOLD ke')"); y.wait_for_function("document.querySelector('#mygold').textContent==='625'")
    a.wait_for_timeout(3400); assert 'sudah punya 1 pemain SSS' in y.inner_text('#bwarn'); a.click('[data-a=undo]'); y.wait_for_function("document.querySelector('#mygold').textContent==='1000'"); a.click('[data-a=start]')
    # ketikan tidak hilang saat lelang berjalan
    m = buka(); peran(m, 'member', 'daftar')
    for k, v in dict(rn='Pak<b>Baru', rg='99887766', rv='12', rh0='Chou', rh1='Ling', rh2='Yve', rw='08001234567').items(): m.fill('#' + k, v)
    x.click('#bidb'); m.wait_for_timeout(500); assert m.input_value('#rn') == 'Pak<b>Baru'
    m.set_input_files('#rf', 'public/ikon-192.png'); m.click('#reg button.go'); m.wait_for_function("document.querySelector('#toast').textContent.includes('terkirim')")
    peran(a, 'turnamen', 'daftar'); a.wait_for_function("document.querySelector('#main').innerText.includes('Pak<b>Baru')"); r = a.locator('tr', has_text='Pak<b>Baru'); assert r.locator('img').evaluate('i=>i.complete&&i.naturalWidth>0||new Promise(r=>i.onload=()=>r(true))'); r.locator('.go').click(); a.wait_for_function("document.querySelector('#toast').textContent.includes('daftar tunggu')")
    # semua halaman, semua peran, dua ukuran layar
    for g in (a, x):
        for q in ('super', 'turnamen', 'caster', 'merch', 'pic', 'member'):
            peran(g, q)
            for hal in g.eval_on_selector_all('#nav button', 'a=>a.map(x=>x.dataset.p)'):
                pilih(g, hal); assert g.locator('#main h1').count(), (q, hal); assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'), (q, hal)
                assert 'undefined' not in t(g) and 'NaN' not in t(g) and '[object' not in t(g), (q, hal)
    # turnamen: anggota mendaftar MCGG, admin menerima, admin mengisi skor laga ML
    peran(m, 'member', 'turnamen'); m.click('.kartu-tm:has-text("MCGG")'); m.click('[data-a=tmdaftar]'); m.fill('#tr-n0', 'Uji<b>'); m.fill('#tr-g0', '99001'); m.click('#tdf .go'); m.wait_for_function("document.querySelector('#main').innerText.includes('Menunggu persetujuan')")
    peran(a, 'turnamen', 'turnamen'); a.click('.kartu-tm:has-text("MCGG")'); a.click('[data-a=tmtab][data-id=tim]'); a.locator('.tim', has_text='Uji<b>').locator('[data-a=tmputus]').first.click(); m.wait_for_function("document.querySelector('#main').innerText.includes('Seed 7')")
    a.click('[data-a=tmtutup]'); a.click('.kartu-tm:has-text("Piala")'); a.click('.laga.st-siap >> nth=0'); a.fill('#tsa', '1'); a.fill('#tsb', '0'); a.click('#tskf .go'); a.wait_for_function("document.querySelectorAll('.laga.st-selesai').length===3")
    # caster
    peran(m, 'member', 'broadcast'); m.click('[data-a=cdaftar] >> nth=0'); m.fill('#ax', 'Uji'); m.click('#capf .go'); m.wait_for_function("document.querySelector('#main').innerText.includes('menunggu jawaban')")
    peran(a, 'caster'); a.wait_for_function("document.querySelector('#nav .nb').textContent==='5'"); pilih(a, 'broadcast'); a.wait_for_selector('#prev .tyg'); a.click('[data-a=btab][data-id=caster]'); a.click('[data-a=evsel] >> nth=0'); a.locator('.app', has_text='Uji').locator('[data-a=capp].go').click(); m.wait_for_function("document.querySelector('#main').innerText.includes('Kamu terpilih')")
    # event
    peran(a, 'turnamen', 'event'); a.click('[data-a=evform][data-id="0"]'); a.fill('#en', 'Laga Uji'); a.fill('#et', '2027-02-13'); a.click('#evf .go'); a.wait_for_function("document.querySelector('#main').innerText.includes('Laga Uji')"); m.wait_for_function("document.querySelector('#main').innerText.includes('Laga Uji')")
    # merch penuh
    peran(m, 'member', 'merch'); m.click('[data-a=pesan][data-id="1"]'); m.select_option('#oo-size', 'L'); m.select_option('#oo-lengan', 'Pendek'); m.fill('#oo-nama', 'uji'); m.fill('#oo-nomor', '11'); m.select_option('#op', 'Papua Selatan')
    for k, v in dict(oq='2', on='Uji', oh='08001112222', oa='Jl Uji', okl='K', okc='K', okt='K').items(): m.fill('#' + k, v)
    m.click('#pesf .go'); m.wait_for_function("document.querySelector('#toast').textContent.includes('sudah dipakai')"); m.fill('#oo-nomor', '77'); m.click('#pesf .go'); m.wait_for_function("document.querySelector('#main').innerText.includes('PLP-0007')")
    peran(a, 'merch'); a.fill('[data-ongkir="7"] input', '55000'); a.click('[data-ongkir="7"] button'); m.wait_for_function("document.querySelector('#main').innerText.includes('Rp425.000')")
    m.set_input_files('#bk7', 'public/ikon-512.png'); m.wait_for_function("document.querySelector('#main').innerText.includes('sedang dicek')"); a.wait_for_selector('[data-a=lihat][data-id="7"]'); a.click('[data-a=lihat][data-id="7"]'); assert a.locator('.bukti').evaluate('i=>i.complete&&i.naturalWidth>0||new Promise(r=>{i.onload=()=>r(true);i.onerror=()=>r(false)})'); a.click('#dlg [data-a=tutup]')
    a.click('[data-a=olunas][data-id="7"]'); a.fill('[data-resi="7"] input', 'UJI1'); a.click('[data-resi="7"] button'); m.wait_for_function("document.querySelector('#main').innerText.includes('UJI1')")
    # kabar, tag, pengaturan, akses
    peran(a, 'turnamen'); a.click('[data-a=kbform][data-id="0"]'); a.select_option('#kj', 'rumor'); a.fill('#kt', 'Rumor <i>uji'); a.fill('#ki', 'Isi'); a.check('#kn'); a.click('#kbf .go'); pilih(m, 'beranda'); m.wait_for_function("document.querySelector('#main').innerText.includes('Rumor <i>uji')")
    # panel tiering: ubah profil, cek pratinjau, simpan, buka kartu
    pilih(a, 'tiering'); a.click('[data-a=ttedit] >> nth=0'); a.fill('#tf-s-farm', '40'); a.wait_for_timeout(100); a.click('#ttf button.go'); a.wait_for_function("document.querySelector('#toast').textContent.includes('Profil disimpan')")
    a.click('[data-a=tttab][data-id=saran]'); assert 'Simulasi keseimbangan' in t(a); a.click('[data-a=tttab][data-id=pemain]')
    # konfirmasi memakai jendela aplikasi, bukan popup browser
    a.click('[data-a=tttab][data-id=saran]'); a.click('[data-a=ttsemua]'); a.wait_for_selector('#konf[open]'); a.click('#konf [data-jawab="0"]'); assert not a.is_visible('#konf'); a.click('[data-a=tttab][data-id=pemain]')
    # tombol kembali: menutup jendela dulu, lalu pindah ke halaman sebelumnya
    pilih(a, 'pemain'); a.click('.kp2-mini >> nth=0'); a.wait_for_selector('#dlg[open]'); a.go_back(); a.wait_for_timeout(200); assert not a.is_visible('#dlg') and 'Pemain' in a.inner_text('#main h1')
    a.go_back(); a.wait_for_timeout(300); assert 'Panel Tiering' in a.inner_text('#main h1'); pilih(a, 'tiering')
    a.click('[data-a=tag] >> nth=0'); a.fill('#nt', 'Raja'); a.click('#newtag button'); a.wait_for_selector('#dlg .go:has-text("Raja")'); a.click('[data-a=tutup]')
    # PLP Wiki: daftar hero, cari, buka satu hero, pindah lewat counter
    pilih(a, 'wiki'); a.wait_for_selector('.wk-tabel'); a.fill('#wq', 'marc'); a.click('.wk-tabel button[data-id="Marcel"]'); a.wait_for_selector('.wk-profil'); assert 'Build inti' in t(a) and 'Disusun' not in t(a); a.click('.wk-lawan .wk-mu button >> nth=0'); a.wait_for_selector('.wk-profil'); a.click('.wk-balik'); a.wait_for_selector('.wk-tabel'); a.select_option('#wurut', 'wr'); a.fill('#wq', '')
    # hero andalan di kartu pemain membuka halamannya di PLP Wiki
    pilih(a, 'pemain'); a.click('.kp2-mini >> nth=0'); a.wait_for_selector('#dlg[open] .kp2-wiki'); n = a.get_attribute('#dlg .kp2-wiki >> nth=0', 'data-id'); a.click('#dlg .kp2-wiki >> nth=0'); a.wait_for_selector('.wk-profil'); assert n in a.inner_text('.wk-profil h1') and not a.is_visible('#dlg')
    pilih(a, 'atur'); a.fill('#c-detik', '25'); a.click('#cfg button.go'); a.wait_for_function("document.querySelector('#toast').textContent.includes('disimpan')")
    peran(a, 'super', 'akses'); a.uncheck('[data-acc="turnamen:kendali"]'); a.wait_for_timeout(200); peran(a, 'turnamen', 'auction'); assert a.locator('[data-a=sold],[data-a=start],[data-a=pause]').count() == 0; peran(a, 'super', 'akses'); a.check('[data-acc="turnamen:kendali"]'); a.wait_for_timeout(150)
    # lineup fun match oleh admin
    peran(a, 'turnamen', 'lineup'); a.select_option('#lev', '3'); a.wait_for_timeout(80)
    for i in range(7): n = a.locator('.slot .ak').count(); a.click('[data-a=ladd] >> nth=0'); a.wait_for_function(f"document.querySelectorAll('.slot .ak').length==={n+1}")
    a.select_option('[data-pindah] >> nth=0', 'Mid'); a.wait_for_timeout(200); a.screenshot(path='/tmp/u3.png'); a.click('[data-a=lfinal]'); a.click('[data-a=lya]')
    a.wait_for_function("document.querySelector('#toast').textContent.includes('sudah menjadi caster')"); a.click('#dlg [data-a=tutup]')  # pemain tidak boleh merangkap caster
    peran(a, 'caster'); a.click('[data-a=evsel][data-id="3"]'); a.locator('.app', has_text='Uji').locator('[data-a=capp]').first.click(); a.wait_for_timeout(200)
    peran(a, 'turnamen', 'lineup'); a.click('[data-a=lfinal]'); a.click('[data-a=lya]'); a.wait_for_selector('[data-a=lbuka]')
    # robot, lalu bursa penuh
    peran(a, 'turnamen', 'auction'); a.click('#run'); a.wait_for_timeout(4000); a.screenshot(path='/tmp/u4.png'); assert int(a.evaluate("document.querySelectorAll('.pips .SSS').length")) >= 0
    a.click('#cobat'); a.wait_for_selector('[data-a=tjawab]', timeout=10000); me = int(a.input_value('#me')); a.screenshot(path='/tmp/u5.png', full_page=True)
    a.click('.go[data-a=tjawab]'); a.wait_for_selector('[data-a=lompat][data-id="0"]'); a.click('[data-a=lompat][data-id="0"]'); a.wait_for_selector('[data-a=tsah]'); a.click('.go[data-a=tsah] >> nth=0'); a.wait_for_function("document.querySelector('#toast').textContent.includes('disahkan')")
    a.select_option('[id^=ft] >> nth=0', 'A'); a.click('[data-a=faya] >> nth=0'); a.wait_for_timeout(200); a.click('[data-a=famenang] >> nth=0'); a.wait_for_function("document.querySelector('#toast').textContent.includes('bergabung')")
    peran(y, 'member', 'transfer'); assert 'Sah' in t(y)
    # timnas
    peran(m, 'member', 'timnas'); m.click('[data-a=sldaftar]'); m.fill('#za', 'Siap'); m.click('#sdf .go'); m.wait_for_function("document.querySelector('#main').innerText.includes('sedang dinilai')"); peran(a, 'turnamen', 'timnas'); a.click('.go[data-a=slnilai] >> nth=2'); m.wait_for_function("document.querySelector('#main').innerText.includes('terpilih masuk')")
    # muat ulang: data tetap ada
    a.reload(); a.wait_for_selector('#main h1'); peran(a, 'turnamen', 'event'); assert 'Laga Uji' in t(a)
    # ruang lain terpisah
    z = buka(ruang=R + 'lain'); peran(z, 'turnamen', 'event'); assert 'Laga Uji' not in t(z)
    print('ERR', err); assert not err
