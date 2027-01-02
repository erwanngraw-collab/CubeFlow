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
 ev("navigate('competition','sim')")
 c('#new-sim')
 t.fill('input[name=name]','Weekend practice')
 t.fill('input[name=target]','15')
 c('.session-sheet [type=submit]')
 ev("for(let i=0;i<7;i++)Solves.add(timerEvent,{ms:12000+i*1000});navigate('competition','sim')")
 for w in [1100,390,320]:
  t.set_viewport_size(dict(width=w,height=820))
  t.screenshot(path=f'.sim{w}.png')
  c('[data-fold=puzzle]')
  print(w,ev("Array.from(document.querySelectorAll('#fold-puzzle button')).filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.innerText)"),ev('document.documentElement.scrollWidth'))
  t.locator('#fold-puzzle').screenshot(path=f'.menu{w}.png')
  t.keyboard.press('Escape')
 c('#comp-start')
 assert ev("Competition.inProgress()")
 ev("navigate('competition','sim')")
 c('[data-sim="0"]')
 print(t.inner_text('#sessionRound'))
 assert not errors,errors
