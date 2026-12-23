/** @jest-environment node */
//
// 117 (audit du 16/10/2026, 06 #1) — UNE SÉRIE EFFACÉE SUR UN APPAREIL QUITTE LE CACHE DE L'AUTRE.
//
// LE CONSTAT : la synchronisation des séries est incrémentale (`created_at`, `modifie_a`) : une série SUPPRIMÉE
// ne redescend jamais. Le téléphone B corrige la séance de mardi et retire un 150 × 3 saisi par erreur (son
// `remplacerSeries` le supprime en base) ; le téléphone A le garde à vie — le coach, les records et le volume le
// comptent. Et le compte de contrôle ne réagissait pas : un cache plus GRAND que le serveur passait pour complet.
//
// Ici, DEUX APPAREILS ET UN SERVEUR, en papier : chaque appareil a son cache et sa file, et synchronise comme
// `synchroniser` + `rapprocherSeriesDuServeur` (app.js) — l'incrémental, la purge des orphelines, puis le
// rapprochement par lots, seulement quand le compte dit qu'il y a un surplus.

const Sync = require('../../v2/js/sync.js');
const A = require('../../v2/js/attente.js');

function serveur() {
  return {
    sessions: [], sets: [], lectures: { lots: 0, lignes: 0 },
    seriesDepuis(curseur) {
      return this.sets.filter((s) => !curseur || s.created_at > curseur || (s.modifie_a && s.modifie_a > curseur));
    },
    seriesDesSeances(ids) {
      this.lectures.lots++;
      const l = this.sets.filter((s) => ids.indexOf(s.session_id) >= 0).map((s) => ({ id: s.id, session_id: s.session_id }));
      this.lectures.lignes += l.length;
      return l;
    }
  };
}

function appareil() { return { series: [], seances: [], curseur: null, file: [] }; }

// La synchronisation d'un appareil, dans l'ordre de `synchroniser`. `entre` joue ENTRE les deux lectures (une
// séance montée par un autre appareil pendant le téléchargement) ; `ordre` vaut 'series-d-abord' (21/11/2026) ou
// 'seances-d-abord' (l'ordre d'avant, gardé pour montrer le défaut).
function synchroniser(app, srv, opts) {
  const o = opts || {};
  const compte = srv.sets.length;
  const compteSeances = srv.sessions.length;
  let seances, nouvelles;
  if (o.ordre === 'seances-d-abord') {
    seances = srv.sessions.slice();
    if (o.entre) o.entre();
    nouvelles = srv.seriesDepuis(app.curseur);
  } else {
    nouvelles = srv.seriesDepuis(app.curseur);
    if (o.entre) o.entre();
    seances = srv.sessions.slice();
  }
  const protegees = A.seancesEnAttente(app.file);
  app.seances = Sync.remplacer(seances, { conserver: protegees, existants: app.seances });
  const listeComplete = Sync.verifierCompletude(seances.length, compteSeances).complet;
  let series = Sync.purgerSeriesOrphelines(Sync.fusionner(app.series, nouvelles), app.seances, listeComplete);
  let surplus = Sync.surplusDeSeries(series, seances, protegees, compte);
  if (listeComplete && surplus > 0) {
    for (const lot of Sync.lotsDeRapprochement(seances, 2)) {
      if (surplus <= 0) break;
      const r = Sync.rapprocherSeries(series, srv.seriesDesSeances(lot), lot, protegees);
      series = r.series;
      surplus -= r.retirees.length;
    }
  }
  app.series = series;
  app.curseur = Sync.curseurDe(nouvelles) || app.curseur;
}

const seance = (id, debut) => ({ id, debut, statut: 'terminee' });
const serie = (id, sid, t) => ({ id, session_id: sid, charge_kg: 150, reps: 3, created_at: t, modifie_a: null });
const ids = (l) => l.map((s) => s.id).sort();

function decor() {
  const srv = serveur();
  srv.sessions = [seance('lundi', '2026-10-12T08:00'), seance('mardi', '2026-10-13T08:00'),
    seance('ancienne', '2026-06-01T08:00'), seance('vieille', '2026-05-01T08:00'), seance('tres-vieille', '2026-04-01T08:00')];
  srv.sets = [serie('lu-1', 'lundi', 't1'), serie('ma-1', 'mardi', 't1'), serie('ma-2', 'mardi', 't1'),
    serie('an-1', 'ancienne', 't1'), serie('vi-1', 'vieille', 't1'), serie('tv-1', 'tres-vieille', 't1')];
  return srv;
}

