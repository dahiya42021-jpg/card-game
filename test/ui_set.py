import sys
from playwright.sync_api import sync_playwright
OUT=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/colour-bol/www/index.html'); pg.wait_for_timeout(300)
    pg.locator('.hic[data-act=settings]').click(); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT+'/s_page.png')
    pg.locator('[data-act=speed][data-v=fast]').click(); pg.locator('[data-act=back][data-v=gold]').click(); pg.locator('[data-act=theme][data-v=neela]').click()
    pg.locator('[data-act=how]').click(); pg.locator('[data-act=howg][data-v=callbreak]').click(); pg.screenshot(path=OUT+'/s_how.png')
    pg.locator('.spop [data-act=subclose]').click()
    pg.locator('[data-act=priv]').click(); pg.locator('.spop [data-act=subclose]').click()
    pg.locator('[data-act=closesettings]').click(); pg.wait_for_timeout(200)
    pg.locator('[data-act=playgame][data-game=dusar]').click(); pg.wait_for_timeout(2500)
    pg.screenshot(path=OUT+'/s_game.png')
    print(pg.evaluate("[document.documentElement.dataset.theme,document.documentElement.dataset.back,localStorage.getItem('colourbol.prefs.v1')]"), errs)
    b.close()
