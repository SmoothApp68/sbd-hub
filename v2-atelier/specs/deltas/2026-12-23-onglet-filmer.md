# L'onglet « Filmer », à l'essai (23/12/2026)

Complète : ECRAN-SAISIE-V1.md

Demande d'Aurélien : filmer l'exercice qu'il est en train de faire, depuis sa fiche, sur ses séances de jeudi à samedi, supersets exclus ; une
phrase qui dit où poser le téléphone pour ne pas être caché par les disques ou la barre. C'est un ESSAI, sur son téléphone, à garder ou à
jeter d'après ses réponses « Utile » / « Rien vu ».

## Ce que ça fait

- `/filmer/` sans exercice allume l'essai sur CE téléphone (`localStorage`, `th-v2-essai-filmer`), demande la caméra au calme et charge le
  modèle. Aucun compte n'est nommé dans le code. Sans ce réglage, personne ne voit rien et rien ne se charge.
- Allumé, la fiche d'un exercice montre « Filmer » entre « Historique » et « Comment faire » (`essaiFilmer`, app.js), sauf en superset dans la
  séance ouverte.
- La page dit où poser le téléphone (phrase et schéma vu de dessus), regarde l'image et dit UNE consigne à la fois, à l'écran et à voix haute ;
  bien placé, elle compte cinq secondes, filme, et s'arrête seule douze secondes après la dernière rép lue (trois minutes au plus).
- Puis la première et la dernière rép côte à côte, en boucle, avec le squelette, le trajet, la durée et le trajet relatif. Pas lu : elle le dit,
  et les deux moments se règlent à la main.

## Les règles

- **Des faits, jamais un jugement du geste.** Le coach ne lit rien de cette page.
- **Une page à part** : elle seule a la caméra (`_headers`) et `wasm-unsafe-eval` ; l'app garde les deux fermés. `connect-src 'self'` : rien ne
  peut partir. La bibliothèque (MediaPipe, Apache 2.0) est servie par nous, son envoi de statistiques retiré.
- Vidéos, points et réponses vivent dans `trainbase-filmer` (IndexedDB), effacée quand le compte quitte le téléphone ou change.
- La vidéo s'écrit par morceaux pendant qu'on filme : app fermée, elle se retrouve.
- `placements.js` : une fiche par mouvement et matériel, avec sa preuve (`mesure` ou `deduit`). `lecture.js` : module pur.

## Ce qui a été mesuré (23/12, vidéos publiques, jamais copiées ici)

| Exercice | Essayé sur de vraies vidéos | Résultat |
|---|---|---|
| Tractions | 3 (de face et de dos) | 18, 16 et 9 rép trouvées, régulières ; dos lointain compris |
| Squat | 9 (côté et diagonale arrière) | toutes les séries de 2 rép et plus lues, une rép isolée n'est pas « lue » |
| Gainage | 1 | tenue lue |
| Soulevé | 1 seule rép, de face | corps bien vu, compte non prouvé |
| Développé militaire, hip thrust, leg curl, rowing, tirage poitrine | aucune | angle et lecture déduits |

Pile de côté avec une barre chargée (sept vidéos), le disque passe devant le buste et le modèle dessine quand même un corps, avec une confiance
haute : la confiance ne dit donc PAS que le disque cache. Ce qui se voit, c'est l'angle : largeur des épaules à l'image de 0 à 0,3 buste de côté,
0,37 et plus en diagonale. D'où le seuil 0,36 et la consigne « Tu es pile de côté ».

## Retirer l'essai

Supprimer `v2/filmer/`, `essaiFilmer` et son lecteur dans rendu.js, la ligne du service worker, le bloc `_headers`, la ligne de
`viderEtatDuCompte`, `tests/unit/v2-filmer.test.js` et la règle.
