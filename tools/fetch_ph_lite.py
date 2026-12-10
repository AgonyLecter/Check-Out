"""Scarica modelli CC0 da Poly Haven e li rende leggeri per il telefono:
tiene solo la texture colore (512px jpg), semplifica la mesh con gltfpack e salva un .glb
in www/models/ph/<id>/model.json (il caricatore riconosce il binario).
uso: python3 tools/fetch_ph_lite.py <cartella_tmp> <gltfpack> id:triangoli ..."""
import sys, json, urllib.request, io, pathlib, subprocess
from PIL import Image
UA = {'User-Agent': 'casa-di-zucchero-build/1.0'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=300).read()
tmp, gp = pathlib.Path(sys.argv[1]), sys.argv[2]
info = json.loads(get('https://api.polyhaven.com/assets?t=models'))
for arg in sys.argv[3:]:
    mid, tris = arg.split(':'); tris = int(tris)
    d = tmp / mid; d.mkdir(parents=True, exist_ok=True)
    f = json.loads(get(f'https://api.polyhaven.com/files/{mid}'))
    g = f['gltf']['1k']['gltf']; gl = json.loads(get(g['url']))
    keep = set()
    for m in gl.get('materials', []):
        for k in ('normalTexture', 'occlusionTexture', 'emissiveTexture', 'extensions'): m.pop(k, None)
        pb = m.get('pbrMetallicRoughness', {}); pb.pop('metallicRoughnessTexture', None)
        if 'baseColorTexture' in pb: keep.add(gl['textures'][pb['baseColorTexture']['index']]['source'])
    keepuris = {gl['images'][i]['uri'] for i in keep}
    for path, inc in g.get('include', {}).items():
        if path.endswith('.bin'):
            (d / path).parent.mkdir(parents=True, exist_ok=True); (d / path).write_bytes(get(inc['url']))
        elif path in keepuris:
            im = Image.open(io.BytesIO(get(inc['url']))).convert('RGB'); im.thumbnail((512, 512))
            nn = pathlib.Path(path).with_suffix('.jpg'); (d / nn).parent.mkdir(parents=True, exist_ok=True); im.save(d / nn, quality=84)
            for img in gl['images']:
                if img.get('uri') == path: img['uri'] = str(nn); img['mimeType'] = 'image/jpeg'
    # tieni solo texture e immagini usate come colore (le altre farebbero fallire gltfpack)
    texmap, imgmap, T, I = {}, {}, [], []
    for m in gl.get('materials', []):
        pb = m.get('pbrMetallicRoughness', {})
        if 'baseColorTexture' in pb:
            ti = pb['baseColorTexture']['index']
            if ti not in texmap:
                t = dict(gl['textures'][ti]); si = t['source']
                if si not in imgmap: imgmap[si] = len(I); I.append(gl['images'][si])
                t['source'] = imgmap[si]; texmap[ti] = len(T); T.append(t)
            pb['baseColorTexture']['index'] = texmap[ti]
    gl['textures'], gl['images'] = T, I
    if not T: gl.pop('textures', None); gl.pop('images', None); gl.pop('samplers', None)
    gl.pop('extensionsUsed', None); gl.pop('extensionsRequired', None)
    (d / 'in.gltf').write_text(json.dumps(gl))
    pc = info.get(mid, {}).get('polycount') or tris
    ratio = min(1, tris / max(1, pc * 2))
    out = pathlib.Path('www/models/ph') / mid; out.mkdir(parents=True, exist_ok=True)
    cmd = [gp, '-i', str(d / 'in.gltf'), '-o', str(d / 'out.glb'), '-noq', '-si', f'{ratio:.5f}'] + (['-sa'] if ratio < .05 else [])
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print('ERR', mid, r.stderr[-400:]); continue
    (out / 'model.json').write_bytes((d / 'out.glb').read_bytes())
    print(mid, 'ratio', round(ratio, 4), 'kb', (out / 'model.json').stat().st_size // 1024)
