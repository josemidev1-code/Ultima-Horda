/** Dibujos de la guía de bolsillo y los sencillos de mejora.
 * Trazos gruesos para que las tres acciones se distingan a 70 px. */
import { pua } from './grafica';

const ink='#181727',paper='#fff1ce',mint='#4ce8c3',yellow='#ffda32',red='#f34b32';
const line=(d:string,c=ink,w=4)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
const flat=(d:string,c=ink,w=0)=>'<path d="'+d+'" fill="'+c+'" stroke-width="'+w+'"/>';
const spot=(x:number,y:number,r:number,c=ink,w=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke-width="'+w+'"/>';
const group=(tf:string,g:string)=>'<g transform="'+tf+'">'+g+'</g>';
const drawing=(box:string,art:string)=>'<svg viewBox="'+box+'" fill="none" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+art+'</svg>';
const star=(x:number,y:number,c=yellow,n=1)=>group('translate('+x+' '+y+') scale('+n+')',flat('M0-15 3-4 14 0 3 3 0 15-3 4-14 0-3-3Z',c,2.4));
const lines=(x:number,y:number,deg:number,c=red)=>group('translate('+x+' '+y+') rotate('+deg+')',
  flat('M0 0-28-27-33-15ZM7-7 2-38-10-37ZM-5 8-29 3-24 13Z',c));
const disc=(c:string)=>spot(0,0,33,ink,3)+line('M-28-2Q-22-29 3-28M-23-4Q-20-20-4-22M28 0Q24 27 0 28M23 5Q17 22 1 23','#817a9c',2)+
  flat('M10-14 19-25 28-14 15-8ZM-12 11-27 15-19 25-8 15Z','#595573')+spot(0,0,15,c)+spot(0,0,4);
const shadow='<ellipse cx="93" cy="106" rx="66" ry="7" stroke-width="0" fill="'+ink+'"/>';
const chest=shadow+lines(49,44,0)+lines(140,46,87,ink)+group('rotate(-5 98 67)',
  flat('M41 67 34 31 130 29 147 40 144 73 127 89Z',yellow,6)+flat('M46 41 125 40 129 62 47 67Z',ink)+
  group('translate(98 43) rotate(9)',disc(red))+
  flat('M37 68 59 58 147 61 125 74Z',mint,4)+flat('M38 68 124 72 146 60 146 98 125 107 41 102Z',red,6)+
  flat('M123 72 146 60 146 97 123 107Z','#9a374a',4)+line('M47 84 120 86 138 77',ink,4)+
  flat('M52 72 63 72 64 102 53 102ZM102 72 113 72 115 105 102 105Z',yellow,3)+
  flat('M75 76 94 77 94 94 75 94Z',yellow,4)+line('M85 84v4M39 32h22M55 77v6',paper,3))+
  star(61,23,mint,.88)+star(147,19,yellow,.7);
const spring=shadow+flat('M32 87 90 75 155 82 158 94 99 109 33 100Z',mint,5)+
  flat('M32 87 89 72 155 82 97 96Z',yellow,5)+flat('M54 90 65 93 86 75 79 74ZM85 94 98 95 118 78 109 77ZM115 91 127 88 140 81 130 80Z')+
  group('rotate(-10 94 60)',line('M67 87 116 74 66 66 116 55 69 44',ink,13)+line('M67 87 116 74 66 66 116 55 69 44',paper,5)+
    flat('M43 32 93 22 143 31 142 47 95 59 43 50Z',red,6)+flat('M43 32 93 20 143 31 95 43Z',yellow,5)+
    line('M53 45 87 51',paper,3))+lines(39,53,-16,ink)+lines(145,39,110)+star(118,17,mint,.81)+
  line('M45 73Q20 57 43 18M33 18l12-5-3 16',red,4);
const radio=shadow+lines(41,57,-4)+lines(146,47,85)+group('rotate(5 94 65)',
  line('M66 51 115 5',ink,6)+spot(115,6,6,red,4)+line('M57 47V29H129V42',ink,7)+
  flat('M34 45 146 41 152 98 36 105Z',yellow,6)+flat('M38 88 147 84 152 98 36 105Z',red,4)+
  spot(119,74,25,ink,2)+spot(119,74,18,mint)+spot(119,74,10)+
  flat('M47 53 88 51 88 67 48 69Z',ink,3)+line('M54 61h5m5 0h5m5 0h6M61 79h18',mint,4)+line('M76 55v10',red,3)+
  spot(49,80,5)+line('M47 94h5m8-1h5m8 0h6',paper,4))+
  flat('M132 13 153 8 155 28 149 29 147 15 137 19 139 33 134 34Z',ink)+spot(131,33,7)+spot(148,29,6)+
  star(36,12,yellow,.72);
export const guideImage=(k:string)=>drawing('0 0 186 118',k==='chest'?chest:k==='spring'?spring:radio);
export const sticker=()=>drawing('-81 -84 164 161',pua());

/** Carcasa de casete en el menú de pausa. */
export function cassette(){
  const reel=(x:number)=>group('translate('+x+' 43)',spot(0,0,16,ink)+spot(0,0,10,paper)+
    Array.from({length:6},(_,i)=>group('rotate('+i*60+')',flat('M-2-12H2V-6H-2Z'))).join(''));
  return drawing('0 0 155 97',group('rotate(-4 78 50)',
    flat('M9 10 144 9 147 85 10 86Z',mint,6)+flat('M19 18 135 17 136 63 18 65Z',paper,4)+
    flat('M20 24 134 22 135 39 20 45Z',yellow)+flat('M21 45 134 38 134 44 20 54Z',red)+
    line('M44 43H109',ink,27)+line('M70 43H84',red,10)+reel(45)+reel(109)+
    flat('M35 85 42 70 115 69 120 85Z',mint,4)+spot(54,77,3)+spot(103,77,3)+
    spot(17,78,2.5)+spot(139,77,2.5)+spot(15,15,2)+spot(139,15,2)));
}
const gear=(i:number)=>[
  group('translate(77 53) rotate(12) scale(1.3)',disc(yellow))+
    group('translate(42 69) rotate(-17) scale(1.15)',disc(mint))+star(103,29,paper,.78)+star(19,96,yellow,.84),
  group('rotate(12 60 60)',spot(60,60,44,ink,3)+spot(60,60,34,red,4)+spot(60,60,24,ink)+
    flat('M54 4 25 68H51L43 115 96 45 68 49 85 7Z',yellow,5)+line('M59 16 42 51',paper,4)+star(99,80,paper,.71)),
  group('rotate(-8 60 60)',spot(60,60,47,ink,4)+spot(60,60,39,mint)+spot(60,60,29)+
    Array.from({length:10},(_,i)=>group('rotate('+i*23+' 60 60)',line('M23 71 30 68',i>6?red:paper,4))).join('')+
    flat('M43 74 97 29 60 83Z',yellow,4)+spot(54,72,8,red,4)+line('M39 92h36',ink,6)+star(9,43,paper,.74))
][i];
export const sleeve=(i:number)=>drawing('0 0 120 120',gear(i));
/** Dos antenas enfrentadas o una banda de discos en concierto. */
export function band(duo:boolean){
  if(duo)return drawing('0 0 210 106',group('translate(59 53) rotate(-13) scale(.63)',pua())+
    group('translate(150 56) scale(-.58 .58) rotate(-13)',pua())+star(107,16,paper,.8)+star(104,81,red,.65));
  return drawing('0 0 210 106',
    group('translate(33 55) rotate(-26) scale(.91)',disc(paper))+
    group('translate(175 51) rotate(24) scale(.93)',disc(red))+
    group('translate(65 68) rotate(12) scale(1.04)',disc(mint))+
    group('translate(144 63) rotate(-8)',disc(yellow))+
    group('translate(105 55) rotate(-13) scale(.65)',pua())+star(159,12,paper,.8)+star(42,19,paper,.7));
}
