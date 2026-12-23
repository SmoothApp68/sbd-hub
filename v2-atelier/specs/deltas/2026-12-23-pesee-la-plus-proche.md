# Une série au poids du corps compte avec la pesée la plus proche

Complète : REGLES-DE-COMPTAGE-V1.md §4 · BILANS-V1.md · ECRAN-PROFIL-V1.md · MOTEUR-PROGRESSION-V2.md « Delta du 23/12/2026 »

**Décision d'Aurélien (23/12/2026, sur carte, après recherche et contradicteur).** Avant, une pesée de plus de 14 jours ne servait plus : sans
s'être pesé, on voyait ses tractions, ses dips et ses pompes disparaître du tonnage. Les 14 jours venaient du « rapport au poids », sans source pour
un tonnage. Laisser une série de côté se trompe de 100 % ; la compter avec un poids ancien se trompe de quelques pour cent le plus souvent.

**Règle.** Le poids d'une séance (`Poids.poidsDeLaSeance`) est celui de la pesée LA PLUS PROCHE en date, avant ou après la séance, quel que soit
son âge ; à égalité, celle d'avant. Pesé hier, tractions avant-hier : celle d'hier, pas celle d'il y a un an. Jamais de moyenne entre deux pesées : le
poids lu est toujours un poids que la personne a noté, et l'écran peut dire lequel. Aucune pesée : la série n'est pas comptée, et l'écran le dit.

**À l'écran** (récap et détail d'une séance). Quand la pesée la plus proche est à 14 jours ou plus et qu'une série au poids du corps compte :
« Tes séries au poids du corps comptent avec ta pesée du 29 sept. » Une date, un fait : aucun kilo, aucune
demande. Sans aucune pesée, ou quand l'aide notée dépasse le poids connu (c'est lui qui n'est plus le bon) : « … ne sont pas comptées : il me manque
une pesée. Pèse-toi pour les compter. » Une série à l'élastique, ou à l'aide vide, reste hors du tonnage.

**Qui lit quoi.**

| Lecteur | Poids lu |
|---|---|
| tonnage d'une séance, d'une semaine, d'un mois, de l'année | `Poids.poidsDeLaSeance` |
| cran d'un lest, poids rond du tonnage vu par les amis | `Poids.dernierPoidsConnu` : la dernière connue ce jour-là, jamais postérieure |
| rapport au poids, « perdre du poids n'est jamais une baisse » | `Poids.poidsALaDate`, 14 jours, inchangé |
| score DOTS publié | `Poids.poidsALaDate`, 90 jours, inchangé |

Un verdict du coach garde ses 14 jours : une baisse ou un ratio lus avec un vieux poids diraient une chose fausse, un tonnage non.

**Un exercice lesté retrouvé après plus d'un an** repart plus léger même sans pesée récente : la dernière pesée connue suffit à lire 80 % de la charge
réelle. Sans aucune pesée, 80 % du lest seul : 20 kg deviennent 15 kg. Avant, il gardait ses 20 kg, le plus haut quand on en sait le moins.

Tests : `v2-charge-effective`, `v2-poids`, `v2-baisse-poids-de-corps`, `v2-exercice-retrouve`.
