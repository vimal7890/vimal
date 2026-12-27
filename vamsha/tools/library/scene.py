"""The library, as a scene: python scene.py <desk|tablet|phone> <what> <px wide> <samples>
what: scene | hover:<books> | gap:<books> | front:<books>, joined with commas; <books> is all, or their ids joined with +. Run by Blender's Python (see README.md). Writes out/*.png and, with scene, out/<layout>.json (where each book is)."""
import bpy, sys, json, math, random, os
from mathutils import Vector, noise, Matrix
from bpy_extras.object_utils import world_to_camera_view as proj
R = os.environ['LIBRARY_WORK'].rstrip('/') + '/'
layout, whats, PX, SAMP = sys.argv[1], sys.argv[2].split(','), int(sys.argv[3]), int(sys.argv[4])
BOOKS = json.load(open(R + 'books.json')); B = {b['id']: b for b in BOOKS}
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.samples = SAMP; S.cycles.use_denoising = True; S.cycles.max_bounces = 6
S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = 0.02
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = 0.35
S.render.film_transparent = False

def img(path, data=False):
    i = bpy.data.images.load(R + path, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i
class N:  # a small hand for building materials
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.out = s.add('ShaderNodeOutputMaterial'); s.b = s.add('ShaderNodeBsdfPrincipled'); s.l(s.b.outputs[0], s.out.inputs[0])
    def add(s, k, **p):
        n = s.t.nodes.new(k)
        for a, v in p.items(): setattr(n, a, v)
        return n
    def l(s, a, b): s.t.links.new(a, b)
    def tex(s, path, vec, data=False, box=True, scale=None):
        n = s.add('ShaderNodeTexImage', image=img(path, data))
        if box: n.projection = 'BOX'; n.projection_blend = 0.2
        s.l(vec, n.inputs[0]); return n.outputs[0]
    def coords(s, scale, rot=(0, 0, 0), loc=(0, 0, 0)):
        c = s.add('ShaderNodeTexCoord'); m = s.add('ShaderNodeMapping'); m.inputs['Scale'].default_value = scale if isinstance(scale, tuple) else (scale,) * 3
        m.inputs['Rotation'].default_value = rot; m.inputs['Location'].default_value = loc; s.l(c.outputs['Object'], m.inputs[0]); return m.outputs[0]
    def noise(s, vec, scale, detail=4, rough=.55):
        n = s.add('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; s.l(vec, n.inputs['Vector']); return n.outputs[0]
    def ramp(s, v, a, b, ca=(0, 0, 0, 1), cb=(1, 1, 1, 1)):
        r = s.add('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = a; e[1].position = b; e[0].color = ca; e[1].color = cb; s.l(v, r.inputs[0]); return r.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.add('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        for sock, v in ((n.inputs[0], f), (n.inputs[6], a), (n.inputs[7], b)):
            if hasattr(v, 'links') or hasattr(v, 'is_linked'): s.l(v, sock)
            else: sock.default_value = v
        return n.outputs[2]
    def math(s, op, a, b=0.0):
        n = s.add('ShaderNodeMath', operation=op)
        for sock, v in ((n.inputs[0], a), (n.inputs[1], b)):
            if hasattr(v, 'is_linked'): s.l(v, sock)
            else: sock.default_value = v
        return n.outputs[0]
    def normal(s, path, vec, k=1.0, extra=None, d=.0004):
        nm = s.add('ShaderNodeNormalMap'); nm.inputs[0].default_value = k; s.l(s.tex(path, vec, True), nm.inputs[1]); o = nm.outputs[0]
        if extra is not None:
            bp = s.add('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = d; s.l(extra, bp.inputs['Height']); s.l(o, bp.inputs['Normal']); o = bp.outputs[0]
        s.l(o, s.b.inputs['Normal'])
def lin(h, k=1.0):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) * k for x in c) + (1,)

def wood(name, tex, scale, tint=(1, 1, 1, 1), rot=(0, 0, 0), loc=(0, 0, 0), k=1.0):
    n = N(name); v = n.coords(scale, rot, loc); c = n.tex(f'ph/t/{tex}_Diffuse.jpg', v)
    c = n.mix(1.0, c, tint, 'MULTIPLY')
    g = n.ramp(n.noise(n.coords(3), 3.0), .35, .75, (.45, .42, .4, 1), (1, 1, 1, 1)); c = n.mix(1.0, c, g, 'MULTIPLY')
    ao = n.add('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .05; c = n.mix(1.0, c, n.ramp(ao.outputs[1], .1, .9, (.25, .2, .17, 1), (1, 1, 1, 1)), 'MULTIPLY')
    # corners rubbed pale by hands
    n.l(c, n.b.inputs['Base Color']); n.l(n.tex(f'ph/t/{tex}_Rough.jpg', v, True), n.b.inputs['Roughness']); n.normal(f'ph/t/{tex}_nor_gl.jpg', v, k)
    return n.m

def leather(b, foil=None):
    rnd = random.Random(b['id']); n = N(b['id'] + (foil or '')); off = tuple(rnd.uniform(0, 9) for _ in range(3))
    v = n.coords(5.5, loc=off); base = lin(b['cloth'], rnd.uniform(.85, 1.2))
    if b['id'].startswith('upanisad'):
        j = {'isa': 0, 'katha': -.42, 'prasna': .12, 'mandukya': -.2, 'taittiriya': .05, 'aitareya': -.5, 'chandogya': -.12, 'brhadaranyaka': -.36, 'svetasvatara': .1}[b['id'][9:]]; base = (base[0] * (1 + j * .9), base[1] * (1 + j * 1.15), base[2] * (1 + j * .9), 1)
    lum = n.ramp(n.tex('ph/t/leather_white_Diffuse.jpg', v), .25, .75, (.62, .62, .62, 1), (1.0, 1.0, 1.0, 1))
    c = n.mix(1.0, base, lum, 'MULTIPLY')
    w = n.coords(1, loc=off)
    c = n.mix(1.0, c, n.ramp(n.noise(w, 14, 6, .65), .34, .68, (.30, .26, .24, 1), (1.3, 1.26, 1.2, 1)), 'MULTIPLY')     # handling, damp, age
    streak = n.noise(n.coords((60, 60, 6), loc=off), 1.0, 5, .7); c = n.mix(1.0, c, n.ramp(streak, .3, .62, (.66, .62, .6, 1), (1, 1, 1, 1)), 'MULTIPLY')
    sc = n.math('MULTIPLY', n.ramp(n.noise(n.coords((26, 26, 90), loc=off), 1.0, 8, .8), .60, .70), n.ramp(n.noise(w, 9), .46, .62)); c = n.mix(n.math('MULTIPLY', sc, .55), c, tuple(min(1, x * 1.9 + .05 * y) for x, y in zip(base[:3], (1, .7, .45))) + (1,))
    geo = n.add('ShaderNodeNewGeometry'); wear = n.math('MULTIPLY', n.ramp(geo.outputs['Pointiness'], .502, .535), n.ramp(n.noise(w, 55, 6, .7), .38, .56))
    bev = n.add('ShaderNodeBevel'); bev.samples = 6; bev.inputs[0].default_value = .0022
    dot = n.add('ShaderNodeVectorMath', operation='DOT_PRODUCT'); n.l(bev.outputs[0], dot.inputs[0]); n.l(geo.outputs['Normal'], dot.inputs[1])
    edge = n.math('MULTIPLY', n.ramp(dot.outputs['Value'], .90, .995, (1, 1, 1, 1), (0, 0, 0, 1)), n.ramp(n.noise(w, 48, 6, .75), .36, .54))
    rub = n.math('MINIMUM', n.math('ADD', wear, edge), .85)
    tan = tuple(min(1, x * 2.1 + .09 * y) for x, y in zip(base[:3], (1, .62, .34))) + (1,)
    c = n.mix(rub, c, tan)
    rough = n.math('ADD', n.math('MULTIPLY', n.tex('ph/t/leather_white_Rough.jpg', v, True), .55), .22)
    gold = None
    if foil:
        uv = n.add('ShaderNodeUVMap'); t = n.add('ShaderNodeTexImage', image=img(f'foil/{b["id"]}-{foil}.png', True)); t.extension = 'CLIP'; n.l(uv.outputs[0], t.inputs[0])
        lost = n.ramp(n.noise(w, 130, 8, .75), .36, .47); lost2 = n.ramp(n.noise(w, 24, 4), .30, .40)
        gold = n.math('MULTIPLY', n.math('MULTIPLY', t.outputs[0], lost), n.math('ADD', n.math('MULTIPLY', lost2, .55), .45))
        gc = n.mix(n.noise(w, 40), (.93, .58, .19, 1), (1.0, .76, .36, 1)); c = n.mix(gold, c, gc); n.l(gold, n.b.inputs['Metallic'])
        rough = n.math('ADD', n.math('MULTIPLY', rough, n.math('SUBTRACT', 1.0, gold)), n.math('MULTIPLY', gold, .36))
    n.l(c, n.b.inputs['Base Color']); n.l(rough, n.b.inputs['Roughness']); n.b.inputs['Coat Weight'].default_value = .06; n.b.inputs['Coat Roughness'].default_value = .3
    n.normal('ph/t/leather_white_nor_gl.jpg', v, 1.1, n.math('MULTIPLY', gold, -1.0) if gold else None)
    return n.m

def paper():
    n = N('paper'); v = n.coords((900, 2, 2)); s = n.noise(v, 1.0, 2); w = n.noise(n.coords(1), 9, 5)
    c = n.mix(n.ramp(s, .35, .65), (.42, .29, .15, 1), (.78, .63, .42, 1)); c = n.mix(1.0, c, n.ramp(w, .3, .7, (.55, .47, .38, 1), (1, 1, 1, 1)), 'MULTIPLY'); n.l(c, n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value = .9
    bp = n.add('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .0005; n.l(s, bp.inputs['Height']); n.l(bp.outputs[0], n.b.inputs['Normal']); return n.m

def mesh(name, vs, fs, mat, uvs=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    if uvs:
        L = me.uv_layers.new()
        for p in me.polygons:
            for li in p.loop_indices: L.data[li].uv = uvs[me.loops[li].vertex_index]
    for p in me.polygons: p.use_smooth = smooth
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); o.data.materials.append(mat); return o
def box(name, a, b, mat, bev=.002, wob=0, seg=3, cuts=0):
    vs = [(x, y, z) for x in (a[0], b[0]) for y in (a[1], b[1]) for z in (a[2], b[2])]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = mesh(name, vs, fs, mat, smooth=True)
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = seg; m.limit_method = 'NONE'
    if wob:
        s = o.modifiers.new('s', 'SUBSURF'); s.subdivision_type = 'SIMPLE'; s.levels = s.render_levels = 6
        t = bpy.data.textures.new(name, 'CLOUDS'); t.noise_scale = .09; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = wob; d.texture_coords = 'GLOBAL'
    m = o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o

PAPER = paper()
def book(b, depth=.205):
    w, h, id = b['w'], b['h'], b['id']; rnd = random.Random(id + 'x'); t = .0036 if w < .06 else .0048
    e = bpy.data.objects.new(id, None); S.collection.objects.link(e)
    bulge = min(.2 * w, .017); NT, NZ = 40, 420; vs, uv = [], []
    for j in range(NZ + 1):
        z = j / NZ; ridge = sum(math.exp(-(((1 - z) - y) * h / .0042) ** 4) for y in b['bands'])
        cap = min(z, 1 - z) * h; tuck = .004 * (1 - min(1, cap / .005)) ** 2
        for i in range(NT + 1):
            th = -math.pi / 2 + math.pi * i / NT; r = 1 + 0
            x = (w / 2) * math.sin(th); y = -bulge * math.cos(th) + .003
            nx, ny = math.sin(th), -math.cos(th); k = ridge * .0030 * min(1, math.cos(th) * 3 + .12) - tuck + .0011 * noise.noise(Vector((x * 30 + w * 99, z * h * 22, 1)))
            vs.append((x + nx * k * .6, y + ny * k, z * h)); uv.append((.5 + math.sin(th) * .5, z))
    fs = [(j * (NT + 1) + i, j * (NT + 1) + i + 1, (j + 1) * (NT + 1) + i + 1, (j + 1) * (NT + 1) + i) for j in range(NZ) for i in range(NT)]
    parts = [mesh(id + '-back', vs, fs, leather(b, 'spine'), uv)]
    # boards: the hinge dips behind the back, then the board
    L = leather(b)
    for sx in (-1, 1):
        x1 = sx * w / 2; x0 = x1 - sx * t
        o = box(f'{id}-board{sx}', (min(x0, x1), .006, 0), (max(x0, x1), depth, h), L, .0014); parts.append(o)
        parts.append(box(f'{id}-hinge{sx}', (min(x0, x1 - sx * .0012), 0, .001), (max(x0, x1 - sx * .0012), .012, h - .001), L, .0008))
    parts.append(box(id + '-pages', (-w / 2 + t * .8, .001, .004), (w / 2 - t * .8, depth - .004, h - .0045), PAPER, .0006))
    # the stamped front, a skin on the right-hand board
    X = w / 2 + .00025; f = mesh(id + '-front', [(X, .012, .003), (X, depth - .003, .003), (X, depth - .003, h - .003), (X, .012, h - .003)], [(0, 1, 2, 3)], leather(b, 'front'), [(0, 0), (1, 0), (1, 1), (0, 1)]); parts.append(f)
    for p in parts: p.parent = e
    return e

def model(name, height, loc, rot=0, emit=None):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{R}ph/m/{name}/{name}.gltf')
    new = [o for o in bpy.data.objects if o not in before]; return new
def place(name, height, loc, rot=0, pick=None, by='z'):
    new = model(name, height, loc); ms = [o for o in new if o.type == 'MESH' and (not pick or pick(o))]
    for o in new:
        if o.type == 'MESH' and o not in ms: o.hide_render = True
    bpy.context.view_layer.update()
    P = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]; lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]
    k = height / (hi[2] - lo[2]); e = bpy.data.objects.new(name + '-at', None); S.collection.objects.link(e)
    M = Matrix.Translation(loc) @ Matrix.Rotation(math.radians(rot), 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o in new:
        if o.parent is None or o.parent not in new: o.matrix_world = M @ o.matrix_world
    print(name, [round((hi[i] - lo[i]) * k, 3) for i in range(3)], [o.name for o in ms]); return ms, k

def light(kind, loc, energy, color, size=.1, rot=None):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = color
    if kind == 'AREA': d.size = size
    elif kind == 'SUN': d.angle = size
    else: d.shadow_soft_size = size
    o = bpy.data.objects.new('l', d); S.collection.objects.link(o); o.location = loc
    if rot: o.rotation_euler = (Vector(rot) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o

# ---- the case
DEPTH = .27; BACK = wood('back', 'wood_cabinet_worn_long', 1.5, (1.5, 1.3, 1.15, 1)); PLANK = wood('plank', 'wood_table', 1.3, (.95, .85, .76, 1), loc=(.2, .3, .1)); POST = wood('post', 'wood_cabinet_worn_long', 1.7, (.95, .85, .78, 1), loc=(.4, 0, .3))
SPAN, PILE = {}, {}  # where a book begins and ends along its shelf; and for one that lies flat, those above it
def flat_(ids, *on_top): return ('flat', ids, *on_top)
def wide(i): return B[i]['w'] + .0012 if isinstance(i, str) else i[1] if i[0] == 'gap' else max(B[k]['h'] for k in i[1]) + .016
def row(items, x0, x1, z, props):
    """what stands on a shelf, left to right: a book's id, ('gap', metres[, what stands there]), or a
    pile of books lying flat, ('flat', ids from the top down[, what stands on it])"""
    x = x0 + (x1 - x0 - sum(map(wide, items))) / 2
    for i in items:
        if isinstance(i, str):
            rnd = random.Random(i + 'p'); w = B[i]['w']; e = book(B[i]); e.location = (x + w / 2, .035 + rnd.uniform(-.006, .012), z); e.rotation_euler = (0, 0, math.radians(rnd.uniform(-1.1, 1.1))); SPAN[i] = (x, x + w)
        elif i[0] == 'gap':
            if len(i) > 2: props[i[2]] = (x + i[1] / 2, z)
        else:  # their backs to you and their front boards up, so that the titles read level; near the edge, or it hides the lowest of a high shelf
            up = z
            for k in reversed(i[1]):
                rnd = random.Random(k + 'q'); w, h = B[k]['w'], B[k]['h']; e = book(B[k]); yaw = math.radians(rnd.uniform(-3, 3))
                c = x + wide(i) / 2 + rnd.uniform(-1, 1) * (wide(i) - h) * .5; e.rotation_euler = (0, -math.pi / 2, yaw)
                e.location = (c + h / 2 * math.cos(yaw), .010 + rnd.uniform(-.005, .007) + h / 2 * math.sin(yaw), up + w / 2); up += w + .0004; SPAN[k] = (c - h / 2, c + h / 2); PILE[k] = i[1][:i[1].index(k)]
            if len(i) > 2: props[i[2]] = (x + wide(i) / 2, up, tuple(i[1]))
        x += wide(i)
G = {g: [b['id'] for b in BOOKS if b['group'] == g] for g in ('veda', 'epics', 'poetry', 'philosophy', 'law')}; V, E, P_, F, D = G.values()
# what stands on each shelf, from the top: books, and what is between them. `P` is how far the
# shelves are apart, `T` how thick, `B0` and `B1` how much of the case shows below and above them
if layout == 'desk':
    W, P, T, B0, B1, side = 1.38, .465, .06, .085, .05, .05
    ROWS = [[('gap', .11, 'vase')] + V[:1] + [flat_(V[1:5])] + V[5:10] + [('gap', .17, 'lamp')] + V[13:] + [flat_(V[10:13], 'elephant')],
            E[:6] + [flat_(E[6:], 'pot')] + [('gap', .03)] + P_[:1] + [flat_(P_[1:3], 'carved')] + P_[3:],
            [flat_(F[:4], 'leaves')] + F[4:] + [('gap', .06)] + D[:5] + [flat_(D[5:7], 'bowl')] + D[7:]]
elif layout == 'tablet':
    W, P, T, B0, B1, side = .77, .44, .046, .07, .045, .02
    ROWS = [V[:1] + [flat_(V[1:5])] + V[5:10], V[13:] + [flat_(V[10:13], 'elephant'), ('gap', .17, 'lamp')] + E[:2], E[2:6] + [flat_(E[6:], 'pot')], P_[:1] + [flat_(P_[1:3])] + P_[3:] + [('gap', .02), ('gap', .13, 'vase')], [flat_(F[:4], 'leaves')] + F[4:] + [('gap', .13, 'carved')], D[:5] + [flat_(D[5:7], 'bowl')] + D[7:]]
else:
    W, P, T, B0, B1, side = .43, .372, .043, .055, .04, .02
    ROWS = [V[:1] + [flat_(V[1:5])], V[5:10] + [('gap', .07, 'vase')], V[13:] + [flat_(V[10:13], 'elephant')], [('gap', .118, 'lamp')] + E[:3], E[3:], P_ + [('gap', .10, 'bowl')], [flat_(F[:4])] + F[4:6], F[6:] + [('gap', .06, 'carved')] + D[:2], D[2:]]
at, plates = {}, []
for n_, items in enumerate(ROWS):
    z_ = (len(ROWS) - 1 - n_) * P; row(items, -W / 2, W / 2, z_, at)
    for g in G:  # a plate under the books of each group
        on = [k for i in items for k in ([i] if isinstance(i, str) else i[1] if i[0] == 'flat' else []) if B[k]['group'] == g]
        if on: lo, hi = min(SPAN[o][0] for o in on), max(SPAN[o][1] for o in on); plates.append((g, (lo + hi) / 2, z_, hi - lo))
shelves = [(z * P - T, z * P) for z in range(len(ROWS) + 1)]; H0, H1 = -T - B0, len(ROWS) * P - T + B1
for i, (a, b_) in enumerate(shelves): box(f'plank{i}', (-W / 2 - .2, -.012, a), (W / 2 + .2, DEPTH, b_), PLANK, .004, .0035)
box('back', (-W / 2 - .3, DEPTH, H0 - .3), (W / 2 + .3, DEPTH + .02, H1 + .3), BACK, 0)
for s in (-1, 1): box(f'post{s}', tuple(sorted((s * W / 2, s * (W / 2 + side + .1))))[:1] + (-.022, H0 - .2), tuple(sorted((s * W / 2, s * (W / 2 + side + .1))))[1:] + (DEPTH, H1 + .2), POST, .004, .003)
# the foot of the case, under the lowest shelf
box('apron', (-W / 2 - .2, .004, H0 - .1), (W / 2 + .2, .05, -T), PLANK, .003, .002)
box('bead', (-W / 2 - .2, -.004, -T - .012), (W / 2 + .2, .01, -T), POST, .005)
PW, PH = {'desk': (.40, .043), 'tablet': (.32, .033), 'phone': (.255, .031)}[layout]
def brass(name):
    """Rubbed brass, with a line engraved round it: darker in the line and out at the edges."""
    n = N(name); w = n.coords(1); a = n.noise(w, 34, 5, .6); c = n.mix(n.ramp(a, .3, .75), (.60, .43, .17, 1), (.83, .64, .31, 1))
    sep = n.add('ShaderNodeSeparateXYZ'); g = n.add('ShaderNodeTexCoord'); n.l(g.outputs['Generated'], sep.inputs[0])
    near = lambda v, size: n.math('MULTIPLY', n.math('MINIMUM', v, n.math('SUBTRACT', 1.0, v)), size)
    d = n.math('MINIMUM', near(sep.outputs[0], PW), near(sep.outputs[2], PH)); line = n.math('COMPARE', d, PH * .115); line.node.inputs[2].default_value = .00042
    worn = n.ramp(n.math('MULTIPLY', d, 100), .02, .5, (.30, .24, .17, 1), (1, 1, 1, 1)); c = n.mix(1.0, c, worn, 'MULTIPLY'); c = n.mix(line, c, (.10, .055, .02, 1))
    n.l(c, n.b.inputs['Base Color']); n.b.inputs['Metallic'].default_value = 1.0; n.l(n.math('ADD', n.math('MULTIPLY', n.noise(n.coords((6, 6, 900)), 1.0, 3), .08), .27), n.b.inputs['Roughness']); return n.m
BR = brass('brass'); PLATES = []
def dome(name, x, z, y, m, w):  # the face of a plate, a little proud in the middle, so that it catches the light in a band
    NX, NZ = 48, 14; vs = [(x - w / 2 + w * i / NX, y - .0011 * (1 - (2 * j / NZ - 1) ** 2) * min(1, 9 * min(i, NX - i) / NX) - .0002, z - PH / 2 + PH * j / NZ) for j in range(NZ + 1) for i in range(NX + 1)]
    o = mesh(name, vs, [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NZ) for i in range(NX)], m)
    for f in o.data.polygons: f.use_smooth = True
for g, x, z, span in plates:
    # two on one shelf are as narrow as it takes to stand apart, and none runs into the side of the case
    w = min([PW] + [min(abs(x - o[1]) - .02, W / 2 - .022) for o in plates if o[2] == z and o[0] != g]); m = W / 2 - .012 - w / 2; x = max(-m, min(m, x))
    pz = z - T / 2; PLATES.append((g, x, pz, w)); box(f'plate-{g}-{pz:.2f}', (x - w / 2, -.0165, pz - PH / 2), (x + w / 2, -.008, pz + PH / 2), BR, .0012); dome(f'face-{g}-{pz:.2f}', x, pz, -.0165, BR, w)
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.0026, location=(x + sx * (w / 2 - .0095), -.0172, pz), scale=(1, .5, 1)); bpy.context.object.data.materials.append(BR); bpy.ops.object.shade_smooth()
def pothi(x, z, L_, h):  # a palm-leaf manuscript between its boards, tied with cord
    n = N('leaf'); q = n.noise(n.coords((3, 3, 1500)), 1.0, 3); c = n.mix(n.ramp(q, .3, .7), (.20, .11, .045, 1), (.40, .25, .11, 1)); n.l(c, n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value = .8
    bp = n.add('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .0008; n.l(q, bp.inputs['Height']); n.l(bp.outputs[0], n.b.inputs['Normal'])
    WD = wood('lid', 'wood_cabinet_worn_long', 4, (.9, .55, .4, 1), (0, math.pi / 2, 0)); y0, y1 = .05, .125
    box('leaves', (x - L_ / 2 + .003, y0 + .002, z + .006), (x + L_ / 2 - .003, y1, z + h - .006), n.m, .0008); box('lid0', (x - L_ / 2, y0, z), (x + L_ / 2, y1 + .003, z + .0065), WD, .002); box('lid1', (x - L_ / 2, y0, z + h - .0065), (x + L_ / 2, y1 + .003, z + h), WD, .002)
    k = N('cord'); k.b.inputs['Base Color'].default_value = (.42, .045, .03, 1); k.b.inputs['Roughness'].default_value = .9
    for f_ in (-.3, -.275, .27, .3):
        cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0013; sp = cu.splines.new('POLY'); pts = [(y0 - .001, z - .0005), (y0 - .001, z + h + .001), (y1 + .004, z + h + .001), (y1 + .004, z - .0005)]; sp.points.add(3); sp.use_cyclic_u = True
        for a_, (yy, zz) in zip(sp.points, pts): a_.co = (x + f_ * L_ + (zz - z) * .05, yy, zz, 1)
        o = bpy.data.objects.new('cord', cu); S.collection.objects.link(o); cu.materials.append(k.m)

# ---- what else is on it
small = layout == 'phone'; TOPS = {}  # what stands on a pile of books, by the books
def thing(name, put):
    """puts a thing where `row` has left a place for it: on the shelf, or on a pile of books"""
    if name not in at: return
    x, z, *pile = at[name]; had = set(bpy.data.objects); put(x, z)
    if pile: TOPS[pile[0]] = [o for o in bpy.data.objects if o not in had]
def leaves(x, z):
    for L_, h_, dx in ((.160, .034, .012), (.146, .028, -.006)): pothi(x + dx, z, L_, h_); z += h_ + .0004
thing('vase', lambda x, z: place('brass_vase_01', .2 if small else .27, (x, .11, z), 20))
thing('pot', lambda x, z: place('brass_pot_01', .118, (x, .12, z), 25))
thing('carved', lambda x, z: place('brass_vase_03', .11 if small else .215, (x, .10, z), 30))
thing('bowl', lambda x, z: place('brass_pot_02', .052 if small else .072, (x, .115, z), 14))
thing('elephant', lambda x, z: place('carved_wooden_elephant', .09 if small else .135, (x, .09, z), 0))
thing('leaves', leaves)
x, z = at['lamp']
ms, k = place('brass_diya_lantern', {'desk': .62, 'tablet': .62, 'phone': .5}[layout], (x, .10, z + (.05 if layout != 'phone' else .004)), 15)
# the chain ends at the shelf that it hangs from
import bmesh
roof = min(a_ for a_, _ in shelves if a_ > z) + .01; bpy.context.view_layer.update()
for o in ms:
    if 'chain' in o.name:
        o.data = o.data.copy(); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if (o.matrix_world @ v.co).z > roof], context='VERTS'); bm.to_mesh(o.data); bm.free()
light('POINT', (x, .095, z + (.135 if layout != 'phone' else .072)), 5.5 if layout != 'phone' else 2.4, (1, .50, .19), .012)
light('POINT', (x, -.03, z + .13), .55 if layout != 'phone' else .3, (1, .52, .2), .05)

# old glass: nearly clear, a little smoked, so that the flame shows through it
for m in {sl.material for o in ms for sl in o.material_slots if sl.material}:
    print('mat', m.name, [n.type for n in m.node_tree.nodes])
    if 'glass' in m.name.lower():
        t = m.node_tree; t.nodes.clear(); o_ = t.nodes.new('ShaderNodeOutputMaterial'); mx = t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .022
        tr = t.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (1, .93, .80, 1); gl = t.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .12
        t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(gl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o_.inputs[0])
def flame(loc, h):
    vs, fs = [], []; NR, NS = 24, 20
    for j in range(NR + 1):
        t = j / NR; rr = h * .21 * (math.sin(math.pi * t ** .62) ** .9 if 0 < t < 1 else 0)
        for i in range(NS): a = 2 * math.pi * i / NS; vs.append((rr * math.cos(a) + .06 * h * t * t, rr * math.sin(a), h * t))
    for j in range(NR):
        for i in range(NS): k = (i + 1) % NS; fs.append((j * NS + i, j * NS + k, (j + 1) * NS + k, (j + 1) * NS + i))
    n = N('flame'); em = n.add('ShaderNodeEmission'); g = n.add('ShaderNodeTexCoord'); sep = n.add('ShaderNodeSeparateXYZ'); n.l(g.outputs['Generated'], sep.inputs[0])
    n.l(n.ramp(sep.outputs[2], .05, .8, (1, .55, .16, 1), (1, .36, .06, 1)), em.inputs[0]); em.inputs[1].default_value = 34; n.l(em.outputs[0], n.out.inputs[0])
    o = mesh('flame', vs, fs, n.m); o.location = loc; o.visible_shadow = False
flame((x, .098, z + (.112 if layout != 'phone' else .052)), .034 if layout != 'phone' else .028)

# ---- light: a low sun through a window on the left, a warm room behind you
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; nt = wd.node_tree; bg = nt.nodes['Background']; env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = img('ph/fireplace.hdr'); nt.links.new(env.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .8
cz = (H0 + H1) / 2
# (parallel, so that it falls alike on every shelf)
light('SUN', (-1.15, -2.2, cz + 1.05) if layout != 'phone' else (-.7, -2.4, cz + .75), 2.9, (1, .81, .60), math.radians(15), (0, .05, cz))
light('SUN', (1.7, -1.8, cz + .5) if layout != 'phone' else (1.1, -2.2, cz - .2), 1.0 if layout != 'phone' else 1.35, (1, .84, .66), math.radians(27), (.3, .05, cz))

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera = cam
VW = W + 2 * side - .01; VH = H1 - H0; dist = {'desk': 4.4, 'tablet': 6.5, 'phone': 8.5}[layout]
cam.location = (0, -dist, cz + (.10 if layout != 'phone' else .12)); cam.rotation_euler = (Vector((0, 0, cz)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = 36; cam.data.lens = 36 * dist / VW; cam.data.clip_end = 60
S.render.resolution_x = PX; S.render.resolution_y = round(PX * VH / VW); S.render.resolution_percentage = 100
bpy.context.view_layer.update()

def rect(e):
    P = [proj(S, cam, o.matrix_world @ Vector(c)) for o in e.children for c in o.bound_box]
    return [min(p.x for p in P), 1 - max(p.y for p in P), max(p.x for p in P), 1 - min(p.y for p in P)]
def front(e):  # only its back, which is what one sees of it
    o = next(o for o in e.children if o.name.endswith('-back')); P = [proj(S, cam, o.matrix_world @ Vector(c)) for c in o.bound_box]
    return [min(p.x for p in P), 1 - max(p.y for p in P), max(p.x for p in P), 1 - min(p.y for p in P)]
def render(path):
    S.render.filepath = path; S.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
info = {'w': S.render.resolution_x, 'h': S.render.resolution_y, 'books': {b['id']: front(bpy.data.objects[b['id']]) for b in BOOKS}, 'hover': {}}
def flat(x0, x1, za, zb, y): a = proj(S, cam, Vector((x0, y, zb))); b_ = proj(S, cam, Vector((x1, y, za))); return [a.x, 1 - a.y, b_.x, 1 - b_.y]
info['flame'] = flat(at['lamp'][0], at['lamp'][0], at['lamp'][1] + (.13 if layout != 'phone' else .066), at['lamp'][1] + .13, .098)[:2]
info['over'] = [k for k in B if PILE.get(k) or any(k in on for on in TOPS)]  # those with something on them: each needs its outline (gap:)
info['plates'] = [[g] + flat(x - pw / 2, x + pw / 2, pz - PH / 2, pz + PH / 2, -.0165) for g, x, pz, pw in PLATES]
info['under'] = [1 - proj(S, cam, Vector((0, -.012, a))).y for a, b_ in shelves][::-1]  # the under side of each shelf, from the top: where the picture may be cut
if 'scene' in whats or 'places' in whats: json.dump(info, open(R + f'out/{layout}.json', 'w'))
if 'scene' in whats: render(R + f'out/{layout}.png')
for w_ in whats:
    if w_.startswith('crop:'):
        a = [float(q) for q in w_[5:].split(':')]; S.render.use_border = S.render.use_crop_to_border = True; S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = a; render(R + f'out/{layout}-crop.png'); S.render.use_border = False
for w_ in whats:
    if w_.startswith('hover:'):
        for id in (B if w_ == 'hover:all' else w_[6:].split('+')):
            if os.environ.get('LIBRARY_KEEP') and os.path.exists(R + f'out/{layout}-{id}.json'): continue
            e = bpy.data.objects[id]; keep = e.location.copy(), e.rotation_euler.copy()
            if id in PILE: a = math.radians(-7); h = B[id]['h'] / 2; mid = keep[0].x - h * math.cos(keep[1].z); e.location = (mid + h * math.cos(a), -.085 + h * math.sin(a), keep[0].z); e.rotation_euler = (0, -math.pi / 2, a)  # lying as it lay
            else: e.location = (keep[0].x, -.105, keep[0].z + .004); e.rotation_euler = (math.radians(1.5), 0, math.radians(-19))
            bpy.context.view_layer.update()
            r = rect(e); m = .012; r = [max(0, r[0] - m), max(0, r[1] - m * 2), min(1, r[2] + m * 1.6), min(1, r[3] + m * 3)]
            S.render.use_border = S.render.use_crop_to_border = True; S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = r[0], r[2], 1 - r[3], 1 - r[1]
            render(R + f'out/{layout}-{id}.png'); json.dump(r, open(R + f'out/{layout}-{id}.json', 'w'))
            e.location, e.rotation_euler = keep

    if w_.startswith('gap:'):  # its place without it, for when it is put back; and in a pile without those above it, which stand lower then: `over` is their outline
        S.render.use_persistent_data = True; S.render.use_border = S.render.use_crop_to_border = True; every = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and not o.hide_render]
        def crop(objs, name, m=0.0):
            P = [proj(S, cam, o.matrix_world @ Vector(c)) for o in objs for c in o.bound_box]; k = S.render.resolution_y / S.render.resolution_x
            r = [max(0, min(p.x for p in P) - m), max(0, 1 - max(p.y for p in P) - m / k), min(1, max(p.x for p in P) + m), min(1, 1 - min(p.y for p in P) + m / k)]
            S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = r[0], r[2], 1 - r[3], 1 - r[1]; render(R + f'out/{name}.png'); json.dump(r, open(R + f'out/{name}.json', 'w'))
        for id in (B if w_ == 'gap:all' else w_[4:].split('+')):
            if os.environ.get('LIBRARY_KEEP') and os.path.exists(R + f'out/gap-{layout}-{id}.json'): continue
            over = [o for o in every if o.parent and o.parent.name in PILE.get(id, ()) or any(id in k and o in v for k, v in TOPS.items())]; gone = [*bpy.data.objects[id].children, *over]
            if over:
                for o in every: o.is_holdout = o not in over
                S.render.film_transparent = True; S.cycles.samples = 12; crop(over, f'over-{layout}-{id}', .004); S.render.film_transparent = False; S.cycles.samples = SAMP
                for o in every: o.is_holdout = False
            for o in every: o.hide_render = o in gone
            crop(gone, f'gap-{layout}-{id}', .008)
            for o in every: o.hide_render = False

    if w_.startswith('front:'):  # each front board, square on, for the book as it comes to be opened
        for o in bpy.data.objects: o.hide_render = True
        for l_ in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(l_)
        bg.inputs[1].default_value = .35; S.render.use_border = False
        for id in (B if w_ == 'front:all' else w_[6:].split('+')):
            if os.environ.get('LIBRARY_KEEP') and os.path.exists(R + f'out/front-{id}.png'): continue
            e = bpy.data.objects[id]; e.location = (0, 0, 0); e.rotation_euler = (0, 0, 0); b = B[id]; bpy.context.view_layer.update()
            for o in e.children: o.hide_render = False
            X = b['w'] / 2; L1 = light('AREA', (X + .75, -.15, b['h'] + .55), 17, (1, .93, .82), .3, (X, .1, b['h'] * .55))
            c = bpy.data.cameras.new('f'); c.type = 'ORTHO'; c.ortho_scale = b['h'] ; co = bpy.data.objects.new('f', c); S.collection.objects.link(co); co.location = (X + 1, .1075, b['h'] / 2); co.rotation_euler = (math.pi / 2, 0, math.pi / 2); S.camera = co
            S.render.resolution_y = PX; S.render.resolution_x = round(PX * .19 / b['h']); render(R + f'out/front-{id}.png')
            for o in e.children: o.hide_render = True
            bpy.data.objects.remove(L1)
