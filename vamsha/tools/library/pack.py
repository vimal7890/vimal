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
data, made, case = {}, [], {}
# with LIBRARY_KEEP=1, what this run has not rendered stays as it is, in library/ and in library.json
KEEP = os.environ.get('LIBRARY_KEEP') == '1'; was = json.load(open(f'{V}/data/library.json')) if KEEP else {}
for c, (widths, after, q) in SIZES.items():
    im = case[c] = Image.open(f'{W}/out/{c}.png').convert('RGB'); j = json.load(open(f'{W}/out/{c}.json'))
    # the case is cut off at its foot, a little under the last shelf's plates
    cuts = [0] + [round(j['under'][n] * im.height) for n in after] + [im.height]
    strips = []
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        part = im.crop((0, a, im.width, min(im.height, b + LAP)))
        for w in widths: made.append(save(part if w == im.width else part.resize((w, round(part.height * w / im.width)), Image.LANCZOS), f'{c}-{i + 1}-{w}', q))
        strips.append(r4([a / im.height, part.height / im.height]))
    data[c] = {'w': im.width, 'h': im.height, 'widths': widths, 'strips': strips, 'flame': r4(j['flame']), 'plates': [[p[0], *r4(p[1:])] for p in j['plates']], 'books': {k: r4(v) for k, v in j['books'].items()}}
books = json.load(open(f'{W}/books.json')); ids = [b['id'] for b in books]
kept = lambda c, what: {k: v for k, v in was[c].get(what, {}).items() if k in ids} if KEEP else {}
data['desk']['out'] = kept('desk', 'out')
def melt(im, e=9):  # its edges melt into the picture under it
    m = Image.new('L', im.size, 0); m.paste(255, (e, e, im.width - e, im.height - e)); sheet = im.convert('RGB'); sheet.putalpha(m.filter(ImageFilter.GaussianBlur(e / 2.4))); return sheet
def settle(im, under):
    """Where a book is out its shadow is gone too, and the picture of its place would have an edge. So along its edge it is made as dark
    as what is under it, and less and less so further in: the shade spreads like heat, but hardly from one thing to another, as from the
    wall to a brass plate. (That is worked out on a coarse grid, where such an edge is sharp; the finer ones only follow its line.)"""
    d = None; light = lambda x, s: np.log(np.asarray(x.convert('L').resize(s, Image.BOX), float) + 8)
    for n, rounds in (24, 600), (48, 3000), (96, 50), (192, 50):
        s = tuple(max(6, round(v * n / max(im.size))) for v in im.size); a = light(im, s); q = np.minimum(light(under, s) - a, 0)
        d = np.full(a.shape, q.mean()) if d is None else np.array(Image.fromarray(d.astype('float32')).resize(s, Image.BILINEAR), float)
        d[[0, -1]] = q[[0, -1]]; d[:, [0, -1]] = q[:, [0, -1]]
        across, down = (np.exp(-(np.diff(a, axis=k) / .35) ** 2) + 1e-6 for k in (1, 0)); w = [across[1:-1, :-1], across[1:-1, 1:], down[:-1, 1:-1], down[1:, 1:-1]]; t = sum(w)
        for _ in range(rounds): d[1:-1, 1:-1] = (w[0] * d[1:-1, :-2] + w[1] * d[1:-1, 2:] + w[2] * d[:-2, 1:-1] + w[3] * d[2:, 1:-1]) / t
    d = np.asarray(Image.fromarray(d.astype('float32')).resize(im.size, Image.BILINEAR))[..., None]
    return Image.fromarray(np.clip((np.asarray(im, float) + 8) * np.exp(d) - 8 + .5, 0, 255).astype('uint8'))
# the empty place of each book, and the outline of what stands on it in a pile: the page cuts that out of the bookcase itself
for c in SIZES:
    on = json.load(open(f'{W}/out/{c}.json'))['over']; data[c] |= {'gap': kept(c, 'gap'), 'over': {k: v for k, v in kept(c, 'over').items() if k in on}}
    for k in ids:
        for what in ('gap', 'over'):
            n = f'{what}-{c}-{k}'
            if what == 'over' and k not in on:  # nothing stands on it (any more)
                if os.path.exists(f'{L}/{n}.webp'): os.remove(f'{L}/{n}.webp')
                continue
            made.append(f'{n}.webp')
            if not os.path.exists(f'{W}/out/{n}.png'): continue
            im = Image.open(f'{W}/out/{n}.png'); r = data[c][what][k] = r4(json.load(open(f'{W}/out/{n}.json')))
            # (it melts within the margin that scene.py leaves round the book, .008 of the case, so that nothing of the book shows through)
            if what == 'gap':
                b = case[c]; under = b.crop([round(v * (b.height if i % 2 else b.width)) for i, v in enumerate(r)]).resize(im.size, Image.LANCZOS)
                melt(settle(im.convert('RGB'), under), max(3, round(im.width / (r[2] - r[0]) * .004))).save(f'{L}/{n}.webp', quality=60, method=6)
            else: o = Image.new('RGBA', im.size, (0, 0, 0, 0)); o.putalpha(im.getchannel('A')); o.save(f'{L}/{n}.webp', quality=0, alpha_quality=80, method=6)
    if lost := [k for k in ids if k not in data[c]['gap'] or k in on and k not in data[c]['over']]: raise SystemExit(f'{c}: render gap:{"+".join(lost)} first')
for b in books:
    k = b['id']
    if os.path.exists(f'{W}/out/desk-{k}.png'):
        melt(Image.open(f'{W}/out/desk-{k}.png')).save(f'{L}/out-{k}.webp', quality=72, method=6); data['desk']['out'][k] = r4(json.load(open(f'{W}/out/desk-{k}.json')))
    if os.path.exists(f'{W}/out/front-{k}.png'):
        im = Image.open(f'{W}/out/front-{k}.png'); im = im.crop((3, 3, im.width - 3, im.height - 3)); save(im.resize((520, round(im.height * 520 / im.width)), Image.LANCZOS), f'front-{k}', 66)
    made += [f'out-{k}.webp', f'front-{k}.webp']
# the table, the leather of the boards, and the wood of the bar at the top of every page
t = Image.open(f'{W}/ph/t/wood_table_Diffuse.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS); made.append(save(ImageEnhance.Brightness(ImageEnhance.Color(t).enhance(.9)).enhance(.62), 'table', 46))
n = np.asarray(Image.open(f'{W}/ph/t/leather_white_nor_gl.jpg').convert('RGB').split()[1].resize((1024, 1024), Image.LANCZOS), float); a = np.asarray(Image.open(f'{W}/ph/t/leather_white_Diffuse.jpg').convert('L').resize((1024, 1024), Image.LANCZOS), float)
g = 205 * (a / a.mean()) + (n - n.mean()) * 1.5; made.append(save(Image.fromarray(np.clip(g, 0, 255).astype('uint8')).resize((512, 512), Image.LANCZOS), 'leather', 50))
made += ['plank.webp', 'pages.mp3']  # (made elsewhere: the wood of the bar, and the sound of a leaf, tools/sound/)
if not KEEP:
    for f in sorted(set(os.listdir(L)) - set(made)): print('no longer used:', f); os.remove(f'{L}/{f}')
json.dump(data, open(f'{V}/data/library.json', 'w'), indent=1); open(f'{V}/data/library.json', 'a').write('\n'); print('ok')
