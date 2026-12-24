# La cloche de repos après un verrouillage, et ce que l'iPhone ne permet pas (24/12/2026)

Complète : ECRAN-SAISIE-V1.md

## Ce qui se passait (F11, L29 de la revue des écrans)

L'app ne relançait le son que dans l'état « en pause ». Après un verrouillage, un appel ou Siri, Safari le met dans l'état « interrompu » : jamais
relancé, donc cloche muette jusqu'à la fermeture de l'app. Et Safari peut aussi dire le son « en marche » alors que son horloge est arrêtée
(WebKit 263627 et 276687, ouverts) : tester l'état ne suffit pas. « Tester l'alerte de repos » répondait « Son joué » dans les deux cas.

## La règle (`v2/js/cloche.js`)

- Au retour dans l'app, on regarde l'horloge du son. Elle avance : on n'y touche pas. Arrêtée : pause, relance (le remède cité dans les deux fiches
  WebKit), puis on la regarde encore. Jamais de pause d'abord : un téléphone lent à repartir perdrait une cloche qui marchait.
- Toujours muet : le toucher suivant ouvre un son neuf (un navigateur ne l'accepte que sur un geste).
- La cloche vérifie elle-même qu'elle est partie. Sinon elle se tait pour de bon : jamais une cloche des minutes plus tard.
- « Son joué » ne se dit que si l'horloge a avancé ; sinon « Le son n'a pas pu partir. Réessaie. »

## Ce que l'iPhone ne permet pas, dit dans les réglages

Verrouillé, il arrête la page : aucune cloche ne peut partir. Il ne fait vibrer aucune app web. En mode silencieux, il tait le son du web ; on peut
passer outre, mais cela couperait la musique de la personne : on ne le fait pas. « Garder l'écran allumé en séance » reste le bon réglage.

**Pas prouvé sur un vrai iPhone** : les essais imitent ses états. À faire : repos, verrouiller 20 s, déverrouiller, attendre la fin du repos.

Tests : `v2-cloche-de-repos`, `v2-tester-alerte`.
