import sys, json
from playwright.sync_api import sync_playwright
st = open('/tmp/claude-0/crafted.json').read()
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 860, 'height': 290}, device_scale_factor=2)
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/colour-bol/www/index.html')
    pg.evaluate("s => localStorage.setItem('colourbol.save.v1', s)", st)
    pg.reload(); pg.wait_for_timeout(200)
    pg.click('text=Jaari rakho'); pg.wait_for_timeout(400)
    pg.screenshot(path=sys.argv[1]+'/8_open_priya.png')
    n = pg.locator('.r-hand .card.ok').count()
    pg.locator('.r-hand .card.ok').first.click(); pg.wait_for_timeout(300)
    pg.set_viewport_size({'width':800,'height':360}); pg.wait_for_timeout(200)
    pg.screenshot(path=sys.argv[1]+'/9_after.png')
    print('clickable', n, 'errors', errs)
    b.close()
