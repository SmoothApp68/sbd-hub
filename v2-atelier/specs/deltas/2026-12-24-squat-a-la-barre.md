# Le squat à la barre, proposé en haut de l'échelle des jambes

Complète : MOTEUR-PROGRESSION-V2.md (§9.17 bis, fin d'une échelle).

**Décision** (réponse d'Aurélien du 16/12/2026, T02 Q39 B, reprise le 23/12) : proposer la barre, sans l'imposer, à qui a une barre et a fini l'échelle des jambes.
**Sources** : la Recommended Routine conseille le squat à la barre à qui a une barre et un rack. Aucune étude ne dit qu'il faut y passer : convention [K], et la carte le dit.

- **La même carte que la fin d'une échelle** (sous « Tes échelles »), aucun écran neuf. `Modele.passageALaCharge`, une table (`PASSAGES`) : échelle, marche, exercice.
- **Quand** : le pistol est tenu (les deux ronds de la marche suivante), ou la personne est déjà au pistol lesté ; le matériel DÉCLARÉ permet la barre ; aucune routine ne porte
  l'exercice ; aucun squat à la barre dans l'historique (`memeGesteQue`) ; le coach n'est pas muet. Le pistol lesté se propose toujours en séance, comme avant.
- **Ce que la personne lit** : « Pistol Squat : tu es en haut de cette échelle au poids du corps. », puis « Voir la suite » : « Tu as une barre : tes jambes peuvent continuer avec
  elle, kilo après kilo. », la note, « Voir cet exercice » (ouvre sa page, n'ajoute rien) et « Pas pour moi ».
- **La réponse** : `cartes_semaine['sommet:squat_poids_du_corps']`, cause `passage` ; mêmes règles que les autres (« Plus tard » revient après quatre séances de l'échelle).
- **Limite** : la carte lit la semaine écoulée, elle ne vient donc qu'à qui a travaillé cette échelle cette semaine-là.

Tests : `tests/unit/v2-squat-a-la-barre.test.js`, `tests/unit/v2-fin-d-echelle-rendu.test.js`.
