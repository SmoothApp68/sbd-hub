# Le pouls en direct pendant la séance

Complète : ECRAN-SAISIE-V1.md §7 · ECRAN-PROFIL-V1.md

> La connexion, l'écran de séance et le graphique de fin sont remplacés par `2026-12-23-montre-retrouvee-seule.md`.

Décision d'Aurélien du 23/12/2026 (maquette « Pouls » validée le même jour) : le pouls d'une montre pendant la séance, avec sa moyenne et
son graphique à la fin. **Gardé sur le téléphone seulement, jamais envoyé.**

- **Connecter** : « ⋯ » de la séance › « Connecter ma montre » (Web Bluetooth, profil normalisé « Heart Rate » : montre ou ceinture qui
  diffuse sa fréquence cardiaque). Le navigateur exige un toucher et ouvre sa propre liste. Sans Web Bluetooth (iPhone), l'entrée n'existe pas.
- **Pendant** : une carte en haut (le pouls, le nom de la montre, « Affichage seul, rien n'est envoyé à TrainBase. »), et sous le repos
  « Pouls : 132 → 104 pendant ce repos », seulement si les deux bouts sont mesurés. Sans montre, rien n'existe à l'écran. Une mesure de plus
  de 8 s n'est plus affichée. Une liaison perdue se rattrape seule (2, 5, 15 puis 30 s).
- **Après** (récap et détail) : moyenne, plus haut, plus bas, courbe, barres à l'entrée de chaque exercice, et « Supprimer le pouls de cette
  séance ». Un trou de plus de 30 s coupe la courbe : on ne dessine pas ce qui n'a pas été mesuré. Moins de 60 mesures : rien n'est gardé.
- **Aucun verdict** : ni zone, ni « bon » ou « trop haut », ni calories. Le coach ne lit pas le pouls (`plan.js`, `moteur.js` l'ignorent).
- **Rangement** : base IndexedDB `trainhub-pouls-<compte>`, une ligne par séance, écrite toutes les 15 s, à la mise en arrière-plan et à la fin.
  Effacé avec la séance, par « Tout effacer » et par « Supprimer mon compte » ; « Quitter » le garde, comme les photos du carnet.
- **Limites** : un rechargement de l'app demande de reconnecter la montre (les mesures d'avant restent) ; une séance supprimée depuis un AUTRE
  appareil laisse son pouls dans la base de ce téléphone ; l'export ne le contient pas (il n'est pas sur le compte).

Test : `tests/unit/v2-pouls.test.js`. À essayer sur un vrai téléphone avec une vraie montre : aucun essai automatique ne remplace la radio.

Trouvés en jouant ce parcours dans l'app Android (`?enveloppe=3`), et corrigés dans la même PR : la barre de repos plantait à la première série
(le texte « Ensuite : … » appelait une fonction absente) ; l'annonce de l'enveloppe (`th-v2-enveloppe`) s'effaçait à la première connexion, un
rechargement perdait alors le repos sur l'écran verrouillé. Le banc `tests/banc/pouls.js` joue désormais ce parcours à chaque PR.
