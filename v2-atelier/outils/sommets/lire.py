# le relief, en tuiles ouvertes (Terrain Tiles, Mapzen et ses sources : crédit dans v2/js/mentions.js)
import math,urllib.request,io,sys,numpy as np
from PIL import Image
def lire(z,x,y):
    for k in range(6):
        try: return urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=20).read()
        except Exception as e: u=e
    raise u
def dem(lat,lon,demi_km,n,z=12):
    k=2**z;T={}
    def px(la,lo): return (lo+180)/360*k*256,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*k*256
    def tuile(x,y):
        if (x,y) not in T:
            d=lire(z,x,y);a=np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(float);T[x,y]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
        return T[x,y]
    cx,cy=px(lat,lon);m=156543.03*math.cos(math.radians(lat))/k;r=demi_km*1000/m
    X=np.linspace(cx-r,cx+r,n);Y=np.linspace(cy-r,cy+r,n);x0,x1,y0,y1=int(X[0]//256),int(X[-1]//256)+1,int(Y[0]//256),int(Y[-1]//256)+1
    A=np.block([[tuile(x,y) for x in range(x0,x1+1)] for y in range(y0,y1+1)])
    fx,fy=X-x0*256,Y-y0*256;i,j=fx.astype(int),fy.astype(int);u,v=(fx-i)[None],(fy-j)[:,None];g=lambda a,b:A[np.ix_(j+a,i+b)]
    return (g(0,0)*(1-u)+g(0,1)*u)*(1-v)+(g(1,0)*(1-u)+g(1,1)*u)*v   # nord en haut
