# Un geste va jusqu'au bout, ou l'app le dit

Complète : ECRAN-SAISIE-V1.md

30/12/2026. Suite de `2026-12-24-rien-d-ecrit-ne-disparait.md` et de `2026-12-29-un-seul-compte-a-la-fois.md`.

- **Un programme coupé en route se finit** : ce qui reste à créer se garde sur le téléphone avant chaque envoi (`garderLaCreation`), avec les identifiants déjà choisis, donc rien ne se double. En haut de Programme :
  « Il manque 1 séance à ton programme. », « La créer », « Laisser comme ça ». « Quitter » le compte aussi. Un autre programme créé depuis, et la demande tombe (`creationAFinir`).
- **« Je n'en veux pas » pendant cette reprise tient**, même si une séance déjà écrite porte l'exercice (`gardesDuProgramme`).
- **Une séance corrigée dont il ne reste aucune série** : la suppression se demande, avec les mots de « Supprimer la séance ». Rien ne part avant « Supprimer » ; « Annuler » rend la correction.
- **Tout ce que le matériel permet a été écarté** : l'aperçu dit « Aucun exercice possible » et où revenir dessus, plus « Le catalogue arrive ».
- **Une fenêtre qui lit seulement n'écrit nulle part** : ni sur le téléphone, ni au serveur (`exigerLaMain`, `ecritureSansLaMain`). Elle le dit et propose « Utiliser ici ». Un envoi coupé ainsi attend, il n'est
  jamais « refusé ».
- **Un geste du groupe ou de la guilde garde ce qu'il visait** : retirer un message attend dans la file comme l'écrire ; un geste de guilde retient sa guilde (`guilde`) et ne part pas si la personne n'y est plus.
- **Une photo déposée par ce téléphone et qui n'est plus en ligne a été supprimée** : elle sort de la file, elle ne repart pas. Une lecture qui échoue ne décide rien.
- **Un commentaire commencé pendant l'envoi du précédent reste dans le champ.** Un code de connexion utilisé ne revient pas à l'écran.
- **« Arrêter » une priorité** rend les reps par rang de série de travail (`op.reps[].t`) : une chauffe ajoutée ou retirée ne décale rien. Un exercice qui revient ne coupe jamais un superset fait depuis.

Tests : `tests/unit/v2-gestes-jusqu-au-bout.test.js` ; au navigateur, `tests/banc/deux-appareils.js`, scénarios H à L.
