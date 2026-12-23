# Changer de but se dit

Complète : ECRAN-PROFIL-V1.md · MOTEUR-PROGRESSION-V2.md

Constaté le 23/12/2026 (relecture de la logique d'ensemble) : dans le Profil, toucher un autre but l'écrivait tout de suite, sans un mot. Les
consignes changeaient à la séance suivante (reps, façon de monter la charge) ; le bloc en cours allait à son terme (amendement 221) ; un programme
construit pour l'ancien but restait tel quel. La personne ne voyait rien de tout cela. Accord d'Aurélien le 23/12/2026 (« Le bilan et le but,
ça a l'air ok »).

- **Une feuille, avant d'écrire.** Quand le nouveau but change quelque chose que la personne verra, la feuille devient « Tu passes de Muscle à
  Force. », dit ce qui change, et laisse choisir. Rien n'est écrit avant ce choix ; « Annuler » revient à la liste des buts.
- **Ce qui change se LIT dans les deux fiches de spécialité** (`Profil.changementDeBut`, `Modele.specialiteDe`), jamais dans un nom de but :
  - les blocs diffèrent (`blocs`) et un bloc est en cours → « Ton bloc en cours va à son terme. Le suivant suit ton nouveau but. » ;
  - la charge avant les reps sur les barres diffère (`chargeAvantLesReps.barre`) → « Sur tes barres principales, je monte la charge et je garde
    les reps. » ou « Je fais monter tes reps avant ta charge. » ;
  - le programme vient du coach et sa construction diffère (`programme` : gabarit, reps, séries) → « Ton programme a été construit pour ton
    ancien but. »
- **Rien à dire, rien à demander** : même fiche, ou aucune de ces lignes → le but s'écrit comme avant, d'un toucher.
- **Le choix est celui qui existe déjà** : « Refaire mon programme » ouvre le chemin du Profil (`refaireMonProgramme`), dont l'aperçu porte
  déjà « Garder mes séances » / « Construire N séances ». Aucun second chemin. Il vient en premier quand le programme est celui du coach ; sinon
  « Garder mes séances » vient en premier. Une séance ouverte : seul « Garder mes séances » est proposé (le chemin ne s'ouvre pas en séance).
- **Aucune reco** sur ce choix : aucune source lue ne dit de refaire ou de garder (règle de `THReco` : pas de source, pas de reco).
- **« Juste un carnet »** : aucune phrase sur la charge ni sur le bloc (le coach se tait) ; seule la ligne du programme construit peut ouvrir
  la feuille.
- **Depuis « Parler au coach »** : le brouillon validé passe par la même feuille.
- La phrase d'aide de la feuille du but devient « Ton but règle tes reps, la façon de monter ta charge et la construction de ton programme. »
  (l'ancienne ne parlait que de la zone du premier bloc).
- Tests : `tests/unit/v2-profil-but-temps.test.js` ; banc `seance-ecran.js` [Q60].
