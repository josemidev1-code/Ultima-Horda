import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

test('la banda original genera señal, cede a una alarma y vuelve a silencio', async ({ page }) => {
  await page.goto('/herramientas/laboratorio-recompensas/');
  const { calma, oleada, aviso, sinAviso, silencio, wav } = await page.evaluate(async () => {
    const { BandaDeGuardia } = await import('/src/musica.ts');
    const rate = 24000;
    async function render(duck) {
      const ctx = new OfflineAudioContext(1, rate * 10, rate);
      const master = ctx.createGain();
      master.gain.value = 0.55; // mismo volumen general que en el juego al 100 %.
      master.connect(ctx.destination);
      const banda = new BandaDeGuardia(ctx, master);
      banda.actualizar('preparacion');
      const pasos = [];
      for (let i = 1; i < 118; i++) {
        const t = i * 0.08;
        pasos.push(ctx.suspend(t).then(async () => {
          banda.actualizar(t < 4.8 ? 'preparacion' : t < 8.8 ? 'oleada' : null);
          if (t >= 5.2 && t < 5.28 && duck) banda.cede(0.65);
          await ctx.resume();
        }));
      }
      const audio = await ctx.startRendering();
      await Promise.all(pasos);
      return audio.getChannelData(0);
    }
    const muestra = await render(true), referencia = await render(false);
    const rms = (b, a, z) => Math.sqrt(b.slice(a * rate, z * rate).reduce((s, x) => s + x*x, 0) / ((z-a) * rate));
    // WAV PCM sin normalizar: es la misma señal sintetizada y el mismo volumen de referencia.
    const salida = new Uint8Array(44 + muestra.length*2), dv = new DataView(salida.buffer);
    for (const [o, s] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']]) {
      for (let j = 0; j < s.length; j++) salida[o+j] = s.charCodeAt(j);
    }
    dv.setUint32(4, salida.length-8, true); dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, rate, true); dv.setUint32(28, rate*2, true);
    dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    dv.setUint32(40, muestra.length*2, true);
    for (let i = 0; i < muestra.length; i++) dv.setInt16(44 + i*2, Math.round(muestra[i] * 32767), true);
    let b64 = '';
    for (let i = 0; i < salida.length; i += 8192) b64 += String.fromCharCode(...salida.subarray(i, i + 8192));
    return { calma:rms(muestra,0,4.7), oleada:rms(muestra,6.6,8.6), aviso:rms(muestra,5.25,5.75),
      sinAviso:rms(referencia,5.25,5.75), silencio:rms(muestra,9.2,9.95), wav:btoa(b64) };
  });
  expect(calma).toBeGreaterThan(0.001);
  expect(oleada).toBeGreaterThan(calma);
  expect(aviso).toBeLessThan(sinAviso * 0.35);
  expect(silencio).toBeLessThan(0.00001);
  console.log({ calma, oleada, aviso, sinAviso, silencio });
  if (process.env.BANDA_WAV) await writeFile(process.env.BANDA_WAV, Buffer.from(wav, 'base64'));
});

async function instalarMedidor(page) {
  await page.addInitScript(() => {
    const original = AudioContext.prototype.createDynamicsCompressor;
    let analizador;
    AudioContext.prototype.createDynamicsCompressor = function () {
      const comp = original.call(this);
      analizador = this.createAnalyser();
      analizador.fftSize = 4096;
      comp.connect(analizador);
      return comp;
    };
    window.medirSonido = () => {
      if (!analizador) return -1;
      const muestras = new Float32Array(analizador.fftSize);
      analizador.getFloatTimeDomainData(muestras);
      return Math.sqrt(muestras.reduce((s, x) => s + x*x,0)/muestras.length);
    };
  });
}

const picoSostenido = page => page.evaluate(async () => {
  let pico = 0;
  for (let i = 0; i < 13; i++) {
    pico = Math.max(pico, window.medirSonido());
    await new Promise(resolve => setTimeout(resolve, 120));
  }
  return pico;
});

