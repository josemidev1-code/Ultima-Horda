/** Letras, pegatina de Púa y dibujos de la emisora. Coordenadas propias,
 * tintas planas. No hacen falta imágenes, filtros ni peticiones en red. */
const ink='#181727',bone='#fff3d4',sun='#ffda32',red='#f34b32',mint='#4ce8c3';
const burst='M0-19 4-5 18 0 4 4 0 19-4 4-19 0-5-5Z';
const shine=(x:number,y:number,n=1,c=bone)=>'<path d="'+burst+'" fill="'+c+'" transform="translate('+x+' '+y+') scale('+n+')"/>';
const spines=(tint:string)=>'<path fill="'+tint+'" d="M-11-2-49-33-46-11ZM-3-15-23-50-10-49ZM-15 5-43-4-31 13Z"/>';
/** El disco que lleva auriculares. El canal izquierdo tiene una tirita. */
export function pua(){
  return `<g stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">
    <g transform="rotate(12)">
      <path d="M-65 4Q-75-73-4-76T65-6L52 7Q56-60 1-59T-52 8Z" fill="${mint}" stroke-width="8"/>
      <path d="M-38-58Q-10-80 25-63" stroke="${bone}" fill="none" stroke-width="4"/>
      <circle r="58" fill="${ink}" stroke="${ink}" stroke-width="6"/>
      <path d="M-45-14A47 47 0 0 1 36-32M44 21A49 49 0 0 1-42 26M30 33A44 44 0 0 1-13 42"
        fill="none" stroke="#76678e" stroke-width="3"/>
      <path d="M-54-12l21-2 5-9-18-8ZM49 24 31 16 24 25 40 37Z" stroke="none" fill="#9283ac"/>
      <ellipse cx="0" cy="0" rx="39" ry="38" fill="${sun}" stroke-width="5"/>
      <path d="M-36 7Q-34 34-4 36T32 14Q16 32-5 29T-36 7" stroke="none" fill="#ff9139"/>
      <g fill="${ink}" stroke-width="2">
        <ellipse cx="-15" cy="-10" rx="5.2" ry="10" transform="rotate(8 -15 -10)"/>
        <ellipse cx="12" cy="-10" rx="5.2" ry="10" transform="rotate(8 12 -10)"/>
      </g>
      <path d="M-24 4Q-4 12 23 0 17 24 2 25T-24 4Z" fill="${ink}" stroke-width="3"/>
      <path d="M-16 7Q0 10 18 4L15 10Q-3 15-12 11Z" fill="${bone}" stroke="none"/>
      <path d="M-9 20Q-2 13 9 19L6 22Q1 26-9 20Z" stroke="none" fill="${red}"/>
      <path d="m-26 7 3-7M21-3l5 4" fill="none" stroke-width="3.3"/>
      <g fill="${mint}" stroke-width="7">
        <rect x="-72" y="-19" width="25" height="49" rx="9" transform="rotate(-9 -60 5)"/>
        <rect x="47" y="-20" width="25" height="49" rx="9" transform="rotate(8 60 5)"/>
      </g>
      <path d="M-65-6-62 13M60-10 57 9" stroke="${bone}" stroke-width="4"/>
      <path d="M60 26Q57 54 28 54L26 48Q50 49 54 25Z" fill="${ink}" stroke-width="3"/>
      <rect x="14" y="42" width="24" height="15" rx="7" stroke-width="4" fill="${red}" transform="rotate(-12 25 49)"/>
    </g>
  </g>`;
}
const top=[
  'M55 0C11 1-3 31-4 75S11 144 54 144 112 112 112 66 97-1 55 0ZM54 35Q69 33 68 69T53 109Q38 110 40 71T54 35Z',
  'M116 6 153 1 187 68 184 0 220-4 218 137 181 142 154 86 155 140 116 142Z',
  'M224 4Q265-2 286 3 332 10 332 66 334 120 291 136 269 143 224 140ZM264 37 265 106Q289 104 289 68 289 38 264 37Z',
  'M315 140 359 1 416 6 448 141 405 141 401 118 364 119 358 143ZM373 87 397 86 387 36Z'
];
const bottom=[
  'M1 3Q44-4 73 1C112 7 113 55 87 65 124 78 109 127 85 136Q56 148-5 142ZM41 29 40 55Q64 56 64 42T41 29ZM39 83 39 111Q66 113 66 96T39 83Z',
  'M111 2Q156-1 176 3C228 11 225 71 195 80L223 133 178 145 156 94 152 94 152 143 111 143ZM153 33 153 64Q178 63 178 46T153 33Z',
  'M209 142 253 1 309 5 338 143 295 142 292 118 257 119 251 144ZM266 86 288 86 279 39Z',
  'M309 5 356-3 371 89 397 1 440 6 391 144 349 144Z',
  'M407 143 459 3 515 0 544 144 498 143 494 119 461 119 454 143ZM470 88 491 86 486 35Z'
];
function letters(paths:string[],x:number,y:number,fill:string,shade:string){
  const pathsD=paths.map(d=>'<path d="'+d+'"/>').join('');
  const layer=(shift:number,face:string,edge:string,width:number)=>'<g transform="translate(0 '+shift+')" stroke="'+edge+'" stroke-width="'+width+'" fill="'+face+'">'+pathsD+'</g>';
  return '<g transform="translate('+x+' '+y+') skewX(-6)" fill-rule="evenodd" stroke-linejoin="round">'+
    layer(17,ink,ink,25)+layer(16,red,ink,6)+layer(7,shade,ink,5)+layer(0,fill,ink,3.8)+'</g>';
}
export function emblem(){
  return `<svg class="titleArt" viewBox="0 0 630 358" aria-hidden="true">
    <path d="M105 88 555 70 514 247 103 285Z" fill="${ink}"/>
    <g transform="translate(544 94) rotate(3) scale(1.04)">${pua()}</g>
    <g transform="translate(75 88) rotate(9)">${spines(sun)}</g>
    ${letters(top,82,33,bone,'#f3bf80')}
    ${letters(bottom,46,177,sun,'#ff912a')}
    <g fill="none" stroke-linecap="square" stroke="${bone}" stroke-width="5">
      <path d="m54 191 21-1M290 195l-8 26m169-28-9 22M523 188l18-1"/>
    </g>
    <g fill="${ink}"><path d="m370 32-24 4 23 2-36 5 52-3Zm-236 145-32 10 31-4-15 5 27-4Zm394 136-9-7 12 3 5-2 8 7Z"/></g>
    <path d="m580 174 32-28-5 26-18 9 25 2-23 13Z" fill="${mint}" stroke="${ink}" stroke-width="3"/>
    ${shine(198,27,1.05)}${shine(564,231,1.11)}${shine(50,278,.75)}
    <path d="M62 352Q230 339 550 351L405 347 520 352 451 356 229 351 186 354 201 351Z" fill="${red}"/>
  </svg>`;
}
