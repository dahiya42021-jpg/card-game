import sys
from playwright.sync_api import sync_playwright
OUT=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("localStorage.setItem('colourbol.prefs.v1', JSON.stringify({speed:'xfast',sound:false}))")
    pg.goto('file:///home/claude/colour-bol/www/index.html'); pg.wait_for_timeout(200)
    pg.locator('[data-act=playgame][data-game=cott]').click(); pg.wait_for_timeout(300)
    shot={}; plays=0; cotted=False
    def snap(k):
        if k not in shot: pg.screenshot(path=f'{OUT}/t_{k}.png'); shot[k]=1
    for i in range(40000):
        pg.wait_for_timeout(8)
        if pg.locator('.winbox').count(): snap('win'); break
        if pg.locator('[data-act=colour]').count(): snap('colour'); pg.locator('[data-act=colour]').first.click(); continue
        if pg.locator('[data-act=cott]').count():
            snap('cott')
            if not cotted: cotted=True; pg.locator('[data-act=cott][data-v="1"]').click()
            else: pg.locator('[data-act=cott][data-v="0"]').click()
            continue
        if pg.locator('[data-act=recolour]').count(): snap('recolour'); pg.locator('[data-act=recolour]').last.click(); continue
        c=pg.locator('.hcard.ok')
        if c.count():
            if plays==5: snap('play')
            c.first.click(); plays+=1; continue
        if pg.locator('[data-act=next]').count(): snap('round'); pg.locator('[data-act=next]').click(); continue
    print('plays',plays,sorted(shot),'errors',errs); b.close()
