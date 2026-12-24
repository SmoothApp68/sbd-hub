# Aucune réponse à une carte ne se perd (25/12/2026)

Complète : ECRAN-PROFIL-V1.md

Deux défauts anciens, notés pendant la carte « J'ai 2 questions de plus » (PR 1290).

## 1. « Annuler » effaçait une autre réponse

Chaque carte gardait une photo de TOUTES les réponses (`cartes_semaine`) et « Annuler » la remettait. Une réponse donnée entre-temps ailleurs (l'effort du bloc, la
décharge, une figure) disparaissait sans un mot.

Règle : « Annuler » défait ce que SON geste a changé, dans les réponses du moment. UNE fonction, `suiviDesReponses` (`app.js`) : `ecrire(geste)` retient les réponses
juste avant et juste après le geste, `rendre()` les compare par `Profil.reponsesSansLeGeste`, la même fusion que l'envoi du profil. Un geste qui n'a rien écrit n'a
rien à rendre. Les questions ajoutées après coup gardent `cartesRemises`, qui part d'un geste en plusieurs écrans.

## 2. Une réponse redonnée pouvait se perdre

Un envoi arrive au serveur, l'app se ferme ou le réseau tombe avant la confirmation. La personne revient sur sa réponse : par rapport au départ, rien n'a changé, donc
rien ne partait, et la base gardait l'ancienne.

```
 téléphone   {}  ──« Plus tard »──▶ parti ✗ (pas de confirmation)     « Annuler » → {} = le départ → rien à écrire
 serveur     {}  ─────────────────▶ { tard }  ........................................  { tard } reste ✗
```

Règle : l'attente retient aussi ce qui est parti sans réponse (`_partis`), noté sur le téléphone AVANT l'envoi (`Profil.noterLeDepart`). Au départ suivant,
`fusionnerParCle` écrit ce qui diffère du départ OU d'un de ces envois. La confirmation l'efface. Vaut pour les quatre colonnes par clé : réponses aux cartes, notes
et réglages d'exercice, marche suivante.

Au passage : retirer une entrée ne retire que ce qui était là. Une réponse posée depuis sous la même clé, sur un autre appareil, reste.

Aucune colonne, aucun écran. Test : `tests/unit/v2-reponses-jamais-perdues.test.js`, scénario H de `tests/banc/reprise-ecran.js`.
