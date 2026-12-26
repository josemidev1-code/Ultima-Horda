import {afterEach, describe, expect, it, vi} from 'vitest';
import {Hands, type Button} from '../src/controls/onda';

const dt=1/60;
const mando=(pulsados:number[]=[],axes=[0,0,0,0],mapping='standard')=>({
  mapping,connected:true,axes,buttons:Array.from({length:17},(_,i)=>({pressed:pulsados.includes(i)})),
});

// Solo se sustituyen las entradas exteriores. Cada prueba crea los oyentes reales de Hands.
function escenario(){
  const ventana=new EventTarget(),lienzo=Object.assign(new EventTarget(),{
    focus(){},setPointerCapture(){},requestPointerLock(){return Promise.reject(new Error('Sin captura'))},
  });
  const doc=Object.assign(new EventTarget(),{hasFocus:():boolean=>true,pointerLockElement:null});
  const getGamepads=vi.fn<()=>ReturnType<typeof mando>[]>(()=>[]);
  vi.stubGlobal('window',ventana);vi.stubGlobal('document',doc);
  vi.stubGlobal('navigator',{getGamepads});vi.stubGlobal('matchMedia',()=>({matches:false}));
  vi.stubGlobal('HTMLInputElement',class {});vi.stubGlobal('HTMLSelectElement',class {});
  vi.stubGlobal('innerWidth',960);vi.stubGlobal('innerHeight',540);
  const menu:Button[]=[];
  const h=new Hands(lienzo as unknown as HTMLCanvasElement,{sensitivity:1,invert:false,assist:true},b=>{
    menu.push(b);
    if(b==='pause')h.enable(false);
    if(b==='reanudar')h.enable(true);
  });
  h.enable(true);
  const tecla=(code:string,tipo='keydown',repeat=false)=>ventana.dispatchEvent(Object.assign(new Event(tipo),{code,repeat}));
  const puntero=(tipo:string,pointerType:string,pointerId:number,x=100)=>
    (tipo==='pointerdown'?lienzo:ventana).dispatchEvent(Object.assign(new Event(tipo),{
      pointerType,pointerId,button:0,clientX:x,clientY:100,
    }));
  const botonTactil=(act:string,pointerId:number)=>{
    const boton=Object.assign(new EventTarget(),{
      closest(){return this},dataset:{act},setPointerCapture(){},clientWidth:100,
      getBoundingClientRect:()=>({x:50,y:50,width:100,height:100}),style:{setProperty(){},removeProperty(){}},
    });
    h.bindPad(boton as unknown as HTMLElement);
    boton.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerType:'touch',pointerId}));
  };
  return {h,ventana,doc,tecla,puntero,botonTactil,getGamepads,menu};
}
afterEach(()=>vi.unstubAllGlobals());

