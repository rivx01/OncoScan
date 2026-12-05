# Packs everything into one file: ../index.html   (python build.py)
import base64, json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
rd = lambda f: open(f, encoding='utf-8').read()
b = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
js = lambda s: 'data:text/javascript;base64,' + base64.b64encode(s.encode()).decode()
V = 'vendor/'
imports = {'three': js(rd(V + 'three.module.min.js')), 'orbit': js(rd(V + 'OrbitControls.js')), 'bgu': js(rd(V + 'BufferGeometryUtils.js')),
           'gltf': js(rd(V + 'GLTFLoader.js').replace("'../utils/BufferGeometryUtils.js'", "'bgu'")), 'room': js(rd(V + 'RoomEnvironment.js'))}
imgs = {f[:-5]: 'data:image/webp;base64,' + b('img/' + f) for f in sorted(os.listdir('img')) if f.endswith('.webp')}
out = rd('index.src.html')
for k, v in dict(FONT=b(V + 'inter.woff2'), CSS=rd('style.css'), IMPORTS=json.dumps(imports), IMGS=json.dumps(imgs), SIM=rd('sim.js'), APP=rd('app.js'), VIEWER=rd('viewer.js'), GLB=b('oncoscan.glb')).items():
    out = out.replace('{{' + k + '}}', v)
open('../index.html', 'w', encoding='utf-8', newline='\n').write(out)
print('index.html', round(os.path.getsize('../index.html') / 1e6, 2), 'MB')
