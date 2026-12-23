# L'app Android de Trainbase

Une enveloppe (Trusted Web Activity) autour de https://trainbase.dev : elle ouvre l'app web en plein écran. Une mise à jour de
`v2/` arrive donc toute seule ; on ne redépose un fichier dans la Play Console que si ce dossier-ci change.

- **Identifiant** : `app.trainbase`, définitif.
- **Fabriquer** : le workflow « App Android » construit `app-release.aab` **non signé** et le range en artefact.
- **Signer** : sur l'ordinateur d'Aurélien, avec sa clé d'importation. Ni la clé ni son mot de passe n'entrent dans le dépôt, dans
  un secret GitHub ou dans une conversation. Google signe ensuite l'app livrée avec sa propre clé (Play App Signing).
- **Nouvelle version** : `versionCode` + 1 dans `app/build.gradle`.
- **Barre d'adresse visible en haut de l'app ?** Le site ne reconnaît pas l'app : `https://trainbase.dev/.well-known/assetlinks.json`
  doit porter l'empreinte SHA-256 de la clé **de signature de l'app** (Play Console, page « Signature d'application »).

## Raccourcis de l'icône (23/12/2026, version 1.1.0, `versionCode` 2)

Appui long sur l'icône : « Démarrer ma séance », « Choisir une séance », « Ma pesée » (`res/xml/shortcuts.xml`, branché sur
`LauncherActivity` par la balise `android.app.shortcuts` du manifeste). Chacun ouvre une adresse de trainbase.dev **dans cette app** ;
le geste vit dans l'app web : `?lancer=demarrer` et `?lancer=pesee` (`Routeur.LANCEMENTS`, lus une fois à l'ouverture puis retirés de l'adresse),
`/saisie` pour la bibliothèque. Les raccourcis sont **fixes** : « Démarrer ma séance » lance la séance d'AUJOURD'HUI (la même que le bouton
de l'accueil), son nom n'est pas dans l'icône. Sans programme, il ouvre la bibliothèque. Test : `tests/unit/v2-raccourcis-icone.test.js`.
**À vérifier sur le téléphone** (non prouvé en machine) : l'adresse arrive bien dans l'app sans barre d'adresse ; les trois raccourcis
apparaissent ; « Démarrer » avec une séance déjà ouverte la laisse à l'écran.

## Le repos sur l'écran verrouillé (23/12/2026, même version 1.1.0)

La page envoie une notification web (`v2/js/repos-natif.js`) ; `ServiceTrainbase` la reconnaît à son étiquette et `Repos` la remplace par un
compte à rebours dessiné par Android, avec −15 s, +15 s et Passer, puis « Repos terminé » qui sonne et vibre. `ReposService` garde l'app en vie
pendant le repos seulement. L'enveloppe s'annonce dans l'adresse (`enveloppe=2`) : sans cette annonce, la page garde son minuteur seule.
**Play Console** : le service `specialUse` demande une déclaration (texte dans le manifeste) et une courte vidéo du parcours.
**Rien de tout cela n'est prouvé sur un téléphone.** À essayer : 10 repos écran éteint (écart à la fin), les trois boutons écran verrouillé, l'app
balayée des récents, l'économie de batterie, 5 séries de suite sans double sonnerie, la montre pendant une activité.

## Le widget de l'écran d'accueil (23/12/2026, version 1.2.0, `versionCode` 3)

Trois tailles (petit, large, grand), d'après la maquette validée : la séance qui attend, la semaine, « Démarrer ». Il **ne calcule rien** : il
lit l'aperçu écrit par l'app (`v2/js/widget.js`, pont `/api/widget`) et choisit la séance du jour dans `suite` (`Apercu.java`, testé par
`ApercuTest`). Relier : Profil › Mon compte › Mes données › Widget d'accueil › « Relier le widget », puis « Mettre sur l'écran d'accueil » ;
l'app ouvre `intent://widget?j=…` que seul ce paquet peut recevoir (`LienWidget`), puis Android propose de poser le widget. Le lien reste dans
le dossier privé de l'app, hors sauvegarde, jamais dans un journal ; un 404 du pont l'efface avec l'aperçu. `WidgetTravail` relit toutes les
30 min (Android peut espacer, écran éteint) et à chaque ouverture de l'app, qui remet la tâche en place après un arrêt forcé. L'image vient de `v2/widget/<slug>.webp`, sinon l'objet du matériel (barre, haltère, kettlebell,
disque), sinon le texte seul. Le grand texte est une image dans la police de l'app : un widget n'a pas le droit d'utiliser une police à lui.
**Limites** : un compte = un seul lien, donc un seul téléphone relié ; se déconnecter ne retire pas le widget (« Retirer » le fait).
