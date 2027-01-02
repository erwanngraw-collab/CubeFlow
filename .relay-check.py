from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page()
 t.set_default_timeout(5000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('pageerror',lambda e:print(e))
 t.goto(Path('Cubeflow.html').resolve().as_uri(),timeout=90000)
 c=lambda s:t.locator(s+':visible').first.click()
 ev=t.evaluate
 t.set_default_timeout(6000)
 ev("navigate('competition','relay')")
 assert not t.locator('[data-act="competition:daily"],[data-act="competition:weekly"]').count()
 assert t.locator('#relay-legs select').count()==3
 c('#relay-edit')
 t.select_option('[data-leg="0"]','fto')
 t.select_option('[data-leg="1"]','pyram')
 t.select_option('[data-leg="2"]','fto')
 t.locator('[data-move="0"]').last.click()
 t.locator('[data-move="-1"]').nth(1).click()
 t.set_viewport_size(dict(width=320,height=800))
 t.screenshot(path='.relay320.png')
 assert ev("document.documentElement.scrollWidth")<=320
 c('#comp-start')
 def solve(event):
  assert ev('timerEvent')==event
  t.wait_for_function("document.querySelector('#notation').innerText.length>5 && !/unavailable|Preparing/.test(document.querySelector('#notation').innerText)")
  ev("Competition.finish(timerEvent,Solves.add(timerEvent,{ms:11000}))")
 solve('pyram')
 c('#battle-badge')
 assert 'Resume' in t.inner_text('#comp-start')
 t.reload(timeout=90000)
 ev("navigate('competition','relay')")
 c('#comp-start')
 solve('fto')
 solve('fto')
 print(t.inner_text('#battle-page'))
 assert ev('timerEvent')==3
 assert '33.00' in t.inner_text('#battle-page')
 c('#relay-edit')
 t.locator('[data-move="0"]').first.click()
 assert t.locator('#relay-legs select').count()==2
 assert t.locator('[data-move="0"]').first.is_disabled()
 assert not errors,errors
 print('relay tests passed')
