import sys
from playwright.sync_api import sync_playwright
OUT=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/colour-bol/www/index.html'); pg.wait_for_timeout(200)
    pg.locator('[data-act=playgame][data-game=callbreak]').click(); pg.wait_for_timeout(300)
    shot={}; plays=0
    for i in range(7000):
        pg.wait_for_timeout(25)
        if pg.locator('[data-act=bid]').count():
            if 'bid' not in shot: pg.screenshot(path=f'{OUT}/c_bid.png'); shot['bid']=1
            pg.locator('[data-act=bid]').first.click() if 'bid' in shot and len(shot)==1 else pg.locator('[data-act=bid]').last.click(); continue
        if pg.locator('[data-act=colour]').count():
            if 'colour' not in shot: pg.screenshot(path=f'{OUT}/c_colour.png'); shot['colour']=1
            pg.locator('[data-act=colour]').first.click(); continue
        if pg.locator('[data-act=call]').count():
            if 'call' not in shot: pg.screenshot(path=f'{OUT}/c_call.png'); shot['call']=1
            pg.locator('[data-act=call]').nth(2).click(); continue
        if pg.locator('[data-act=recolour]').count():
            if 'rec' not in shot: pg.screenshot(path=f'{OUT}/c_recolour.png'); shot['rec']=1
            pg.locator('[data-act=recolour]').last.click(); continue
        c=pg.locator('.hcard.ok')
        if c.count():
            if plays==6 and 'play' not in shot: pg.screenshot(path=f'{OUT}/c_play.png'); shot['play']=1
            c.first.click(); plays+=1; continue
        if pg.locator('[data-act=next]').count():
            pg.screenshot(path=f'{OUT}/c_round.png'); shot['round']=1; break
    print('plays',plays,shot,'errors',errs); b.close()
