// « Écrire à l'équipe » (18/12/2026, maquette validée par Aurélien, plan de la bêta § 6) : le canal UNIQUE des retours des testeurs,
// dans l'app (ni mail, ni Discord). Module PUR : les catégories, les phrases, la validation, le brouillon gardé sur l'appareil et le
// plafond du jour. Il n'écrit rien en base (`Donnees.ajouterRetourTesteur`, appelé par `app.js`) et ne touche ni au DOM ni au réseau.
//
// Ne se confond pas avec « Signaler » du social (une personne ou un contenu, `social.js`) : la feuille le dit.
// Le texte n'est PAS nettoyé : c'est la parole de la personne ; la feuille lui demande seulement de ne pas écrire d'information de santé.
(function (racine) {
  'use strict';

  var CLE_BROUILLON = 'th-v2-retour';        // effacée à « Quitter » (clé `th-v2…` hors CLES_DE_L_APPAREIL : un retour n'est pas à l'appareil)
  var CLE_ENVOIS = 'th-v2-retours-envois';
  var LONGUEUR_MAX = 2000;                   // la contrainte de la table `retours_testeurs`
  var PAR_JOUR = 10;                         // le plafond de la base (au-delà elle ignore la ligne sans erreur : on le dit avant)
  var JOUR_MS = 24 * 3600 * 1000;

  var CATEGORIES = [
    { cle: 'bug', libelle: 'Un bug' },
    { cle: 'idee', libelle: 'Une idée' },
    { cle: 'question', libelle: 'Une question' },
    { cle: 'autre', libelle: 'Autre' }
  ];

  var PHRASES = {
    titre: 'Écrire à l’équipe',
    sous: 'Bug, idée, question…',
    quoi: 'C’est quoi ?',
    placeholder: 'Dis-nous ce qui s’est passé, avec tes mots.',
    signaler: 'Pour signaler une personne ou un contenu, utilise « Signaler » sur son profil.',
    joint: 'Joint automatiquement : l’écran où tu es et la version de l’app. N’écris pas d’information de santé.',
    envoyer: 'Envoyer',
    fermer: 'Fermer',
    merci: 'Merci, c’est bien reçu.',
    merciSuite: 'On lit chaque retour. Tu peux continuer ta séance.',
    echec: 'Pas parti : ton texte est gardé sur ton téléphone. Réessaie quand le réseau revient.',
    plafond: 'Tu as déjà écrit ' + PAR_JOUR + ' fois aujourd’hui. Ton texte est gardé : réessaie demain.'
  };

  function categorieConnue(cle) {
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].cle === cle) return true;
    return false;
  }

  // La ligne à écrire, ou `null` : une catégorie connue et un texte non vide (coupé aux 2000 caractères de la table).
  function ligne(categorie, texte, ecran, version) {
    var t = typeof texte === 'string' ? texte.trim() : '';
    if (!categorieConnue(categorie) || !t) return null;
    return {
      categorie: categorie,
      texte: t.slice(0, LONGUEUR_MAX),
      ecran: ecran ? String(ecran).slice(0, 120) : null,
      version: version ? String(version).slice(0, 40) : null
    };
  }

  function lire(stockage, cle) {
    try { var v = stockage && stockage.getItem(cle); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function ecrire(stockage, cle, v) {
    try { if (stockage) stockage.setItem(cle, JSON.stringify(v)); } catch (e) { /* stockage plein : le texte reste à l'écran */ }
  }

  // Le brouillon : ce qui est tapé reste sur l'appareil jusqu'à l'envoi réussi (« rien n'est perdu »).
  function lireBrouillon(stockage) {
    var b = lire(stockage, CLE_BROUILLON);
    if (!b || typeof b !== 'object') return { categorie: null, texte: '' };
    return { categorie: categorieConnue(b.categorie) ? b.categorie : null, texte: typeof b.texte === 'string' ? b.texte.slice(0, LONGUEUR_MAX) : '' };
  }
  function ecrireBrouillon(stockage, b) { ecrire(stockage, CLE_BROUILLON, { categorie: b.categorie || null, texte: b.texte || '' }); }
  function effacerBrouillon(stockage) { try { if (stockage) stockage.removeItem(CLE_BROUILLON); } catch (e) { /* rien */ } }

  // Les envois des dernières 24 h sur cet appareil (la base compte sur 24 h glissantes, par personne).
  function envoisRecents(stockage, maintenant) {
    var l = lire(stockage, CLE_ENVOIS);
    if (!Array.isArray(l)) return [];
    return l.filter(function (t) { return typeof t === 'number' && maintenant - t < JOUR_MS; });
  }
  function plafondAtteint(stockage, maintenant) { return envoisRecents(stockage, maintenant).length >= PAR_JOUR; }
  function noterEnvoi(stockage, maintenant) {
    var l = envoisRecents(stockage, maintenant); l.push(maintenant);
    ecrire(stockage, CLE_ENVOIS, l);
  }

  var api = {
    CATEGORIES: CATEGORIES, PHRASES: PHRASES, LONGUEUR_MAX: LONGUEUR_MAX, PAR_JOUR: PAR_JOUR, CLE_BROUILLON: CLE_BROUILLON, CLE_ENVOIS: CLE_ENVOIS,
    ligne: ligne, lireBrouillon: lireBrouillon, ecrireBrouillon: ecrireBrouillon, effacerBrouillon: effacerBrouillon,
    plafondAtteint: plafondAtteint, noterEnvoi: noterEnvoi
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THRetours = api;
})(typeof self !== 'undefined' ? self : globalThis);
