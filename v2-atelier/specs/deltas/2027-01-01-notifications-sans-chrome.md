# L'app Android reçoit ses notifications sans Chrome (01/01/2027)

Complète : SOCIAL-V1.md

**Constat.** L'app Android est une fenêtre de Chrome : ses notifications passaient par lui. Sur un Honor, quatre vrais envois, tous acceptés par Google : deux
reçus, quelques minutes après une ouverture de TrainBase ; deux perdus, app fermée depuis des heures. La cause la plus probable est la gestion de la batterie
du téléphone, pas prouvée. Aurélien a choisi l'envoi direct, comme les autres applis.

**Règle.** À partir de l'enveloppe 8 (1.4.0), Google joint l'app (Firebase Cloud Messaging) et affiche la notification lui-même (`proxy: ALLOW`) : ni Chrome
ni TrainBase n'ont à se réveiller. Le navigateur, l'iPhone et les versions d'avant gardent le chemin du web. La base décide toujours tout : types, réglages,
heures calmes, regroupement, adresse.

- **Un appareil, un chemin.** L'adresse de l'app est `android:` + son jeton, rangée au même endroit que les autres (`push_abonnements`, v2_215). Un appareil
  déjà allumé passe au direct à la première ouverture, sans question, puis l'ancien abonnement se retire. Coupé au milieu : deux chemins, jamais zéro.
- **Rien ne s'allume seul.** Aucun jeton n'existe avant que la personne allume. Il porte le compte qui l'a demandé, et meurt chez Google quand elle éteint ou se
  déconnecte, même sans réseau (le téléphone finit dès qu'il revient).
- **« Quitter » depuis Chrome.** Il partage le compte avec l'app, pas son adresse directe : les notifications du compte parti peuvent arriver jusqu'à la
  prochaine ouverture de l'app, qui l'oublie alors. Une session finie toute seule ne l'éteint pas.
- **Rallumé depuis Chrome** : l'app repose son adresse en base avant de retirer l'abonnement du navigateur.
- **Devant l'écran.** App ouverte : elle montre la notification elle-même. Touchée, l'app change d'écran sans se recharger ; fermée, elle s'ouvre au bon endroit.
- **Ce que Google voit.** Le texte n'est plus chiffré jusqu'au téléphone : la page Confidentialité le dit. Pas de mesure d'audience, pas de publicité.

- **App coupée par Android en arrière-plan.** Trouvé sur émulateur (Android 14 et 16) : il rend ensuite la page sans rouvrir la conversation avec l'app ;
  le réglage se disait éteint, et le rallumer créait un second chemin. L'icône repasse maintenant par l'app (`singleTask`) : si la conversation tient, la
  page reste telle quelle ; sinon l'app se rouvre à neuf, montre et repos compris. Ouvrir dans l'ancienne page ne suffit pas : Chrome la garde sans conversation. Une
  notification touchée ou un raccourci font pareil. Depuis les applis récentes, rien ne nous prévient : la page retient l'adresse de l'app et dit où régler, sans proposer d'interrupteur.
  Même chose quand Chrome rend une conversation morte (deux passages clair / sombre, puis un rechargement) : toucher l'icône la refait.
  Si Android dit que seule la TrainBase de Chrome reste installée, la page oublie l'adresse et l'interrupteur revient.

**Ce que ça ne règle pas.** « Forcer l'arrêt » dans Android coupe toute notification jusqu'à la prochaine ouverture : c'est vrai de toutes les applis. Un
téléphone peut aussi brider une appli peu utilisée. La preuve sur le Honor : un envoi le matin, app jamais ouverte depuis la veille.

**Secrets.** `FCM_COMPTE` (variable chiffrée de Cloudflare) : un compte de service qui ne peut QUE envoyer. Jamais dans le dépôt. Les quatre valeurs de
`android/app/src/main/res/values/firebase.xml` sont publiques : elles sont dans toute appli installée.

Tests : `tests/unit/v2-push-natif.test.js`, `tests/unit/v2-push.test.js`, `OuvrirNotificationTest.java`.
