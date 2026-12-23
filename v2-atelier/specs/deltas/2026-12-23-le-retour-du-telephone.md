# Le retour du téléphone, les feuilles et les modes (23/12/2026)

Complète : ECRAN-SAISIE-V1.md, ECRAN-PROFIL-V1.md

Revue des écrans, lot 3 (F05, M06 à M11, L04, L05, MOD-6). Une seule porte : `Sortie` (`v2/js/sortie.js`).

- **L'écran d'avant, là où on l'avait laissé.** Le navigateur ne restaure plus rien (`scrollRestoration = 'manual'`) : chaque entrée
  d'historique porte son rang, et `Sortie` garde une position par rang. Un retour absorbé par une feuille ne bouge pas la page. « Avancer »
  se reconnaît à son rang : il ne ferme ni ne quitte rien.
- **L'adresse suit l'écran** à chaque affichage : deux retours puis un rechargement rouvrent l'écran que l'on voyait.
- **Tous les « ← Retour » font le geste du retour du téléphone** (`remonter`) : aucun n'empile l'écran où il mène, aucun ne nomme plus sa
  destination. Sans rien d'empilé (lien ouvert directement, page rechargée), l'écran parent se pose à la place. L'invitation fait exception :
  son retour vaut « Plus tard ».
- **Une feuille a un intérieur** (`poserCran`) : le retour et « Fermer » remontent d'un cran, comme « ‹ Retour », puis ferment. La note d'un
  exercice ouverte depuis l'aperçu d'une routine y revient. Une feuille s'ouvre toujours en haut.
- **« Réorganiser » et « Grouper avec… » se quittent par le retour** (`gardeDesModes`), comme par leur « Annuler ».
- **Un seul « Annuler » par feuille** : quand la feuille porte son propre refus (`.refus-feuille`), le « Fermer » du bas ne se double pas.

Tests : `v2-sortie.test.js`, `v2-gestes-de-seance.test.js`.
