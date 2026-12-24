"""Makes library/ and data/library.json out of what scene.py has rendered."""
import json, os
from PIL import Image, ImageEnhance, ImageFilter
import numpy as np
W = os.environ['LIBRARY_WORK']; V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
L = os.path.join(V, 'library'); os.makedirs(L, exist_ok=True)
# the widths each bookcase is sent in, and the shelves after which its picture is cut: a tall
# case is sent in strips, so that the shelves you see come first
SIZES = {'desk': ([1600, 2560], [1, 2], 68), 'tablet': ([900, 1600], [2, 4], 62), 'phone': ([780, 1170], [3, 6], 60)}
LAP = 6  # rows of the next strip that each carries, so that no seam can show
r4 = lambda v: [round(x, 4) for x in v]
def save(im, name, q): im.convert('RGB').save(f'{L}/{name}.webp', quality=q, method=6); print(name, im.size, os.path.getsize(f'{L}/{name}.webp') // 1024, 'KB'); return name + '.webp'
data, made = {}, []
for c, (widths, after, q) in SIZES.items():
    im = Image.open(f'{W}/out/{c}.png').convert('RGB'); j = json.load(open(f'{W}/out/{c}.json'))
    # the case is cut off at its foot, a little under the last shelf's plates
    cuts = [0] + [round(j['under'][n] * im.height) for n in after] + [im.height]
    strips = []
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        part = im.crop((0, a, im.width, min(im.height, b + LAP)))
        for w in widths: made.append(save(part if w == im.width else part.resize((w, round(part.height * w / im.width)), Image.LANCZOS), f'{c}-{i + 1}-{w}', q))
        strips.append(r4([a / im.height, part.height / im.height]))
    data[c] = {'w': im.width, 'h': im.height, 'widths': widths, 'strips': strips, 'flame': r4(j['flame']), 'plates': [[p[0], *r4(p[1:])] for p in j['plates']], 'books': {k: r4(v) for k, v in j['books'].items()}}
books = json.load(open(f'{W}/books.json')); data['desk']['out'] = {}
for b in books:
    k = b['id']
    if os.path.exists(f'{W}/out/desk-{k}.png'):
        im = Image.open(f'{W}/out/desk-{k}.png'); sheet = im.convert('RGB'); m = Image.new('L', im.size, 0); e = 9  # its edges melt into the picture under it
        m.paste(255, (e, e, im.width - e, im.height - e)); sheet.putalpha(m.filter(ImageFilter.GaussianBlur(e / 2.4)))
        sheet.save(f'{L}/out-{k}.webp', quality=72, method=6); data['desk']['out'][k] = r4(json.load(open(f'{W}/out/desk-{k}.json')))
    if os.path.exists(f'{W}/out/front-{k}.png'):
        im = Image.open(f'{W}/out/front-{k}.png'); im = im.crop((3, 3, im.width - 3, im.height - 3)); save(im.resize((520, round(im.height * 520 / im.width)), Image.LANCZOS), f'front-{k}', 66)
    made += [f'out-{k}.webp', f'front-{k}.webp']
# the table, the leather of the boards, and the wood of the bar at the top of every page
t = Image.open(f'{W}/ph/t/wood_table_Diffuse.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS); made.append(save(ImageEnhance.Brightness(ImageEnhance.Color(t).enhance(.9)).enhance(.62), 'table', 46))
n = np.asarray(Image.open(f'{W}/ph/t/leather_white_nor_gl.jpg').convert('RGB').split()[1].resize((1024, 1024), Image.LANCZOS), float); a = np.asarray(Image.open(f'{W}/ph/t/leather_white_Diffuse.jpg').convert('L').resize((1024, 1024), Image.LANCZOS), float)
g = 205 * (a / a.mean()) + (n - n.mean()) * 1.5; made.append(save(Image.fromarray(np.clip(g, 0, 255).astype('uint8')).resize((512, 512), Image.LANCZOS), 'leather', 50))
made.append('plank.webp')
if os.environ.get('LIBRARY_KEEP') != '1':
    for f in sorted(set(os.listdir(L)) - set(made)): print('no longer used:', f); os.remove(f'{L}/{f}')
json.dump(data, open(f'{V}/data/library.json', 'w'), indent=1); open(f'{V}/data/library.json', 'a').write('\n'); print('ok')
