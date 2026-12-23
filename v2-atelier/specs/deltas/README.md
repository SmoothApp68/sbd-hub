# Les deltas de spec — un fichier par sujet

Un ajout à une spec est un fichier neuf ici. Deux fichiers neufs ne se mettent jamais en conflit : une fusion n'oblige plus les
autres PR à se remettre à jour.

- **Nom** : `AAAA-MM-JJ-sujet.md`, sans accent ni espace (`2026-12-26-repos-des-supersets.md`).
- **Première ligne** : le titre, `# …`. **Deuxième bloc** : `Complète : MOTEUR-PROGRESSION-V2.md §9.27` (une ou plusieurs specs du
  dossier parent, séparées par ` · `). C'est cette ligne que l'on cherche.
- **Trouver** les ajouts d'une spec : `grep -l MOTEUR-PROGRESSION-V2.md v2-atelier/specs/deltas/*.md`.
- **Préséance** : le plus récent l'emporte sur le point qu'il traite ; `CADRAGE-V2.md` l'emporte sur tout.
- Un delta qui CHANGE une phrase d'une spec corrige aussi cette phrase, sur place : une seule vérité.
- Les deltas écrits avant le 24/12/2026 restent dans leurs documents.

Garde : `tests/unit/un-fichier-par-sujet.test.js`.
