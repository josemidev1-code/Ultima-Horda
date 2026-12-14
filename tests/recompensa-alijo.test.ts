import {it,expect} from 'vitest';
import {crearGuardia,avanzarGuardia,cobrarAlijo,iniciarOleada,cederSinBeneficio,montarPinchos,ganancias,type Guardia} from '../herramientas/laboratorio-recompensas/guardia';
const reposo={mx:0,my:0,aim:0,shoot:false};
function superar(e:Guardia){
  expect(iniciarOleada(e)).toBe(true);
  for(let i=0;i<8000&&e.pendiente===null&&e.game.state.phase!=='victoria'&&e.game.state.phase!=='derrota';i++){
    const s=e.game.state,p=s.players[0],z=s.zombies[0];
    avanzarGuardia(e,{...reposo,aim:z?Math.atan2(z.y-p.y,z.x-p.x):0,shoot:!!z});
  }
}
it('una oleada real ganada da una elección, no 50 automáticos; la siguiente no vuelve a pagar la anterior',()=>{
 const e=crearGuardia();expect(cobrarAlijo(e,1,'chatarra')).toBe(false);superar(e);expect(e.pendiente).toBe(1);
 const saldo=e.game.state.scrap;expect(saldo).toBe(e.game.cfg.zombis.comun.recompensa*2);
 expect(iniciarOleada(e)).toBe(false);
 expect(cobrarAlijo(e,1,'chatarra')).toBe(true);expect(cobrarAlijo(e,1,'municion')).toBe(false);
 expect(e.game.state.scrap).toBe(saldo+50);expect(montarPinchos(e)).toBe(true);expect(montarPinchos(e)).toBe(true);
 expect(e.game.state.scrap).toBe(saldo);superar(e);expect(e.pendiente).toBe(2);expect(cobrarAlijo(e,1,'chatarra')).toBe(false);
 expect(ganancias(e).chatarra).toBe(0);expect(cobrarAlijo(e,2,'chatarra')).toBe(false);expect(cobrarAlijo(e,2,'municion')).toBe(true);superar(e);expect(e.game.state.phase).toBe('victoria');expect(e.pendiente).toBeNull();
});
it('las alternativas tienen efectos distintos, ningún cobro vacío ni exceso de vida/inventario',()=>{
 for(const opcion of ['reparacion','municion'] as const){
  const e=crearGuardia();superar(e);const s=e.game.state,a=s.players[0].ammo,antes=s.scrap;
  if(opcion==='reparacion'){
    const vida=s.radioHp;s.radioHp=s.radioMax;expect(cobrarAlijo(e,1,opcion)).toBe(false);
    s.radioHp=vida;expect(cobrarAlijo(e,1,opcion)).toBe(true);expect(s.radioHp).toBe(s.radioMax);expect(a.bazuca).toBe(0);
  }else{
    a.escopeta=12;a.bazuca=2;expect(cobrarAlijo(e,1,opcion)).toBe(false);a.escopeta=11;
    expect(ganancias(e).cartuchos).toBe(1);expect(cobrarAlijo(e,1,opcion)).toBe(true);expect(a.escopeta).toBe(12);
    expect(s.radioHp).toBeLessThan(s.radioMax);
  }
  expect(s.scrap).toBe(antes);
 }
});
it('dejar caer la radio o abandonar no gana ningún alijo',()=>{
 const e=crearGuardia();e.game.state.radioHp=1;iniciarOleada(e);
 for(let i=0;i<3000&&e.game.state.phase!=='derrota';i++)avanzarGuardia(e,reposo);
 expect(e.game.state.phase).toBe('derrota');expect(e.pendiente).toBeNull();expect(cobrarAlijo(e,1,'reparacion')).toBe(false);
 const nuevo=crearGuardia();expect(nuevo.ultimo).toBeNull();expect(nuevo.game.state.scrap).toBe(0);
});

it('solo un puesto totalmente abastecido puede continuar sin cobrar',()=>{
 const e=crearGuardia();superar(e);expect(cederSinBeneficio(e,1)).toBe(false);
 const s=e.game.state;s.radioHp=s.radioMax;s.scrap=50;s.players[0].ammo.escopeta=12;s.players[0].ammo.bazuca=2;
 expect(cederSinBeneficio(e,1)).toBe(true);expect(cederSinBeneficio(e,1)).toBe(false);expect(iniciarOleada(e)).toBe(true);
 expect(s.scrap).toBe(50);
});
