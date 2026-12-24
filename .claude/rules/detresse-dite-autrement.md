# Une phrase qui va mal reçoit l'aide

**Le doute ajoute l'aide, il ne bloque rien** (24/12/2026, `v2-atelier/specs/deltas/2026-12-24-parler-tri-des-phrases.md`) : un mot net ou une tournure sombre seule
reçoit `REFUS.detresse` et rien ne part ; avec une demande d'entraînement, la demande est servie et `REFUS.aide` s'ajoute. UNE fonction, `ligneDAide`
(`assistant.js`, copie identique dans `controle.js` : la changer demande un redéploiement), UN lecteur, `Parler.aideDe`. Un texte libre que l'app ne comprend pas
ne reçoit jamais « pas qualifié » s'il parle de soi. Jamais l'aide sur une image de la salle (« je suis cramé »). Test : `tests/unit/v2-parler-tri-des-phrases.test.js`.
