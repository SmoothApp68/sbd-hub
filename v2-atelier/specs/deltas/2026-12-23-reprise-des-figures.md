# La reprise d'une figure

Complète : MOTEUR-PROGRESSION-V2.md (§9.17 ter, §9.9), REGISTRE-INVARIANTS.md (I53 à I55), `deltas/2026-12-23-reprise-des-quatre-semaines.md`,
`deltas/2026-12-23-reprise-moins-de-series.md` (§6).

**Décision** (23/12/2026, recommandation `recherche/coach-en-seance-facettes/reprise/CALI-PROPOSITION-FINALE.md`, maquette validée ; règle et quatre précisions validées par
le coordinateur sous la délégation d'Aurélien du 23/12) : la carte « On repart en douceur ? » ne changeait rien à une figure en secondes (front lever, planche, L-sit…). Son
premier geste, au retour, était « Ton max la dernière fois : 10 s. Essaie de faire mieux, proprement. » : la consigne la plus dure, le jour où elle convient le moins.

**Ce que disent les sources** : aucune étude ne dit comment reprendre une figure. Les coachs et pratiquants lus (gymnastique, calisthénie) font les deux : garder la figure
sans chercher le max, ou redescendre d'une marche. Aucun ne dit laquelle est la meilleure. Tout ce qui suit est donc une **convention [K]**, et l'écran le dit : aucun
« Conseillé pour toi », une note à la place.

## 1. La règle

- **Une colonne de la table, pas un second seuil** : `Moteur.DOSES_DE_REPRISE` porte `figure` : `'choix'` de plus de 28 jours à 84 jours, `'dessous'` au-delà.
  `coupureDuRetour` la rend avec la coupure. Elle se lit sur l'arrêt de la PERSONNE (la carte est posée une fois par coupure).
- **De quatre à douze semaines : deux façons de même poids.**
  - « Garder ma figure » : la figure, sans tenue max. Toutes les lignes visent la part habituelle (50, 60 ou 70 % selon le réglage, `Moteur.dureeVisee`) du max de la
    DERNIÈRE fois.
  - La marche d'en dessous, pour UNE séance : elle prend la place de la figure, sa première tenue s'arrête à son seuil (« Jusqu'à 12 s, pas plus. »), les suivantes en
    découlent. La séance d'après, la figure revient sans tenue max.
- **Au-delà de douze semaines : la marche d'en dessous est proposée** (« Oui » ou « Non, comme d'habitude »). Tenue à son seuil, la figure revient la fois d'après, sans
  tenue max. Pas tenue, elle reste la séance suivante, sans reposer la question, **trois séances au plus** (`FIGURE_SEANCES_DE_LA_MARCHE`, convention) ; ensuite la figure
  revient et sa première tenue juge, comme un jour ordinaire.
- **Au bas de son échelle** (aucune marche d'en dessous) : il ne reste que « garder », proposé par « Oui ».
- **« Non, comme d'habitude »** : rien ne change, et la question ne revient pas pour cette coupure.
- **La personne reprend sa figure d'elle-même quand elle veut** : sur la séance où la marche d'en dessous tient la place, « Reprendre ma figure » la remet sur les lignes
  pas encore faites. Le coach propose, elle décide. La figure revient GARDÉE (des tenues à la part du max de la dernière fois, sans tenue max) : c'est l'autre façon de
  repartir en douceur, jamais « fais mieux que la dernière fois » le jour du retour ; le champ reste libre. La reprise est alors finie pour cette figure : la séance
  d'après est un jour ordinaire.
- **Jamais la souplesse** : une échelle de mobilité (écarts, pont) n'a ni force à retrouver ni marche « plus facile » au même sens ; `Modele.figureQuiSeReprend` lit la
  nature de l'exercice au catalogue, jamais un nom.
- Le niveau ne change jamais ; la routine non plus.

## 2. L'état : une fonction

`Moteur.repriseDeLaFigure({ reponse, dernier, revenue, places, dessous })` rend `null` (un jour ordinaire), `{ mode: 'garder' }` ou
`{ mode: 'dessous', slug, nom, seuil, encore }`. Elle lit des FAITS, aucun compteur n'est stocké :

| Réponse | Depuis la réponse | État |
|---|---|---|
| aucune, « Non », figure jamais tenue, ou figure déjà revenue | | `null` |
| `garder`, ou pas de marche d'en dessous | figure pas revenue | garder |
| `dessous` | aucune séance à la place | dessous |
| `dessous` | une séance à la place | garder |
| `dessous_tenu` | aucune séance à la place | dessous |
| `dessous_tenu` | dernière séance à la place : seuil tenu | garder |
| `dessous_tenu` | pas tenu, moins de trois séances | dessous (« encore ») |
| `dessous_tenu` | pas tenu, trois séances | `null` |

Les faits viennent de `faits.repriseDeLaFigure` (la figure tenue depuis le jour de la réponse ; la tenue la plus longue de chaque séance où la marche d'en dessous a tenu
sa place).

## 3. La réponse et la séance

- **La réponse** : `cartes_semaine.reprise_figures = { r, le, figures }` (`r` : `garder`, `dessous`, `dessous_tenu`, `non` ; `figures` : les figures que la carte
  nommait). Aucune colonne. Elle ne vaut que pour ces figures (`Profil.reponsePourLaFigure`) et pour cette coupure (`Profil.figuresAProposer`).
- **UNE carte pour toutes les figures** du programme, une réponse pour toutes.
- **L'ordre des cartes** : celle des charges d'abord. Après « Oui », celle des figures. Après « Non, comme d'habitude » aux charges, pas de carte des figures. Sans aucune
  charge à reprendre, la carte des figures vient directement.
- **La carte des figures vient TOUT DE SUITE après le « Oui » aux charges**, sous la ligne « Noté : on repart en douceur. Annuler », sans attendre la prochaine ouverture
  de l'app (`rendreCoachDeLAccueil` : une question de la reprise se pose sous la note, parce qu'elle décide de la séance qui vient ; la piste et les équilibres attendent
  toujours que la note parte). Sans cela, « Démarrer » touché juste après le « Oui » créait la séance sans que la question ait été vue, et la figure se cherchait au
  max. La réponse aux figures remplace la note ; son « Annuler » repose la carte des figures, le « Oui » aux charges reste.
- **Une figure déjà tenue depuis l'arrêt n'est plus à reprendre** (`faits.figuresAReprendre(c, slugs, depuis)`, `depuis` = `coupureDuRetour().avant`) : la personne qui a
  commencé sa séance sans répondre ne se voit pas proposer « ta première séance » pour une figure qu'elle a déjà refaite. Les autres figures restent sur la carte.
- **À l'ouverture de l'app, une réponse qui attend encore son envoi** (la carte répondue, l'app fermée aussitôt, ou sans réseau à ce moment-là) : `chargerProfil` envoie
  d'abord ce geste ; une fois parti, la ligne adoptée EST celle du serveur et la suite joue comme sur l'autre chemin (le niveau, l'accueil).
  Avant, ce chemin s'arrêtait là : aucune carte de reprise (ni l'évaluation du niveau) de toute l'ouverture. Un envoi qui ne passe pas ne pose rien, comme avant.
- **Le niveau n'en parle pas en même temps** : `niveauBloque` attend aussi la réponse à la carte des figures (elle dit « Ton niveau ne change pas »).
- **La vérité d'une séance est son geste**, jamais le profil du moment : `sessions.gestes`, `reprise_figure`, `{ slug }` (la figure gardée) ou `{ slug, de }` (cet
  exercice tient la place de la figure `de`). Une seule lecture, `Seance.repriseDeFigure`. Le plan propose (`x.figureAReprendre`, `Plan.figuresAReprendre`), l'app pose le
  geste à la CRÉATION de la séance (`poserLaRepriseDesFigures`, `Seance.poserLaRepriseDeFigure`), jamais au rendu, jamais sur un exercice commencé. Une réponse changée
  ensuite ne réécrit pas une séance commencée.
- « Reprendre ma figure » (`Seance.reprendreSaFigure`) pose le geste de la figure gardée ; une tenue déjà faite sur la marche d'en dessous reste un fait, avec son
  geste, et le bouton ne revient pas (`Seance.repriseDeFigure().revenue`).
- Ce geste n'est pas un `remplacement` : « La routine apprend de tes gestes » n'y lit aucune habitude.

## 4. Ce que la personne lit

- **La carte** (`Moteur.invitationDeFigures`, mots dans `MOTS_DE_LA_FIGURE`) :
  - choix : « Front Lever Une Jambe : tu gardes ta figure avec des tenues de 6 s, sans chercher ton max, ou tu reprends par la marche d'en dessous pour une séance :
    Front Lever Groupé Avancé. Ton niveau ne change pas. » Boutons « Garder ma figure » et « Front Lever Groupé Avancé », de même poids, puis « Non, comme d'habitude ».
    Note : « Les deux façons se pratiquent. Aucun coach lu ne dit laquelle est la meilleure : à toi de choisir. »
  - au-delà de douze semaines : « … je te propose la marche d'en dessous à la place, pour ta première séance : … Si tu la tiens 12 s, je te repropose ta figure la fois
    d'après. » Note : « Un repère de gymnastique et de pratiquants. Aucune étude ne dit comment reprendre une figure : à toi de choisir. »
  - Jamais d'article devant un nom d'exercice ; ni durée, ni pourcentage, ni absence. La durée dite est celle que le calcul posera (`dureeVisee`).
- **La figure gardée, en séance** : « Reprise : pas de max aujourd'hui. Tes tenues : 6 s, d'après ton max de la dernière fois, 10 s. » Toutes les lignes sont des tenues
  pré-remplies ; une tenue plus longue ne devient pas un max.
- **La marche d'en dessous à la place** : « Reprise : la marche d'en dessous à la place de Front Lever Une Jambe, pour cette séance. Jusqu'à 12 s, pas plus. » (« encore
  la marche d'en dessous » quand le seuil n'a pas été tenu la fois d'avant), le champ pré-rempli au seuil, et « Reprendre ma figure ». Après la première tenue :
  « 12 s aujourd'hui. Tes tenues : 7 s. », sans comparaison à une « dernière fois ».

## 5. Qui d'autre lit cette séance

- **« La dernière fois »** (`faits.tenuesDeLExercice`) : une séance de reprise n'y entre pas, ni pour la figure gardée (des tenues à 60 % ne sont pas un max) ni pour
  la marche d'en dessous (une tenue arrêtée au seuil non plus).
- **La carte de la marche suivante** (`carteMarcheEnSecondes`) ne se pose pas sur une séance de reprise : un seuil tenu ce jour-là ramène la figure, il n'ouvre rien.
- **La question de fin de séance** (`Seance.ecartsRoutine`) : `exercicesPourLaRoutine` remet la figure à la place de l'exercice qui la tenait (et ne compte pas cet
  exercice comme un ajout quand la figure est revenue à côté de lui) ; la routine ne change pas.
