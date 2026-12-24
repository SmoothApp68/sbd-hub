# Une question ajoutée après coup se repose

Complète : QUESTIONNAIRE-COACH-V2.md (§8.y), ECRAN-PROFIL-V1.md, MOTEUR-PROGRESSION-V2.md (§9.27, place de l'accueil).

**Décision** (Aurélien, 24/12/2026, maquette validée) : quand une question importante s'ajoute au questionnaire, ceux qui l'ont déjà rempli la reçoivent à une prochaine
ouverture. Avant, ils ne la voyaient jamais, et la valeur par défaut « Non précisé » du sexe passait pour une réponse : le parcours court ne pose pas la question.

## La table

`Questionnaire.REPOSER` : une fiche par question posée. Un test refuse une question sans fiche.

| `quand` | Pour quelles questions | Ce qui se passe |
|---|---|---|
| `accueil` | la réponse change tout de suite un écran ou une proposition | la carte de l'accueil la pose |
| `refaire` | elle ne sert qu'à construire un programme | « Refaire mon programme » la pose déjà |
| `jamais` | posée à tous depuis le début, sans lecteur, ou proche de la santé | rien ; `pourquoi` le dit |

Aujourd'hui, `accueil` = homme ou femme (dessins, bilan de l'année, repères des barres, place entre amis ; jamais une charge) et enchaîner des exercices (Force, Muscle, Les
deux ; jamais un débutant). En « Juste un carnet », seulement une fiche marquée `carnet`.

## La carte

- Place « Le coach te dit » de l'accueil, dans l'ordre du delta `2026-12-24-une-place-sur-l-accueil.md` : après le nouveau niveau et le bilan prêt, avant la piste du blocage et les
  équilibres. Répondue ou remise, la place reste vide jusqu'à la prochaine ouverture .
  « Annuler » rend ce que le dernier geste a écrit, clé par clé, jamais une autre réponse de carte donnée entre-temps. La carte revient s'il ne reste
  aucune réponse toute récente : une première question répondue puis « Plus tard » sur la seconde, « Annuler » ne défait que le report.
- Jamais en séance, ni tant que le profil, les séances et les routines ne sont pas lus au serveur : un téléphone resté longtemps fermé ne redemande pas ce qui a été répondu
  ailleurs. Une colonne absente : silence.
- Après 3 séances ; 3 questions au plus ; rien de neuf pendant 7 jours après une réponse ; « Plus tard » : une seule relance, 7 jours après, puis le Profil.
  **Conventions [K]** : aucune source trouvée. À ne jamais dire prouvées.
- « Répondre » ouvre les écrans du questionnaire, seulement ceux-là. Rien n'est coché d'avance. « Je préfère ne pas le dire » est une réponse. « Passer cette question, ne plus me
  la poser » là où aucune réponse ne le dit déjà. Le retour du téléphone sur la première question ferme sans rien noter.
- La ligne du profil et ce qui attend d'être envoyé s'écrivent sur le téléphone en une seule fois (`Cache.ecrireMetas`) : en deux fois, l'app fermée entre
  les deux perdait la réponse, pour tout réglage du Profil.
- Une écriture par question, par la file du profil, hors ligne compris. « Noté. Tout se change dans ton Profil. », avec « Annuler ».

## Ce qui s'écrit

`cartes_semaine['question:<id>']`, une clé par question (deux appareils fusionnent) : `{ vu }` ne se repose plus, `{ tard, fois }` attend. Ni `r` ni `le` : ce n'est pas la réponse du
jour à une carte d'équilibre. Un écran du questionnaire validé sans réponse pose la même marque. Aucune colonne nouvelle.

Limite acceptée : qui avait choisi « Non précisé » sans finir le questionnaire est interrogé une fois de plus.

## Le Profil

« Sexe » (Moi) se lit vide tant que la question n'a pas de réponse, et compte dans « À compléter ». « Enchaîner des exercices » (Mon programme) est une ligne neuve : la réponse n'avait
aucun endroit où se changer hors de « Refaire mon programme ». Les paires déjà séparées sont gardées.

## Pas fait ici

« Homme ou femme » dès l'inscription : l'inscription entière se redessine en blocs, sur maquette.

Tests : `tests/unit/v2-questions-a-reposer.test.js` ; `tests/banc/reprise-ecran.js`, scénario H.
