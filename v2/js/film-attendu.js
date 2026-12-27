// « TON FILM ARRIVE » (27/12/2026, v2-atelier/specs/deltas/2026-12-27-importer-avant-le-film.md ; maquette validée par Aurélien).
//
// Module PUR : la carte de l'accueil des derniers jours de l'année. Elle fait d'abord importer les séances notées ailleurs, puis propose de prévenir quand le film est prêt.
//   · `anneeAttendue(jour)`   : l'année du film attendu, ou `null` hors de la fenêtre ;
//   · `carte(entree)`         : ce que la carte dit aujourd'hui, ou `null` ;
//   · `avec(cartes, an, x)`   : les réponses avec `x` en plus (`non`, `prevenir`, `importe` : le jour du geste) ;
//   · `apresImport(...)`      : les réponses après un import, ou `null` s'il n'a rien mis dans cette année ;
//   · `typesDuFilmSeul(...)`  : les notifications d'un compte qui n'en recevait aucune, une fois « Me prévenir » touché.
// `app.js` donne les faits et écrit. La réponse vit dans `cartes_semaine['film:<année>']`.
(function (racine) {
  'use strict';

  // Le nom du type dans la base (`notifs_types`, v2_203). Absent des réglages lus (migration pas encore passée) : « Me prévenir » n'apparaît pas.
  var TYPE = 'film';
  // Le premier jour où la carte se montre. Une convention : assez tôt pour importer, assez court pour ne pas tenir la place des autres cartes.
  var DES = '12-26';

  function objet(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function cle(an) { return 'film:' + an; }
  function reponse(cartes, an) { return objet(objet(cartes)[cle(an)]); }
  function anneeAttendue(jour) { return String(jour).slice(5) >= DES ? Number(String(jour).slice(0, 4)) : null; }

  function avec(cartes, an, x) {
    var out = Object.assign({}, objet(cartes));
    out[cle(an)] = Object.assign({}, reponse(cartes, an), x);
    return out;
  }
  // `jours` : ceux des séances qui viennent d'entrer. Un vieux carnet importé ne met rien dans le film de cette année.
  function apresImport(cartes, jours, jour) {
    var an = anneeAttendue(jour);
    if (an === null || !jours.some(function (j) { return Number(String(j).slice(0, 4)) === an; })) return null;
    return avec(cartes, an, { importe: jour });
  }

  var MOTS = {
    arrive: 'Ton film arrive le 1er janvier. Des séances sur Hevy ou Strong\u00a0? Importe-les avant.',
    trou: 'Sans elles, ton film aura un trou. Une autre appli\u00a0? Passe par Profil, «\u00a0Écrire à l\u2019équipe\u00a0».',
    dejaImporte: 'Tu as déjà importé des séances. S\u2019il y en a eu d\u2019autres depuis, importe-les\u00a0: aucune ne compte deux fois.',
    importe: 'Tes séances sont dans ton film. Je te préviens quand il est prêt\u00a0?',
    uneSeule: 'Une seule notification, le 1er janvier.',
    encore: 'Des séances ailleurs\u00a0? Tu peux encore les importer.',
    notePrevenir: 'Noté. Je te préviens le 1er janvier.',
    noteNon: 'Noté.',
    bloquees: 'Ton téléphone bloque les notifications de TrainBase. Ton film t\u2019attend ici le 1er janvier.'
  };

  // `entree` : `{ an, cartes, dejaImporte: des séances importées avant cette carte, peutPrevenir: ce téléphone peut les allumer, et elles ne le sont pas }`.
  function carte(entree) {
    var r = reponse(entree.cartes, entree.an), prevenir = entree.peutPrevenir && !r.prevenir;
    if (r.non || (r.importe && !prevenir)) return null;
    var importer = { type: 'film:importer', libelle: 'Importer' };
    var propositions = r.importe ? [{ type: 'film:prevenir', libelle: 'Me prévenir' }]
      : prevenir ? [importer, { type: 'film:prevenir', libelle: 'Me prévenir quand il est prêt' }] : [importer];
    return {
      id: String(entree.an),
      accueil: {
        tete: 'Le coach te dit', detail: [], autres: 0,
        fait: r.importe ? MOTS.importe : r.prevenir ? MOTS.encore : MOTS.arrive,
        precision: r.importe ? MOTS.uneSeule : r.prevenir ? null : entree.dejaImporte ? MOTS.dejaImporte : MOTS.trou,
        carte: { cle: cle(entree.an), libelleRefus: 'Non', neutres: propositions.length > 1, propositions: propositions }
      }
    };
  }

  // `types` : ceux que la base rend (`[{ type, actif }]`). Aucun appareil ne recevait rien : le film s'allume seul, jamais les réactions avec lui.
  // Un autre appareil en recevait déjà : ses réglages valent pour le compte, seul le film s'ajoute.
  function typesDuFilmSeul(types, autreAppareil) {
    var out = {};
    types.forEach(function (t) { if (t.type === TYPE || !autreAppareil) out[t.type] = t.type === TYPE; });
    return out;
  }
  function typesDAvant(types) {
    var out = {};
    types.forEach(function (t) { out[t.type] = !!t.actif; });
    return out;
  }

  var api = { TYPE: TYPE, DES: DES, MOTS: MOTS, cle: cle, anneeAttendue: anneeAttendue, avec: avec, apresImport: apresImport, carte: carte, typesDuFilmSeul: typesDuFilmSeul, typesDAvant: typesDAvant };
  racine.THFilmAttendu = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
