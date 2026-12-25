# Le lest recule corps compris, et deux petites remises en règle

Complète : MOTEUR-PROGRESSION-V2.md (§9.29, §9.38, §9.42 bis et le delta du 23/12/2026 « l'écart d'un cran de lest »), VOIX-DU-COACH-V1.md (« palier »).

Trouvé en comparant 80 règles déjà décidées à l'app (25/12/2026). Rien de nouveau n'est décidé ici. Test : `tests/unit/v2-lest-recul-charge-reelle.test.js`.

## 1. Avec un lest, le recul se lit sur la charge réelle

Décision d'Aurélien (23/12/2026) : le poids du corps compte pour les exercices où l'on se soulève. Un saut en avant le comptait déjà (`Moteur.partDuCran`), un retour en arrière non :
5 % de 40 kg de lest font 2 kg, quand la personne soulève 120 kg.

`Moteur.reculDeCinqPourCent(voisineFn, P, corps)` est la SEULE écriture du recul de 5 % : le cran le plus proche de 95 % de `chargePortee(P, corps)`, moins la part du corps. La charge du
retour (`chargeDuRetourDe`) estime le bas de la zone sur la charge réelle, puis retire la part du corps. Les deux, la fois d'après et pendant la séance.

La preuve que c'est juste : 40 kg de lest à 80 kg de poids du corps finit comme 120 kg à la barre.

| À 80 kg de poids du corps, 3 à 5 reps | Avant | Maintenant | 120 kg à la barre |
|---|---|---|---|
| 40 kg, 1 rep à fond | 37,5 kg | 27,5 kg (107,5 réels) | 107,5 kg |
| 40 kg tenu trois fois, puis 0 rep | 37,5 kg | 35 kg | 115 kg (5 % ; le cran le plus proche) |
| 20 kg, 1 rep à fond | 17,5 kg | 7,5 kg | |
| 5 kg, 1 rep à fond | 2,5 kg | 2,5 kg | |

- **Sans pesée récente**, la charge réelle n'est pas connue : le recul reste celui du lest seul, sans estimation, comme avant.
- **Ce recul s'arrête au plus petit lest** : en cherchant le cran le plus proche, il ne saute jamais de 5 kg à 0. Depuis le plus petit lest, un seul cran plus bas reste possible, comme avant
  (« Poids du corps × 2 » après trois séances sous 3 reps à 2,5 kg).
- **À la barre, aux haltères, à la machine** : rien ne change.
- Les trois phrases qui disent 5 % (« 95 % de cette charge », « je baisse d'environ 5 % », « On allège : … environ 5 % de moins ») ajoutent « ton poids de corps compris » : sans ces mots, 40 puis 35 kg
  se lirait 12 %.

Vu à côté, pas corrigé ici (même cause, plus gros) : les séries plus légères après une grosse série au lest (`reculSurLeMaxDuJour`) se calculent encore sur le lest seul.

## 2. La durée d'un premier bloc part du conseil

La feuille conseillait 6 semaines à un débutant et se remplissait à 4. `semainesDuPremierBloc` (app.js) lit le premier conseil de `THReco` pour ce profil ; la feuille et la carte « Passer
en cycles » lisent toutes deux cette fonction. Niveau inconnu : `Moteur.SEMAINES_BLOC_DEFAUT`. La durée reste modifiable, un bloc suivant garde celle du précédent.

## 3. « palier » ne se dit plus dans le « Pourquoi » de la routine

« Ton palier d'ici est le sien » devient « la charge vient d'elles ». La garde de la voix (`v2-voix`) lit désormais cette ligne dans tous ses modes ; elle ne la lisait pas.
