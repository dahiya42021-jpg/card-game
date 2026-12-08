import sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]
st = open('/tmp/claude-0/crafted.json').read()
with sync_playwright() as p:
    b = p.chromium.launch()
    for name,(w,h,theme) in {'wide':(1280,720,'hara'),'phone':(860,290,'laal'),'purple':(1280,720,'jamuni')}.items():
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2 if name=='phone' else 1)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file:///home/claude/colour-bol/www/index.html')
        pg.evaluate("t => localStorage.setItem('colourbol.prefs.v1', JSON.stringify({theme:t,deck:'img',name:'Rahul'}))", theme)
        pg.evaluate("s => localStorage.setItem('colourbol.save.v1', s)", st)
        pg.reload(); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{OUT}/{name}_menu.png')
        pg.locator('[data-act=playgame][data-game=surri]').click(); pg.wait_for_timeout(200); pg.screenshot(path=f'{OUT}/{name}_choice.png'); pg.click('text=Jaari rakho'); pg.wait_for_timeout(400)
        pg.screenshot(path=f'{OUT}/{name}_table.png')
        print(name, [e for e in errs if 'TUNNEL' not in e])
        pg.close()
    b.close()
