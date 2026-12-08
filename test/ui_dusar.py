import sys
from playwright.sync_api import sync_playwright
OUT=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/colour-bol/www/index.html'); pg.wait_for_timeout(200)
    pg.screenshot(path=f'{OUT}/d_home.png')
    pg.locator('[data-act=playgame][data-game=dusar]').click(); pg.wait_for_timeout(300)
    shots={'bid':0,'colour':0,'play':0,'pile':0}; plays=0; sizes=set()
    for i in range(6000):
        pg.wait_for_timeout(30)
        if pg.locator('[data-act=bid]').count():
            if not shots['bid']: pg.screenshot(path=f'{OUT}/d_bid.png'); shots['bid']=1; sizes.add(pg.locator('.hcard').count())
            pg.locator('[data-act=bid]').last.click(); continue
        if pg.locator('[data-act=colour]').count():
            if not shots['colour']: pg.screenshot(path=f'{OUT}/d_colour.png'); shots['colour']=1
            pg.locator('[data-act=colour]').first.click(); continue
        c=pg.locator('.hcard.ok')
        if c.count():
            if pg.locator('.pilelbl').count() and not shots['pile']: pg.screenshot(path=f'{OUT}/d_pile.png'); shots['pile']=1
            c.first.click(); plays+=1; continue
        if pg.locator('[data-act=next]').count() or pg.locator('[data-act=newgame]').count():
            pg.screenshot(path=f'{OUT}/d_end.png'); break
    print('plays',plays,shots,'handsAtBid',sizes,'errors',[e for e in errs])
    b.close()