describe('deux appareils, une série effacée', () => {
  test('⚠️ DISCRIMINANT — B retire une série de mardi : elle quitte le cache de A à sa synchronisation suivante', () => {
    const srv = decor();
    const telA = appareil(), telB = appareil();
    synchroniser(telA, srv); synchroniser(telB, srv);
    expect(ids(telA.series)).toEqual(['an-1', 'lu-1', 'ma-1', 'ma-2', 'tv-1', 'vi-1']);

    // B corrige mardi : son `remplacerSeries` supprime ma-2 en base (il la connaît).
    srv.sets = srv.sets.filter((s) => s.id !== 'ma-2');
    telB.series = telB.series.filter((s) => s.id !== 'ma-2');

    synchroniser(telA, srv);
    expect(ids(telA.series)).toEqual(ids(srv.sets));
    expect(ids(telA.series)).toEqual(ids(telB.series));
    // La correction porte sur une séance récente : un seul lot relu (les deux séances les plus récentes).
    expect(srv.lectures.lots).toBe(1);
  });

  test('le cas de tous les jours (rien d’effacé) : rien n’est relu', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    srv.sets.push(serie('lu-2', 'lundi', 't2'));
    synchroniser(tel, srv);
    expect(ids(tel.series)).toEqual(ids(srv.sets));
    expect(srv.lectures.lots).toBe(0);
  });

  test('une série effacée dans une séance ancienne : les lots s’enchaînent jusqu’à elle, pas au-delà', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    srv.sets = srv.sets.filter((s) => s.id !== 'vi-1');
    synchroniser(tel, srv);
    expect(ids(tel.series)).toEqual(ids(srv.sets));
    // Lots de 2 : [lundi, mardi], [ancienne, vieille] — la très vieille n'est jamais relue.
    expect(srv.lectures.lots).toBe(2);
  });

  test('effacée ici ET ajoutée là (le compte ne bouge pas) : l’ajout redescend, le surplus se voit quand même', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    srv.sets = srv.sets.filter((s) => s.id !== 'ma-2');
    srv.sets.push(serie('ma-3', 'mardi', 't2'));
    synchroniser(tel, srv);
    expect(ids(tel.series)).toEqual(ids(srv.sets));
  });
});

describe('ce qui attend dans la file n’est jamais retiré', () => {
  test('⚠️ une série locale pas encore envoyée (sa séance attend dans la file) reste dans le cache', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    // Une correction de mardi, faite ICI hors ligne : une série neuve, pas encore montée, et la série ma-2
    // effacée ailleurs. La séance attend dans la file : rien de mardi ne bouge.
    tel.series.push(serie('ma-locale', 'mardi', 't9'));
    tel.file = A.poser([], { table: A.SETS, op: A.REMPLACER, id: 'mardi', donnees: [] });
    srv.sets = srv.sets.filter((s) => s.id !== 'ma-2');
    synchroniser(tel, srv);
    expect(ids(tel.series)).toContain('ma-locale');
    expect(ids(tel.series)).toContain('ma-2');
  });

  test('⚠️ DISCRIMINANT — le lot relu contient une séance qui attend dans la file : ses séries ne bougent pas, les autres se rapprochent', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    // Mardi attend dans la file (une série neuve, pas encore montée) ; lundi et l'ancienne ont perdu une série
    // ailleurs : le surplus existe, et le premier lot relu — [lundi, mardi] — contient la séance qui attend.
    tel.series.push(serie('ma-locale', 'mardi', 't9'));
    tel.file = A.poser([], { table: A.SETS, op: A.REMPLACER, id: 'mardi', donnees: [] });
    srv.sets = srv.sets.filter((s) => ['lu-1', 'an-1', 'ma-2'].indexOf(s.id) < 0);
    synchroniser(tel, srv);
    // Mardi intact ; lundi rapproché. L'ancienne attend : tant qu'une séance attend, le compte du serveur porte ses
    // séries déjà montées et le surplus se sous-estime — jamais l'inverse (rien n'est retiré à tort).
    expect(ids(tel.series)).toEqual(['an-1', 'ma-1', 'ma-2', 'ma-locale', 'tv-1', 'vi-1']);
    // La file de mardi part (son `remplacerSeries` met la base à l'image de l'appareil) : la synchronisation
    // suivante finit le travail.
    srv.sets.push(serie('ma-2', 'mardi', 't1'), serie('ma-locale', 'mardi', 't9'));
    tel.file = [];
    synchroniser(tel, srv);
    expect(ids(tel.series)).toEqual(ids(srv.sets));
  });

  test('une séance saisie hors ligne (inconnue du serveur) garde ses séries', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    tel.seances.push(seance('hors-ligne', '2026-10-15T08:00'));
    tel.series.push(serie('hl-1', 'hors-ligne', 't9'));
    tel.file = A.poser([], { table: A.SESSIONS, op: A.UPSERT, id: 'hors-ligne', creation: true, donnees: {} });
    srv.sets = srv.sets.filter((s) => s.id !== 'lu-1');
    synchroniser(tel, srv);
    expect(ids(tel.series)).toContain('hl-1');
    expect(ids(tel.series)).not.toContain('lu-1');
  });
});

