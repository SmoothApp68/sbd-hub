# La limite des e-mails et leur prestataire (26/12/2026)

Complète : ECRAN-PROFIL-V1.md.

**La limite.** Supabase refuse un e-mail pour deux raisons, avec le même code (`over_email_send_rate_limit`) :

| Raison | Message de Supabase | Ce que l'app dit |
|---|---|---|
| Une personne redemande trop vite | « …only request this after N seconds » | Une minute |
| Toute l'app a atteint son nombre d'e-mails par heure | « email rate limit exceeded » | « Trop d'e-mails sont partis en même temps. Réessaie dans une heure. » |

Avant, les deux disaient « une minute » : une personne qui créait son compte réessayait pour rien. UN prédicat, `estLimiteDEmails` (`auth.js`), lu par
`phraseDErreur` et `phraseDeCode`. Seul le message distingue les deux cas : ne jamais lire le code seul.

**Le prestataire.** Les e-mails partent par Resend depuis le 26/12/2026. Mentions légales et Confidentialité le disent (`mentions.js`) : États-Unis, adresse et
texte de l'e-mail, 30 jours, clauses contractuelles types. Sources lues ce jour : resend.com/security/gdpr et resend.com/legal/dpa. Envoyer depuis l'Irlande ne
change pas l'endroit où Resend garde les données. Changer de prestataire demande de changer ces textes, puis de refaire les pages publiques
(`node v2-atelier/outils/pages-publiques.js`).

Tests : `tests/unit/v2-premier-contact.test.js`, `tests/unit/v2-code-par-mail.test.js`, `tests/unit/v2-pages-publiques.test.js`.
