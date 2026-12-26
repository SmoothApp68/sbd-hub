# « Où ça lâche ? » et sa suite — 26/12/2026

Complète : MOTEUR-PROGRESSION-V2.md (« Delta du 20/12/2026 — la piste du blocage », remplacé par celui-ci)

**Décision d'Aurélien (26/12/2026)** : garder la question et lui donner une suite (maquette validée le même jour, « Voir le geste » sur l'accueil compris).

**Le défaut.** La question arrivait dès le premier blocage, en même temps que les essais du coach, et ne menait à rien : une phrase, puis plus jamais rien.

## Quand et à qui

- Une barre (couché, squat, soulevé) dont le compteur a fait DEUX tours de l'escalier : les essais ordinaires du coach (repos, série en plus) sont passés d'abord. La question les cite.
- Fiche du but (`pistesDeBlocage`) : Force, Muscle, Les deux. Jamais débutant, 65 ans et plus, « Me ménager », ni en sèche, ni une semaine légère, ni quand le coach se tait, ni pendant un autre
  essai. Et seulement s'il y a au moins un échange possible.
- Une fois par exercice : une réponse, « Je ne sais pas » ou « Garder ma séance » ferment la question.

## L'échange (`THOuCaLache.echange`)

| La barre | Ça lâche | Le coach propose | Source |
|---|---|---|---|
| Couché | en bas | couché avec pause | coachs |
| Couché | au milieu, en haut | couché prise serrée | nous |
| Squat | les hanches montent avant les épaules | squat avant | coachs |
| Squat | en sortant du bas | squat avec pause | coachs |
| Soulevé | au décollage | soulevé en déficit | coachs |
| Soulevé | aux genoux | soulevé avec pause | coachs |
| Soulevé | en haut | hip thrust | nous |
| Soulevé | la prise | marche du fermier | nous |

**Aucune étude ne prouve qu'une variante débloque une barre**, et l'écran le dit dans les deux cas. Le soulevé partiel sur supports n'est pas proposé (pas assez d'appui dans les sources lues).

- UN petit exercice (une isolation en charge et reps) laisse sa place, dans la séance de la barre : d'abord un exercice du muscle que la variante vise, puis d'un muscle qu'elle aide, puis d'un
  muscle de la barre. Même nombre de séries. La charge se trouve à la première séance.
- Ce qui ne bouge jamais : un superset, une priorité, ce qui est dans le journal de « Ta priorité », un exercice du bloc, gardé, sur « Entretenir » ou sous un essai du coach ; un muscle qui
  n'aurait plus d'exercice pour lui ; **le seul exercice qui plie le genou** (aucune variante ne le remplace).
- **Le bas du dos** : une variante qui le charge ne va pas dans une séance où il est déjà pris (un soulevé, ou deux exercices qui le chargent : la prudence de `poserUnePlace`). Un second soulevé
  va donc un autre jour, et la carte nomme la séance ; sinon, pas de proposition.
- **La prise** : la marche du fermier ne prend que la place d'un exercice d'avant-bras ou de trapèzes.
- La variante, une barre, passe avant les petits exercices ; « Remettre » rend l'ancien à son rang, ligne pour ligne.

## L'essai et le retour

- L'état vit dans `cartes_semaine.pistes[barre]` : `{ ou, le, r, de, vers, routine, depuis, ligne, rang, avant, fin, suite }`. « En cours » se LIT : la routine porte la variante, la barre est au
  programme. Enlever l'une ou l'autre arrête l'essai sans rien écrire.
- Six semaines où les DEUX ont été faites (convention : les coachs lus vont de 4 à 8). Semaines légères hors compte ; une vraie coupure fait repartir ; la variante ou la barre abandonnée : l'essai
  dort et ne retient plus rien.
- Pendant l'essai, l'escalier ne propose rien sur cette barre (`escalier.muets`) et rien ne change l'exercice essayé (`avecLesEssais`, `exercicesDuPoint`).
- En séance : « Essai : semaine 2 sur 6 », troisième élément de la tête (I270). La feuille permet de remettre l'ancien tout de suite ; la fin de séance n'en demande rien (`Seance.essaiRemis`).
- Au bout : deux chiffres, les six semaines d'avant contre l'essai, dans la fourchette de reps du repère (un jour léger qui monte ne cache pas la barre lourde), puis son choix. Un fait, jamais une
  cause : « Je ne sais pas si c'est elle qui a fait bouger la barre. »

## Relecture par un contradicteur (26/12)

Corrigé : le leg curl qui partait, le second soulevé le même jour, l'essai qui restait à « semaine 1 » pour toujours, la barre lourde cachée par le jour léger, la marche du fermier contre une
extension de jambes, la variante en fin de séance. Gardé : la prise serrée peut prendre la place de la dernière extension triceps (elle vise les triceps, six semaines, et la personne le voit).

Tests : `tests/unit/v2-ou-ca-lache.test.js`.
