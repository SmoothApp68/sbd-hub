# Un refus vaut partout, et changer une barre ne défait pas la phase

Complète : ECRAN-SAISIE-V1.md

Touche aussi QUESTIONNAIRE-COACH-V2 §5 bis (l'aperçu) et MOTEUR-PROGRESSION-V2 §9.22 (la phase).

## « Je n'en veux pas » parle de l'exercice, « Remplacer » parle de la place

Remplace « seule la place touchée change » (§7 quindecies.9, §5 bis) pour « Je n'en veux pas » seulement.

- **Aperçu.** Toutes les séances qui portent l'exercice changent du même geste ; celles déjà créées (création coupée) ne bougent pas, même par une place liée ; « Remplacer » non plus ne les touche plus. La phrase les nomme, avec leur titre à l'écran, quand il y
  en a plus d'une : « Y remplace X dans « A » et « B ». » ; « Y remplace X dans « A », Z dans « B ». » ; « … X sort de « C ». ». Puis « Une fois ton programme créé, je ne te proposerai plus X. ».
  Avant, dans l'aperçu fait de ses propres séances, l'exercice restait dans les autres, et la création ne l'écartait pas alors que l'écran venait de le promettre.
- **Éditeur.** « Enregistrer » n'écrit toujours que la routine ouverte. Ensuite, si une autre routine du même dossier porte encore un exercice refusé, une feuille demande une fois « Changer aussi
  les autres séances ? » : « X est encore dans « B » et « C ». Je te conseille d’y mettre Y à la place : ce sont les mêmes muscles. », ou « Je te conseille ces changements : … » et une ligne par remplacement quand elles ne
  reçoivent pas la même chose. Le pourquoi se vérifie (`Routines.memeMuscle` : un muscle principal en commun) ; sinon « c’est l’exercice le plus proche ». « Oui » porte le bouton jaune. « Oui, changer aussi » :
  ces routines sont écrites (même rang, mêmes séries, la charge et la note de l'ancien exercice en moins). « Non, seulement « A » », ou la feuille fermée : elles le gardent. L'exercice est écarté
  dans tous les cas. Rien en « Juste un carnet », ni après un enregistrement en échec. Les routines sans dossier comptent comme un même programme.
- **Les noms** se disent sans le matériel (« Hack Squat »), en entier quand deux d'entre eux ne se distinguent que par lui.
- Le bouton de l'aperçu dit « Créer ce programme », quel que soit le nombre de séances (avant : « Créer ces 4 routines »).
- En séance, rien ne change : un refus y est souvent passager.

## Un conseil du coach, ou un écart de la personne : deux questions (Aurélien, 27/12/2026)

Règle permanente : `.claude/rules/conseil-ou-ecart.md`. Le coach conseille : « Je te conseille… », le pourquoi, et la réponse conseillée en avant. La personne a fait autrement un jour : « Terminer » dit
« Tu as fait autrement que « A » : », la liste, puis « Garder ma routine » (choisi d'avance) et « Modifier ma routine ». Remplace « Cette séance s'écarte de « A ». », « Garder la routine » et « Reporter sur la
routine ». Le calcul des écarts ne change pas : il ne compte déjà rien de ce que le coach a posé.

## Quel remplaçant, dans l'éditeur

Dans l'ordre : ce que la personne fait déjà du même mouvement, jamais un autre modèle de la même machine (`Modele.memePoste`) ; le choix de l'aperçu (`Generateur.remplacantDuCoach`) ; le premier
frère de « Remplacer ». Quand la fiche du but tient au matériel (Force : une barre pour une barre, décision du 20/12/2026), le premier frère passe avant le choix de l'aperçu.

Avant, c'était toujours le premier frère : la presse refusée donnait une autre presse, le développé couché un développé au sol. Un exercice hors de la liste du coach (la presse horizontale) suit
maintenant la liste d'un de ses frères ; sa place disparaissait de l'aperçu.

## Une phase tient tant qu'une de ses barres est au dossier

`Moteur.blocAPhases` demandait une ligne à zone pour CHAQUE barre nommée. Remplacer une seule barre défaisait donc la phase des autres : « Bloc Lourd » au lieu de « Phase », puis un bloc Mix
proposé à la fin (48 programmes sur 48 construits en Force ou Force et muscle à un an et plus ; 108 barres sur 156). Une barre qui n'est plus au dossier ne compte plus, quand le bloc a la forme d'une phase (zone Lourd, 5 semaines,
décharge) : un bloc Mix dont une barre part ne devient pas une phase. Toutes ses barres remplacées, c'est encore une phase tant qu'une ligne du dossier garde sa zone. Une barre encore là et
repassée en Automatique rend toujours un bloc classique, comme décidé le 31/10/2026. Une séance rangée ne compte plus, sauf si tout le dossier l'est.

La phase suivante garde les barres du bloc ; si certaines ont quitté le dossier (`Moteur.barresDeLaPhase`), elle prend celles qui restent, puis celles mises à leur place, qui gardent la zone
de la ligne. Un exercice passé en Lourd à la main n'y entre pas tant qu'aucune barre n'est partie.

## Sources

Pratique de coachs (on change l'exercice que la personne déteste, on garde le reste) ; la portée est un raisonnement. Boostcamp la demande, MyFitCoach et Fitbod l'appliquent partout.
Détail, mesures et contradicteur : `/mnt/project-files/recherche/metier-coach/bloc32/`.

Touche aussi ECRAN-SAISIE-V1 §6.2 (la question de fin).

Tests : `v2-ecartes`, `v2-programme-construit-apercu`, `v2-phase-programme` ; banc `seance-ecran`, sections `remplacer` et `retrouver`.
