from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(viewport={'width':1280,'height':840},reduced_motion='reduce')
 t.on('pageerror',lambda e:print('error',e))
 t.goto(Path('Cubeflow.html').resolve().as_uri(),wait_until='domcontentloaded',timeout=90000)
 t.locator('#nav [data-act="page:library"]').click()
 for width in (1280,390):
  t.set_viewport_size(dict(width=width,height=840))
  for tab in ('Advanced F2L','ZBLL'):
   print(width,tab,t.evaluate("""tab=>{
    const times={}
    function run(label,fn){const t=performance.now();fn();document.body.offsetHeight;times[label]=Math.round(performance.now()-t)}
    run('open',()=>document.querySelector('[data-act="tab:'+tab+'"]').click())
    times.nodes=document.querySelectorAll('#cards *').length
    run('bookmark',()=>document.querySelector('#cards [data-act=bookmark]').click())
    const s=document.querySelector('#search')
    function type(val){s.value=val;s.dispatchEvent(new Event('input'))}
    run('search',()=>type(tab==='ZBLL'?'ZBLL':'AF2L'))
    run('clear',()=>type(''))
    return times
   }""",tab),flush=True)
 b.close()
