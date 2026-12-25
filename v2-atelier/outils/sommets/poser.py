# des images et des chemins aux fichiers du film : python poser.py <dossier v2/annee>
import json,sys; from PIL import Image; from sommets import S
from route import route
D=sys.argv[1]; L=[]
for n in S:
    Image.open(f'nu_{n}.jpg').convert('RGB').save(f'{D}/sommet-{n}.webp',quality=88,method=6); L.append(f"  {n}: {json.dumps(route(n),separators=(',',':'))}")
open(f'{D}/sommets.js','w').write("// LES CHEMINS DES SEPT MONTAGNES (fabriqué par v2-atelier/outils/sommets/poser.py, ne pas écrire à la main) : la place du chemin, en millièmes de la largeur de l'image, à 121 hauteurs\n// égales, du niveau de la mer au sommet. Il passe par où le relief est le plus doux.\nvar SOMMETS = {\n"+',\n'.join(L)+"\n};\n")
