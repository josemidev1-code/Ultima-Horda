"""Smoke de producción: clic real en solitario, presión sostenida sobre la pared de la radio."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

dist = Path(__file__).resolve().parents[2] / 'dist'
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(dist)))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'), args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 640,'height': 400})
        errors=[]; requests=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('request',lambda r: requests.append(r.url))
        page.goto('http://127.0.0.1:'+str(server.server_port)); page.locator('#local').wait_for()
        assert not any('/world-' in u for u in requests), 'WASM no debe cargarse para el menú'
        page.locator('#local').click()
        page.wait_for_function("typeof window.__us?.session?.game.resolvePlayerMove === 'function'")
        page.evaluate("""() => { const g=__us.session.game,r=g.cfg.mapa.radio;
          Object.assign(g.state.players[0],{x:r.x-0.8,y:r.y+0.5}); __us.look(0,0); }""")
        page.keyboard.down('w')
        page.wait_for_function("""() => {const g=__us.session.game;return g.state.players[0].x>g.cfg.mapa.radio.x-0.37;}""")
        page.wait_for_timeout(300)
        page.keyboard.up('w')
        result=page.evaluate("""() => {const g=__us.session.game,p=g.state.players[0],r=__us.renderer;
          const clearance=g.cfg.mapa.radio.x-p.x;
          return {clearance,eyeClear:g.cfg.mapa.radio.x-r.camera.position.x,mode:r.viewMode, near:r.camera.near};}""")
        assert result['mode']=='fps' and 0.317<result['clearance']<0.37 and result['eyeClear']>0.30,result
        assert not errors,errors
        print('R13 · producción · Rapier diferido + W sostenida + ojo fuera de pared:',result)
        browser.close()
finally:
    server.shutdown()
