# Blender, en court : la scène, les nœuds d'un matériau, un soleil, un plan, le calcul d'une image
import bpy, math, numpy as np
from mathutils import Vector
def neuf():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.render.resolution_x=1080; s.render.resolution_y=1920; s.render.resolution_percentage=100
    c=s.cycles; c.device='GPU'; c.samples=96; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_use_gpu=True; c.denoising_input_passes='RGB_ALBEDO_NORMAL'
    c.max_bounces=6; c.diffuse_bounces=2; c.glossy_bounces=4; c.transmission_bounces=4; c.volume_bounces=0; c.transparent_max_bounces=12; c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5; s.render.use_persistent_data=True
    s.view_settings.view_transform='Filmic'; s.view_settings.look='Medium High Contrast'
    s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=95
    w=bpy.data.worlds.new('m'); s.world=w; w.use_nodes=True; b=[n for n in w.node_tree.nodes if n.type=='BACKGROUND'][0]; b.inputs[0].default_value=(0,0,0,1); b.inputs[1].default_value=0
    return s
def lier(o,col=None): bpy.context.scene.collection.objects.link(o); return o
class NT:
    def __init__(s,t): s.t=t
    def n(s,typ,ins=None,out=0,**kw):
        x=s.t.nodes.new(typ)
        for k,v in kw.items(): setattr(x,k,v)
        for k,v in (ins or {}).items(): s.mettre(x.inputs[k],v)
        return x
    def mettre(s,sock,v):
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,sock)
        elif isinstance(v,bpy.types.Node): s.t.links.new([o for o in v.outputs if o.enabled][0],sock)
        else:
            if isinstance(v,(tuple,list)) and len(v)==3 and sock.type=='RGBA': v=(*v,1)
            sock.default_value=v
    def m(s,op,a,b=0.,c=None,cl=False):
        x=s.t.nodes.new('ShaderNodeMath'); x.operation=op; x.use_clamp=cl
        s.mettre(x.inputs[0],a); s.mettre(x.inputs[1],b)
        if c is not None: s.mettre(x.inputs[2],c)
        return x.outputs[0]
    def vm(s,op,a,b=None,sc=None):
        x=s.t.nodes.new('ShaderNodeVectorMath'); x.operation=op; s.mettre(x.inputs[0],a)
        if b is not None: s.mettre(x.inputs[1],b)
        if sc is not None: s.mettre(x.inputs['Scale'],sc)
        return x.outputs['Value'] if op in('LENGTH','DISTANCE','DOT_PRODUCT') else x.outputs[0]
    def ss(s,a,b,x,ta=0.,tb=1.):
        r=s.t.nodes.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.clamp=True
        for i,v in enumerate((x,a,b,ta,tb)): s.mettre(r.inputs[i],v)
        return r.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type=mode; s.mettre(x.inputs['Factor'],f)
        so=[i for i in x.inputs if i.type=='RGBA']; s.mettre(so[0],a); s.mettre(so[1],b); return [o for o in x.outputs if o.type=='RGBA'][0]
    def fmix(s,f,a,b): return s.m('ADD',s.m('MULTIPLY',a,s.m('SUBTRACT',1.,f)),s.m('MULTIPLY',b,f))
    def noise(s,v,sc,det=4,rough=.55,dist=0,dim='3D'):
        x=s.t.nodes.new('ShaderNodeTexNoise'); x.noise_dimensions=dim; s.mettre(x.inputs['Vector'],v); s.mettre(x.inputs['Scale'],sc); x.inputs['Detail'].default_value=det; x.inputs['Roughness'].default_value=rough; x.inputs['Distortion'].default_value=dist; return x.outputs[0]
    def bump(s,h,dist,force=1.,nor=None):
        x=s.t.nodes.new('ShaderNodeBump'); s.mettre(x.inputs['Height'],h); s.mettre(x.inputs['Distance'],dist); s.mettre(x.inputs['Strength'],force)
        if nor is not None: s.mettre(x.inputs['Normal'],nor)
        return x.outputs[0]
    def sep(s,v): x=s.t.nodes.new('ShaderNodeSeparateXYZ'); s.mettre(x.inputs[0],v); return x.outputs
    def att(s,nom,typ='GEOMETRY'): x=s.t.nodes.new('ShaderNodeAttribute'); x.attribute_name=nom; x.attribute_type=typ; return x
def materiau(nom):
    m=bpy.data.materials.new(nom); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); q=NT(t); o=t.nodes.new('ShaderNodeOutputMaterial'); p=t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(p.outputs[0],o.inputs[0]); return m,q,p,o
def pr(q,p,**k):
    N_={'coul':'Base Color','metal':'Metallic','rug':'Roughness','nor':'Normal','em':'Emission Color','emf':'Emission Strength','coat':'Coat Weight','coatr':'Coat Roughness','spec':'Specular IOR Level','sss':'Subsurface Weight','alpha':'Alpha','trans':'Transmission Weight'}
    for a,v in k.items(): q.mettre(p.inputs[N_[a]],v)
def soleil(vers,force,angle=1,coul=(1,1,1)):
    l=bpy.data.lights.new('sol','SUN'); l.energy=force; l.color=coul; l.angle=math.radians(angle); o=lier(bpy.data.objects.new('sol',l)); o.rotation_euler=Vector(vers).to_track_quat('-Z','Y').to_euler(); return o
def plan(nom,t,z=0,mat=None,x=0,y=0):
    me=bpy.data.meshes.new(nom); me.from_pydata([(-t+x,-t+y,z),(t+x,-t+y,z),(t+x,t+y,z),(-t+x,t+y,z)],[],[(0,1,2,3)]); o=lier(bpy.data.objects.new(nom,me))
    if mat: me.materials.append(mat)
    return o
def calculer(sortie,pct,sp):
    s=bpy.context.scene; c=s.cycles; s.render.resolution_percentage=pct; c.samples=sp; c.device='CPU'; s.render.filepath=sortie; bpy.ops.render.render(write_still=True)
