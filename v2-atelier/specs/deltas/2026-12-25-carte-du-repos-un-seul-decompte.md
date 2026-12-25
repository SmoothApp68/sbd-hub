# La carte du repos : « L'affiche » (25/12/2026)

Complète : ECRAN-SAISIE-V1.md

Essai de la 1.3.1 sur un vrai téléphone (Honor) : le repos se voit, « Repos terminé » arrive et vibre. Aurélien la veut plus belle ; sur maquette, il a
choisi « L'affiche ». Tout part dans un seul fichier, la 1.3.2 (`versionCode` 5, enveloppe 7).

- **Trois choses à lire, pas une de plus** : le temps en très gros, une jauge ambre qui se vide, la série qui vient (« 110 kg × 3 »). Le nom de l'exercice
  ne s'écrit que lorsqu'il change (`motsDuReposNatif`). Ni rang, ni dessin, ni disques à charger : écartés par lui.
- **Repliée** (et sur l'écran verrouillé), Android ne laisse que 48 dp : le temps et la série sur une ligne, la jauge dessous, « Passer » à droite.
  Une série trop longue rétrécit, elle ne se coupe pas.
- **« Repos terminé »** devient la petite ligne, la série à faire la grande.
- **Clair ou sombre avec le téléphone** : les textes sont ceux des notifications, la jauge a sa couleur dans chaque mode.
- **La jauge avance par pas** (un vingtième du repos, 5 s au moins). Le temps, lui, est tenu par Android à la seconde. Chaque pas repose la carte, et une
  montre qui recopie les notifications peut vibrer à chaque fois (signalé pour Garmin) : aucun pas écran éteint, ni quand Trainbase est devant. La carte
  se remet à l'heure quand l'écran s'allume et quand la page se cache. Balayée, elle ne revient pas.
- **Le contrat** gagne `debut`, `valeur` et `nom` à côté de `texte`. Une app d'avant ignore le surplus ; un site d'avant n'envoie que `texte`, qui prend
  la place de la série. Android 16 en haut de l'écran, ou un téléphone qui refuse un dessin : carte ordinaire, avec la phrase entière.
- **Clair ou sombre en pleine séance** : Chrome refait alors son écran et la conversation meurt sans un mot (défaut déjà dans la 1.3.1). `Canal` la vérifie à
  chaque changement de réglage de l'écran et à chaque retour, et la rouvre si elle est morte.
- **Conversation perdue** malgré tout : la notification du site prend le relais, la série dans son titre. La carte garde la même tête, sans le nom
  de l'exercice.
- **Un seul décompte.** Celui d'Android, à côté du nom de l'app, ne s'affiche plus que sur ces cartes ordinaires.
- **« Montre suivie »**, au lieu de « Montre suivie pendant ta séance », coupé par le téléphone.
- **« Quitter » n'attend plus un service worker absent.** `Push.abonnementActuel` et `Push.desabonner` lisent `getRegistration()` ; `ready` n'aboutit jamais
  quand rien n'est installé. `Push.abonner` garde `ready` : il a besoin d'un service worker actif.

Tests : `v2-push`, `v2-repos-natif`, `v2-discussion-du-groupe`, banc `pouls.js`.
