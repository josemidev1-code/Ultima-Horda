"""Prueba opcional de entrada real sobre la build (Python Playwright + Chromium).
Arranca cada ronda desde el menú y acorta solo la oleada; oferta y aplicación son las de la simulación.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def cleared_wave(page, touch):
    if touch:
        page.locator('[data-act="ready"]').tap()
    else:
        page.keyboard.press('Enter')
    page.wait_for_function("__us.session.game.state.phase === 'oleada'")
    page.evaluate("Object.assign(__us.session.game.state, {zombies: [], spawnQueue: []})")
    page.locator('button.upg').first.wait_for(state='visible')


def play(browser, base_url, touch):
    with browser.new_context(viewport={'width': 390 if touch else 960, 'height': 844 if touch else 650},
                             has_touch=touch, is_mobile=touch) as ctx:
        page = ctx.new_page()
        page.set_default_timeout(20000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base_url)
        page.locator('#local').click()
        page.wait_for_function("document.querySelector('#phase').textContent.includes('Enter')")
        if not touch:
            page.locator('#scene').click(position={'x': 480, 'y': 325})
            page.wait_for_function("document.pointerLockElement?.id === 'scene'")
        cleared_wave(page, touch)
        page.wait_for_function("document.pointerLockElement === null")
        assert not page.locator('#lockhint').is_visible()
        card = page.locator('button.upg').nth(1)
        selected = card.get_attribute('data-id')
        level = page.evaluate("id=>__us.session.game.state.upgrades[id]??0", selected)
        if touch:
            card.tap()
        else:
            card.click()
        page.wait_for_function("([id,n])=>!__us.session.game.state.offer && __us.session.game.state.upgrades[id]===n+1",
                               arg=[selected, level])
        assert page.evaluate('document.pointerLockElement === null')
        if not touch:
            # Una elección en la UI nunca recaptura la cámara. Solo el siguiente clic en terreno.
            page.locator('#scene').click(position={'x': 480, 'y': 325})
            page.wait_for_function("document.pointerLockElement?.id === 'scene'")
            cleared_wave(page, False)
            page.wait_for_function("document.pointerLockElement === null")
            selected = page.locator('button.upg').first.get_attribute('data-id')
            level = page.evaluate("id=>__us.session.game.state.upgrades[id]??0", selected)
            page.keyboard.press('8')
            page.wait_for_function("([id,n])=>!__us.session.game.state.offer && __us.session.game.state.upgrades[id]===n+1",
                                   arg=[selected, level])
        assert not errors, errors
        print('OK:', 'toque nativo sin captura' if touch else 'FPS capturado → clic de carta → clic para recapturar → tecla 8')


if __name__ == '__main__':
    dist = Path(__file__).resolve().parents[2] / 'dist'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(dist)))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or None,
                args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
            for touch in (False, True):
                play(browser, 'http://127.0.0.1:' + str(server.server_port), touch)
            browser.close()
    finally:
        server.shutdown()
