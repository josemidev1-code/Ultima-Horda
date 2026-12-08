import { fetchRanking, rankingConfigured, submitRanking, type RankingResult, type RankingRow } from '../net/ranking';
import { MAPAS, NIVELES } from '../maps';

export interface RankingApi {
  enabled: () => boolean;
  list: () => Promise<RankingRow[]>;
  save: (result: RankingResult) => Promise<'guardado' | 'ya-guardado'>;
}
const api: RankingApi = { enabled: rankingConfigured, list: fetchRanking, save: submitRanking };
const mapName = (id: string) => MAPAS.find(m => m.id === id)?.nombre ?? id;
const levelName = (n: number) => NIVELES.find(l => l.n === n)?.nombre ?? String(n);
const errorMessage = (e: unknown, fallback: string) => e instanceof Error ? e.message : fallback;

export function mountRankingMenu(card: HTMLElement, backend = api) {
  const block = document.createElement('section');
  block.className = 'ranking-panel interactive';
  block.setAttribute('aria-labelledby','rankingTitle');
  block.innerHTML = `<h2 id="rankingTitle">Clasificación global</h2>
    <p>Top 20 · Mejor marca por jugador: oleadas superadas, dificultad y bajas del equipo.</p>
    <ol class="ranking-rows" aria-label="Clasificación" hidden></ol>
    <p class="ranking-status" role="status" aria-live="polite"></p>
    <button id="rankingLoad" class="btn alt" type="button">Ver clasificación</button>`;
  card.append(block);
  const status = block.querySelector<HTMLElement>('.ranking-status')!;
  const button = block.querySelector<HTMLButtonElement>('#rankingLoad')!;
  const rows = block.querySelector<HTMLOListElement>('ol')!;
  if (!backend.enabled()) {
    block.dataset.rankingState = 'desactivado';
    status.textContent = 'Sin conexión configurada con el ranking. Tu progreso local sigue disponible.';
    button.disabled = true;
    return;
  }
  block.dataset.rankingState = 'disponible';
  status.textContent = 'Al consultar se usa un perfil anónimo de este navegador. No se publica ninguna partida.';
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled = true; block.dataset.rankingState = 'cargando'; block.setAttribute('aria-busy','true');
    status.textContent = 'Consultando el ranking…';
    try {
      const results = await backend.list();
      rows.replaceChildren();
      for (const r of results) {
        const li = document.createElement('li');
        const user = document.createElement('strong');
        user.textContent = r.puesto + '. ' + r.alias;
        const mark = document.createElement('span');
        mark.textContent = r.oleadas + '/30 oleadas · ' + r.abatidos + ' bajas';
        const scenario = document.createElement('small');
        scenario.textContent = mapName(r.mapa) + ' · ' + levelName(r.nivel);
        li.append(user, mark, scenario); rows.append(li);
      }
      rows.hidden = !results.length;
      block.dataset.rankingState = results.length ? 'lista' : 'vacio';
      status.textContent = results.length ? 'Clasificación actualizada.' : 'Todavía no se ha publicado ninguna partida.';
      button.textContent = 'Actualizar clasificación';
    } catch (e) {
      // No dejar datos anteriores visibles como si la petición actual hubiera tenido éxito.
      rows.replaceChildren(); rows.hidden = true; block.dataset.rankingState = 'error';
      status.textContent = errorMessage(e, 'No se pudo consultar la clasificación.'); button.textContent = 'Reintentar consulta';
    } finally { button.disabled = false; block.removeAttribute('aria-busy'); }
  });
}

export function mountRankingResult(card: HTMLElement, result: RankingResult, backend = api) {
  const previous = card.querySelector<HTMLElement>('[data-result-id]');
  if (previous?.dataset.resultId === result.partida_id) return;
  previous?.remove();
  const block = document.createElement('section');
  block.className = 'ranking-panel interactive'; block.dataset.resultId = result.partida_id;
  block.innerHTML = `<h2>Tu resultado</h2><p data-recap></p><p class="ranking-status" role="status"></p>
    <button class="btn alt" type="button" id="rankingSave">Publicar mi resultado</button>`;
  card.querySelector('#again')?.before(block);
  if (!block.parentNode) card.append(block);
  const status = block.querySelector<HTMLElement>('.ranking-status')!;
  block.querySelector('[data-recap]')!.textContent = result.oleadas + '/30 oleadas · ' + result.abatidos + ' bajas del equipo · ' + levelName(result.nivel);
  const button = block.querySelector<HTMLButtonElement>('#rankingSave')!;
  if (!backend.enabled()) {
    block.dataset.rankingState = 'desactivado'; button.disabled = true;
    status.textContent = 'Ranking no configurado. No se ha enviado este resultado.'; return;
  }
  block.dataset.rankingState = 'disponible';
  status.textContent = 'Opcional: guarda esta partida bajo tu seudónimo público. Tu perfil anónimo se conserva en este navegador.';
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    block.dataset.rankingState = 'guardando'; button.disabled = true;
    status.textContent = 'Guardando tu resultado…';
    try {
      const saved = await backend.save(result);
      block.dataset.rankingState = 'guardado'; button.textContent = 'Resultado registrado';
      status.textContent = saved === 'ya-guardado' ? 'Esta partida ya estaba guardada. No se ha duplicado.' : 'Tu resultado se guardó en Supabase.';
    } catch (e) {
      block.dataset.rankingState = 'error'; button.disabled = false; button.textContent = 'Reintentar publicación';
      status.textContent = errorMessage(e, 'No se guardó tu resultado.');
    }
  });
}
