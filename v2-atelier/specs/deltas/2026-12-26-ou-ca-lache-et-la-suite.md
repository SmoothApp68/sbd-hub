# « Où ça lâche ? » et sa suite — 26/12/2026

Complète : MOTEUR-PROGRESSION-V2.md (« Delta du 20/12/2026 — la piste du blocage », remplacé par celui-ci)

**Décision d'Aurélien (26/12/2026)** : garder la question et lui donner une suite (maquette validée le même jour, « Voir le geste » sur l'accueil compris).

**Le défaut.** La question arrivait dès le premier blocage, en même temps que les essais du coach, et ne menait à rien : une phrase, puis plus jamais rien.

## Quand et à qui

- Une barre (couché, squat, soulevé) dont le compteur a fait DEUX tours de l'escalier : les essais ordinaires du coach (repos, série en plus) sont passés d'abord. La question les cite.
- Fiche du but (`pistesDeBlocage`) : Force, Muscle, Les deux. Jamais débutant, 65 ans et plus, « Me ménager », ni en sèche, ni une semaine légère, ni quand le coach se tait, ni pendant un autre
  essai.
- Les trois grandes barres seulement (`Modele.BARRES`) : ni un soulevé partiel, ni un squat hack.
- **Aucune réponse ne finit dans le vide** (`issue`, `seDemande`) : la question ne se pose que si CHAQUE réponse mène à un échange, à « c'est déjà dans ton programme » ou à un conseil, et une au
  moins à un échange. On ne cache jamais une réponse impossible : la personne ne trouverait plus la sienne.
- Une fois par exercice : une réponse, « Je ne sais pas » ou « Garder ma séance » ferment la question.

## L'échange (`THOuCaLache.echange`)

| La barre | Ça lâche | Le coach propose | Source |
|---|---|---|---|
| Couché | en bas | couché avec pause | coachs |
| Couché | au milieu, en haut | couché prise serrée | nous |
| Squat | les hanches montent avant les épaules | squat avant | coachs |
| Squat | en sortant du bas | squat avec pause | coachs |
| Soulevé | au décollage | soulevé en déficit | coachs |
| Soulevé | aux genoux | soulevé avec pause | coachs |
| Soulevé | en haut | soulevé avec pause | coachs (Silverberg) |
| Soulevé | la prise | aucun échange : un conseil (craie, une main dans chaque sens, tenir la dernière rep 5 à 10 s, sangles en dernier) | coachs (Pho) |

**Aucune étude ne prouve qu'une variante débloque une barre**, et l'écran le dit dans les deux cas. Le soulevé partiel sur supports n'est pas proposé (pas assez d'appui dans les sources lues).

- UN exercice laisse sa place : un petit (une isolation en charge et reps) de la séance de la barre, ou un second exercice du même geste (`duMemeGeste` : le roumain pour un soulevé, l'incliné
  haltères pour un couché). D'abord un exercice du muscle que la variante vise, puis d'un muscle qu'elle aide, puis d'un muscle de la barre ; à égalité, le petit. Autant de séries, jamais plus que
  la barre n'en a. La charge se trouve à la première séance.
- La variante reste dans la séance de sa barre. Un soulevé ne prend la place QUE d'un exercice du même geste (jamais l'extension de jambes ni le leg curl), là ou un autre jour : le second jour de
  tirage, à la place du roumain.
- Ce qui ne bouge jamais : un superset, une priorité, ce qu'un autre « oui » a posé ou changé (`JournalSeances.touche`), un exercice du bloc, gardé, sur « Entretenir » ou sous un essai du coach ; un muscle que
  ni la variante ni un autre exercice ne travaillerait plus.
- **Le bas du dos** : une variante du squat ne va pas là où il est déjà pris (un soulevé, ou deux exercices qui le chargent). Un soulevé de plus ne va jamais dans une séance où un autre exercice le
  charge, donc jamais le jour du squat (Silverberg le déconseille aussi) ; une exception : dans la séance du soulevé, à la place d'un exercice du même geste qui le chargeait déjà.
- La variante, une barre, passe avant les petits exercices ; « Remettre » rend l'ancien à son rang, ligne pour ligne.

## L'essai et le retour

