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
 c('[data-act="page:timer"]')
 c('[data-fold=puzzle]')
 c('[data-act="event:fto"]')
 key=t.keyboard.press
 ev=t.evaluate
 ev("Solves.add(timerEvent,{date:new Date().setHours(-1,0,0,0),ms:16000})")
 key('t')
 assert ev('Solves.todayOnly && !Solves.visibleRows(timerEvent).length')
 key('Control+z')
 assert ev('Solves.rows(timerEvent).length')==1
 t.locator('#touchZone').focus()
 keys=[*"aghjk;'cvbnm,.",'AltLeft','AltRight','AltGraph']
 for i,k in enumerate(keys):
  t.wait_for_timeout(600)
  def tap():
   if k=='AltGraph':
    ev("document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'AltGraph',code:'AltRight',ctrlKey:true,altKey:true,bubbles:true}))")
   else:
    key(k)
  tap()
  key('Space',delay=480)
  t.wait_for_timeout(250)
  tap()
  print(k,t.inner_text('#total'))
  assert ev('Solves.visibleRows(timerEvent).length')==i+1
 key('t')
 assert t.inner_text('#total')==f'{len(keys)+1} solves'
 ev("navigate('history')")
 key('t')
 assert t.locator('.sv-data tbody tr').count()==len(keys)
 key('t')
 assert t.locator('.sv-data tbody tr').count()==len(keys)+1
 assert not errors,errors
 print('passed')
