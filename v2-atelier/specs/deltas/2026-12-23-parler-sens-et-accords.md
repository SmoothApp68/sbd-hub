# « Parler au coach » : le sens reste, l'accord se retire

Complète : ECRAN-SAISIE-V1.md · ECRAN-PROFIL-V1.md

Seconde relecture du 23/12/2026 (IAP-1, 2, 3, 6, 9, 10, 11, 12). La fonction `demander-coach` ne change pas.

| Avant | Maintenant |
|---|---|
| « arrête de me mettre des tractions » partait sans « arrête » | les mots de refus font partie du vocabulaire (`MOTS_DE_DEMANDE`) |
| « coach » citait le développé couché, « muscle » le muscle-up | un exercice se cite au mot exact (`exercicesCites`) ; un mot courant ne cite rien seul |
| le back lever, le drapeau : « hors sujet » | un exercice de la bibliothèque est de l'entraînement ; la phrase part précédée du mot « exercice » |
| « je suis une vache » laissait partir « vache » | un mot rare de la bibliothèque (moins de `MOT_COURANT` = 3 exercices, convention) ne part qu'avec un autre mot du même nom |
| un poids en emoji ou espacé (« 6 5 kg »), le « 06 » d'un numéro partaient | des chiffres qui se suivent font un seul nombre ; rien ne part d'un nombre qui commence par 0 |
| « des séances de 45 » perdait le 45 | une durée sans « min », si elle est plausible et qu'aucun exercice n'est nommé |
| en panne, la question était effacée | elle revient dans le champ |
| les accords ne se retiraient pas | Profil › Mon coach, un interrupteur par accord : couper écrit `null`, rallumer rouvre la feuille d'accord |

**L'ordre des filtres ne change pas** : détresse, santé, gabarit et alimentation d'abord. Une partie du corps sans symptôme (« élévation latérale un
bras ») ne passe que si deux mots du même exercice sont dits, dont un qui n'est pas une partie du corps.

**Un accord donné garde son interrupteur même sans accès à l'IA** : le retrait ne dépend pas d'un abonnement.

**La page Confidentialité** dit chaque table de la base ; une table neuve doit être classée dans `v2-confidentialite-complete.test.js`.

Tests : `v2-parler-sens-garde`, `v2-confidentialite-complete`, `v2-parler`, banc `[PAC]`.
