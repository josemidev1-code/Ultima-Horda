// Con Chrome y dist ya generado:
// node herramientas/victoria-ocho.mjs <directorio-de-evidencias-fuera-del-juego>
// La partida avanza en tiempo real. Los ocho perfiles solo usan la interfaz,
// la copia pública de diagnóstico, el teclado y el ratón.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as pausa } from 'node:timers/promises';
import { chromium } from 'playwright';
import { abrirAula } from './aula.mjs';

assert(process.argv[2], 'Indica la carpeta de evidencias.');
const destino = resolve(process.argv[2]);
const rel = relative(fileURLToPath(new URL('../', import.meta.url)), destino);
assert(isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep), 'Guarda el informe fuera del proyecto.');
await mkdir(destino, { recursive: true });

const inicio = Date.now();
const ids = [0, 1, 2, 3, 4, 5, 6, 7];
const nombres = ['Chispa', 'Eco', 'Rayo', 'Luna', 'Turbo', 'Sol', 'Nube', 'Bajo'];
const temas = ['Ritmo turbo', 'Bajo cero', 'Fiebre disco'];
const titulares = [0, 4, 2, 6]; // Norte, este, sur y oeste. El compañero ocupa el puesto siguiente.
const informe = { correcto: false, inicio: new Date().toISOString(), pasos: [], errores: [], ondas: ids.map(() => 0) };
const aula = await abrirAula({ host: '127.0.0.1', port: 0 });
let chrome, semilla, codigo;
const paginas = [];
const grupo = (lista, tarea) => Promise.all(lista.map(tarea));
const todos = tarea => grupo(ids, tarea);
const leer = i => paginas[i].evaluate(() => window.ondaBrava.leer());
const boton = (i, nombre) => paginas[i].locator('[data-do="' + nombre + '"]').first().click();
const tecla = (i, k) => paginas[i].keyboard.press(k);
const foto = (i, paso) => paginas[i].screenshot({ path: join(destino, paso + '-' + nombres[i] + '.png'), timeout: 15_000 });
function anotar(paso, datos = {}) {
  informe.pasos.push({ paso, segundos: (Date.now() - inicio) / 1000, ...datos });
  console.log('✓', paso, JSON.stringify(datos));
}
async function esperar(paso, comprobar, limite = 15_000) {
  const fin = Date.now() + limite;
  do {
    const resultado = await comprobar();
    if (resultado) return resultado;
    await pausa(65);
  } while (Date.now() < fin);
  throw Error('Tiempo agotado en ' + paso);
}
async function verificar(paso, comprobar, limite) {
  return esperar(paso, async () => {
    const vistas = await todos(leer);
    if (!vistas.every(v => v.state && comprobar(v.state, v))) return;
    assert.equal(aula.salas(), 1);
    assert.equal(aula.conexiones(), 8);
    assert.equal(chrome.contexts().length, 8);
    for (const [i, v] of vistas.entries()) {
      if (semilla !== undefined) assert.equal(v.slot, i);
      assert.equal(v.host, v.slot === 0);
      assert.equal(v.code, codigo);
      assert.equal(v.state.mode, 1);
      assert.equal(v.state.seed, semilla ?? vistas[0].state.seed);
      assert.deepEqual(v.state.crew.filter(p => p.online).map(p => p.id), ids);
    }
    return vistas;
  }, limite);
}
async function preparar(i) {
  const contexto = await chrome.newContext({ viewport: { width: 960, height: 540 }, locale: 'es-ES', serviceWorkers: 'block' });
  const pagina = paginas[i] = await contexto.newPage();
  pagina.setDefaultTimeout(25_000);
  const error = (tipo, mensaje) => informe.errores.push([i, tipo, String(mensaje).slice(0, 360)]);
  pagina.on('pageerror', e => error('JS', e.message));
  pagina.on('crash', () => error('Chrome', 'Página bloqueada'));
  pagina.on('console', m => { if (m.type() === 'error') error('Consola', m.text()); });
  pagina.on('response', r => {
    const ruta = new URL(r.url()).pathname;
    if (r.status() >= 400) error(r.status(), ruta);
    if (/\/onda-[^/]+\.js$/.test(ruta)) informe.version = ruta.split('/').pop();
  });
  pagina.on('websocket', ws => {
    if (new URL(ws.url()).host !== new URL(aula.url).host) error('WebSocket', 'Fuera del aula');
    ws.on('socketerror', e => error('WebSocket', e));
  });
  await pagina.goto(aula.url);
  await boton(i, 'audio');
  await boton(i, 'settings');
  await pagina.locator('[data-config=quality]').selectOption('aula');
  await pagina.locator('[data-config=mode]').selectOption('1');
  assert.equal(await pagina.locator('[data-config=sound]').isChecked(), false);
  await boton(i, 'back');
  await boton(i, 'rooms');
  assert.match(await pagina.locator('.intro').innerText(), /Red del aula/i);
}
async function entrar() {
  chrome = await chromium.launch({ channel: 'chrome', headless: true, args: [
    '--mute-audio', '--enable-gpu', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  ] });
  for (let i = 0; i < 8; i += 2) await grupo([i, i + 1], preparar);
  await boton(0, 'host');
  codigo = (await paginas[0].locator('.code').innerText()).trim();
  assert.match(codigo, /^[A-Z2-9]{5}$/);
  await grupo(ids.slice(1), async i => {
    await paginas[i].locator('#roomCode').fill(codigo);
    await paginas[i].locator('#enterRoom button').click();
  });
  const sala = await verificar('sala de ocho', (s, v) => v.screen === 'lobby' && s.crew.filter(p => p.online).length === 8);
  semilla = sala[0].state.seed;
  const perfiles = paginas.slice();
  assert.deepEqual(sala.map(v => v.slot).sort(), ids);
  sala.forEach((v, i) => { paginas[v.slot] = perfiles[i]; });
  anotar('Ocho perfiles en la misma sala', { chrome: chrome.version(), version: informe.version, semilla,
    dificultad: 'Brava', graficos: 'aula', sonido: false, puestos: sala.map(v => v.slot) });
  await foto(0, '00-sala');
  await boton(0, 'launch');
  const inicio = await verificar('inicio', (s, v) => v.screen === 'juego' && s.phase === 'dia' && s.time > .6);
  await paginas[1].mouse.click(480, 270, { button: 'middle' });
  await verificar('marca del invitado', s => s.crew[1].ping > 0);
  if ('coveredBy' in inicio[0].state.crew[1]) {
    await tecla(0, 'v');
    await verificar('cobertura', s => s.crew[1].coveredBy === 0);
    await paginas[1].locator('#pop').filter({ hasText: /Chispa te cubre/i }).waitFor({ timeout: 3_000 });
    await paginas[0].locator('#pop').filter({ hasText: /Cubres a Eco/i }).waitFor({ timeout: 3_000 });
    anotar('Chispa contesta a la petición de Eco y ambos ven la confirmación');
    await foto(1, '01-cobertura');
  }
}

