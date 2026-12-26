"""Prepara los tres ZIP desde una copia compilada. Solo biblioteca estándar de Python 3."""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
ROOT_DOCS = ['AGENTS.md', 'CREDITOS.md', 'README.md', 'package.json', 'package-lock.json',
             'index.html', 'tsconfig.json', 'vite.config.ts', 'playwright.config.mjs', '.gitignore']
SOURCE = ['src', 'tests', 'e2e', 'docs', 'public', 'scripts', 'herramientas']
IGNORE = {'node_modules', '.git', '__pycache__', 'test-results', 'playwright-report', 'capturas'}
TYPES = {'.py', '.md', '.mjs', '.ts', '.js', '.html', '.css', '.glb', '.svg', '.ico',
         '.ogg', '.wav', '.jpg', '.png', '.webp', '.webm', '.json', '.sql', '.txt', '.woff2'}


def tree(folder):
    for path in sorted(folder.rglob('*')):
        sub = path.relative_to(folder)
        if any(part.startswith('.') or part in IGNORE for part in sub.parts):
            continue
        if not path.is_file() or path.suffix.lower() not in TYPES or path.is_symlink():
            continue
        if folder.resolve() in path.resolve().parents:
            yield path, sub.as_posix()


def licenses():
    result = []
    packages = json.loads((ROOT / 'package-lock.json').read_text(encoding='utf8'))['packages']
    for key, package in packages.items():
        if not key or package.get('dev'):
            continue
        folder = ROOT / key
        notices = [p for p in sorted(folder.iterdir()) if p.is_file()
                   and p.name.lower().startswith(('license', 'copyright', 'notice'))]
        if not notices:
            raise RuntimeError('No se encontró el aviso de ' + key)
        for notice in notices:
            name = key.split('node_modules/')[-1] + ' ' + package['version']
            result.extend(['=' * 68, name + ' · ' + notice.name, '', notice.read_text(encoding='utf8'), ''])
    return '\n'.join(result)


def web(archive, base, notices):
    for path, sub in tree(DIST):
        archive.write(path, base + sub)
    archive.write(ROOT / 'CREDITOS.md', base + 'CREDITOS.txt')
    archive.writestr(base + 'LICENCIAS.txt', notices)


def classroom(archive, notices):
    # ws es JavaScript puro. Distribuir el código y el aviso originales.
    base = 'Onda-Brava/'
    web(archive, base + 'dist/', notices)
    ws = ROOT / 'node_modules' / 'ws'
    for path, sub in tree(ws):
        archive.write(path, base + 'bibliotecas/ws/' + sub)
    archive.write(ws / 'LICENSE', base + 'bibliotecas/ws/LICENSE')
    server = (ROOT / 'herramientas/aula.mjs').read_text(encoding='utf8')
    source = "from 'ws';"
    if server.count(source) != 1:
        raise RuntimeError('Revisar el módulo de WebSocket del servidor.')
    archive.writestr(base + 'herramientas/aula.mjs',
                     server.replace(source, "from '../bibliotecas/ws/wrapper.mjs';"))
    archive.write(ROOT / 'herramientas/jugar.mjs', base + 'herramientas/jugar.mjs')
    archive.write(ROOT / 'docs/diseno-onda-brava.md', base + 'COMO-JUGAR.txt')
    archive.writestr(base + 'JUGAR.cmd',
                     '@echo off\r\ncd /d "%~dp0" || exit /b 1\r\nnode herramientas\\jugar.mjs\r\nif errorlevel 1 pause\r\n')
    archive.writestr(base + 'LEEME.txt', """ONDA BRAVA  ·  98.6 FM  ·  VALLEPINO

Descomprime la carpeta completa. El equipo que sirve el juego necesita Node.js 22.12 o posterior.
Los demás equipos necesitan un navegador con WebGL 2 y acceso al servidor local.
El paquete ya contiene el juego, la música, los modelos y la biblioteca del servidor.

JUGAR EN UN EQUIPO

En Windows abre JUGAR.cmd. En Linux o macOS abre una terminal en esta carpeta y ejecuta

    node herramientas/jugar.mjs

El lanzador intenta abrir Chrome. Si no se abre, usa la dirección que aparece en la consola.
El archivo index.html necesita un servidor web. Abrirlo con doble clic no inicia la partida.

JUGAR EN CLASE

En el equipo autorizado por el centro, abre una terminal en esta carpeta y cambia la dirección
de ejemplo por la IP privada del servidor. Arranca UNA copia para todo el grupo.

    node herramientas/aula.mjs --host 192.168.1.23

Todos abren en Chrome la misma URL que muestra la terminal. En este ejemplo sería
http://192.168.1.23:43741/onda-brava/

1. Comprueba que Cooperativo indica Red del aula.
2. Una persona crea un dúo o un grupo. El resto introduce sus cinco caracteres.
3. Quien creó la sala pulsa Empezar. Si sale, un participante puede continuar dirigiendo.
4. Deja el servidor abierto hasta terminar. Usa Ctrl+C para apagarlo.

Sin --host solo se puede jugar en el mismo ordenador. El centro debe permitir la conexión
al puerto y el tráfico WebSocket entre los equipos. Es un servicio de red local de confianza,
sin cuentas ni cifrado. Evita abrir este puerto a Internet.

EN EL JUEGO

Ajustes > Probar este PC compara dos perfiles gráficos. Si va lento, prueba Ahorro.
El primer día ve con WASD a una casa, abre con E y vuelve con R. Monta una trampa
con E en un círculo y pulsa Intro. Apunta con el ratón, mantén el clic izquierdo y usa
la rueda para cambiar de arma. Consulta H para aprender el resto.

Para consultar las licencias y los créditos abre dist/LICENCIAS.txt y dist/CREDITOS.txt.
La biblioteca ws se conserva sin alterar en bibliotecas/ws con su aviso MIT.
""")


def sources(archive):
    for name in ROOT_DOCS:
        archive.write(ROOT / name, 'Juego/' + name)
    if (ROOT / '.env.example').exists():
        # En la copia de aula solo se necesitan nombres de variables.
        archive.writestr('Juego/.env.example', 'VITE_SUPABASE_URL=\nVITE_SUPABASE_ANON_KEY=\n')
    for section in SOURCE:
        for path, sub in tree(ROOT / section):
            archive.write(path, 'Juego/' + section + '/' + sub)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('carpeta', type=Path, help='Carpeta donde guardar los ZIP, fuera del repositorio.')
    dest = parser.parse_args().carpeta.resolve()
    if dest == ROOT or ROOT in dest.parents:
        parser.error('Elige una carpeta fuera de Juego.')
    if not (DIST / 'index.html').is_file():
        parser.error('Ejecuta npm run build antes de empaquetar.')
    dest.mkdir(parents=True, exist_ok=True)
    notices = licenses()
    for name in ['Aula', 'Web', 'Fuentes']:
        zip_path = dest / ('Onda-Brava-' + name + '.zip')
        if zip_path.exists():
            parser.error('Ya existe ' + zip_path.name + '. Elige una carpeta nueva.')
        with ZipFile(zip_path, 'x', ZIP_DEFLATED, compresslevel=7) as archive:
            if name == 'Aula':
                classroom(archive, notices)
            elif name == 'Web':
                web(archive, '', notices)
            else:
                sources(archive)
        with ZipFile(zip_path) as check:
            error = check.testzip()
            if error or len(set(check.namelist())) != len(check.namelist()):
                raise RuntimeError('Error al comprobar ' + str(zip_path))
            print(zip_path.name, len(check.namelist()), 'archivos', zip_path.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
