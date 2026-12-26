# Une médaille en main — 26/12/2026

Complète : ECRAN-SAISIE-V1.md §7 bis.15

**Décision d'Aurélien (26/12/2026, maquette validée).** Dans **Records**, une médaille se prend en main. Hors séance seulement.

| Où l'on touche | Ce qui se passe |
|---|---|
| la petite médaille | la médaille s'ouvre en grand |
| la ligne | la séance s'ouvre, comme avant |

- **Devant** : la série (« 142,5 kg × 5 »). **Derrière** : l'exercice, la date, et « Avant » avec l'ancienne marque quand elle est connue. Toucher la retourne, glisser la tourne.
- **Sous la médaille**, les mêmes mots en texte : l'exercice, la série, le type, « Avant », puis « Voir la séance » et « Fermer ». Le retour d'Android ferme et rend la liste à sa place.
- **Rien ne se calcule** : la série est celle du record, « Avant » est la phrase de la médaille (`Modele.phraseDeRecord`).
- **La médaille à plat s'affiche tout de suite**, la 3D (0,2 Mo la première fois) prend sa place. Hors ligne ou sans 3D, la médaille à plat reste et se retourne.
- **La 3D vit dans un document à part**, comme les écrans de « Ton année » : three r160 n'y croise pas celui des mouvements, et fermer rend la mémoire. Elle ne se redessine pas quand elle est immobile.
- « Touche une médaille pour la prendre en main. » se dit jusqu'à la première fois, sur ce téléphone.

**Pas mesuré** : la batterie et la vitesse sur un vrai téléphone.

Test : `tests/unit/v2-medaille-en-main.test.js`.
