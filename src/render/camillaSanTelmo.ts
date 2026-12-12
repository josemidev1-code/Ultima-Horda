import type { Sculpture } from './modelBatch';

/** Camilla de transporte del San Telmo. La base común conserva la huella de cada celda. */
export function camillaSanTelmo(s:Sculpture) {
  const azul=0x315367, acero=0xafc6c3, crema=0xf5ebca, manta=0x248881, mango=0xff9951;
  for(const lado of [-1,1]) {
    const z=lado*.295;
    s.beam(azul,[-.37,.266,z],[.37,.266,z],.026);
    for(const dir of [-1,1]) {
      const x=dir*.31;
      s.beam(acero,[x,.265,z],[-x,.625,z],.028);
      s.beam(azul,[x,.22,z],[x,.29,z],.031);
      s.cylinder(azul,[x,.20,z],.072,.072,.077,8,[Math.PI/2,0,0]);
      s.cylinder(mango,[x,.20,z+lado*.04],.034,.034,.018,7,[Math.PI/2,0,0]);
      s.beam(acero,[x,.65,lado*.36],[x,.815,lado*.39],.022);
    }
    s.cylinder(mango,[0,.443,z+lado*.02],.046,.046,.054,8,[Math.PI/2,0,0]);
    s.beam(azul,[-.326,.81,lado*.39],[.326,.81,lado*.39],.027);
    s.beam(mango,[-.17,.81,lado*.39],[.17,.81,lado*.39],.031);
  }
  s.box(azul,[0,.64,0],[.91,.083,.706]);
  s.box(crema,[0,.701,0],[.855,.086,.639]);
  s.oval(crema,[-.278,.807,0],[.31,.146,.567]);
  s.box(manta,[.154,.775,0],[.512,.086,.657]);
  // Ribete y doblez de la manta, con una cinta longitudinal visible en vista táctica.
  s.box(0x74cfc3,[-.073,.82,0],[.087,.076,.664]);
  s.box(azul,[.263,.822,0],[.051,.045,.67]);
  s.box(mango,[.263,.85,0],[.08,.031,.13]);
}
