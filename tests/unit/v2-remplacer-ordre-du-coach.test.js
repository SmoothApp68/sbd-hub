//
// 23/12/2026 — L'ORDRE DES REMPLAÇANTS (delta « remplacer-ordre-du-coach », revue des écrans M59 et M60). Un exercice jamais fait se range par la
// liste du coach, plus par ordre alphabétique : UNE fonction, `Generateur.rangDuRemplacant`, pour « Remplacer », « Je n'en veux pas »,
// « Machine prise » et « Changer un accessoire ». Le catalogue est le vrai (855 fiches).
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'periode', 'palier', 'moteur', 'profil', 'seance', 'generateur', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const M = globalThis.THModele, S = globalThis.THSeance, G = globalThis.THGenerateur, R = globalThis.THRendu;
const cat = M.indexerExercices(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-fiches-2026-12-11.json'), 'utf8')));
const MUSCLE = { objectif: 'muscle', anciennete: 'plus_5_ans' };
const ordre = (slug, profil, o) => {
  const x = o || {};
  return S.freresProposes(slug, cat, x.faits || {}, x.presents || [], x.hors || null, x.choisis || {},
    G.rangDuRemplacant(cat, slug, profil || MUSCLE, x.poste)).map((f) => f.slug);
};
const equip = (s) => cat[s].equipement;
const PROFILS = ['force', 'muscle', 'les_deux', 'calisthenie', 'forme', null].reduce((l, objectif) =>
  l.concat(['moins_1_an', '1_a_3_ans', 'plus_5_ans'].map((anciennete) => ({ objectif, anciennete }))), []);

describe('« Je n’en veux pas » : le premier choix est celui d’un coach', () => {
  test.each([
    ['rowing_penche_barre', 'rowing_poulie_assis'], ['developpe_couche_barre', 'developpe_couche_haltere'],
    ['squat_barre', 'hack_squat_machine'], ['developpe_militaire_barre', 'developpe_militaire_haltere'],
    ['souleve_de_terre_roumain_barre', 'souleve_de_terre_roumain_haltere'], ['leg_curl_assis', 'leg_curl_allonge_machine'],
    ['elevation_laterale_haltere', 'elevation_laterale_poulie'], ['curl_biceps_barre_ez', 'curl_biceps_haltere']
  ])('%s → %s', (slug, attendu) => { expect(ordre(slug)[0]).toBe(attendu); });

  test('un débutant voit la machine d’abord', () => {
    expect(ordre('developpe_couche_barre', { objectif: 'muscle', anciennete: 'moins_1_an' })[0]).toBe('chest_press_machine');
  });
  test('en Force, la barre d’abord sur les trois grands mouvements', () => {
    ['squat_barre', 'developpe_couche_barre', 'souleve_de_terre_barre'].forEach((s) =>
      expect(equip(ordre(s, { objectif: 'force', anciennete: 'plus_5_ans' })[0])).toBe('barre'));
  });
  test('en calisthénie, un exercice au poids du corps reste au poids du corps', () => {
    const c = { objectif: 'calisthenie', anciennete: '1_a_3_ans' };
    expect(ordre('pompes', c)[0]).toBe('pompes_inclinees');
    ordre('tractions', c).slice(0, 3).forEach((s) => expect(M.MATERIEL_QUI_CHARGE).not.toContain(equip(s)));
  });
});

test('à la place d’un exercice chargé, aucun but ne met des anneaux, des sangles ou un élastique devant une charge', () => {
  const nu = (s) => M.MATERIEL_QUI_CHARGE.indexOf(equip(s)) < 0;
  Object.keys(cat).filter((s) => cat[s].mouvement && !nu(s)).forEach((slug) => {
    PROFILS.forEach((p) => {
      const o = ordre(slug, p), premier = o.findIndex(nu), dernier = o.map(nu).lastIndexOf(false);
      if (premier >= 0 && dernier > premier) throw new Error(slug + ' ' + JSON.stringify(p) + ' : ' + o[premier] + ' devant ' + o[dernier]);
    });
  });
});

describe('« Machine prise » : le poste est pris', () => {
  test('barre, Smith ou poulie : tout autre matériel qui se charge passe devant, en Force aussi', () => {
    ['developpe_couche_barre', 'squat_barre', 'souleve_de_terre_barre', 'extension_triceps_poulie_haute'].forEach((slug) => PROFILS.forEach((p) => {
      const memes = ordre(slug, p, { poste: true }).map((s) => equip(s) === equip(slug));
      expect(memes.indexOf(true) < 0 || memes.lastIndexOf(false) < memes.indexOf(true)).toBe(true);
    }));
  });
  test('une machine prise ne ferme pas les autres machines', () => {
    expect(ordre('leg_curl_assis', MUSCLE, { poste: true })[0]).toBe('leg_curl_allonge_machine');
  });
});

describe('ce que la personne a fait, prévu ou écarté reste devant la liste du coach', () => {
  const faits = { chest_press_decline_machine: { date: '2026-12-01' }, developpe_couche_machine_smith: { date: '2026-12-10' } };
  const existe = Object.keys(faits).filter((s) => cat[s]);
  test('déjà faits d’abord, le plus récent d’abord ; l’habitude avant tout', () => {
    const recents = existe.slice().sort((a, b) => (faits[a].date < faits[b].date ? 1 : -1));
    expect(existe.length).toBeGreaterThan(0);
    expect(ordre('developpe_couche_barre', MUSCLE, { faits }).slice(0, recents.length)).toEqual(recents);
    expect(ordre('developpe_couche_barre', MUSCLE, { faits, choisis: { pompes: { n: 3, dernier: '2026-11-01' } } })[0]).toBe('pompes');
  });
  test('déjà prévu dans la séance : jamais devant un autre', () => {
    const o = ordre('developpe_couche_barre', MUSCLE, { presents: ['developpe_couche_haltere'] });
    expect(o[o.length - 1]).toBe('developpe_couche_haltere');
  });
  test('hors du matériel de la personne : après les autres', () => {
    const o = ordre('developpe_couche_barre', MUSCLE, { hors: (s) => equip(s) !== 'haltere' });
    expect(o.slice(0, 3).every((s) => equip(s) === 'haltere')).toBe(true);
  });
});

describe('la feuille : « Le même mouvement », 5 visibles, « Voir tout »', () => {
  const feuille = (freres) => { const c = document.createElement('div'); R.rendreFeuilleMachinePrise(c, { nom: 'X', tard: null, freres, surCatalogue: () => {} }); return c; };
  const f = (nom, o) => Object.assign({ nom, fait: null, surChoisir: () => {} }, o);
  const noms = (c) => Array.from(c.querySelectorAll('.frere .mp-titre')).map((n) => n.textContent);
  const huit = 'abcdefgh'.split('').map((n) => f(n));
  test('5 noms seuls sous le titre, puis tout au toucher', () => {
    const c = feuille(huit);
    expect(c.querySelector('.meme-mouvement-t').textContent).toBe('Le même mouvement');
    expect(noms(c)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(c.textContent).not.toMatch(/frère/);
    const b = c.querySelector('.voir-tout');
    expect(b.textContent).toBe('Voir tout (8)');
    b.click();
    expect(noms(c)).toEqual('abcdefgh'.split(''));
    expect(c.querySelector('.voir-tout')).toBeNull();
  });
  test('5 ou moins : pas de « Voir tout »', () => { expect(feuille(huit.slice(0, 5)).querySelector('.voir-tout')).toBeNull(); });
  test('un exercice déjà prévu n’est jamais parmi les premiers, même s’il n’y en a que deux ; « Voir tout » le dit', () => {
    const c = feuille([f('a'), f('b', { deja: true })]);
    expect(noms(c)).toEqual(['a']);
    c.querySelector('.voir-tout').click();
    expect(noms(c)).toEqual(['a', 'b']);
    expect(c.querySelectorAll('.frere .mp-sous')[1].textContent).toBe('déjà prévu · Première fois ici');
  });
});
