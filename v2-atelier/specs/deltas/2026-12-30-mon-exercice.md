# Delta du 30/12/2026 : « Mon exercice », celui que le catalogue n'a pas

Complète : ECRAN-SAISIE-V1.md (§7 quindecies, la recherche d'un exercice) et ECRAN-PROFIL-V1.md (§2.4 quater, rattacher un nom importé).

Maquette validée par Aurélien le 30/12/2026, 17 h 38 UTC. Le même jour, 17 h 39 : tout exercice ajouté arrive dans une liste que l'équipe trie.

## Pourquoi

Sur 87 noms de machines et d'exercices de salle essayés, 45 ne donnaient aucun résultat ; une trentaine existent pourtant sous un autre nom. On aide donc d'abord à **retrouver**, puis on laisse **ajouter**.

## Retrouver

Quand aucun nom ne correspond, les mots tapés se cherchent aussi dans le muscle principal et le matériel (« machine ischios »), sinon les noms les plus proches : « Aucun nom exact. Peut-être : ». Une seule fonction, `Routines.peutEtre`. Rien n'est choisi à la place de la personne.

## Ajouter

« Pas dans la liste ? Ajouter mon exercice », sous les résultats dès qu'un mot est tapé, dans une séance, une routine, « Remplacer » et l'aperçu d'un programme. À l'import, « Le garder comme mon exercice », puis le nom inconnu suivant s'ouvre.

La personne donne un nom et choisit **celui qui lui ressemble** (jamais choisi d'avance) :

| Repris du voisin | Jamais repris |
|---|---|
| muscles, matériel, façon de noter, part du poids du corps | mouvement (donc frères), parent, échelle, description, compte d'un côté |

Il n'a donc aucun frère : aucune charge ne passe de l'un à l'autre, la première fois se cherche comme pour tout exercice neuf, et le coach ne le met jamais d'office (`Modele.pasDOffice`, « personnel »). Dans « Remplacer » seulement, son voisin parle pour lui (`Modele.freresPourRemplacer`, `ajoutesQuiRessemblent`).

Sur sa page, « ⋯ » : renommer ; changer celui qui lui ressemble (avec des séries, seulement un exercice noté pareil : sinon elles ne se reliraient plus) ; supprimer, seulement s'il n'a servi à rien.

## Sans réseau

Il part par la file, **avant tout le reste** : ses séries, sa routine et son nom d'import le citent. Refusé, il ne retient que ce qui le cite. Une routine s'enregistre hors de la file : `Donnees.avantUneRoutine` envoie d'abord les exercices en attente. Une lecture de la base ne l'efface pas tant qu'il attend (`THMonExercice.fondre`).

## Son nom

Un texte libre, donc jamais montré aux autres : « Exercice personnel » (`Modele.nommer`, et `social_decouvrir` en base). Hors du classement de force. Jamais envoyé à l'IA : ni son nom, ni son identifiant (`Assistant.contexteDe`, `prives`).

## La liste à trier (v2_211)

La liste, ce sont les exercices ajoutés eux-mêmes, groupés par `exercices_a_trier()` : nom, matériel, muscles, voisin, nombre de personnes, jamais qui. L'app ne peut pas l'appeler. Le tri s'écrit dans `exercises.tri` : `doublon` (son nom devient un synonyme), `officiel` (on crée la fiche), `ignore`. Les recherches sans résultat ne sont pas envoyées. L'écran et la page Confidentialité le disent.

Proposer ensuite la fiche officielle à la personne (`officiel_propose`, `officiel_reponse`) : colonnes prêtes, aucun écran, attend l'accord d'Aurélien.
