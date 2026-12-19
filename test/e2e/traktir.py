# Webhook Sociabuzz di mode asli: token salah ditolak, kiriman ulang tidak dobel, kartu Beranda ikut berubah.
import json, os, subprocess, sys, time, urllib.request, urllib.error, base64, hashlib, hmac
from playwright.sync_api import sync_playwright
P = 8803; U = f'http://localhost:{P}'; S = 'rahasia-uji-yang-panjangnya-lebih-dari-32-huruf'; T = 'token-uji-sociabuzz'
subprocess.run(f'rm -rf /tmp/plp-{P}', shell=True)
q = subprocess.Popen(['test/e2e/jalan.sh', str(P), '--var', 'MODE:asli', '--var', f'SESSION_SECRET:{S}', '--var', 'GOOGLE_CLIENT_ID:uji', '--var', 'SUPER_ADMIN_EMAILS:reza@contoh.id', '--var', f'SOCIABUZZ_TOKEN:{T}'], start_new_session=True)
for _ in range(40):
    try: urllib.request.urlopen(U + '/api/status', timeout=2); break
    except Exception: time.sleep(.5)
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=').decode()
def sesi(i, nama, email):
    b = b64(json.dumps(dict(uid=i, nama=nama, email=email, exp=int(time.time() * 1000) + 10**7)).encode()); return b + '.' + b64(hmac.new(S.encode(), b.encode(), hashlib.sha256).digest())
def kirim(isi, tk=T, method='POST'):
    h = {'Content-Type': 'application/json'}
    if tk is not None: h['sb-webhook-token'] = tk
    r = urllib.request.Request(U + '/api/traktir/sociabuzz', method=method, data=json.dumps(isi).encode() if method == 'POST' else None, headers=h)
    try: x = urllib.request.urlopen(r, timeout=8); return x.status, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
x = {'id': 'sb-777', 'amount': 50000, 'currency': 'IDR', 'supporter': 'Bang Dika', 'email_supporter': 'dika@rahasia.id', 'message': 'Gas Season 4!', 'created_at': '2026-12-18T12:00:00Z'}
try:
    assert kirim(x, None)[0] == 401; assert kirim(x, 'salah')[0] == 401; assert kirim(x, method='GET')[0] == 405
    s, b = kirim(x); assert s == 200 and json.loads(b)['baru'] is True, (s, b)
    s, b = kirim(x); assert s == 200 and json.loads(b)['baru'] is False, 'kiriman ulang tercatat dua kali'
    assert kirim({'id': 'z', 'amount': -1})[0] == 400
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        for nama, c in (('member', sesi('g2', 'Budi', 'budi@contoh.id')), ('super', sesi('g1', 'Reza', 'reza@contoh.id'))):
            for w in (375, 1280):
                ctx = br.new_context(viewport={'width': w, 'height': 900}); ctx.add_cookies([{'name': '__Host-plp', 'value': c, 'domain': 'localhost', 'path': '/', 'secure': True, 'httpOnly': True, 'sameSite': 'Lax'}])
                g = ctx.new_page(); err = []; g.on("pageerror", lambda e: err.append(str(e)))
                g.goto(U); g.wait_for_selector('.tk', timeout=15000)
                t = g.inner_text('.tk'); assert 'Bang Dika' in t and 'Rp50.000' in t and 'dika@rahasia.id' not in g.content(), t
                assert g.get_attribute('.tk-go', 'href') == 'https://sociabuzz.com/pakloginpak/tribe'
                assert (g.locator('.tk [data-a=tkform]').count() > 0) == (nama == 'super')
                g.locator('.tk').scroll_into_view_if_needed(); g.screenshot(path=f'/tmp/tk-{nama}-{w}.png', full_page=False)
                if nama == 'super' and w == 1280:
                    kirim({'id': 'sb-778', 'amount': 20000, 'supporter': 'Om Rendi', 'message': 'Mantap'}); g.wait_for_function("document.querySelector('.tk').innerText.includes('Om Rendi')", timeout=5000)
                    g.click('.tk [data-a=tkall]'); g.click('#dlg [data-a=tksem]'); time.sleep(.6); g.screenshot(path='/tmp/tk-kelola.png')
                    g.set_input_files('#tkimp', '/mnt/user-data/uploads/d4bcf86f-Transactions_20261218_200524in.csv'); g.click('#konf [data-jawab="1"]')
                    g.wait_for_function("document.querySelectorAll('#dlg .tk-l li').length >= 183", timeout=60000)
                    assert 'dari riwayat' in g.inner_text('#dlg'); g.screenshot(path='/tmp/tk-impor.png')
                    g.set_input_files('#tkimp', '/mnt/user-data/uploads/d4bcf86f-Transactions_20261218_200524in.csv'); g.click('#konf [data-jawab="1"]'); time.sleep(10)
                    assert g.locator('#dlg .tk-l li').count() == 183, 'impor ulang dobel'
                    g.click('#dlg [data-a=tutup]'); g.click(".tk [data-a=tkform]"); g.fill('#tl', 'https://contoh.com/x'); g.click('#tkf button.go'); time.sleep(.5)
                    assert g.locator('#dlg[open]').count() == 1, 'link bukan Sociabuzz seharusnya ditolak'
                    g.click('#dlg [data-a=tutup]'); g.set_viewport_size({'width': 360, 'height': 1100}); time.sleep(.5); g.locator('.tk').screenshot(path='/tmp/tk-hp-admin.png')
                    g.screenshot(path='/tmp/tk-atur.png')
                assert not err, err; ctx.close()
        br.close()
    print('traktir lolos')
finally: os.killpg(q.pid, 9)
