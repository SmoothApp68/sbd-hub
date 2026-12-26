// tests/unit/v2-etirements.test.js
//
// « Tu t'étires » (26/12/2026, v2-atelier/specs/deltas/2026-12-26-tu-t-etires.md) : la liste du jour, le chrono des deux côtés, la suite des passages, et ce que la séance garde.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'seance', 'etirements', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const E = window.THEtirements, Moteur = window.THMoteur, Seance = window.THSeance, Rendu = window.THRendu;
const { bac, extraire } = require('./aide-bac-app.js');
const s = (l) => l.map((x) => x.slug.replace('etirement_', '') + ' ' + x.passages).join(', ');

describe('ce que l’app montre', () => {
  test('chaque étirement a son image, ses deux côtés et sa durée ; avec une zone, il est aussi celui que le bloc de fin de séance propose', () => {
    E.ORDRE.forEach((slug) => {
      const f = E.guideDe(slug);
      expect(fs.existsSync(path.join(__dirname, '../../v2/widget/' + slug + '.webp'))).toBe(true);
      expect(f.cotes).toHaveLength(2);
      expect(f.cotes[0]).not.toBe(f.cotes[1]);
      expect(Moteur.dureeDeMobilite(slug)).toBe(45);
      expect(Moteur.coteDeMobilite(slug)).toBe(2);
      const zone = Moteur.zoneDeMobilite(slug);
      if (zone) expect(Moteur.MOBILITE_ZONES[zone].tenus.some((x) => E.montre(x))).toBe(true);
    });
    expect(E.montre('toString')).toBe(false);
    expect(E.guideDe('squat_barre')).toBeNull();
  });
  test('un étirement de la hanche n’est jamais un mouvement, et le sphinx ne compte pour aucune zone raide', () => {
    expect(Moteur.MOBILITE_ZONES.hanches.tenus).not.toContain('hanches_90_90');
    expect(Moteur.zoneDeMobilite('sphinx')).toBeNull();
    expect(Moteur.exerciceDeMobilite('sphinx')).toBe(true);
  });
});

describe('la liste du jour', () => {
  test('sans zone raide : les cinq, une fois chacun, debout puis au sol, environ 10 minutes', () => {
    const l = E.composer({});
    expect(s(l)).toBe('mollet_mur 1, ischios 1, lateral_tronc 1, adducteurs 1, flechisseurs_hanche 1');
    expect(E.minutesDe(l)).toBe(10);
  });
  test('DISCRIMINANT — une zone raide passe deux fois et prend sa place d’abord ; ses minutes de la semaine faites, elle repasse avec les autres', () => {
    expect(s(E.composer({ zones: ['ischios'] }))).toBe('mollet_mur 1, ischios 2, lateral_tronc 1, adducteurs 1');
    expect(s(E.composer({ zones: ['hanches'] }))).toBe('mollet_mur 1, adducteurs 2, flechisseurs_hanche 2');
    expect(E.composer({ zones: ['ischios'], faites: { ischios: Moteur.MOBILITE_CIBLE_MIN } }).every((x) => x.passages === 1 && !x.raide)).toBe(true);
    ['ischios', 'hanches', 'chevilles'].forEach((z) => expect(E.composer({ zones: [z] }).reduce((n, x) => n + x.passages, 0)).toBe(5));
  });
  test('un étirement écarté ne revient pas ; tout écarté, la liste est vide', () => {
    expect(s(E.composer({ possible: (x) => x === 'etirement_ischios' }))).toBe('ischios 1');
    expect(E.composer({ possible: () => false })).toEqual([]);
  });
  test('une zone raide sans image se dit', () => {
    const sans = Object.keys(Moteur.MOBILITE_ZONES).filter((z) => !E.ORDRE.some((x) => Moteur.zoneDeMobilite(x) === z));
    expect(E.zonesSansImage(Object.keys(Moteur.MOBILITE_ZONES))).toEqual(sans);
    expect(E.zonesSansImage(['ischios'])).toEqual([]);
    expect(E.zonesSansImage(null)).toEqual([]);
  });
});

describe('le chrono', () => {
  const m = (sec) => { const x = E.moment(sec * 1000, 'etirement_ischios'); return x.etape + ' ' + x.cote + ' ' + x.reste; };
  test('3 s pour se placer, 45 s, 5 s pour changer, 45 s', () => {
    expect([-1, 0, 2.9, 3, 47.9, 48, 52.9, 53, 97.9, 98].map(m)).toEqual(['place 0 3', 'place 0 3', 'place 0 1', 'tient 0 45', 'tient 0 1', 'change 1 5', 'change 1 1', 'tient 1 45', 'tient 1 1', 'fini 1 0']);
  });
  test('le téléphone endormi ne compte pas ; un tic en retard, si', () => {
    expect(E.departApres(1000, 5000, 5250)).toBe(1000);
    expect(E.departApres(1000, 5000, 65000)).toBe(61000);
  });
});

