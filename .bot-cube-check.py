from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(viewport=dict(width=1200,height=800))
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('console',lambda m: print(m.text[:160]) if m.type=='warning' else None)
 t.set_default_timeout(8000)
 t.goto(Path('Cubeflow.html').resolve().as_uri(),timeout=90000)
 ev=t.evaluate
 c=t.click
 key=t.keyboard.press
 ev("navigate('battle')")
 c('[data-profile="0"]')
 c('#battle-setup .primary')
 t.wait_for_selector('.bot-model svg')
 def centered():
  t.wait_for_function("""() => ['#readout','#timerHint','#lastActions','#quickSolve'].every(s=>{
    const r=document.querySelector(s).getBoundingClientRect();
    return !r.width || Math.abs(r.left+r.width/2-document.documentElement.clientWidth/2)<2;
  })""")
 centered()
 t.screenshot(path='.botready.png')
 assert 'Beginner' in t.inner_text('.bot-top')
 expected=ev('BotCube.time()')
 svg=t.inner_html('.bot-model')
 key('Space',delay=460)
 t.wait_for_timeout(1300)
 assert t.inner_html('.bot-model')!=svg
 t.screenshot(path='.botrun.png')
 c('.bot-close')
 centered()
 pct=ev("document.querySelector('.bot-view progress').value")
 t.wait_for_timeout(360)
 c('.bot-open')
 centered()
 assert ev("document.querySelector('.bot-view progress').value")>pct
 key('Space')
 t.wait_for_selector('.bot-model svg')
 for w in [1250, 950, 760, 1200]:
  t.set_viewport_size(dict(width=w,height=600))
  centered()
  assert ev("document.querySelector('#readout').getBoundingClientRect().right < document.querySelector('.bot-view').getBoundingClientRect().left")
 assert ev("JSON.parse(localStorage.getItem('cubeflow.battle.v13')).rounds[0].bot")==expected
 ev("navigate('competition','ranked')")
 c('[data-profile="4"]')
 c('#comp-start')
 t.wait_for_selector('.bot-model svg')
 assert 'CFOP' in t.inner_text('.bot-top')
 expected=ev('BotCube.time()')
 key('Space',delay=460)
 t.wait_for_timeout(800)
 key('f')
 t.wait_for_timeout(370)
 t.screenshot(path='.botfocus.png')
 centered()
 assert ev("document.querySelector('#focusFive').getBoundingClientRect().right <= document.querySelector('#readout').getBoundingClientRect().left")
 t.wait_for_function("document.querySelector('.bot-status span').innerText==='Solved'")
 assert ev("document.querySelector('.bot-view progress').value")==1
 key('Space')
 assert ev("JSON.parse(localStorage.getItem('cubeflow.competition.v1.ranked.3')).rows[0].bot")==expected
 key('f')
 t.wait_for_timeout(400)
 ev("navigate('competition','ranked')")
 assert not t.locator('.bot-window').count()
 t.locator('[data-act="settings"]:visible').first.click()
 assert t.locator('.dev-log h3').all_text_contents() == ev('devLogEntries.map(entry=>entry.title)')
 assert not errors,errors
 print('Live battle cube checks passed')
