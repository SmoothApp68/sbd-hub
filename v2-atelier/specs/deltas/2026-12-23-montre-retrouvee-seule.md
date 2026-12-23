# La montre retrouvée seule, et le pic de chaque série

Complète : ECRAN-SAISIE-V1.md §7 · ECRAN-PROFIL-V1.md. Remplace, dans `2026-12-23-pouls-en-direct.md`, la connexion, l'écran de séance et
le graphique de fin ; ce que ce delta dit du rangement et de la confidentialité ne change pas.

Essai réel d'Aurélien (23/12/2026, Forerunner 165, activité Musculation lancée sur la montre) : le pouls arrive, mais la montre est trop longue
à trouver, et le chiffre en direct ne sert pas. Décisions du même jour, maquette validée : plus de chiffre en séance ; à la fin, une courbe avec
le pic de chaque série.

## Pourquoi c'était lent

Une montre déjà reliée au téléphone ne se signale plus : la recherche du navigateur ne la voit pas (constaté : relancer la diffusion la fait
réapparaître aussitôt). Et le navigateur refait recherche et liste à chaque fois. Dans l'app Android, c'est donc Android qui tient la montre.

## La connexion

- **Choisie une fois** (« ⋯ » › « Connecter ma montre »), elle revient seule au début de chaque séance, sans liste ni bouton. « Continuer sans »
  vaut pour la séance ; « Déconnecter ma montre » l'oublie. Une montre inconnue n'est jamais prise d'office : en salle, il y en a d'autres.
- **App Android** (enveloppe 5, Android 12 et plus : `Montre.java`, `montre-native.js`) : trois chemins ensemble, le premier pouls gagne : la
  montre déjà reliée au téléphone, celle de la dernière fois, l'écoute de celles qui se signalent. L'écoute continue écran éteint (service au
  premier plan, notification discrète, jamais sur l'écran verrouillé). Muette 30 s : on recommence. Cinq heures au plus.
- **La conversation** (postMessage de la Trusted Web Activity, relation `use_as_origin` dans `assetlinks.json`) : la page redemande toutes les 5 s
  ce qui suit la dernière seconde RANGÉE ; une page endormie ou tuée ne perd rien. L'app fermée d'un glissement lâche la montre.
- **Navigateur** (et Android 11 ou moins) : Web Bluetooth comme avant ; la montre revient seule tant que l'app reste ouverte.
- **Après 20 s** sans la trouver : « Je ne trouve pas ta montre. Coupe puis relance la diffusion du pouls sur ta montre. »

## Pendant

Un cœur sous la durée : « Montre », « Je cherche ta montre », « Montre perdue ». Une ligne seulement quand il y a quelque chose à savoir ou à
choisir : « Liaison perdue depuis 2 min. Je cherche ta montre, tu peux continuer ta séance. » Le pouls sous le repos est retiré.

## À la fin (`pouls-fin.js`)

Deux tuiles (pouls moyen ; au plus haut, et l'exercice), la courbe de la séance, une bande par exercice, un point par série (vide : chauffe), les
trous rayés. Un pic touché dit sa série ; un exercice touché s'agrandit. Aucune zone, aucun verdict.

Le lien ne se fait que sur l'heure des coches de Trainbase (rien n'est demandé sur la montre). Conventions de lecture, pas de la physiologie :

- Un pic : la courbe monte puis redescend d'au moins 5 battements. Il se cherche de 120 s avant la coche à 30 s après, sans toucher à la série
  d'avant ni à celle d'après : le pouls peut encore monter une fois la barre posée. Sans pic net, le plus haut entre 20 s avant et 15 s après.
- **Des séries cochées à moins de 20 s l'une de l'autre** : les plus hauts pics du moment, dans l'ordre, dits « probablement » (décision d'Aurélien).
  Moins de pics que de séries : « pas séparé », aucun chiffre.
- Une dégressive ou un rest-pause prolonge sa série : un seul pic. Aucune mesure à ce moment : « pas mesuré ».
- La réduction de la courbe garde les plus hauts et les plus bas de chaque tranche : une moyenne raboterait les pics.

Corrigé en passant : une connexion arrêtée pendant qu'elle se faisait aboutissait quand même et gardait la montre occupée, invisible ensuite.

Tests : `v2-pouls`, `v2-pouls-fin`, `v2-montre-native`, `TrameTest.java`, banc `pouls.js`. Aucun ne remplace la vraie montre.

## La question d'Android (permission, Bluetooth éteint)

Depuis Android 14, une app sans écran ouvert n'a pas le droit d'en ouvrir un, et l'écran d'ouverture de l'enveloppe se ferme dès que Chrome est là.
La question s'ouvre donc depuis la page, sur le toucher de la personne : l'enveloppe répond `question`, la page ouvre `intent://montre`
(`PermissionMontre`). Une reprise toute seule ne pose jamais de question. Une autre page web qui ouvre ce lien ne montre rien : aucune séance n'attend.
