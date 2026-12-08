"""Headless UI test: phone size, human ke saath poora ek baazi, save/resume check."""
import sys, json, re
from playwright.sync_api import sync_playwright

URL = 'file:///home/claude/colour-bol/www/index.html'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp'

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': int(__import__('os').environ.get('VW','860')), 'height': int(__import__('os').environ.get('VH','290'))}, device_scale_factor=2)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(URL)
    pg.screenshot(path=f'{OUT}/1_menu.png')
    pg.locator('[data-act=playgame][data-game=surri]').click()
    pg.wait_for_timeout(1500)
    pg.screenshot(path=f'{OUT}/2_jack.png')

    shots = {'bid': False, 'colour': False, 'play': False}
    plays = 0
    for i in range(4000):
        pg.wait_for_timeout(40)
        # human bid popup
        if pg.locator('[data-act=bid]').count():
            if not shots['bid']:
                pg.screenshot(path=f'{OUT}/3_bid.png'); shots['bid'] = True
            pg.locator('[data-act=bid]').last.click()   # pass
            continue
        if pg.locator('[data-act=colour]').count():
            if not shots['colour']:
                pg.screenshot(path=f'{OUT}/4_colour.png'); shots['colour'] = True
            pg.locator('[data-act=colour]').first.click()
            continue
        c = pg.locator('.card.ok')
        if c.count():
            if plays == 10 and not shots['play']:
                pg.screenshot(path=f'{OUT}/5_play.png'); shots['play'] = True
            c.first.click(); plays += 1
            continue
        if pg.locator('[data-act=next]').count():
            pg.screenshot(path=f'{OUT}/6_handend.png')
            break
    # save / resume
    saved = pg.evaluate("localStorage.getItem('colourbol.save.v1')")
    assert saved, 'save nahi hua'
    pg.reload()
    pg.wait_for_timeout(300)
    pg.locator('[data-act=playgame][data-game=surri]').click(); pg.wait_for_timeout(200)
    assert pg.locator('text=Jaari rakho').count() >= 1, 'resume button nahi'
    pg.click('text=Jaari rakho')
    pg.wait_for_timeout(500)
    pg.screenshot(path=f'{OUT}/7_resumed.png')
    print('plays', plays, 'shots', shots, 'errors', errs)
    b.close()
