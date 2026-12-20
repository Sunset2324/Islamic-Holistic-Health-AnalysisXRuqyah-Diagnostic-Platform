"""Membuat ulang gambar tutorial di public/tutorial/ dari aplikasi asli (ukuran HP, nama contoh "Fulan").

API di-mock di browser: tidak ada data yang tersimpan ke server dan kodenya contoh (ABCD2345).
Pakai:  npx vite --port 5176 --strictPort   (terminal lain)
        python3 scripts/tutorial-screenshots.py /tmp/tutorial-raw
lalu ubah PNG ke WebP (kualitas ~78) dengan nama yang sama di public/tutorial/.
"""
import json, datetime, sys
from playwright.sync_api import sync_playwright
OUT=sys.argv[1]
exp=(datetime.datetime.now(datetime.UTC)+datetime.timedelta(days=30)).strftime('%Y-%m-%dT%H:%M:%SZ')
def handle(route):
    u=route.request.url; m=route.request.method
    if m=='POST' and u.endswith('/api/submissions'): body={'id':'demo-fulan','editToken':'demo','expiresAt':exp}
    elif u.endswith('/access-code'): body={'code':'ABCD2345','expiresAt':exp}
    elif '/images' in u: body={'images':[],'max':3}
    else: body={}
    route.fulfill(status=200, content_type='application/json', body=json.dumps(body))
CSS="""*{animation:none!important;transition:none!important;caret-color:transparent!important}
.tut-hl{outline:4px solid #f97316!important;outline-offset:4px!important;border-radius:16px!important;box-shadow:0 0 0 12px rgba(249,115,22,.18)!important}"""
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,locale='id-ID')
    ctx.add_init_script("window.open=()=>null")
    pg=ctx.new_page(); pg.route('**/api/**',handle)
    def shot(name, loc=None, block='center'):
        pg.add_style_tag(content=CSS)
        if loc is not None:
            loc.evaluate("(e,b)=>{e.scrollIntoView({block:b});e.classList.add('tut-hl')}", block)
        pg.wait_for_timeout(400)
        pg.screenshot(path=f'{OUT}/{name}.png')
        if loc is not None: loc.evaluate("e=>e.classList.remove('tut-hl')")
    pg.goto('http://localhost:5176/'); pg.wait_for_timeout(800)
    start=pg.get_by_role('button',name='Mulai Analisis')
    shot('01-mulai', start)
    start.click(); pg.wait_for_timeout(400)
    pg.get_by_placeholder('Contoh: Fulan').fill('Fulan')
    pg.get_by_placeholder('Contoh: 28').fill('35')
    pg.get_by_text('Laki-laki').click()
    pg.get_by_placeholder('Contoh: Dada sering sesak').fill('Sering sulit tidur dan mudah lelah')
    pg.get_by_placeholder('Contoh: Fulan').evaluate("e=>e.closest('label').scrollIntoView({block:'start'})"); pg.evaluate("window.scrollBy(0,-90)")
    for el in [pg.get_by_placeholder('Contoh: Fulan').locator('xpath=ancestor::label'), pg.get_by_placeholder('Contoh: 28').locator('xpath=ancestor::label'), pg.locator('fieldset').first]:
        el.evaluate("e=>e.classList.add('tut-hl')")
    shot('02-data-diri')
    pg.evaluate("document.querySelectorAll('.tut-hl').forEach(e=>e.classList.remove('tut-hl'))")
    shot('02b-lanjut', pg.get_by_role('button',name='Lanjut ke Pertanyaan'), 'end')
    pg.get_by_role('button',name='Lanjut ke Pertanyaan').click(); pg.wait_for_timeout(500)
    for i in range(12):
        val = 1 if i==0 else (3 if i%3 else 1)
        pg.get_by_role('radio').nth(val).click(); pg.wait_for_timeout(150)
        if i==0:
            shot('03-pertanyaan', pg.get_by_role('radio').nth(1), 'center')
            pg.get_by_role('button',name='Sering terbangun di tengah malam').click()
            pg.get_by_role('button',name='Sangat mengantuk di siang hari').click()
            shot('04-micro-tag', pg.locator('section.soft-card').first, 'center')
        if i==11:
            shot('05-lihat-hasil', pg.get_by_role('button',name='Lihat hasil sementara'), 'end')
        pg.locator('button.btn-mint').last.click(); pg.wait_for_timeout(200)
    pg.wait_for_timeout(6500)
    pg.evaluate("window.scrollTo(0,0)"); shot('06-hasil')
    consult=pg.locator('#ajukan-konsultasi')
    shot('07-ajukan', consult, 'center')
    pg.get_by_role('button',name='Buat kode saja').click(); pg.wait_for_timeout(800)
    shot('08-kode', pg.locator('#kode-konsultasi'), 'center')
    print([t for t in pg.locator('button').all_inner_texts() if t.strip()])
    b.close()
