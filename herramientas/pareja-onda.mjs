// Con dist ya generado y Chrome instalado:
// node herramientas/pareja-onda.mjs <directorio-de-evidencias-fuera-del-juego>
// La partida avanza en tiempo real. El único acceso al juego por JS es leer su copia de diagnóstico.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as pausa } from 'node:timers/promises';
import { chromium } from 'playwright';
import { abrirAula } from './aula.mjs';

assert(process.argv[2], 'Indica un directorio para el informe y las capturas.');
const destino = resolve(process.argv[2]);
const rel = relative(fileURLToPath(new URL('../', import.meta.url)), destino);
assert(isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep), 'Guarda las evidencias fuera del juego.');
await mkdir(destino, { recursive: true });

const inicio = Date.now();
const informe = { correcto: false, inicio: new Date().toISOString(), pasos: [], errores: [], ondas: [0, 0] };
const ids = [0, 1], nombres = ['Chispa', 'Eco'], temas = ['Ritmo turbo', 'Bajo cero', 'Fiebre disco'];
const pantallas = [], pulsadas = [new Set(), new Set()];
const aula = await abrirAula({ port: 0 });
let chrome, semilla, codigo;
const ambos = f => Promise.all(ids.map(f));
const leer = i => pantallas[i].evaluate(() => window.ondaBrava.leer());
const boton = (i, nombre) => pantallas[i].locator('[data-do="' + nombre + '"]').first().click();
const tecla = (i, key) => pantallas[i].keyboard.press(key);
const foto = (i, nombre) => pantallas[i].screenshot({
  path: join(destino, nombre + '-' + nombres[i] + '.png'), timeout: 15_000,
});
function anotar(paso, datos = {}) {
  informe.pasos.push({ paso, segundos: (Date.now() - inicio) / 1000, ...datos });
  console.log('✓', paso, JSON.stringify(datos));
}
async function esperar(nombre, prueba, limite = 20_000) {
  const fin = Date.now() + limite;
  do {
    const valor = await prueba();
    if (valor) return valor;
    await pausa(55);
  } while (Date.now() < fin);
  throw Error('Tiempo agotado en ' + nombre);
}
function equipo(vistas) {
  assert.equal(aula.salas(), 1);
  assert.equal(aula.conexiones(), 2);
  for (const i of ids) {
    const v = vistas[i];
    assert.equal(v.code, codigo);
    assert.equal(v.slot, i);
    assert.equal(v.host, i === 0);
    assert.equal(v.state.seed, semilla);
    assert.equal(v.state.mode, 1);
    assert.deepEqual(v.state.crew.map(p => p.online), [true, true]);
  }
}
async function verificar(nombre, prueba, limite) {
  return esperar(nombre, async () => {
    const vistas = await ambos(leer);
    if (!vistas.every(v => v.state && prueba(v.state, v))) return;
    if (semilla !== undefined) equipo(vistas);
    return vistas[0].state;
  }, limite);
}
async function mantener(i, teclas) {
  const teclado = pantallas[i].keyboard, actual = pulsadas[i];
  for (const k of actual) if (!teclas.includes(k)) {
    await teclado.up(k);
    actual.delete(k);
  }
  for (const k of teclas) if (!actual.has(k)) {
    await teclado.down(k);
    actual.add(k);
  }
}
async function preparar(i) {
  const contexto = await chrome.newContext({ viewport: { width: 1100, height: 650 }, locale: 'es-ES', serviceWorkers: 'block' });
  const pagina = pantallas[i] = await contexto.newPage();
  pagina.setDefaultTimeout(30_000);
  const error = (tipo, mensaje) => informe.errores.push([i, tipo, String(mensaje).slice(0, 300)]);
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
  await boton(i, 'settings');
  await pagina.locator('[data-config=quality]').selectOption('aula');
  await pagina.locator('[data-config=mode]').selectOption('1');
  await boton(i, 'back');
  await boton(i, 'rooms');
  assert.match(await pagina.locator('.intro').innerText(), /Red del aula/i);
}
async function entrar() {
  chrome = await chromium.launch({ channel: 'chrome', headless: true, args: [
    '--mute-audio', '--enable-gpu', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  ] });
  await ambos(preparar);
  assert.equal(chrome.contexts().length, 2);
  await boton(0, 'duo');
  codigo = (await pantallas[0].locator('.code').innerText()).trim();
  assert.match(codigo, /^[A-Z2-9]{5}$/);
  await pantallas[1].locator('#roomCode').fill(codigo);
  await pantallas[1].locator('#enterRoom button').click();
  const sala = await verificar('sala de dos', (s, v) => v.screen === 'lobby' && s.crew.length === 2 && s.crew.every(p => p.online));
  semilla = sala.seed;
  equipo(await ambos(leer));
  anotar('Dos perfiles unidos por WebSocket', { chrome: chrome.version(), semilla, dificultad: 'Brava', graficos: 'aula' });
  await foto(0, '00-sala');
  await boton(0, 'launch');
  await verificar('inicio', (s, v) => v.screen === 'juego' && s.phase === 'dia' && s.time > .6);
  // El clic central del invitado señala a su compañero el primer recorrido.
  await pantallas[1].mouse.click(550, 325, { button: 'middle' });
  await verificar('marca del invitado', s => s.crew[1].ping > 0);
}

