"""Blender 4.3: blender -b --python-exit-code 1 --python scripts/characters/lod.py
Generate only the distant zombie meshes. Keep the near GLBs, skin and animation data intact.
"""
import json
import struct
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.kdtree import KDTree

MODELS = Path(__file__).resolve().parents[2] / "public/models"
FORMATS = {5121: "B", 5123: "H", 5125: "I", 5126: "f"}
WIDTHS = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}


def generate(kind):
    raw = (MODELS / (kind + ".glb")).read_bytes()
    size = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:20+size])
    binary = raw[28+size:]
    prim, = doc["meshes"][0]["primitives"]
    attrs = prim["attributes"]
    access = doc["accessors"]
    views = doc["bufferViews"]
    chunks = [binary[v.get("byteOffset", 0):v.get("byteOffset", 0)+v["byteLength"]] for v in views]

    def fmt(a):
        return "<" + FORMATS[a["componentType"]] * WIDTHS[a["type"]]

    def read(i):
        a = access[i]
        assert not a.get("byteOffset") and not views[a["bufferView"]].get("byteStride")
        return list(struct.iter_unpack(fmt(a), chunks[a["bufferView"]]))

    def save(i, rows):
        a = access[i]
        a["count"] = len(rows)
        chunks[a["bufferView"]] = b"".join(struct.pack(fmt(a), *r) for r in rows)

    source = {key: read(i) for key, i in attrs.items()}
    dst = {key: [] for key in attrs}
    indices = [v for v, in read(prim["indices"])]
    result = []
    groups = defaultdict(list)
    for i in range(0, len(indices), 3):
        tri = indices[i:i+3]
        colors = {source["COLOR_0"][v] for v in tri}
        assert len(colors) == 1, "Color gradient requires explicit interpolation"
        groups[colors.pop()].append(tri)

    # Work in the original mesh's local coordinates. Colour boundaries, arms and legs
    # remain independent; Blender cannot collapse opposing surfaces across a colour seam.
    for tris in groups.values():
        points, faces, lookup = [], [], {}
        originals = defaultdict(list)
        for tri in tris:
            face = []
            for v in tri:
                p = source["POSITION"][v]
                # Do not weld pieces at the same coordinate with different skin bindings.
                key = (p, source["JOINTS_0"][v], source["WEIGHTS_0"][v])
                if key not in lookup:
                    lookup[key] = len(points)
                    points.append(p)
                originals[p].append(v)
                face.append(lookup[key])
            if len(set(face)) == 3:
                faces.append(face)
        mesh = bpy.data.meshes.new("colour island")
        mesh.from_pydata(points, [], faces)
        mesh.update()
        obj = bpy.data.objects.new("LOD", mesh)
        bpy.context.collection.objects.link(obj)
        # Flat seams and chips may only have one or two faces per colour.
        # Blender cannot decimate those islands; preserve them verbatim.
        if len(faces) > 3:
            mod = obj.modifiers.new("Preserve silhouette", "DECIMATE")
            mod.ratio = .34
            mod.use_collapse_triangulate = True
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        simple = evaluated.to_mesh()
        simple.calc_loop_triangles()
        tree = KDTree(len(originals))
        choices = list(originals.values())
        for j, p in enumerate(originals):
            tree.insert(Vector(p), j)
        tree.balance()
        known = {}
        for face in simple.loop_triangles:
            for j in face.vertices:
                vert = simple.vertices[j]
                _, closest, _ = tree.find(vert.co)
                # Reuse the nearest authored weight, colour and split normal (cartoon
                # hard edges), not Blender's default flat-shaded export normals.
                old = max(choices[closest], key=lambda v: Vector(source["NORMAL"][v]).dot(face.normal))
                k = (j, old)
                if k not in known:
                    known[k] = len(dst["POSITION"])
                    for name in attrs:
                        dst[name].append(tuple(vert.co) if name == "POSITION" else source[name][old])
                result.append((known[k],))
        evaluated.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.meshes.remove(mesh)
    for name, i in attrs.items():
        save(i, dst[name])
    a = access[attrs["POSITION"]]
    for key, fn in (("min", min), ("max", max)):
        a[key] = list(map(fn, zip(*dst["POSITION"])))
    save(prim["indices"], result)
    blob = bytearray()
    for view, chunk in zip(views, chunks):
        blob.extend(bytes(-len(blob) % 4))
        view.update(byteOffset=len(blob), byteLength=len(chunk))
        blob.extend(chunk)
    doc["buffers"][0]["byteLength"] = len(blob)
    blob.extend(bytes(-len(blob) % 4))
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    out = struct.pack("<4sIIII", b"glTF", 2, 28+len(header)+len(blob), len(header), 0x4e4f534a) + header
    out += struct.pack("<II", len(blob), 0x004e4942) + blob
    (MODELS / "lod").mkdir(exist_ok=True)
    (MODELS / "lod" / (kind + ".glb")).write_bytes(out)
    print(f"{kind}: {len(indices)//3} -> {len(result)//3} tris; {len(raw)} -> {len(out)} bytes")

for zombie in ("comun", "corredor", "bruto", "hinchado"):
    generate(zombie)
