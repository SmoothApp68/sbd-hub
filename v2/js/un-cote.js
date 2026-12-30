// UN CÔTÉ APRÈS L'AUTRE (30/12/2026, v2-atelier/specs/deltas/2026-12-30-exercices-a-un-bras.md, décision et maquette d'Aurélien).
//
// Module PUR : comment la PERSONNE note un exercice à un bras ou à une jambe. La liste des exercices, les aides et la seule division par deux sont dans `modele.js`.
//   · `completer(exo, reglage, carte, seances)` : le réglage d'un exercice, avec `cote` ('double' | 'seul'), ou tel quel quand on ne sait pas ;
//   · `question(...)` : la seule question sur les anciennes séances, avec une vraie série à elle ; `repondre`, `poserUnExercice` : ce que la carte devient ;
//   · `oubli(...)` : la série tapée ressemble-t-elle à un seul côté, alors que l'exercice se note pour les deux ?
// Rien n'est jamais réécrit dans une série passée : la réponse change la LECTURE des séances à venir.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }

  var CARTE = 'un_cote';
  // Le lendemain de la mise en ligne (30/12/2026). L'app écrit désormais « les deux bras » sous la case : ce qui est noté AVANT peut avoir été compté d'un seul côté, ce qui vient APRÈS ne le peut plus.
  var DEPUIS = '2026-12-31';
  var DEUX = 'deux', UN = 'un', PERIODE = 'periode', SANS = 'sans', REPONSES = [DEUX, UN, PERIODE, SANS];
  var DOUBLE = 'double', SEUL = 'seul', JOUR = /^\d{4}-\d{2}-\d{2}$/;

  // `cartes_semaine.un_cote` : `{ r, avant, le, exos: { slug: 'double' | 'seul' } }`. `r` : sa réponse pour toutes ses anciennes séances (`avant` : depuis quel jour elle
  // note les deux) ; `exos` : ce qu'elle a dit d'UN exercice, qui passe devant. `null` : rien de lisible.
  function reponse(cartes) {
    var c = possede(cartes, CARTE) ? cartes[CARTE] : null;
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { r: null, avant: null, exos: {} };
    var r = REPONSES.indexOf(c.r) >= 0 ? c.r : null, avant = JOUR.test(c.avant) ? c.avant : null, exos = {};
    if (r === PERIODE && !avant) r = null;
    Object.keys(c.exos && typeof c.exos === 'object' ? c.exos : {}).forEach(function (s) { if (c.exos[s] === DOUBLE || c.exos[s] === SEUL) exos[s] = c.exos[s]; });
    return { r: r, avant: avant, exos: exos };
  }

  // La question se pose-t-elle ailleurs ? Aux haltères la paire est déjà la règle, et une réponse sur les câbles vaut la sienne (`Modele.noteDUnCote`).
  function aCompleter(exo) { return !!Modele().coteDeLExercice(exo) && exo.equipement !== 'haltere' && Modele().gabaritDe(exo).mesure === 'charge_reps'; }
  function jourDe(g) { return String((g && (g.seance ? g.seance.debut : g.debut)) || '').slice(0, 10); }
  function aDesKilos(x) { return !!x && Modele().estTravail(x) && Modele().nombreFini(x.charge_kg) > 0; }
  // Les séances de l'exercice qui ont pu être comptées d'un seul côté, ou autrement.
  function anciennes(seances) { return (seances || []).filter(function (g) { return jourDe(g) < DEPUIS && (g.series || []).some(aDesKilos); }); }

  function coteDe(exo, reglage, carte, seances) {
    var c = carte;
    if (possede(c.exos, exo.slug)) return c.exos[exo.slug];
    if (reglage && (reglage.cables === 1 || reglage.cables === 2)) return Modele().noteDUnCote(exo, reglage);
    if (c.r === UN) return SEUL;                                       // sa façon de noter vaut aussi pour un exercice qu'elle n'a jamais fait
    if (c.r === DEUX || c.r === PERIODE) return DOUBLE;                // « J'ai changé en route » : elle note les deux aujourd'hui, même un exercice pas refait depuis
    return anciennes(seances()).length ? null : DOUBLE;
  }
  // `seances` : une fonction (les séances de l'exercice ne se lisent que s'il le faut).
  function completer(exo, reglage, cartes, seances) {
    if (!aCompleter(exo)) return reglage;
    var c = reponse(cartes), cote = coteDe(exo, reglage, c, seances);
    return cote === null ? reglage : Object.assign({}, reglage, { cote: cote, coteDit: possede(c.exos, exo.slug) });
  }

  // Les séances que le moteur peut comparer entre elles : toutes, sauf pour qui a changé de façon de noter (celles d'avant sont dans l'autre unité ; les doubler inventerait
  // des reps, beaucoup notaient alors celles des deux bras). Aucune depuis la date : aucune à lire, le moteur cherche la charge comme pour un exercice neuf.
  function dansLUnite(exo, cartes, seances) {
    if (!exo || !aCompleter(exo)) return seances;
    var c = reponse(cartes);
    return c.r === PERIODE && c.exos[exo.slug] !== SEUL ? seances.filter(function (g) { return jourDe(g) >= c.avant; }) : seances;
  }

  // La série à montrer : la plus lourde de sa dernière séance.
  function serieAMontrer(seances) {
    var g = anciennes(seances).reduce(function (a, b) { return a && a.seance.debut >= b.seance.debut ? a : b; }, null);
    if (!g) return null;
    var x = g.series.filter(aDesKilos).reduce(function (a, b) { return a && Number(a.charge_kg) >= Number(b.charge_kg) ? a : b; }, null);
    return { charge: Number(x.charge_kg), reps: Number(x.reps), jour: jourDe(g) };
  }
  // LA QUESTION, posée sur un exercice de la séance dont on ne sait pas comment il est noté ; `null` : on le sait, ou elle a passé. `n` : ses exercices concernés.
  // `etape` : 'date' après « J'ai changé en route » ; `date` : le jour proposé (`THImportHevy.dateDuDoublement`), ou `null`.
  function question(exo, reglage, cartes, seances, n, etape, date) {
    if (!aCompleter(exo) || reponse(cartes).r !== null || Modele().noteDUnCote(exo, reglage) !== null) return null;
    var s = serieAMontrer(seances), jambe = Modele().coteDeLExercice(exo) === 'jambe';
    if (!s) return null;
    if (etape === 'date') return { etape: 'date', texte: 'Depuis quand tu notes les deux ensemble\u00a0?', date: date || '', oui: 'Valider', non: 'Retour' };
    return { etape: 'choix',
      texte: Modele().kgTexte(s.charge) + '\u00a0×\u00a0' + Modele().nombreTexte(s.reps) + '\u00a0: ' + (jambe ? 'une jambe, ou les deux\u00a0?' : 'un bras, ou les deux\u00a0?'),
      detail: 'Ta série du ' + Modele().jourCourt(s.jour).replace(/\.$/, '') + '. ' + (n > 1 ? 'Ta réponse vaut pour tes ' + Modele().nombreTexte(n) + ' exercices faits un côté après l’autre. ' : '') + 'Tes anciennes séances ne changent pas.',
      gestes: [{ cle: DEUX, texte: jambe ? 'Les deux jambes' : 'Les deux bras' }, { cle: UN, texte: jambe ? 'Une seule jambe' : 'Un seul bras' }, { cle: PERIODE, texte: 'J’ai changé en route' }, { cle: SANS, texte: 'Passer' }] };
  }

  // Une COPIE de `cartes_semaine`, avec la réponse. `null` : une date illisible, rien ne s'écrit.
  function repondre(cartes, r, jour, avant) {
    if (REPONSES.indexOf(r) < 0 || (r === PERIODE && !JOUR.test(avant))) return null;
    var c = {}, out = Object.assign({}, cartes);
    c[CARTE] = { r: r, le: jour, exos: reponse(cartes).exos };
    if (r === PERIODE) c[CARTE].avant = avant;
    return Object.assign(out, c);
  }
  // « Ton matériel » : ce qu'elle dit d'un seul exercice ; `cote` nul l'efface.
  function poserUnExercice(cartes, slug, cote, jour) {
    var lu = reponse(cartes), c = { r: lu.r, le: jour, exos: Object.assign({}, lu.exos) }, out = Object.assign({}, cartes);
    if (lu.avant) c.avant = lu.avant;
    if (cote === DOUBLE || cote === SEUL) c.exos[slug] = cote; else delete c.exos[slug];
    out[CARTE] = c;
    return out;
  }

  // L'OUBLI DE DOUBLER : la charge tapée est la moitié de celle demandée, à un cran près, ET les reps sont celles demandées, à peu près (32 kg × 25 n'est pas un oubli, c'est
  // une série longue). Ni une chauffe, ni une dégressive, ni une série plus légère. `x` : { cote, charge, reps, type, demandee, repsDemandees, pas, dejaNotee }.
  // `dejaNotee` : cette charge est déjà validée dans la séance, elle a donc répondu.
  var REPS_PROCHES = 3;
  function oubli(x) {
    var c = Modele().nombreFini(x.charge), d = Modele().nombreFini(x.demandee), reps = Modele().nombreFini(x.reps), visees = Modele().nombreFini(x.repsDemandees);
    if (!x.cote || x.dejaNotee === true || !(c > 0) || !(d > 0) || reps === null || visees === null) return null;
    if (x.type !== 'travail' && x.type !== 'echec') return null;
    if (Math.abs(2 * c - d) > (x.pas || 0) + 1e-9 || Math.abs(reps - visees) > REPS_PROCHES || c >= d - 1e-9) return null;
    return { charge: c, double: 2 * c };
  }

  var api = { CARTE: CARTE, DEPUIS: DEPUIS, DEUX: DEUX, UN: UN, PERIODE: PERIODE, SANS: SANS, reponse: reponse, aCompleter: aCompleter, completer: completer, dansLUnite: dansLUnite,
              question: question, repondre: repondre, poserUnExercice: poserUnExercice, oubli: oubli };
  racine.THUnCote = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
