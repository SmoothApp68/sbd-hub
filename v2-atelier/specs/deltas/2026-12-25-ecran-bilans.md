# « Bilans », un vrai écran

Complète : ECRAN-SAISIE-V1.md (§7 bis.14, §7 bis.14 ter) · ECRAN-PROFIL-V1.md · deltas/2026-12-24-le-film-finit-sur-sa-fin.md (« Progression › Rétrospectives » devient « Bilans »)

Maquette « Ranger les nouveautés », point 4, validée le 24/12/2026.

- **Le défaut** : dans le Profil, « Statistiques » et « Bilans » étaient deux tuiles pour le même écran. Le film de l'année, le parcours et le Winter Arc y
  étaient rangés sous le volume et le poids, dans une ligne repliée.
- **Statistiques** (`/progression`) garde ce qui se mesure : tes exercices, le dernier record, tes médailles, le volume, le poids.
- **Bilans** (`/progression/bilans`) porte ce qui se relit, dans cet ordre : l'année (et « Ton année en détail » si l'année joue un film), le mois écoulé,
  « Ton parcours », les blocs terminés, le Winter Arc. Tout se voit d'office ; la ligne « Rétrospectives » n'existe plus. Le mois est toujours là ; les autres, seulement s'ils ont quelque chose à dire.
- **Les retours** : « Ton parcours » et la story d'un mois ramènent à Bilans, Bilans ramène au Profil. L'adresse d'un mois s'ouvre par-dessus Bilans, et la
  fermer remonte l'historique : avant, elle y laissait deux fois le même écran et « ← Retour » demandait deux touches.
- « Ton année en détail » se calcule après la première peinture de l'écran : lire une année prend du temps sur un téléphone.
- Les deux tuiles du Profil disent ce qu'on y trouve : « Exercices, records, volume » et « Ton année, ton mois, ton parcours ».

Tests : `v2-routeur`, `v2-vivant-progression*`, `v2-film-fin-et-detail`, `v2-blocs-termines-ligne`, `v2-onglets-quatre` ; bancs [P55], [P75], [A95], [B98], [forge].
