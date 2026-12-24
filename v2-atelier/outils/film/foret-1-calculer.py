# LA FORÊT DU FILM (v2/annee/foret.webp), 1 sur 2 : calcule quatre sapins, une touffe d'herbe et le poteau d'un départ de randonnée, éclairés par le soleil du soir de l'escale.
# `pip install bpy numpy pillow` (Blender en bibliothèque), puis `python foret-1-calculer.py <dossier de travail>`, puis foret-2-assembler.py. Une demi-minute sur quatre cœurs.
import bpy,numpy as np,sys,math
DOS=sys.argv[1].rstrip('/')+'/'
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=False;S.render.film_transparent=True;S.view_settings.view_transform='Raw'
S.render.image_settings.file_format='OPEN_EXR';S.cycles.max_bounces=5
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground');
out=[n for n in w.node_tree.nodes if n.type=='OUTPUT_WORLD'] or [w.node_tree.nodes.new('ShaderNodeOutputWorld')]
w.node_tree.links.new(bg.outputs[0],out[0].inputs[0]);bg.inputs[0].default_value=(.10,.15,.30,1);bg.inputs[1].default_value=1.5
from mathutils import Vector
L=bpy.data.lights.new('s','SUN');L.energy=24;L.color=(1,.46,.2);L.angle=.03;lo=bpy.data.objects.new('s',L);S.collection.objects.link(lo);lo.rotation_euler=Vector((-.9,-.12,.27)).to_track_quat('Z','Y').to_euler()
cd=bpy.data.cameras.new('c');cd.type='ORTHO';cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam
def mat(nom,c1,c2,tr=0,ech=3):
    m=bpy.data.materials.new(nom);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');d=t.nodes.new('ShaderNodeBsdfDiffuse');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=ech;r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.35;r.color_ramp.elements[1].position=.68;r.color_ramp.elements[0].color=(*c1,1);r.color_ramp.elements[1].color=(*c2,1)
    g=t.nodes.new('ShaderNodeNewGeometry');t.links.new(g.outputs['Position'],n.inputs['Vector']);t.links.new(n.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],d.inputs[0])
    if tr:
        l=t.nodes.new('ShaderNodeBsdfTranslucent');t.links.new(r.outputs[0],l.inputs[0]);x=t.nodes.new('ShaderNodeMixShader');x.inputs[0].default_value=tr;t.links.new(d.outputs[0],x.inputs[1]);t.links.new(l.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0])
    else:t.links.new(d.outputs[0],o.inputs[0])
    return m
AIG=mat('a',(.030,.055,.018),(.17,.20,.05),.4);ECO=mat('e',(.05,.03,.02),(.17,.10,.065),0,9);HER=mat('h',(.05,.08,.018),(.20,.20,.05),.4);BOIS=mat('b',(.10,.055,.03),(.24,.14,.08),0,14);JAUNE=mat('j',(.75,.42,.02),(.85,.52,.04),0,5)
def mesh(V,F,m):
    me=bpy.data.meshes.new('m');me.from_pydata(V,[],F);o=bpy.data.objects.new('m',me);me.materials.append(m);S.collection.objects.link(o);return o
def tris(P,m):  # P: n,3,3
    n=len(P);me=bpy.data.meshes.new('m');me.vertices.add(3*n);me.vertices.foreach_set('co',P.reshape(-1).astype('f'));me.loops.add(3*n);me.loops.foreach_set('vertex_index',np.arange(3*n,dtype='i'));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(0,3*n,3,dtype='i'));me.update(calc_edges=True);me.materials.append(m);o=bpy.data.objects.new('m',me);S.collection.objects.link(o);return o
def tronc(r,h,m=ECO,n=14,pen=0,eva=.5):
    V=[];F=[]
    for j in range(13):
        y=h*j/12;q=r*(1-y/h*.96)*(1+eva*math.exp(-y*2.2))
        for i in range(n):a=2*math.pi*i/n;V.append((math.cos(a)*q+pen*y*y,math.sin(a)*q,y))
    for j in range(12):
        for i in range(n):F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    return mesh(V,F,m)
def brins(a,b,n,lon,lar,R,tombe):  # le long de a->b, n aiguilles en touffes
    k=len(a);u=R.random((k,n));c=a[:,None]+(b-a)[:,None]*u[...,None];d=(b-a)/np.linalg.norm(b-a,axis=1,keepdims=True)
    v=R.normal(size=(k,n,3));v=v+d[:,None]*1.1;v[...,2]-=tombe;v/=np.linalg.norm(v,axis=2,keepdims=True);s=np.cross(v,R.normal(size=(k,n,3)));s/=np.linalg.norm(s,axis=2,keepdims=True)
    l=lon*(.6+.8*R.random((k,n,1)));return np.stack([c-s*lar,c+s*lar,c+v*l],2).reshape(-1,3,3)
