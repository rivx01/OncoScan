# blender --background ../../3d_model/OncoScan.blend --python export_glb.py
# Writes oncoscan.glb: every part of the assembly scene, cartridge fully seated, colours as plain glTF materials.
import bpy, os, json
from mathutils import Matrix
HERE = os.path.dirname(os.path.abspath(__file__))
sc = bpy.data.scenes['1_Assembly']; bpy.context.window.scene = sc
keep = [o for o in sc.objects if o.type == 'MESH' and not o.name.endswith('_ground')]
bpy.ops.object.select_all(action='DESELECT')
cache = {}
def flat(m, side=False):
    key = m.name + ('__side' if side else '')
    if key in cache: return cache[key]
    b = m.node_tree.nodes['Principled BSDF']
    n = bpy.data.materials.new('w_' + key); n.use_nodes = True; q = n.node_tree.nodes['Principled BSDF']
    q.inputs['Base Color'].default_value = b.inputs['Base Color'].default_value
    for i in ('Roughness', 'Metallic'): q.inputs[i].default_value = b.inputs[i].default_value
    a = b.inputs['Alpha'].default_value
    mr = [x for x in m.node_tree.nodes if x.type == 'MAP_RANGE']
    if mr: a = mr[0].inputs['To Min' if side else 'To Max'].default_value
    q.inputs['Alpha'].default_value = a
    if a < 1: n.blend_method = 'BLEND'
    n.use_backface_culling = True
    cache[key] = n; return n
tri = 0; names = []
for o in keep:
    grp = o.users_collection[0].name.split('_', 2)[-1]
    nm = o.name.split('.')[0]
    mw = o.matrix_world.copy()
    if nm.startswith('cart_'): mw = Matrix.Translation((0, 40, 0)) @ mw
    me = o.data.copy(); me.transform(mw); o.data = me; o.matrix_world = Matrix()
    mats = [s.material for s in o.material_slots]
    clear = [any(x.type == 'MAP_RANGE' for x in m.node_tree.nodes) for m in mats]
    for s in o.material_slots: s.link = 'DATA'
    idx = [(p.material_index, abs(p.normal.z) < .5) for p in me.polygons]
    me.materials.clear(); slot = {}
    for p, (i, side) in zip(me.polygons, idx):
        k = (i, side and clear[i])
        if k not in slot: slot[k] = len(me.materials); me.materials.append(flat(mats[i], k[1]))
        p.material_index = slot[k]
    o['grp'] = grp; o.select_set(True); tri += sum(len(p.vertices) - 2 for p in me.polygons); names.append((nm, grp))
out = os.path.join(HERE, 'oncoscan.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, use_active_scene=True, export_normals=False, export_texcoords=False, export_extras=True, export_animations=False, export_cameras=False, export_lights=False, export_yup=True)
print('GLB', os.path.getsize(out), 'tris', tri); print('PARTS', json.dumps(names))
