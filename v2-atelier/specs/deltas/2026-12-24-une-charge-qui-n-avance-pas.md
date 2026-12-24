# Une charge qui n'avance pas : le gain se mesure contre la meilleure séance

Complète : MOTEUR-PROGRESSION-V2.md (« Delta du 23/12/2026 — une séance se juge sur ce qui a été demandé », I321) et `2026-12-23-seance-jugee-sur-la-demande.md`.

## Le défaut

Sous la zone, une charge baissait à la deuxième séance de suite « sans rep gagnée ». Le gain se lisait contre la seule séance d'avant : 7, 6, 7, 6 reps « gagnait » une fois sur deux, et la charge restait
des mois. Un gros cran (haltères de 24 à 28 kg) avait en plus le droit de rester sous sa zone, au-dessus de son plancher, sans limite. Vu sur des vies simulées, surtout chez le débutant : même charge
demandée quatre fois de suite ou plus, deux reps ou plus sous la zone.

## La règle

| Où en est la charge | Ce que fait le coach |
|---|---|
| Très loin de la zone (`ZONES[].loin`) | elle baisse tout de suite (inchangé) |
| Sous le seuil, deux séances de suite | elle baisse si la dernière ne dépasse pas la MEILLEURE à cette charge |
| Un gros cran entre son plancher et la zone | il reste tant qu'il avance ; deux séances sans dépasser la meilleure, il redescend |

- La meilleure se compte depuis la sortie de la zone : une charge qui tenait 10, tombe à 7 puis remonte à 8, avance.
- Seules comptent les séances faites de suite à cette charge, sous une consigne. Une charge quittée puis reprise repart à neuf. Les reps faites plus lourd ne comptent pas, sauf la séance juste avant quand la
  charge est toute nouvelle.
- Un gros cran ne redescend pas quand la personne vient de tenir les reps demandées : le coach en demande une de plus. Sauf à sa limite (réserve notée sous la visée), où la même demande reviendrait sans fin.

UNE lecture, `seancesSansGain` (avec `suiteACetteCharge`), pour le jugement d'une charge (`jugerLaCharge`, donc la fois d'après ET la réaction en séance) et pour la recherche du débutant (`chargeARechercher`).

## D'où ça vient

Pratique de coachs, aucun essai ne compare ces déclencheurs. StrongLifts : trois séances ratées à la même charge, on allège d'environ 10 %, et on remonte (stronglifts.com/stronglifts-5x5/failure). Legion :
hors de la fourchette après une hausse, on revient à la charge d'avant jusqu'au haut de la fourchette (legionathletics.com/double-progression). Le chiffre de deux séances sans gain (`INSTALLATION_SANS_GAIN`)
suit StrongLifts : la troisième séance à la même place.

Tests : `tests/unit/v2-seance-jugee.test.js` ; mutations : `tests/banc/mutations-charge-qui-n-avance-pas.json`.
