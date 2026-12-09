"""Build a compact, detailed JWB STUDIO orbit sculpture as a web-ready GLB."""
from __future__ import annotations
import json, math, struct
from pathlib import Path

OUT = Path(__file__).resolve().parent / 'jwb-orbit-studio.glb'
materials = [
    {"name":"Midnight Titanium","pbrMetallicRoughness":{"baseColorFactor":[0.025,0.055,0.095,1],"metallicFactor":0.84,"roughnessFactor":0.24}},
    {"name":"Brushed Silver","pbrMetallicRoughness":{"baseColorFactor":[0.61,0.76,0.83,1],"metallicFactor":0.88,"roughnessFactor":0.2}},
    {"name":"JWB Teal Enamel","pbrMetallicRoughness":{"baseColorFactor":[0.07,0.76,0.66,1],"metallicFactor":0.68,"roughnessFactor":0.19}},
    {"name":"Warm Champagne","pbrMetallicRoughness":{"baseColorFactor":[0.97,0.54,0.2,1],"metallicFactor":0.8,"roughnessFactor":0.22}},
    {"name":"Deep Blue Glass","pbrMetallicRoughness":{"baseColorFactor":[0.08,0.25,0.69,0.78],"metallicFactor":0.38,"roughnessFactor":0.12},"alphaMode":"BLEND","doubleSided":True},
    {"name":"Pearl Core","pbrMetallicRoughness":{"baseColorFactor":[0.58,0.96,0.9,1],"metallicFactor":0.42,"roughnessFactor":0.14}},
]
parts = {i:{'positions':[],'normals':[],'indices':[]} for i in range(len(materials))}

def norm(v):
    l=math.sqrt(sum(x*x for x in v)) or 1
    return tuple(x/l for x in v)

def transform(p, center, rot, scale=(1,1,1)):
    x,y,z=(p[i]*scale[i] for i in range(3))
    ax,ay,az=rot
    # X, then Y, then Z
    cy,sy=math.cos(ax),math.sin(ax); y,z=y*cy-z*sy,y*sy+z*cy
    cx,sx=math.cos(ay),math.sin(ay); x,z=x*cx+z*sx,-x*sx+z*cx
    cz,sz=math.cos(az),math.sin(az); x,y=x*cz-y*sz,x*sz+y*cz
    return (x+center[0],y+center[1],z+center[2])

def push(material, verts, faces, normals=None, center=(0,0,0), rot=(0,0,0), scale=(1,1,1)):
    group=parts[material]; base=len(group['positions'])
    transformed=[transform(v,center,rot,scale) for v in verts]
    group['positions'].extend(transformed)
    if normals:
        # normals are rotated but not translated/scaled; meshes use uniform scaling in the actual call sites
        transformed_normals=[norm(transform(n,(0,0,0),rot)) for n in normals]
    else:
        transformed_normals=[(0,0,0) for _ in transformed]
        for face in faces:
            a,b,c=(transformed[i] for i in face[:3])
            u=(b[0]-a[0],b[1]-a[1],b[2]-a[2]); v=(c[0]-a[0],c[1]-a[1],c[2]-a[2])
            n=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
            for idx in face:
                old=transformed_normals[idx]
                transformed_normals[idx]=tuple(old[j]+n[j] for j in range(3))
        transformed_normals=[norm(n) for n in transformed_normals]
    group['normals'].extend(transformed_normals)
    for face in faces:
        if len(face)==3: group['indices'].extend(base+i for i in face)
        else:
            for k in range(1,len(face)-1): group['indices'].extend((base+face[0],base+face[k],base+face[k+1]))

