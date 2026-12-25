"""Fetches the models, the textures and the light of the scene from Poly Haven (all CC0)."""
import json,urllib.request,os,sys,concurrent.futures as cf
R=os.environ['LIBRARY_WORK']+'/ph'
UA={'User-Agent':'Mozilla/5.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
jobs=[]
for m in 'brass_diya_lantern carved_wooden_elephant brass_vase_01 brass_vase_03 brass_pot_01 brass_pot_02'.split():
    f=json.loads(get('https://api.polyhaven.com/files/'+m))
    g=f['gltf'].get('2k' if m in('brass_diya_lantern','carved_wooden_elephant') else '1k') or f['gltf']['1k']; g=g['gltf']; d=f'{R}/m/{m}'
    jobs.append((g['url'],f'{d}/{m}.gltf'))
    for p,x in g['include'].items():
        assert '..' not in p and not p.startswith('/')
        jobs.append((x['url'],f'{d}/{p}'))
for t in 'wood_cabinet_worn_long wood_table leather_white'.split():
    f=json.loads(get('https://api.polyhaven.com/files/'+t))
    for k in ('Diffuse','diff','Rough','nor_gl','Displacement','AO'):
        if k in f and k!='AO':
            x=f[k]['2k']['jpg']; jobs.append((x['url'],f'{R}/t/{t}_{k}.jpg'))
jobs.append(('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/fireplace_1k.hdr', f'{R}/fireplace.hdr'))
def go(j):
    os.makedirs(os.path.dirname(j[1]),exist_ok=True); open(j[1],'wb').write(get(j[0])); return j[1]
with cf.ThreadPoolExecutor(10) as ex:
    for x in ex.map(go,jobs): pass
