# La reprise : une réponse par coupure, et une carte qui ne promet que ce que le calcul fera

Complète : MOTEUR-PROGRESSION-V2.md (§9.9, la reprise), `deltas/2026-12-23-reprise-des-quatre-semaines.md`, `deltas/2026-12-23-reprise-moins-de-series.md`,
`deltas/2026-12-23-reprise-des-figures.md`.

**Décision** (24/12/2026 ; quatre défauts signalés par la relecture de nuit, REP-1 à REP-4 ; diagnostic
`recherche/coach-en-seance-facettes/reprise/DIAG-REP-1-A-4-24-12.md` ; causes et corrections validées par le coordinateur sous la délégation d'Aurélien du
23/12). Aucune règle de coaching ne change : la table des doses, les marches et les mots sont ceux du 23/12. Ce qui change, c'est ce que l'app RETIENT d'une
réponse, et ce que la carte lit avant de promettre.

## 1. Une réponse vaut pour sa coupure (REP-1)

**Le fait.** « Oui » à « On repart en douceur ? », puis une première séance plus de 28 jours après ce « Oui » : la reprise était oubliée (100 kg × 8 demandés
au lieu de 80), et la carte ne revenait pas (elle jugeait la réponse encore bonne). Deux lecteurs, deux durées de vie.

**La règle.** Les 28 jours (`Moteur.JOURS_DU_RETOUR`) se comptent depuis le RETOUR DE LA PERSONNE (la première séance après l'arrêt, `arret.retour` ; tant
qu'elle n'est pas revenue, la séance qui s'ouvre), plus depuis le jour du « Oui » (`retourDeLExercice`). Ce que la fenêtre écarte reste écarté : un exercice
refait plus de 28 jours après le retour de la personne n'est plus une reprise. Sans arrêt connu (un appelant qui ne connaît pas les séances de la personne),
la lecture d'avant, autour du « Oui ».

## 2. Une réponse par coupure (REP-3)

**Le fait.** `cartes_semaine.reprise_douce` ne gardait QU'UNE réponse, et la reprise n'est stockée nulle part : elle se relit dans l'historique à partir de
cette réponse. Répondre à une seconde coupure effaçait donc la première reprise. 100 kg × 8, sept semaines d'arrêt, « Oui », une séance à 80 kg, cinq
semaines d'arrêt : « Non » donnait 80 kg dits « ta charge de travail », « Oui » donnait 72,5 kg (deux baisses).

**La règle.** Les réponses se rangent par coupure : `cartes_semaine.reprises_douces`, `{ '<avant>': { r, le } }`, où `avant` est le dernier jour d'avant la
coupure (`coupureDuRetour().avant`). Aucune colonne.

- **Lire** : `Profil.reponsesDeLaReprise` (toutes, de la plus ancienne à la plus récente), `Profil.reponsePourLaCoupure` (celle de CETTE coupure : la carte
  ne se repose pas), `Profil.aDitOuiALaReprise`.
- **Écrire** : `Profil.reprisesAvecLaReponse(profil, coupure, r, jour)`, par la file du profil comme toute carte. « Annuler » remet l'état d'avant.
- **L'ancienne forme reste LUE, jamais réécrite en silence.** Une réponse rangée sous `reprise_douce` vaut pour la coupure qu'elle suit ; elle s'efface
  seulement devant une réponse rangée, plus tard, pour le même arrêt.
- **Deux appareils.** La colonne se fusionne par clé (`Profil.fusionnerParCle`) : chacun répond à une coupure que l'autre n'a pas vue, les deux réponses
  restent ; les deux répondent à la même, il en reste une, entière, celle du dernier envoi.
- **La liste reste courte.** Une réponse de plus d'un an (`Moteur.SEUIL_EXERCICE_RETROUVE`) ne change plus aucun calcul (au-delà d'un an sans l'exercice la
  dose vaut pour tous) : elle n'est plus lue, et la réponse suivante ne la réécrit pas.
- **La prudence** porte une liste, `prudence.douces` (`[{ depuis, arret }]`, un « Oui » par arrêt, `Moteur.doucesDe`) ; la prudence figée d'une séance
  d'avant ce jour (`douceDepuis`, `douceArret`, relue d'un brouillon) reste lue.
