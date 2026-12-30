# Le bouton de la page d'arrivée se voit sans descendre (30/12/2026)

Complète : ECRAN-PROFIL-V1.md

Suite de deux deltas : `2026-12-26-partage-et-arrivee.md` et `2026-12-29-premiere-ouverture.md`.

Demande d'Aurélien, maquette relue par le designer et validée le 30/12/2026. Défaut : « Rejoindre la liste » venait après une image de 240 px et trois lignes. Il passait sous le bas
d'un écran de 510 px de haut, ou de 640 px avec un texte agrandi à 1,3. Et la page défilait d'environ 96 px dans le vide : la place d'une barre d'onglets absente.

**La règle.** Le bouton entier à l'écran, sans descendre. Aucun mot ne change.

- L'ordre : la phrase, le mot d'une invitation s'il y en a un, le bouton, « Tu connais quelqu'un… », puis les trois lignes. Pareil pour « Créer un compte ».
- L'image suit la hauteur : 110 px sur un écran court, 40 % de l'écran sur un grand. Dès qu'il y a la place, elle passe sous « Se connecter ».
- Sans compte (arrivée, liste d'attente, connexion), la place des onglets n'est plus gardée en bas. Celle des messages du bas (`--h-toast`, `--h-maj`) reste.
- La page du premier chargement et celle de l'app sont la même (`Arrivee.rendre`) : rien ne saute.

Vérifié dans un navigateur simulé (`tests/banc/arrivee-ecran.js`, « A ter ») : six tailles, de 360 × 510 à 390 × 844. 510 px est une estimation du navigateur d'Instagram sur un petit
téléphone, jamais mesurée. En texte agrandi, sur 510 px, le coin transparent de l'image touche « Se connecter » de 7 px : rien ne se voit.
