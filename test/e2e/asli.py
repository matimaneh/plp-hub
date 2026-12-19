# Mode asli dengan sesi buatan (login Google sendiri tidak bisa diuji tanpa kredensial Google).
import base64, hashlib, hmac, json, os, subprocess, time, urllib.request, urllib.error, sys
from playwright.sync_api import sync_playwright
def pilih(g, hal):
    if not g.is_visible('#nav'): g.click('#menub')
    g.click(f'#nav [data-p={hal}]'); g.mouse.move(1, 1)
P = 8801; U = f'http://localhost:{P}'; S = 'rahasia-uji-yang-panjangnya-lebih-dari-32-huruf'
subprocess.run(f'rm -rf /tmp/plp-{P}', shell=True)
def nyala():
    q = subprocess.Popen(['test/e2e/jalan.sh', str(P), '--var', 'MODE:asli', '--var', f'SESSION_SECRET:{S}', '--var', 'GOOGLE_CLIENT_ID:uji', '--var', 'SUPER_ADMIN_EMAILS:reza@contoh.id'], start_new_session=True)
    for _ in range(40):
        try: urllib.request.urlopen(U + '/api/status', timeout=2); return q
        except Exception: time.sleep(.5)
    sys.exit('server tidak menyala')
def mati(q): os.killpg(q.pid, 9); time.sleep(1.5)
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=').decode()
def sesi(i, nama, email, rahasia=S, exp=None):
    b = b64(json.dumps(dict(uid=i, nama=nama, email=email, exp=exp or int(time.time() * 1000) + 10**7)).encode()); return b + '.' + b64(hmac.new(rahasia.encode(), b.encode(), hashlib.sha256).digest())
def minta(path, c=None, method='GET', data=None, h={}):
    r = urllib.request.Request(U + path, method=method, data=data, headers={**({'Cookie': '__Host-plp=' + c} if c else {}), **h})
    class N(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a): return None
    try: x = urllib.request.build_opener(N).open(r, timeout=8); return x.status, x.read(), x.headers
    except urllib.error.HTTPError as e: return e.code, e.read(), e.headers
