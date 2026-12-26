#!/usr/bin/env python3
"""La petite image du geste dans la liste des exercices de Programme (`v2/vignettes/<slug>.webp`, 144 px).

Recadrée autour des muscles allumés de l'image existante (`v2/widget/<slug>.webp`) et éclaircie : à 48 px, une machine
entière ne laisse rien voir du geste. À rejouer après `images-widget.js` :  python3 v2-atelier/outils/vignettes-du-geste.py
"""
import glob
import os

import numpy as np
from PIL import Image, ImageEnhance

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../v2')
COTE = 144
PART = .56        # la part de l'image gardée autour des muscles
CLARTE = 1.6


def vignette(chemin):
    im = Image.open(chemin).convert('RGBA')
    a = np.asarray(im).astype(int)
    bleu = (a[..., 3] > 120) & (a[..., 2] - a[..., 0] > 70)
    plein = bleu if bleu.sum() > 60 else a[..., 3] > 120
    y, x = np.nonzero(plein)
    n = int(im.width * PART)
    gauche = int(min(max(np.median(x) - n / 2, 0), im.width - n))
    haut = int(min(max(np.median(y) - n * .45, 0), im.height - n))
    v = im.crop((gauche, haut, gauche + n, haut + n)).resize((COTE, COTE), Image.LANCZOS)
    clair = ImageEnhance.Brightness(v.convert('RGB')).enhance(CLARTE)
    clair.putalpha(v.getchannel('A'))
    return clair


if __name__ == '__main__':
    for f in sorted(glob.glob(os.path.join(RACINE, 'widget', '*.webp'))):
        vignette(f).save(os.path.join(RACINE, 'vignettes', os.path.basename(f)), quality=78, method=6)
