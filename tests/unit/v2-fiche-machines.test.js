/** @jest-environment node */
//
// 25/12/2026 — LA FICHE DES MACHINES (specs/deltas/2026-12-25-fiche-des-machines.md) : quand elle s'ouvre, ce qu'elle dit, où se rangent le réglage et le modèle.
const fs = require('fs');
const path = require('path');
const F = require('../../v2/js/fiches-machines.js');
const Profil = require('../../v2/js/profil.js');

const R = path.join(__dirname, '../..');
const cas = (o) => Object.assign({ slug: 'chest_press_machine', neuf: true, debutant: true, faites: 0, courant: true, reglage: null, modele: null }, o);
const e = (faites, reste, groupe) => ({ faites, reste, groupe: groupe === undefined ? null : groupe });

describe('où en est la fiche', () => {
  test('⚠️ un débutant devant une machine jamais faite : ouverte, puis « note ton réglage » dès la première série, puis son réglage', () => {
    expect(F.etat(cas())).toBe('ouverte');
    expect(F.etat(cas({ faites: 1, courant: false }))).toBe('noter');
    expect(F.etat(cas({ faites: 1, courant: false, reglage: 'Cran 4' }))).toBe('reglage');
    expect(F.etat(cas({ neuf: false, reglage: 'Cran 4' }))).toBe('reglage');
  });
  test('une seule fiche ouverte : les exercices d’après n’ont que « Comment faire »', () => {
    expect(F.etat(cas({ courant: false }))).toBe('lien');
  });
  test('⚠️ les autres niveaux : jamais de fiche ouverte, « Comment faire » sur un exercice jamais fait, rien ensuite', () => {
    expect(F.etat(cas({ debutant: false }))).toBe('lien');
    expect(F.etat(cas({ debutant: false, slug: 'presse_a_cuisses' }))).toBe('lien');
    expect(F.etat(cas({ debutant: false, neuf: false }))).toBeNull();
    expect(F.etat(cas({ neuf: false }))).toBeNull();
  });
  test('rien à régler (rowing à la poulie) : aucune invitation à noter', () => {
    expect(F.etat(cas({ slug: 'rowing_poulie_assis', faites: 1 }))).toBe('lien');
  });
  test('un exercice sans fiche : le lien seul', () => { expect(F.etat(cas({ slug: 'curl_haltere' }))).toBe('lien'); });
  test('⚠️ la presse demande son modèle une fois ; la réponse ouvre sa fiche ; on peut la revoir ; après une série, plus de question', () => {
    const p = (o) => F.etat(cas(Object.assign({ slug: 'presse_a_cuisses' }, o)));
    expect(p()).toBe('modele');
    expect(p({ modele: 'presse_a_cuisses' })).toBe('ouverte');
    expect(p({ modele: 'presse_a_cuisses', rechoisir: true })).toBe('modele');
    expect(p({ modele: 'presse_a_cuisses_horizontal' })).toBe('modele');   // le programme refait a remis l'autre modèle
    expect(p({ faites: 1 })).toBe('noter');
    expect(p({ courant: false })).toBe('lien');
    expect(p({ plusieurs: true })).toBe('ouverte');   // deux presses dans la séance : voulu, aucune question sans issue
    expect(F.plusieursModeles(['presse_a_cuisses', 'dips', 'presse_a_cuisses_horizontal'], 'presse_a_cuisses')).toBe(true);
    expect(F.plusieursModeles(['presse_a_cuisses', 'dips'], 'presse_a_cuisses')).toBe(false);
    expect(F.plusieursModeles(['dips', 'dips'], 'dips')).toBe(false);
    expect(p({ neuf: false })).toBeNull();
  });
});

describe('l’exercice qui attend', () => {
  test('le premier jamais commencé ; un exercice en cours garde la place', () => {
    expect(F.exerciceQuiAttend([e(0, 3), e(0, 3)])).toBe(0);
    expect(F.exerciceQuiAttend([e(1, 2), e(0, 3)])).toBe(-1);
    expect(F.exerciceQuiAttend([e(3, 0), e(0, 3)])).toBe(1);
    expect(F.exerciceQuiAttend([e(3, 0)])).toBe(-1);
    expect(F.exerciceQuiAttend([])).toBe(-1);
  });
  test('⚠️ dans un superset, le deuxième s’ouvre après la première série du premier', () => {
    expect(F.exerciceQuiAttend([e(1, 2, 1), e(0, 3, 1), e(0, 3)])).toBe(1);
    expect(F.exerciceQuiAttend([e(1, 2, 1), e(1, 2, 1), e(0, 3)])).toBe(-1);
  });
});

