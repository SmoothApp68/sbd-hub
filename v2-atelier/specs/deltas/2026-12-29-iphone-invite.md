# Sur iPhone, un invité crée son compte d'abord (29/12/2026)

Complète : ECRAN-PROFIL-V1.md §3.5 · 2026-12-26-partage-et-arrivee.md

Oui d'Aurélien le 29/12/2026. Texte relu par le designer.

## La cause

L'encart de l'entrée (« Sur iPhone, installe TrainBase d'abord ») date du 22/10, quand tout le monde pouvait créer un compte dans l'app installée. Depuis le
26/12, un compte se crée avec une invitation, et l'invitation est gardée dans le navigateur : Safari et l'app installée ne partagent pas leur stockage. Qui
suivait l'encart arrivait dans une app qui ne pouvait plus créer son compte.

## La règle

L'encart (`rendreEncartInstaller`) lit l'invitation, dans les deux modes (inscription, connexion) :

| Invitation | Ce qu'il dit |
|---|---|
| bonne | « Sur iPhone, commence ici. » / « Crée ton compte ou connecte-toi sur cette page. Ensuite, ouvre Programme : tu y verras comment mettre TrainBase sur ton écran d’accueil. Tu t’y connecteras une fois de plus, avec le même e-mail. » ; aucun bouton : rien à installer maintenant |
| pas encore lue, ou illisible | rien |
| aucune, ou déjà servie | « Sur iPhone, installe TrainBase d'abord. », comme avant |

Android, ordinateur, app installée : jamais d'encart, comme avant. « Comment faire » attend dans Programme (« Tu utilises TrainBase dans Safari. ») et dans
le Profil. L'e-mail de confirmation porte un code : on reste sur la page. L'app installée se connecte par mot de passe, ou par code après « Mot de passe oublié ? ».

Tests : `v2-iphone-ecran.test.js`, banc `arrivee-ecran.js` (G). Pas joué sur un vrai iPhone.
