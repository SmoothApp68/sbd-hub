'use strict';
// recettes/textes.js — les textes d'un exercice (nom, sous-titre, consignes, effacer, vues) se lisent dans le JSON de l'app,
// une seule source : la fabrique refait le MOUVEMENT, pas les mots (relus et validés ailleurs, leçon 6).
const { importerFichier } = require('../importer.js');

function textes(cle) {
  const m = importerFichier(cle).meta, o = { cle, nom: m.nom, effacer: m.effacer, sousTitre: m.sousTitre, points: m.points };
  ['vues', 'vueInitiale', 'hauteurVue'].forEach((k) => { if (m[k] !== undefined) o[k] = m[k]; });
  return o;
}

module.exports = { textes };
