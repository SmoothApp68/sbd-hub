# Où sont les mots et la jauge d'une carte : bornes en dp, jauge = la plus longue ligne ambre.
import re, sys
from PIL import Image
img, xml, densite = sys.argv[1], sys.argv[2], float(sys.argv[3]) / 160
im = Image.open(img).convert('RGB'); L, H = im.size; px = im.load()
for c, nom in (((255, 184, 56), 'sombre'), ((240, 154, 0), 'clair')):
    r = []
    for y in range(H):
        x = 0
        while x < L:
            d = x
            while x < L and all(abs(a - b) < 10 for a, b in zip(px[x, y], c)): x += 1
            if x - d > 25: r.append((y, d, x - d))
            x += 1
    if r:
        m = max(r, key=lambda t: t[2]); h = sum(1 for t in r if abs(t[2] - m[2]) < 8 and abs(t[0] - m[0]) < 40)
        print(f"   ambre {nom} : largeur {m[2]/densite:.0f} dp, hauteur {h/densite:.1f} dp, y {m[0]/densite:.0f}", end=' ;')
        print(' fond au-dessus :', px[m[1], max(0, m[0] - 60)])
s = open(xml, errors='replace').read()
for n in re.findall(r'<node [^>]*>', s):
    g = lambda k: (re.search(k + r'="([^"]*)"', n) or [0, ''])[1]
    if 'app.trainbase:id/repos' in g('resource-id') or g('text') in ('−15 s', '+15 s', 'Passer', 'Trainbase', '−15 S', '+15 S', 'PASSER'):
        b = [int(v) / densite for v in re.findall(r'\d+', g('bounds'))]
        print(f"   {g('resource-id').split('/')[-1]:16} « {g('text')} » x {b[0]:.0f}-{b[2]:.0f} y {b[1]:.0f}-{b[3]:.0f} (haut {b[3]-b[1]:.0f})")
