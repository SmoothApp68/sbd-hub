/** @jest-environment jsdom */
// T02 Q29 (23/12/2026) — « Changer des petits exercices » à la fin d'un bloc (delta 2026-12-23-changer-des-petits-exercices).
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'palier', 'moteur', 'periode', 'profil', 'bilan', 'seance', 'faits', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = globalThis.THGenerateur;

const fiche = (nom, equipement, mouvement, schema, prim, extra) => Object.assign({ nom, equipement, mouvement, schema_mouvement: schema,
  muscles_primaires: prim, muscles_secondaires: [], mesure: 'charge_reps' }, extra || {});
const CAT = {
  squat_barre: fiche('Squat (Barre)', 'barre', 'squat', 'accroupir', ['quadriceps'], { muscles_secondaires: ['fessiers', 'adducteurs'] }),
  elevation_laterale_poulie: fiche('Élévation Latérale (Poulie)', 'poulie', 'elevation_laterale', 'isolation_epaules', ['deltoide_lateral']),
  elevation_laterale_haltere: fiche('Élévation Latérale (Haltère)', 'haltere', 'elevation_laterale', 'isolation_epaules', ['deltoide_lateral']),
  leg_curl_assis: fiche('Leg Curl Assis', 'machine', 'leg_curl_assis', 'flechir_genou', ['ischio_jambiers']),
  leg_curl_allonge_machine: fiche('Leg Curl Allongé', 'machine', 'leg_curl_allonge', 'flechir_genou', ['ischio_jambiers']),
  leg_curl_haltere: fiche('Leg Curl (Haltère)', 'haltere', 'leg_curl_assis', 'flechir_genou', ['ischio_jambiers']),
  curl_biceps_barre_ez: fiche('Curl Biceps (Barre EZ)', 'barre', 'curl', 'isolation_bras', ['biceps']),
  curl_biceps_haltere: fiche('Curl Biceps (Haltère)', 'haltere', 'curl', 'isolation_bras', ['biceps'])
};
const ligne = (slug, o) => Object.assign({ exercise_slug: slug, groupe_superset: null, series: [{ type_serie: 'travail', reps: 10 }] }, o || {});
const base = (o) => Object.assign({
  bloc: { id: 'b1', exercices: ['squat_barre'] }, catalogue: CAT, profil: { materiel: 'salle_complete', anciennete: '3_a_5_ans', objectif: 'muscle' },
  routines: [{ id: 'r1', exercices: ['squat_barre', 'elevation_laterale_poulie', 'leg_curl_assis'].map((s) => ligne(s)) },
             { id: 'r2', exercices: [ligne('elevation_laterale_poulie'), ligne('curl_biceps_barre_ez')] }],
  faits: {}, refus: [], deja: false }, o || {});
const paires = (o) => { const p = G.petitsExercicesAChanger(base(o)); return p && p.exercices.map((x) => x.slug + '>' + x.vers); };

