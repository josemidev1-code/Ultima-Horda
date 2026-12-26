/** Miniaturas del equipo. Las siluetas repiten el plato, la campana y
 * las horquillas de los modelos de instrumentos.ts. */
const drawing=(d:string,c:string,b='0 0 124 64')=>
  '<svg viewBox="'+b+'" stroke="#181727" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" fill="'+c+'" aria-hidden="true">'+d+'</svg>';
export const boomBox=drawing(`
  <path d="M25 25 61 4" stroke="#fff1ce"/><circle cx="61" cy="5" r="4" fill="#ef4936" stroke-width="2.5"/>
  <path d="M12 32V16H48V29" stroke="#fff1ce" fill="none" stroke-width="4.5"/>
  <path d="M5 24 65 21 68 59 5 62Z"/>
  <path d="M6 48 66 44 68 59 6 62Z" fill="#ef4936"/>
  <path d="M12 32 30 31 30 39 12 40Z" fill="#181727"/>
  <path d="M14 35 27 34" stroke="#4ce8c3" stroke-width="2"/>
  <path d="M23 32v5" stroke="#fff1ce" stroke-width="2"/>
  <circle cx="12" cy="54" r="1"/><circle cx="22" cy="54" r="1"/>
  <circle cx="48" cy="40" r="14" fill="#4ce8c3"/><circle cx="48" cy="40" r="6" fill="#181727"/>`,'#ffda32','0 0 71 65');
const handle='<path fill="#d8844d" d="M28 34 47 37 39 57 23 55Z"/><path d="M46 50 60 49 63 36" fill="none"/>';
const deck=drawing(handle+`
  <path d="M43 14H83V43H43Z" fill="#46e7d4"/>
  <path d="M1 22 17 20 24 39 5 43Z" fill="#ffc638"/>
  <path d="M15 13 61 16 70 41 16 44Z" fill="#008f9b"/>
  <path d="M83 11H105V42H83Z" fill="#eb6538"/>
  <path d="M96 16 116 11 121 37 99 39Z" fill="#ffda32"/>
  <path d="m108 21 2 10M72 20v17M80 19v18"/>
  <circle cx="40" cy="25" r="22" fill="#ffae35"/>
  <circle cx="40" cy="25" r="15" fill="#202138"/>
  <circle cx="40" cy="25" r="6.8" fill="#85ffef"/>
  <path d="M29 22q4-8 12-8" fill="none" stroke="#fff1ce" stroke-width="2.6"/>`,'#ffda32');
const bass=drawing(handle+`
  <path d="M7 16 54 12 61 43 9 44Z"/>
  <path d="M44 21 71 19 73 38 47 39Z" fill="#fff1ce"/>
  <path d="M13 21H34V34H13Z" fill="#181727"/><path stroke="#4ce8c3" stroke-width="2.5" d="M18 30v-6m6 6v-8m6 8v-4"/>
  <path d="M56 19 95 3 98 57 59 41Z" fill="#ffda32"/>
  <ellipse cx="96" cy="30" rx="20" ry="27"/>
  <ellipse cx="100" cy="30" rx="14" ry="20" fill="#181727"/>
  <ellipse cx="105" cy="30" rx="7" ry="11" fill="#ffda32"/><path d="M65 36 73 38" stroke="#ff6331"/>`,'#f34b32');
const spark=drawing(handle+`
  <path d="M6 20 47 16 54 43 7 41Z" fill="#714fbd"/>
  <path d="M71 28 85 10 110 10V17L94 20 84 32 94 42 110 45V52H85L71 32Z" fill="#ffad3d"/>
  <path d="M29 14 75 13 78 46 30 47Z"/>
  <path d="M35 14V47M48 13V46M62 13V46M74 13V46" stroke="#403286" stroke-width="6"/>
  <path d="M63 15 37 32 51 31 42 43 69 26 55 27Z" fill="#fff1ce" stroke-width="2"/>
  <circle cx="110" cy="12" r="7" fill="#ffb132"/><circle cx="110" cy="50" r="7" fill="#ffb132"/>
  <path d="M111 20 99 33H112L105 42" stroke="#9efffe" fill="none" stroke-width="5"/>`,'#49eaff');
export const gunDrawing=[deck,bass,spark];