// Soltar la tecla al cruzar el punto de paso en el anfitrión. Así se
// comprueba la posición real aunque un invitado prediga su movimiento.
async function andar(i, eje, meta) {
  const p = (await leer(0)).state.crew[i];
  // El retardo al soltar una tecla puede dejar el personaje un poco más
  // allá del cruce. Recalcular desde su posición antes de cada tramo.
  if (Math.abs(meta - p[eje]) <= .16) return;
  const signo = Math.sign(meta - p[eje]);
  const frente = signo * (eje === 'x' ? Math.sin(p.yaw) : -Math.cos(p.yaw));
  const lado = signo * (eje === 'x' ? Math.cos(p.yaw) : Math.sin(p.yaw));
  const key = Math.abs(frente) > Math.abs(lado) ? (frente > 0 ? 'w' : 's') : (lado > 0 ? 'd' : 'a');
  await paginas[i].keyboard.down(key);
  try {
    await paginas[0].waitForFunction(({ i, eje, meta, signo }) =>
      (window.ondaBrava.leer().state.crew[i][eje] - meta) * signo >= -.08,
    { i, eje, meta, signo }, { timeout: 8_000 });
  } finally { await paginas[i].keyboard.up(key); }
}
async function buscar(i) {
  if (i < 4) {
    await andar(i, 'z', i < 2 ? -4 : 4);
    await andar(i, 'x', [-10.2, 10.2, 10.4, -10.1][i]);
    await andar(i, 'z', [-15.6, -16.8, 15.5, 17][i]);
  } else {
    // Taller y lavandería. Cruzar entre el árbol y la esquina del porche.
    const signo = i === 4 ? 1 : -1;
    await andar(i, 'x', 16.4 * signo);
    await andar(i, 'z', 11.1 * signo);
    await andar(i, 'x', 24.6 * signo);
  }
  await tecla(i, 'e');
}
async function vinilo(ronda) {
  // El primer día seis locutores obtienen pilas en paralelo. Se alterna
  // el pase desde tres casas, con al menos un compañero siempre en la plaza.
  const grupoDeBusca = ronda ? [ronda] : [0, 1, 2, 3, 4, 6];
  const casas = [0, 1, 2, 3, 9, -1, 8];
  const antes = (await leer(0)).state;
  await grupo(grupoDeBusca, buscar);
  const cajas = await verificar('cajas del día ' + (ronda + 1), s => s.track === -1 &&
    s.opened === antes.opened + grupoDeBusca.length &&
    grupoDeBusca.every(i => s.crew[i].vinyl >= 0 && s.crew[i].source === casas[i] && !s.boxes[casas[i]]));
  const disco = cajas[0].state, pista = disco.crew[ronda].vinyl;
  await foto(ronda, (ronda + 1) + 'a-vinilo');
  await tecla(ronda, 'r');
  const pases = await verificar('pase', s => s.score === disco.score + 600 && s.track === pista &&
    s.playlist.length === ronda + 1 && s.playedHomes[ronda] === casas[ronda] &&
    s.crew[ronda].passes === disco.crew[ronda].passes + 1 && s.crew.every(p => p.vinyl === -1));
  const pase = pases[0].state;
  const recibe = pase.crew.find(p => p.id !== ronda && p.passes > disco.crew[p.id].passes);
  assert(recibe);
  await grupo(grupoDeBusca.filter(i => i !== ronda), i => tecla(i, 'r'));
  await verificar('vuelta a la plaza', s => s.crew.every(p => Math.hypot(p.x, p.z) < 6.5));
  await esperar('título en los ocho HUD', async () => {
    const rotulos = await todos(i => paginas[i].locator('#record span').innerText());
    return rotulos.every(t => t === temas[pista]);
  });
  await paginas[recibe.id].locator('#pop').filter({ hasText: /Pase.*600/i }).waitFor({ timeout: 3_000 });
  const mensaje = await paginas[recibe.id].locator('#pop').innerText();
  assert(mensaje.includes(nombres[ronda]) && mensaje.includes(nombres[recibe.id]));
  anotar('Pase del día ' + (ronda + 1), { entrega: nombres[ronda], recibe: nombres[recibe.id], mensaje,
    casa: casas[ronda], tema: temas[pista], cajas: pase.opened, puntos: pase.score, pilas: pase.spare });
  await foto(recibe.id, (ronda + 1) + 'b-pase');
}
async function construir(ronda) {
  // Se instala un altavoz en cada calle. En los días siguientes se
  // mejora primero el eje norte-sur y después el este-oeste.
  const calles = [[0, 1, 2, 3], [0, 2], [1, 3]][ronda];
  const antes = (await leer(0)).state;
  const coste = calles.length * (ronda ? 5 : 4);
  assert(antes.spare >= coste);
  await grupo(calles, async c => {
    const i = titulares[c];
    for (let k = antes.crew[i].kit; k < 2; k++) await tecla(i, 't');
    await andar(i, c % 2 ? 'x' : 'z', [-7.3, 7.3, 7.3, -7.3][c]);
    await tecla(i, 'e');
  });
  await verificar('altavoces', s => s.spare === antes.spare - coste && calles.every(c => {
    const f = s.fields[c];
    return f.kind === 2 && f.owner === titulares[c] && f.level === (ronda ? 2 : 1);
  }));
  await grupo(calles, c => andar(titulares[c], c % 2 ? 'x' : 'z', [-4.3, 4.3, 4.3, -4.3][c]));
}
async function repartirArmas(invertir) {
  const armas = invertir ? [2, 0, 1, 0, 2, 0, 1, 0] : [0, 2, 0, 1, 0, 2, 0, 1];
  await todos(i => tecla(i, String(armas[i] + 1)));
  await verificar('tres armas en juego', s => s.crew.every(p => p.weapon === armas[p.id]));
}
async function prepararNoche(ronda) {
  await vinilo(ronda);
  await construir(ronda);
  await repartirArmas(ronda > 0);
  await grupo(ids.slice(1), i => tecla(i, 'Enter'));
  const espera = await verificar('siete listos', s => s.phase === 'dia' && !s.crew[0].ready && s.crew.slice(1).every(p => p.ready));
  const previo = espera[0].state;
  assert(previo.left > 0);
  assert.equal(previo.lanes.length, 4);
  anotar('Defensa preparada para la noche ' + (ronda + 1), { calles: previo.lanes,
    niveles: previo.fields.slice(0, 4).map(f => f.level), pilas: previo.spare, armas: previo.crew.map(p => p.weapon) });
  await tecla(0, 'Enter');
  await verificar('inicio de noche', (s, v) => s.phase === 'noche' && v.screen === 'juego');
  return previo;
}
async function estrella(s) {
  const calle = s.starPad - 4, base = titulares[calle];
  const i = s.crew[base].weapon === 0 ? base + 1 : base;
  await foto(i, (s.round + 1) + 'd-estrella');
  await paginas[i].keyboard.down('w');
  try {
    await esperar('pisar la estrella', async () => (await leer(0)).state.stars === s.stars + 1, 7_000);
  } finally { await paginas[i].keyboard.up('w'); }
  await verificar('bis compartido', q => q.stars === s.stars + 1 && q.bis > 0, 2_500);
  await tecla(i, 'r');
  await verificar('regreso del apoyo', q => q.crew[i].returned > 0 && Math.hypot(q.crew[i].x, q.crew[i].z) < 6.5);
  anotar('Estrella y regreso a la radio', { noche: s.round + 1, calle, recoge: nombres[i], estrellas: s.stars + 1 });
  await foto(i, (s.round + 1) + 'e-bis');
}
async function defender(ronda, previo) {
  const limite = Date.now() + 210_000;
  let ultimo = -5, musica = false, rey = false, relevo = false;
  try {
    await todos(i => paginas[i].keyboard.down('f'));
    while (Date.now() < limite) {
      const s = (await leer(0)).state;
      if (s.phase !== 'noche') break;
      if (!musica && s.playing > 0) {
        const vistas = await verificar('canción y disparos de los ocho', q => q.track === previo.track &&
          q.playing > 0 && q.crew.every(p => p.shoots > previo.crew[p.id].shoots && p.weapon === previo.crew[p.id].weapon));
        const metricas = vistas.map(({ slot, fps, triangles, calls, w, h }) => ({ slot, fps, triangles, calls, w, h }));
        assert(metricas.every(m => m.fps > 0 && m.triangles > 0 && m.calls > 0 && m.w === 960 && m.h === 540));
        assert((await todos(i => paginas[i].evaluate(() => !document.hidden))).every(Boolean));
        anotar('Canción y disparos en las ocho pantallas', { noche: ronda + 1, metricas });
        const calle = vistas[0].state.mobs[0]?.lane ?? 0;
        await foto(titulares[calle] + ronda % 2, (ronda + 1) + 'c-defensa');
        musica = true;
      }
      if (s.starPad >= 4) {
        await estrella(s);
        continue;
      }
      // El lanzadiscos alcanza toda la calle. Cada pareja se turna a
      // distancia para que los ocho participen también en las expulsiones.
      if (ronda === 2 && !relevo && s.kills - previo.kills >= (s.pending + s.spawned) / 3) {
        await repartirArmas(false);
        relevo = true;
        anotar('Las cuatro parejas intercambian armas', { expulsados: s.crew.map(p => p.kills) });
      }
      if (!rey && s.mobs.some(m => m.type === 3)) {
        rey = true;
        const jefe = s.mobs.find(m => m.type === 3);
        anotar('Aparece el Rey del Ruido', { calle: jefe.lane, vida: jefe.max });
        await foto(titulares[jefe.lane], '3f-rey');
      }
      // Alternar las ondas. Reservar carga para interrumpir el acorde
      // en cuanto el rey lo inicie. No se toca el reloj de simulación.
      const guardar = ronda === 2 && s.pending <= 18 && !s.breaks;
      if (s.noise > 0 || (!guardar && s.era - ultimo > 2.7 && s.mobs.length >= 3)) {
        const listos = ids.filter(i => s.crew[i].power === 100);
        const i = listos.sort((a, b) => informe.ondas[a] - informe.ondas[b])[0];
        if (i !== undefined) {
          await tecla(i, 'q');
          const pulso = await esperar('onda de ' + nombres[i], async () => {
            const q = (await leer(0)).state;
            return (q.phase !== 'noche' || q.crew[i].power < 90 || !q.mobs.length) && q;
          }, 2_000);
          if (pulso.crew[i].power < 90) informe.ondas[i]++;
          ultimo = s.era;
        }
      }
      await pausa(65);
    }
  } finally { await todos(i => paginas[i].keyboard.up('f')); }
  const vistas = await verificar('fin de noche ' + (ronda + 1), (s, v) => ['perk', 'end'].includes(v.screen) && s.phase !== 'noche');
  const fin = vistas[0].state;
  assert.equal(fin.phase, ronda < 2 ? 'mejora' : 'victoria');
  assert.equal(fin.waves, ronda + 1);
  assert(musica);
  if (ronda === 2) assert(rey && relevo);
  if ('stars' in fin) assert.equal(fin.stars, ronda + 1);
  anotar('Noche ' + (ronda + 1) + ' superada', { segundosDeJuego: +(fin.time - previo.time).toFixed(2),
    puntos: fin.score, vida: fin.hp, expulsados: fin.kills, cortes: fin.breaks, estrellas: fin.stars,
    ondasAcumuladas: informe.ondas.slice(), disparos: fin.crew.map(p => p.shoots - previo.crew[p.id].shoots),
    expulsadosPorPuesto: fin.crew.map(p => p.kills - previo.crew[p.id].kills) });
}
async function mejorar(ronda) {
  const antes = (await leer(0)).state;
  const opciones = ids.map(i => ronda ? (i % 2 ? 1 : 2) : (i % 2 ? 0 : 1));
  const votar = i => tecla(i, String(opciones[i] + 1));
  await grupo(ids.slice(1), votar);
  await verificar('siete elecciones', s => s.phase === 'mejora' && s.crew[0].choice === -1 &&
    s.crew.slice(1).every(p => p.choice === opciones[p.id]));
  await foto(0, (ronda + 1) + 'f-mejoras');
  await votar(0);
  const dia = await verificar('mejoras del equipo', (s, v) => v.screen === 'juego' && s.phase === 'dia' && s.round === ronda + 1 &&
    s.crew.every(p => p.upgrades.every((n, k) => n === antes.crew[p.id].upgrades[k] + Number(k === opciones[p.id]))));
  anotar('Ocho mejoras aplicadas', { dia: ronda + 2, mejoras: dia[0].state.crew.map(p => p.upgrades) });
}
async function resultado() {
  const vistas = await verificar('victoria', (s, v) => s.phase === 'victoria' && v.screen === 'end');
  const resumen = ({ state: s }) => ({
    fase: s.phase, noches: s.waves, puntos: s.score, vida: s.hp, expulsados: s.kills, estrellas: s.stars,
    equipo: s.duos, racha: s.best, cortes: s.breaks, temas: s.playlist, casas: s.playedHomes,
    jugadores: s.crew.map(({ id, loot, passes, helps, shoots, kills, upgrades }) => ({ id, loot, passes, helps, shoots, kills, upgrades })),
  });
  const marcadores = vistas.map(resumen), final = marcadores[0];
  for (const m of marcadores) assert.deepEqual(m, final);
  assert.deepEqual(final.casas, [0, 1, 2]);
  assert.equal(new Set(final.temas).size, 3);
  assert.equal(final.jugadores.reduce((n, p) => n + p.passes, 0), 6);
  assert.equal(final.jugadores.reduce((n, p) => n + p.kills, 0), final.expulsados);
  assert(final.jugadores.every(p => p.kills > 0 && p.shoots > 0 && p.upgrades.reduce((n, k) => n + k, 0) === 2));
  await pausa(360);
  const paneles = await todos(async i => {
    const panel = paginas[i].locator('.results');
    const texto = await panel.locator('h2, .intro, .finalScore, .membersEnd, .xp').allInnerTexts();
    const puntos = Number((await panel.locator('.finalScore').innerText()).replace(/\D/g, ''));
    assert.equal(puntos, final.puntos);
    assert.match(texto.join(' '), /3\/3 noches/);
    if (final.estrellas) assert.equal((await panel.locator('.goldStars').innerText()).trim(), final.estrellas + '/3');
    assert.match(await panel.locator('.crewTitle').innerText(), /3 pases de equipo/i);
    assert.deepEqual(await panel.locator('.membersEnd > div > b').allInnerTexts(), nombres);
    const apoyos = (await panel.locator('.membersEnd span[title=Apoyos]').allTextContents()).map(Number);
    assert.deepEqual(apoyos, final.jugadores.map(p => p.helps));
    assert(apoyos.some(n => n > 0),'Falta una asistencia en el marcador de equipo.');
    assert.equal(await panel.locator('[data-do=retry]').count(), Number(i === 0));
    await foto(i, '4-victoria');
    return { puesto: i, puntos, texto };
  });
  for (const p of paneles) assert.deepEqual(p.texto, paneles[0].texto);
  informe.resultado = { ...final, segundosDeJuego: +vistas[0].state.time.toFixed(2), paneles };
  anotar('Ocho marcadores idénticos', { puntos: paneles.map(p => p.puntos), expulsados: final.expulsados, estrellas: final.estrellas });
}
try {
  await entrar();
  for (let ronda = 0; ronda < 3; ronda++) {
    await defender(ronda, await prepararNoche(ronda));
    if (ronda < 2) await mejorar(ronda);
  }
  await resultado();
  await todos(i => boton(i, 'quit'));
  await esperar('cierre de la sala', () => !aula.salas() && !aula.conexiones());
  assert.deepEqual(informe.errores, []);
  informe.correcto = true;
} catch (e) {
  informe.fallo = e.stack;
  process.exitCode = 1;
  console.error(e);
  informe.ultimoEstado = await todos(async i => {
    if (!paginas[i] || paginas[i].isClosed()) return;
    const v = await leer(i).catch(() => null);
    await foto(i, 'fallo').catch(() => {});
    return v && { pantalla: v.screen, estado: v.state };
  });
} finally {
  try { await chrome?.close(); } finally { await aula.cerrar(); }
  informe.segundos = (Date.now() - inicio) / 1000;
  informe.cierre = { salas: aula.salas(), conexiones: aula.conexiones() };
  await writeFile(join(destino, 'informe.json'), JSON.stringify(informe, null, 2) + '\n');
  console.log('Fin', { correcto: informe.correcto, segundos: informe.segundos, ...informe.cierre });
}

