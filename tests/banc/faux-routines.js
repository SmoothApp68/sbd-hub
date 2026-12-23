// LES FONCTIONS DES ROUTINES (v2_182), en papier : `routine_etat`, `routine_enregistrer`, `routines_ranger`.
//
// UNE copie, pour les tests unitaires et les bancs navigateur. Même contrat que la base (`v2_182_routines_une_transaction.sql`, essayée sur un vrai
// Postgres) : tout ou rien, la version, les mêmes refus que les CHECK, les clés et les index uniques. Un faux plus permissif ne prouverait rien.
//
// `liste` : les routines comme PostgREST les rend, imbriquées (`routine_exercises`, `routine_sets`). Jamais modifiée : la réponse porte la
// nouvelle (`liste`), que l'appelant range à sa façon ; un refus rend l'ancienne.
'use strict';
const crypto = require('crypto');

const copie = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const entre = (v, a, b) => v === null || v === undefined || (v >= a && v <= b);
const parRang = (a, b) => a.rang - b.rang;
class Refus extends Error {
  constructor(code, contrainte) {
    super((code === '23505' ? 'duplicate key value violates unique constraint "' : 'violates constraint "') + contrainte + '"');
    this.code = code;
  }
}

const ZONES = ['lourd', 'mix', 'hypertrophie', 'volume', 'series_longues'];
const TYPES = ['travail', 'echauffement', 'degressive', 'echec', 'recul'];

// Comme Postgres : l'unicité se juge sur toute la bibliothèque, les bornes seulement sur ce qui vient de s'écrire (`avant` : la liste d'avant).
function verifier(liste, slugs, avant) {
  const deja = {};
  (avant || []).forEach((r) => { deja[r.id] = JSON.stringify(r); });
  const exiger = (vrai, code, contrainte) => { if (!vrai) throw new Refus(code, contrainte); };
  const noms = new Set(), rangs = new Set(), exos = new Set();
  liste.forEach((r) => {
    exiger(typeof r.nom === 'string', '23502', 'routines.nom');
    exiger(r.nom.length >= 1 && r.nom.length <= 60, '23514', 'routines_nom_court');
    exiger(r.nom.trim() !== '', '23514', 'routines_nom_non_vide');
    const d = r.dossier;
    exiger(d === null || d === undefined || (d === d.trim() && d.length >= 1 && d.length <= 40), '23514', 'routines_dossier_ok');
    const j = r.jours;
    exiger(j === null || j === undefined || (j.length >= 1 && j.length <= 7 && j.every((x) => x >= 1 && x <= 7)), '23514', 'routines_jours_check');
    if (!r.archivee_a) {
      const n = r.nom.trim().toLowerCase();
      exiger(!noms.has(n), '23505', 'routines_user_nom_actif_uniq'); noms.add(n);
      if (r.rang !== null && r.rang !== undefined) { exiger(!rangs.has(r.rang), '23505', 'routines_user_rang_uniq'); rangs.add(r.rang); }
    }
    if (deja[r.id] === JSON.stringify(r)) return;
    const ici = new Set();
    (r.routine_exercises || []).forEach((e) => {
      exiger(e.id && !exos.has(e.id), '23505', 'routine_exercises_pkey'); exos.add(e.id);
      exiger(e.rang >= 0, '23514', 'routine_exos_rang_positif');
      exiger(!ici.has(e.rang), '23505', 'routine_exos_rang_uniq'); ici.add(e.rang);
      exiger(e.exercise_slug, '23502', 'routine_exercises.exercise_slug');
      exiger(!slugs || slugs.indexOf(e.exercise_slug) >= 0, '23503', 'routine_exercises_exercise_slug_fkey');
      exiger(entre(e.repos_cible_s, 5, 1800), '23514', 'routine_exos_repos_borne');
      exiger(entre(e.groupe_superset, 0, Infinity), '23514', 'routine_exos_superset_positif');
      exiger(!e.zone || ZONES.indexOf(e.zone) >= 0, '23514', 'routine_exercises_zone_ok');
      (e.routine_sets || []).forEach((s) => {
        exiger(TYPES.indexOf(s.type_serie) >= 0, '23514', 'routine_sets_type_ok');
        exiger(entre(s.reps_visees, 1, 100), '23514', 'routine_sets_reps_bornees');
        exiger(entre(s.duree_cible_s, 1, 35999), '23514', 'routine_sets_duree_bornee');
        exiger(entre(s.distance_cible_m, 0, 100000), '23514', 'routine_sets_distance_bornee');
      });
    });
  });
}

function etatDe(liste, id) {
  const r = liste.find((x) => x.id === id);
  if (!r) return null;
  const routine = copie(r);
  routine.routine_exercises = (routine.routine_exercises || []).sort(parRang);
  routine.routine_exercises.forEach((e) => { e.routine_sets = (e.routine_sets || []).sort(parRang); });
  return { routine, version: crypto.createHash('md5').update(JSON.stringify(routine.routine_exercises)).digest('hex') };
}

