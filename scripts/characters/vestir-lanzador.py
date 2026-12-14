"""Visera de guardavía y arnés originales de Patio sobre la escultura Blender Rebotador.
Python estándar; ejecutar desde cualquier directorio. Mantiene piel, clips y primitivas.
"""
import json, math, struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]

def vestir(lejos):
    lod='lod/' if lejos else ''
    src=ROOT/f'scripts/characters/propuestas/rebotador/{lod}rebotador.glb'
    dst=ROOT/f'public/models/{lod}lanzador.glb'
    archivo=src.read_bytes(); n=struct.unpack_from('<I',archivo,12)[0]
    doc=json.loads(archivo[20:20+n]); binario=bytearray(archivo[28+n:])
    prim=doc['meshes'][0]['primitives'][0]; acc=doc['accessors']; vistas=doc['bufferViews']
    claves=['POSITION','NORMAL','COLOR_0','JOINTS_0','WEIGHTS_0','indices']
    ids=[prim['attributes'][k] for k in claves[:-1]]+[prim['indices']]
    formatos=['3f','3f','3f','4B','4f','H']; datos=[]
    for i,fmt in zip(ids,formatos):
        a=acc[i]; v=vistas[a['bufferView']]; ini=v.get('byteOffset',0)+a.get('byteOffset',0)
        datos.append(list(struct.iter_unpack('<'+fmt,binario[ini:ini+a['count']*struct.calcsize('<'+fmt)])))
    cache={}
    def poly(puntos,triangulos,tinte,hueso):
        rgb=[int(tinte[i:i+2],16)/255 for i in [0,2,4]]
        color=tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb)
        for ia,ib,ic in triangulos:
            a,b,c=(puntos[i] for i in [ia,ib,ic]);u=[x-y for x,y in zip(b,a)];v=[x-y for x,y in zip(c,a)]
            normal=tuple(u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3] for i in range(3));l=math.sqrt(sum(i*i for i in normal))
            for p in (a,b,c):
                nrm=tuple(round(i/l,6) for i in normal);key=(p,nrm,color,hueso)
                if key not in cache:
                    cache[key]=len(datos[0]);datos[0].append(p);datos[1].append(nrm)
                    datos[2].append(color);datos[3].append((hueso,0,0,0));datos[4].append((1,0,0,0))
                datos[5].append((cache[key],))
    def cota(filas,lados,tinte,hueso):
        puntos=[];tris=[]
        for x,y,z,rx,rz in filas:
            for j in range(lados):
                ang=2*math.pi*j/lados;puntos.append((x+rx*math.cos(ang),y,z+rz*math.sin(ang)))
        for k in range(len(filas)-1):
            for j in range(lados):
                a=k*lados+j;b=k*lados+(j+1)%lados;tris.extend([(a,a+lados,b),(b,a+lados,b+lados)])
        fin=len(puntos)-lados
        for j in range(1,lados-1):tris.extend([(0,j,j+1),(fin,fin+j+1,fin+j)])
        poly(puntos,tris,tinte,hueso)
    def caja(x,y,z,dx,dy,dz,color,bone):
        pts=[(x+i*dx/2,y+j*dy/2,z+k*dz/2) for i in (-1,1) for j in (-1,1) for k in (-1,1)]
        caras=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
        poly(pts,[(a,b,c) for i,j,k,l in caras for a,b,c in [(i,j,k),(i,k,l)]],color,bone)
    n=6 if lejos else 10
    # Visera de cuero ahumado sobre casco corto de chapa; la frente sobresale del visor.
    cota([(.202,.884,0,.150,.157),(.208,.925,0,.156,.159),(.187,.98,0,.129,.135),(.174,1.016,0,.066,.079)],n,'525965',2)
    cota([(.239,.891,0,.190,.174),(.235,.907,0,.199,.178)],n,'b07955',2)
    caja(.278,.934,.103,.08,.029,.035,'deab65',2)
    # Mandíbula expuesta y barbiquejo con hebilla: no dependen de luz emisiva.
    cota([(.295,.746,0,.046,.069),(.290,.769,0,.078,.099),(.287,.791,0,.070,.103)],n,'658a76',2)
    caja(.359,.788,0,.016,.014,.078,'35434b',2)
    for signo,brazo in [(1,4),(-1,6)]:
        caja(.115,.673,signo*.168,.089,.092,.057,'473f46',1)
        caja(.158,.684,signo*.169,.016,.040,.072,'edbd75',1)
        # Placa estampada del guante: una isla de metal y fuelle de goma.
        caja(.187,.289,signo*.369,.092,.046,.113,'405260',brazo)
        caja(.213,.308,signo*.381,.053,.027,.093,'c4a683',brazo)
    caja(-.023,.51,.222,.122,.139,.059,'7d5847',1)
    caja(-.024,.558,.256,.136,.045,.030,'c38754',1)
    # Sustituir sólo los seis streams geométricos; los streams de animación se copian intactos.
    for i,fmt,values in zip(ids,formatos,datos):
        a=acc[i]; v=vistas[a['bufferView']];v['byteLength']=len(values)*struct.calcsize('<'+fmt)
        v['_nuevo']=b''.join(struct.pack('<'+fmt,*vs) for vs in values);a['count']=len(values)
    acc[ids[0]]['min']=[min(p[i] for p in datos[0]) for i in range(3)]
    acc[ids[0]]['max']=[max(p[i] for p in datos[0]) for i in range(3)]
    nuevo=bytearray()
    for v in vistas:
        while len(nuevo)%4:nuevo.append(0)
        ini=v.get('byteOffset',0);contenido=v.pop('_nuevo',None)
        if contenido is None:contenido=binario[ini:ini+v['byteLength']]
        v['byteOffset']=len(nuevo);nuevo.extend(contenido)
    doc['buffers'][0]['byteLength']=len(nuevo)
    while len(nuevo)%4:nuevo.append(0)
    j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    dst.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(nuevo))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(nuevo),b'BIN\0')+nuevo)
    print(dst.name,len(datos[5])//3,len(dst.read_bytes()))
for lejos in (False,True):vestir(lejos)
