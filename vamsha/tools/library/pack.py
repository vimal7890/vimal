"""Makes library/ and data/library.json out of what scene.py has rendered."""
import json, os, sys
from PIL import Image, ImageEnhance, ImageFilter
W = os.environ['LIBRARY_WORK']; V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
L = os.path.join(V, 'library'); os.makedirs(L, exist_ok=True)
SIZES = {'desk': [1600, 2560], 'tablet': [900, 1600], 'phone': [780, 1170]}
r4 = lambda v: [round(x, 4) for x in v]
def save(im, name, q): im.convert('RGB').save(f'{L}/{name}.webp', quality=q, method=6); print(name, im.size, os.path.getsize(f'{L}/{name}.webp') // 1024, 'KB')
data = {}
for c, widths in SIZES.items():
    if not os.path.exists(f'{W}/out/{c}.png'): continue
    im = Image.open(f'{W}/out/{c}.png'); j = json.load(open(f'{W}/out/{c}.json'))
    widths = [w for w in widths if w <= im.width] or [im.width]
    for w in widths: save(im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), f'{c}-{w}', 70)
    if c == 'desk': save(im.convert('RGB').crop((84, 864, 2480, 930)).resize((1600, 64), Image.LANCZOS), 'plank', 70)  # the plank under the books, for a taller window
    data[c] = {'w': im.width, 'h': im.height, 'widths': widths, 'flame': r4(j['flame']), 'plate': r4(j['plate']), 'books': {k: r4(v) for k, v in j['books'].items()}}
books = json.load(open(f'{W}/books.json')); data['desk']['out'] = {}
for b in books:
    k = b['id']
    if os.path.exists(f'{W}/out/desk-{k}.png'):
        im = Image.open(f'{W}/out/desk-{k}.png'); sheet = im.convert('RGB'); m = Image.new('L', im.size, 0); e = 9  # its edges melt into the picture under it
        m.paste(255, (e, e, im.width - e, im.height - e)); sheet.putalpha(m.filter(ImageFilter.GaussianBlur(e / 2.4)))
        sheet.save(f'{L}/out-{k}.webp', quality=72, method=6); data['desk']['out'][k] = r4(json.load(open(f'{W}/out/desk-{k}.json')))
    if os.path.exists(f'{W}/out/front-{k}.png'):
        im = Image.open(f'{W}/out/front-{k}.png'); im = im.crop((3, 3, im.width - 3, im.height - 3)); save(im.resize((520, round(im.height * 520 / im.width)), Image.LANCZOS), f'front-{k}', 66)
t = Image.open(f'{W}/ph/t/wood_table_Diffuse.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS); save(ImageEnhance.Brightness(ImageEnhance.Color(t).enhance(.9)).enhance(.62), 'table', 46)
t = Image.open(f'{W}/ph/t/leather_white_Diffuse.jpg').convert('L').resize((1024, 1024), Image.LANCZOS).crop((0, 0, 512, 512)); n = Image.open(f'{W}/ph/t/leather_white_nor_gl.jpg').convert('RGB').split()[1].resize((1024, 1024), Image.LANCZOS)
import numpy as np
n = np.asarray(n, float); a = np.asarray(Image.open(f'{W}/ph/t/leather_white_Diffuse.jpg').convert('L').resize((1024, 1024), Image.LANCZOS), float)
g = 205 * (a / a.mean()) + (n - n.mean()) * 1.5; save(Image.fromarray(np.clip(g, 0, 255).astype('uint8')).resize((512, 512), Image.LANCZOS), 'leather', 50)
json.dump(data, open(f'{V}/data/library.json', 'w'), indent=1); print('ok')
