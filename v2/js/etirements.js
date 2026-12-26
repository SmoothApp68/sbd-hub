// « TU T'ÉTIRES » (26/12/2026, v2-atelier/specs/deltas/2026-12-26-tu-t-etires.md ; maquette validée par Aurélien).
//
// Une courte séance d'étirements en images. Module PUR (ni écran, ni réseau, ni horloge) : ce que l'app sait MONTRER, la liste du jour, et où en est le chrono des deux
// côtés. Les zones raides, les durées et la consigne vivent dans le moteur (`Moteur.MOBILITE_ZONES`), jamais ici.
// RÈGLE : le coach ne propose que ce qu'il peut montrer. Un étirement de plus = son image dans `v2/widget/`, sa ligne dans `GUIDE`, sa place dans `ORDRE`.
(function (racine) {
  'use strict';
  function Moteur() { return racine.THMoteur; }

  // Le premier côté est celui de l'IMAGE : la personne se place comme sur le dessin, puis elle change.
  var GUIDE = {
    etirement_mollet_mur: { nom: 'Mollet au mur', consigne: 'Talon arrière au sol, avance le bassin.', cotes: ['Jambe droite derrière', 'Jambe gauche derrière'] },
    etirement_ischios: { nom: 'Arrière de la cuisse', consigne: 'Dos droit, penche-toi en partant des hanches.', cotes: ['Jambe droite devant', 'Jambe gauche devant'] },
    etirement_lateral_tronc: { nom: 'Côté du dos', consigne: 'Un bras levé, penche-toi du côté opposé.', cotes: ['Bras droit levé', 'Bras gauche levé'] },
    etirement_adducteurs: { nom: 'Intérieur de la cuisse', consigne: 'Plie un genou, l’autre jambe reste tendue.', cotes: ['Jambe droite tendue', 'Jambe gauche tendue'] },
    etirement_flechisseurs_hanche: { nom: 'Avant de la hanche', consigne: 'Un genou au sol, serre la fesse, avance le bassin.', cotes: ['Genou gauche au sol', 'Genou droit au sol'] }
  };
  // Debout d'abord, le sol à la fin : on ne se relève pas entre deux étirements.
  var ORDRE = ['etirement_mollet_mur', 'etirement_ischios', 'etirement_lateral_tronc', 'etirement_adducteurs', 'etirement_flechisseurs_hanche'];
  var PASSAGES = 5, PASSAGES_ZONE_RAIDE = 2;                 // conventions de l'app, aucune source : environ 10 minutes
  var PLACE_S = 3, CHANGE_S = 5, INSTALLATION_S = 20;        // se mettre en place, changer de côté, lire et passer au suivant : jamais comptés dans la tenue
  var GEL_MS = 3000;                                         // un trou plus long entre deux tics : le téléphone dormait, ce temps n'a pas été tenu

  function possede(o, c) { return Object.prototype.hasOwnProperty.call(o, c); }
  function montre(slug) { return possede(GUIDE, slug); }
  function guideDe(slug) { return montre(slug) ? Object.assign({ slug: slug }, GUIDE[slug]) : null; }
  function tenueDe(slug) { return Moteur().dureeDeMobilite(slug); }

  // LA LISTE DU JOUR. `o` : { zones (raides, ou `null`), faites ({ zone: minutes de la semaine }), possible (slug → l'exercice existe et la personne ne l'a pas écarté) }.
  // Les étirements d'une zone raide passent deux fois et prennent leur place d'abord ; une zone qui a déjà ses minutes de la semaine repasse avec les autres.
  function composer(o) {
    var M = Moteur(), possibles = ORDRE.filter(function (s) { return !o.possible || o.possible(s); });
    var raides = (o.zones || []).filter(function (z) { return !(Number((o.faites || {})[z]) >= M.MOBILITE_CIBLE_MIN); });
    var raide = function (s) { return raides.indexOf(M.zoneDeMobilite(s)) >= 0; };
    var n = {}, reste = PASSAGES;
    var servir = function (s, voulu) { n[s] = Math.min(voulu, reste); reste -= n[s]; };
    possibles.filter(raide).forEach(function (s) { servir(s, PASSAGES_ZONE_RAIDE); });
    possibles.filter(function (s) { return !raide(s); }).forEach(function (s) { servir(s, 1); });
    return possibles.filter(function (s) { return n[s] > 0; }).map(function (s) { return { slug: s, passages: n[s], raide: raide(s) }; });
  }
  // Les zones raides qu'aucun étirement de l'app ne montre : elles se disent.
  function zonesSansImage(zones) {
    return (zones || []).filter(function (z) { return !ORDRE.some(function (s) { return Moteur().zoneDeMobilite(s) === z; }); });
  }
  function minutesDe(lignes) {
    return Math.round(lignes.reduce(function (t, l) { return t + l.passages * (2 * tenueDe(l.slug) + PLACE_S + CHANGE_S + INSTALLATION_S); }, 0) / 60);
  }
  // La séance, dans la forme d'une routine sans identifiant (`Seance.creer`) : des séries vides, aucun repos à attendre.
  function structure(lignes) {
    return { nom: MOTS.titre, exercices: lignes.map(function (l) {
      var series = [];
      for (var i = 0; i < l.passages; i++) series.push({ type_serie: 'travail', duree_s: tenueDe(l.slug) });
      return { exercise_slug: l.slug, repos_cible_s: 0, note: null, groupe_superset: null, series: series };
    }) };
  }

  // OÙ EN EST LE CHRONO, d'après le temps écoulé : 'place' (3 s), 'tient' (un côté), 'change' (5 s), 'tient' (l'autre), puis 'fini'. `reste` : les secondes à afficher.
  function moment(ecouleMs, slug) {
    var s = Math.max(0, ecouleMs) / 1000, T = tenueDe(slug);
    var etapes = [['place', 0, PLACE_S], ['tient', 0, T], ['change', 1, CHANGE_S], ['tient', 1, T]];
    for (var i = 0; i < etapes.length; i++) {
      if (s < etapes[i][2]) return { etape: etapes[i][0], cote: etapes[i][1], reste: Math.ceil(etapes[i][2] - s), part: etapes[i][0] === 'tient' ? s / T : 0 };
      s -= etapes[i][2];
    }
    return { etape: 'fini', cote: 1, reste: 0, part: 1 };
  }
  // Le départ du chrono, repoussé du temps où l'app dormait : un côté ne se compte jamais sans que la cloche ait pu sonner.
  function departApres(depart, dernierTic, maintenant) {
    var trou = maintenant - dernierTic;
    return trou > GEL_MS ? depart + trou : depart;
  }

  // LES PASSAGES D'UNE SÉANCE, dans l'ordre : [{ id (de la série), slug, fait }]. Une autre séance que celle-ci en a aussi, le bloc « Mobilité » de la fin.
  function passagesDe(seance) {
    var l = [];
    ((seance && seance.exercices) || []).forEach(function (e) {
      if (montre(e.exercise_slug)) e.series.forEach(function (q) { l.push({ id: q.id, slug: e.exercise_slug, fait: !!q.validee_a }); });
    });
    return l;
  }
  // Le suivant : le premier pas fait et pas passé après `id`, sinon le premier depuis le début.
  function suivant(passages, id, passes) {
    var libre = function (p) { return !p.fait && !passes[p.id] && p.id !== id; };
    var rang = passages.map(function (p) { return p.id; }).indexOf(id);
    return passages.slice(rang + 1).filter(libre)[0] || passages.filter(libre)[0] || null;
  }

  var MOTS = {
    titre: 'Étirements', porte: 'Tu t’étires, environ ', sousPorte: ' en images, surtout les jambes.',
    quand: 'Mieux quand tu as chaud : après ta séance, ou après 5 à 10 min de marche.',
    sansImage: 'Pas encore d’étirement en image pour : ', demande: 'Tu as une zone raide ?', raides: 'Mes zones raides : ',
    lancer: 'Lancer les deux côtés', change: 'CHANGE DE CÔTÉ', place: 'En place', dernier: 'C’est le dernier.', encore: 'encore une fois', rien: 'Aucun étirement tenu. Rien n’est noté.',
    note: 'Noté dans ton historique.'
  };
  function dose(slug, n) { return (n > 1 ? n + ' × ' : '') + tenueDe(slug) + ' s de chaque côté'; }

  var api = { ORDRE: ORDRE, MOTS: MOTS, montre: montre, guideDe: guideDe, composer: composer, zonesSansImage: zonesSansImage, minutesDe: minutesDe, structure: structure,
    moment: moment, departApres: departApres, passagesDe: passagesDe, suivant: suivant, dose: dose };
  racine.THEtirements = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
