import json
from pathlib import Path
from playwright.sync_api import sync_playwright
csv = """No.;Time;Comment;Scramble;Date;P.1
1;12.34;"Nice; ""clean""
turns";U R;2026-12-21 12:20:02;12.34
2;1:02.345+;plus;R2;2026-12-21 12:22:01;1:00.345
3;DNF(15.01);dnf;F;2026-12-21 12:23:41;15.01
4;bad;no;F;not a date;bad"""
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(viewport={'width':1250,'height':550})
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(9000)
 t.goto(Path('Cubeflow.html').resolve().as_uri(),timeout=90000)
 c=t.click
 ev=t.evaluate
 ev("navigate('timer')")
 c('[data-t=sessions]')
 c('#ss-cstimer')
 def choose(text,filename):
  t.locator('dialog[open].sv input[type=file]').set_input_files(dict(name=filename,mimeType='text/plain',buffer=text.encode('utf-8-sig')))
  t.wait_for_selector('.cs-preview')
 choose(csv,'demo.csv')
 assert '1 invalid' in t.inner_text('dialog.sv[open]')
 t.select_option('[data-session="0"]','3')
 t.fill('.cs-preview input','My solves')
 assert 'DNF × 1' in t.inner_text('.cs-preview')
 c('.cs-preview button')
 t.wait_for_selector('.session-sheet [data-open]')
 assert 'My solves' in t.inner_text('.session-sheet')
 saved=ev("Solves.rows(3)")
 assert [(r['ms'],r['penalty']) for r in saved]==[(12340,0),(60345,2000),(15010,-1)],saved
 assert saved[0]['comment']=='Nice; "clean"\nturns'
 t.keyboard.press('Escape')
 t.locator('[data-act=settings]:visible').first.click()
 c('#cs-settings')
 data={'session1':[[[0,13000],'R','',1600000010]],'session2':[[[0,10000],'R','',1600000020]],'properties':{'sessionData':{'1':{'name':'New','opt':{'scrType':'222so'}},'2':{'name':'Skip','opt':{'scrType':'333'}}}}}
 choose(json.dumps(data),'sample.json')
 assert t.input_value('[data-session="0"]')=='2'
 t.select_option('[data-session="1"]','skip')
 c('.cs-preview button')
 assert ev("Solves.rows(2).length===1 && Solves.entries(3).length===2")
 t.reload(timeout=90000)
 assert ev("Solves.rows(3)")==saved
 ev("navigate('history')")
 assert t.is_visible('[data-sv=cstimer]')
 t.locator('#cs-file').set_input_files(dict(name='bad.txt',mimeType='text/plain',buffer=b'bad'))
 t.wait_for_selector('dialog[aria-label="Cannot import csTimer"]')
 assert ev("Solves.rows(3)")==saved
 assert not errors,errors
 print('CSV, session rename, Settings import, event mapping, skip, persistence and invalid file checks passed')
 b.close()
