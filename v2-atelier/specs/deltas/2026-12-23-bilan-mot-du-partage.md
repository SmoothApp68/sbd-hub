# Le mot du bouton « Partager » reste lisible (bilan 3D)

Complète : BILANS-V1.md

- **Le défaut** (23/12/2026) : après un partage, l'écran repart de son image 0 (`conduire` → `aller`), et `aller` appelait toujours
  `porteur.oublier()`. « Vidéo impossible », « Vidéo enregistrée », « Image prête » s'effaçaient dans la milliseconde : une vidéo ratée se
  perdait sans un mot.
- **La règle** : le mot du bouton et le fichier en attente sont ceux d'un écran. `aller` ne les oublie que si l'écran CHANGE ; le même écran
  qui repart les garde (le mot 1,6 s, `porteurDePartage`).
- **Reste ouvert** : pourquoi l'enregistreur n'a rien rendu sur une machine chargée. Non reproduit ; le banc écrit désormais tout ce que le
  bouton a dit et la taille rendue par l'enregistreur.

Test : `tests/banc/bilan-annee.js`, « l'appareil n'arrive pas à filmer ».
