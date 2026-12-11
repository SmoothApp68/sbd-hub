"""Référence Python de la recherche d'exercice (chantier 126, ECRAN-SAISIE §7 quindecies.11).
Une seule fonction de classement ; les cas de test du JS (cas-126.json) sortent d'ici."""
import json, re, unicodedata

def replier(t):
    """Minuscules, sans accents (les marques combinantes seules partent), et tout ce qui n'est ni lettre ni chiffre
    devient un espace — l'apostrophe typographique comprise (corrigé le 21/10 : `encode('ascii', 'ignore')` l'effaçait,
    « Haussement d’Épaules » donnait « haussement depaules »)."""
    t = ''.join(c for c in unicodedata.normalize('NFD', str(t or '')) if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+', ' ', t).strip()

def a_une_faute(a, b):
    """Au plus une opération : lettre en plus, en moins, changée, deux voisines inversées."""
    if a == b: return True
    la, lb = len(a), len(b)
    if abs(la - lb) > 1: return False
    if la == lb:
        d = [i for i in range(la) if a[i] != b[i]]
        if len(d) == 1: return True
        return len(d) == 2 and d[1] == d[0] + 1 and a[d[0]] == b[d[1]] and a[d[1]] == b[d[0]]
    if la > lb: a, b = b, a
    i = 0
    while i < len(a) and a[i] == b[i]: i += 1
    return a[i:] == b[i + 1:]

MIN_FAUTE = 5
def mot_trouve(m, mots):
    if any(w.startswith(m) for w in mots): return True
    if len(m) < MIN_FAUTE: return False
    return any(w[0] == m[0] and any(a_une_faute(m, w[:len(m) + d]) for d in (-1, 0, 1))
               for w in mots if len(w) >= MIN_FAUTE - 1)

class Index:
    def __init__(self, catalogue, alias):
        self.ex = {e['slug']: e for e in catalogue}
        self.textes = {s: [replier(e['nom'])] for s, e in self.ex.items()}
        self.bruts = {s: [e['nom']] for s, e in self.ex.items()}
        for a in sorted(alias, key=lambda a: a['alias']):
            if a['slug'] in self.textes:
                t = replier(a['alias'])
                if t and t not in self.textes[a['slug']]:
                    self.textes[a['slug']].append(t); self.bruts[a['slug']].append(a['alias'])

    def trouve(self, slug, mots):
        return any(all(mot_trouve(m, t.split()) for m in mots) for t in self.textes[slug])

    def commence(self, slug, mots):
        t = self.textes[slug]
        return 0 if t[0].startswith(mots[0]) else (1 if any(x.startswith(mots[0]) for x in t[1:]) else 2)

def hors_materiel(e, materiel):
    return materiel is not None and e.get('equipement') not in (None, 'aucun') and e['equipement'] not in materiel

def va(e, s, ctx):
    if s in ctx.get('freres', ()): return 0
    return 1 if set(e.get('mp') or []) & set(ctx.get('muscles', ())) else 2

def habitudes_du_materiel(index, faits):
    """Carnet (11/12/2026) : les séances par matériel (`equipement`, « aucun » sans), sommées sur les exercices faits."""
    h = {}
    for s, n in faits.items():
        if s in index.ex and n:
            k = index.ex[s].get('equipement') or 'aucun'
            h[k] = h.get(k, 0) + n
    return h

def cle(index, s, mots, faits, ctx, materiel, ecartes, habitudes=None):
    e = index.ex[s]; n = faits.get(s, 0)
    c = index.commence(s, mots) if mots else 0
    g = 0 if (n or e['nature'] == 'force') and not (not n and e.get('hors_salle')) else (2 if e.get('hors_salle') else 1)
    h = (habitudes or {}).get(e.get('equipement') or 'aucun', 0)
    nom = replier(e['nom'])
    # Carnet (11/12/2026) — le départage avant l'alphabet : le matériel habituel, puis le nom le plus court ; une recherche tapée seulement.
    return (1 if s in ecartes else 0, 0 if c < 2 else 1, g, c, -n, va(e, s, ctx),
            1 if (not n and hors_materiel(e, materiel)) else 0, -h if mots else 0, len(nom) if mots else 0, nom)

def chercher(index, requete, faits=None, ctx=None, materiel=None, ecartes=(), exclu=None, filtre=None, limite=30):
    faits = faits or {}; ctx = ctx or {}
    mots = replier(requete).split()
    l = [s for s in index.ex if s != exclu and (filtre is None or filtre(index.ex[s])) and (not mots or index.trouve(s, mots))]
    h = habitudes_du_materiel(index, faits)
    return sorted(l, key=lambda s: cle(index, s, mots, faits, ctx, materiel, ecartes, h))[:limite]

def memes_muscles(index, muscles, faits, materiel, ecartes, deja, exclu=None, n=5):
    l = [s for s, e in index.ex.items() if e['nature'] == 'force' and set(e.get('mp') or []) & set(muscles)
         and s not in deja and s != exclu and s not in ecartes and not (e.get('hors_salle') and not faits.get(s))]
    l.sort(key=lambda s: (-faits.get(s, 0), 1 if (not faits.get(s) and hors_materiel(index.ex[s], materiel)) else 0, replier(index.ex[s]['nom'])))
    return l[:n]

def propre(index, l, faits, ecartes, exclu=None):
    return [s for s in l if s in index.ex and s not in ecartes and s != exclu and not (index.ex[s].get('hors_salle') and not faits.get(s))]

# ECRAN-SAISIE §7 quindecies.13 (11/12/2026) — LE REGROUPEMENT d'un exercice (affichage seulement). La tête du nom
# (sans le matériel entre parenthèses) ; puis le plus court début de nom, mot par mot, qui est lui-même la tête d'un
# exercice du catalogue ET partage son mouvement ou son échelle ; les exceptions relues (`REGROUPEMENTS_RELUS`, lues
# dans `v2/js/modele.js`, une seule table) priment.
import os
def _relus():
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'v2', 'js', 'modele.js'), encoding='utf-8').read()
    bloc = re.search(r'var REGROUPEMENTS_RELUS = \{(.*?)\};', src, re.S).group(1)
    return dict(re.findall(r"(\w+): '([^']*)'", bloc))
