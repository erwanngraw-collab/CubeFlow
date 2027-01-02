from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(viewport={'width':1280,'height':840},reduced_motion='reduce')
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(Path('Cubeflow.html').resolve().as_uri(),wait_until='domcontentloaded',timeout=90000)
 def click(k): t.locator('[data-act="'+k+'"]:visible').first.click()
 click('page:library')
 click('tab:ZBLL')
 click('train')
 assert t.evaluate('session.rows.length')==472
 t.locator('#nav [data-act="page:library"]').click()
 t.locator('#search').fill('ZBLL AS 72')
 assert t.locator('.card .title').first.inner_text()=='ZBLL AS 72'
 t.locator('#search').fill('')
 print('full practice and last-case search pass')
 t.set_default_timeout(8000)
 for i in range(35):
  n=t.locator('#cards article').count()
  if n==472:break
  t.evaluate("window.scrollTo(0,document.body.scrollHeight)")
  t.wait_for_function("n=>document.querySelectorAll('#cards article').length>n",arg=n)
 assert t.locator('#cards article').count()==472
 assert t.evaluate("new Set([...document.querySelectorAll('#cards article')].map(c=>c.dataset.id)).size")==472
 last=t.locator('#cards article').last
 last.locator('[data-act=bookmark]').click()
 assert last.locator('.marked').count()==1
 print('all 472 rendered once, last bookmark passed')
 t.evaluate('window.scrollTo(0,0)')
 click('page:saved')
 click('bookmark')
 assert t.locator('#cards .empty').count()==1
 click('page:library')
 t.set_viewport_size({'width':360,'height':780})
 click('tab:Advanced F2L')
 click('trapped:Trapped Edge')
 assert t.evaluate('pool.length')==62
 click('list')
 n=t.locator('#cards article').count()
 t.evaluate('window.scrollTo(0,document.body.scrollHeight)')
 t.wait_for_function("n=>document.querySelectorAll('#cards article').length>n",arg=n)
 t.evaluate('window.scrollTo(0,0)')
 click('grid')
 click('tab:WV')
 click('detail')
 t.locator('#cd-variant').select_option('1')
 t.locator('[data-do=close]').click()
 assert t.locator('.card .notation span').first.inner_text()==t.evaluate('pool[0].algs[1]')
 print('mobile filters, scroll and variations pass')
 t.locator('[data-fold=puzzle]').click()
 click('puzzle:2')
 click('tab:CLL')
 assert t.locator('.shape-heading').count()==8
 click('shape:Sune')
 assert t.locator('.shape-heading').count()==0
 t.locator('[data-fold=puzzle]').click()
 click('puzzle:pyram')
 click('tab:L4E')
 assert t.locator('.l4e-pair').count()>0
 t.locator('#nav [data-act="page:timer"]').click()
 print('2x2 and Pyraminx passed, errors',errors)
 assert not errors
 b.close()
