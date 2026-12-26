# Le récap est un souvenir (26/12/2026)

Complète : ECRAN-SAISIE-V1.md

Décision d'Aurélien, 26/12/2026 : « on ne met pas un pansement sur un pansement, on revoit la règle s'il faut ». Maquette validée le même jour.

## Le constat

Depuis le 25/11/2026, l'app ne montre plus le récap après une séance : il s'ouvre en touchant « Voir le récap », pendant 30 secondes. Quatre ajouts y avaient pourtant été rangés
comme si tout le monde le lisait. Une personne qui ne touche pas ce bouton ne les voyait jamais.

## La règle

Le récap est un souvenir : des chiffres, des records, une image à partager. Rien de ce que la personne doit lire ou décider n'y vit. Ce qui compte se dit là où elle passe forcément,
et à un seul endroit.

| Ce qui était au récap | Où c'est maintenant |
|---|---|
| Ce qui revient dans la séance d'après (débutant) | Sur l'accueil, sous « Démarrer » |
| Les premiers gains (première séance d'un débutant) | Sur l'écran « Terminer », sauf « Juste un carnet » |
| « Le jeu est allumé », « Garder », « L'éteindre » | Retiré : « Garder » n'écrivait rien, l'interrupteur est dans le Profil (rouvre T03 Q54 A) |

## Ce qui revient, sous « Démarrer »

- « 3 exercices reviennent, 3 sont nouveaux. » ; « 1 exercice revient, 5 sont nouveaux. » ; « Tous les exercices reviennent. » Rien ne revient : aucune ligne.
- Des nombres et pas des noms : ils font le total d'exercices écrit juste au-dessus. Pas « déjà fait 3 sur 6 » : ça se lirait comme l'avancement du jour.
- Débutant, coach actif, historique lu en entier, aucune séance en cours, et une séance qui n'a encore jamais été faite. La ligne s'en va donc seule.
- « Déjà fait » : au moins une série qui compte (`Modele.compteAuVolume`). Un échauffement seul ou une série à 0 rep n'en est pas.
- Avant la toute première séance, cette place est celle de « Ta première séance, comment ça se passe ». Jamais les deux.

## Ce qui ne bouge pas

La blague d'un insolite, le pouls, « Me peser », le partage : ils accompagnent le souvenir, et se retrouvent ailleurs.

« Dans tes notes » (éteint aujourd'hui) demande un accord dans le récap : lui trouver une autre place avant de l'allumer.

## Placement

1. Quand : ce qui revient, au moment de partir à la séance suivante ; les premiers gains, à la fin de la première.
2. Où : l'accueil et « Terminer », deux écrans par où tout le monde passe.
3. Ce que ça pousse : une ligne grise sous « Démarrer », qui reste visible.
4. Ce que ça retire : deux phrases, une question et deux boutons du récap.

Fonctions : `THFichesMachines.phraseDeCeQuiRevient` (la règle et les mots), `ceQuiRevientDans` et `premiersGainsDeLaFin` dans `app.js` (les faits).
Tests : `tests/unit/v2-recap-souvenir.test.js`, `tests/banc/fiche-machines.js` (« fin »).