def sphere(material, center, radius, lat=24, lon=40, scale=(1,1,1)):
    verts=[]; normals=[]
    for i in range(lat+1):
        theta=math.pi*i/lat
        for j in range(lon+1):
            phi=2*math.pi*j/lon
            n=(math.sin(theta)*math.cos(phi),math.cos(theta),math.sin(theta)*math.sin(phi))
            verts.append(tuple(c*radius for c in n)); normals.append(n)
    faces=[]
    for i in range(lat):
        for j in range(lon):
            a=i*(lon+1)+j; b=a+lon+1
            if i: faces.append((a,b,a+1))
            if i<lat-1: faces.append((a+1,b,b+1))
    push(material,verts,faces,normals,center,scale=scale)

def torus(material, center, major, minor, rot=(0,0,0), seg=96, tube=14):
    verts=[]; normals=[]; faces=[]
    for i in range(seg+1):
        a=2*math.pi*i/seg
        for j in range(tube+1):
            b=2*math.pi*j/tube
            n=(math.cos(a)*math.cos(b),math.sin(b),math.sin(a)*math.cos(b))
            verts.append(((major+minor*math.cos(b))*math.cos(a),minor*math.sin(b),(major+minor*math.cos(b))*math.sin(a)))
            normals.append(n)
    for i in range(seg):
        for j in range(tube):
            a=i*(tube+1)+j; b=a+tube+1
            faces.extend(((a,a+1,b),(a+1,b+1,b)))
    push(material,verts,faces,normals,center,rot)

def cylinder(material, y0, y1, r0, r1, segments=72, x=0, z=0):
    verts=[]; normals=[]; faces=[]
    for y,r in ((y0,r0),(y1,r1)):
        for i in range(segments):
            a=2*math.pi*i/segments; verts.append((r*math.cos(a),y,r*math.sin(a))); normals.append((math.cos(a),0,math.sin(a)))
    for i in range(segments):
        j=(i+1)%segments; faces.extend(((i,j,segments+i),(j,segments+j,segments+i)))
    push(material,verts,faces,normals,(x,0,z))
    # Separate flat caps retain the machined hard edge.
    for y,r,up in ((y0,r0,False),(y1,r1,True)):
        cap=[(0,y,0)]+[(r*math.cos(2*math.pi*i/segments),y,r*math.sin(2*math.pi*i/segments)) for i in range(segments)]
        cn=[(0,1 if up else -1,0)]*len(cap)
        cf=[]
        for i in range(segments):
            j=(i+1)%segments
            cf.append((0,1+i,1+j) if up else (0,1+j,1+i))
        push(material,cap,cf,cn,(x,0,z))

def octa(material, center, radius, rot=(0,0,0)):
    v=[(0,radius,0),(radius,0,0),(0,0,radius),(-radius,0,0),(0,0,-radius),(0,-radius,0)]
    f=[(0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4)]
    push(material,v,f,center=center,rot=rot)

# Precision-machined, stacked display plinth with contrasting lathed trim.
cylinder(0,0.02,0.14,.63,.63)
cylinder(1,0.14,0.18,.61,.60)
torus(3,(0,.155,0),.58,.012)
cylinder(0,.18,.27,.49,.49)
cylinder(2,.27,.295,.47,.45)
torus(1,(0,.286,0),.435,.012)
cylinder(0,.295,.39,.33,.31)
cylinder(1,.39,.415,.31,.29)
torus(2,(0,.405,0),.285,.012)
# Central luminous enamel orb and faceted optical shell.
sphere(2,(0,1.12,0),.42,32,56)
sphere(5,(0,1.12,0),.30,28,48,scale=(1.0,1.0,.96))
octa(4,(0,1.12,0),.51,(.20,.12,.10))
# Three independently tilted precision orbital bands.
torus(1,(0,1.12,0),.77,.035,(math.radians(59),math.radians(8),math.radians(-12)),120,16)
torus(2,(0,1.12,0),.84,.019,(math.radians(20),math.radians(52),math.radians(18)),120,12)
torus(3,(0,1.12,0),.91,.012,(math.radians(87),math.radians(-18),math.radians(34)),120,10)
torus(1,(0,1.12,0),.48,.012,(math.radians(90),0,0),96,10)
# Floating satellites: anodized beads, gold collars, and inset blue gems.
for pos,r,mat in [((.70,1.54,.11),.105,3),((-.71,1.42,-.08),.083,1),((.08,.55,.80),.075,2),((-.23,1.89,.12),.06,1)]:
    sphere(mat,pos,r,16,28)
    torus(3 if mat!=3 else 1,pos,r*.78,.012,(math.radians(90),0,0),48,8)
