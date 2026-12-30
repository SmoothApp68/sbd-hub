// ECRAN-SAISIE §7 quindecies.13 (11/12/2026) — pour les bacs qui extraient `rendreCatalogue` d'app.js : la recherche
// passe désormais par les regroupements (`Routines.chercherParRegroupement`, `Rendu.rendreRegroupementsExo`). Ce petit
// branchement charge les fonctions et les variables du regroupement dans le bac, et donne au faux `Rendu` une
// `rendreRegroupementsExo` qui rend à plat ce que l'écran montre comme exercices (une ligne seule, ou les exercices
// dépliés d'un regroupement), par la `rendreResultatsExo` du bac : ses attentes d'avant se lisent toujours.
const FONCTIONS_REGROUPEMENT = ['ligneDeRegroupement', 'rendreFicheDuRegroupement', 'libelleDePuce', 'puceDe',
  'materielsDe', 'sousDuRegroupement'];

function brancherRegroupements(ctx, vm, extraire) {
  vm.runInContext('var regroupementOuvert = null; var ficheEnEntier = false; var VARIANTES_AVANT_TOUTES = 4;', ctx);
  // 26/12/2026 — la petite image du geste a ses propres tests (`v2-voir-le-geste.test.js`) : ici la liste se lit sans elle.
  vm.runInContext('function voirDuCatalogue() { return null; }', ctx);
  // 30/12/2026 — « Mon exercice » a ses propres tests (`v2-mon-exercice.test.js`) : ici la recherche se lit sans lui.
  vm.runInContext('var monExo = null; function quitterMonExo() {} function reculerDansMonExo() {} function ouvrirMonExo() {} function exercicesDuCatalogue() { return local.exercices; }', ctx);
  FONCTIONS_REGROUPEMENT.forEach((n) => vm.runInContext(extraire(n), ctx));
  if (!ctx.Modele) ctx.Modele = global.THModele;
  if (!ctx.descriptionExo) vm.runInContext(extraire('descriptionExo'), ctx);
  const R = ctx.Rendu;
  R.rendreLienMonExercice = function () {};
  R.rendrePeutEtre = function (c, v) { return R.rendreResultatsExo(c, v.exercices, v.surChoix, v.ecartes, v.decrire, v.mentions); };
  R.rendreRegroupementsExo = function (c, v) {
    const exos = [], mentions = {}, sous = {};
    (v.lignes || []).forEach((l) => (l.type === 'seul' ? [l] : (l.deplies || [])).forEach((x) => {
      exos.push(x.exo); mentions[x.exo.slug] = x.mentions || []; sous[x.exo.slug] = x.sous || '';
    }));
    ctx.__regroupements = v.lignes;
    return R.rendreResultatsExo(c, exos, v.surChoix, v.ecartes, (e) => sous[e.slug], (e) => mentions[e.slug]);
  };
}

module.exports = { brancherRegroupements, FONCTIONS_REGROUPEMENT };
