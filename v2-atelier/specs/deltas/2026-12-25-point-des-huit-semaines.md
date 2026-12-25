# Le point du coach, toutes les 8 semaines (25/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md, ECRAN-SAISIE-V1.md.

Maquette relue par le designer, puis validée par Aurélien le 25/12.

## À quoi ça sert, pour qui
Hors bloc, les charges et les séries bougent, les exercices jamais : plus rien ne regardait le programme. Toutes les 8 semaines avec séances, le coach relit les exercices du programme et propose AU PLUS UN changement. Pour tout le monde sauf : débutant (il a déjà ses changements), « Juste un carnet », bloc en cours (son bilan), « Ta priorité » en cours (son propre point).

## Quand (`THPoint.dernier`)
- On compte les semaines civiles où une séance du programme a été faite, par groupes de 8. Une semaine sans séance ne compte pas et ne se dit pas.
- Une vraie coupure (`Moteur.SEUIL_DE_LA_COUPURE`), la fin d'un bloc ou l'arrêt d'une priorité font repartir le compte. Pendant une coupure ouverte : rien, la reprise d'abord.
- Tout se déduit des séances : rien ne s'écrit au calcul. 8 semaines est un repère de coachs (6 à 12 selon eux), aucune étude ne le fixe.

## Ce que « avance » veut dire (`THPoint.comparer`)
La meilleure série des 8 semaines contre la meilleure des 8 d'avant, corps compris, hors semaines allégées ; au premier point, contre ses deux premières semaines. Chaque fourchette de reps se lit contre elle-même, ou contre sa voisine (9 reps, puis 8) : un jour lourd ne se compare pas à un jour léger. « À plat » ne se lit que sur une fourchette encore faite dans les deux dernières semaines : passer de 15 reps à 8 plus lourd n'est pas un exercice qui n'avance pas. Une fourchette voisine ne se compare que si elle porte la meilleure série de toute la période. Rien de comparable : l'exercice n'est pas compté. En sèche, tenir sa charge compte comme bon. À l'écran, « Avancent » et « Pas encore », jamais une cause.

## Le changement proposé
- Candidat : fait au moins 6 semaines sur 8, n'avance pas, pas reparti depuis, aucun essai du coach en cours sur lui (la série en plus va au bout d'abord), ni barre lourde, ni priorité, ni « Entretenir », ni gardé au point d'avant. Le plus longtemps à plat d'abord.
- Remplaçant : `Generateur.changementAuPoint`, la même règle que les changements de bloc (même geste, autre matériel, déjà fait ou au programme du coach, jamais un exercice quitté ou écarté). Aucun remplaçant : aucune proposition.
- Le changement du point d'avant n'a rien donné : le coach propose de revenir à l'ancien, une seule fois : jamais d'aller-retour.
- Constat seul, sans proposition : sèche, 65 ans et plus, but Forme (`changerAuPoint` dans la fiche du but).

## Où ça se voit
- Une proposition : une carte sur l'accueil, trois jours où elle s'est montrée au plus, avant « Ta priorité ». Puis la ligne sous le nom du programme, jusqu'à une réponse.
- Rien à proposer : aucune carte. Une ligne dans Programme, qui part une fois ouverte ou après 7 jours.
- Le dernier point reste en haut de « Le coach relit ce dossier ».
- « Garder l'exercice » se tait aussi au point suivant. « Plus tard » range la carte, la ligne reste. Chaque geste a son « Annuler », là où il a été fait (accueil, Programme, relecture).
- « Rien à changer » ne se dit que si tout avance ; sinon « On continue ». Pendant une séance, la feuille dit de la terminer d'abord.
- Tant que tout l'historique n'est pas lu (téléphone hors ligne à l'ouverture), le point se tait, comme les autres cartes du programme.

## Ce qui s'écrit
Les réponses : `cartes_semaine.variation['point:<fin>'][slug]`, avec celles des autres accessoires, donc un exercice quitté ici ne revient par aucune carte. Le dernier changement et « Plus tard » : `cartes_semaine.point`. Le geste qui arrête la dernière priorité (tractions ou muscle) garde sa date (`ta_priorite.fin`, écrite par `ecrireLaPriorite` seule). Ce que l'appareil a montré : une clé locale par compte. Aucune colonne neuve.

## Écarté
Recommander d'office un muscle à mettre en avant : l'app voit des charges, pas un muscle en retard. Attendre que tout ait été essayé en séance : 12 à 24 semaines, trop tard.
