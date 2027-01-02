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
 t.set_viewport_size(dict(width=320,height=780))
 t.evaluate("navigate('competition','sim')")
 c('#comp-start')
 t.evaluate("Competition.finish(timerEvent,Solves.add(timerEvent,{ms:72400}));navigate('competition','sim')")
 assert 'Resume' in t.inner_text('#comp-start')
 c('#comp-start')
 t.evaluate("for(let i=0;i<4;i++) Competition.finish(timerEvent,Solves.add(timerEvent,{ms:73000+i*1000}))")
 print(t.inner_text('.sim-quick'))
 assert '1:14.00' in t.inner_text('.sim-actions')
 assert t.evaluate('document.documentElement.scrollWidth')==320
 c('#comp-start')
 assert t.evaluate('Competition.inProgress()')
 t.evaluate("navigate('competition','ranked')")
 assert t.locator('[data-profile]').count()==5
 assert not errors,errors
