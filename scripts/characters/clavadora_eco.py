"""Original echo receiver. blender -b --python-exit-code 1 --python scripts/characters/clavadora_eco.py"""
from pathlib import Path
import math
import bpy
from mathutils import Vector

OUT=Path(__file__).resolve().parent/'propuestas/clavadora-eco'
bpy.ops.wm.read_factory_settings(use_empty=True)
# Artist coordinates are glTF camera coordinates, metres; convert to Blender Z-up.
def cv(p):return (p[0],-p[2],p[1])
def linear(code):
    rgb=[int(code[i:i+2],16)/255 for i in [0,2,4]]
    return tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb)+(1,)
parts={}
def geom(group,col,verts,faces):
    pos,polys,colors=parts.setdefault(group,([],[],[]));base=len(pos)
    pos.extend(cv(p) for p in verts);colors.extend([linear(col)]*len(verts))
    polys.extend(tuple(base+i for i in f) for f in faces)
def box(c,dim,col,b=.16,group='Receptor'):
    # Chamfered ends and clipped corners, no textures or external assets.
    x,y,z=c;w,h,d=[v*.5 for v in dim];a=min(w,d)*b
    loop=[(-w+a,-d),(w-a,-d),(w,-d+a),(w,d-a),(w-a,d),(-w+a,d),(-w,d-a),(-w,-d+a)]
    verts=[];f=[];rim=min(h*.35,.006)
    for yy,sc in [(-h,.93),(-h+rim,1),(h-rim,1),(h,.93)]:
        verts.extend((x+xx*sc,y+yy,z+zz*sc) for xx,zz in loop)
    for r in range(3):
        for i in range(8):
            j=(i+1)%8;f.append((r*8+i,(r+1)*8+i,(r+1)*8+j,r*8+j))
    f.extend([tuple(range(8)),tuple(reversed(range(24,32)))]);geom(group,col,verts,f)
def tube(a,b,r,col,sides=7,group='Receptor'):
    a,b=Vector(a),Vector(b);axis=(b-a).normalized()
    u=axis.cross(Vector((0,0,1)) if abs(axis.z)<.90 else Vector((0,1,0))).normalized();v=axis.cross(u)
    verts=[p+r*(math.cos(i*math.tau/sides)*u+math.sin(i*math.tau/sides)*v) for p in (a,b) for i in range(sides)]
    f=[(i,(i+1)%sides,sides+(i+1)%sides,sides+i) for i in range(sides)]
    f.extend([tuple(reversed(range(sides))),tuple(range(sides,2*sides))]);geom(group,col,verts,f)
def loop(points,r,col,n=6,group='Receptor'):
    for a,b in zip(points,points[1:]):tube(a,b,r,col,n,group)
ink='293747';teal='388984';cream='f2d89e';orange='db7953';brass='c38a50'
box((0,.005,.005),(.058,.093,.069),ink)
box((0,.059,-.035),(.149,.061,.168),teal,.23)
box((.009,.070,-.039),(.134,.039,.159),'82b8a1',.22)
box((-.033,.075,-.087),(.078,.055,.095),teal)
box((.059,.055,-.038),(.04,.053,.088),orange)
box((.01,.087,.026),(.117,.023,.058),ink)
# Raised rear readout angled implicitly by presenting both overhead and back.
for x in [-.016,.031]:
    box((x,.100,.029),(.037,.005,.039),'43535b')
for g,x,col,gap in [('TestigoMarca',-.016,'ffb55c',2),('TestigoEco',.031,'6ff8dd',0)]:
    points=[(x+.013*math.cos(t*math.tau/8),.104,.03+.013*math.sin(t*math.tau/8)) for t in range(gap,9)]
    loop(points,.0029,col,4,g)
# A single tilted copper horseshoe, open toward the centre line; rear control
# housing is asymmetric, with a tuning thumbwheel and wrapped nylon carry handle.
loop([(-.063,.092,-.069),(-.081,.132,-.099),(-.063,.158,-.123),(-.027,.158,-.133),(-.012,.143,-.126)],.0065,brass)
tube((-.012,.143,-.126),(-.009,.138,-.124),.009,cream)
tube((-.065,.094,-.073),(-.075,.111,-.084),.011,ink)
tube((.065,.070,-.015),(.090,.070,-.015),.018,ink,8)
tube((.084,.070,-.015),(.095,.070,-.015),.014,cream,8)
loop([(-.055,.052,.007),(-.091,.033,.017),(-.089,-.012,.023),(-.048,-.019,.02)],.007,orange)
for z in [-.070,-.053,-.036]:box((.052,.096,z),(.028,.004,.006),ink)
for z in [-.069,-.055]:box((-.032,.105,z),(.053,.004,.007),cream)
for name,(verts,faces,colors) in parts.items():
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(name);mat.use_nodes=True;shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.77
    color=mesh.color_attributes.new(name='Tinte',type='FLOAT_COLOR',domain='POINT');color.data.foreach_set('color',[c for rgba in colors for c in rgba])
    if name=='Receptor':
        node=mat.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Tinte';mat.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
    else:
        shader.inputs['Base Color'].default_value=(1,1,1,1)
        shader.inputs['Emission Color'].default_value=colors[0];shader.inputs['Emission Strength'].default_value=.32
    mesh.materials.append(mat)
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'clavadora-eco.glb'),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_materials='EXPORT')
