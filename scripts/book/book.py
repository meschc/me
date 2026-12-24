# Раскрытая книга сверху: крышка слева, блок страниц справа. Рендер двумя слоями: бумага и крышка
import bpy,sys,math,random,numpy as np
A=float(sys.argv[1]);S=int(sys.argv[2]);H=int(sys.argv[3]);out=sys.argv[4]   # ширина/высота, лучи, высота книги в px, имя
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;random.seed(4)
W=A;TH=.115;BT=.017;SQ=.013    # высота книги = 1, блок, толщина крышки, кант
def mat(n,c,r=.85,bump=0,sc_=300,col2=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Specular IOR Level'].default_value=.25
    tc=t.nodes.new('ShaderNodeTexCoord');nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=sc_;nz.inputs['Detail'].default_value=6;t.links.new(tc.outputs['Object'],nz.inputs['Vector'])
    if bump:
        bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.002;t.links.new(nz.outputs['Fac'],bp.inputs['Height']);t.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    return m
paper=mat('p',(.90,.878,.825),.9,.35,220);edge=mat('e',(.84,.80,.72),.95,.2,400);E3=[mat('e%d'%k,c,.95) for k,c in enumerate([(.88,.85,.78),(.66,.61,.52),(.80,.76,.68),(.50,.45,.37)])];cov=mat('c',(.8,.8,.8),.55,.3,420)
def obj(n,v,f,m,smooth=True):
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=smooth
    return o
def sheet(n,X,Z,y0,y1,m,ny=24,wav=None,th=.0009):
    v=[];f=[];k=len(X)
    for j in range(ny+1):
        t=j/ny
        for i in range(k):v.append((X[i],y0+(y1-y0)*t,Z[i]+(wav(i/(k-1),t) if wav else 0)))
    for j in range(ny):
        for i in range(k-1):a=j*k+i;f.append((a,a+1,a+k+1,a+k))
    o=obj(n,v,f,m)
    if th:s=o.modifiers.new('s','SOLIDIFY');s.thickness=th;s.offset=-1;q=o.modifiers.new('e','EDGE_SPLIT');q.split_angle=.6
    return o
def board(x0,x1,y0,y1,z0,z1,m,b=.005):
    v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)];f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=obj('b',v,f,m,False);q=o.modifiers.new('b','BEVEL');q.width=b;q.segments=4;return o
# кривая верхней страницы: от корешка поднимается, дальше почти ровно, у края чуть опускается
def curve(top,ext,N=60):
    X=[];Z=[]
    for i in range(N+1):
        u=i/N;x=u*ext;z=top*(1-math.exp(-u*11))*(1-.10*u*u)+.004*math.sin(u*3.1)
        X.append(x);Z.append(z)
    return X,Z
# крышки: правая под блоком, левая откинута и лежит
board(.012,W+SQ,-SQ,1+SQ,-BT,0,cov);board(-W-SQ,-.030,-SQ,1+SQ,-BT+.0,.0,cov)
# корешок с желобком
N=16;sp=[(-.034+.05*i/N,-BT*.55-.010*math.sin(math.pi*i/N)) for i in range(N+1)];sheet('spine',[p[0] for p in sp],[p[1]+.004 for p in sp],-SQ,1+SQ,cov,2,None,.006)
# блок: пачки страниц веером
L=84
for i in range(L):
    t=(i+1)/L;top=TH*t;jit=random.choice([-.005,-.002,0,.001,.003]);X,Z=curve(top,W-.002-.050*(t**1.15)+jit,46)
    y=random.uniform(-.0011,.0011);sheet('l',X,[z+.0004 for z in Z],y,1+y,random.choice(E3) if i<L-1 else paper,2,None,.0009)
# форзац: приклеен к левой крышке и переходит через корешок на первую страницу
X=[-W+.004+(W-.034)*i/60 for i in range(61)];Z=[.0034]*61
for i in range(1,14):
    u=i/13;X.append(-.030+.034*u);Z.append(.0034-.006*math.sin(math.pi*u)+.012*u*u)
wv=lambda u,t:.0012*math.sin(u*9+t*4)*math.sin(t*3.1)
sheet('end',X,Z,.006,.994,paper,24,wv,.0008)
# свободный лист: лёгкий изгиб, угол приподнят
X,Z=curve(TH+.004,W-.050,70)
sheet('fly',X,[z+.0045 for z in Z],.0015,.9985,paper,40,lambda u,t:.34*max(0,(u-.62)+(.34-t)*.75)**2*(1 if u>.3 else 0)+.006*math.sin(u*4.2+t*2.6)*u,.0008)
# стол ловит тень
fl=obj('floor',[(-9,-9,-BT-.0005),(9,-9,-BT-.0005),(9,9,-BT-.0005),(-9,9,-BT-.0005)],[(0,1,2,3)],mat('f',(.8,.8,.8)));fl.is_shadow_catcher=True;fl.hide_render=True
def area(x,y,z,s,e,t,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.size=s;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=(x,y,z)
    from mathutils import Vector;o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
area(1.5,2.9,1.7,.7,57,(0,.5,0),(1,.985,.95));area(-2.2,.8,2.4,2.4,13,(0,.5,0),(.95,.97,1))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.5
PAD=.12;c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;c.lens=230;c.clip_end=99;c.sensor_width=36
fw=2*(W+SQ+PAD);fh=1+2*(SQ+PAD);D=fw*230/36;co.location=(0,.5,D)
r=sc.render;r.engine='CYCLES';sc.cycles.samples=S;sc.cycles.use_denoising=True;r.film_transparent=True;r.resolution_y=round(H*fh);r.resolution_x=round(H*fw);r.image_settings.color_mode='RGBA';sc.view_settings.view_transform='Standard';sc.cycles.max_bounces=6
r.threads_mode='AUTO'
r.filepath=out+'.png';bpy.ops.render.render(write_still=True)
# маска крышки: крышка светится, остальное чёрное
def em(m,v):
    t=m.node_tree;e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(v,v,v,1);t.links.new(e.outputs[0],t.nodes['Material Output'].inputs['Surface'])
em(cov,1);em(paper,0);[em(q,0) for q in[edge]+E3];fl.hide_render=True;sc.cycles.samples=24;sc.cycles.use_denoising=False;r.filepath=out+'_m.png';bpy.ops.render.render(write_still=True)
