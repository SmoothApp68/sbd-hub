# La fiche des machines (25/12/2026)

Complète : ECRAN-SAISIE-V1.md

## Pour qui

Une personne qui n'ose pas aller à la salle parce qu'elle ne sait pas quoi faire une fois devant la machine. L'app disait « Presse à cuisses, 5 kg × 10 » et cachait
« Comment faire » derrière le nom de l'exercice, dans une page qui sort de la séance. Maquette v4 validée le 25/12. Aucune question sur le poids ni sur la peur.

## Une seule place, sous le nom de l'exercice

`THFichesMachines.etat` (`v2/js/fiches-machines.js`, module pur) dit ce qui s'y montre :

| Moment | Ce qui se voit |
|---|---|
| Débutant, exercice jamais fait, c'est à lui | la fiche ouverte : Règle-la, Mets la charge, Installe-toi |
| Le même, si la machine existe en plusieurs modèles (presse) | « Laquelle ressemble à la tienne ? », puis la fiche |
| Dès la première série validée | « Note ton réglage » |
| Réglage noté | « Ton réglage · Cran 4 », à chaque fois |
| Exercice jamais fait, autre niveau, ou pas encore son tour | le bouton « Comment faire » |
| Exercice déjà fait, rien de noté | rien |

- « C'est à lui » : `exerciceQuiAttend`, le premier exercice pas commencé, si aucun autre n'est en cours hors de son superset. Une seule fiche ouverte.
- « Comment faire » s'ouvre par-dessus la séance : la fiche, le mouvement, et « Place tes pieds » à la presse.
- « Juste un carnet » : la fiche ne dit rien de la charge.
- Rien pendant la correction d'une séance passée, ni avant que l'historique soit lu.
- L'ordre est celui des gestes : la charge se met avant de s'asseoir. La fiche dit ce que la personne doit sentir, pas quel levier tirer : les machines diffèrent.
- Relue dans « Comment faire », la fiche parle de « ta charge » : le premier trou n'est que pour la première fois.
- Beaucoup de machines existent à pile ou à disques : la plus courante d'abord, l'autre d'un toucher (état d'écran, rien d'écrit).

## Le modèle de presse

Assise, inclinée et verticale sont trois exercices du catalogue : leurs charges ne se comparent pas. Le choix (`choisirLeModele`) change la séance ET chaque routine en service
(jamais une archivée) qui porte l'ancien modèle, à la même place, avec les mêmes reps et la même note ; sinon la question reviendrait. La réponse est rangée dans `profiles.cartes_semaine.modele_presse`. « Ce n'est pas ce
modèle » rouvre le choix tant qu'aucune série n'est faite. Une séance qui porte deux modèles : c'est voulu, l'app ne demande rien.

## Le réglage

Rangé dans `profiles.notes_exercices`, sous sa propre clé (`<slug>:reglage`, `{ texte, a }`, 60 signes) : il ne remplace pas la note de l'exercice et ne cache pas celle de la dernière
fois. Aucune migration. Aucune règle du coach ne le lit.

## Sans réseau

Les images existent déjà (`v2/widget/<slug>.webp`). Pour un débutant, `preparerLesFiches` les demande dès que le profil et les routines sont lus : le service worker les garde. Sans elles,
la fiche se lit sans image.

## D'où viennent les textes

Guides lus : EGYM, University of Western Ontario, PureGym, Basic-Fit, University of Sussex, Life Time, Legion, REP Fitness, Garage Gym Reviews, Life Fitness. Pratique de salles, pas des
études. Sans source lue, écrits d'après le catalogue : l'extension des triceps à la poulie haute et la hauteur des appuis aux mollets debout. Leg curl : « au bord du siège » est notre choix.
Place des pieds : de petites mesures d'activité musculaire (10 à 14 personnes entraînées), qui ne disent pas quel muscle grossit ; l'écran le dit.

## Pas encore fait

La première série sans disque à la presse inclinée ; « Ta première séance, comment ça se passe » ; « Ça ne va pas avec cet exercice » ; les fiches des haltères, de la barre, de
l'élastique, de la planche et de la presse verticale.