- **Records** : une tenue plus longue reste un fait vrai ; la règle des médailles ne connaît pas la reprise.
- **Volume, bilans, jeu, « Sur ses traces »** : des faits, sans seuil ; la séance y pèse ce qu'elle a fait.

## 6. Les invariants

**I53 à I55 amendés** (aucun numéro de plus, `verifierLesSecondes`) :
- I53 : le mode de la séance (`x.figure.reprise`) est celui de son geste, jamais autre chose ; figure gardée : aucune ligne « tenue max » ; la proposition
  `x.figureAReprendre` se recalcule des faits (`Moteur.repriseDeLaFigure`) et n'existe jamais sur une séance qui porte déjà le geste ni sur un exercice commencé.
- I54 : figure gardée : chaque ligne vise `dureeVisee(max de la dernière fois)`, aucun max du jour ; à la place d'une figure : le champ de la première tenue est le seuil
  de la marche, et `x.figure.reprise` dit les faits (figure, nom, seuil, « encore »).
- I55 : la phrase est celle des faits (`phraseDeLaFigureGardee`, `phraseDeLaMarcheALaPlace`) ; aucune carte de marche suivante sur une séance de reprise.

## 7. Limites connues

- **Le nombre de tenues ne baisse pas, et c'est un choix** (tranché le 24/12/2026, diagnostic `recherche/coach-en-seance-facettes/reprise/DIAG-TENUES-APRES-12-SEMAINES-24-12.md`) :
  sur un exercice en secondes, le coach baisse la difficulté (la marche d'en dessous) et la durée (pas de tenue max, des tenues à la part du max), jamais le
  nombre de tenues. C'est ce que font les coachs lus au retour d'une figure (tenues plus courtes, version plus facile d'abord) ; aucun ne parle de retirer une
  tenue, et aucune étude ne porte sur la reprise d'une figure. La baisse de séries du retour (`deltas/2026-12-23-reprise-moins-de-series.md`) est « la part
  d'une semaine allégée », et la semaine allégée ne retire aucune tenue non plus (un exercice en secondes n'a pas de consigne, `Plan.lignesARetirer` ne lit
  que les consignes) : une seule règle, la même en reprise et en décharge. Une convention [K]. Savoir si un exercice en secondes devrait perdre des séries
  quand le coach en retire est une question à part, pour la décharge et la reprise ensemble, jamais pour la reprise seule.
- **Une réponse ancienne** vaut pour une figure nommée par la carte tant qu'elle n'a pas été refaite, même des semaines plus tard.
- **Une figure ajoutée au programme après la réponse** n'était pas sur la carte : un jour ordinaire.
- Les trois séances au plus, « une séance », le seuil comme plafond du jour : des conventions, sans source.

- **L'aperçu** (la carte « Prochaine séance », le widget) montre la figure comme un jour ordinaire : le geste ne se pose qu'à la création de la séance. Le nombre de
  lignes et la durée dite sont les mêmes.
- **Sans réseau à l'ouverture**, aucune carte de reprise : le profil du serveur n'est pas lu, une réponse donnée sur un autre appareil serait ignorée.

Tests : `tests/unit/v2-reprise-des-figures.test.js`, `tests/unit/v2-figures.test.js`, `tests/unit/v2-reprise-en-douceur.test.js`, `tests/unit/v2-niveau-entrainement.test.js` ;
banc d'écran `tests/banc/reprise-ecran.js` (les deux cartes à l'ouverture, l'app rouverte aussitôt, les trois séances ; joué par `tout.js`).
