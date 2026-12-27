# Un exercice à la fois, des mots simples, une semaine plus légère à sa place

Complète : ECRAN-SAISIE-V1.md (§7), MOTEUR-PROGRESSION-V2.md (« Delta du 17/12/2026 — Décharger cette semaine », §9.28, §9.39), VOIX-DU-COACH-V1.md.

Maquette validée par Aurélien le 27/12/2026 (« Oui, les trois »). Il remplace la place décidée le 17/12 pour la décharge.

## 1. « Un exercice à la fois »

L'exercice qu'on fait est ouvert, les autres tiennent sur une ligne : « 3 × 11 · 10 kg », « 1 sur 3 », « ✓ 3 séries ». Toucher une ligne l'ouvre.

- Une décision, `Seance.exerciceOuvert` (pure) : l'exercice ouvert le reste jusqu'à ce que toutes ses séries soient cochées (hors chauffes) ET qu'aucune question à son sujet n'attende (« Il t'en
  restait combien ? », une saisie à vérifier, un essai proposé). Le suivant pas fini s'ouvre alors ; après le dernier, un exercice sauté. « Sans réponse », le repos passé ou fini valent réponse.
- Le constat de l'exercice fini (« 55 kg : 9, 10, 10 lundi, puis 10, 10, 10 ») se lit pendant la question, puis en rouvrant la ligne. La première fois d'un exercice, la ligne repliée garde ce que les
  essais ont trouvé (« Ta charge : 42,5 kg × 10 »).
- « Record… Je l'inscris ? » arrive après la validation : elle rouvre son exercice, même après le dernier.
- Un superset s'ouvre et se ferme en entier. Un exercice fini, rouvert pour être relu, ne se referme pas tout seul.
- D'office pour un débutant. « Un exercice à la fois » / « Tout afficher » dans le « ⋯ » de la séance, pour tout le monde. Le choix vit sur l'appareil (`th-v2-un-exercice-a-la-fois`) et s'écrit la
  première fois : l'écran ne change jamais tout seul, même le jour où le niveau monte. Il part au changement de compte.
- Jamais en correction d'une séance passée.

Retiré de l'exercice ouvert, dans ce mode : la puce « 9-12 reps · réserve 2 », « + Série » et « + Chauffe » (« Ajouter une série », « Ajouter une chauffe » dans le « ⋯ » de l'exercice).

## 2. Les mots

| Avant | Maintenant | Pour qui |
|---|---|---|
| « réserve 2 » | « À la fin, tu pourrais encore en faire 2. », sur la ligne grise | débutant, ou « Un exercice à la fois » |
| « Recul », « recul » | « Série plus légère », « plus légère » | tous |
| « Dégressive » | la même, avec « Juste après, plus léger, sans repos. » | tous |
| six types d'un coup | « Série normale », « Échauffement », puis « Autres types » | débutant, ou « Un exercice à la fois » |

Le nom en base (`recul`) et dans le code ne change pas. Les phrases ont été écrites sans test auprès de vrais débutants.

## 3. « Faire une semaine plus légère »

Le lien quitte l'accueil pour le « ⋯ » de la séance du jour, présent même sans routine du jour. Même geste, même pari (17/12). Le bandeau d'une semaine déjà plus légère et son « Annuler » restent sur
l'accueil, comme la carte du coach quand c'est lui qui la propose.

## 4. Deux restes de la série ratée

- Une série plus légère faite sous sa cible est en gris clair, comme les autres (`marquerSousLaCible` lit `l.recul`) : faite au plus à la charge demandée.
- « On passe à 15 kg : vise 13 à 15 reps » : ces reps sont celles de 15 kg. Tant que « Prendre 15 kg » n'est pas touché, la série suivante garde sa charge ET ses reps (`repsDUneAutreCharge`). Avant, elle
  affichait 17,5 kg avec les reps de 15 kg. Une réaction qui garde la charge pose toujours ses reps.

Tests : `tests/unit/v2-debutant-allege.test.js`, `v2-decharge-a-main-rendu.test.js`, `v2-ce-qui-t-a-arrete.test.js`.
