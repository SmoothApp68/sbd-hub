// AUTRE SALLE, AUTRES MACHINES (31/12/2026, v2-atelier/specs/deltas/2026-12-31-autre-machine.md, maquette validée par Aurélien).
//
// Module PUR : quelles machines ont changé aujourd'hui, et quand le demander. La marque elle-même (`sets.autre_machine`) se pose par `Seance.marquerAutreMachine` et se lit par
// `Modele.estAutreMachine` / `Seance.occurrenceAutreMachine`.
//   · `possible(seance, catalogue)` : la séance a-t-elle une machine, une poulie ou une barre guidée ? Une barre et des haltères pèsent pareil partout ;
//   · `liste`, `poser`, `retirer` : la liste cochée, ce que « Valider » en fait, et « C'est ma machine » ;
//   · `suivre` : une machine ajoutée ensuite suit la liste validée ;
//   · `question` : la seule question de fin de séance, ou `null`.
// Une charge n'est jamais convertie d'une machine à l'autre, et une machine de passage n'a pas d'identité.
(function (racine) {
  'use strict';

  function Seance() { return racine.THSeance; }
  function Modele() { return racine.THModele; }
  function Salles() { return racine.THSalles; }

  var MATERIELS = ['machine', 'poulie', 'machine_smith'];
  var SEANCES_POUR_UNE_HABITUDE = 3;   // la salle d'habitude : la plus fréquente, dès 3 séances (convention, la règle d'avant de « autre salle »)
  var OUI_DE_SUITE = 4;                // 4 « Oui » de suite dans une salle : est-ce la nouvelle ? (convention, maquette validée)
  var SORTES = { machines: 'machines', nouvelle: 'nouvelle' };

  function ficheDe(catalogue, slug) { return catalogue && Object.prototype.hasOwnProperty.call(catalogue, slug) ? catalogue[slug] : null; }
  function seCharge(fiche) { return Modele().gabaritDe(fiche).mesure === 'charge_reps'; }
  function concerne(fiche) { return !!fiche && MATERIELS.indexOf(fiche.equipement) >= 0 && seCharge(fiche); }
  // Un exercice personnel dont le matériel n'est pas dit : listé, jamais coché d'office. On ne devine pas.
  function incertain(fiche) { return !!fiche && !fiche.equipement && Modele().estPersonnel(fiche) && seCharge(fiche); }

  function slugsDe(seance) {
    return ((seance && seance.exercices) || []).map(function (x) { return x && x.exercise_slug; }).filter(function (s, i, t) { return s && t.indexOf(s) === i; });
  }
  function marquee(seance, slug) { return (seance.exercices || []).some(function (x) { return x && x.exercise_slug === slug && Seance().occurrenceAutreMachine(x); }); }
  function uneMarquee(seance) { return ((seance && seance.exercices) || []).some(Seance().occurrenceAutreMachine); }
  function possible(seance, catalogue) { return slugsDe(seance).some(function (s) { return concerne(ficheDe(catalogue, s)); }); }

  function gestesDe(seance) { return Array.isArray(seance && seance.gestes) ? seance.gestes : []; }
  function dernierGeste(seance, noms) { return gestesDe(seance).filter(function (g) { return g && noms.indexOf(g.geste) >= 0; }).pop() || null; }
  function laListeValidee(seance) { return dernierGeste(seance, ['autres_machines']); }

  // `[{ slug, coche }]`, dans l'ordre de la séance. La première fois, tout est coché ; ensuite, ce qui est marqué.
  function liste(seance, catalogue) {
    var deja = !!laListeValidee(seance) || uneMarquee(seance);
    return slugsDe(seance).filter(function (s) { var f = ficheDe(catalogue, s); return concerne(f) || incertain(f); }).map(function (s) {
      var f = ficheDe(catalogue, s);
      return { slug: s, coche: deja ? marquee(seance, s) : concerne(f) };
    });
  }
  function marquer(seance, slug, oui) {
    return (seance.exercices || []).reduce(function (s, x, i) { return x && x.exercise_slug === slug ? Seance().marquerAutreMachine(s, i, oui) : s; }, seance);
  }
  // `coches` : les slugs cochés. Une machine ajoutée ensuite suit quand la plupart sont cochées.
  function poser(seance, coches, catalogue) {
    var l = liste(seance, catalogue), oui = l.filter(function (x) { return coches.indexOf(x.slug) >= 0; });
    var s = l.reduce(function (acc, x) { return marquer(acc, x.slug, oui.indexOf(x) >= 0); }, seance);
    return Seance().noterGeste(s, { geste: 'autres_machines', suivent: oui.length * 2 > l.length, sauf: l.filter(function (x) { return oui.indexOf(x) < 0; }).map(function (x) { return x.slug; }) });
  }
  // « C'est ma machine » : cet exercice revient sur ses charges habituelles.
  function retirer(seance, slug) {
    var s = marquer(seance, slug, false), avant = laListeValidee(seance), sauf = (avant && avant.sauf) || [];
    return Seance().noterGeste(s, { geste: 'autres_machines', suivent: !!avant && avant.suivent === true && uneMarquee(s), sauf: sauf.indexOf(slug) >= 0 ? sauf : sauf.concat([slug]) });
  }
  // Une machine arrivée après la liste (ajout, remplaçant) la suit. La même séance quand il n'y a rien à faire.
  function suivre(seance, catalogue) {
    var g = laListeValidee(seance);
    if (!g || g.suivent !== true) return seance;
    return slugsDe(seance).reduce(function (s, slug) {
      return (g.sauf || []).indexOf(slug) >= 0 || !concerne(ficheDe(catalogue, slug)) || marquee(s, slug) ? s : marquer(s, slug, true);
    }, seance);
  }

  // ── LA QUESTION DE FIN ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  var REPONSES = ['memes_machines', 'salle_de_passage', 'nouvelle_salle'];
  function reponseDe(seance) { return dernierGeste(seance, REPONSES); }
  // La salle d'habitude : la dernière dite « ma nouvelle salle », sinon la plus fréquente. Une nouvelle salle remise en cause par ses séances d'après cède sa place.
  function salleHabituelle(seances, sallesPerso, saufId) {
    var id = function (t) { return Salles().identite(t, sallesPerso); }, dite = null, n = {};
    var autres = (seances || []).filter(function (s) { return s && s.id !== saufId; });
    autres.forEach(function (s) {
      var g = dernierGeste(s, ['nouvelle_salle']);
      if (g && (!dite || String(s.debut) > dite.debut)) dite = { debut: String(s.debut), id: id(g.salle) };
    });
    autres.forEach(function (s) { var t = dite && String(s.debut) < dite.debut ? null : id(s.salle); if (t) n[t] = (n[t] || 0) + 1; });
    var gagne = dite ? dite.id : null;
    Object.keys(n).forEach(function (k) { if (n[k] >= SEANCES_POUR_UNE_HABITUDE && (gagne === null || n[k] > (n[gagne] || 0))) gagne = k; });
    return gagne;
  }
  // `o` : `{ seance, seances, seriesDe, salle (le texte de l'écran de fin), sallesPerso, catalogue }`. Rend `null`, ou `{ sorte: 'machines' }`, ou
  // `{ sorte: 'nouvelle', seances: [ids à reprendre] }`. Répondue aujourd'hui, elle ne se repose pas.
  function question(o) {
    var s = o.seance, ici = Salles().identite(o.salle, o.sallesPerso);
    if (!s || !ici || reponseDe(s)) return null;
    if (!(s.exercices || []).some(function (x) { return x && concerne(ficheDe(o.catalogue, x.exercise_slug)) && (x.series || []).some(Seance().partEnBase); })) return null;
    var habituelle = salleHabituelle(o.seances, o.sallesPerso, s.id);
    if (!habituelle || habituelle === ici) return null;
    var dites = {};
    (o.seances || []).forEach(function (x) { var g = x && x.id !== s.id ? reponseDe(x) : null; if (g && Salles().identite(g.salle, o.sallesPerso) === ici) dites[g.geste] = true; });
    if (dites.memes_machines) return null;
    var surMachine = function (x) { return o.seriesDe(x.id).some(function (q) { return concerne(ficheDe(o.catalogue, q.exercise_slug)); }); };
    var marques = function (x) { return o.seriesDe(x.id).some(Modele().estAutreMachine); };
    var la = (o.seances || []).filter(function (x) { return x && x.id !== s.id && Salles().identite(x.salle, o.sallesPerso) === ici; })
      .sort(function (a, b) { return String(b.debut) < String(a.debut) ? -1 : 1; });
    var suite = la.filter(surMachine).slice(0, OUI_DE_SUITE);
    if (!dites.salle_de_passage && suite.length === OUI_DE_SUITE && suite.every(marques)) {
      return { sorte: SORTES.nouvelle, seances: la.filter(marques).map(function (x) { return x.id; }) };
    }
    return uneMarquee(s) ? null : { sorte: SORTES.machines };
  }
  // « C'est ta nouvelle salle ? » « Oui » : la séance redevient ordinaire. La même pour celle du jour et pour les séances reprises.
  // La liste validée ne se suit plus : sans cela, `suivre` remettrait la marque au geste d'après.
  function redevenirSiennes(seance) {
    var g = laListeValidee(seance), s = slugsDe(seance).reduce(function (acc, slug) { return marquer(acc, slug, false); }, seance);
    return g && g.suivent === true ? Seance().noterGeste(s, { geste: 'autres_machines', suivent: false, sauf: g.sauf || [] }) : s;
  }

  // « Annuler » : ces séries-là (`{ id: true }`) reprennent leur marque.
  function remettre(seance, series) {
    return slugsDe(seance).reduce(function (s, slug) {
      return (seance.exercices || []).some(function (x) { return x.exercise_slug === slug && (x.series || []).some(function (q) { return series[q.id] === true; }); }) ? marquer(s, slug, true) : s;
    }, seance);
  }

  var TEXTES = {
    entree: 'Autre salle, autres machines', entreeSous: 'Mes charges habituelles ne bougeront pas',
    titre: 'Quelles machines changent ?', valider: 'Valider', annuler: 'Annuler',
    marque: 'Autre machine aujourd’hui', retour: 'C’est ma machine',
    machines: { titre: 'C’étaient d’autres machines ?', sous: 'Si oui, tes charges habituelles ne bougent pas.', oui: 'Oui', non: 'Non, les mêmes' },
    nouvelle: { titre: 'C’est ta nouvelle salle ?', sous: 'Tes anciens records restent. Je repars de tes séances récentes.', oui: 'Oui, repars de ces machines', non: 'Non, de passage' },
    faites: { autres_machines: 'Autres machines : tes charges habituelles ne bougent pas.', memes_machines: 'Mêmes machines : je ne te le redemande plus ici.', nouvelle_salle: 'Ta nouvelle salle : je repars de tes séances récentes.' }
  };
  // « La dernière fois ailleurs : 70 kg × 10, Ma salle de vacances, 28 décembre. » : sa plus lourde série. À la personne de voir si c'est la même machine.
  function derniereAilleurs(prec) {
    var t = ((prec && prec.series) || []).filter(function (x) { return Modele().estTravail(x) && x.charge_kg !== null && x.charge_kg !== undefined && x.reps > 0; });
    if (!t.length) return null;
    var haut = t.reduce(function (a, b) { return Number(b.charge_kg) > Number(a.charge_kg) || (Number(b.charge_kg) === Number(a.charge_kg) && b.reps > a.reps) ? b : a; });
    return 'La dernière fois ailleurs : ' + [Modele().chargeFois(haut.charge_kg, haut.reps), prec.seance.salle, Modele().jourDit(new Date(prec.seance.debut), { mois: 'long', annee: new Date().getFullYear() })].filter(Boolean).join(', ') + '.';
  }
  function etiquette(salle) { return 'Autre machine' + (salle ? ' · ' + salle : ''); }

  var API = { possible: possible, concerne: concerne, liste: liste, poser: poser, retirer: retirer, suivre: suivre, question: question, reponseDe: reponseDe, salleHabituelle: salleHabituelle,
    redevenirSiennes: redevenirSiennes, remettre: remettre, uneMarquee: uneMarquee, SORTES: SORTES, TEXTES: TEXTES, etiquette: etiquette, derniereAilleurs: derniereAilleurs };
  racine.THAutreMachine = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
