# La consigne se lit par étapes

Complète : MOTEUR-PROGRESSION-V2.md

**Pourquoi.** `consigneSansPlafond` tenait en une fonction de 1 305 lignes, avec 203 variables partagées : changer une règle demandait de relire toutes les autres.

**Ce qui change : l'écriture, aucun résultat.** Les lignes ont été déplacées mot pour mot dans des fonctions de `moteur.js`, aucune au-dessus de 150 lignes. `consigneSansPlafond` n'est plus que la liste des étapes,
dans l'ordre où elles priment. Chaque étape rend sa consigne, ou `null`, et la suivante parle.

| Ordre | Étape | Règles |
|---|---|---|
| 1 | `reglagesDeLaConsigne`, `faitsDeLaConsigne` | le profil et la salle ; la dernière séance, la zone ; les silences |
| 2 | `consigneDeReprise` | §9.9 |
| 3 | `consigneSousTroisReps`, `consigneDeBord` | §9.1.2 |
| 4 | `consigneDuRate` | la charge manquée, le jour sans, la montée qui n'a pas tenu |
| 5 | `consigneDeLEssai` | §9.7, §9.8 : un test dans la dernière séance |
| 6 | `consigneApresLaBascule` | l'échelle |
| 7 | `consigneDeLEtirement` | §9.7 |
| 8 | `consigneSansMontee`, `consigneQuiMonte` | §9.8, §9.26 |

**Le dossier `d`.** Chaque étape reçoit un seul objet : ce qui a été lu (`d.P`, `d.zone`…) et les outils (`poserLesOutilsDeCharge`, `poserLesRelectures`, `poserLesOutilsDeZone`, `d.rendre`). Une étape
n'y ajoute que ce qu'une étape suivante lit, sur ses dernières lignes, et ne réécrit jamais un fait déjà posé.

**À garder.** Une relecture de la consigne reçue (`d.consigneRecue`, `d.consigneAffichee`, `d.ratesDeSuite`) se fait à la demande, une seule fois : l'appeler plus tôt ne change pas le résultat mais ralentit l'app.
Une règle neuve s'écrit dans l'étape qui la porte, ou dans une étape neuve à son rang dans la liste ; `consigneSansPlafond` ne regrossit pas.

**Preuve.** Ancien et nouveau moteurs joués côte à côte sur les mêmes séances tirées : même consigne (champs cachés compris), mêmes calculs dans le même ordre, objets reçus intacts.
