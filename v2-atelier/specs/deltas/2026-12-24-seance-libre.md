# « Séance libre » (24/12/2026)

Complète : ECRAN-SAISIE-V1.md

Maquette validée par Aurélien le 24/12/2026 (« Oui, la page d'abord »).

1. « Séance vide » s'appelle « Séance libre », partout. Pour beaucoup de personnes sans programme, c'est la séance normale : ni « vide », ni « imprévue ».
2. Toutes les portes ouvrent UNE page (`ouvrirSeanceLibre`) avant de démarrer. Elle demande ce que la personne veut du coach :
   - « <routine>, ta prochaine séance » : la VRAIE routine du programme, jamais une copie. Absente sans routine à suivre, quand une séance a déjà commencé aujourd'hui, et tant que l'historique n'est pas lu.
   - « Tu choisis tes exercices » : le coach propose les charges, comme avant.
   - « Tu notes, le coach se tait » : aucun conseil.
   Sur cette page, « tu » est toujours la personne et le coach s'appelle « le coach » (retour d'Aurélien, 24/12) : jamais « je » ni « mes », on ne saurait plus qui parle.
3. Les deux dernières ouvrent le catalogue tout de suite.
4. « Juste un carnet » (le coach se tait déjà) et « rejoindre un groupe » démarrent sans la page. Rien de tout cela ne dépend du réseau.
5. Le silence est celui de la SÉANCE : gestes `coach_tait` et `coach_reprend` (`sessions.gestes`, sans exercice), une seule lecture, `Seance.leCoachSeTait`. L'app en tire l'intention du moment
   (`intentionDuMoment`), lue par la consigne, sa clé et le plan : exactement le silence de « Juste un carnet » (I13), pour cette séance.
6. Ce n'est JAMAIS la marque `sans_coach` : les séries restent lues pour les charges suivantes.
7. En haut de la séance : « Le coach se tait. » et « Remettre le coach ». Il revient sur les exercices pas encore commencés, avec les gestes qu'il fait au départ d'une séance
   (semaine allégée, série de plus ou de moins, dégressive, reprise d'une figure, chauffes : `poserLesGestesDuCoach`). Un exercice qui a déjà une série faite reste muet jusqu'au bout
   (`sauf`, dans le geste `coach_reprend`) : sinon un pari posé sur sa dernière série ferait juger, contre une consigne jamais montrée, celles qu'elle a faites sans lui. L'écran le dit
   (« Le coach reprend à l'exercice suivant. ») tant qu'il y reste une série à faire.
8. « Ajouter une activité » propose aussi les cours (yoga, pilates) : `Semaine.estSportOuCours`, lu par la liste et par l'étiquette « Activité » de l'historique. Le catalogue lit la colonne `famille`.

Pas encore là : composer une séance isolée (il faut une règle par but) ; la souplesse ; la demande avec ses mots. La page ne les annonce pas.