# Small precision markers around the lower equatorial band.
for i in range(12):
    a=2*math.pi*i/12
    p=(.86*math.cos(a),1.12+.86*math.sin(a),0)
    sphere(3 if i%3==0 else 1,p,.022 if i%3==0 else .014,10,16)
# Top finial, collar and paired luminous rings.
cylinder(1,1.48,1.57,.07,.052,48)
torus(3,(0,1.54,0),.06,.009,(math.radians(90),0,0),48,8)
sphere(3,(0,1.64,0),.075,18,28)
torus(2,(0,1.12,0),.34,.008,(0,0,0),80,8)

# Assemble a compact GLB with one node per material for fast browser loading.
bin_data=bytearray(); views=[]; accessors=[]; mesh_primitives=[]
def align4():
    while len(bin_data)%4: bin_data.append(0)
def add_accessor(values,component_type,components,type_name,target=None,include_bounds=False):
    align4(); offset=len(bin_data)
    fmt={5126:'f',5123:'H',5125:'I'}[component_type]
    flat=[x for row in values for x in row] if components>1 else values
    bin_data.extend(struct.pack('<'+fmt*len(flat),*flat))
    length=len(bin_data)-offset
    view={'buffer':0,'byteOffset':offset,'byteLength':length}
    if target: view['target']=target
    view_index=len(views); views.append(view)
    acc={'bufferView':view_index,'componentType':component_type,'count':len(values),'type':type_name}
    if include_bounds:
        cols=list(zip(*values)); acc['min']=[min(c) for c in cols]; acc['max']=[max(c) for c in cols]
    accessor_index=len(accessors); accessors.append(acc); return accessor_index

for mid,g in parts.items():
    if not g['indices']: continue
    pos=add_accessor(g['positions'],5126,3,'VEC3',34962,True)
    nor=add_accessor(g['normals'],5126,3,'VEC3',34962)
    maxidx=max(g['indices']); itype=5123 if maxidx<65536 else 5125
    ind=add_accessor(g['indices'],itype,1,'SCALAR',34963)
    mesh_primitives.append({'material':mid,'attributes':{'POSITION':pos,'NORMAL':nor},'indices':ind,'mode':4})

nodes=[{'name':'JWB Orbit Sculpture · main model','children':list(range(1,len(mesh_primitives)+1))}]
meshes=[]
for idx,primitive in enumerate(mesh_primitives):
    mid=primitive['material']
    nodes.append({'name':materials[mid]['name'],'mesh':idx})
    meshes.append({'name':materials[mid]['name'],'primitives':[primitive]})
root={'asset':{'version':'2.0','generator':'JWB STUDIO procedural Cinema 4D style model builder'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'meshes':meshes,'materials':materials,'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':len(bin_data)}]}
json_bytes=json.dumps(root,separators=(',',':'),ensure_ascii=False).encode('utf-8')
json_bytes+=b' '*((4-len(json_bytes)%4)%4)
bin_data.extend(b'\0'*((4-len(bin_data)%4)%4))
total=12+8+len(json_bytes)+8+len(bin_data)
OUT.parent.mkdir(parents=True,exist_ok=True)
with OUT.open('wb') as f:
    f.write(struct.pack('<4sII',b'glTF',2,total))
    f.write(struct.pack('<I4s',len(json_bytes),b'JSON')); f.write(json_bytes)
    f.write(struct.pack('<I4s',len(bin_data),b'BIN\0')); f.write(bin_data)
print(f'Wrote {OUT} ({OUT.stat().st_size:,} bytes; {len(mesh_primitives)} material meshes)')

