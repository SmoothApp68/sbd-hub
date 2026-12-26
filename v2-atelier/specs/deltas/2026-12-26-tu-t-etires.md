# « Tu t'étires, environ 10 min » (26/12/2026)

Complète : ECRAN-SAISIE-V1.md

Maquette validée par Aurélien le 26/12/2026. Étape 3 de « Séance libre ». Une petite version : la demande mesurée est faible (une personne en 120 jours).

## Ce que la personne voit

1. Dernière ligne de « Séance libre » : « Tu t'étires, environ 10 min ». Jamais « Conseillé ». Absente en « Juste un carnet » (cette page ne s'y ouvre pas).
2. La liste : cinq étirements, leur image, leur dose, « Retirer ». Au-dessus, « Mes zones raides » ou « Tu as une zone raide ? », la feuille du Profil.
3. « Commencer » crée une séance ordinaire et pose le guide : l'image, une consigne, le premier côté. Un toucher lance 3 s pour se placer, 45 s, « CHANGE DE CÔTÉ » en plein écran
   (5 s, cloche et vibration), 45 s. La série se valide, le suivant arrive. « Arrêter » recommence l'étirement, « Passer » le laisse.
4. Après le dernier : « Terminé », ce qui a été tenu, et la séance du programme reste la prochaine. Rien tenu : rien n'est noté.

## Les règles

- **Le coach ne propose que ce qu'il peut montrer.** `etirements.js` porte les cinq étirements (`GUIDE`, `ORDRE`), chacun avec son image de `v2/widget/`. Le premier côté est celui de l'image.
- La liste du jour, `THEtirements.composer` : cinq passages en tout. L'étirement d'une zone raide passe deux fois et prend sa place d'abord ; une zone qui a ses 10 min de la semaine
  repasse à une fois. Une zone sans image se dit.
- Les zones, les 45 s et la phrase « Jusqu'à une tension nette » restent dans le moteur (`MOBILITE_ZONES`, `dureeDeMobilite`) : une seule table, lue par le bloc de fin de séance et par cette liste.
- Un côté ne compte que si l'app tournait : un trou de plus de 3 s entre deux tics (téléphone endormi) repousse le chrono.
- La séance porte le geste `etirements` (`Seance.estDesEtirements`). Lui seul fait qu'elle se termine d'elle-même ; dès qu'un autre exercice y est ajouté, elle redevient une séance comme une autre.
- Le même guide sert aux étirements du bloc « Mobilité » de fin de séance (« Lancer les deux côtés »). Les autres tenues gardent leur chrono.
- Ni volume, ni record, ni score, et la séance du jour reste à faire (`2026-12-26-une-activite-n-est-pas-la-seance-du-jour.md`).

## La table des zones, corrigée

« Hanches 90/90 » est un mouvement, plus une tenue ; le pike compte pour l'arrière des cuisses ; le sphinx (ventre, bas du dos) ne compte plus pour le haut du dos ; adducteurs, côté du dos, cou et
arrière de cuisse à l'élastique se comptent des deux côtés. Les minutes de la semaine par zone d'une personne qui les faisait déjà changent d'autant.

## Ce que disent les sources

S'étirer longtemps fait gagner en souplesse, avec un plafond vers 10 min par muscle et par semaine (Ingram 2025). La musculation à pleine amplitude aussi (Alizadeh 2023) : ce n'est donc pas un besoin,
c'est un choix. Rien n'est promis sur les courbatures (Afonso 2021), la blessure ou la posture. Cinq passages, deux fois pour une zone raide, l'ordre debout puis au sol : des conventions de l'app.

Pas dans cette version : l'avant des cuisses, les fesses et la poitrine n'ont pas d'image. Une image de plus = une ligne dans `GUIDE` et sa place dans `ORDRE`.

Tests : `tests/unit/v2-etirements.test.js`, banc `tests/banc/etirements.js`.
