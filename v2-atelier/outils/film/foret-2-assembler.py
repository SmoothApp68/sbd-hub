# LA FORÊT DU FILM, 2 sur 2 : assemble les six images en une (2048 × 1024 ; couleur en racine carrée, comme la lumière cuite de l'escale). `python foret-2-assembler.py <dossier de travail> <foret.webp>`
import sys
DOS=sys.argv[1].rstrip('/')+'/'
import numpy as np
A=np.zeros((1024,2048,4),'f')
for i in range(4):A[:,384*i:384*i+384]=np.load(DOS+f't{i}.npy')
A[:512,1536:]=np.load(DOS+'herbe.npy');A[512:,1536:]=np.load(DOS+'poteau.npy')
al=np.clip(A[...,3],0,1);c=A[...,:3]/np.maximum(al,1e-3)[...,None]
# dilater la couleur hors du masque
im=c*(al>.02)[...,None];p=(al>.02).astype('f')
from PIL import Image as I
def fl(x,r):
    for ax in(0,1):
        c=np.cumsum(np.pad(x,[(r+1,r) if a==ax else (0,0) for a in(0,1)],mode='edge'),axis=ax);x=(np.take(c,np.arange(2*r+1,c.shape[ax]),ax)-np.take(c,np.arange(0,c.shape[ax]-2*r-1),ax))/(2*r+1)
    return x
for r in(2,6,20):
    q=np.stack([fl(im[...,k].astype('f'),r) for k in range(3)],-1);w=fl(p.astype('f'),r)[...,None];m=(p<=0)&(w[...,0]>1e-4);im[m]=(q/np.maximum(w,1e-4))[m];p[m]=1
e=np.sqrt(np.clip(im/2,0,1));o=(np.dstack([e,al])*255+.5).astype('u1');I.fromarray(o,'RGBA').save(sys.argv[2],quality=72,alpha_quality=70,method=6)
