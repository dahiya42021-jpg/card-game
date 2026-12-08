import sys
from playwright.sync_api import sync_playwright
OUT=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch()
    for name in ['win','lose']:
        pg=b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('file:///home/claude/colour-bol/www/index.html')
        st=open(f'/tmp/claude-0/{name}.json').read()
        pg.evaluate("s=>localStorage.setItem('colourbol.save.v1.dusar',s)",st); pg.reload(); pg.wait_for_timeout(200)
        pg.locator('[data-act=playgame][data-game=dusar]').click(); pg.wait_for_timeout(200)
        pg.click('text=Jaari rakho'); pg.wait_for_timeout(3800)
        pg.screenshot(path=f'{OUT}/{name}_end.png'); print(name,errs)
        pg.close()
    b.close()
