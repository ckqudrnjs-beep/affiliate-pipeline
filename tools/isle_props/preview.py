# 구운 소품을 한눈에 보기(게임 켜지 않고): preview.py <작업 폴더> <그림 이름> [이름,…] [lite]
import bpy, sys, math
from mathutils import Vector
W, O = sys.argv[1], sys.argv[2]; pick = sys.argv[3].split(',') if len(sys.argv) > 3 else None; sf = '_l' if 'lite' in sys.argv else ''
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=W + '/props.glb'); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
m = bpy.data.materials.new('p'); nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .8; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(W + '/prev_c.png'); nt.links.new(t.outputs[0], b.inputs['Base Color']); t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = bpy.data.images.load(W + '/prev_n.png'); t2.image.colorspace_settings.name = 'Non-Color'; nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t2.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs['Normal'])
w = bpy.data.worlds.new('w'); sc.world = w; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .65, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
s = bpy.data.lights.new('s', 'SUN'); s.energy = 3.2; s.angle = .02; so = bpy.data.objects.new('s', s); so.rotation_euler = (.8, .1, .7); sc.collection.objects.link(so)
allo = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}; names = pick or [n for n in allo if not n.endswith('_l')]
for o in allo.values(): o.hide_render = True
C = 4; k = 0
for n in names:
    o = allo[n + sf]; o.hide_render = False; o.data.materials.clear(); o.data.materials.append(m)
g = bpy.data.materials.new('g'); g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.16, .13, .09, 1); bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(g)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens = 40; sc.render.resolution_x, sc.render.resolution_y = 480, 400; from PIL import Image; ims = []
for n in names:
    for x in names: allo[x + sf].hide_render = x != n
    o = allo[n + sf]; bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; c = sum(bb, Vector()) / 8; r = max((q - c).length for q in bb); a = -1.05; d = r * 2.05 * (1.25 if r > 1.5 else 1.1); co.location = c + Vector((math.cos(a) * d, math.sin(a) * d, d * (.42 if n not in ('lamp', 'well') else -.0) + (.2 if n in ('well',) else 0))); co.rotation_euler = (c - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = W + f'/_p_{n}.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open(sc.render.filepath).convert('RGB'))
R = -(-len(ims) // C); S = Image.new('RGB', (480 * min(C, len(ims)), 400 * R))
for i, q in enumerate(ims): S.paste(q, (i % C * 480, i // C * 400))
S.save(O, quality=88)
