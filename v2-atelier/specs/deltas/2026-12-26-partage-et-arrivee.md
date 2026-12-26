# Le partage du film amène sur l'app (26/12/2026)

Complète : BILANS-V1.md · ECRAN-PROFIL-V1.md · SOCIAL-V1.md

Demande d'Aurélien (26/12/2026) : « quand on partage, les gens peuvent facilement venir sur l'app ? », « c'est presque notre meilleure pub », puis
« on veut que ce soit l'app mise en avant, pas le site ». Maquette validée le jour même.

## 1. La signature

- Le dernier écran de chaque film de l'année porte le logo et « TrainBase » en grand, et « Le coach qui s'explique. ». Plus d'adresse de site.
- Une image ou une vidéo PARTAGÉE porte la même signature en petit, sauf là où la grande est déjà. Elle ne se voit pas pendant le film.
- Une story cache le bas de l'image : ces textes restent au-dessus de 80 % de la hauteur, et les petits textes du bas remontent dans le fichier.
- Un seul fichier, `v2/annee/signature.js`. La petite est posée par le lecteur (`signer`), donc par tous les films, Winter Arc compris.

## 2. Deux liens

| Bouton | Lien | Pourquoi |
|---|---|---|
| « Envoyer à un ami » | une invitation (`/i/…`, une personne, 7 jours) | l'ami peut créer son compte |
| « Publier en story » | l'adresse de l'app | une invitation ne servirait qu'à la première personne |
| « Copier le lien » | l'adresse de l'app | dans une story, un lien se colle à la main |

- Le téléphone ne dit jamais à qui part un partage : c'est la personne qui choisit, par le bouton.
- L'invitation se demande à l'envoi. Feuille fermée : la même resservira. Refusée (hors ligne, déjà cinq en attente) : le lien général part, et l'écran le dit.
- Les écrans d'avant (un seul bouton) envoient le lien général.

## 3. La page d'arrivée

Pour quelqu'un sans session qui ouvre l'accueil, un profil ou une invitation dans un navigateur : ce qu'est l'app en trois lignes, puis « Créer un compte » ou
« on entre sur invitation ». L'app installée ouvre sur la connexion, comme avant. Une invitation déjà servie ou expirée le dit ; sans réseau, « Réessayer ».

## 4. Sur invitation pour le moment

`THConfig.INSCRIPTION_OUVERTE` (faux) : une porte, `THArrivee.peutCreer`, lue par la page, la connexion et `/inscription`. L'écran ne protège rien : la vraie
porte est côté serveur (`avant_creation_de_compte`, migration v2_196, branchée par Aurélien dans Supabase), qui lit le jeton que l'app envoie avec l'inscription
(`invitation`). Ouvrir à tous : passer le réglage à vrai ET débrancher ce contrôle.

Tests : `tests/unit/v2-partage-et-arrivee.test.js`, bancs `arrivee-ecran.js` et `film-annee.js`.
