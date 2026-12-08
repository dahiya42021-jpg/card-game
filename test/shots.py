import sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]
st = open('/tmp/claude-0/crafted.json').read()
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=1)
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/colour-bol/www/index.html'); pg.wait_for_timeout(500)
    pg.screenshot(path=OUT+'/a_menu.png')
    pg.evaluate("s => localStorage.setItem('colourbol.save.v1', s)", st)
    pg.reload(); pg.wait_for_timeout(300)
    pg.click('text=Jaari rakho'); pg.wait_for_timeout(400)
    pg.screenshot(path=OUT+'/b_table.png')
    print('errors', errs)
    b.close()
