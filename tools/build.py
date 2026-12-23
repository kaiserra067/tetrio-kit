"""Project tool (Python 3, no packages needed).

  python tools/build.py sync    copy the shared files from extension/ to desktop/app/
  python tools/build.py check   the copies are identical, every translation row is complete, versions match
  python tools/build.py zip     check, then write dist/*.zip and verify what is inside
"""
import json, os, re, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = os.path.join(ROOT, 'extension')
APP = os.path.join(ROOT, 'desktop', 'app')

# extension/ is the source; the desktop version uses the same files
PANEL = ['board.js', 'clean.js', 'combogen.js', 'general.js', 'i18n-data.js', 'i18n.js', 'icon48.png', 'icon128.png',
         'music.js', 'payload.js', 'popup.html', 'popup.js', 'sfx.js', 'skinlib.js', 'theme.js']
TSKIN = ['gamelang-data.js', 'gamelang.js', 'inject.js', 'manifest.json', 'payload.js']


def read(p, mode='r'):
    with open(p, mode, **({} if 'b' in mode else {'encoding': 'utf-8'})) as f:
        return f.read()


def shared():
    """(source, copy) pairs"""
    out = [(os.path.join(EXT, f), os.path.join(APP, 'panel', f)) for f in PANEL]
    out += [(os.path.join(EXT, f), os.path.join(APP, 'tskin', f)) for f in TSKIN]
    for d, _, files in os.walk(os.path.join(EXT, 'presets')):
        for f in files:
            p = os.path.join(d, f)
            out.append((p, os.path.join(APP, 'panel', os.path.relpath(p, EXT))))
    return out


def sync():
    for src, dst in shared():
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if not os.path.exists(dst) or read(src, 'rb') != read(dst, 'rb'):
            shutil.copyfile(src, dst)
            print('copied', os.path.relpath(dst, ROOT))


def panel_strings():
    """Rows of i18n-data.js, read by Node (it is a JS array)"""
    code = "global.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.TSKIN_I18N))"
    r = subprocess.run(['node', '-e', code, os.path.join(EXT, 'i18n-data.js')], capture_output=True, check=True)
    return json.loads(r.stdout.decode('utf-8'))


def check():
    bad = []
    for src, dst in shared():
        if not os.path.exists(dst) or read(src, 'rb') != read(dst, 'rb'):
            bad.append(f'{os.path.relpath(dst, ROOT)} differs from extension/ (run: python tools/build.py sync)')

    for d in (EXT, os.path.join(ROOT, 'desktop'), os.path.join(ROOT, 'tools'), os.path.join(ROOT, 'tests')):
        for base, _, files in os.walk(d):
            for f in files:
                if f.endswith(('.js', '.mjs')):
                    r = subprocess.run(['node', '--check', os.path.join(base, f)], capture_output=True, text=True)
                    if r.returncode:
                        bad.append(f'syntax error in {f}: {r.stderr.strip()[:300]}')

    holes = lambda s: sorted(re.findall(r'\{\d\}', s))
    for row in panel_strings():
        if len(row) != 7 or not all(row):
            bad.append(f'i18n-data.js: not 7 languages: {row[0][:60]!r}')
        elif any(holes(c) != holes(row[0]) for c in row):
            bad.append(f'i18n-data.js: {{0}} placeholders differ: {row[0][:60]!r}')

    for block in read(os.path.join(EXT, 'gamelang-data.js')).split('String.raw`')[1:]:  # menus, match
        seen = set()
        for line in block.split('`')[0].strip().split('\n'):
            c = line.split('|')
            if len(c) != 7:
                bad.append(f'gamelang-data.js: {len(c)} columns instead of 7: {c[0][:60]!r}')
            if c[0] in seen:
                bad.append(f'gamelang-data.js: twice: {c[0][:60]!r}')
            seen.add(c[0])

    version = json.loads(read(os.path.join(EXT, 'manifest.json')))['version']
    if f'## {version}' not in read(os.path.join(ROOT, 'CHANGELOG.md')):
        bad.append(f'CHANGELOG.md has no entry for {version}')
    html = read(os.path.join(EXT, 'popup.html'))
    for f in re.findall(r'<script src="([^"]+)"', html):
        if not os.path.exists(os.path.join(EXT, f)):
            bad.append(f'popup.html loads a missing file: {f}')
    ids = set(re.findall(r'\bid="([^"]+)"', html))
    for f in ('popup.js', 'general.js', 'board.js', 'sfx.js', 'music.js', 'combogen.js'):
        for i in set(re.findall(r"\$\('([\w-]+)'\)", read(os.path.join(EXT, f)))):
            if i not in ids:
                bad.append(f'{f} uses #{i}, which is not in popup.html')

    for b in bad:
        print('ERROR', b)
    if bad:
        sys.exit(1)
    print('check ok, version', version)
    return version


# People drag these files into their computer: no ready-made scripts or programs
FORBIDDEN = ('.bat', '.cmd', '.ps1', '.exe', '.dll', '.vbs', '.lnk', '.msi')


def make_zip(name, entries, must):
    path = os.path.join(ROOT, 'dist', name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for src, arc in sorted(entries, key=lambda e: e[1]):
            z.write(src, arc)
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        assert z.testzip() is None
    for m in must:
        assert m in names, f'{name}: {m} is missing'
    for n in names:
        assert not n.lower().endswith(FORBIDDEN), f'{name}: {n} must not be shipped'
        assert os.path.basename(n) not in ('log.txt', 'settings.json'), f'{name}: {n} is a personal file'
    print(name, len(names), 'files,', round(os.path.getsize(path) / 1024), 'KB')


def tree(d, prefix):
    for base, _, files in os.walk(d):
        for f in files:
            p = os.path.join(base, f)
            yield p, prefix + os.path.relpath(p, d).replace(os.sep, '/')


def zips():
    check()
    docs = [(os.path.join(ROOT, 'LICENSE'), 'LICENSE'), (os.path.join(ROOT, 'PRIVACY.md'), 'PRIVACY.md')]
    readme = [(os.path.join(EXT, f), f) for f in ('README.txt', 'README.tr.txt')]
    make_zip('tetrio-kit-extension.zip', list(tree(EXT, '')) + docs, ['manifest.json', 'popup.html', 'gamelang.js', 'README.txt', 'LICENSE'])
    make_zip('tetrio-kit-desktop.zip', list(tree(APP, 'app/')) + readme + docs,
             ['app/main.js', 'app/package.json', 'app/panel/popup.html', 'app/tskin/inject.js', 'README.txt', 'LICENSE'])


if __name__ == '__main__':
    {'sync': sync, 'check': check, 'zip': zips}.get(sys.argv[1] if len(sys.argv) > 1 else '', lambda: print(__doc__))()