// Seguimos los puntos de paso con WASD según la orientación de la cámara.
// Se comprueba la posición en el anfitrión para no confundir predicción con llegada.
const direcciones = ['w', 'wd', 'd', 'ds', 's', 'sa', 'a', 'aw'];
const angulo = (p, q) => Math.atan2(q.x - p.x, p.z - q.z) - p.yaw;
const distancia = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
async function orientar(i, rumbo) {
  const fin = Date.now() + 8_000;
  try {
    while (Date.now() < fin) {
      const d = rumbo - (await leer(i)).state.crew[i].yaw;
      const giro = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(giro) < .065) return;
      await mantener(i, [giro > 0 ? 'ArrowRight' : 'ArrowLeft']);
      await pausa(10);
    }
    throw Error('No se pudo orientar a ' + nombres[i]);
  } finally { await mantener(i, []); }
}
async function ir(i, x, z) {
  const meta = { x, z }, fin = Date.now() + 20_000;
  try {
    while (Date.now() < fin) {
      const paso = (await leer(0)).state;
      assert.equal(paso.phase, 'dia');
      const p = paso.crew[i];
      if (distancia(p, meta) < .41) {
        await mantener(i, []);
        await pausa(180);
        if (distancia((await leer(0)).state.crew[i], meta) < .69) return;
      } else {
        const rumbo = (Math.round(angulo(p, meta) * 4 / Math.PI) + 8) % 8;
        await mantener(i, [...direcciones[rumbo]]);
        await pausa(30);
      }
    }
    throw Error(nombres[i] + ' no llegó a ' + x + ', ' + z);
  } finally { await mantener(i, []); }
}