describe('ce que la fiche dit', () => {
  test('⚠️ toujours régler, charger, s’installer : la charge se met avant de s’asseoir ; sans coach, rien sur la charge', () => {
    Object.keys(F.FICHES).forEach((s) => {
      expect(F.etapesDe(s).map((x) => x.cle)).toEqual(['regle', 'charge', 'place']);
      expect(F.etapesDe(s, true).map((x) => x.cle)).toEqual(['regle', 'place']);
      expect(F.etapesDe(s)[1].choix.length).toBeGreaterThan(0);
    });
  });
  test('⚠️ relue plus tard (« Comment faire »), la fiche ne renvoie jamais à la charge la plus légère sans dire « la première fois »', () => {
    Object.keys(F.FICHES).forEach((s) => F.etapesDe(s, false, true)[1].choix.forEach((c) => expect(c.texte).toMatch(/ta charge|le total.*La première fois/)));
  });
  test('la presse inclinée dit le poids du plateau, la presse assise non', () => {
    expect(F.etapesDe('presse_a_cuisses')[1].choix[0].texte).toMatch(/50 à 75 kg/);
    expect(F.etapesDe('presse_a_cuisses_horizontal')[1].choix[0].texte).not.toMatch(/plateau/);
  });
  test('⚠️ l’image de chaque fiche et de chaque modèle est dans l’app', () => {
    const slugs = Object.keys(F.FICHES).concat(F.choixDuModele('presse_a_cuisses').modeles.map((m) => m.slug));
    slugs.forEach((s) => expect([s, fs.existsSync(path.join(R, 'v2' + F.imageDe(s)))]).toEqual([s, true]));
  });
  test('⚠️ les mots : ni ordre, ni promesse, ni santé, ni mot interdit', () => {
    const tout = JSON.stringify([F.FICHES, F.AIDE, F.piedsDe('presse_a_cuisses'), F.choixDuModele('presse_a_cuisses'), F.motsDuReglage('chest_press_machine')]);
    expect(tout).not.toMatch(/tu dois|il faut|bravo|échec|palier|moteur|TrainHub|douleur|blessure|mal au|risque|brûle|maigri|perdre|protège/i);
  });
  test('« Place tes pieds » : à la presse seulement, avec d’où ça vient', () => {
    expect(F.piedsDe('presse_a_cuisses').source).toMatch(/10 à 14 personnes/);
    expect(F.piedsDe('chest_press_machine')).toBeNull();
  });
});

describe('ce que la personne note', () => {
  test('⚠️ le réglage a SA clé : la note de l’exercice reste intacte, et deux téléphones ne s’effacent rien', () => {
    const s = 'chest_press_machine', note = { texte: 'coudes bas', a: '2026-12-01' }, reglage = { texte: 'Cran 4', a: '2026-12-25' };
    const notes = { [s]: note, [F.cleDuReglage(s)]: reglage };
    expect(F.reglageNote(notes, s)).toBe('Cran 4');
    expect(F.reglageNote({ [s]: note }, s)).toBeNull();
    const ici = { notes_exercices: { [F.cleDuReglage(s)]: reglage } };
    expect(Profil.fusionnerParCle(Profil.champsEnAttente(ici, {}), { notes_exercices: { [s]: note } }, ici).notes_exercices).toEqual(notes);
  });
  test('le texte se range en une ligne, borné ; vide : rien', () => {
    expect(F.reglageAEcrire('  Cran   4 \n')).toBe('Cran 4');
    expect(F.reglageAEcrire('   ')).toBeNull();
    expect(F.reglageAEcrire('x'.repeat(200))).toHaveLength(F.REGLAGE_MAX);
  });
  test('le modèle répondu se lit par famille ; une réponse d’une autre machine ne compte pas', () => {
    const c = F.cleDuModele('presse_a_cuisses');
    expect(c).toBe(F.cleDuModele('presse_a_cuisses_horizontal'));
    expect(F.modeleRepondu({ [c]: { r: 'presse_a_cuisses_horizontal', le: '2026-12-25' } }, 'presse_a_cuisses')).toBe('presse_a_cuisses_horizontal');
    expect(F.modeleRepondu({ [c]: { r: 'chest_press_machine' } }, 'presse_a_cuisses')).toBeNull();
    expect(F.modeleRepondu({}, 'presse_a_cuisses')).toBeNull();
    expect(F.cleDuModele('chest_press_machine')).toBeNull();
  });
});
