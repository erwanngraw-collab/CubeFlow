from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(viewport=dict(width=1200,height=900))
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(6000)
 t.goto(Path('Cubeflow.html').resolve().as_uri(),timeout=90000)
 ev=t.evaluate
 ev("navigate('competition','ranked')")
 t.locator('.rival-grid').screenshot(path='.lineup.png')
 for mode in ["navigate('competition','ranked')","navigate('battle')"]:
  ev(mode)
  for w in [320,540,810,1200]:
   t.set_viewport_size(dict(width=w,height=860))
   print(mode,w,ev("[document.documentElement.scrollWidth,...Array.from(document.querySelectorAll('.rival-grid button'),b=>[b.clientWidth,b.scrollWidth])]")); t.locator("#battle-page").screenshot(path=f".bot{w}.png") # document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.rival-grid button')].every(b=>b.scrollWidth<=b.clientWidth+1)"),w
  for i,v in enumerate([60,45,30,15,4]):
   t.click(f'[data-profile="{i}"]')
   assert ev('Number(document.querySelector(".rival-grid [aria-pressed=true]").dataset.pace)')==v
   if mode=="navigate('battle')": assert t.input_value('#battle-pace')==str(v)
 t.click('#battle-setup .primary')
 assert 'Yiheng Wang' in t.inner_text('#battle-badge')
 ev("navigate('competition','ranked')")
 t.click('[data-profile="4"]')
 t.click('#comp-start')
 for i in range(5):
  assert 'Yiheng Wang' in t.inner_text('#battle-badge')
  ev("Competition.finish(timerEvent,Solves.add(timerEvent,{ms:5300,penalty:0}))")
 assert t.locator('tbody tr').count()==5
 assert '920' in t.inner_text('#battle-page')
 t.locator('[data-act="settings"]:visible').first.click()
 assert t.locator('.dev-log h3').all_text_contents() == ev('devLogEntries.map(entry=>entry.title)')
 assert not errors,errors
 print('battle checks passed')
