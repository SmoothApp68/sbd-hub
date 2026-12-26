# La feuille « Pourquoi ? » : une raison, une courbe, un détail court

Complète : ECRAN-SAISIE-V1.md

26/12/2026. Demande d'Aurélien (« un peu pavé, chiant à lire », puis « il faudrait vraiment que ça réponde à pourquoi »), maquette validée le soir même, détail compris. Remplace le contenu de la
feuille décrit au §3.10. La consigne, les charges et les reps ne changent pas : seule la feuille change.

## Ce que la personne lit, dans l'ordre

1. **La question** que la décision du jour fait naître : « Pourquoi 60 kg × 11 ? », « Pourquoi 27,5 kg, moins lourd ? », « Pourquoi 16 kg à la fin ? ».
2. **La raison**, en deux phrases, choisie sur l'état du calcul et jamais sur les chiffres affichés.
3. **La courbe** : au plus trois séances passées (gris), aujourd'hui (ambre), « Ensuite » (creux, pointillés). Plus lourd, plus haut ; à charge égale, plus de reps, plus haut. Ce n'est pas une mesure de force.
4. **La suite** : « Si tu fais tes reps : 12 la prochaine fois. »
5. **Les notes du jour**, seulement quand elles existent : une séance que le coach n'a pas lue, une ligne changée en cours de séance, le « ≈ », le premier pari.
6. **Le détail**, fermé : « Pourquoi 9 à 12 reps ? », « Pourquoi cette chauffe ? », « Que change « Normal » ? ». Deux questions de plus, les jours où elles ont un objet : « Pourquoi ces séries ? »
   (un nombre différent de la routine, un superset, des séries plus légères) et « Depuis quand ça n'avance plus ? ». Les études sont dedans, fermées.

## Ce qui est vrai, et comment

- `Moteur.lectureDuPourquoi` lit l'historique et rejoue le calcul. Un point du passé est une série **vraiment faite**. « Ensuite » et « À 12 reps, j'essaie 62,5 kg » sont la réponse du calcul à des séances
  imaginées, jamais une formule recopiée : le nombre dit d'avant (« j'en attends 12 ») était souvent faux.
- « Sinon… » ne se dit que si manquer des reps change la charge, et que toutes les façons d'en manquer donnent la même.
- Une date, jamais « la dernière fois » quand la séance lue est plus ancienne que la dernière.
- Pas de raison écrite (poids du corps, aide, charge à trouver, repli, montée d'effort) : la feuille garde le paragraphe du calcul, **sans courbe ni promesse**.
- **Un silence dit toujours sa raison** (`pourquoiDuSilence`, moteur) : sa phrase, sinon celle de la ligne grise, sinon « Je ne connais pas encore ta charge de travail ici ». Rien de plus léger après un
  0 rep : « Aucune rep à 20 kg lundi, et je n'ai pas plus léger à te proposer. ». Jamais une feuille sans raison (test).
- `THPourquoi.feuille` (`v2/js/pourquoi.js`, pur) écrit tous les mots ; `rendu.js` pose les nœuds. La même feuille sert au chat (« pourquoi 82,5 kg au squat ? »).
- La lecture se fait à l'ouverture de la feuille, une fois par consigne. Si elle tombe en panne, la feuille s'ouvre sans courbe et la panne est notée.

## Ce qui a disparu

La liste de la dernière séance, « Donc… », « Tu peux toujours taper autre chose », et l'ouverture d'office de la chauffe. Le point ambre du lien s'éteint au premier « Pourquoi ? » ouvert.

Test : `tests/unit/v2-pourquoi-courbe.test.js` ; bancs `tete-3plus1.js` et `seance-ecran.js`.
