# UNE MONTAGNE, son vrai relief : vue de la plaine (0 m) au sommet, sans perspective, donc une hauteur à l'image = une altitude. python montagne.py <cle> 83 26 (une à trois minutes sur quatre cœurs)
import sys; from scene import *; from sommets import S as SOM,alti; from scipy.ndimage import gaussian_filter,map_coordinates
NOM,PCT,SP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); Z=SOM[NOM]; AZ=math.radians(Z['az']); ECH=Z['h']/8849; NEI=Z.get('neige',0.); alt=alti(NOM); s=neuf(); s.render.use_motion_blur=False; s.view_settings.look='Medium High Contrast'
X=np.arange(-6.2,6.2001,.0105); d=np.concatenate([np.arange(-2.2,20,.02),np.arange(20,137,.075)])[::-1]
XX,DD=np.meshgrid(X,d); KD=ECH*Z.get('large',1.); LX=XX*KD; LD=np.where(DD<20,DD*KD,20*KD+(DD-20)/117*(Z['loin']-20*KD)); H=np.maximum(0,alt(LD*math.sin(AZ)-LX*math.cos(AZ),LD*math.cos(AZ)+LX*math.sin(AZ)))/1000/ECH; u_=np.clip((DD-108)/27,0,1); H=H*(1-u_*u_*(3-2*u_)); H*=1+(8.849/H[:,abs(X)<1].max()-1)*np.clip((H-5)/3,0,1)
rg=np.random.default_rng(4); N=rg.random((512,512))
def br(x,y): return map_coordinates(N,[y%512,x%512],order=1,mode='grid-wrap')
def ride(x,y,n):
    a=.5; o=0; w=1.
    for k in range(n): c=1-abs(2*br(x+31*k,y+17*k)-1); c=c*c*w; w=np.clip(c*2,0,1); o=o+a*c; a*=.52; x,y=x*2.03,y*2.03
    return o
