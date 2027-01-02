# Des prévisions vraiment vérifiées

Complète : MOTEUR-PROGRESSION-V2.md §9.55 · MOTEUR-PROGRESSION-V2.md §9.22 · VOIX-DU-COACH-V1.md · ECRAN-PROFIL-V1.md

Maquette validée par Aurélien le 2 janvier 2027. Seule la lecture des prévisions change ; une seule décision du coach en dépend, et seulement sur un autre téléphone (dernière section).

## Pourquoi

« Atteinte » voulait dire : au moins autant de reps que prévu. Le nombre est prérempli et la personne fait ce qu'on lui demande : ce
compte mesurait qu'on suit le coach, pas que sa prévision était bonne.

## La règle

Écart = (reps faites + ce qu'il restait) − (reps prévues + réserve visée).

| Écart | Verdict | Exemple : 80 kg × 8 prévus, il en resterait 2 |
|---|---|---|
| moins de 2 dans un sens ou l'autre | juste | 8 reps, il en restait 1 |
| 2 ou plus | trop basse | 10 reps, il en restait 2 |
| −2 ou moins | trop haute | 8 reps, il en restait 0 |

- Pas comptée : effort pas dit, réserve visée inconnue, décharge, séance plus légère après un zéro, autre machine, série interrompue.
- Une réponse large (« 3 ou + », « 3 à 5 ») compte seulement si ses deux bouts donnent le même verdict. « 10 ou + » après 8 reps : trop
  basse. « 3 ou + » après 8 reps prévues à 2 en réserve : 11, ou 15 ; on ne tranche pas.
- L'erreur d'environ une rep sur la réserve annoncée explique la marge d'une rep. Le nombre 2 est une convention.

## Où ça se lit

- **Profil › À propos de mon coach** : « 40 prévisions vérifiées », une barre en trois parts et ses mots, ce que je compte, puis une ligne
  par prévision avec ce qui était prévu, ce qui a été fait et l'écart. Sous 10 vérifiées : la liste, sans compte.
- **La ligne du Profil** : « 27 justes sur 40 », jamais ramené à 10 ; rien sous 10.
- **La fin d'un bloc** : « 12 prévisions vérifiées sur ce bloc : 8 justes, 1 trop basse, 3 trop hautes. » Aucune vérifiée : aucune ligne.
- **Le premier pari**, dans « Pourquoi ? » : « Celles que je vérifie sont dans Profil › À propos de mon coach. »

## Une seule source

`Bilan.verdictDePrevision` juge, `Bilan.compterParis` compte (page et bloc), `Palier.bornesDeReserve` lit la réponse. `estTenu`,
`compteRamene` et `phraseParis` partent : plus de lecteur.

## Sur un autre téléphone

Les prévisions descendues de la base portent maintenant la série observée, la réserve visée et les drapeaux de décharge et de jour sans.
Sans eux, un téléphone neuf comptait les semaines de décharge. La charge de la prévision n'est PAS descendue, exprès : elle réveillerait le
signal « pas atteinte N séances de suite » (`faits.parisRatesALaSuite`) et changerait des charges. Noté à part.

**Une conséquence sur le coach, voulue.** Avec la série observée, un téléphone neuf reconnaît une série interrompue (« On m'a interrompu »)
et l'écarte, comme le fait déjà le téléphone d'origine (règle du 27/12 : elle ne juge rien). Elle ne compte donc plus dans « pas atteinte N
séances de suite » : la carte « Un cran dessous » peut ne plus se proposer à tort. Aucun cas en base le 02/01/2027.
