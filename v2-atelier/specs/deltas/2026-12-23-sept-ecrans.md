# Six écrans revus sur maquette : repos, première lecture, import, but et programme, aperçu, semaine manquée

Complète : ECRAN-SAISIE-V1.md, ECRAN-PROFIL-V1.md, QUESTIONNAIRE-COACH-V2.md

- **La barre de repos** : la cible passe sous le chrono, les quatre boutons restent dans l'écran à 360 px. Un seul mot dit d'où vient le temps : « conseillé 2:00 » (le coach) ou « cible 2:00 » (la routine, ou un geste).
- **La première lecture du compte sur un téléphone** (`premiereLecture`, app.js) : attente, échec ou reçu, un seul état pour tous les écrans qui racontent l'historique (`VUES_DE_L_HISTORIQUE`). Tant que le serveur n'a pas répondu une fois, aucun de ces écrans ne dit « 0 séance » : « On récupère tes séances… », puis, en panne, la cause (réseau ou serveur) et « Réessayer ». Un compte déjà lu un jour (`attendu` en cache) garde ses écrans, même vide. Le panneau ne se retire qu'avec l'écran redessiné. « Séance vide » reste possible : la saisie ne dépend pas du réseau.
- **Une coupure sur iPhone** : Safari dit « Load failed » ; `Modele.estErreurReseau` le reconnaît.
- **L'aperçu d'un import** : les exercices à rattacher et « Importer » d'abord ; les séances, une par une, dans une ligne repliée qui compte les durées à vérifier. Ce que la ligne repliée cacherait se dit au-dessus du bouton : les séances déjà dans l'app, et celles que l'app a décochées parce que c'est sans doute la même.
- **« Ton objectif principal ? »** : chaque but porte une ligne qui le dit.
- **« Comment veux-tu t'entraîner ? »** : sans aucune séance, « Construis-le-moi » est premier et conseillé (`THReco`, choix `programme`, source `reco.programme.debut`, une convention). Avec un historique, l'ordre d'avant et aucun conseil : l'app ne pousse pas à refaire un programme.
- **L'aperçu d'un programme construit** : ce qu'il faut savoir ou faire reste devant (`voix` : la première séance, la barre fixe, une priorité non servie, un muscle sous `Modele.PLANCHER_DE_SERIES` séries, l'effet d'un geste) ; ce qui explique la construction se replie sous « Comment il est construit » (`construction`). Les deux boutons du bas restent sous le pouce, dans « Retrouver mes séances » aussi.
- **La semaine manquée** : un nom de séance se lit en entier. Sept colonnes si chaque nom y tient (`tientDansUnJour`), une ligne par jour sinon.

Test : `tests/unit/v2-sept-ecrans.test.js`, `tests/unit/v2-questionnaire.test.js`, bancs `[R60]`, `[Q60]`, `[D99]`, `[E69]`.
