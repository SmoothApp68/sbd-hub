'use strict';
// Les fonctions d'app.js jouées seules : cette fenêtre a la main, et aucun programme n'est resté en route (30/12/2026). Un test qui joue
// autre chose pose la sienne : rien n'est écrasé.
const DEFAUTS = { demanderLaMain: () => false, ecritureSansLaMain: () => false, creationAFinir: () => null, garderLaCreation: async () => {},
  oublierLaCreation: async () => {}, creationGardee: null };
module.exports = function mainLibre(ctx) {
  Object.keys(DEFAUTS).forEach((k) => { if (!(k in ctx)) ctx[k] = DEFAUTS[k]; });
  return ctx;
};
