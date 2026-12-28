# Le Social s'ouvre sur ce qu'on a déjà

Complète : SOCIAL-V1.md

Demande d'Aurélien, 28/12/2026 : le temps de chargement est trop long. Avant, l'écran se vidait, puis tout se lisait à la file, jusqu'à une requête par séance pour les médailles.

- **Le fil (`rendreFil`).** Le fil déjà lu, sinon le dernier gardé sur le téléphone, se montre tout de suite, avec ses médailles. Celui du téléphone porte « Mise à jour… » jusqu'à la relecture. La relecture
  arrive d'un seul coup, ses médailles juste après. Rien à montrer : « Chargement… », le fil dès qu'il est lu, puis salles, photos et médailles.
- **Ce que la relecture enlève** (séance supprimée ou passée en privé par un autre) reste donc à l'écran le temps de cette relecture. Ce que la personne fait elle-même (bloquer, ne plus suivre, supprimer sa séance)
  quitte tout de suite le fil et sa copie (`noterGesteSocial`, `retirerDuFil`).
- **La page ne bouge pas** (`repereDuFil`) : la carte regardée reste à sa hauteur ; en haut du fil, les nouveautés se montrent.
- **Les amis et le fil se lisent en même temps.** Publier ses scores de force et lire le point d'activité viennent après et ne font plus attendre.
- **Les médailles (`lireLesMedailles`)** : une lecture pour toutes les séances, dans le fil et dans la guilde (`social_records_seances`, `guilde_records_seances`, v2_204, qui appellent la règle d'une séance sans la
  recopier). C'est la lecture la plus longue : elle part avec le reste, le fil se pose sans l'attendre. En échec, les médailles gardées restent et rien ne se redemande avant la prochaine ouverture ; une par une
  seulement quand la fonction n'existe pas. Jamais pour ses propres séances : la base ne rend rien pour soi.
- **Les photos** : une adresse signée sert 50 minutes ; seules les photos neuves en demandent.
- **Une panne** garde ce qui est à l'écran et dit pourquoi, comme avant.
- **Amis** : « Chargement… » tant que les amis ne sont pas lus, et « Bloqués : aucun » ne se dit plus avant de le savoir. La recherche d'un pseudo dit « Recherche… ». « Inviter un ami » dit « Préparation du lien… »
  et un second toucher ne crée pas un second lien.

Test : `tests/unit/v2-social-suite.test.js`.
