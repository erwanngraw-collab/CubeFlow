from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import traceback
with sync_playwright() as p:
 for engine in ['webkit','edge']:
  server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='CubeFlow-iPhone'))
  Thread(target=server.serve_forever,daemon=True).start()
  try:
   b=p.webkit.launch() if engine=='webkit' else p.chromium.launch(channel='msedge')
   ctx=b.new_context(**p.devices['iPhone 13'])
   t=ctx.new_page()
   t.set_default_timeout(12000)
   t.on('pageerror',lambda e:print('error',e))
   url='http://127.0.0.1:'+str(server.server_port)+'/'
   t.goto(url)
   print(engine,t.evaluate("typeof navigator.serviceWorker"))
   t.wait_for_function("document.querySelector('#toast').textContent.includes('Offline ready')")
   t.wait_for_function("!!navigator.serviceWorker.controller")
   server.shutdown()
   server.server_close()
   t.close()
   t=ctx.new_page()
   t.on('pageerror',lambda e:print('error',e))
   t.goto(url)
   t.evaluate("navigate('timer')")
   t.wait_for_selector('#net svg',state='attached')
   print(engine,'offline',t.inner_text('#notation')[:35])
   t.evaluate("Solves.add(timerEvent,{ms:14230,scramble:document.querySelector('#notation').textContent})")
   t.reload()
   assert t.evaluate('Solves.rows(timerEvent).length')==1
   t.evaluate("navigate('library')")
   t.wait_for_selector('#cards article')
   print(engine,'offline reload, solve and library passed')
  except Exception:traceback.print_exc()
  finally:
   server.shutdown()
   server.server_close()
   if 'b' in locals():b.close()
