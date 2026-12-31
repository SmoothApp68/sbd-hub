# Le record se dit dès la série validée (31/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md

**D'où ça vient.** Aurélien, 31/12 : « quand tu valides ta série, ça te dit si c'est un record ou pas », et la coche qui devient une médaille. La médaille sous la série existait depuis le 6/10 (§9.23) ;
elle avait été retirée le 1/11 (200-8, « une seule carte à la fois sous la série »), pour laisser la place à la question d'effort. Cette question est passée dans la barre de repos le 31/12 : la raison du
retrait tombe. La règle des records ne change pas (`2026-12-23-une-seule-medaille.md`).

## Ce qu'on voit

- **Un record** : la médaille remplace la coche, même place, même toucher (la retoucher dévalide). Dessous : ce qui est battu, puis « Avant : 80 kg, le 12 oct.. ». Un seul type est nommé, le premier de
  `TYPES_DE_RECORD` ; le récap les nomme tous. La force estimée et le « poids × reps » s'écrivent, la rangée ne les montre pas. À voix haute : « Dévalider la série 1, record ».
- **Jamais autant de reps à ce poids, sans record** : la coche reste, une phrase le dit (« Une rep de plus à 70 kg. »). Une seule fois, même si la série est refaite à l'identique, et même quand une autre
  série de l'exercice a la médaille.
- **Une série qui fait mieux ensuite** prend la médaille ; l'autre n'a plus rien. Au plus une médaille par exercice et par séance.
- **Rien** : chauffe, première séance d'un exercice, série neutre ou « autre machine », et tant que « Record à … Je l'inscris ? » attend sa réponse.
- Un fait, jamais un bravo. Quand la phrase d'une figure parle, elle garde la place de la ligne ; la médaille reste.

## Où

`Modele.recordsDansLaSeance` (la médaille est celle de `recordsBattus`) → `Modele.ligneDuRecord` (les mots) → `faits.recordSousLaSerie` → `recordSurLigne` (`app.js`) → `Rendu`. Rien ne s'écrit en base avant « Terminer ».
Tests : `tests/unit/v2-record-a-la-validation.test.js`, banc `progression`.