async function cancion(ronda) {
  // Se alternan los envíos. El otro locutor recibe el pase dentro de la plaza.
  const i = ronda % 2, casa = [0, 1, 3][ronda];
  // Cruzamos por dentro de la fila de farolas de la plaza antes de ir a la puerta.
  await orientar(i, ronda === 2 ? Math.PI : 0);
  const ruta = [
    [[-.92, -4], [-10.2, -4], [-10.2, -10], [-10.2, -15.6]],
    [[.92, -4], [10.2, -4], [10.2, -10], [10.2, -16.8]],
    [[-3.85, -4], [-3.85, 4], [-10.1, 4], [-10.1, 10], [-10.1, 17]],
  ][ronda];
  for (const [x, z] of ruta) await ir(i, x, z);
  await tecla(i, 'e');
  const disco = await verificar('vinilo de la casa ' + casa, s =>
    s.boxes[casa] === 0 && s.crew[i].vinyl >= 0 && s.crew[i].source === casa && s.track < 0);
  const pista = disco.crew[i].vinyl;
  const receptor = disco.crew[1 - i];
  assert(Math.hypot(receptor.x, receptor.z) < 6.5);
  await foto(i, (ronda + 1) + 'a-vinilo');
  await tecla(i, 'r');
  const pase = await verificar('pase de ' + nombres[i], s =>
    s.playlist.length === ronda + 1 && s.playlist[ronda] === pista && s.playedHomes[ronda] === casa &&
    s.track === pista && s.score === disco.score + 600 && s.crew.every(p => p.passes === ronda + 1 && p.vinyl === -1));
  assert.equal(new Set(pase.playlist).size, ronda + 1);
  // El mensaje de red puede llegar justo antes del siguiente fotograma del HUD.
  await esperar('título del disco en ambos HUD', async () => {
    const rotulos = await ambos(j => pantallas[j].locator('#record span').innerText());
    return rotulos.every(titulo => titulo === temas[pista]);
  });
  anotar('Pase del día ' + (ronda + 1), { entrega: nombres[i], casa, tema: temas[pista], puntos: pase.score, pilas: pase.spare });
  await foto(1 - i, (ronda + 1) + 'b-pase');
  return pase;
}

async function altavoz(i, calle) {
  const [x, z] = [[0, -7.4], [7.4, 0], [0, 7.4], [-7.4, 0]][calle];
  await ir(i, x, z);
  const estado = (await leer(0)).state;
  assert(estado.spare >= 4);
  assert.equal(estado.fields[calle].level, 0);
  for (let k = estado.crew[i].kit; k < 2; k++) await tecla(i, 't');
  await verificar('selección de altavoz', s => s.crew[i].kit === 2);
  await tecla(i, 'e');
  await verificar('altavoz en la calle ' + calle, s => s.spare === estado.spare - 4 &&
    s.fields[calle].kind === 2 && s.fields[calle].level === 1 && s.fields[calle].owner === i);
}
async function preparativos(ronda) {
  const s = await cancion(ronda);
  if (!ronda) {
    await altavoz(0, 0);
    await ir(0, -.92, -5.15);
  } else if (ronda === 1) {
    const calle = s.lanes.find(n => n !== 0), x = calle === 1 ? 4 : -4;
    await ir(1, x, -4.1);
    await altavoz(1, calle);
    await ir(1, x, -4.1);
    await ir(1, .92, -5.15);
  } else {
    // En la última noche cubrimos dos esquinas opuestas de la emisora.
    await ir(0, -3.8, -3.8);
    if (!s.fields[3].level) await altavoz(0, 3);
    await ir(0, -3.8, -3.8);
    await ir(1, 3.8, -3.8);
    if (!s.fields[1].level) await altavoz(1, 1);
    await ir(1, 3.8, 3.8);
    await altavoz(1, 2);
    await ir(1, 3.8, 3.8);
  }
  await tecla(1, 'Enter');
  const espera = await verificar('un jugador listo', s => s.phase === 'dia' && s.crew[1].ready && !s.crew[0].ready);
  assert(espera.left > 0);
  const frentes = ronda === 0 ? [0] : espera.lanes;
  assert(frentes.every(c => espera.fields[c].kind === 2 && espera.fields[c].level > 0));
  await tecla(0, 'Enter');
  await verificar('inicio de noche', (s, v) => s.phase === 'noche' && v.screen === 'juego');
  anotar('Noche ' + (ronda + 1), { calles: espera.lanes, altavoces: espera.fields.filter(f => f.level).length });
}

