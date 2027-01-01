# L'app Android de TrainBase

Une enveloppe (Trusted Web Activity) autour de https://trainbase.dev : elle ouvre l'app web en plein écran. Une mise à jour de
`v2/` arrive donc toute seule ; on ne redépose un fichier dans la Play Console que si ce dossier-ci change.

- **Identifiant** : `app.trainbase`, définitif.
- **Fabriquer** : le workflow « App Android » construit `app-release.aab` **non signé** et le range en artefact.
- **Signer** : sur l'ordinateur d'Aurélien, avec sa clé d'importation. Ni la clé ni son mot de passe n'entrent dans le dépôt, dans
  un secret GitHub ou dans une conversation. Google signe ensuite l'app livrée avec sa propre clé (Play App Signing).
- **Nouvelle version** : `versionCode` + 1 dans `app/build.gradle` à chaque fichier DÉPOSÉ. La 1.0.0 (`versionCode` 1) est la première déposée ; tout ce qui suit
  est arrivé d'un coup avec la 1.3.0 (`versionCode` 3, déposée le 24/12/2026), puis la 1.3.1 (`versionCode` 4) pour le repos. La 1.3.2 (`versionCode` 5)
  porte la carte du repos « L'affiche ». Les 1.1.0 et 1.2.0 n'ont jamais été signées. La 1.4.0 (`versionCode` 6) reçoit les
  notifications sans Chrome.
- **Barre d'adresse visible en haut de l'app ?** Le site ne reconnaît pas l'app : `https://trainbase.dev/.well-known/assetlinks.json`
  doit porter l'empreinte SHA-256 de la clé **de signature de l'app** (Play Console, page « Signature d'application »).

## Raccourcis de l'icône (23/12/2026)

Appui long sur l'icône : « Démarrer ma séance », « Choisir une séance », « Ma pesée » (`res/xml/shortcuts.xml`, branché sur
`LauncherActivity` par la balise `android.app.shortcuts` du manifeste). Chacun ouvre une adresse de trainbase.dev **dans cette app** ;
le geste vit dans l'app web : `?lancer=demarrer` et `?lancer=pesee` (`Routeur.LANCEMENTS`, lus une fois à l'ouverture puis retirés de l'adresse),
`/saisie` pour la bibliothèque. Les raccourcis sont **fixes** : « Démarrer ma séance » lance la séance d'AUJOURD'HUI (la même que le bouton
de l'accueil), son nom n'est pas dans l'icône. Sans programme, il ouvre la bibliothèque. Test : `tests/unit/v2-raccourcis-icone.test.js`.
**À vérifier sur le téléphone** (non prouvé en machine) : l'adresse arrive bien dans l'app sans barre d'adresse ; les trois raccourcis
apparaissent ; « Démarrer » avec une séance déjà ouverte la laisse à l'écran.

## Le repos sur l'écran verrouillé (23/12/2026)

La page confie l'heure de fin par la conversation directe (`Canal.java`, depuis l'enveloppe 6, 1.3.1) : seule l'autorisation d'Android compte.
Sans elle, la page envoie une notification web, que `ServiceTrainbase` reconnaît à son étiquette. Dans les deux cas `Repos` montre un
compte à rebours dessiné par Android (la carte d'abord, le service ensuite : un service refusé ne cache plus le repos), avec −15 s, +15 s et Passer, puis « Repos terminé » qui sonne et vibre. `ReposService` garde l'app en vie
pendant le repos seulement. L'enveloppe s'annonce dans l'adresse (`enveloppe=8` aujourd'hui, à partir de 2 pour le repos) : sans cette annonce, la page garde son minuteur seule.
La carte, « L'affiche » (1.3.2) : le temps, une jauge, la série qui vient ; `layout/repos_*.xml`, règles dans
`v2-atelier/specs/deltas/2026-12-25-carte-du-repos-un-seul-decompte.md`.
**Play Console** : le service `specialUse` demande une déclaration (texte dans le manifeste) et une courte vidéo du parcours.
**Rien de tout cela n'est prouvé sur un téléphone.** À essayer : 10 repos écran éteint (écart à la fin), les trois boutons écran verrouillé, l'app
balayée des récents, l'économie de batterie, 5 séries de suite sans double sonnerie, la montre pendant une activité.