describe('Onda Brava · control en el aula',()=>{
  it('mantiene el disparo al usar la bocina y la marca con otros botones, sin duplicarlas al soltar',()=>{
    const {h,ventana,puntero}=escenario();
    const cambio=(button:number,buttons:number)=>ventana.dispatchEvent(Object.assign(new Event('pointermove'),{
      pointerType:'mouse',pointerId:1,button,buttons,clientX:100,clientY:100,
    }));
    puntero('pointerdown','mouse',1);
    expect(h.read(dt).fire).toBe(true);
    cambio(2,3);cambio(1,7);cambio(2,5);cambio(1,1);
    const i=h.read(dt);
    expect(i.fire).toBe(true);expect(i.orders.map(o=>o.a)).toEqual(['bocina','marca']);
    cambio(2,3);cambio(0,2);
    expect(h.read(dt).fire).toBe(false);
    cambio(0,3);cambio(2,1);
    expect(h.read(dt).fire).toBe(true);
    puntero('pointerup','mouse',1);
    expect(h.read(dt).fire).toBe(false);
  });
  it('mantiene teclado, giro y disparo si el marco del centro prohíbe consultar mandos',()=>{
    const {h,tecla,getGamepads}=escenario();
    getGamepads.mockImplementation(()=>{throw new DOMException('Bloqueado','SecurityError')});
    tecla('KeyW');tecla('ArrowRight');tecla('KeyF');tecla('KeyF','keyup');
    const entrada=h.read(dt);
    expect(entrada.z).toBeLessThan(-.9);expect(entrada.yaw).toBeGreaterThan(0);
    expect(entrada.fire).toBe(true);expect(h.read(dt).fire).toBe(false);
    expect(getGamepads).toHaveBeenCalledTimes(1);
  });

  it('pierde el foco sin dejar teclas sujetas ni reproducir órdenes pendientes',()=>{
    const {h,ventana,tecla}=escenario();
    tecla('KeyW');tecla('KeyF');tecla('KeyE');tecla('Enter');
    ventana.dispatchEvent(new Event('blur'));
    expect(h.read(dt)).toMatchObject({x:0,z:0,orders:[],fire:false});
    tecla('KeyE');tecla('KeyE','keydown',true);
    expect(h.read(dt).orders).toEqual([{a:'usar'}]);expect(h.read(dt).orders).toEqual([]);
  });

  it('alterna dedo, teclado y arrastre de ratón sin bloqueo en un portátil híbrido',()=>{
    const {h,puntero,tecla}=escenario();
    puntero('pointerdown','touch',2);puntero('pointerup','touch',2);
    expect(h.touch).toBe(true);tecla('KeyW');expect(h.touch).toBe(false);
    puntero('pointerdown','touch',2);puntero('pointerup','touch',2);
    puntero('pointerdown','mouse',1);puntero('pointermove','mouse',1,160);
    expect(h.touch).toBe(false);expect(h.read(dt).yaw).toBeGreaterThan(.1);
    puntero('pointerup','mouse',1);expect(h.read(dt).fire).toBe(false);
  });

  it('P pausa y reanuda con pulsaciones distintas',()=>{
    const {h,menu,tecla}=escenario();
    tecla('KeyP');tecla('KeyP','keydown',true);
    expect(h.active).toBe(false);
    tecla('KeyP','keyup');tecla('KeyP');
    expect(menu).toEqual(['pause','reanudar']);expect(h.active).toBe(true);
  });

  it('cancelar el dedo del joystick no corta el disparo de otro dedo',()=>{
    const {h,botonTactil,puntero}=escenario();
    botonTactil('stick',1);puntero('pointermove','touch',1,142);
    botonTactil('fire',2);
    expect(h.read(dt)).toMatchObject({x:1,fire:true});
    puntero('pointercancel','touch',1);
    expect(h.read(dt)).toMatchObject({x:0,fire:true});
    puntero('pointercancel','touch',2);
    expect(h.read(dt).fire).toBe(false);
  });

  it('al ocultar el joystick por cambiar al teclado deja de aplicar el movimiento táctil',()=>{
    const {h,botonTactil,puntero,tecla}=escenario();
    botonTactil('stick',1);puntero('pointermove','touch',1,142);
    expect(h.read(dt).x).toBe(1);
    tecla('KeyW');puntero('pointermove','touch',1,142);
    expect(h.read(dt)).toMatchObject({x:0,z:-1});
  });

  it('ignora dispositivos sin asignación estándar y reconoce solo el mando usado',()=>{
    const {h,getGamepads,tecla}=escenario();
    getGamepads.mockReturnValue([mando([7],[1,1,1,1],''),mando([],[.12,0,.1,0])]);
    expect(h.read(dt)).toMatchObject({x:0,z:0,yaw:0,fire:false});
    expect(h.pad).toBe(false);
    getGamepads.mockReturnValue([mando([0,7])]);
    expect(h.read(dt)).toMatchObject({fire:true,orders:[{a:'usar'}]});
    expect(h.pad).toBe(true);expect(h.read(dt)).toMatchObject({fire:true,orders:[]});
    getGamepads.mockReturnValue([mando()]);tecla('KeyW');
    expect(h.read(dt).fire).toBe(false);expect(h.pad).toBe(false);
  });

  it('Start alterna pausa sin reanudar por mantener el botón ni disparar al pausar',()=>{
    const {h,menu,getGamepads}=escenario();
    getGamepads.mockReturnValue([mando([7,9])]);
    expect(h.read(dt).fire).toBe(false);h.pollResume();
    expect(menu).toEqual(['pause']);expect(h.active).toBe(false);
    getGamepads.mockReturnValue([mando()]);h.pollResume();
    getGamepads.mockReturnValue([mando([9])]);h.pollResume();h.read(dt);
    expect(menu).toEqual(['pause','reanudar']);expect(h.active).toBe(true);
  });

  it('el mando de otra ventana no controla esta partida y desconectarlo suelta el gatillo',()=>{
    const {h,doc,getGamepads}=escenario();
    getGamepads.mockReturnValue([mando([7],[1,0,0,0])]);
    expect(h.read(dt)).toMatchObject({fire:true,x:1});
    doc.hasFocus=()=>false;
    expect(h.read(dt)).toMatchObject({fire:false,x:0});
    doc.hasFocus=()=>true;getGamepads.mockReturnValue([]);
    expect(h.read(dt)).toMatchObject({fire:false,x:0});expect(h.pad).toBe(false);
  });
});