RELUS = _relus()

def tete(nom):
    return re.sub(r'\s*\([^()]*\)\s*$', '', str(nom or '')).strip()

def _echelle(e):
    return e.get('echelle') if e.get('echelle') and isinstance(e.get('echelle_rang'), (int, float)) else None

def regroupements(index):
    if getattr(index, '_regr', None): return index._regr
    cles_de = lambda e: ({'m:' + e['mouvement']} if e.get('mouvement') else set()) | ({'e:' + _echelle(e)} if _echelle(e) else set())
    cles = {}
    for s in sorted(index.ex):
        cles.setdefault(tete(index.ex[s]['nom']), set()).update(cles_de(index.ex[s]))
    de, membres = {}, {}
    for s in sorted(index.ex):
        t = tete(index.ex[s]['nom']); nom = t; k = cles_de(index.ex[s])
        if s in RELUS: nom = RELUS[s]
        elif k:
            mots = t.split(' ')
            for n in range(1, len(mots)):
                debut = ' '.join(mots[:n])
                if debut in cles and k & cles[debut]: nom = debut; break
        de[s] = nom; membres.setdefault(nom, []).append(s)
    index._regr = (de, membres)
    return index._regr

def membres_ranges(index, nom):
    l = list(regroupements(index)[1].get(nom, []))
    n = {}
    for s in l:
        e = _echelle(index.ex[s])
        if e: n[e] = n.get(e, 0) + 1
    ech = sorted(n, key=lambda e: (-n[e], e))[0] if n else None
    if ech and not n[ech] * 2 > len(l): ech = None
    def cle(s):
        x = index.ex[s]; marche = ech is not None and _echelle(x) == ech
        return (0 if marche else 1, x['echelle_rang'] if marche else 0, 0 if tete(x['nom']) == nom else 1, str(x['nom']).lower(), s)
    return sorted(l, key=cle)

