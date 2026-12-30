---
paths:
  - "v2/js/aide.js"
  - "v2/js/parler.js"
  - "v2/js/assistant.js"
  - "supabase/functions/demander-coach/**"
  - "tests/unit/v2-parler-tri-des-phrases.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-parler-tri-des-phrases.md"
---

# Une phrase qui va mal reçoit une carte, et rien d'autre

**Une phrase, un bouton d'appel, l'urgence en petit** (24/12/2026, choix d'Aurélien : « le strict minimum », `v2-atelier/specs/deltas/2026-12-24-parler-tri-des-phrases.md`).
La carte PREND LA PLACE de la réponse ; une demande d'entraînement comprise garde la sienne, sans rien de plus. UN lecteur, `Parler.aideDe` ('danger' : c'est
peut-être déjà fait, les secours d'abord ; 'aide' ; `null`), UN module, `THAide.carte` (`aide.js`) : pays lu au fuseau, 112 si le pays est inconnu ou la ligne fermée,
jamais le numéro d'un autre pays. Rien n'est gardé ni envoyé. Le tri est copié dans `controle.js` : le changer demande un redéploiement. Parler de soi (« j'aime le
foot »), une image de la salle (« je suis cramé ») ou une panne de l'app ne suffisent jamais. Test : `tests/unit/v2-parler-tri-des-phrases.test.js`.
**Le plancher** : ce qui recevait l'aide la garde. Les premiers motifs de `MOTIFS_DETRESSE` ne changent jamais ; on ajoute dessous, et une exception nomme la salle, jamais un petit mot.
