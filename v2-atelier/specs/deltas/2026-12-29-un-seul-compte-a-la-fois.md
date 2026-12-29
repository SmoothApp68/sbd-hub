# Un seul compte à la fois

Complète : ECRAN-PROFIL-V1.md

29/12/2026. Suite de « Une seule porte pour quitter un compte » (`2026-12-23-une-seule-porte-pour-quitter.md`).

- **Une garde commune, `compteDuMoment()`** : prise avant une attente, relue après. Le Social, le groupe, les photos du carnet, le widget, les notifications, les routines et le départ d'une séance la lisent, ou comparent l'objet
  de leur écran. Un test lit `app.js` et refuse une attente sans garde ni raison.
- **« Quitter » compte les routines modifiées sans « Enregistrer »** : la fenêtre dit « Une routine modifiée, pas encore enregistrée. », et « Garder sur ce téléphone et quitter » la garde avec le compte. À la
  reconnexion, elle se retrouve comme avant.
- **Les fenêtres suivent le compte du téléphone** (`suivreLaSessionDuTelephone`, `Auth.compteDuTelephone`) : relu quand son stockage change et à chaque retour devant l'écran, avec ou sans réseau. Illisible, rien ne bouge.
- **Mot de passe changé** : la demande faite aux autres appareils se note avant de partir et repart avec le reste tant que la base n'a pas répondu. En attendant, l'écran le dit : « Mot de passe changé. Tes autres appareils
  reçoivent encore tes notifications : l'app réessaie toute seule. » Si le téléphone n'a pas pu la noter : « garde l'app ouverte, elle réessaie ». Un appareil rallumé depuis le changement garde les siennes.

Test : `tests/unit/v2-compte-toujours-le-meme.test.js`.