- **Le moteur** lit un épisode par « Oui » (`repriseEnMarches` ← `episodeEnMarches`), du plus ancien au plus récent, EN UNE PASSE : chaque épisode s'arrête au retour suivant, et la consigne de sa séance de retour se rejoue avec CE « Oui » seulement, sur un historique où les reprises d'avant sont déjà marquées (avec tous les « Oui », elles se reliraient une seconde fois sur des séances déjà neutres ; et le calcul doublerait à chaque « Oui » de l'année : trouvé en rejouant des vies entières, 17 minutes au lieu de 8 pour une vie à deux « Oui ») : les séances de CHAQUE reprise
  restent des séances de reprise, elles ne votent pas. L'épisode qui vaut est celui du dernier « Oui » qui a un retour pour cet exercice.

Le tableau devient : au second retour, sans réponse, « Non » ou « Oui », 90 kg × 8 (la part du second arrêt lue sur 100 kg, une seule baisse), puis 100 kg.

**Le coach dit ce qu'il n'a pas lu** (MOTEUR §9.54, I280 ; trouvé en rejouant des vies à deux « Oui », où le contrôle sonnait 22 fois). Sans seconde réponse ou sur
« Non », la reprise continue : la séance à 80 kg est lue pour la marche (`fondement.retrouve.lue`), comme avant. Sous un second « Oui », la dose se lit sur la charge
d'avant (100 kg) et la séance à 80 kg n'est lue pour rien : le fondement la nomme (`fondement.reprisesNonLues`, posé là où la consigne se rend) et `seancesNonLues` en
fait une raison de plus, `reprise`. Le « Pourquoi » ajoute : « Ta séance du 21 juil. (reprise) n'est pas lue. » Aucune consigne ne change.

**Ce qui ne se rattrape pas.** Un profil où une seconde réponse a déjà écrasé la première (avant ce jour) garde ce qu'il a : la première n'existe plus.

## 3. La carte demande au coach ce qu'il dosera (REP-2 et REP-4)

**Le fait.** La carte se posait à qui avait « une série avec des kilos » dans tout son historique (`faits.aUneChargeAReprendre`, retirée). Elle se proposait
donc encore à qui était revenue et avait déjà refait ses charges, et à qui le coach ne dose rien : sur des séries à charges montantes (80 × 12, 90 × 10,
100 × 8, 110 × 6) il n'y a pas de charge de travail, le moteur se tait.

**La règle.** UNE question, posée au calcul lui-même (`app.js`, `chargesADoser`) : pour chaque exercice à charge que la personne va refaire, la consigne
d'aujourd'hui, la personne SUPPOSÉE avoir dit « Oui », porte-t-elle une reprise (`Moteur.repriseSurOui` : le retour à la dose pas encore fait, ou la reprise
au cran) ? Aucune seconde règle : c'est la consigne que la séance lirait. Le « Oui » supposé ne s'écrit nulle part.

- Les candidats (`faits.exercicesACharge`) : les exercices à charge du programme ; sans programme, ceux pratiqués dans les 28 jours avant l'arrêt.
- Aucun exercice à doser : pas de carte. La carte des figures suit la même lecture.
- Une partie seulement : la carte dit le nombre, « Je pars plus léger qu'avant sur un exercice. » (ou « sur 3 exercices. »), et ne promet rien pour les
  autres ; elle ne dit pas non plus « Ta première séance compte aussi moins de séries. », qui peut être déjà faite.
- Tous : la phrase du 23/12, inchangée.
- Après plus d'un an, la carte reste : les deux réponses partent plus léger, le « Oui » change la remontée.
- La carte attend les routines lues (`etatRoutines`), comme elle attend le profil et les séances.

**Noté pour plus tard, non codé.** Sur des séries à charges montantes, faut-il appliquer la part à chaque ligne de la dernière séance ? Ce serait une règle
neuve sur un exercice où le coach se tait partout ailleurs : à juger à part, avec la question « le coach doit-il parler sur des séries montantes ».

Aucun invariant de plus (I19 lit `Moteur.doucesDe`), aucune colonne, aucun mot nouveau hors de `Moteur.MOTS_DE_LA_REPRISE`. Tests :
`tests/unit/v2-reprise-deux-coupures.test.js` ; à l'écran : `tests/banc/reprise-ecran.js`, scénarios E (seconde coupure), F (tout refait) et G (refait en
partie) ; mutations : `tests/banc/mutations-reprise-deux-coupures.json`.