describe('petitsExercicesAChanger', () => {
  test('les isolations, chacune une fois avec toutes ses routines ; jamais la barre ; la moitié au plus', () => {
    const p = G.petitsExercicesAChanger(base());
    expect(p.exercices.map((x) => [x.slug, x.vers, x.routines])).toEqual([
      ['elevation_laterale_poulie', 'elevation_laterale_haltere', ['r1', 'r2']],
      ['leg_curl_assis', 'leg_curl_allonge_machine', ['r1']],
      ['curl_biceps_barre_ez', 'curl_biceps_haltere', ['r2']]]);
    expect(p.max).toBe(1);
  });
  test('jamais fait : une liste du coach ; déjà fait dans l’année : lui d’abord', () => {
    expect(paires()).toContain('leg_curl_assis>leg_curl_allonge_machine');
    expect(paires({ faits: { leg_curl_haltere: { faitDans12Mois: true, derniere: '2026-10-01T10:00:00Z' } } })).toContain('leg_curl_assis>leg_curl_haltere');
  });
  test('un exercice du bloc, une priorité, un écarté, un exercice déjà au programme : pas proposé', () => {
    expect(paires({ bloc: { id: 'b1', exercices: ['leg_curl_assis'] } })).not.toContain('leg_curl_assis>leg_curl_allonge_machine');
    expect(paires({ profil: Object.assign({}, base().profil, { priorites: ['leg_curl_assis'] }) })).not.toContain('leg_curl_assis>leg_curl_allonge_machine');
    expect(paires({ profil: Object.assign({}, base().profil, { exercices_ecartes: ['elevation_laterale_haltere'] }) }).join()).not.toMatch(/elevation/);
    const r = base().routines; r[0].exercices.push(ligne('elevation_laterale_haltere'));
    expect(paires({ routines: r }).join()).not.toMatch(/elevation/);
  });
  test('rien à changer, débutant, bloc déjà servi : null (le lien n’existe pas)', () => {
    expect(paires({ routines: [{ id: 'r1', exercices: [ligne('squat_barre')] }] })).toBeNull();
    expect(paires({ profil: { materiel: 'salle_complete', anciennete: 'moins_1_an' } })).toBeNull();
    expect(paires({ deja: true })).toBeNull();
    expect(paires({ bloc: null })).toBeNull();
  });
  test('un seul exercice : un changement possible, et la phrase ne parle pas de moitié', () => {
    const p = G.petitsExercicesAChanger(base({ routines: [{ id: 'r', exercices: [ligne('leg_curl_assis')] }] }));
    expect(p.max).toBe(1);
    expect(p.aide).not.toMatch(/moitié/);
  });
  test('un superset garde sa paire ; une paire que la personne a séparée ne se recrée pas', () => {
    const rts = [{ id: 'r', exercices: [ligne('leg_curl_assis', { groupe_superset: 1 }), ligne('curl_biceps_barre_ez', { groupe_superset: 1 })] }];
    expect(paires({ routines: rts })).toEqual(['leg_curl_assis>leg_curl_allonge_machine', 'curl_biceps_barre_ez>curl_biceps_haltere']);
    expect(paires({ routines: rts, refus: [['leg_curl_allonge_machine', 'curl_biceps_barre_ez']] })).toEqual(['curl_biceps_barre_ez>curl_biceps_haltere']);
    expect(rts[0].exercices[0].groupe_superset).toBe(1);
  });
  test('une dégressive ne va pas sur un matériel sans charge', () => {
    const cat = Object.assign({}, CAT, { curl_elastique: fiche('Curl Biceps (Élastique)', 'elastique', 'curl', 'isolation_bras', ['biceps']) });
    const faits = { curl_elastique: { faitDans12Mois: true, derniere: '2026-10-01T10:00:00Z' } };
    const avec = (type) => paires({ catalogue: cat, faits, routines: [{ id: 'r', exercices: [ligne('curl_biceps_barre_ez', { series: [{ type_serie: type, reps: 10 }] })] }] });
    expect(avec('travail')).toEqual(['curl_biceps_barre_ez>curl_elastique']);
    expect(avec('degressive')).toEqual(['curl_biceps_barre_ez>curl_biceps_haltere']);
  });
  test('deux petits exercices ne reçoivent jamais le même remplaçant', () => {
    const cat = Object.assign({}, CAT, { curl_biceps_poulie: fiche('Curl Biceps (Poulie)', 'poulie', 'curl', 'isolation_bras', ['biceps']) });
    const v = paires({ catalogue: cat, routines: [{ id: 'r', exercices: [ligne('curl_biceps_barre_ez'), ligne('curl_biceps_poulie')] }] }).map((x) => x.split('>')[1]);
    expect(new Set(v).size).toBe(v.length);
  });
});

describe('la feuille', () => {
  test('rien n’est choisi d’avance ; le plafond bloque ; le bouton rend les choix', () => {
    window.eval(fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8'));
    const cible = document.createElement('div'), recu = [];
    const petits = Object.assign(G.petitsExercicesAChanger(base()), {});
    window.THRendu.rendreFeuillePetitsExercices(cible, { dossier: 'D', petits, compte: G.compteDesPetits, surChanger: (s) => recu.push(s), surGarder: () => {} });
    const lignes = [...cible.querySelectorAll('.petits-ligne')], b = (i, k) => lignes[i].querySelectorAll('button')[k];
    expect(lignes.map((l, i) => b(i, 0).getAttribute('aria-pressed'))).toEqual(['true', 'true', 'true']);
    expect(cible.querySelector('.petits-valider').disabled).toBe(true);
    expect(cible.querySelector('.petits-compte').textContent).toBe('0 changement sur 1 possible.');
    b(1, 1).click();
    expect(b(0, 1).disabled).toBe(true);
    cible.querySelector('.petits-valider').click();
    expect(recu).toEqual([['leg_curl_assis']]);
    b(1, 0).click();
    expect(b(0, 1).disabled).toBe(false);
  });
});
