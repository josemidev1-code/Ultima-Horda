"""Blender 4.3+: generate original skinned radio-station cast, weights and six clips."""
import bpy, json, math, sys
from pathlib import Path
from mathutils import Vector, Quaternion
src, target = map(Path, sys.argv[sys.argv.index('--')+1:])
def vec(coords): return Vector((coords[0], -coords[2], coords[1]))
def s(v): return math.sin(v*math.tau)
def smooth(v):
    v=max(0,min(1,v)); return v*v*(3-2*v)
def rig(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    data=json.loads(file.read_text()); kind=data['name']; player=kind.startswith('operador')
    heavy=kind=='bruto'; run=kind=='corredor'; bloated=kind=='hinchado'
    arm=bpy.data.armatures.new('StationSkeleton'); actor=bpy.data.objects.new('StationActor',arm)
    scene=bpy.context.scene; scene.collection.objects.link(actor); bpy.context.view_layer.objects.active=actor
    actor.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for b in data['bones']:
        bone=arm.edit_bones.new(b['name']); bone.head=vec(b['start']); bone.tail=vec(b['end'])
        if b['parent']: bone.parent=arm.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    xyz=[]; norms=[]; colours=[]; faces=[]; weights=[]
    for part in data['parts']:
        offset=len(xyz)
        for v in part['vertices']:
            xyz.append(vec(v[:3])); norms.append(vec(v[3:6])); colours.extend((*v[6:9],1))
            weights.append((part['prox'],part.get('dist'),v[9]))
        ix=part['faces']
        faces.extend(tuple(offset+i for i in ix[j:j+3]) for j in range(0,len(ix),3))
    mesh=bpy.data.meshes.new(kind); mesh.from_pydata(xyz,[],faces); mesh.update()
    mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    mesh.normals_split_custom_set_from_vertices(norms)
    color=mesh.color_attributes.new(name='Sculpture',type='FLOAT_COLOR',domain='POINT'); color.data.foreach_set('color',colours)
    obj=bpy.data.objects.new('Cast_'+kind,mesh); scene.collection.objects.link(obj)
    obj.parent=actor; mod=obj.modifiers.new('Skin','ARMATURE'); mod.object=actor
    groups={b.name:obj.vertex_groups.new(name=b.name) for b in arm.bones}
    for i,(prox,dist,w) in enumerate(weights):
        if w<1:groups[prox].add([i],1-w,'REPLACE')
        if dist and w>0:groups[dist].add([i],w,'REPLACE')
    mat=bpy.data.materials.new('Cartoon');mat.use_nodes=True;col=mat.node_tree.nodes.new('ShaderNodeVertexColor');col.layer_name='Sculpture'
    mat.node_tree.links.new(col.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    mesh.materials.append(mat)
    ad=actor.animation_data_create()
    lengths={'Idle':48,'Walk':26,'Run':18,'Attack':24,'Hit':8,'Die':20}
    basis={p.name:p.bone.matrix_local.to_quaternion() for p in actor.pose.bones}
    # Pitch = around Three local Z (Blender -Y), roll = Three X, twist = Three Y.
    def rot(pitch=0,roll=0,twist=0):
        return Quaternion((0,0,1),twist) @ Quaternion((1,0,0),roll) @ Quaternion((0,-1,0),pitch)
    for clip,frames in lengths.items():
        action=bpy.data.actions.new(clip);action.use_fake_user=True;ad.action=action
        previous={}
        for f in sorted(set([0,frames]+list(range(0,frames,2)))):
            p=f/frames
            pose={n:(0,0,0) for n in basis}; lift=0
            if clip=='Idle':
                pose['Chest']=(.012*s(p),.012*s(p+.24),0);pose['Head']=(-.018*s(p),0,.022*s(p+.15))
                for side in ['L','R']:pose['Forearm'+side]=(.033*s(p+.10),0,0)
            elif clip in ('Walk','Run'):
                fast=clip=='Run';size=(.63 if fast else .46)*(.80 if heavy else 1);limp=.66 if kind=='comun' else 1
                for j,side in enumerate(['L','R']):
                    t=p+j*.5;v=s(t);a=size*(limp if j else 1)
                    pose['Thigh'+side]=(a*v,(-1 if j else 1)*.025*s(t+.25),0)
                    pose['Shin'+side]=(-a*(.02+.76*max(0,s(t+.15))),0,0)
                    pose['Arm'+side]=(-v*(.105 if player else (.69 if fast else .28)),0,0)
                    pose['Forearm'+side]=((.055 if player else .19)*s(t+.08),0,0)
                sway=.105 if bloated else .041 if run else .075
                pose['Chest']=(-.12 if fast else -.015,sway*s(p),(.06 if player else .12)*s(p+.25))
                pose['Head']=(.04 if fast else 0,-.7*sway*s(p),-.06*s(p+.25))
            elif clip=='Attack':
                if player:
                    kick=(1-smooth(p/.44)); pose['Chest']=(.08*kick,0,.045*kick)
                    for side in ['L','R']:pose['Arm'+side]=(.12*kick,0,0);pose['Forearm'+side]=(.09*kick,0,0)
                else:
                    # First key = contact after the sim's cooldown reset; last = instant of contact.
                    wind=smooth((p-(.23 if heavy else .45))/.46)*(1-smooth((p-.90)/.10))
                    impact=(1-smooth(p/.20))+smooth((p-.90)/.10)
                    amp=1.48 if heavy else 1.12
                    pose['Chest']=(.15*wind-.17*impact,.035*wind,-.10*wind)
                    pose['Head']=(-.09*wind+.12*impact,0,0)
                    for j,side in enumerate(['L','R']):
                        q=(.54 if run and j else .92 if j else 1)
                        pose['Arm'+side]=((amp*wind+.22)*q,0,(-1 if j else 1)*.11*wind)
                        pose['Forearm'+side]=(.25*wind-.24*impact,0,0)
                        pose['Thigh'+side]=((-.19 if j else .25)*wind,0,0)
                if kind=='rebotador':
                    # Both copper cuffs open during the warning, then sweep forward.
                    wind=smooth(p/.60)*(1-smooth((p-.64)/.16))
                    toss=smooth((p-.64)/.16)*(1-smooth((p-.83)/.17))
                    pose['Chest']=(-.25*wind+.28*toss,0,.06*wind)
                    for sign,side in [(1,'L'),(-1,'R')]:
                        pose['Arm'+side]=(-.30*wind+.92*toss,sign*.15*wind,0)
                        pose['Forearm'+side]=(.52*wind+.24*toss,0,0)
                        pose['Thigh'+side]=(.16*wind,0,0)
                        pose['Shin'+side]=(-.24*wind,0,0)
            elif clip=='Hit':
                hit=smooth(p/.21)*(1-smooth((p-.21)/.79))
                pose['Chest']=(.23*hit,.055*hit,.16*hit);pose['Head']=(.22*hit,-.06*hit,-.16*hit)
                pose['ForearmL']=(.27*hit,0,0);pose['ArmR']=(-.13*hit,0,0)
            elif clip=='Die':
                t=smooth(p/.76);settle=math.sin(math.pi*max(0,min(1,(p-.76)/.24)))
                pose['Hips']=(1.47*t-.052*settle,.18*t,0)
                pose['Head']=(-.23*t,0,.17*t)
                pose['ThighL']=(.27*t,0,0);pose['ShinL']=(-.69*t,0,0)
                pose['ThighR']=(-.16*t,0,0);pose['ShinR']=(-.18*t,0,0)
                pose['ArmL']=(.85*t,.07*t,.22*t);pose['ArmR']=(.43*t,-.05*t,-.20*t)
                pose['ForearmL']=(.44*t,0,0);pose['ForearmR']=(-.21*t,0,0)
            for name,angles in pose.items():
                bone=actor.pose.bones[name];q=basis[name].inverted() @ rot(*angles) @ basis[name]
                if name in previous:q.make_compatible(previous[name])
                previous[name]=q.copy();bone.rotation_mode='QUATERNION';bone.rotation_quaternion=q
                bone.keyframe_insert(data_path='rotation_quaternion',frame=f,group=name)
        for fc in action.fcurves:
            for k in fc.keyframe_points:k.interpolation='LINEAR'
    scene.render.fps=24;scene.frame_set(0)
    # No textures, lights, scene cameras or external assets. Actions are named and independent.
    bpy.ops.export_scene.gltf(filepath=str(target/(kind+'.glb')),export_format='GLB',export_animations=True,
        export_animation_mode='ACTIONS',export_anim_single_armature=True,export_force_sampling=False,
        export_vertex_color='ACTIVE',export_materials='EXPORT',export_yup=True,export_cameras=False,export_lights=False)
for f in sorted(src.glob('*.json')):rig(f)