- La réponse vit dans `cartes_semaine.pistes[barre]` : `{ ou, le, r, de, vers, depuis, avant, fin, suite }`. L'échange (`ops`) est un « oui » du journal unique des séances
  (`2026-12-26-un-seul-journal.md`, `piste:<barre>`) : « Remettre » est l'arrêt de tous les autres, « Garder » vide le journal, une séance réécrite par le coach l'arrête et garde la réponse. « En cours » se LIT : la routine porte la variante, la barre est au
  programme. Enlever l'une ou l'autre arrête l'essai sans rien écrire.
- Six semaines où les DEUX ont été faites (convention : les coachs lus vont de 4 à 8). Semaines légères hors compte ; une vraie coupure fait repartir ; la variante ou la barre abandonnée : l'essai
  dort et ne retient plus rien.
- Pendant l'essai, l'escalier ne propose rien sur cette barre (`escalier.muets`) et rien ne change l'exercice essayé (`avecLesEssais`, `exercicesDuPoint`).
- En séance : « Essai : semaine 2 sur 6 », troisième élément de la tête (I270). La feuille permet de remettre l'ancien tout de suite ; la fin de séance n'en demande rien (`Seance.essaiRemis`).
- Au bout : deux chiffres, les six semaines d'avant contre l'essai, dans la fourchette de reps du repère (un jour léger qui monte ne cache pas la barre lourde), puis son choix. Un fait, jamais une
  cause : « Je ne sais pas si c'est elle qui a fait bouger la barre. »

## Ce que la proposition a demandé à l'accueil

La proposition suit la réponse tout de suite, sous « Noté… Annuler ». La liste des cartes (`2026-12-26-accueil-une-carte-par-jour.md`) connaît donc la SUITE d'une carte : la note porte sa clé
(`noterLaReponse`, `suite`), `THAccueil.choisir` ne laisse passer qu'elle sous la note, après la reprise et les figures. La question et la proposition sont la même décision, donc le même sujet
(l'exercice) : c'est toujours la carte du jour, app rouverte ou réponse annulée. Répondre n'est pas ignorer : la proposition a ses trois jours à elle, même après une question vue trois jours.
Le retour des six semaines est un autre sujet.

## Ce que l'essai a demandé au journal

Une variante se pose au milieu d'une séance, là où les priorités posent surtout à la fin. Une ligne prise juste après elle perdait son voisin quand la variante partait, et revenait à la fin.
`retour` suit maintenant les voisins (celui d'avant, ou celui qui vient de revenir). Sur 1 400 suites de 9 gestes tirés au hasard (priorités, sport, essai), tout arrêté dans un ordre quelconque :
aucune ligne ni série perdue ; 4 suites sur 1 354 rendent deux exercices voisins dans l'autre ordre. Sans essai, mêmes séances qu'avant sur 6 300 gestes.

## Relecture par un contradicteur (26/12)

Corrigé : le leg curl qui partait, le second soulevé le même jour, l'essai qui restait à « semaine 1 » pour toujours, la barre lourde cachée par le jour léger, la marche du fermier contre une
extension de jambes, la variante en fin de séance. Gardé : la prise serrée peut prendre la place de la dernière extension triceps (elle vise les triceps, six semaines, et la personne le voit).

**Décision d'Aurélien (26/12, sur carte)** : au soulevé, « En haut » donne le soulevé avec pause (plus le hip thrust) et « La prise » un conseil (plus la marche du fermier).

**Seconde relecture (26/12, 960 programmes de l'app rejoués).** Trouvé : une réponse sur deux, au soulevé, ne menait à rien ; l'extension de jambes partait pour un soulevé. Corrigé avec les règles
ci-dessus (0 réponse vide). Conséquence assumée : dans un programme de l'app, la question ne vient jamais au squat (rien n'y est échangeable sans abîmer la séance, ou la pause y est déjà) ; elle vient
dans les séances faites à la main qui ont une presse ou une extension de jambes le jour du squat.
Gardé malgré l'objection : le couché avec pause peut prendre la place de la dernière extension triceps (le couché les travaille) ; l'incliné haltères peut laisser sa place au couché avec pause (six semaines, dit avant), et un soulevé peut tomber la séance d'avant l'autre (l'app ne sait pas quels jours).

Tests : `tests/unit/v2-ou-ca-lache.test.js`.
