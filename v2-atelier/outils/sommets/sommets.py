import numpy as np,math,os
from lire import dem; from scipy.ndimage import map_coordinates
# h : hauteur (m) ; az : d'où l'on regarde ; loin : jusqu'où descend la vue (km) ; large : la montagne est resserrée d'autant ; neige : décalage de la limite des neiges
S={'table':dict(la=-33.9673,lo=18.4253,h=1086,az=352,loin=14,neige=9),
'ventoux':dict(la=44.1739,lo=5.2787,h=1910,az=215,loin=45,large=1.5,neige=2.6),
'canigou':dict(la=42.5189,lo=2.4566,h=2785,az=50,loin=50,large=1.1,neige=.6),
'fuji':dict(la=35.3607,lo=138.7274,h=3776,az=172,loin=45,large=1.7,neige=.8),
'blanc':dict(la=45.8326,lo=6.8652,h=4807,az=305,loin=150,large=1.1),
'kili':dict(la=-3.0758,lo=37.3533,h=5895,az=150,loin=160,large=1.6,neige=2.6),
'everest':dict(la=27.9881,lo=86.9250,h=8849,az=210,loin=137)}
def alti(n):
    Z=S[n];e=Z['h']/8849*Z.get('large',1.);R=24*e;z=min(14,12+round(math.log2(1/e)));F=Z['loin']*1.06+2;zf=10 if F>70 else 11;az=math.radians(Z['az']);f=f'dem_{n}.npz'
    # le lointain, centré à mi-chemin de la vue ; le proche, autour du sommet
    d0=Z['loin']/2;cl=Z['la']+d0*math.cos(az)/111.;co=Z['lo']+d0*math.sin(az)/(111.32*math.cos(math.radians(Z['la'])));G=Z['loin']/2+R*.6+3
    if not os.path.exists(f): np.savez(f,g=dem(cl,co,G,2000,z=zf),p=dem(Z['la'],Z['lo'],R,1600,z=z))
    q=np.load(f);g,p=q['g'],q['p'];print(n,'proche',p.max(),'z',z)
    def alt(E,N):
        kx=111.32*math.cos(math.radians(Z['la']));i=(E-(co-Z['lo'])*kx)/G;j=(N-(cl-Z['la'])*111.)/G;m=1999/2;a=map_coordinates(g,[m-j*m,m+i*m],order=1,mode='nearest');k=1599/2;b=map_coordinates(p,[k-N/R*k,k+E/R*k],order=1,mode='nearest');w=np.clip((R*.96-np.maximum(abs(E),abs(N)))/(R*.12),0,1);return a*(1-w)+b*w
    return alt