## Le widget de l'écran d'accueil (23/12/2026)

Trois tailles (petit, large, grand), d'après la maquette validée : la séance qui attend, la semaine, « Démarrer ». Il **ne calcule rien** : il
lit l'aperçu écrit par l'app (`v2/js/widget.js`, pont `/api/widget`) et choisit la séance du jour dans `suite` (`Apercu.java`, testé par
`ApercuTest`). Relier : Profil › Mon compte › Mes données › Widget d'accueil › « Relier le widget », puis « Mettre sur l'écran d'accueil » ;
l'app ouvre `intent://widget?j=…` que seul ce paquet peut recevoir (`LienWidget`), puis Android propose de poser le widget. Le lien reste dans
le dossier privé de l'app, hors sauvegarde, jamais dans un journal ; un 404 du pont l'efface avec l'aperçu. `WidgetTravail` relit toutes les
30 min (Android peut espacer, écran éteint) et à chaque ouverture de l'app, qui remet la tâche en place après un arrêt forcé. L'image vient de `v2/widget/<slug>.webp`, sinon l'objet du matériel (barre, haltère, kettlebell,
disque), sinon le texte seul. Le grand texte est une image dans la police de l'app : un widget n'a pas le droit d'utiliser une police à lui.
**Limites** : un compte = un seul lien, donc un seul téléphone relié ; se déconnecter ne retire pas le widget (« Retirer » le fait).

## La série à faire, le repos en haut de l'écran, le partage (23/12/2026)

Entre deux repos, `Repos` montre la série à faire (« Squat · série 3 sur 5 ») ; une seule carte à la fois. À partir d'Android 16, le décompte reste
en haut de l'écran (`POST_PROMOTED_NOTIFICATIONS`). `share_target` (strings.xml) et le filtre `SEND` du manifeste proposent TrainBase dans le menu
« Partager » pour un export de Hevy ou de Strong. Détail : `v2-atelier/specs/deltas/2026-12-23-ecran-verrouille-et-partage.md`.
**À vérifier sur le téléphone** : l'export de Hevy propose bien TrainBase ; la carte de la série écran verrouillé ; le décompte en haut de l'écran
(Android 16, et selon la marque) ; la montre Bluetooth.

## La montre (23/12/2026, enveloppe 5)

Pendant une séance, `Montre.java` tient la montre qui diffuse son pouls (Android 12 et plus), même écran éteint (`MontreService`), et le donne à la
page par `Canal.java` (conversation postMessage de la Trusted Web Activity : elle demande `use_as_origin` dans `assetlinks.json` ET dans
`asset_statements`, et un Chrome qui la connaît, sinon la page garde son propre Bluetooth). Le pouls ne sort jamais du téléphone.
Détail : `v2-atelier/specs/deltas/2026-12-23-montre-retrouvee-seule.md`.
**Play Console** : le service `connectedDevice` peut demander une déclaration ; l'usage est « lire le pouls d'une montre choisie par la personne ».
**À vérifier sur le téléphone** : montre déjà reliée à Garmin Connect, retrouvée au début de la séance ; diffusion coupée puis relancée ; montre
éloignée puis revenue ; une séance écran éteint ; la montre utilisable ailleurs après « Terminer ».

## Les notifications, sans Chrome (1er janvier 2027, enveloppe 8)

Google joint l'app (Firebase Cloud Messaging) et affiche la notification lui-même ; `Notifs.java` ne tient que le jeton, `OuvrirNotification` reçoit le toucher.
Règle et raisons : `v2-atelier/specs/deltas/2027-01-01-notifications-sans-chrome.md`. Les valeurs du projet Google (`res/values/firebase.xml`) sont publiques ;
la clé qui permet d'ENVOYER est chez Cloudflare (`FCM_COMPTE`), jamais ici. Sans `firebase.xml`, l'app garde les notifications du navigateur.
**À vérifier sur le téléphone** : un envoi le matin, app jamais ouverte depuis la veille ; le toucher ouvre le bon écran ; rien en double.
