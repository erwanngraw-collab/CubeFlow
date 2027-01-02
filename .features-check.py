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
 import json
 ev=t.evaluate
 ev("navigate('timer')")
 t.wait_for_function("document.querySelector('#net svg')")
 c('[data-fold=tools]')
 c('[data-t=custom]')
 t.fill('#customMoves','bad')
 c('#customForm button')
 assert t.is_visible('#customMoves')
 moves="R U R' U' M2 Fw x"
 t.fill('#customMoves',moves)
 assert t.locator('#customPreview svg rect').count()==54
 c('#customForm button')
 assert t.inner_text('#notation')==moves
 c('[data-fold=tools]')
 c('[data-t=manual]')
 t.fill('#manualValue','14.55')
 c('#manualForm button')
 assert ev('Solves.rows(3)[0].scramble')==moves
 print('custom scramble + manual save passed')
 ev("navigate('history')")
 data={'properties':json.dumps({'sessionData':json.dumps({'1':{'name':'Speed','opt':{'scrType':'333'}},'2':{'name':'FTO','opt':{'scrType':'ftoso'}}})}),'session1':json.dumps([[[2000,10000],"R U","comment",1710000000],[[-1,9000],"D2","",1710000001]]),'session2':[[[0,12345],"BR U","",1710000010]]}
 def upload():
  t.locator('#cs-file').set_input_files(dict(name="cstimer.txt",mimeType="text/plain",buffer=json.dumps(data).encode()))
  t.locator('dialog[open] [type=submit]').click()
 upload()
 print(ev('Solves.entries(3).map(g=>g.name)'))
 assert ev("Solves.rows('fto')[0].ms")==12345
 assert ev("Solves.rows(3).length")==1
 upload()
 assert 'already' in t.inner_text('dialog[open] [role=alert]')
 t.keyboard.press('Escape')
 c('[data-sv=archive]')
 t.wait_for_selector('[data-recover]')
 print(t.inner_text('dialog[open]'))
 t.locator('.archive-row').filter(has_text='Before csTimer').locator('[data-recover]').click()
 c('[data-sv=restore]')
 assert ev("Solves.rows(3).length===1&&!Solves.rows('fto').length")
 print('backup recovery and duplicate test passed')
 ev("navigate('timer')")
 c('[data-act=settings]')
 assert not t.is_checked('#metronome')
 print('metronome off')
 assert not errors,errors
