import { expect, it } from 'vitest';
import { EleccionRelevo } from '../src/net/relevo';

const base = {sala:'C4S4A',partida:'match-a',epoca:0,anfitrion:'a',suplente:'b'};
const marca = {sala:base.sala,partida:base.partida,epoca:0,anfitrion:'a',suplente:'b',secuencia:8};
it('despedida duplicada y timeout concurrentes producen una sola promoción',()=>{
  const invitado=new EleccionRelevo(base);
  expect(invitado.promover('b')).toBeNull(); // sin checkpoint completo validado
  expect(invitado.registrar(marca)).toBe(true);
  expect(invitado.registrar(marca)).toBe(false); // duplicada
  expect(invitado.promover('a')).toBeNull();
  const primera=invitado.promover('b');
  expect(primera).toMatchObject({anterior:'a',nuevo:'b',epoca:1,secuencia:8});
  expect(invitado.promover('b')).toBeNull();
  expect(invitado.aceptar(primera!)).toBe(false);
  expect(invitado.actual).toMatchObject({epoca:1,anfitrion:'b',suplente:null});
  expect(invitado.registrar({...marca,secuencia:99})).toBe(false);
});
it('el anfitrión previo cede una vez y descarta su propia época antigua al volver la red',()=>{
  const a=new EleccionRelevo(base), b=new EleccionRelevo(base);
  a.registrar({...marca,secuencia:9});b.registrar(marca);
  const propuesta=b.promover('b')!;
  expect(a.aceptar(propuesta)).toBe(true);expect(a.actual).toEqual(b.actual);
  expect(a.aceptar(propuesta)).toBe(false);
});
it('otra sala, otra partida, un salto de época o un tercero no pueden ganar esta elección',()=>{
  const a=new EleccionRelevo(base), b=new EleccionRelevo(base);
  a.registrar(marca);b.registrar(marca);
  const ok=b.promover('b')!;
  for(const mal of [{partida:'otra'},{sala:'OTRA1'},{epoca:3},{anterior:'otro'},{nuevo:'x'},{secuencia:200}]) {
    expect(a.aceptar({...ok,...mal})).toBe(false);
  }
  expect(a.aceptar(ok)).toBe(true);
});
