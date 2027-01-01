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