def suggestions(index, contexte, faits=None, materiel=None, ecartes=()):
    """contexte : {'type': 'seance_routine'|'seance_libre'|'routine'|'remplacer', ...} → [(titre, [slugs])]."""
    faits = faits or {}; c = contexte; t = c['type']; out = []
    dans = list(c.get('dans', []))
    if t == 'seance_routine':
        souvent = propre(index, [s for s in c['souvent'] if s not in dans], faits, ecartes)[:5]   # déjà rangés : le plus fréquent d'abord
        out = [('Souvent avec cette séance', souvent)]
        mus = {m for s in dans for m in (index.ex[s].get('mp') or [])}
        out.append(('Pour les mêmes muscles', memes_muscles(index, mus, faits, materiel, ecartes, set(dans) | set(souvent))))
    elif t == 'seance_libre':
        rec = propre(index, [s for s in c['recents'] if s not in dans], faits, ecartes)[:5]
        plus = propre(index, [s for s in c['plus_faits_3_mois'] if s not in dans and s not in rec], faits, ecartes)[:5]
        out = [('Récents', rec), ('Les plus faits', plus)]
    elif t == 'routine':
        mus = {m for s in dans for m in (index.ex[s].get('mp') or [])}
        out = [('Pour les mêmes muscles', memes_muscles(index, mus, faits, materiel, ecartes, set(dans)))] if dans else []
    elif t == 'remplacer':
        x = c['remplace']
        # « Le même exercice » d'abord (§7 quindecies.13, 11/12/2026) : le regroupement, la même tête (un autre matériel)
        # en tête, puis les autres variantes ; les frères qui y sont ne se répètent pas dans « Le même mouvement ».
        tx = tete(index.ex[x]['nom'])
        meme = propre(index, [s for s in membres_ranges(index, regroupements(index)[0][x]) if s not in dans], faits, ecartes, x)
        meme = ([s for s in meme if tete(index.ex[s]['nom']) == tx] + [s for s in meme if tete(index.ex[s]['nom']) != tx])[:5]
        fr = [s for s in propre(index, c['freres'], faits, ecartes, x) if s not in meme][:5]   # l'ordre de Seance.freresProposes
        mv = index.ex[x].get('mouvement')
        mus = memes_muscles(index, index.ex[x].get('mp') or [], faits, materiel, ecartes, set(fr) | set(dans) | set(meme), x, n=50)
        mus = [s for s in mus if not mv or index.ex[s].get('mouvement') != mv][:5]
        out = [('Le même exercice', meme), ('Le même mouvement', fr), ('Les mêmes muscles', mus)]
    return [(titre, l) for titre, l in out if l]

def plus_proches(index, nom_hevy, faits=None, limite=5):
    faits = faits or {}
    cible = {w for w in replier(nom_hevy).split() if len(w) >= 3}
    seuil = 1 if len(cible) <= 1 else 2
    r = []
    for s in index.ex:
        best = None
        for i, t in enumerate(index.textes[s]):
            mots = {w for w in t.split() if len(w) >= 3}
            k = len(cible & mots)
            note = (k, k / len(cible | mots) if mots else 0, -i)
            if best is None or note > best[0]: best = (note, i)
        (k, prox, _), i = best
        if k >= seuil: r.append((s, index.bruts[s][i] if i > 0 else None, k, prox))
    r.sort(key=lambda x: (-x[2], -x[3], -faits.get(x[0], 0), replier(index.ex[x[0]]['nom'])))
    return [{'slug': s, 'comme': comme, 'communs': k} for s, comme, k, _ in r[:limite]]
