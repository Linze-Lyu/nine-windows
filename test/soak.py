"""Booth soak test: many players in a row, some careless, some who walk away. Run: python3 test/soak.py"""
import pathlib, random
from playwright.sync_api import sync_playwright
URL = (pathlib.Path(__file__).parent.parent / 'index.html').as_uri()
random.seed(9)
with sync_playwright() as w:
    b = w.chromium.launch(channel='chrome', args=['--no-sandbox'])
    p = b.new_page(viewport=dict(width=1280, height=760)); err = []
    p.on('pageerror', lambda e: err.append(str(e)))
    p.clock.install(); p.goto(URL)
    nodes = p.evaluate('document.querySelectorAll("*").length'); saved = left = 0; roles = {}; scores = []
    for n in range(40):
        assert p.evaluate('NineDebug.state().view') == 'home'
        p.evaluate('NineDebug.start(%d)' % n); skill = random.random(); done = set()
        for _ in range(3000):
            s = p.evaluate('NineDebug.state()')
            if s['view'] != 'play': break
            for e in s['live']:
                if e['kind'] == 'rival' and random.random() < .1 + skill * .4 or e['kind'] == 'mate' and random.random() < .06 * (1 - skill):
                    p.evaluate('i=>document.querySelectorAll(".win")[i].dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}))', e['win'])
            if random.random() < .01: p.evaluate('document.querySelectorAll(".win")[%d].dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}))' % random.randrange(9))
            p.clock.run_for(64)
        assert s['view'] == 'result', s
        r = s['run']; assert r['rivals'] == 56, r
        scores.append(r['score']); k = p.inner_text('#role'); roles[k] = roles.get(k, 0) + 1
        if n % 3: p.fill('#name', 'P%02d' % n); p.click('#save'); saved += 1; p.clock.run_for(15000)
        else: left += 1; p.clock.run_for(30000)
    p.clock.run_for(3000)
    rows = p.locator('#list li').count(); after = p.evaluate('document.querySelectorAll("*").length')
    print(dict(players=40, saved=saved, walked_away=left, errors=err, rows=rows, nodes=(nodes, after), low=min(scores), high=max(scores), titles=roles))
    assert not err and rows == 8 and after < nodes + 150
    b.close()
