"""Entrada real de la build, un solo contexto a la vez. Sin dispositivos físicos ni conexiones externas."""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
import os
ROOT=Path(__file__).resolve().parents[2]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str((ROOT / 'dist'))));Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_port)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'), args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for mobile in [False,True]:
  c=b.new_context(viewport={'width':700,'height':510},device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
  page=c.new_page();page.set_default_timeout(45000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  if not mobile:
   page.add_init_script('''window.pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});''')
  page.goto(url);page.locator('#local').wait_for()
  page.evaluate("document.querySelector('.settings-panel').open=true;let f=document.querySelector('#viewAngle');f.value='90';f.dispatchEvent(new Event('input'))")
  page.locator('#local').click();page.wait_for_function("__us.session && __us.renderer.viewMode==='fps' && Math.abs(__us.renderer.camera.fov-90)<0.1")
  # Un golpe confirmado a la radio activa la sacudida; accesibilidad la suprime.
  assert page.evaluate('''() => {const a=__us.renderer,p=__us.session.game.state.players[0];
    a.setFirstPerson(p.x,p.y,p.aim,0,false,false,90);a.shake=0;
    a.handleEvents([{t:'golpe',target:'radio',x:p.x,y:p.y}]);const enabled=a.shake;
    a.setFirstPerson(p.x,p.y,p.aim,0,false,true,90);a.shake=0;
    a.handleEvents([{t:'golpe',target:'radio',x:p.x,y:p.y}]);return enabled>0 && a.shake===0;}''')
  page.evaluate('window.p0={...__us.session.game.state.players[0]}')
  if not mobile:
   page.evaluate('pad.axes=[.76,0,.60,0];pad.buttons[7].pressed=true')
   page.wait_for_function('Math.hypot(__us.session.game.state.players[0].x-p0.x,__us.session.game.state.players[0].y-p0.y)>.2 && Math.abs(__us.session.game.state.players[0].aim-p0.aim)>.03 && __us.session.game.state.players[0].cooldown>0')
   page.evaluate('pad.axes=[0,0,0,0];pad.buttons[7].pressed=false;pad.buttons[5].pressed=true')
   page.wait_for_function("__us.session.game.state.players[0].weapon==='escopeta'")
   page.evaluate('pad.buttons[5].pressed=false;pad.buttons[3].pressed=true')
   page.wait_for_function("__us.renderer.viewMode==='top' && __us.renderer.camera.fov===40")
   print('Mando emulado: mover + mirar + disparar sin captura, ciclo de arma, táctica y FOV comprobados',flush=True)
  else:
   stick=page.locator('.touch-stick').bounding_box(); use=page.locator('[data-act=use]').bounding_box()
   assert stick and use
   d=c.new_cdp_session(page)
   def touch(t,points):d.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'id':i,'x':x,'y':y} for i,x,y in points]})
   p1=(1,stick['x']+stick['width']*.85,stick['y']+stick['height']*.5)
   p2=(2,use['x']+use['width']/2,use['y']+use['height']/2)
   touch('touchStart',[p1]);touch('touchStart',[p1,p2]);touch('touchStart',[p1,p2,(3,410,262)])
   touch('touchMove',[p1,p2,(3,450,248)])
   page.wait_for_function('Math.hypot(__us.session.game.state.players[0].x-p0.x,__us.session.game.state.players[0].y-p0.y)>.2 && Math.abs(__us.session.game.state.players[0].aim-p0.aim)>.05 && __us.session.game.state.players[0].cooldown>0')
   touch('touchCancel',[])
   page.wait_for_function('__us.session.game.state.players[0].cooldown<=0')
   page.evaluate('window.afterCancel={...__us.session.game.state.players[0]}')
   page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
   assert page.evaluate('Math.hypot(__us.session.game.state.players[0].x-afterCancel.x,__us.session.game.state.players[0].y-afterCancel.y)<1e-6')
   print('Táctil emulado: mover + usar + arrastrar cámara con tres dedos; cancelar detiene movimiento y disparo',flush=True)
  assert not errors,errors;c.close()
 b.close()
srv.shutdown()