def sapin(g,h,larg,nu,serre):
    R=np.random.default_rng(g);tronc(h*.0125,h*.985);T=[];Bo=[]
    n=int(h*3.1*serre)
    for j in range(n):
        y=h*(nu+(1-nu)*(j/n)**.93);t=(y-h*nu)/(h*(1-nu));l0=larg*(1-t)**.82*(.35+.65*min(1,t*7+.25))+.03
        for b in range(int(R.integers(5,9))):
            if R.random()<.08+.25*(t<.12):continue
            an=R.random()*6.283;l=l0*(.55+.6*R.random());pt=[];m=7
            for i in range(m+1):
                x=i/m*l;pt.append((math.cos(an)*x,math.sin(an)*x,y+x*(.34*t-.10)-.20*x*x/max(l,.4)*(1.3-t)+.10*l*(i/m)**4))
            pt=np.array(pt);T.append((pt[:-1],pt[1:]))
            # rameaux
            for i in range(1,m+1):
                for s in(-1,1):
                    q=l*(.36*(1-i/m)+.10)*(.7+.6*R.random());d=pt[i]-pt[i-1];d/=np.linalg.norm(d);z=np.cross(d,(0,0,1))*s;e=pt[i]+(d*.75+z)*q*.8;e[2]-=q*.28;T.append((pt[i:i+1],e[None]))
    A=np.concatenate([t[0] for t in T]);B=np.concatenate([t[1] for t in T]);L=np.linalg.norm(B-A,axis=1);dens=26
    tris(np.concatenate([brins(A,B,dens,.17,.011,R,.45),brins(A,B,8,.26,.013,R,1.0)]),AIG)
    # bois des branches
    s=np.zeros_like(A);s[:,2]=.016;tris(np.stack([A-s,A+s,B],1),ECO)
def herbe(g):
    R=np.random.default_rng(g);n=5200;x=R.normal(0,.62,n);y=R.normal(0,.3,n);h=(.22+.62*R.random(n)**1.6)*np.exp(-(x/1.15)**2);a=R.random(n)*6.283;p=.1+.55*R.random(n)**1.5
    P=[];b=np.stack([x,y,0*x],1);d=np.stack([np.cos(a),np.sin(a),0*a],1);la=np.stack([-np.sin(a),np.cos(a),0*a],1)*.0075
    for i in range(3):
        f=lambda k:b+d*(h*p*k*k)[:,None]+np.array([0,0,1])*(h*k*(1-.25*p*k))[:,None]
        A,B=f(i/3),f((i+1)/3);wa,wb=la*(1-i/3),la*(1-(i+1)/3);P+=[np.stack([A-wa,A+wa,B+wb],1),np.stack([A-wa,B+wb,B-wb],1)]
    tris(np.concatenate(P),HER)
    # fougères
    A=[];B=[]
    for k in range(9):
        an=R.random()*6.283;l=.55+.5*R.random();o=np.array([R.normal(0,.3),R.normal(0,.15),0]);prev=o
        for i in range(1,23):
            t=i/22;c=o+np.array([math.cos(an)*l*t,math.sin(an)*l*t,l*(1.25*t-1.0*t*t)]);w=.20*math.sin(math.pi*min(1,t*.93+.07))*l;z=np.array([-math.sin(an),math.cos(an),-.15])
            for s in(-1,1):A.append(c);B.append(c+z*s*w+(c-prev)*1.2)
            prev=c
    A=np.array(A);B=np.array(B);tris(brins(A,B,14,.05,.012,R,.1),HER)
def poteau():
    o=tronc(.05,2.3,BOIS,10,0,0)
    for y,s,l in((2.02,1,.92),(1.74,-1,.78),(1.48,1,.70)):
        p=[(-.12*s,y-.09),(l*s-.13*s,y-.09),(l*s,y),(l*s-.13*s,y+.09),(-.12*s,y+.09)]
        V=[(a,-.075,b) for a,b in p]+[(a,-.045,b) for a,b in p];F=[(0,1,2,3,4),(9,8,7,6,5)]+[(i,(i+1)%5,5+(i+1)%5,5+i) for i in range(5)];mesh(V,F,JAUNE)
    m=mat('n',(.03,.03,.03),(.05,.05,.05));bl=mat('bl',(.8,.8,.8),(.9,.9,.9));ro=mat('ro',(.6,.02,.02),(.65,.03,.03))
    for a,q in((1.12,bl),(1.05,ro)):mesh([(-.05,-.062,a),(.05,-.062,a),(.05,-.062,a+.055),(-.05,-.062,a+.055)],[(0,1,2,3)],q)
def rendre(nom,W,H,ech,cz):
    cd.ortho_scale=ech;cam.location=(0,-40,cz);cam.rotation_euler=(math.pi/2,0,0);S.render.resolution_x=W;S.render.resolution_y=H;S.render.filepath=DOS+nom+'.exr';bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(DOS+nom+'.exr');a=np.empty(W*H*4,'f');im.pixels.foreach_get(a);a=a.reshape(H,W,4)[::-1];np.save(DOS+nom,a)
def vider():
    for o in list(S.collection.objects):
        if o.type=='MESH':me=o.data;bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
for nom,f in {'t0':lambda:sapin(3,22,3.3,.05,1),'t1':lambda:sapin(8,24,2.7,.16,.9),'t2':lambda:sapin(21,20,3.0,.02,1.15),'t3':lambda:sapin(33,25,2.9,.36,.8),'herbe':lambda:herbe(5),'poteau':poteau}.items():
    vider();f()
    if nom[0]=='t':rendre(nom,384,1024,26,12.75)
    elif nom=='herbe':rendre(nom,512,512,2.6,1.22)
    else:rendre(nom,512,512,2.6,1.25)
    print(nom,'ok',flush=True)
