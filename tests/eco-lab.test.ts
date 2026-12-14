import { describe, expect, it } from 'vitest';
import { ecoInicial, resolverEco, type ImpactoEco } from '../src/sim/eco';
const vivos = new Set([1,2,3]);
const h = (tick:number, fuente:ImpactoEco['fuente']='clavija', autor=0, objetivo=1, orden=tick):ImpactoEco => ({tick,fuente,autor,objetivo,orden});
const marca = resolverEco(ecoInicial(),1,vivos,[h(1)]).estado;
describe('Clavadora de eco · reglas de laboratorio', () => {
  it.each([0,1])('confirma con disparo directo del jugador %i', autor => {
    const r=resolverEco(marca,2,vivos,[h(2,'directo',autor)]);
    expect(r.pulsos).toEqual([{objetivo:1,marcaDe:0,confirmadoPor:autor}]); expect(r.estado.marcas).toEqual([]);
  });
  it('no refresca con clavija: confirma una vez, sin volver a marcar en ese tick', () => {
    const r=resolverEco(marca,2,vivos,[h(2),h(2,'clavija',1)]);
    expect(r.pulsos).toHaveLength(1); expect(r.estado.marcas).toEqual([]);
    expect(resolverEco(r.estado,3,vivos,[h(3,'indirecto')]).pulsos).toEqual([]);
  });
  it('ni perdigones ni notificaciones repetidas confirman su propio disparo', () => {
    const repetidos=[h(1),h(1,'directo'),h(1)];
    const r=resolverEco(ecoInicial(),1,vivos,repetidos);
    expect(r.estado).toEqual(marca); expect(r.pulsos).toEqual([]);
    expect(resolverEco(r.estado,2,vivos,repetidos).pulsos).toEqual([]);
    const p=resolverEco(marca,2,vivos,[h(2)]);expect(resolverEco(p.estado,2,vivos,[h(2)]).pulsos).toEqual([]);
  });
  it('marca independiente por blanco; no elige ni redirige blanco al expirar', () => {
    const r=resolverEco(marca,2,vivos,[h(2,'directo',0,3),h(2,'clavija',1,2),h(2,'indirecto',0,1)]);
    expect(r.estado.marcas.map(x=>x.objetivo)).toEqual([1,2]);expect(r.pulsos).toEqual([]);
    expect(resolverEco(r.estado,3,new Set([2,3]),[h(3,'directo',1,1)]).estado.marcas.map(x=>x.objetivo)).toEqual([2]);
  });
  it('marca activa en el último tick; al vencer no hay pulso', () => {
    expect(resolverEco(marca,120,vivos,[h(120,'directo')]).pulsos).toHaveLength(1);
    expect(resolverEco(marca,121,vivos,[h(121,'directo')])).toEqual({estado:{tick:121,marcas:[]},pulsos:[]});
  });
  it('dos órdenes simultáneas: una resolución estable, independiente de llegada y sin mutar el estado inicial', () => {
    const lote=[h(2,'directo',1),h(2,'directo',0)];
    const r=resolverEco(marca,2,vivos,lote);
    expect(r).toEqual(resolverEco(marca,2,vivos,[...lote].reverse()));
    expect(r.pulsos).toEqual([{objetivo:1,marcaDe:0,confirmadoPor:0}]);
    expect(marca.marcas[0].vence).toBe(121);
  });
});