pente=np.hypot(np.gradient(H,X,axis=1),np.gradient(H,d,axis=0)); r=ride(XX*3.1,DD*3.1,6)-.45
H=H+r*(.055+.10*np.clip(pente/1.4,0,1))*np.clip(H/1.,.15,1)*np.where(DD<20,.75,1.25)*np.clip(np.hypot(XX,DD)/.25,0,1)
loc=gaussian_filter(H,(26,70)); creux=np.clip((loc-H)/.45,-1,1)
np.savez('h_'+NOM+'.npz',H=H.astype('f4'),X=X,d=d)
nx,ny=len(X),len(d); P=np.stack([XX,DD*-1.,H],-1).reshape(-1,3).astype('f4'); q=np.arange(nx*ny).reshape(ny,nx); F=np.stack([q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]],-1).reshape(-1,4)
me=bpy.data.meshes.new('m'); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel().astype('i4')); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype='i4')); me.update(); me.shade_smooth()
at=me.attributes.new('creux','FLOAT','POINT'); at.data.foreach_set('value',creux.ravel().astype('f4')); ob=lier(bpy.data.objects.new('m',me)); print('maille',nx,ny)
m,q,p,o=materiau('sol'); me.materials.append(m); g=q.n('ShaderNodeNewGeometry'); G=g.outputs['Position']; x,y,z=q.sep(G); nz=q.sep(g.outputs['Normal'])[2]
n1=q.noise(G,.9,5); n2=q.noise(G,5,7,.62); n3=q.noise(G,38,5,.65); st=q.noise(q.vm('MULTIPLY',G,(.5,.5,9.)),2.4,5,.6)
roc=q.mix(q.ss(.25,.75,q.m('ADD',q.m('MULTIPLY',st,.45),q.m('MULTIPLY',n2,.55))),(.040,.036,.036),(.145,.12,.105)); roc=q.mix(q.ss(.4,.7,n3),roc,(.10,.085,.075))
foret=q.mix(q.ss(.35,.65,n3),(.010,.024,.014),(.040,.066,.028)); champ=q.mix(q.ss(.4,.6,n2),(.11,.10,.05),(.055,.07,.028)); veg=q.mix(q.m('MULTIPLY',q.ss(.80,.93,nz),q.ss(2.3,1.2,z)),foret,champ); lande=q.mix(q.ss(.3,.7,n2),(.10,.075,.045),(.20,.15,.09))
a=q.m('ADD',z,q.m('MULTIPLY',q.m('SUBTRACT',n1,.5),.9)); c=q.mix(q.ss(3.2+NEI,4.0+NEI,a),veg,lande); pe=q.m('ADD',nz,q.m('MULTIPLY',q.m('SUBTRACT',n2,.5),.35)); c=q.mix(q.m('MULTIPLY',q.ss(.72,.50,pe),q.ss(1.5+NEI*.5,3.6+NEI*.5,a)),c,roc)
pe2=q.m('SUBTRACT',pe,q.m('MULTIPLY',q.ss(6.9,7.8,z),.10)); ne=q.m('MULTIPLY',q.ss(.42,.58,q.m('ADD',pe2,q.m('MULTIPLY',q.m('SUBTRACT',n3,.5),.42))),q.ss(4.5+NEI,5.4+NEI,a)); c=q.mix(ne,c,(.86,.88,.93))
pr(q,p,coul=c,rug=q.fmix(ne,.9,.55),spec=.2,nor=q.bump(q.m('ADD',q.m('MULTIPLY',n2,.5),q.m('MULTIPLY',n3,.4)),.035,.9))
# l'air : il s'épaissit vers le bas et avec la distance, la brume dort dans les creux
dist=q.m('ADD',138.,y); dist=q.m('SUBTRACT',138.,q.m('MULTIPLY',y,-1.)); dc=q.m('ADD',y,137.)
tau=q.m('MULTIPLY',q.m('MULTIPLY',dc,.0185),q.m('EXPONENT',q.m('MULTIPLY',z,-.40))); val_=q.m('MULTIPLY',q.ss(.02,.75,q.m('ADD',q.att('creux').outputs['Fac'],q.m('MULTIPLY',q.m('SUBTRACT',q.noise(q.vm('MULTIPLY',G,(.8,.8,2.)),1.,5,.6),.5),.55))),q.ss(5.2,3.0,z)); tau=q.m('ADD',tau,q.m('MULTIPLY',val_,1.5)); h=q.m('SUBTRACT',1.,q.m('EXPONENT',q.m('MULTIPLY',tau,-1.)))
cb=q.mix(q.ss(0.,5.5,z),(.060,.110,.24),(.23,.28,.46)); cb=q.mix(q.m('MULTIPLY',q.ss(-2.,6.,x),q.m('MULTIPLY',q.ss(.5,4.5,z),.55)),cb,(.66,.42,.36)); em=q.n('ShaderNodeEmission',{'Color':cb,'Strength':1.}); mx=q.n('ShaderNodeMixShader',{0:h}); m.node_tree.links.new(p.outputs[0],mx.inputs[1]); m.node_tree.links.new(em.outputs[0],mx.inputs[2]); m.node_tree.links.new(mx.outputs[0],o.inputs[0])
# l'aube, à droite : décembre, le soleil sort à peine
soleil(Vector((-1.,.30,-.17)),6.2,.6,(1,.56,.30)); soleil(Vector((.5,.7,-.9)),.42,60,(.42,.55,1.))
w=s.world.node_tree; q=NT(w); w.nodes.clear(); wn=q.n('ShaderNodeTexCoord').outputs['Window']; u,v,_=q.sep(wn); v=q.m('ADD',q.m('MULTIPLY',v,1.25),q.m('MULTIPLY',q.m('SUBTRACT',u,.5),-.10)); c=q.mix(q.ss(.56,.72,v),(.98,.50,.26),(.42,.30,.42)); c=q.mix(q.ss(.66,1.05,v),c,(.030,.055,.17))
lp=q.n('ShaderNodeLightPath').outputs['Is Camera Ray']; b1=q.n('ShaderNodeBackground',{'Color':c,'Strength':1.}); b2=q.n('ShaderNodeBackground',{'Color':(.20,.30,.58,1),'Strength':.34}); mx=q.n('ShaderNodeMixShader',{0:lp}); o=w.nodes.new('ShaderNodeOutputWorld'); w.links.new(b2.outputs[0],mx.inputs[1]); w.links.new(b1.outputs[0],mx.inputs[2]); w.links.new(mx.outputs[0],o.inputs[0])
HF=8.849/.615; s.render.resolution_y=2400; c=bpy.data.cameras.new('cam'); o=lier(bpy.data.objects.new('cam',c)); s.camera=o; c.type='ORTHO'; c.sensor_fit='VERTICAL'; c.ortho_scale=HF*1.25; c.clip_end=400; o.location=(.35,-139,HF*.625-HF*.075); o.rotation_euler=(math.pi/2,0,0); print('cadre',HF)
# la brume de la plaine, au ras de 0 m
bm=plan('brume',12,0); bm.rotation_euler=(math.pi/2,0,0); bm.location=(0,-138,-10.2); m,q,p,o=materiau('br'); bm.data.materials.append(m); G=q.n('ShaderNodeNewGeometry').outputs['Position']; x,y,z=q.sep(G); al=q.ss(.85,.12,q.m('ADD',z,q.m('MULTIPLY',q.m('SUBTRACT',q.noise(q.vm('MULTIPLY',G,(.35,1,1.6)),1.3,6,.6),.5),.9)))
e=q.n('ShaderNodeEmission',{'Color':q.mix(q.ss(-1.1,.5,z),(.012,.018,.035),(.10,.145,.25)),'Strength':1.}); tr=q.n('ShaderNodeBsdfTransparent'); mx=q.n('ShaderNodeMixShader',{0:al}); L_=m.node_tree.links; L_.new(tr.outputs[0],mx.inputs[1]); L_.new(e.outputs[0],mx.inputs[2]); L_.new(mx.outputs[0],o.inputs[0]); bm.visible_shadow=False; bm.visible_diffuse=False
calculer('nu_'+NOM,PCT,SP)
