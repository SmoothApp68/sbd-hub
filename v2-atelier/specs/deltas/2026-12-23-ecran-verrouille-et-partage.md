# Delta du 23/12/2026 — la séance sur l'écran verrouillé, et le partage d'un export

Complète : ECRAN-SAISIE-V1.md

Application Android seulement (enveloppe 4). Décisions d'Aurélien du 23/12/2026, maquette « La séance sur l'écran verrouillé » validée telle quelle.

## Une seule carte à la fois

| Ce qui se passe | La carte |
|---|---|
| Une série à faire | « Squat · série 3 sur 5 », « 100 kg × 5 » |
| Un repos | « Repos », le décompte, « Ensuite : squat, série 4 sur 5, 100 kg × 5 », −15 s · +15 s · Passer |
| La fin du repos | « Repos terminé », la même phrase ; elle sonne ; elle laisse sa place à la série une fois balayée |
| L'app à l'écran, tout est fait, ou la séance finie | aucune |

- Les mots viennent de `serieEnMots` (`app.js`) : ce qui est tapé, sinon le gris du coach, donc ce que la coche écrirait. Aucune décision ici.
- L'ordre est celui de l'ÉCRAN (`ordreDeLEcran`, `Seance.prochaineSerie`) : dans un superset, après A1 vient B1. « Ensuite », la reprise d'une
  séance et « Un imprévu » lisaient l'ordre des exercices et se trompaient ; ils lisent désormais le même ordre.
- La page envoie la série quand elle se cache (`reposNatif.suivreSerie`) et la retire à son retour. `Repos.java` décide laquelle des trois se montre.
  Elle ne sonne pas, et part seule après 3 h sans nouvelle.
- Pas de bouton « Série faite » : écran verrouillé, Android peut endormir la page, et la personne croirait sa série notée.
- **Android 16** : le décompte reste en haut de l'écran, à côté de l'heure (permission `POST_PROMOTED_NOTIFICATIONS`).
  Ailleurs, l'écran verrouillé montre la carte REPLIÉE, et Android y cache tous les boutons : `repos_replie.xml` y dessine le décompte, la
  suite et « Passer » ; −15 s et +15 s viennent en dépliant. Le choix se lit sur le téléphone (`canPostPromotedNotifications`).

## Partager un export vers Trainbase

Dans Hevy ou Strong, la personne exporte ses séances, le menu « Partager » s'ouvre, elle touche Trainbase : l'import s'ouvre sur son aperçu.

- Android poste le fichier sur `/partage` ; le service worker le range sur le téléphone (`trainhub-partage`) ; `fichier-recu.js` le donne à l'import
  existant. Rien ne s'enregistre avant « Importer » ; le même fichier deux fois ne double rien (l'anti-doublon de l'import).
- Personne pas connectée, questionnaire ouvert, import en route : le fichier attend, un jour au plus. « Quitter » l'efface.
- Un fichier qui n'est pas un export, ou qui n'arrive pas : l'écran le dit.
- Un texte partagé (une séance copiée de Hevy) est lu comme un texte collé.
- Le type exact du fichier que Hevy envoie n'est pas documenté : l'app se propose pour tous les types qu'un CSV porte.

Tests : `v2-repos-natif`, `v2-fichier-recu`, `v2-carnet-saisie-sure`, `v2-raccourcis-icone`, `android-enveloppe` ; bancs `pouls.js` et `partage.js`.