describe('les briques', () => {
  test('surplusDeSeries : hors file, des seules séances que le serveur rend ; un compte inconnu ne prouve rien', () => {
    const seances = [seance('a', '1'), seance('b', '2')];
    const series = [serie('1', 'a'), serie('2', 'a'), serie('3', 'b'), serie('4', 'inconnue')];
    expect(Sync.surplusDeSeries(series, seances, {}, 2)).toBe(1);
    expect(Sync.surplusDeSeries(series, seances, { a: true }, 1)).toBe(0);
    expect(Sync.surplusDeSeries(series, seances, {}, null)).toBe(0);
  });

  test('lotsDeRapprochement : des plus récentes aux plus anciennes', () => {
    const lots = Sync.lotsDeRapprochement([seance('vieux', '2026-01'), seance('neuf', '2026-10'), seance('moyen', '2026-05')], 2);
    expect(lots).toEqual([['neuf', 'moyen'], ['vieux']]);
    expect(Sync.LOT_RAPPROCHEMENT).toBe(50);
  });

  test('rapprocherSeries : ne touche qu’aux séances du lot', () => {
    const series = [serie('1', 'a'), serie('2', 'a'), serie('3', 'b')];
    const r = Sync.rapprocherSeries(series, [{ id: '1', session_id: 'a' }], ['a'], {});
    expect(r.retirees).toEqual(['2']);
    expect(ids(r.series)).toEqual(['1', '3']);
  });
});

describe('une séance montée PENDANT la synchronisation (21/11/2026, « 32 séries manquantes »)', () => {
  const monter = (srv) => () => {
    srv.sessions.push(seance('neuve', '2026-10-20T08:00'));
    srv.sets.push(serie('ne-1', 'neuve', 't5'), serie('ne-2', 'neuve', 't5'));
  };

  test('⚠️ DISCRIMINANT — l’ordre de app.js : les séries sont lues AVANT les séances', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    const debut = src.indexOf('async function synchroniser()');
    const corps = src.slice(debut, debut + 12000);
    const iSeries = corps.indexOf('await Donnees.seriesDepuis(curseur, ');
    const iSeances = corps.indexOf('await Donnees.toutesLesSeances()');
    expect(iSeries).toBeGreaterThan(0);
    expect(iSeances).toBeGreaterThan(iSeries);
  });

  test('modèle (rejoue sa propre copie de `synchroniser`, pas app.js ; la garde réelle est le test de texte ci-dessus et le banc `synchro-ordre`) — séries d’abord : le cache est complet à la synchronisation suivante', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    synchroniser(tel, srv, { entre: monter(srv) });
    synchroniser(tel, srv);
    expect(ids(tel.series)).toEqual(ids(srv.sets));
  });

  test('l’ordre d’avant montre le défaut : les séries lues sont purgées et le curseur les dépasse', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    synchroniser(tel, srv, { ordre: 'seances-d-abord', entre: monter(srv) });
    synchroniser(tel, srv, { ordre: 'seances-d-abord' });
    expect(ids(tel.series)).not.toContain('ne-1');
    expect(ids(tel.series).length).toBeLessThan(srv.sets.length);
  });

  test('une séance SUPPRIMÉE entre les deux lectures : ses séries lues ne créent aucun trou', () => {
    const srv = decor();
    const tel = appareil();
    synchroniser(tel, srv);
    srv.sets.push(serie('lu-2', 'lundi', 't5'));
    synchroniser(tel, srv, { entre: () => {
      srv.sessions = srv.sessions.filter((s) => s.id !== 'lundi');
      srv.sets = srv.sets.filter((s) => s.session_id !== 'lundi');   // la cascade de la clé étrangère
    } });
    // Le compte des séances, lu en premier, dépasse la liste : la liste est « incertaine », la purge s'abstient
    // (mieux vaut du surplus qu'une amputation). La synchronisation suivante, à comptes cohérents, purge.
    expect(ids(tel.series)).toContain('lu-2');
    synchroniser(tel, srv);
    expect(ids(tel.series)).not.toContain('lu-2');
    expect(ids(tel.series)).toEqual(ids(srv.sets));
  });
});
