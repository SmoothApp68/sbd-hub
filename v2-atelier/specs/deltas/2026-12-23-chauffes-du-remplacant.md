# Les chauffes du remplaçant, et quatre écrans qui disent la même chose que la règle

Complète : ECRAN-SAISIE-V1.md §5.2 · MOTEUR-PROGRESSION-V2.md §9.15 · §9.17 · §9.21 bis · §9.41 · QUESTIONNAIRE-COACH-V2.md

## « Remplacer » : le coach recalcule ses chauffes, la personne garde les siennes

**Le constat (seconde relecture du 23/12/2026).** Le remplaçant recevait les lignes pas encore faites de l'ancien, chauffes comprises (règle du 04/10/2026, d'avant les
chauffes posées par le coach). Leur nombre passait ensuite pour un choix de la personne.

| Remplacement, à 130 kg × 10 | Avant | Maintenant |
|---|---|---|
| Squat (trois chauffes du coach) par une machine | 65 × 6 · 90 × 3 · 115 × 1 | 90 × 3 |
| Machine (une chauffe du coach) par un squat | 90 × 3 seulement | la montée de la barre |
| Lignes de la routine, écrites par la personne | son nombre | inchangé |

- **Qui les a posées** se lit sur le dernier geste (`Seance.gesteDesChauffes`) : d'office, « Ajouter » ou « + Chauffe » = le coach ; sinon la personne. « + Chauffe » une fois de plus sur des
  chauffes déjà là : le nombre est devenu le sien, tout passe.
- **Le remplaçant reçoit ce que le coach propose pour lui** (`Plan.chauffesDuRemplacant`), avec « Annuler ». Rien à proposer (muscle déjà travaillé, charge légère) : aucune ligne, sauf si la
  personne avait accepté ou demandé celles de l'ancien. Jamais pendant le silence de quatre semaines après deux « Non merci ».
- **Sa charge n'est pas connue** : aucune ligne, comme pour un exercice nouveau du programme ; dès que la charge est tapée, la carte revient.
- **Les mêmes chemins** : « Machine prise », le catalogue, « J'ai du lest », « Essayer la marche », la version plus facile. Une séance corrigée après coup ne recalcule rien.
- **Un exercice quitté pendant l'échauffement ne compte pas comme travaillé** : il ne garde que sa chauffe faite, et son remplaçant garde les siennes (`queDesChauffes`, lu aussi par I125, I141 et I244).

## Pendant la recherche de charge, les chauffes suivent les reps de la ligne

Une presse à 200 kg × 11 en séance vide recevait cinq chauffes : la ligne montrait 11 reps, la montée ne les lisait pas (« reps inconnues »). Elle lit maintenant, dans l'ordre : la visée de la ligne,
les reps tapées, celles que la recherche propose, celles de la routine. Une seule chauffe, 140 × 3. I244 à I250 et I323 lisent la même chose. Une charge tapée sans aucune rep connue
garde la montée d'avant, plus prudente : on ne devine pas.

## Au poids du corps, la chauffe suit ce que la personne réussit

**Le constat (simulation de mois de séances, 23/12/2026).** Quelqu'un qui fait 0, 0, 0 aux tractions recevait une chauffe « poids du corps × 3 » en tractions : après un zéro le moteur se tait, et
la chauffe se calait sur les 7 reps écrites dans la routine. Déjà vrai avant la chauffe unique.

| Dernière séance | Chauffe avec le mouvement |
|---|---|
| 0 rep partout | aucune, à toute date et quelle que soit la routine |
| 1 à 3 reps | aucune (inchangé) |
| 5 / 7 / 10 reps | × 2 / × 3 / × 4 (inchangé) |
| Jamais fait, reps écrites dans la routine | le tiers de ces reps (inchangé) : c'est le niveau que la personne ou le programme annonce |

Des reps tapées aujourd'hui font foi. « + Chauffe » pose une ligne vide. La marche du dessous n'est pas posée en chauffe : le coach la propose déjà comme exercice après un zéro (§9.35). Gardé par I125.

## Les phrases et les conseils

- **« Une série de chauffe de 5 »** quand il n'y a qu'une ligne ; « Deux séries de chauffe de 5, en montant », « Trois… » : le nombre est celui des lignes à l'écran, jamais écrit d'avance.
- **Le questionnaire lit le niveau que le coach lit** (`Profil.ancienneteDuCoach`) : sorti du coaching de débutant avant un an, « Refaire mon programme » conseille comme Mon Profil
  (3 à 4 séances pour le muscle), et « Enchaîner des exercices ? » se pose. La durée affichée et les colonnes écrites ne changent pas ; une autre durée choisie à l'écran décide.

Tests : `v2-chauffes-et-conseils-soir`, banc `chauffes-237` (« Machine prise » sur la vraie app), mutations `mutations-chauffes-du-remplacant.json`.
