// v2/js/mentions.js — Mentions légales, Confidentialité, Santé (212). MODULE DE TEXTES : aucun calcul, aucune lecture,
// aucune écriture. Les écrans lisent `THMentions.pages` ; la ligne contact ne s'affiche pas tant qu'elle vaut le marqueur.
// Ce ne sont pas des conseils juridiques : à faire relire avant toute ouverture au public. (Hors garde de voix I26 : textes légaux.)
(function (racine) {
  'use strict';

  var A_COMPLETER = 'À COMPLÉTER';
  // Le contact de l'éditeur. Tant qu'il vaut le marqueur, rien ne s'affiche à l'écran.
  var CONTACT = 'aurelien.cofypro@gmail.com';   // provisoire (13/12/2026) : Aurélien le remplacera par une adresse dédiée
  // 24/12/2026 (M71) — l'âge minimum et sa phrase vivent dans `profil.js`, avec la saisie de la date de naissance : une seule source.
  var AGE_DIT = (racine.THProfil || require('./profil.js')).PHRASE_AGE_MINIMUM;

  var SANTE = 'TrainBase t’aide à t’entraîner, ce n’est pas un avis médical. Avant de commencer ou de reprendre, demande l’avis d’un médecin si tu as une maladie, une blessure, des douleurs, si tu es enceinte ou si tu viens d’accoucher. Arrête la série si tu as mal. ' + AGE_DIT;

  // 218 — le crédit des silhouettes du bonhomme des muscles et le texte de leur licence (MIT), à conserver avec elles.
  var LICENCE_SILHOUETTES = [
    'MIT License',
    'Copyright (c) 2022 ELABBASSI Hicham',
    'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:',
    'The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.',
    'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.'
  ].join('\n\n');

  // 271 — la licence de three.js (vendor/LICENSE-three.txt, le même texte), à conserver avec la bibliothèque.
  var LICENCE_THREE = [
    'The MIT License',
    'Copyright © 2010-2023 three.js authors',
    'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:',
    'The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.',
    'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.'
  ].join('\n\n');

  // 19/11/2026 — la montre Garmin (Garmin Connect Developer Program). Elle n'existe pas encore : tant que l'interrupteur est
  // éteint, le bloc le dit en toutes lettres (c'est ce que lit l'URL publique de la politique, demandée par Garmin et le Play
  // Store). À l'ouverture de la fonction : l'allumer retire la phrase « n'existe pas encore » et passe le verbe au présent.
  var GARMIN_OUVERT = false;
  function blocsGarmin() {
    var avenir = !GARMIN_OUVERT;
    return [
      { titre: avenir ? 'Montre Garmin (si tu la connectes) : fonction à venir' : 'Montre Garmin (si tu la connectes)',
        texte: (avenir ? 'Cette fonction n’existe pas encore. Voilà ce qui s’appliquera le jour où elle sera ouverte, et rien ne part chez Garmin ni n’en vient avant. ' : '') +
               'Elle est facultative : sans elle, TrainBase fonctionne pareil.' },
      { titre: 'Garmin : ce qui ' + (avenir ? 'serait reçu' : 'est reçu'),
        texte: 'Tes activités enregistrées par ta montre : le type, la date, la durée, la distance, le dénivelé, la fréquence cardiaque moyenne et maximale, les calories. Rien d’autre.' },
      { titre: 'Garmin : pourquoi',
        texte: 'Pour afficher ces données sur tes séances et importer ton cardio dans ton historique.' },
      { titre: 'Garmin : sur quelle base',
        texte: 'Ton consentement explicite. Ce sont des données de santé (RGPD, article 9) : tu les autorises d’un toucher, et rien n’est reçu sans cet accord.' },
      { titre: 'Garmin : jamais revendu, jamais pour entraîner une IA',
        texte: 'Aucune revente de ces données. Aucun entraînement d’IA avec elles : ni chez TrainBase, ni chez un prestataire.' },
      { titre: 'Garmin : te déconnecter',
        texte: 'À tout moment, depuis le Profil. Tu peux aussi supprimer les données reçues de Garmin ; elles sont alors effacées de ton compte.' },
      { titre: 'Garmin : où',
        texte: 'Dans l’Union européenne, avec le reste de tes données (Supabase, Irlande, eu-west-1).' }
    ];
  }

  // 24/12/2026 (M68) — les chemins du menu, écrits une fois. « Mon compte » vit derrière la roue ; « Mon coach » reste sur le Profil (`GROUPES_DU_PROFIL`, app.js).
  var REGLAGES = 'Profil › Réglages (la roue)';
  var EXPORTER = REGLAGES + ' › Mes données › Exporter mes données';
  var SUPPRIMER = REGLAGES + ' › Mon compte, tout en bas';

  // 24/12/2026 (M70) — « Qui voit tes séances » : les phrases de l'écran Amis (`Profil.COMPTE_PRIVE_DIT`) et les trois niveaux de Découvrir
  // (`Profil.APERCUS_INCONNUS`), LUS à leur source, jamais recopiés : la page change avec l'app (et se régénère, un test le rappelle).
  function quiVoitTesSeances() {
    var P = racine.THProfil || require('./profil.js');
    var defaut = P.apercuInconnusDe(null);
    var niveaux = P.APERCUS_INCONNUS.map(function (a) {
      return '« ' + a.libelle + ' »' + (a.cle === defaut ? ' (le choix de départ)' : '') + ' : ' + (a.sous.charAt(0).toLowerCase() + a.sous.slice(1)).replace(/^en plus : /, 'en plus, ').replace(/\.$/, '');
    }).join(' ; ');
    return [
      { titre: 'Qui voit tes séances', texte: 'Chaque séance que tu termines arrive dans le fil de tes abonnés : son titre, sa légende, sa date, sa durée, son tonnage, ses records, et les photos ou la vidéo que tu y mets. ' +
        'Le réglage « Compte privé » (Social, la loupe « Trouver des amis ») décide de qui peut s’abonner. ' + (P.comptePrive(null) ? 'Il est allumé quand tu crées ton compte. ' : '') +
        'Allumé : ' + P.COMPTE_PRIVE_DIT.allume.charAt(0).toLowerCase() + P.COMPTE_PRIVE_DIT.allume.slice(1) + ' ' + P.COMPTE_PRIVE_DIT.coupe + ' Les membres de ta guilde voient aussi tes scores (records, défi, exercices). Si tu fais une séance en groupe, ses membres voient dans son récap ton tonnage, tes séries, tes records, et ta meilleure série de chaque exercice avec sa charge.' },
      { titre: 'Découvrir et la recherche', texte: 'Toute personne qui a un compte peut trouver ton pseudo en le cherchant, même si ton compte est privé. Si « Compte privé » est coupé, ta dernière séance peut aussi être montrée dans Découvrir à des personnes que tu ne connais pas. Tu choisis ce qu’elles voient : ' + niveaux + '. Un compte privé n’y paraît jamais.' }
    ];
  }

  // 24/12/2026 (L43) — un texte coupé en morceaux `{ texte, vers? }` : une adresse e-mail, une adresse web, ou les mots de `bloc.liens`
  // deviennent un lien. UNE fonction pour la feuille de l'app (`rendreFeuilleMentions`) et les pages publiques : mis bout à bout, les
  // morceaux redonnent le texte, rien ne se perd.
  var ADRESSES = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+|https?:\/\/[^\s),]*[^\s),.;:]|(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s),]*[^\s),.;:]/;
  function couper(texte, trouver) {
    var out = [], reste = String(texte), t;
    while (reste && (t = trouver(reste))) {
      if (t.i > 0) out.push({ texte: reste.slice(0, t.i) });
      out.push({ texte: t.mots, vers: t.vers });
      reste = reste.slice(t.i + t.mots.length);
    }
    if (reste) out.push({ texte: reste });
    return out;
  }
  function morceaux(bloc) {
    var nommes = bloc.liens || [];
    return couper(bloc.texte, function (reste) {
      var m = ADRESSES.exec(reste);
      var t = m ? { i: m.index, mots: m[0], vers: m[0].indexOf('@') > 0 && !/^https?:/.test(m[0]) ? 'mailto:' + m[0] : (/^https?:/.test(m[0]) ? '' : 'https://') + m[0] } : null;
      nommes.forEach(function (l) {
        var i = reste.indexOf(l.mots);
        if (i >= 0 && (!t || i < t.i)) t = { i: i, mots: l.mots, vers: l.vers };
      });
      return t;
    });
  }

  function contactAffichable() { return CONTACT !== A_COMPLETER && String(CONTACT).trim() !== ''; }

  // 250 — l'IA (Demander au coach, Lire mes notes). Hors garde de voix : texte légal, comme le reste du fichier.
  // Sources relues le 05/11/2026 : conditions commerciales d'Anthropic (« Anthropic may not train models on Customer Content
  // from Services »), son DPA (clauses contractuelles types de la Commission européenne, modules 2 et 3), son centre de
  // confidentialité (suppression « within 30 days » ; jusqu'à « 2 years » si un contrôle de sécurité signale l'échange).
  // ⚠️ Décrit « Lire mes notes » et son chemin de retrait : il n'existe pas tant que l'interrupteur de mise en service est éteint.
  function notesIAOuvertes() {
    var c = racine.THConfig;
    if (!c && typeof require === 'function') { try { c = require('./config.js'); } catch (e) { c = null; } }
    return !!c && c.NOTES_IA_OUVERTE === true;
  }
  // 23/12/2026 — ce que TrainBase garde : la même phrase que l'accord (`THAssistant.CONSERVATION`), publiée que « Lire mes notes » soit ouverte ou non.
  // 23/12/2026 (IAP-6) — les deux accords ont chacun leur interrupteur (`app.js`, `sectionParlerAuCoach`).
  var RETRAIT_DU_COACH = 'Ton accord se retire quand tu veux : Profil › Mon coach › Parler au coach.';
  function dureesIA(rienDePlus) {
    var c = (racine.THAssistant || require('./assistant.js')).CONSERVATION;
    return 'Demander au coach. ' + c.questions + '. ' + rienDePlus + ' : rien n’est gardé chez TrainBase. ' + c.compteur + ' ' + RETRAIT_DU_COACH;
  }
  function blocsIA() {
    return [
      { titre: 'L’IA : ce qui part',
        texte: 'Demander au coach : les mots d’entraînement de ta question et la consigne dont tu parles. Parler au coach : les mots d’entraînement de ta phrase et les exercices que tu cites. Lire mes notes : le texte des notes qui contiennent un mot d’entraînement, coupé à 500 signes, sans lien, sans @pseudo ni date, avec le nom de l’exercice et les chiffres de ses séries. Une douleur n’est jamais envoyée à l’IA : elle est enregistrée avec ta séance.' },
      { titre: 'L’IA : à qui', texte: 'À Anthropic (Claude), aux États-Unis, qui agit comme sous-traitant, avec les clauses contractuelles types de la Commission européenne.' },
      { titre: 'L’IA : combien de temps',
        texte: dureesIA('Parler au coach et Lire mes notes') + ' Anthropic efface les textes sous 30 jours, et jusqu’à 2 ans si un contrôle de sécurité les signale.' },
      { titre: 'L’IA : jamais pour entraîner', texte: 'Anthropic ne s’en sert pas pour entraîner ses modèles.' },
      { titre: 'L’IA : sur quelle base', texte: 'Ton accord, un par fonction, que tu donnes d’un toucher et que tu retires de même dans Profil › Mon coach (Parler au coach, Lire mes notes).' }
    ];
  }
  // Les blocs de la page Confidentialité : le bloc de l'IA vient après « Où » quand « Lire mes notes » est ouverte.
  // 23/12/2026 — les notifications web du social : le bloc n'existe que quand la fonction est ouverte (`THConfig.PUSH_VAPID_PUBLIQUE`).
  function pushOuvert() {
    var c = racine.THConfig;
    if (!c && typeof require === 'function') { try { c = require('./config.js'); } catch (e) { c = null; } }
    return !!c && !!c.PUSH_VAPID_PUBLIQUE;
  }
  function blocsConfidentialite(blocs) {
    var ouvert = notesIAOuvertes();
    var out = [];
    blocs.forEach(function (b) {
      if (b.titre === 'Revente et publicité' && pushOuvert()) {
        out.push({ titre: 'Notifications',
          texte: 'Si tu les allumes : l’adresse d’envoi que ton navigateur crée pour cet appareil (un identifiant technique, jamais ton nom), ses deux clés de chiffrement et ton fuseau horaire sont gardés avec ton compte. Le texte d’une notification est chiffré : le service d’envoi de ton navigateur (Google, Mozilla, Apple ou Microsoft) voit l’adresse, pas le texte. Dans l’app Android installée depuis Google Play, c’est Google qui apporte et affiche la notification, même quand l’app est fermée (Firebase Cloud Messaging) : il reçoit l’adresse d’envoi de l’app et le texte que tu lis à l’écran, et peut les traiter hors de l’Union européenne. Tu les éteins dans ' + REGLAGES + ' › Mon compte › Notifications : l’adresse est alors effacée. Elle l’est aussi quand tu te déconnectes ou que tu supprimes ton compte.' });
      }
      if (b.titre === 'Où' && ouvert) b = { titre: b.titre, texte: 'Dans l’Union européenne (Irlande), sauf les e-mails et les textes envoyés à l’IA (ci-dessous).' };
      if (b.seances) { quiVoitTesSeances().forEach(function (x) { out.push(x); }); return; }
      if (b.garmin) { blocsGarmin().forEach(function (x) { out.push(x); }); return; }
      out.push(b);
      // 26/12/2026 — le prestataire des e-mails, d'après https://resend.com/security/gdpr et https://resend.com/legal/dpa (lus ce
      // jour) : les données restent aux États-Unis, même envoyées depuis l'Irlande ; gardées 30 jours ; clauses types.
      // 27/12/2026 — les annonces aux comptes partent à la main d'une boîte Gmail, en copie cachée. Avant chaque envoi, les « stop » reçus se relisent.
      if (b.titre === 'Où') out.push({ titre: 'Tes e-mails',
        texte: 'Le code pour créer ton compte ou changer ton mot de passe part par Resend, aux États-Unis. Il reçoit ton adresse e-mail et le texte de l’e-mail, rien de tes séances, et les garde 30 jours. Il agit comme sous-traitant, avec les clauses contractuelles types de la Commission européenne. Nous pouvons aussi t’écrire à l’adresse de ton compte, rarement, pour t’annoncer une nouveauté de TrainBase qui te concerne. Ce message part d’une boîte Gmail (Google), qui reçoit ton adresse et son texte, et peut les traiter hors de l’Union européenne. Les autres destinataires ne voient pas ton adresse. Réponds « stop » et tu n’en recevras plus.' });
      if (b.titre === 'Où' && ouvert) blocsIA().forEach(function (x) { out.push(x); });
      if (b.titre === 'Où' && !ouvert) out.push({ titre: 'Tes messages au coach', texte: dureesIA('Parler au coach') });
    });
    return out;
  }

  // 18/12/2026 — deux voies : dans l'app, ou par un message. Le délai est celui du RGPD (art. 12, un mois au plus).
  function suppressionDuCompte() {
    // Le contact n'est JAMAIS recopié ici : il vit dans « Mentions légales » (`CONTACT`), une seule source.
    var voie2 = 'Tu n’as plus l’app ou tu ne peux pas l’ouvrir : écris-nous depuis l’adresse e-mail de ton compte, à l’adresse de contact des mentions légales, avec la phrase « Supprime mon compte TrainBase ». Nous le supprimons et nous te répondons, dans un mois au plus.';
    return [
      { titre: 'Dans l’app', texte: SUPPRIMER + ' : « Supprimer mon compte ». Tu confirmes, et ton compte est supprimé avec ce qu’il contient.' },
      { titre: 'Sans l’app', texte: voie2, liens: [{ mots: 'mentions légales', vers: '/mentions-legales' }] },
      { titre: 'Ce qui est supprimé', texte: 'Ton compte, tes séances et leurs séries, tes routines, les exercices que tu as ajoutés, tes réponses au questionnaire, tes succès, tes pesées et mesures, tes notes, tes photos, selfies et vidéos de séance (les fichiers eux-mêmes), tes commentaires, réactions et messages au groupe de séance, les signalements que tu as faits, la salle que tu as choisie (une salle que tu as ajoutée à la liste y reste, sans lien avec toi), tes relations dans le jeu et la guilde, le compteur de tes messages au coach, les retours que tu as envoyés à l’équipe et les erreurs techniques liées à ton compte.' },
      { titre: 'Avant de supprimer', texte: 'Tu peux exporter tes données : ' + EXPORTER + '. Une fois le compte supprimé, rien ne peut être rendu.' }
    ];
  }

  // Une page : { cle, titre, blocs: [{ titre?, texte }] }
  function pages() {
    var mentions = [
      { titre: 'Éditeur', texte: 'Aurélien Broucke, à titre personnel.' }
    ];
    if (contactAffichable()) mentions.push({ titre: 'Contact', texte: CONTACT });
    mentions.push(
      { titre: 'Hébergement de l’app', texte: 'Cloudflare, Inc. (Cloudflare Pages), 101 Townsend Street, San Francisco, CA 94107, États-Unis, +1 650 319 8930.' },
      { titre: 'Base de données', texte: 'Supabase, région UE (Irlande, eu-west-1).' },
      { titre: 'Envoi des e-mails', texte: 'Resend, Inc. (États-Unis) pour les codes de compte, Gmail (Google) pour les annonces.' },
      // 247 — sous-traitant de la vérification anti-robot (connexion, inscription, mot de passe oublié). Phrase courte,
      // fidèle à la page de Cloudflare https://www.cloudflare.com/turnstile-privacy-policy/ (relue le 05/11/2026 : signaux
      // techniques — IP, empreinte TLS, User-Agent —, finalité unique la détection des robots, intérêt légitime ; rien sur la
      // publicité ni sur la durée de conservation : on n'en dit donc rien).
      { titre: 'Vérification anti-robot', texte: 'Cloudflare Turnstile, à la connexion, à l’inscription, sur la liste d’attente et à la réinitialisation du mot de passe. Cloudflare traite alors des données techniques de ton navigateur pour distinguer une personne d’un robot (sécurité du service, intérêt légitime). Détails : cloudflare.com/turnstile-privacy-policy.' }
    );
    return [
      { cle: 'mentions', titre: 'Mentions légales', blocs: mentions },
      { cle: 'confidentialite', titre: 'Confidentialité', blocs: blocsConfidentialite([
        { titre: 'Ce qui est enregistré',
          texte: 'Ton compte, tes séances et leurs séries, ta salle si tu la choisis, et les salles que tu ajoutes ou signales, tes routines, les exercices que tu ajoutes, tes réponses au questionnaire, tes objectifs, tes records, tes succès et ce que le coach a prévu pour toi, tes pesées et tes mesures du corps si tu en notes, tes notes d’exercice et de séance, tes relations dans le jeu, la guilde et le groupe de séance, les réglages de tes notifications, l’aperçu de la séance qui t’attend si tu poses le widget, les retours que tu nous envoies, les erreurs techniques que l’app rencontre (l’écran, le message d’erreur, la version : pour la corriger), et ce que tu choisis de publier : légendes, photos, selfies et vidéos de séance, commentaires, réactions, messages au groupe de séance, signalements et blocages.' },
        // 30/12/2026 — l'accord exprès pour les données de santé (RGPD, art. 9.2 a et 7.3) : `THCorps.ACCORD`, `mesures_retirer` (v2_212).
        // Deux mois : la sauvegarde chiffrée reste 30 jours chez GitHub, la copie hebdomadaire de l'éditeur garde les huit dernières.
        { titre: 'Tes mesures du corps', texte: 'Ton poids, ta masse grasse et tes mensurations sont des données de santé. Elles sont facultatives : TrainBase te demande ton accord avant de noter la première, et ne s’en sert que sur cette base. Elles servent à ta courbe, à tes charges au poids du corps et à ton bilan. Tu retires ton accord quand tu veux dans ' + REGLAGES + ' › Moi : tes mesures sont alors effacées de ton compte, tes séances et tes records restent. Une copie peut rester dans nos sauvegardes chiffrées pendant deux mois environ, puis elle disparaît. Les autres membres ne voient pas tes mesures ; le tonnage de tes tractions, dips et pompes, qu’ils peuvent voir, est calculé avec un poids très arrondi.' },
        { titre: 'Qui en est responsable', texte: 'L’éditeur nommé dans les mentions légales. Pour toute question sur tes données, écris à l’adresse de contact qui s’y trouve.' },
        { titre: 'Pourquoi', texte: 'Pour faire fonctionner le coach : sans ton historique, il ne peut rien t’expliquer. Ton adresse e-mail sert à ton compte et, rarement, à t’annoncer une nouveauté de TrainBase (voir « Tes e-mails »).' },
        { titre: 'Où', texte: 'Dans l’Union européenne (Irlande), sauf les e-mails (juste en dessous) et les mots d’entraînement de ce que tu écris à « Demander au coach » et à « Parler au coach », avec ce qu’il faut pour te répondre (la consigne et tes 3 dernières séances de l’exercice, ou les exercices que tu cites) : cela part à Anthropic, aux États-Unis, avec ton accord et sans lien avec ton compte. Anthropic l’efface sous 30 jours, et jusqu’à 2 ans si un contrôle de sécurité le signale.' },
        // 250 — l'IA : ajoutée plus bas (`blocsIA`), seulement quand « Lire mes notes » est ouverte (THConfig.NOTES_IA_OUVERTE).
        { titre: 'Qui le voit', texte: 'Toi. Tes pesées, tes mesures, tes notes et les réglages du coach ne sont montrés à aucun autre utilisateur ; tes séances, si (juste en dessous). L’éditeur lit les retours, les signalements et les erreurs techniques, pour y répondre. Il lit aussi le nom, le matériel et les muscles des exercices que tu ajoutes, dans une liste qui ne dit pas qui les a ajoutés, pour compléter le catalogue ; aux autres utilisateurs, ils se lisent « Exercice personnel ». Le lien du widget montre la séance qui t’attend à qui l’a : garde-le pour toi, tu peux le retirer. Un lien d’invitation que tu crées montre ton pseudo à qui l’ouvre, même sans compte, tant qu’il est valable (7 jours au plus). Tes photos et tes vidéos sont dans un espace privé : seules les personnes autorisées à voir la séance les voient, et tu peux les supprimer toi-même. Avant l’envoi, elles sont réduites sur ton téléphone, qui en retire le lieu et la date de prise de vue ; une vidéo part sans le son. Chacun peut signaler une photo ou une vidéo : nous la regardons et nous pouvons la retirer.' },
        { titre: 'Qui voit tes séances', seances: true },
        // 24/12/2026 — l'annuaire des salles (v2_193) : la position reste dans la page (`chercherAutour`, app.js).
        { titre: 'Ta salle et ta position', texte: 'La salle que tu choisis à la fin d’une séance (ou « Chez moi ») est montrée à tes amis mutuels seulement, sur les séances que tu partages, à partir du jour où tu la choisis. Ce que tu notes « pour toi seul » n’est montré à personne. Si tu notes le nom d’une salle déjà choisie, c’est la même salle : l’écran te dit alors qu’elle est visible de tes amis mutuels. Une salle que tu ajoutes à la liste est visible de tous ; personne n’y lit qui l’a ajoutée. « Autour de moi » demande ta position à ton téléphone : elle sert à trier la liste, puis elle est oubliée. Elle n’est jamais envoyée ni enregistrée.' },
        // 23/12/2026 — la discussion du groupe (v2_187) : les durées sont celles des deux tâches programmées de la base.
        { titre: 'Les messages du groupe de séance', texte: 'Seules les personnes du groupe les lisent. Ils sont effacés 24 heures après la fin de la dernière séance du groupe, à une heure près, et tu peux supprimer les tiens avant. Si quelqu’un signale un message ou un commentaire, une copie de son texte est gardée avec le signalement, même si l’original est effacé, pendant un an au plus.' },
        // 23/12/2026 — le pouls en direct (`pouls.js`) : jamais envoyé, donc absent de « Ce qui est enregistré » et de l'export.
        { titre: 'Pouls', texte: 'Si tu connectes une montre ou une ceinture pendant une séance, ton pouls est lu en Bluetooth, montré à la fin de la séance, et gardé sur ce téléphone seulement. Il n’est jamais envoyé, ni à nos serveurs ni à une IA. Tu peux le supprimer séance par séance ; « Tout effacer » et « Supprimer mon compte » l’effacent aussi de ce téléphone.' },
        // 24/12/2026 (M69) — les photos du carnet (`photos.js`) : comme le pouls, elles ne quittent pas le téléphone.
        { titre: 'Photos de progression', texte: 'Les photos que tu ajoutes à tes mesures du corps restent sur ce téléphone. Elles ne sont jamais envoyées, ni à nos serveurs ni à une IA, et ne sont donc pas dans l’export. « Tout effacer » et « Supprimer mon compte » les effacent de ce téléphone ; « Quitter » les y laisse.' },
        // 26/12/2026 — la liste d'attente (v2_200) : des personnes sans compte.
        { titre: 'Liste d’attente', texte: 'Sans compte, tu peux laisser ton adresse e-mail et tes réponses (téléphone, objectif, ancienneté, séances par semaine, outil de notes, 18 ans ou plus). Elles servent seulement à choisir les testeurs, à t’inviter et à te prévenir à l’ouverture à tous, avec ton accord. Elles sont gardées dans l’Union européenne et effacées après ce message d’ouverture, au plus tard dans 12 mois. Tu te retires depuis l’écran qui suit l’inscription, ou en écrivant à l’adresse de contact des mentions légales.' },
        { titre: 'Revente et publicité', texte: 'Aucune revente de tes données, aucune publicité.' },
        // 24/12/2026 (L43) — avant Garmin : une fonction qui n'existe pas encore ne passe pas devant tes droits.
        { titre: 'Tes droits',
          texte: 'Tu peux exporter tes données (' + EXPORTER + '), supprimer ton compte (' + SUPPRIMER + ' : tes photos et tes vidéos sont effacées du stockage avant tes données) et rectifier ce qui est faux depuis ton profil. Tu peux aussi adresser une réclamation à la CNIL.' },
        // 19/11/2026 — la montre Garmin : voir `blocsGarmin` (fonction à venir tant que GARMIN_OUVERT est faux).
        { titre: 'Montre Garmin', garmin: true }
      ]) },
      { cle: 'sante', titre: 'Santé', blocs: [{ texte: SANTE }] },
      { cle: 'credits', titre: 'Crédits', blocs: [
        { titre: 'Silhouettes du bonhomme des muscles',
          texte: 'Les tracés du corps viennent de react-native-body-highlighter 3.2.0 (licence MIT, © 2022 ELABBASSI Hicham). Texte de la licence ci-dessous.' },
        { titre: 'Licence MIT', texte: LICENCE_SILHOUETTES },
        // 24/12/2026 — `v2/salles/france.json` (`v2-atelier/outils/salles-officielles.js`) : la source se cite (Licence Ouverte 2.0).
        { titre: 'Liste des salles',
          texte: 'Les salles proposées à la fin d’une séance viennent du recensement des équipements sportifs (Data ES), ministère chargé des Sports, https://equipements.sports.gouv.fr, sous Licence Ouverte 2.0 (Etalab). Elles sont regroupées par lieu, et certains noms remis en forme. Les salles « à confirmer » sont ajoutées par les utilisateurs de TrainBase.' },
        // 271 — l'animation du mouvement (onglet « Comment faire ») : le corps est une ADAPTATION d'une œuvre CC BY-SA 4.0
        // (attribution, lien vers la licence, modifications indiquées, partage à l'identique de l'adaptation) ; three.js est MIT.
        { titre: 'Corps des animations du mouvement',
          texte: 'Le modèle anatomique vient de Z-Anatomy (Gauthier Kervyn, https://www.z-anatomy.com), lui-même d’après BodyParts3D (© The Database Center for Life Science, DBCLS). Licence Creative Commons Attribution - Partage dans les mêmes conditions 4.0 International (CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/deed.fr). Modifications faites pour TrainBase : muscles regroupés par groupe musculaire, maillage simplifié et compressé, squelette ajouté pour l’articuler, poses calculées image par image. Ce modèle modifié (le fichier mouvements/corps-glb.json servi par l’app) est partagé sous la même licence, CC BY-SA 4.0. Les images du widget Android (dossier widget) sont des rendus de ce modèle : même licence.' },
        // 25/12/2026 — les montagnes de la randonnée du film (`v2/annee/sommet-*.webp`, `v2-atelier/outils/sommets/`) : leurs sources demandent à être citées.
        { titre: 'Relief des montagnes du film',
          texte: 'Les montagnes sont calculées d’après les Terrain Tiles de Mapzen (https://registry.opendata.aws/terrain-tiles/), où leur relief vient de : SRTM et GMTED2010, avec l’aimable autorisation du U.S. Geological Survey ; ETOPO1, U.S. National Oceanic and Atmospheric Administration ; EU-DEM, produit avec des données et informations Copernicus financées par l’Union européenne. Les pentes, la neige et les couleurs sont interprétées.' },
        { titre: 'three.js',
          texte: 'L’affichage 3D utilise three.js (r128 et r160) et son GLTFLoader (licence MIT, © 2010-2023 three.js authors, https://threejs.org). Texte de la licence ci-dessous.' },
        { titre: 'Les 10 règles d’or du cœur et du sport',
          texte: 'La phrase d’alerte de la Forme (douleur dans la poitrine, essoufflement, palpitations, malaise, à l’effort ou juste après) s’appuie sur les « 10 règles d’or » du Club des Cardiologues du Sport (règles 1 à 3). Les règles : https://www.clubcardiosport.com/10-regles-or' },
        { titre: 'Licence MIT (three.js)', texte: LICENCE_THREE }
      ] }
    ];
  }

  // 18/12/2026 — les pages qui n'existent QUE sur le web : la suppression du compte (exigée par le Play Store : une adresse
  // web, sans réinstaller l'app). Dans l'app, ce geste a déjà son bouton (`SUPPRIMER`) : la page n'entre donc pas dans
  // `pages()` (Profil › À propos). Le contact n'y est pas recopié : elle renvoie aux mentions légales, où vit `CONTACT`.
  function pagesDuWebSeulement() {
    return [{ cle: 'suppression', titre: 'Supprimer ton compte', blocs: suppressionDuCompte() }];
  }

  function page(cle) {
    var l = pages().concat(pagesDuWebSeulement());
    for (var i = 0; i < l.length; i++) if (l[i].cle === cle) return l[i];
    return null;
  }

  var api = { pages: pages, pagesDuWebSeulement: pagesDuWebSeulement, page: page, morceaux: morceaux, contactAffichable: contactAffichable, A_COMPLETER: A_COMPLETER,
              CONTACT: CONTACT, GARMIN_OUVERT: GARMIN_OUVERT, SANTE: SANTE, LICENCE_SILHOUETTES: LICENCE_SILHOUETTES,
              LICENCE_THREE: LICENCE_THREE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THMentions = api;
})(typeof self !== 'undefined' ? self : globalThis);