describe('la séance', () => {
  const creer = () => { let n = 0; return Seance.creer({ id: 'S', userId: 'u', titre: null, routine: E.structure(E.composer({ zones: ['ischios'] })), idSerie: () => 'q' + (++n) }); };
  test('une séance ordinaire : des séries de 45 s à faire, aucun repos à attendre', () => {
    const x = creer(), l = E.passagesDe(x);
    expect(l.map((p) => p.id)).toEqual(['q1', 'q2', 'q3', 'q4', 'q5']);
    expect(l.every((p) => !p.fait)).toBe(true);
    expect(x.exercices.every((e) => e.repos_cible_s === 0)).toBe(true);
  });
  test('le suivant : celui d’après, puis ceux qu’on avait laissés ; ni les faits, ni les passés', () => {
    const l = [{ id: 'a' }, { id: 'b' }, { id: 'c', fait: true }, { id: 'd' }];
    expect(E.suivant(l, 'b', {}).id).toBe('d');
    expect(E.suivant(l, 'd', {}).id).toBe('a');
    expect(E.suivant(l, 'd', { a: true, b: true })).toBeNull();
    expect(E.suivant([{ id: 'a' }], 'a', {})).toBeNull();
  });
  test('le geste survit à un aller-retour ; une séance ordinaire n’est pas « des étirements »', () => {
    const x = Seance.noterGeste(creer(), { geste: 'etirements' });
    expect(Seance.estDesEtirements(x)).toBe(true);
    expect(Seance.estDesEtirements(JSON.parse(JSON.stringify(x)))).toBe(true);
    expect(Seance.estDesEtirements(creer())).toBe(false);
    expect(Seance.estDesEtirements(null)).toBe(false);
  });
});

describe('la fin du guide (app.js)', () => {
  const jouer = async (o) => {
    const faits = [], q = (n, fait) => ({ id: n, validee_a: fait ? 'x' : null });
    const app = Object.assign({ Object, Promise, Etirements: E, Seance, Rendu: { rendreEtirementsFinis: (c, v) => faits.push(v.titre + ' : ' + v.phrase) }, guide: { id: 'a', passes: {} }, questionnaire: null,
      seance: { gestes: [{ geste: 'etirements' }], exercices: [{ exercise_slug: 'etirement_ischios', series: [q('a', true)] }] },
      enEdition: () => false, Deraille: { seanceFaiteLe: () => false }, laSeanceDAujourdhui: () => ({ routine: { nom: 'Bas A' } }), fermerVoile: () => { app.guide = null; } }, o);
    app.terminerSeance = async () => { faits.push('terminée'); if (!o || !o.garde) app.seance = null; if (o && o.question) app.questionnaire = {}; };
    app.abandonnerSeance = async () => { faits.push('abandonnée'); app.seance = null; };
    await bac(app, ['suiteDuGuide']).suiteDuGuide();
    return faits;
  };
  const avec = (exercices, gestes) => ({ seance: { gestes: gestes || [{ geste: 'etirements' }], exercices } });
  test('le dernier tenu : la séance se termine seule, et la séance du programme reste à faire', async () => {
    expect(await jouer()).toEqual(['terminée', 'Terminé : Noté dans ton historique. Bas A reste ta prochaine séance.']);
  });
  test('DISCRIMINANT — rien tenu, rien n’est noté', async () => {
    const o = avec([{ exercise_slug: 'etirement_ischios', series: [{ id: 'a', validee_a: null }] }]); o.guide = { id: 'a', passes: { a: true } };
    expect(await jouer(o)).toEqual(['abandonnée', 'Étirements : Aucun étirement tenu. Rien n’est noté.']);
  });
  test('un squat ajouté, le bloc de fin de séance, ou une séance qu’on modifie : on revient à la séance, rien ne se termine', async () => {
    const fait = [{ id: 'a', validee_a: 'x' }];
    expect(await jouer(avec([{ exercise_slug: 'etirement_ischios', series: fait }, { exercise_slug: 'squat_barre', series: [{ id: 'z', validee_a: null }] }]))).toEqual([]);
    expect(await jouer(avec([{ exercise_slug: 'etirement_ischios', series: fait }], []))).toEqual([]);
    expect(await jouer({ enEdition: () => true })).toEqual([]);
  });
  test('l’autre fenêtre a la main, ou une question de l’inscription s’ouvre : « Terminé » ne se pose pas dessus', async () => {
    expect(await jouer({ garde: true })).toEqual(['terminée']);
    expect(await jouer({ question: true })).toEqual(['terminée']);
  });
});

describe('le compte s’en va pendant un côté tenu (R152-1)', () => {
  const monter = () => {
    const croix = { hidden: true }, faits = [];
    const app = { Date, clearTimeout: (n) => faits.push('arrêté ' + n), setTimeout: () => { faits.push('relancé'); return 8; }, Etirements: E, guide: { id: 'a', passes: {}, depart: Date.now(), tic: Date.now(), vu: 'tient0' }, etirer: {}, minuteurGuide: 7,
      seance: null, voileOuvert: {}, apresVoile: null, $: () => croix, fermerVoile: () => { faits.push('fermé'); } };
    return { app, croix, faits };
  };
  test('DISCRIMINANT — le guide se lâche, le chrono s’arrête, la croix revient', () => {
    const { app, croix, faits } = monter();
    bac(app, ['lacherLesEtirements', 'arreterMinuteurGuide']).lacherLesEtirements();
    expect([app.guide, app.etirer, app.minuteurGuide, croix.hidden]).toEqual([null, null, null, false]);
    expect(faits).toEqual(['arrêté 7']);
    expect(extraire('oublierLaMemoireDuCompte')).toMatch(/lacherLesEtirements\(\);[^}]*?fermerVoile\(\)/);
    expect(extraire('ouvrirLeGuide')).toMatch(/ouvrirVoile\(\$\('feuille-seance'\), lacherLesEtirements\)/);
  });
  test('la série n’existe plus : la feuille se ferme une fois, le chrono ne se relance pas', () => {
    const { app, faits } = monter();
    bac(app, ['battreLeGuide', 'vueDuGuide']).battreLeGuide();
    expect(faits).toEqual(['fermé']);
  });
});

describe('les mots', () => {
  test('ni promesse, ni mot de soin', () => {
    expect(JSON.stringify([E.MOTS, E.ORDRE.map(E.guideDe)])).not.toMatch(/récup|courbature|blessure|posture|souplesse|échauff|douleur|bravo/i);
  });
});
