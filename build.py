from pathlib import Path
import re

root = Path(__file__).resolve().parent
def inline(match):
    name = match[1] or match[2]
    tag = 'script' if name.endswith('.js') else 'style'
    body = (root / name).read_text(encoding='utf-8')
    return f'<{tag}>\n{body}\n</{tag}>'

html = (root / 'index.html').read_text(encoding='utf-8')
html = re.sub(r'<script src="([\w.-]+\.js)"></script>|<link rel="stylesheet" href="([\w.-]+\.css)">', inline, html)
(root / 'Cubeflow.html').write_text(html, encoding='utf-8')

# Bundle the installable edition separately so the desktop HTML still runs standalone.
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
source = root / 'pwa'
output = root / 'CubeFlow-iPhone'
output.mkdir(exist_ok=True)
files = {path.name: path.read_bytes() for path in source.iterdir() if path.suffix in ('.png','.webmanifest')}
head = (source / 'head.html').read_text(encoding='utf8')
worker = (source / 'worker.js').read_text(encoding='utf8')
revision = sha256((html + head + worker).encode() + b''.join(files[k] for k in sorted(files))).hexdigest()[:16]
files['index.html'] = html.replace('</head>',head.replace('__VERSION__',revision)+'</head>',1).encode()
files['sw.js'] = worker.replace('__VERSION__',revision).encode()
with ZipFile(root / 'CubeFlow-iPhone.zip','w',ZIP_DEFLATED) as archive:
    for name,data in files.items():
        (output / name).write_bytes(data)
        archive.writestr(name,data)
