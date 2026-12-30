# L'accord pour les mesures du corps (30/12/2026)

Complète : QUESTIONNAIRE-COACH-V2.md et SCHEMA-REEL.md.

**Décision** (Aurélien, 30/12/2026, maquette validée ; migration v2_212 validée le même jour et posée). Le poids, la masse grasse et les mensurations se traitent comme des données de santé (RGPD, article 9) :
un accord exprès, à part, avant la première, aussi facile à retirer qu'à donner. La taille ne servait à aucun calcul : elle n'est plus demandée, ni affichée, ni lue.

## L'état (`THCorps.etatAccord`, une seule lecture)
Trois dates dans `profiles` : `mesures_accord_a`, `mesures_question_a` (« Pas maintenant »), `mesures_retrait_a` (écrite par la base seule).

| État | Quand | Ce qui se passe |
|---|---|---|
| `donne` | un accord PLUS RÉCENT que le dernier retrait | tout marche |
| `cote` | « Pas maintenant », d'un compte qui avait déjà des mesures | rien n'est effacé, plus rien ne les lit |
| `a_demander` | ni l'un ni l'autre | l'accord se demande avant d'écrire ; un compte d'avant garde ses mesures en attendant |

## Quand la question se pose
- À la première mesure, là où elle se note : « Poids » du Profil, « Ajouter » de l'écran Mesures, le poids du questionnaire, l'import des mesures de Hevy. « J'accepte » enchaîne sur la saisie demandée.
- À un compte d'avant qui a déjà des mesures : à l'ouverture de l'écran Mesures, une fois par ouverture de l'app. Jamais sur l'accueil, jamais en séance.
- « Pas maintenant » sans aucune mesure : rien ne s'écrit. Avec des mesures : `mesures_question_a`, elles sont mises de côté, et le poids arrondi comme les scores d'« Entre amis » sont retirés.

## Mises de côté : coupées à la source
`local.pesees` et `local.mensurations` sont vides en mémoire ; la copie du téléphone et la base gardent tout. Aucun écran, aucune règle du coach n'a son propre test : `mesuresSuiventLeProfil` passe à chaque
profil adopté.

## Le retrait (Profil › Réglages › Moi, « Accord pour mes mesures »)
1. La feuille dit ce qui s'efface et ce qui reste, et propose l'export d'abord.
2. Aucune mesure ne part pendant le retrait, et celle qui était déjà partie finit avant.
3. `mesures_retirer()` efface en base, tout ou rien. L'interrupteur reste allumé jusque-là. Une réponse perdue n'est pas un refus : la date de retrait relue en base tranche.
4. Alors seulement, le téléphone vide sa file de mesures, sa copie et son décalage secret. Sans confirmation : « Je n'ai pas la confirmation que c'est effacé. »

**Un second téléphone** l'apprend par `mesures_retrait_a` : il jette sa copie et ses mesures en attente. Si l'accord a été redonné depuis, seules tombent les mesures saisies AVANT le retrait. L'accord se relit en
base juste avant chaque mesure envoyée (`accordAvantLEnvoi`) : une app restée ouverte hors réseau ne réécrit rien. Sans réponse, la mesure attend, jamais une séance. Un accord donné hors réseau puis retiré ailleurs arrive trop tard : il ne rallume rien.

## Ce qui reste ouvert
- Effacer en base les tailles déjà notées (v2_210), sur sa propre carte.
- Le refus par la base d'une mesure sans accord (un téléphone resté sur une ancienne version) : plus tard, sur sa carte, sans jamais bloquer la file d'envoi.
- « Deux mois environ » dans les sauvegardes : 30 jours pour la copie chiffrée de GitHub, huit copies hebdomadaires sur le PC de l'éditeur.

Tests : `tests/unit/v2-accord-mesures.test.js`, banc `profil-creation.js` (section 92), mutations `mutations-accord-mesures.json`.
