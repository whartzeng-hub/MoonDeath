"""Restore the reviewed tree into a NEW adjacent checkout. Never push or overwrite a checkout."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen
import re
import shutil
import subprocess
import sys
import tarfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BASE = '7019ab6a1dad98d80e4a412b5d3ed3743f666cce'
TREE = 'ce131fed1ae16869d628365b153bb61a33f5a5a1'
DIGESTS = {
    'app.ed': '067bde4e50c2f55865f5f804847a9b3e52d8a63aac8852645dc4d9a38b0cef76',
    'docs.ed': '2bb2d339dfc3a9ee302ca66467110417c7e9f58568d6178b2d79c0df47ec7159',
    'tests.ed': 'e0a8536dd057a2e0b657ff4681dffac8c5aef6391bcaf09eb03cfcfad49ed5a5',
}


def verify(data, expected, label):
    if sha256(data).hexdigest() != expected:
        raise SystemExit('Digest mismatch: ' + label)
    return data


def read_delta(name):
    data = (HERE / name).read_bytes().replace(b'\r\n', b'\n')
    # Two lines differed in the text transport. Recover the originals and verify
    # against the pre-transfer diff -e checksums before applying any edits.
    if name == 'app.ed':
        data = data.replace(b'dialog h2 { font: 27px var(--game-font); font-weight: 400; letter-spacing: .2em; margin: 0 0 22px; color: #d8dec3; }',
                            b'dialog h2 { font: 27px var(--game-font); font-weight: 400; letter-spacing: .2em; }')
    elif name == 'tests.ed':
        data = data.replace(b'    if (id) complete(run,id,choices(run,id)[0]);\n', b'    if (id) complete(run,id);\n')
    return verify(data, DIGESTS[name], name)


def apply_ed(folder, data):
    # Only byte-level a/c/d commands from diff -e, never shell out to ed.
    for section in re.split(rb'(?m)^=== ', data)[1:]:
        header, body = section.split(b'\n', 1)
        path = folder / header.decode('utf-8')
        if not path.resolve().is_relative_to(folder) or path.is_symlink():
            raise ValueError(header)
        lines = path.read_bytes().splitlines(True) if path.exists() else []
        it = iter(body.splitlines(True))
        for command in it:
            match = re.fullmatch(rb'(\d+)(?:,(\d+))?([acd])\n', command)
            if not match:
                raise ValueError(command)
            first, last, op = match.groups()
            i, j = int(first), int(last or first)
            if not 0 <= i <= j <= len(lines) or (i == 0 and op != b'a'):
                raise ValueError(command)
            repl = []
            if op != b'd':
                for line in it:
                    if line == b'.\n':
                        break
                    repl.append(line)
                else:
                    raise ValueError('Truncated delta')
            lines[j if op == b'a' else i-1:j] = repl
        path.write_bytes(b''.join(lines))


def fonts(folder):
    name = 'fusion-pixel-12px-proportional-sc'
    url = f'https://registry.npmjs.org/@fontsource/{name}/-/{name}-6.0.1.tgz'
    with urlopen(url, timeout=45) as response:
        data = verify(response.read(32*1024*1024), 'a6290440a7f75bb47265d402eeec852c937f68705d422d51b8603ba55e2352f2', name)
    dest = folder / 'src/fonts'
    dest.mkdir(exist_ok=True)
    with tarfile.open(fileobj=BytesIO(data), mode='r:gz') as package:
        for source, target in [('extra','sc'), ('latin','latin')]:
            member = package.getmember(f'package/files/{name}-{source}-400-normal.woff2')
            if not member.isfile():
                raise ValueError(source)
            (dest / (target + '.woff2')).write_bytes(package.extractfile(member).read())


def git(folder, *args):
    return subprocess.check_output(['git', '-c', 'core.autocrlf=false', '-c', 'core.hooksPath=/dev/null', *args], cwd=folder).strip().decode('ascii')


def main():
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python3 sync/7019ab6/restore.py ../MoonDeath-restored')
    out = Path(sys.argv[1]).absolute()
    if out.is_symlink() or out.exists() or out.resolve().is_relative_to(ROOT):
        raise SystemExit('Choose a new sibling directory outside the current repository.')
    out = out.resolve()
    deltas = [read_delta(name) for name in DIGESTS]
    with TemporaryDirectory(dir=out.parent) as tmp:
        folder = Path(tmp).resolve() / 'source'
        folder.mkdir()
        git(folder, 'init', '-q')
        git(folder, 'fetch', '-q', '--no-tags', '--depth=1', ROOT.as_uri(), BASE)
        git(folder, 'checkout', '-q', '-b', 'reviewed-7019ab6', BASE)
        for delta in deltas:
            apply_ed(folder, delta)
        generator = folder / 'art/characters/map-motion.py'
        verify(generator.read_bytes(), '9905723de73bb03a718d4f7afafc04534a4db141e9e1801d41eeee32c5457375', 'map-motion.py')
        subprocess.run([sys.executable, '-I', str(generator)], cwd=folder, check=True)
        fonts(folder)
        git(folder, 'add', '--', 'README.md', 'art/characters/map-motion.py', 'docs', 'public', 'src', 'tests')
        tree = git(folder, 'write-tree')
        if tree != TREE:
            raise SystemExit('Unexpected tree ' + tree + '; check Pillow and PNG compression versions.')
        # Avoid moving a packed Git repository across virtual filesystem layers.
        # copytree refuses to overwrite any existing output directory.
        shutil.copytree(folder, out)
    git(out, 'fsck', '--connectivity-only', '--no-reflogs')
    if git(out, 'write-tree') != TREE or len(git(out, 'diff', '--cached', '--name-only', 'HEAD').splitlines()) != 48:
        raise SystemExit('Export verification failed.')
    print('Verified', tree, 'in', out, '(48 changes staged, no push)')


if __name__ == '__main__':
    main()
