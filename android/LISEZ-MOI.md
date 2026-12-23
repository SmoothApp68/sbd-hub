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
