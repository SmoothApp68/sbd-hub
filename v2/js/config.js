// v2/js/config.js — configuration du projet Supabase.
//
// La clé « publishable » est conçue pour vivre dans un client public : elle
// n'ouvre que ce que les politiques RLS autorisent. La vraie barrière est le
// RLS, pas le secret de cette chaîne. Mêmes valeurs que le v1 — c'est le même
// projet Supabase, pas une copie de code v1.

(function (racine) {
  'use strict';
  var api = {
    URL: 'https://swwygywahfdenyzotrce.supabase.co',
    CLE_PUBLISHABLE: 'sb_publishable_JDEEN5nMLQjvfWOX0UfBNw_R38Olz-T',
    // 247 — la clé de SITE du captcha Cloudflare Turnstile. Comme CLE_PUBLISHABLE, elle est PUBLIQUE ; la clé SECRÈTE
    // ne vit que dans Supabase (Authentication › Bot and Abuse Protection), JAMAIS dans le dépôt. VIDE = captcha
    // désactivé côté app : aucun script chargé, aucun widget, appels d'authentification identiques à ceux d'avant.
    // Ordre de mise en service : poser la clé ICI et la mettre en ligne AVANT d'activer le réglage dans Supabase.
    TURNSTILE_SITE_KEY: '0x4AAAAAAF3w_SWTkkz1OG1C',
    // 250 (L9) — « Lire mes notes » : l'interrupteur de MISE EN SERVICE (décision d'Aurélien du 05/11/2026). FAUX : l'accord ne s'affiche
    // pas, la section du Profil n'existe pas, aucune note n'est lue ni envoyée. On l'allume par une PR d'une ligne, une fois les 60 cas
    // joués par Claude.ai contre `lire-notes` déployée (`v2-atelier/banc/notes-ia/`).
    // 254 (06/11/2026) — ALLUMÉ : les 60 cas sont passés (22 montrées, 0 fausse ; v2-atelier/banc/notes-ia/RESULTATS-2026-11-06.md),
    // `lire-notes` redéployée depuis main après la PR 252.
    // 12/12/2026 — ÉTEINT sur décision d'Aurélien : plus aucune note libre ne part vers l'IA. L'effort et le type de série restent ceux que la
    // personne saisit, lus par le coach sur le téléphone. Rien n'est effacé (accord et colonne gardés) ; on rallume par une ligne. Le SERVEUR a le même interrupteur (secret `NOTES_IA_OUVERTE` = « oui » de la fonction `lire-notes`, fermé par défaut) : on allume les DEUX.
    NOTES_IA_OUVERTE: false,
    // 18/12/2026 — la BÊTA des testeurs : VRAI, « Écrire à l'équipe » est aussi la première ligne du Profil (mise en avant voulue par Aurélien).
    // Il reste toujours dans Profil › À propos. On l'éteint par une ligne, à la sortie publique.
    BETA_OUVERTE: true,
    // 26/12/2026 (Aurélien) — pour le moment on entre sur INVITATION : sans invitation, l'app ne propose pas de créer un compte (`arrivee.js`). Le jour où
    // l'on ouvre à tous : VRAI ici, et le contrôle du serveur (`avant_creation_de_compte`) se débranche dans Supabase.
    INSCRIPTION_OUVERTE: false,
    // La page d'arrivée de quelqu'un sans compte ; FAUX = la connexion directement, comme avant.
    PAGE_D_ARRIVEE: true,
    // « Ton année » en un seul film 3D (24/12/2026) : fermé pour tous tant qu'Aurélien ne l'a pas essayé sur son téléphone ; `?film=1` l'ouvre (app.js, `ouvrirBilan`).
    FILM_DE_L_ANNEE_OUVERT: false,
    // Le film du Winter Arc (24/12/2026) : ouvert à tous (accord d'Aurélien, 27/12) ; son bouton attend le 1er janvier (`filmDuWinterArc`) ; `?film=0` le ferme.
    FILM_DU_WINTER_ARC_OUVERT: true,
    // 23/12/2026 — la clé VAPID PUBLIQUE des notifications web (comme CLE_PUBLISHABLE, elle n'est pas un secret ; la clé PRIVÉE ne vit que dans
    // les secrets de Cloudflare Pages, posée par Aurélien). VIDE = les notifications sont fermées : aucune ligne dans les réglages.
    PUSH_VAPID_PUBLIQUE: 'BH4Gydets6fx81d1Xm3LcLo0ye9FF0yNDtpc-ix8qn9xZNEe7HI6yPLLKEK15ty-pZsMLX-_Dq-U0smFOJEv-sE'
  };
  racine.THConfig = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
