// tests/unit/v2-insolites.test.js
//
// 24/12/2026 — LES SUCCÈS INSOLITES : les 42 règles, la lecture d'une séance, les heures, les titres et les gains, jugés sur les VRAIS modules de l'app.
// `cas-insolites.json` : des séances inventées (un cas gagné et un cas refusé par règle au moins), une séance entière par but, ce que chaque matériel permet sur le
// catalogue entier (`catalogue-insolites.json`, les colonnes lues seulement, au 24/12/2026). À chaque lot du catalogue, le refaire : un exercice renommé peut sortir d'une
// règle qui lit les mots de son nom, et les comptes par matériel le disent.

global.self = global;
['modele', 'profil', 'periode', 'moteur', 'semaine', 'routines', 'generateur', 'salles', 'seance', 'bilan'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = global.THModele, P = global.THProfil;
const Faits = require('../../v2/js/faits.js');
const I = require('../../v2/js/insolites.js');
const Donnees = require('../../v2/js/donnees.js');
const T = require('../../v2/js/insolites-textes.js');
const C = require('./fixtures/cas-insolites.json');
const CATALOGUE = require('./fixtures/catalogue-insolites.json');

const fiches = {};
Object.keys(C.fiches).forEach((k) => { fiches[k] = Object.assign({ slug: k }, C.fiches[k]); });

// Une vie de `cas-insolites.json` : des séances `{ le, min, faites: [[slug, combien, champs]], a : l'heure de validation }`, écrites comme la base les rend.
let n = 0;
function vie(liste, profil) {
  const seances = [], series = {};
  liste.forEach((s, i) => {
    const debut = new Date(new Date(s.le).getTime() + i), id = 's' + (++n);   // deux séances ne commencent jamais au même instant
    series[id] = [];
    s.faites.forEach(([slug, fois, champs]) => { for (let i = 0; i < fois; i++) {
      const x = Object.assign({ id: id + '-' + series[id].length, session_id: id, type_serie: 'travail', exercise_slug: slug, rang: series[id].length + 1 }, champs);
      x.validee_a = (champs.a ? new Date(s.le.slice(0, 11) + champs.a) : new Date(debut.getTime() + 60000 * (i + 1))).toISOString();
      series[id].push(x);
    } });
    seances.push({ id, statut: 'terminee', debut: debut.toISOString(), fin: new Date(debut.getTime() + (s.min || 60) * 60000).toISOString(), salle: s.salle || null, gestes: s.gestes || [] });
  });
  const c = { seances, series: [].concat(...Object.values(series)), exercices: Object.values(fiches), catalogue: () => fiches, seriesDe: (id) => series[id] || [], journal: [] };
  const faits = Faits.creer();
  return { c, faits, ids: seances.map((s) => s.id), lecture: faits.lectureDesInsolites(c, { profil: profil || {}, salles: [] }) };
}
// La dernière séance d'un cas, lue avec tout ce qui précède.
function juger(cas, acquis, sansHistoire) {
  const s = cas.seance, v = vie((cas.avant || []).concat(s), { date_naissance: s.naissance || null, ma_salle: s.ma_salle || null }), id = v.ids[v.ids.length - 1], lue = v.lecture.seance(id, s.heureRattrapee);
  return { v, id, lue, gains: I.gagnes(lue, sansHistoire ? null : () => v.lecture.avant(id), acquis || {}) };
}

describe('les règles, une par une', () => {
  test.each(C.cas.map((c) => [c.regle + ' : ' + c.dit, c]))('%s', (nom, c) => {
    const j = juger(c);
    expect(j.gains.includes(c.regle)).toBe(c.gagne);
    expect(juger(c, { [c.regle]: true }).gains).not.toContain(c.regle);   // gagné, il ne se regagne pas
    if (c.gagne && c.regle !== 'heures_sup') expect(I.dejaFaits(j.v.lecture.toutes())[c.regle]).toBe(j.lue.jour);   // « déjà fait » dit le même jour
    if (I.REGLES[c.regle].cumul || I.REGLES[c.regle].histoire) expect(juger(c, null, true).gains).not.toContain(c.regle);   // l'historique pas encore lu : il attend
  });
  test('chaque règle a un cas gagné et un cas refusé, un texte et une place dans l’ordre', () => {
    const sans = I.CLES.filter((k) => !I.REGLES[k].ailleurs && ![true, false].every((g) => C.cas.some((c) => c.regle === k && c.gagne === g)));
    expect(sans).toEqual([]);
    expect(T.INSOLITES.map((x) => x.cle).sort()).toEqual(I.CLES.slice().sort());
    expect(I.ORDRE.filter(Boolean).sort()).toEqual(I.CLES.slice().sort());
    expect(I.ORDRE.filter((k) => k === null)).toHaveLength(1);   // la place des marches d'heures
  });
  test('une séance sans une seule série faite ne gagne rien, même un 25 décembre', () => {
    const v = vie([{ le: '2026-12-25T18:00', faites: [['squat_barre', 2, { charge_kg: 60, reps: 0 }]] }]);
    expect(I.gagnes(v.lecture.seance(v.ids[0]), () => [], {})).toEqual([]);
  });
  test('gagner au fil des séances donne les mêmes jours que « déjà fait »', () => {
    const v = vie(C.cas.filter((c) => c.gagne && c.seance.faites.length).flatMap((c) => (c.avant || []).concat(c.seance)).sort((a, b) => (a.le < b.le ? -1 : a.le > b.le ? 1 : 0)));
    const jours = {};
    v.lecture.toutes().forEach((s) => { I.gagnes(s, () => v.lecture.avant(s.id), jours).forEach((k) => { jours[k] = s.jour; }); });
    expect(jours).toEqual(I.dejaFaits(v.lecture.toutes()));
    expect(Object.keys(jours).length).toBeGreaterThan(30);
  });
});

describe('une séance entière par but : tout ce qu’elle gagne, dans l’ordre du récap', () => {
  test.each(C.scenarios.map((x) => [x.but + ' : ' + x.dit, x]))('%s', (nom, x) => {
    const j = juger(x), lignes = (x.acquis || []).map((k) => ({ cle: k, gagne_le: '2026-01-01', lu: true }));
    const neuves = I.aLaFin({ seance: j.lue, lignes, avant: x.historiqueNonLu ? null : () => j.v.lecture.avant(j.id), heures: x.historiqueNonLu ? null : j.v.faits.heuresParSeance(j.v.c) });
    expect(I.dansLOrdre(neuves.filter((l) => !l.lu).map((l) => l.cle))).toEqual(x.gagnes);
    expect(neuves.every((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.gagne_le) && !lignes.some((a) => a.cle === l.cle))).toBe(true);
    expect(j.lue.activite).toBe(x.activite === true);
  });
  test.each(C.ordre.map((o) => [o.gains.join(', '), o]))('la blague qui se montre : %s', (nom, o) => { expect(I.dansLOrdre(o.gains)[0]).toBe(o.premiere); });
});

describe('ce que chaque matériel permet, sur le catalogue entier', () => {
  const index = {}, famille = {};
  CATALOGUE.forEach((f) => { index[f.slug] = f; });
  T.INSOLITES.forEach((x) => { famille[x.cle] = x.famille; });
  test.each(C.materiels.map((m) => [(m.materiel || 'matériel inconnu') + (m.sans_barre_de_traction ? ', sans barre de traction' : '') + (m.ma_salle ? ', sa salle réglée' : ''), m]))('%s', (nom, m) => {
    const permis = P.equipementsDe(m.materiel), slugs = Object.keys(index).filter((k) => !P.estHorsDeMaSalle(k, index[k], permis, m.sans_barre_de_traction === true));
    const lecture = Faits.creer().lectureDesInsolites({ seances: [], series: [], catalogue: () => index, seriesDe: () => [] }, { profil: { ma_salle: m.ma_salle }, salles: [] });
    const p = I.possibles(lecture.permises(slugs), P.enSalle(m.materiel)), combien = (f) => p.filter((k) => famille[k] === f).length;
    expect([combien('visible'), combien('secret')]).toEqual([m.visibles, m.a_deviner]);
  });
});

describe('le groupe, les heures, les titres', () => {
  test.each(C.groupes.map((g) => [g.dit, g]))('« Haltère ego » : %s', (nom, g) => { expect(I.gagneEnGroupe(g.membres)).toBe(g.gagne); });
  test.each(C.compteurs.map((k) => [k.dit, k]))('au compteur : %s', (nom, k) => {
    const r = I.compteur(k.seances);
    expect(r.heures).toBe(k.heures);
    expect(r.marches.map((m) => [m.cle, m.id])).toEqual(k.marches);
  });
  test('les heures par séance : le total des bilans, et un chrono oublié qui compte son jour sans ses heures', () => {
    const v = vie([{ le: '2027-01-11T18:00', min: 50, faites: [['squat_barre', 1, { charge_kg: 60, reps: 5 }]] }, { le: '2027-01-12T18:00', min: 301, faites: [['squat_barre', 1, { charge_kg: 60, reps: 5 }]] },
      { le: '2027-01-13T18:00', min: 40, faites: [['course_a_pieds', 1, { duree_s: 2400 }]] }]);
    expect(v.faits.heuresParSeance(v.c).map((s) => [s.jour, s.ms / 60000])).toEqual([['2027-01-11', 50], ['2027-01-12', 0]]);
    expect(v.faits.tempsALaSalle(v.c, null, null)).toEqual({ jours: 2, minutes: 50 });
  });
  test.each(C.titres.map((t) => [t.dit, t]))('titres : %s', (nom, t) => { expect(I.titres(t.types, t.insolites)).toEqual(t.titres); });
  test('les titres de médailles sont ceux de la table commune, un par type, avec un nom et une phrase', () => {
    expect(Object.keys(T.titres()).sort()).toEqual(I.A_PORTER.slice().sort());
    expect(Object.keys(I.SEUILS).sort()).toEqual(Object.keys(M.DITS_DES_TYPES).sort());
    expect(Object.values(T.titres()).every((t) => t.nom && t.phrase)).toBe(true);
  });
  test('le titre porté : le choisi s’il est connu, sinon celui du niveau, sinon rien', () => {
    expect(I.titrePorte({ titre_actif: 'titre_lourde' }, 'equilibre')).toBe('titre_lourde');
    expect(I.titrePorte({ titre_actif: 'un_titre_de_la_v1' }, 'equilibre')).toBe('equilibre');
    expect(I.titrePorte({ titre_actif: null }, 'equilibre')).toBe('equilibre');
    expect(I.titrePorte(null, undefined)).toBe(null);
  });
});

describe('les textes et les dessins', () => {
  test('un texte par marche, un dessin par insolite, en données et jamais en HTML', () => {
    expect(T.COMPTEUR.map((x) => [x.cle, x.heures])).toEqual(I.MARCHES.map((h) => ['compteur_' + h, h]));
    expect(T.INSOLITES.concat(T.IMPOSSIBLE).filter((x) => !T.DESSINS[x.dessin])).toEqual([]);
    const utiles = T.INSOLITES.concat(T.IMPOSSIBLE).map((x) => x.dessin);
    Object.keys(T.DESSINS).forEach((k) => {
      expect(utiles).toContain(k);   // aucun dessin sans lecteur
      const d = T.DESSINS[k];
      if (typeof d !== 'string') d.forEach((e) => { expect(['path', 'circle', 'rect']).toContain(e[0]); expect(Object.keys(e[1]).length).toBeGreaterThan(0); });
    });
  });
  test('un secret a une devinette et un indice ; les clés tiennent dans la table (v2_194)', () => {
    expect(T.INSOLITES.filter((x) => (x.famille === 'secret') !== !!(x.devinette && x.indice))).toEqual([]);
    expect(T.INSOLITES.map((x) => x.famille).filter((f) => !['visible', 'secret', 'surprise'].includes(f))).toEqual([]);
    I.CLES.concat(T.COMPTEUR.map((x) => x.cle), I.A_PORTER).forEach((k) => expect(k).toMatch(/^[a-z0-9_]{1,40}$/));
  });
  test('« la salle » ne se dit pas à qui n’y va pas', () => {
    T.COMPTEUR.concat(T.IMPOSSIBLE).filter((x) => /salle|vestiaire|abonnement|haltères/i.test(x.salle)).forEach((x) => expect(x.ailleurs && !/salle|vestiaire|abonnement|haltères/i.test(x.ailleurs)).toBeTruthy());
    expect(T.de('compteur_12', false).blague).toContain('canapé');
    expect(T.de('compteur_5', false).blague).toBe(T.de('compteur_5', true).blague);
    expect(T.de('titre_lourde', true)).toBe(null);
  });
});

describe('les gains : une fois pour toutes', () => {
  const g = (cle, gagne_le, lu) => ({ cle, gagne_le, lu: !!lu });
  const seance = (jour) => ({ id: 'x', jour, series: [], semaine: 3 });
  test('une marche franchie par une séance d’avant se pose déjà lue ; celle d’aujourd’hui attend face cachée', () => {
    const heures = [{ id: 'a', jour: '2026-11-02', ms: 5400000 }, { id: 'x', jour: '2026-12-24', ms: 14400000 }];
    expect(I.aLaFin({ seance: seance('2026-12-24'), lignes: [], avant: () => [], heures })).toEqual([g('compteur_1', '2026-11-02', true), g('compteur_5', '2026-12-24', false)]);
    expect(I.aLaFin({ seance: seance('2026-12-24'), lignes: [g('compteur_1', '2026-11-02', true)], avant: () => [], heures })).toEqual([g('compteur_5', '2026-12-24', false)]);
    expect(I.aLaFin({ seance: seance('2026-12-24'), lignes: [], avant: null, heures: null })).toEqual([]);
  });
  test('deux téléphones : la date de la base gagne, une carte lue d’un côté est lue, et seul ce qui manque à la base repart', () => {
    const ici = [g('bof', '2026-12-24', true), g('galere', '2026-12-20', false), g('chaise', '2026-12-21', true)];
    const base = [g('bof', '2026-12-22', false), g('galere', '2026-12-20', true), g('ding_dong', '2026-12-01', false)];
    const r = I.fondre(ici, base, []);
    expect(r.lignes.sort((a, b) => (a.cle < b.cle ? -1 : 1))).toEqual([g('bof', '2026-12-22', true), g('chaise', '2026-12-21', true), g('ding_dong', '2026-12-01', false), g('galere', '2026-12-20', true)]);
    expect(r.aPoser.map((l) => l.cle).sort()).toEqual(['bof', 'chaise']);
    expect(I.fondre(ici, base, [g('bof', '2026-12-24', true), g('chaise', '2026-12-21', false)]).aPoser.map((l) => l.cle)).toEqual(['chaise']);   // « lu » n'attend pas encore
    expect(I.fondre(r.lignes, r.lignes, []).aPoser).toEqual([]);
  });
  test('retourner ne change que « lu », une seule fois ; ajouter ne remplace jamais une ligne', () => {
    const l = [g('bof', '2026-12-24', false), g('galere', '2026-12-20', true)], r = I.lire(l, ['bof', 'galere', 'inconnu']);
    expect(r).toEqual({ lignes: [g('bof', '2026-12-24', true), l[1]], lues: [g('bof', '2026-12-24', true)] });
    expect(l[0].lu).toBe(false);
    expect(I.ajouter(l, [g('bof', '2027-01-01', false), g('chaise', '2027-01-01', false)])).toEqual(l.concat(g('chaise', '2027-01-01', false)));
  });
  test('les cartes à retourner : la plus récente d’abord, les marches comprises, jamais un titre', () => {
    const l = [g('bof', '2026-12-24'), g('compteur_5', '2026-12-24'), g('galere', '2026-12-26'), g('titre_lourde', '2026-12-27'), g('chaise', '2026-12-28', true)];
    expect(I.faceCachee(l)).toEqual(['galere', 'compteur_5', 'bof']);
    expect(I.titresNouveaux(l)).toEqual(['titre_lourde']);
    expect(I.nombre(l)).toBe(3);   // ni les heures ni les titres
  });
  test('les médailles se comptent par fenêtres d’un mois, sans trou ni jour compté deux fois, coupées au jour de la sortie', () => {
    const veille = new Date(Date.parse(I.JOUR_DE_SORTIE) - 864e5).toISOString().slice(0, 10), f = I.fenetres('2026-10-15', '2027-02-03');
    expect(f[0]).toEqual({ de: '2026-10-15', a: '2026-10-31', avant: true });
    expect(f[f.length - 1]).toEqual({ de: '2027-02-01', a: '2027-02-03', avant: false });
    expect(f.filter((x) => x.avant).slice(-1)[0].a).toBe(veille);
    expect(f.filter((x) => !x.avant)[0].de).toBe(I.JOUR_DE_SORTIE);
    for (let j = new Date('2026-10-15T00:00:00Z'); j <= new Date('2027-02-03T00:00:00Z'); j = new Date(j.getTime() + 864e5)) {
      const jour = j.toISOString().slice(0, 10);
      expect(f.filter((x) => x.de <= jour && jour <= x.a)).toHaveLength(1);
    }
    expect(I.fenetres('2027-01-05', '2027-01-05')).toEqual([{ de: '2027-01-05', a: '2027-01-05', avant: false }]);
    expect(I.fenetres(null, '2027-01-05')).toEqual([]);
  });
  test('un titre atteint avant la sortie se pose déjà lu, un titre neuf s’annonce, un titre écrit ne revient pas', () => {
    const o = { avant: { lourde: 10 }, tout: { lourde: 14, corps: 10 }, jour: '2027-01-05' };
    expect(I.titresNeufs(Object.assign({ lignes: [] }, o))).toEqual([g('titre_lourde', '2027-01-05', true), g('titre_corps', '2027-01-05', false)]);
    expect(I.titresNeufs(Object.assign({ lignes: [g('titre_corps', '2026-12-30', true)] }, o))).toEqual([g('titre_lourde', '2027-01-05', true)]);
    expect(I.titresNeufs({ avant: {}, tout: {}, jour: '2027-01-05', lignes: ['bof', 'galere', 'chaise', 'ding_dong', 'chat_noir'].map((k) => g(k, '2027-01-01')).concat(g('compteur_1', '2027-01-01')) }))
      .toEqual([g('titre_insolites_5', '2027-01-05', false)]);
  });
});

// La table `insolites` de papier, avec les règles de v2_194 : une ligne par clé, seul `lu` se change, rien ne s'efface.
describe('l’envoi : la file peut rejouer, la première date reste', () => {
  const table = (panne) => {
    const lignes = {}, client = { from: (t) => {
      expect(t).toBe('insolites');
      return {
        upsert: async (l, o) => {
          expect(o).toEqual({ onConflict: 'user_id,cle', ignoreDuplicates: true });
          if (panne) return { error: panne };
          l.forEach((x) => { if (!lignes[x.cle]) lignes[x.cle] = Object.assign({}, x); });
          return { error: null };
        },
        update: (champs) => ({ in: async (col, cles) => {
          expect([champs, col]).toEqual([{ lu: true }, 'cle']);
          cles.forEach((k) => { lignes[k].lu = true; });
          return { error: null };
        } })
      };
    } };
    return { lignes, client };
  };
  const envoyer = async (t, l) => { globalThis.THClient = { obtenir: () => t.client }; try { return await Donnees.enregistrerInsolites(l); } finally { delete globalThis.THClient; } };
  const l = (cle, le, lu) => ({ user_id: 'u', cle, gagne_le: le, lu });
  test('rejouée, puis envoyée par un second téléphone : une ligne, la première date ; « lu » s’ajoute et ne revient jamais', async () => {
    const t = table();
    await envoyer(t, [l('bof', '2026-12-24', false), l('compteur_5', '2026-12-20', true)]);
    await envoyer(t, [l('bof', '2026-12-24', false), l('compteur_5', '2026-12-20', true)]);
    await envoyer(t, [l('bof', '2026-12-26', true)]);
    await envoyer(t, [l('bof', '2026-12-24', false)]);
    expect(t.lignes).toEqual({ bof: l('bof', '2026-12-24', true), compteur_5: l('compteur_5', '2026-12-20', true) });
  });
  test('un refus de la base se dit à la file, qui décide', async () => {
    const refus = { code: '42501', message: 'permission denied' };
    await expect(envoyer(table(refus), [l('bof', '2026-12-24', false)])).rejects.toBe(refus);
  });
});

describe('prêt à dessiner', () => {
  const g = (cle, gagne_le, lu) => ({ cle, gagne_le, lu: !!lu });
  test('la collection : ce que le matériel ne permet pas sort du compte, sauf ce qui est gagné quand même', () => {
    const permis = I.CLES.filter((k) => !['galere', 'ding_dong', 'bof'].includes(k));
    const v = I.collection({ textes: T.INSOLITES, lignes: [g('ding_dong', '2026-12-24', false), g('decollage', '2026-12-24', true), g('chat_noir', '2026-11-13', true)], permis, faits: { cent_pompes: '2026-01-21', trois_sept: '2026-01-20' } });
    expect([v.n, v.sur, v.visibles.n, v.visibles.sur, v.secrets.n, v.secrets.sur]).toEqual([2, 33, 2, 24, 0, 9]);
    expect(v.autres.map((c) => c.cle)).toEqual(['galere', 'bof']);
    expect(v.surprises.map((c) => c.cle)).toEqual(['chat_noir']);
    expect(v.aRetourner).toEqual(['ding_dong']);
    expect(v.visibles.cases.filter((c) => c.cle === 'ding_dong')[0]).toEqual({ cle: 'ding_dong', famille: 'visible', etat: 'cachee', le: '2026-12-24', fait: null });
    expect(v.visibles.cases.filter((c) => c.cle === 'cent_pompes')[0].fait).toBe('2026-01-21');
    expect(v.secrets.cases.filter((c) => c.cle === 'trois_sept')[0].fait).toBe(true);   // jamais la date d'un secret
    expect(v.resteDesSurprises).toBe(true);
    expect(I.collection({ textes: T.INSOLITES, lignes: [], permis: null }).sur).toBe(35);
  });
  test('une surprise gagnée pas encore retournée ne s’annonce que face cachée ; les sept gagnées, il n’en reste pas', () => {
    const surprises = T.INSOLITES.filter((x) => x.famille === 'surprise').map((x) => x.cle);
    const v = I.collection({ textes: T.INSOLITES, lignes: surprises.map((k, i) => g(k, '2026-12-24', i > 0)), permis: null });
    expect(v.surprises).toHaveLength(6);
    expect(v.resteDesSurprises).toBe(false);
  });
  test('au compteur : l’union des marches écrites et calculées, sans prochaine marche dite ; rien sans une heure', () => {
    const v = I.auCompteur([{ id: 'a', jour: '2026-10-01', ms: 0 }, { id: 'b', jour: '2026-10-02', ms: 3600000 * 6 }], [g('compteur_12', '2026-09-01', true)]);
    expect(v).toEqual({ heures: 6, depuis: '2026-10-02', marches: [{ cle: 'compteur_12', heures: 12, le: '2026-09-01' }, { cle: 'compteur_5', heures: 5, le: '2026-10-02' },
      { cle: 'compteur_1', heures: 1, le: '2026-10-02' }], finies: false });
    expect(I.auCompteur([{ id: 'a', jour: '2026-10-01', ms: 3540000 }], [])).toBe(null);
    expect(I.auCompteur([{ id: 'a', jour: '2026-10-01', ms: 3600000 * 1700 }], []).finies).toBe(true);
  });
  test('au compteur, le jour vient des séances : après un import de vieilles séances, « Première heure » n’est pas datée d’après « Meuble en kit »', () => {
    const v = I.auCompteur([{ id: 'vieille', jour: '2023-06-20', ms: 3600000 * 6 }, { id: 'app', jour: '2026-12-14', ms: 3600000 }], [g('compteur_1', '2026-12-14', true)]);
    expect(v.marches.map((m) => [m.heures, m.le])).toEqual([[5, '2023-06-20'], [1, '2023-06-20']]);
  });
  test('les titres : les gagnés, puis « pas encore » ; un type sans médaille et le couteau suisse se taisent ; rien de plus tant que le compte n’est pas fini', () => {
    const lignes = [g('titre_corps', '2026-12-24', true)];
    expect(I.titresAMontrer({ lignes, types: null })).toEqual([{ cle: 'titre_corps', manque: null }]);
    expect(I.titresAMontrer({ lignes, types: { lourde: 3, corps: 12, marche: 1 } })).toEqual([{ cle: 'titre_corps', manque: null }, { cle: 'titre_lourde', manque: { medailles: 10, type: 'lourde' } },
      { cle: 'titre_marche', manque: { medailles: 5, type: 'marche' } }, { cle: 'titre_insolites_5', manque: { insolites: 5 } }, { cle: 'titre_insolites_10', manque: { insolites: 10 } }, { cle: 'titre_insolites_15', manque: { insolites: 15 } }]);
  });
});
