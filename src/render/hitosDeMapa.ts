// Señalética y maquinaria procedurales originales. Sólo emiten transformaciones
// a los dos lotes del horizonte; no crean mallas, luces, texturas ni colliders.
type Caja = (x:number,y:number,z:number,ancho:number,alto:number,fondo:number,color:number,luz?:boolean)=>void;
type Viga = (x:number,y:number,z:number,x2:number,y2:number,z2:number,grosor:number,color:number,luz?:boolean)=>void;

/** Puente de carga del muelle: cabina desplazada, celosía y carga suspendida. */
export function completarGrua(x:number,z:number,caja:Caja,viga:Viga) {
  const azul=0x30495e, grua=0xc59a70, hierro=0x45535e, hielo=0xcde6ef;
  // El patín ya existente está en x+1,6; el cable acaba en este bastidor de izado.
  const carro=x+1.6;
  for(const s of [-1,1]) {
    viga(carro,4.52,z,carro+s*1.03,3.98,z,.052,hierro);
    caja(carro+s*1.03,3.88,z,.09,.22,.59,hierro);
  }
  caja(carro,3.34,z,2.4,.91,1.05,0xb45d43);
  caja(carro,3.83,z,2.49,.12,1.1,hielo);
  for(const d of [-.90,-.45,0,.45,.90])
    caja(carro+d,3.33,z+.538,.07,.75,.054,0x854d41);
  // Travesaño superior en dientes de sierra, reconocible contra el cielo.
  caja(x,9.40,z,11.1,.14,.29,grua);
  for(let i=0;i<8;i++){
    const a=x-5.48+i*1.37;
    viga(a,i%2?9.39:8.51,z,a+1.37,i%2?8.51:9.39,z,.14,grua);
  }
  // Puente de mando en voladizo: grandes ventanales teal, no puntos de luz.
  const cab=x-4.1;
  caja(cab,7.36,z+.21,1.75,1.34,1.04,azul);
  caja(cab,7.51,z+.745,1.49,.69,.04,0x93d9df,true);
  caja(cab,7.49,z+.782,.075,.79,.05,azul);
  caja(cab,8.06,z+.29,2.00,.15,1.20,hielo);
  for(const d of [-.49,0,.49])caja(cab+d,6.85,z+.746,.29,.12,.04,0xffcb74);
}

/** Acceso de urgencias: marquesina, puertas correderas y una señal de pulso,
 * no una cruz de socorro. Nada en el patio delante de la entrada de enemigos. */
export function accesoUrgencias(x:number,z:number,caja:Caja,viga:Viga) {
  const centro=x+2.42, frente=z+1.64, t=0x385863, marfil=0xd6e8df, marca=0x87e6cc;
  const ancho=5.28, borde=frente+1.58;
  caja(centro,2.42,frente+.76,ancho,.36,1.79,t);
  caja(centro,2.62,frente+.76,ancho+.10,.10,1.88,marfil);
  caja(centro,2.40,borde+.09,ancho-.13,.095,.04,marca,true);
  for(const s of [-1,1]) {
    caja(centro+s*2.32,1.14,borde-.16,.19,2.28,.19,t);
    caja(centro+s*2.32,.42,borde-.16,.23,.17,.23,0xffcc75);
    // Vidrio, barra de seguridad y tiradores; dos hojas, no una falsa puerta jugable.
    const puerta=centro+s*.57;
    caja(puerta,1.02,frente+.04,1.08,1.98,.09,0x2d6872);
    caja(puerta,1.33,frente+.10,.91,.94,.04,0x8dbbc0);
    caja(puerta,.86,frente+.14,.97,.075,.04,marca,true);
    caja(centro+s*.14,1.00,frente+.16,.055,.32,.055,marfil);
  }
  // Banda independiente sobre la marquesina: pulso grande, sin texto ni textura.
  const cx=centro-.24,cy=2.98,sz=borde-.04;
  caja(cx,cy,sz,3.35,.67,.16,0x264758);
  const linea=[[ -1.42,0],[-.65,0],[-.40,.11],[-.18,-.15],[.06,.25],[.28,-.10],[.49,0],[1.38,0]] as const;
  for(let n=1;n<linea.length;n++){
    const [xa,ya]=linea[n-1],[xb,yb]=linea[n];
    viga(cx+xa,cy+ya,sz+.10,cx+xb,cy+yb,sz+.10,.083,0xc0ffe2);
  }
}

/** Aguja de guardia: un antiguo marcapasos de sobremesa agrandado a escala
 * urbana. El perfil escalonado y el pulso calado funcionan sin letras/texturas. */
export function agujaDeGuardia(x:number,z:number,caja:Caja,viga:Viga) {
  const borde=0x9bd3c3, tinta=0x264955, luz=0xc9ffe8, ambar=0xffc270;
  const cx=x+2.42, frente=z+.55;
  // Dos contrafuertes escalonados sostienen el monitor por detrás del tejado.
  for(const s of [-1,1]) {
    caja(cx+s*1.12,6.17,frente,.32,1.22,.65,tinta);
    viga(cx+s*2.15,5.68,frente,cx+s*1.18,6.62,frente,.22,borde);
    for(let i=0;i<3;i++)
      caja(cx+s*(2.02+i*.19),7.44-i*.32,frente,1.10-i*.12,.16,.51,i===0?ambar:borde,i===0);
  }
  // Caja de válvulas de hombros biselados. El monitor sobresale lo suficiente
  // para que también se lea como un objeto, no un gráfico pegado a la fachada.
  caja(cx,7.48,frente,3.54,1.52,.68,tinta);
  caja(cx,7.48,frente,3.02,1.98,.65,tinta);
  const perfil=[[-1.79,-.67],[-1.47,-1],[1.47,-1],[1.79,-.67],[1.79,.67],[1.47,1],[-1.47,1],[-1.79,.67],[-1.79,-.67]];
  const dibujo=[[-1.43,0],[-.80,0],[-.47,.24],[-.24,-.36],[.16,.60],[.46,-.20],[.68,0],[1.43,0]];
  for(const [trazo,grueso,color] of [[perfil,.13,borde],[dibujo,.155,luz]] as const) {
    for(let i=1;i<trazo.length;i++)
      viga(cx+trazo[i-1][0],7.48+trazo[i-1][1],frente+.38,
           cx+trazo[i][0],7.48+trazo[i][1],frente+.38,grueso,color,true);
  }
}