q = nyala(); png = open('public/ikon-192.png', 'rb').read(); O = {'Origin': U}
reza, budi, asep = sesi('g1', 'Reza', 'reza@contoh.id'), sesi('g2', 'Budi', 'budi@contoh.id'), sesi('g3', 'Asep', 'asep@contoh.id')
try:
    assert json.loads(minta('/api/status')[1]) == {'mode': 'asli', 'masuk': False, 'siap': True}
    for c in (None, sesi('g1', 'x', 'reza@contoh.id', 'rahasia-salah-tetapi-tetap-panjang-sekali-ya'), sesi('g1', 'x', 'reza@contoh.id', exp=1), reza[:-3] + 'abc'):
        assert minta('/api/cadangan', c)[0] == 401; assert minta('/api/berkas?jenis=foto', c, 'POST', png, O)[0] == 401
    assert minta('/api/cadangan', None, h={'X-Orang': '%7B%22uid%22%3A%22g1%22%2C%22email%22%3A%22reza%40contoh.id%22%7D'})[0] == 401
    assert minta('/api/cadangan', budi)[0] == 403 and minta('/api/cadangan', reza)[0] == 200
    assert minta('/api/berkas?jenis=foto', budi, 'POST', png, {'Origin': 'https://jahat.example'})[0] == 403 and minta('/api/berkas?jenis=foto', budi, 'POST', png)[0] == 403
    assert minta('/api/berkas?jenis=foto', budi, 'POST', b'<svg onload=alert(1)>', O)[0] == 415 and minta('/api/berkas?jenis=foto', budi, 'POST', png[:8] + b'0' * 950000, O)[0] == 413
    foto = json.loads(minta('/api/berkas?jenis=foto', budi, 'POST', png, O)[1])['id']; bukti = json.loads(minta('/api/berkas?jenis=bukti', budi, 'POST', png, O)[1])['id']
    assert minta('/api/berkas/' + foto, asep)[0] == 200 and minta('/api/berkas/' + bukti, asep)[0] == 404 and minta('/api/berkas/' + bukti, budi)[0] == 200 and minta('/api/berkas/' + bukti, reza)[0] == 200 and minta('/api/berkas/' + foto)[0] == 401
    s, _, h = minta('/api/masuk/google'); assert s == 302 and 'nonce=' in h['Location'] and 'response_type=id_token' in h['Location'] and 'state=' in h['Location'] and 'HttpOnly; Secure; SameSite=Lax' in h['Set-Cookie']
    state = h['Location'].split('state=')[1].split('&')[0]; ko = h['Set-Cookie'].split(';')[0]; F = {**O, 'Content-Type': 'application/x-www-form-urlencoded'}
    assert b'location.hash' in minta('/api/masuk/google/selesai')[1]
    palsu = b64(b'{"alg":"none","kid":"x"}') + '.' + b64(json.dumps(dict(iss='https://accounts.google.com', aud='uji', sub='1', email='reza@contoh.id', email_verified=True, exp=9e9)).encode()) + '.'
    for c, isi in ((ko, f'state={state}&id_token={palsu}'), (ko, f'state=salah&id_token={palsu}'), ('', f'state={state}&id_token={palsu}'), (ko, '')):
        s, _, h = minta('/api/masuk/google/selesai', None, 'POST', isi.encode(), {**F, 'Cookie': c}); assert s == 400 and '__Host-plp=' not in str(h)
    assert minta('/api/masuk/google/selesai', None, 'POST', b'x', {'Origin': 'https://jahat.example'})[0] == 403
    assert minta('/')[2]['X-Frame-Options'] == 'DENY'
    with sync_playwright() as p:
        b = p.chromium.launch(); err = []
        def buka(c=None, w=1280, h=900):
            x = b.new_context(viewport={'width': w, 'height': h})
            if c: x.add_cookies([{'name': '__Host-plp', 'value': c, 'domain': 'localhost', 'path': '/', 'secure': True, 'httpOnly': True, 'sameSite': 'Lax'}])
            g = x.new_page(); g.on('pageerror', lambda e: err.append(str(e))); g.route('**/fonts.g*/**', lambda r: r.abort()); g.goto(U); g.wait_for_selector('#main h1'); return g
        ada = lambda g, t: g.wait_for_function('t=>document.querySelector("#main").innerText.includes(t)', arg=t, timeout=6000)
        z = buka(w=375, h=812); assert z.is_visible('.gmasuk'); z.screenshot(path='/tmp/a1.png')
        r, bd, ap = buka(reza), buka(budi, 375, 812), buka(asep)
        nav = lambda g: g.eval_on_selector_all('#nav button', 'a=>a.map(x=>x.dataset.p)')
        assert 'auction' not in nav(bd) and 'akses' in nav(r) and not bd.is_visible('#demo')
        # terbitkan event, beri Asep peran Admin Turnamen
        pilih(r, 'event'); r.click('[data-a=evform][data-id="1"]'); r.select_option('#es', 'terbit'); r.click('#evf .go'); bd.wait_for_selector('#nav [data-p=daftar]', state='attached')
        pilih(r, 'akses'); r.check('[data-usr="g3:turnamen"]'); ap.wait_for_function("document.querySelector('#peranku').value==='turnamen'")
        # pendaftaran tertutup sampai admin membukanya untuk event ini
        pilih(bd, 'daftar'); ada(bd, 'belum dibuka'); assert bd.locator('#reg').count() == 0
        pilih(r, 'daftar'); r.select_option('#dfb', '1'); r.click('#dff .go'); ada(bd, 'Daftar sebagai')
        # Budi mendaftar PIC dan disetujui: langsung menjadi PIC tanpa login ulang
        pilih(bd, 'daftar'); bd.click('[data-a=form][data-id=pic]'); bd.fill('#rn', 'Pak Budi'); bd.fill('#rs', 'Tim Budi'); bd.fill('#rw', '08001234567'); bd.click('#reg button.go'); ada(bd, 'menunggu persetujuan')
        pilih(ap, 'daftar'); ap.click('[data-a=form][data-id=pic]'); ap.click('[data-a=yes]'); bd.wait_for_function("document.querySelector('#peranku').value==='pic'"); bd.screenshot(path='/tmp/a2.png')
        # Reza mendaftar sebagai pemain, diberi tier, dilelang
        r.select_option('#peranku', 'member'); pilih(r, 'daftar'); r.click('[data-a=form][data-id=inti]')
        for k, v in dict(rn='PakReza', rg='123456', rv='2001', rh0='Chou', rh1='Ling', rh2='Yve', rw='08009998888').items(): r.fill('#' + k, v)
        r.set_input_files('#rf', 'public/ikon-512.png'); r.click('#reg button.go'); ada(r, 'menunggu persetujuan'); r.click('[data-a=profil]'); r.fill('#qn', 'PakRezaB'); r.click('#pff .go'); ada(r, 'PakRezaB')
        ap.click('[data-a=form][data-id=inti]'); ap.click('[data-a=yes]'); pilih(ap, 'tiering'); ap.select_option('[data-tier]', 'S')
        pilih(ap, 'auction'); ap.click('[data-a=start]'); pilih(bd, 'auction'); bd.wait_for_selector('#bar'); bd.click('#bidb'); ada(ap, 'Tim Budi')
        # server mati mendadak di tengah lelang
        mati(q); bd.wait_for_selector('#putus', state='visible', timeout=10000); time.sleep(22); q = nyala(); bd.wait_for_selector('#putus', state='hidden', timeout=25000)
        ap.wait_for_selector('#putus', state='hidden', timeout=25000); ap.wait_for_selector('[data-a=start]', timeout=6000); assert 'Jeda' in ap.inner_text('#stage') and 'Tim Budi' in ap.inner_text('#stage') and '200' in ap.inner_text('#stage')
        ap.click('[data-a=start]'); ap.click('[data-a=sold]'); ada(ap, 'SOLD ke'); pilih(bd, 'squad'); ada(bd, 'PakRezaB')
        # cabut peran: menu langsung hilang
        r.select_option('#peranku', 'super'); pilih(r, 'akses'); r.uncheck('[data-usr="g3:turnamen"]'); ap.wait_for_function("!document.querySelector('#nav [data-p=atur]')"); 
        ap.evaluate('1'); d = json.loads(minta('/api/cadangan', reza)[1]); assert len(d['S']['sales']) == 1 and d['S']['sales'][0]['price'] == 200
        # ruang latihan: dibuat Pengurus Utama, PIC ikut lewat link, data asli tidak tersentuh
        assert bd.locator('[data-a=latbuat]').count() == 0
        pilih(r, 'atur'); r.click('[data-a=latbuat]'); r.wait_for_selector('.card a.wa[href*="latihan="]'); href = r.get_attribute('.card a.wa[href*="latihan="]', 'href')
        assert minta('/api/ws' + href[1:].replace('latihan=', 'latihan=x'), budi, h=O)[0] == 400 and minta('/api/ws?latihan=' + budi, budi, h=O)[0] == 400
        lt = buka(budi); lt.goto(U + href); lt.wait_for_selector('#main h1'); assert 'Ruang latihan' in lt.inner_text('#demot') and lt.is_visible('#demo')
        lt.select_option('#role', 'pic'); lt.wait_for_timeout(300); pilih(lt, 'squad'); ada(lt, 'Ronda Malam')
        d = json.loads(minta('/api/cadangan', reza)[1]); assert len(d['S']['players']) == 1 and 'Ronda Malam' not in json.dumps(d['S']['squads'])
        # pasang sebagai aplikasi
        man = z.evaluate("fetch('/manifest.webmanifest').then(r=>r.json())"); assert man['display'] == 'standalone'; assert z.evaluate("navigator.serviceWorker.ready.then(r=>!!r.active)")
        mati(q); q = None; z.goto(U, wait_until='domcontentloaded'); assert 'offline' in z.inner_text('body')
        print('mode asli lolos, galat:', err); assert not err
finally:
    if q: mati(q)
