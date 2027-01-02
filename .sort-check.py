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
 t.evaluate("""()=>{
 const now=new Date().setHours(12,0,0,0);
 for(let i=0;i<23;i++) Solves.add(timerEvent,{ms:10000+i*1000,date:now-i*1000,penalty:i===0?2000:i===5?-1:0});
 navigate('history')
 }""")
 def nums():return list(map(int,t.locator('.sv-data tbody tr td:first-child').all_text_contents()))
 assert nums()==list(range(1,21))
 def sort(mode):t.select_option('#solve-sort',mode)
 sort('oldest')
 assert nums()[0]==23
 sort('fastest')
 assert nums()[:3]==[2,1,3],nums()
 c('[data-sv=next]')
 assert nums()==[22,23,6],nums()
 sort('slowest')
 assert nums()[:3]==[23,22,21]
 t.keyboard.press('t')
 assert nums()[0]==23
 sort('newest')
 assert nums()[0]==1
 assert not errors,errors
 print('all sorting tests passed')
