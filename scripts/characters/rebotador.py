"""Generate an original isolated proposal (never registered in the game).
python scripts/characters/rebotador.py   # Blender 4.3 required
Coordinates follow the cast: +X is forward, +Y up, +Z actor left.
"""
import json
import math
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / 'propuestas' / 'rebotador'
CHEST, HEAD = (-.03,.43,0), (.19,.80,0)
BONES = [('Hips',None,(0,0,0),(0,.16,0)), ('Chest','Hips',CHEST,HEAD),
         ('Head','Chest',HEAD,(.28,.97,0))]
for side, sign in [('L',1),('R',-1)]:
    hip=(0,.47,.136*sign); knee=(.21,.26,.18*sign); ankle=(-.09,.083,.175*sign)
    shoulder=(.03,.735,.216*sign); elbow=(-.022,.42,.325*sign); hand=(.266,.235,.35*sign)
    BONES.extend([('Thigh'+side,'Hips',hip,knee),('Shin'+side,'Thigh'+side,knee,ankle),
                  ('Arm'+side,'Chest',shoulder,elbow),('Forearm'+side,'Arm'+side,elbow,hand)])

def build(low):
    parts=[]
    def shell(bone, color, a, b, r, w, sides=None):
        d=[y-x for x,y in zip(a,b)]; length=math.sqrt(sum(v*v for v in d)); axis=[v/length for v in d]
        ref=(0,0,1) if abs(axis[2])<.9 else (0,1,0)
        def cross(x,y):return [x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]
        u=cross(axis,ref);l=math.sqrt(sum(v*v for v in u));u=[v/l for v in u];v=cross(axis,u)
        rgb=[int(color[i:i+2],16)/255 for i in (0,2,4)]
        rgb=[c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb]
        verts=[];faces=[];sides=sides or (6 if low else 9)
        rings=[(.055,.54),(.43,1),(.89,.71)] if low else [(.028,.39),(.19,.82),(.45,1),(.72,.93),(.93,.59)]
        for t,k in rings:
            for j in range(sides):
                ang=j*math.tau/sides;cs=math.cos(ang);sn=math.sin(ang)
                point=[a[i]+t*d[i]+k*(u[i]*r*cs+v[i]*w*sn) for i in range(3)]
                normal=[u[i]*cs/r+v[i]*sn/w+axis[i]*(2*t-1)*2/length for i in range(3)]
                n=math.sqrt(sum(i*i for i in normal));verts.append(point+[i/n for i in normal]+rgb+[0])
        for h in range(len(rings)-1):
            for j in range(sides):
                x=h*sides+j;y=h*sides+(j+1)%sides;faces.extend([x,y,x+sides,y,y+sides,x+sides])
        lo=len(verts);hi=lo+1;end=(len(rings)-1)*sides;verts.extend([list(a)+[-i for i in axis]+rgb+[0],list(b)+axis+rgb+[0]])
        for j in range(sides):
            k=(j+1)%sides;faces.extend([lo,k,j,hi,end+j,end+k])
        parts.append(dict(prox=bone,vertices=verts,faces=faces))
    # Compressed torso, high shoulder line; the two copper rings and luminous tuning
    # dial are big enough to read when the smaller costume fittings disappear.
    shell('Chest','216266',(-.12,.36,0),(.075,.79,0),.205,.235)
    shell('Head','77a99a',(.135,.715,0),(.29,.98,0),.145,.162)
    shell('Head','243b50',(.305,.846,-.126),(.305,.846,.126),.046,.065)
    shell('Head','f5c377',(.343,.854,-.098),(.346,.854,.096),.015,.021)
    shell('Chest','382f49',(-.233,.45,0),(-.17,.83,0),.124,.197)
    for sign in [-1,1]:
        shell('Chest','bc724a',(-.238,.48,.123*sign),(-.197,.84,.123*sign),.09,.055)
        shell('Chest','faad65',(-.213,.78,.152*sign),(.135,.67,.155*sign),.041,.039)
    shell('Chest','ddd8ac',(-.282,.62,0),(-.334,.66,0),.08,.08)
    shell('Chest','345467',(-.202,.79,-.105),(-.309,1.022,-.145),.025,.025)
    shell('Chest','f0a85e',(-.31,.998,-.144),(-.324,1.053,-.15),.033,.033)
    for side,sign in [('L',1),('R',-1)]:
        def link(bone,color,a,b,r,w):shell(bone+side,color,(a[0],a[1],a[2]*sign),(b[0],b[1],b[2]*sign),r,w)
        link('Thigh','344b61',(-.015,.485,.127),(.22,.255,.18),.114,.105)
        link('Shin','477b78',(.213,.275,.18),(-.103,.084,.173),.087,.073)
        link('Shin','c48651',(-.128,.074,.17),(.118,.06,.20),.086,.092)
        link('Arm','49847b',(.043,.75,.216),(-.025,.416,.327),.095,.099)
        link('Forearm','74aa93',(-.034,.444,.323),(.227,.255,.348),.092,.082)
        link('Forearm','ce8355',(.173,.295,.348),(.285,.209,.352),.076,.09)
        link('Forearm','3b4656',(.24,.234,.352),(.335,.177,.349),.07,.085)
    return dict(name='rebotador',bones=[dict(zip(('name','parent','start','end'),b)) for b in BONES],parts=parts)

for low, folder in [(False,OUT),(True,OUT/'lod')]:
    folder.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp)/'rebotador.json').write_text(json.dumps(build(low)))
        subprocess.run(['blender','-b','-t','2','--python-exit-code','1','--python',str(HERE/'rig.py'),'--',tmp,str(folder)],check=True)