function seriesEcrites(e, series, moi) {
  const avant = (e.routine_sets || []).slice().sort(parRang);
  return series.map((s, i) => Object.assign({ id: crypto.randomUUID(), au_max: false }, avant[i], {
    routine_exercise_id: e.id, user_id: moi, rang: i + 1, type_serie: s.type_serie || 'travail',
    reps_visees: s.reps_visees === undefined ? null : s.reps_visees, charge_cible_kg: s.charge_cible_kg === undefined ? null : s.charge_cible_kg,
    duree_cible_s: s.duree_cible_s === undefined ? null : s.duree_cible_s, distance_cible_m: s.distance_cible_m === undefined ? null : s.distance_cible_m
  }));
}

function enregistrer(liste, a, moi) {
  let r = liste.find((x) => x.id === a.p_id);
  const champs = a.p_champs || {}, maintenant = new Date().toISOString();
  if (!r) {
    if (!a.p_creer) return { absente: true };
    r = { id: a.p_id, user_id: moi, nom: undefined, note: null, archivee_a: null, created_at: maintenant, dossier: null, jours: null, routine_exercises: [],
      rang: liste.filter((x) => !x.archivee_a).reduce((m, x) => Math.max(m, x.rang === null || x.rang === undefined ? -1 : x.rang), -1) + 1 };
    liste.push(r);
  } else if (a.p_version !== null && a.p_version !== undefined) {
    const etat = etatDe(liste, a.p_id);
    if (etat.version !== a.p_version) return { conflit: true, etat };
  }
  ['nom', 'dossier', 'jours'].forEach((c) => { if (c in champs) r[c] = champs[c]; });
  r.modifiee_a = maintenant;
  if (a.p_exercices) {
    const avant = {};
    (r.routine_exercises || []).forEach((e) => { avant[e.id] = e; });
    r.routine_exercises = a.p_exercices.map((v, rang) => {
      const e = Object.assign({ created_at: maintenant, repos_cible_s: null, groupe_superset: null, note: null, zone: null, chauffes_du_coach: null, routine_sets: [] },
        avant[v.id], v, { routine_id: r.id, rang });
      delete e.series;
      if (Array.isArray(v.series)) e.routine_sets = seriesEcrites(e, v.series, moi);
      return e;
    });
  }
  return { etat: etatDe(liste, r.id) };
}

function ranger(liste, ids) {
  const place = (r) => { const i = ids.indexOf(r.id); return i < 0 ? Infinity : i; };
  const rang = (r) => (r.rang === null || r.rang === undefined ? Infinity : r.rang);
  const cmp = (x, y) => (x === y ? 0 : x < y ? -1 : 1);
  liste.filter((r) => !r.archivee_a).sort((a, b) => cmp(place(a), place(b)) || cmp(rang(a), rang(b)) || cmp(a.nom, b.nom))
    .forEach((r, i) => { r.rang = i; });
  return null;
}

const FONCTIONS = ['routine_etat', 'routine_enregistrer', 'routines_ranger'];

// Rend `{ statut, corps, liste }` : la réponse de PostgREST, et l'état d'après.
function appeler(fonction, args, liste, options) {
  const o = options || {}, neuve = copie(liste);
  try {
    let corps;
    if (fonction === 'routine_etat') corps = etatDe(neuve, args.p_id);
    else if (fonction === 'routine_enregistrer') corps = enregistrer(neuve, args, o.moi || 'u-banc');
    else corps = ranger(neuve, args.p_ids);
    verifier(neuve, o.slugs, liste);
    return { statut: 200, corps: copie(corps), liste: neuve };
  } catch (e) {
    if (!(e instanceof Refus)) throw e;
    return { statut: e.code === '23505' ? 409 : 400, corps: { code: e.code, message: e.message, details: null, hint: null }, liste };
  }
}

// La nouvelle liste rangée DANS les objets de l'ancienne : un banc qui tient une de ses routines à la main la voit changer.
function poserSurPlace(liste, neuve) {
  const avant = liste.slice();
  liste.length = 0;
  neuve.forEach((n) => {
    const r = avant.find((x) => x.id === n.id);
    liste.push(r ? Object.assign(r, n) : n);
  });
}

// `PATCH routines` (renommer un dossier) : le filtre de l'adresse, une égalité par colonne. Rend la liste d'après, et les lignes touchées.
function corriger(liste, parametres, champs) {
  const filtres = Array.from(parametres.entries()).filter(([c, v]) => c !== 'select' && /^eq\./.test(v));
  const neuve = copie(liste);
  const touchees = filtres.length ? neuve.filter((r) => filtres.every(([c, v]) => String(r[c]) === v.slice(3))) : [];
  touchees.forEach((r) => Object.assign(r, champs));
  try { verifier(neuve, null, liste); } catch (e) {
    if (!(e instanceof Refus)) throw e;
    return { statut: e.code === '23505' ? 409 : 400, corps: { code: e.code, message: e.message }, liste };
  }
  return { statut: 200, corps: touchees, liste: neuve };
}

module.exports = { FONCTIONS, appeler, corriger, poserSurPlace };
