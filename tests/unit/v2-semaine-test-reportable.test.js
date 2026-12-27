'use strict';
// MOTEUR §9.32, delta du 23/12/2026 : la semaine de mesure commence aujourd'hui ou le lundi qui suit.
const fs = require('fs');
const path = require('path');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
}
const { ajouterJours } = (require('../../v2/js/modele.js'), require('../../v2/js/semaine.js'), require('../../v2/js/moteur.js'));

function monter(aujourdhui, dejaPose) {
  const journal = { ecrits: [], paris: [], blocs: [], rendus: 0 };
  const lancer = new Function('J', 'ajouterJours', 'journal', 'dejaPose', `
    var local = { blocs: [] }, routines = [], profil = {};
    var testDesCartes = function () { return dejaPose; };
    var jourDuJour = function () { return J; };
    var ecrireTest = async function (t) { journal.ecrits.push(t); };
    var poserLesParisDeTest = async function (t) { journal.paris.push(t.debut); };
    var rendreSaisie = function () { journal.rendus++; };
    var Moteur = { ajouterJours: ajouterJours, blocEnCours: function () { return { id: 'b1' }; }, blocAPhases: function () { return false; }, blocSuivant: function () { return { zone: 'mix' }; } };
    var creerBloc = async function (b) { journal.blocs.push(b.debut); };
    var idUtilisateur = function () { return 'u'; };
    var effortDuBlocSuivant = function () { return 'garder'; };
    var uuid = function () { return 'x'; };
    ${extraire('blocDApres')}
    ${extraire('lancerLaSemaineDeTest')}
    return lancerLaSemaineDeTest;
  `)(aujourdhui, ajouterJours, journal, dejaPose || null);
  return { lancer, journal };
}

describe('semaine de mesure : aujourd’hui ou lundi prochain', () => {
  test('sans date : elle commence aujourd’hui et pose ses paris tout de suite', async () => {
    const { lancer, journal } = monter('2026-12-23');
    await lancer('d1');
    expect(journal.ecrits[0]).toMatchObject({ debut: '2026-12-23', fin: '2026-12-29', le: '2026-12-23' });
    expect(journal.paris).toEqual(['2026-12-23']);
    expect(journal.blocs).toEqual(['2026-12-30']);
  });

  test('lundi prochain : dates décalées, aucun pari avant ce jour, le bloc suivant suit', async () => {
    const { lancer, journal } = monter('2026-12-23');
    await lancer('d1', '2026-12-28');
    expect(journal.ecrits[0]).toMatchObject({ debut: '2026-12-28', fin: '2027-01-03', le: '2026-12-23' });
    expect(journal.paris).toEqual([]);
    expect(journal.blocs).toEqual(['2027-01-04']);
  });

  test('une semaine déjà posée n’est pas reposée', async () => {
    const { lancer, journal } = monter('2026-12-23', { fin: '2027-01-03' });
    await lancer(null, '2026-12-28');
    expect(journal.ecrits).toEqual([]);
  });

  test('les paris d’une semaine prévue se posent à sa première séance', () => {
    expect(extraire('creerSeance')).toMatch(/T\.debut <= auj && T\.fin >= auj\) await poserLesParisDeTest\(T\)/);
  });
});

describe('annuler la semaine de mesure', () => {
  async function annuler(test, blocs) {
    const poses = [];
    const faire = new Function('J', 'test', 'blocs', 'poses', `
      var local = { blocs: blocs };
      var testDesCartes = function () { return test; };
      var jourDuJour = function () { return J; };
      var instantDuJour = function () { return 't'; };
      var ecrireTest = async function () {};
      var poserBloc = async function (b) { poses.push(b); };
      var rendreSaisie = function () {};
      ${extraire('annulerLaSemaineDeTest')}
      return annulerLaSemaineDeTest;
    `)('2026-12-23', test, blocs, poses);
    await faire();
    return poses;
  }
  const phase = (o) => Object.assign({ id: 'b2', precedent: 'b1', statut: 'en_cours', debut: '2027-01-04' }, o);

  test('la phase reculée et pas commencée revient à aujourd’hui', async () => {
    const poses = await annuler({ bloc: 'b1' }, [phase()]);
    expect(poses).toEqual([expect.objectContaining({ id: 'b2', debut: '2026-12-23' })]);
  });
  test('une phase déjà commencée, une autre lignée ou une mesure sans phase ne bougent pas', async () => {
    expect(await annuler({ bloc: 'b1' }, [phase({ debut: '2026-12-23' })])).toEqual([]);
    expect(await annuler({ bloc: 'b1' }, [phase({ precedent: 'autre' })])).toEqual([]);
    expect(await annuler({ bloc: null }, [phase()])).toEqual([]);
  });
});
