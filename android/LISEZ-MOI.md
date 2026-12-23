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
