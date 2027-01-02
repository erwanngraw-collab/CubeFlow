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
 print(ev("""()=>['R','L','D','B','U','F','x','y','z','M','E','S','Rw','Uw','Fw'].filter(m=>{
 const a=threeBundle.cube.state(m),b=cubeNetState(m,3)
 return Object.keys(a).some(f=>a[f].join()!=b[f].join())
 })"""))
 ev("localStorage.setItem('cubeflow.timerAudio.v1',JSON.stringify({enabled:true,bpm:140}))")
 t.reload(timeout=90000)
 ev("navigate('timer')")
 c('[data-act=settings]')
 assert not t.is_checked('#metronome')
 t.check('#metronome')
 ev("TimerAudio.save()")
 t.reload(timeout=90000)
 ev("navigate('timer')")
 c('[data-act=settings]')
 assert t.is_checked('#metronome')
 t.keyboard.press('Escape')
 ev("navigate('history')")
 t.set_viewport_size(dict(width=360,height=800))
 print('history width',ev('document.documentElement.scrollWidth'))
 print('ok',errors)