test('la partida solo inicia audio con gesto y la música sigue pausa, mute y salida', async ({ page }) => {
  // Se mide la salida real del compresor; el seguimiento no modifica volumen ni reglas.
  await instalarMedidor(page);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  const audio = () => page.evaluate(() => window.medirSonido());
  const comprobarSilencio = () => expect.poll(() => picoSostenido(page),{timeout:10_000}).toBeLessThan(0.00001);
  expect(await audio()).toBe(-1);
  await page.getByRole('button', { name: 'Jugar en local' }).click();
  await expect.poll(audio).toBeGreaterThan(0.001);
  await page.keyboard.press('m');
  await comprobarSilencio();
  await page.keyboard.press('m');
  await expect.poll(audio).toBeGreaterThan(0.001);
  await page.keyboard.press('Enter');
  await expect(page.locator('#phase')).toContainText('OLEADA');
  await page.locator('#pauseSwitch').click();
  await expect(page.locator('#resume')).toBeVisible();
  await comprobarSilencio();
  await page.locator('#resume').click();
  await expect.poll(audio).toBeGreaterThan(0.001);
  await page.locator('#pauseSwitch').click();
  await page.locator('#leaveMatch').click();
  await expect(page.getByRole('button', { name: 'Jugar en local' })).toBeVisible();
  await comprobarSilencio();
  expect(errors).toEqual([]);
});


test.describe('mezcla local persistente', () => {
  test.use({ hasTouch: true, viewport: { width: 667, height: 375 } });
  test('el control separado migra, admite teclado y toque y no silencia la sirena', async ({ page }) => {
    await instalarMedidor(page);
    await page.addInitScript(() => {
      const key = 'ultima-senal-ajustes-v1';
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify({ volume: 0.6 }));
    });
    const music = page.getByRole('slider', { name: 'Volumen de música' });
    const master = page.getByRole('slider', { name: 'Volumen general' });
    const ajustes = page.getByText('Ajustes y controles', { exact: true });
    const empezar = () => page.getByRole('button', { name: 'Jugar en local' }).click();
    const medir = () => page.evaluate(() => window.medirSonido());
    const silencio = () => expect.poll(() => picoSostenido(page), { timeout: 10_000 }).toBeLessThan(0.00001);
    const esperaOv = () => expect(page.locator('#phase')).toContainText('OLEADA');

    await page.goto('/');
    await ajustes.click();
    await expect(master).toHaveValue('0.6');
    await expect(music).toHaveAttribute('aria-valuetext', '100 %');
    await music.press('Home');
    await expect(music).toHaveAttribute('aria-valuetext', '0 %');
    await page.reload();
    await ajustes.click();
    await expect(music).toHaveValue('0');
    await expect(master).toHaveValue('0.6');
    await empezar();
    await silencio();
    await page.keyboard.press('Enter');
    await esperaOv();
    let picoSirena = 0;
    await expect.poll(async () => {
      picoSirena = Math.max(picoSirena, await medir());
      return picoSirena;
    }, { timeout: 4500 }).toBeGreaterThan(0.01); // sirena de inicio de oleada real
    console.log({ picoSirenaConMusicaCero: picoSirena });

    await page.locator('#pauseSwitch').tap();
    await ajustes.tap();
    await expect(music).toHaveValue('0');
    await music.scrollIntoViewIfNeeded();
    const caja = await music.boundingBox();
    await page.touchscreen.tap(caja.x + caja.width * 0.65, caja.y + caja.height * 0.5);
    await expect(music).not.toHaveValue('0');
    const musicaGuardada = await music.inputValue();
    await expect(master).toHaveValue('0.6');

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(music).toBeVisible();
    await expect(master).toBeVisible();
    await page.reload();
    await ajustes.click();
    await expect(music).toHaveValue(musicaGuardada);
    await expect(master).toHaveValue('0.6');
    await empezar();
    await expect.poll(medir).toBeGreaterThan(0.001);

    await page.locator('#pauseSwitch').tap();
    await ajustes.tap();
    await master.press('Home');
    await expect(music).toHaveValue(musicaGuardada);
    await page.locator('#leaveMatch').tap();
    await empezar();
    await page.keyboard.press('Enter');
    await esperaOv();
    await silencio(); // volumen general 0: ni música ni sirena
  });
});
