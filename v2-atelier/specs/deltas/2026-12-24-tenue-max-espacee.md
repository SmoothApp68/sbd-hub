# La tenue max d'une figure, environ toutes les deux semaines ou à la demande

Complète : MOTEUR-PROGRESSION-V2.md (§9.17 ter), REGISTRE-INVARIANTS.md (I49, I53 à I55), `deltas/2026-12-23-reprise-des-figures.md`.

**Décision** (réponse d'Aurélien du 16/12/2026, T02 Q37 B, reprise le 23/12) : elle rouvre celle du 23/10/2026 (149), où la première tenue d'une figure était une tenue
maximale à CHAQUE séance.

**Ce que disent les sources** (`recherche/metier-coach/modules/P09-profil-calisthenie.md` et ses deux contradicteurs) : aucun des quatre coachs lus qui chiffrent la tenue
ne teste le max à chaque séance. Low donne un nouveau test deux semaines plus tard, en exemple ; Antranik attend huit semaines. Aucune étude ne compare. Les deux semaines
sont donc une **convention [K]**, jamais « prouvé ».

## La règle

UNE fonction, `Moteur.tenueMaxDue`. La tenue max est à faire quand :

| Fait | Tenue max |
|---|---|
| aucun max connu | oui |
| le dernier max a 14 jours civils ou plus (`JOURS_ENTRE_TENUES_MAX`) | oui |
| le dernier max vient d'atteindre le seuil de la marche pour la première fois, et une marche plus dure existe (hors Franc) | oui |
| semaine allégée ou décharge (un max est connu) | non |
| sinon | non |

La troisième ligne vient d'un effet en chaîne : la carte « marche suivante » lit deux tenues max de suite. Sans elle, la personne qui vient d'atteindre le seuil attendrait
deux semaines de plus pour se voir proposer la marche d'après.

**Un jour sans tenue max** : toutes les tenues visent la part habituelle (50, 60 ou 70 %) du DERNIER max. « Pas de max aujourd'hui. Tes tenues : 7 s, d'après ton dernier
max, 12 s. »

**La personne décide** : « Tester mon max » sous cette phrase, « Pas de max aujourd'hui » sous « Ton dernier max : 12 s. Essaie de faire mieux, proprement. ». Le bouton
disparaît dès qu'une tenue est faite.

## La vérité d'une séance

`sessions.gestes` : `tenues_sans_max` ou `tenue_max`, `{ slug }`, le dernier fait foi ; une seule lecture, `Seance.choixDeLaTenueMax`. Le choix du coach s'écrit avec la première série
validée, jamais au rendu ; tant que rien n'est fait, le plan le calcule (`sansTenueMax`), donc l'aperçu de l'accueil dit aussi le bon jour. Une séance sans geste (avant
le 24/12/2026) portait une tenue max : elle le reste.

`faits.tenuesDeLExercice` ne lit pas une séance sans tenue max, sauf si la personne y a tenu plus longtemps que son dernier max : c'est alors son max.

## Les effets ailleurs

- **Le volume** : sans la tenue max, trois tenues à 60 % font un peu moins de travail (15 s au lieu de 18 pour un max de 8 s). Une quatrième tenue dans les programmes neufs a été
  écrite puis retirée le 24/12 (NPG-4) : une tenue de front lever compte dans le dos, qui dépassait déjà son plafond (24 séries pour 22), et elle retirait une série de tractions, la
  base. Le nombre de tenues ne change donc pas ; la structure appartient à la personne, qui peut en ajouter.
- **La souplesse** : pancake et écarts sont rangés en échelle, en secondes, mais les coachs lus ne parlent que des figures. Un étirement garde sa tenue max à chaque séance, sans bouton
  (`Modele.figureQuiSeReprend`, la même lecture que la reprise ; `fig.souplesse` au plan).
- **Les mots** : « ton dernier max » remplace « ton max la dernière fois » (la dernière séance n'en portait pas forcément un) ; la carte et « Ton échelle » disent « deux max de suite ».
- **La reprise d'une figure** ne change pas : son geste passe d'abord.
- **Invariants** : I53 recalcule le jour sans tenue max et le bouton ; I54 et I55 lui appliquent les règles de la figure gardée ; I49 lit « deux max de suite ».

## Limites

- Une personne qui s'entraîne une fois par semaine teste une séance sur deux.
- Un max battu un jour sans test (la personne tient plus longtemps) compte et repousse le test suivant de deux semaines.

Tests : `tests/unit/v2-tenue-max-espacee.test.js`, `tests/unit/v2-figures.test.js`, banc `figures` ([149] E bis).