// Dos tiradores con lanzadiscos. En la última noche el edificio tapa las dos
// calles opuestas, así que cada uno apunta únicamente a las que puede ver.
function apuntar(s, i) {
  const calles = s.round === 2 ? (i ? [1, 2] : [0, 3]) : (i ? [0] : s.lanes.filter(c => c !== 0));
  const tirador = s.crew[i];
  const prioridad = m => (m.type === 3 ? -100 : 0) + Math.hypot(m.x, m.z);
  const ordenar = (a, b) => prioridad(a) - prioridad(b);
  const objetivos = s.mobs.filter(m => calles.includes(m.lane)).sort(ordenar);
  const enemigo = objetivos[0] ?? (s.round < 2 ? [...s.mobs].sort(ordenar)[0] : null);
  if (!enemigo) return [];
  const d = angulo(tirador, enemigo), giro = Math.atan2(Math.sin(d), Math.cos(d));
  const teclas = ['f'];
  if (Math.abs(giro) > .086) teclas.push(giro > 0 ? 'ArrowRight' : 'ArrowLeft');
  return teclas;
}
async function defender(ronda) {
  const limite = Date.now() + 300_000;
  let musica = false, rey = false, pulso, anterior = -1;
  try {
    while (Date.now() < limite) {
      const vistas = await ambos(leer);
      equipo(vistas);
      const s = vistas[0].state;
      if (pulso !== undefined && vistas.every(v => v.state.crew[pulso].power < 90)) {
        informe.ondas[pulso]++;
        anotar('Onda confirmada en los dos perfiles', { jugador: nombres[pulso], noche: ronda + 1, interrupciones: s.breaks });
        pulso = undefined;
      }
      if (s.phase !== 'noche') break;
      await ambos(i => mantener(i, apuntar(vistas[i].state, i)));
      if (!musica && vistas.every(v => v.state.playing > 0 && v.state.track === s.track)) {
        musica = true;
        await foto(ronda % 2, (ronda + 1) + 'c-poder');
      }
      if (!rey && s.mobs.some(m => m.type === 3)) {
        rey = true;
        anotar('El Rey del Ruido entra en la plaza', { vida: s.hp });
      }
      // Guardamos una onda para cortar el solo final.
      if (pulso === undefined && s.time - anterior > .9 && s.mobs.length &&
        (s.noise > 0 || (s.mobs.length >= 2 && (ronda < 2 || s.pending > 23 || s.breaks > 0)))) {
        const disponible = ids.filter(i => vistas.every(v => v.state.crew[i].power === 100));
        pulso = disponible.sort((a, b) => informe.ondas[a] - informe.ondas[b])[0];
        if (pulso !== undefined) {
          if (s.noise > 0) await foto(1, '3d-solo');
          await tecla(pulso, 'q');
          anterior = s.time;
        }
      }
      if (pulso !== undefined && s.time - anterior > 1) pulso = undefined;
      await pausa(32);
    }
  } finally { await ambos(i => mantener(i, [])); }
  const fin = await verificar('fin de noche ' + (ronda + 1), (s, v) =>
    s.phase !== 'noche' && ['perk', 'end'].includes(v.screen));
  assert.equal(fin.phase, ronda < 2 ? 'mejora' : 'victoria');
  assert.equal(fin.waves, ronda + 1);
  assert(musica, 'No se observó el poder musical en ambos perfiles');
  if (ronda === 2) assert(rey, 'No se observó al jefe final');
  anotar('Noche ' + (ronda + 1) + ' superada', {
    vida: fin.hp, puntos: fin.score, poder: temas[fin.track], bajas: fin.crew.map(p => p.kills),
    disparos: fin.crew.map(p => p.shoots), interrupciones: fin.breaks,
  });
}
async function mejorar(ronda) {
  const opciones = [[1, 0], [2, 1]][ronda];
  await boton(1, 'perk' + opciones[1]);
  await verificar('elección de Eco', s => s.phase === 'mejora' && s.crew[1].choice === opciones[1] && s.crew[0].choice === -1);
  await pausa(280);
  await foto(1, (ronda + 1) + 'd-mejora');
  await boton(0, 'perk' + opciones[0]);
  const mejoras = [[[0, 1, 0], [1, 0, 0]], [[0, 1, 1], [1, 1, 0]]][ronda];
  await verificar('mejoras de ambos', (s, v) => v.screen === 'juego' && s.round === ronda + 1 && s.phase === 'dia' &&
    s.crew.every((p, i) => p.upgrades.every((n, k) => n === mejoras[i][k])));
  anotar('Mejoras aplicadas', { mejoras });
}
async function resultado() {
  const vistas = await ambos(leer);
  equipo(vistas);
  const resumen = ({ state: s }) => ({
    fase: s.phase, noches: s.waves, puntos: s.score, vida: s.hp, expulsados: s.kills,
    equipo: s.duos, racha: s.best, cortes: s.breaks, temas: s.playlist, casas: s.playedHomes,
    jugadores: s.crew.map(({ loot, passes, helps, shoots, kills, upgrades }) => ({ loot, passes, helps, shoots, kills, upgrades })),
  });
  const final = resumen(vistas[0]);
  assert.deepEqual(resumen(vistas[1]), final);
  assert.deepEqual(final.casas, [0, 1, 3]);
  assert.equal(new Set(final.temas).size, 3);
  assert(final.jugadores.every(p => p.passes === 3 && p.loot && p.kills && p.shoots));
  assert(informe.ondas.every(n => n > 0), 'Falta una onda de uno de los dos jugadores');
  await pausa(400);
  const paneles = await ambos(async i => {
    const panel = pantallas[i].locator('.results');
    const texto = await panel.locator('h2, .intro, .finalScore, .membersEnd, .xp').allInnerTexts();
    assert.match(texto.join(' '), /3\/3 noches/);
    const apoyos = (await panel.locator('.membersEnd span[title=Apoyos]').allTextContents()).map(Number);
    assert.deepEqual(apoyos, final.jugadores.map(p => p.helps));
    assert(apoyos.some(n => n > 0),'Falta una asistencia en el marcador de equipo.');
    assert.equal(await panel.locator('[data-do=retry]').count(), Number(i === 0));
    const xp = Number((await panel.locator('.xp span').innerText()).match(/\d+/)?.[0]);
    assert(xp >= 140);
    await foto(i, '4-victoria');
    return { texto, xp };
  });
  assert.deepEqual(paneles[1], paneles[0]);
  informe.resultado = { ...final, ...paneles[0] };
  anotar('Victoria y resultados idénticos', informe.resultado);
  await ambos(i => boton(i, 'quit'));
  await esperar('cierre de la sala', () => !aula.salas() && !aula.conexiones());

  // Volvemos a abrir cada perfil y comprobamos el progreso desde el estudio.
  await ambos(async i => {
    const pagina = pantallas[i];
    await pagina.reload();
    await boton(i, 'studio');
    assert.equal(await pagina.locator('.xp span').innerText(), paneles[i].xp + ' XP');
    await boton(i, 'look' + (i + 1));
    await boton(i, 'equip');
    await pagina.locator('[data-do=equip]:disabled').waitFor();
    await pagina.reload();
    await boton(i, 'studio');
    assert.equal(await pagina.locator('.studioCard h2').innerText(), ['Chicle', 'Noche neón'][i]);
    assert.match(await pagina.locator('[data-do=equip]').innerText(), /En uso/i);
    await pausa(280);
    await foto(i, '5-progreso');
  });
  anotar('XP conservada y trajes distintos tras recargar', { xp: paneles.map(p => p.xp), trajes: ['Chicle', 'Noche neón'] });
}

try {
  await entrar();
  for (let ronda = 0; ronda < 3; ronda++) {
    await preparativos(ronda);
    await defender(ronda);
    if (ronda < 2) await mejorar(ronda);
  }
  await resultado();
  assert.deepEqual(informe.errores, []);
  informe.correcto = true;
} catch (e) {
  informe.fallo = e.stack;
  process.exitCode = 1;
  console.error(e);
  informe.ultimoEstado = await ambos(async i => {
    if (!pantallas[i] || pantallas[i].isClosed()) return;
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
