"""Bake procedural Cycles materials to textures and export a GLB per asset.

Usage:
  <venv>/bin/python -I bake_export.py <asset.blend> <object-name>[,<object-name>...] <out.glb> [--res 1024]

For each named object: UV-unwrap if needed, bake base colour (lit only by a
uniform white world so subsurface softness and self-occlusion are kept but no
directional light is burned in), roughness and tangent-space normal, build a
plain Principled material with those maps, then export all objects to one GLB.
Objects named *Seed* are joined into one mesh and exported with a flat material.
"""
import os
import sys

import bpy

args = sys.argv[1:]
blend, names, out = args[0], args[1].split(","), args[2]
res = int(args[args.index("--res") + 1]) if "--res" in args else 1024

bpy.ops.wm.open_mainfile(filepath=blend)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 48
sc.cycles.use_denoising = False
sc.render.bake.margin = 8
sc.render.bake.use_clear = True

# uniform white world, no lights: the colour bake then equals albedo x local occlusion x SSS softness
for ob in list(bpy.data.objects):
    if ob.type == "LIGHT":
        bpy.data.objects.remove(ob)
    elif ob.name == "Ground":
        bpy.data.objects.remove(ob)
world = sc.world or bpy.data.worlds.new("BakeWorld")
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background") or world.node_tree.nodes.new("ShaderNodeBackground")
bg.inputs[0].default_value = (1, 1, 1, 1)
bg.inputs[1].default_value = 1.0

out_dir = os.path.dirname(os.path.abspath(out))
os.makedirs(out_dir, exist_ok=True)
stem = os.path.splitext(os.path.basename(out))[0]


def bake_object(ob):
    # Bake in isolation: everything else is hidden from render so neighbours in the
    # assembled scene (patty under cheese, bun over cheese) do not bake in as shadow.
    for other in bpy.data.objects:
        if other.type == "MESH" and other is not ob and not (other.parent is ob):
            other.hide_render = True
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    if not ob.data.uv_layers:
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
        bpy.ops.object.mode_set(mode="OBJECT")
    src_mat = ob.data.materials[0]
    nt = src_mat.node_tree
    images = {}
    for kind, colorspace in (("color", "sRGB"), ("rough", "Non-Color"), ("normal", "Non-Color")):
        img = bpy.data.images.new(f"{stem}-{ob.name}-{kind}", res, res, alpha=False, float_buffer=False)
        img.colorspace_settings.name = colorspace
        images[kind] = img
    # a temporary image node selected as bake target
    tnode = nt.nodes.new("ShaderNodeTexImage")
    for kind, bake_type, kwargs in (
        ("color", "COMBINED", dict(pass_filter={"DIFFUSE", "DIRECT", "INDIRECT", "COLOR"})),
        ("rough", "ROUGHNESS", {}),
        ("normal", "NORMAL", {}),
    ):
        tnode.image = images[kind]
        nt.nodes.active = tnode
        if kind == "normal":
            sc.render.bake.normal_space = "TANGENT"
        print("baking", ob.name, kind, flush=True)
        bpy.ops.object.bake(type=bake_type, **kwargs)
        path = os.path.join(out_dir, f"{stem}-{ob.name.lower()}-{kind}.png")
        images[kind].filepath_raw = path
        images[kind].file_format = "PNG"
        images[kind].save()
        images[kind].filepath = path
        images[kind].source = "FILE"
    nt.nodes.remove(tnode)
    # replace with a baked material
    mat = bpy.data.materials.new(f"{ob.name}Baked")
    mat.use_nodes = True
    bnt = mat.node_tree
    p = bnt.nodes["Principled BSDF"]
    c = bnt.nodes.new("ShaderNodeTexImage")
    c.image = images["color"]
    bnt.links.new(c.outputs["Color"], p.inputs["Base Color"])
    r = bnt.nodes.new("ShaderNodeTexImage")
    r.image = images["rough"]
    bnt.links.new(r.outputs["Color"], p.inputs["Roughness"])
    n = bnt.nodes.new("ShaderNodeTexImage")
    n.image = images["normal"]
    nm = bnt.nodes.new("ShaderNodeNormalMap")
    bnt.links.new(n.outputs["Color"], nm.inputs["Color"])
    bnt.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    # carry coat/specular hints over as constants
    for key in ("Coat Weight", "Coat Roughness", "Specular IOR Level"):
        if key in p.inputs and key in src_mat.node_tree.nodes["Principled BSDF"].inputs:
            p.inputs[key].default_value = src_mat.node_tree.nodes["Principled BSDF"].inputs[key].default_value
    ob.data.materials.clear()
    ob.data.materials.append(mat)


export_objs = []
for name in names:
    ob = bpy.data.objects[name]
    bake_object(ob)
    # assets are authored with their base at z = 0; drop any stacking offset so the app places them
    ob.location = (0.0, 0.0, 0.0)
    ob.rotation_euler = (0.0, 0.0, 0.0)
    export_objs.append(ob)

seeds = [o for o in bpy.data.objects if o.type == "MESH" and "Seed" in o.name and o.parent in export_objs]
for o in bpy.data.objects:
    if o.type == "MESH" and "Seed" in o.name and o not in seeds:
        bpy.data.objects.remove(o)
if seeds:
    bpy.ops.object.select_all(action="DESELECT")
    for s in seeds:
        s.select_set(True)
    bpy.context.view_layer.objects.active = seeds[0]
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = "Seeds"
    export_objs.append(joined)

bpy.ops.object.select_all(action="DESELECT")
for o in export_objs:
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=out,
    use_selection=True,
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_image_format="AUTO",
    export_materials="EXPORT",
    export_normals=True,
    export_texcoords=True,
)
print("exported", out, flush=True)
