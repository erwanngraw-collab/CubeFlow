from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(viewport={'width':1280,'height':840}, reduced_motion='reduce')
 t.on('pageerror',lambda e:print(e))
 t.goto(Path('Cubeflow.html').resolve().as_uri(), timeout=90000)
 t.evaluate("navigate('library')")
 print(t.evaluate("""()=>{
 const normal=renderCards, eager=eval('('+normal.toString().replace('if (!sections[puzzle].tip &&','if (false &&')+')')
 const result={eager:[],nearby:[]}
 for(let i=0;i<8;i++){
  for(const kind of (i%2?['nearby','eager']:['eager','nearby'])){
   renderCards=kind==='nearby'?normal:eager
   const start=performance.now()
   action('tab:Advanced F2L',main)
   document.body.offsetHeight
   result[kind].push(Math.round(performance.now()-start))
  }
 }
 renderCards=normal
 action('tab:ZBLL',main)
 return result
}"""))
 t.wait_for_selector('#cards .diagram svg',state='attached')
 t.evaluate("""()=>{while(document.querySelector('.load-cases')) document.querySelector('.load-cases').click()}""")
 for i in [0,231,471,0]:
  t.evaluate("i=>document.querySelectorAll('#cards article')[i].scrollIntoView({block:'center'})",i)
  t.wait_for_function("i=>document.querySelectorAll('#cards article')[i].querySelector('.diagram svg')!==null",arg=i,timeout=5000)
  print(i,t.locator('#cards .diagram svg').count(),'of 472 diagrams')
 b.close()
