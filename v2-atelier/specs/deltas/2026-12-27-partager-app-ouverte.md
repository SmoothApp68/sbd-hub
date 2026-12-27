# Delta du 27/12/2026 — partager un fichier quand l'app est déjà ouverte

Complète : ECRAN-SAISIE-V1.md

Vu sur l'app Android le 27/12/2026 : un export Hevy partagé vers TrainBase, l'app déjà ouverte, ouvrait une seconde fenêtre qui refusait
(« importe depuis celle-là »). Android ouvre toujours une fenêtre neuve pour un partage, et une seule fenêtre écrit (déc. 116).

## La règle

```
partage → fenêtre neuve ── l'autre est au repos ─────────→ elle enregistre, rend la main → l'import s'ouvre
                       └── saisie ouverte, ou elle dort ─→ rien n'est pris → « Utiliser ici » sur l'import
```

1. **La main se demande, elle ne se prend pas** : `Cache.demanderLaMainSansForcer`, jamais `steal`. L'autre fenêtre répond non tout de suite si
   quelque chose y est en train de se taper ou de s'importer (`saisieEnCours`, `app.js`), ou si le disque refuse la séance ou la file. Sinon elle
   enregistre la séance et la file, puis rend le verrou.
2. **Une fenêtre endormie ne rend rien après coup** : la demande porte son heure limite. Réveillée trop tard, elle garde le verrou ; sinon
   plus aucune fenêtre n'écrirait.
3. **Une seule demande par fichier** (`prendreLaMainDuPartage`, marque de la fenêtre `th-v2-main-du-partage`), et seulement par la fenêtre que le
   partage a ouverte : jamais d'aller-retour.
4. **« Utiliser ici » reste le geste de la personne** : lui seul force, comme ailleurs.

## Le fichier

- Il reste gardé jusqu'à la fin de l'import, ou « Annuler » (ajouté à l'aperçu d'un fichier partagé). Un import arrêté par le réseau le garde. Il part
  aussi quand il est reconnu mauvais, ou que tout est déjà dans l'app. Au plus un jour, comme avant.
- Vu une fois, il n'ouvre plus l'import tout seul ; il s'y retrouve quand la personne y revient.
- **À qui est-il ?** `THFichierRecu.aOuvrir` : à la fenêtre ouverte par le partage ; une autre ne l'ouvre d'elle-même que s'il attendait déjà quand elle s'est
  chargée. Avant, une première fenêtre encore en train de se charger le prenait, et la nouvelle disait « Je n'ai pas reçu ton fichier ».
- Un autre compte entre : ce que la personne d'avant a déjà vu part. « Quitter » efface tout (l'appel sans clé n'effaçait rien).

Tests : `tests/unit/v2-un-seul-ecrivain.test.js`, `v2-fichier-recu.test.js`, `v2-raccourcis-icone.test.js` ; banc `tests/banc/partage.js` (séance en cours, saisie
ouverte, fenêtre endormie).
