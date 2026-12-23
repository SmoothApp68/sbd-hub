'use strict';
// 23/12/2026 — les défauts restants du social (REN2-5, REN2-9, REN2-11, APP1-8b, XSS-4).
const fs = require('fs');
const path = require('path');
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); return app.slice(i, app.indexOf('\n  }\n', i) + 5); };
const Social = require('../../v2/js/social.js');

test('« Se comparer » : la réponse d’une période quittée ne remplace pas celle qui est cochée, échec compris', async () => {
  const a = { profil: { id: 'lui' }, periode: 'annee' }, attente = [];
  const f = new Function('social', 'Social', 'Donnees', 'faits', 'corpus', 'aLaBarreSocial', 'nomSocial', 'publierScoresForce', 'erreurSociale', 'dessinerAmi',
    extraire('chargerComparaison') + 'return chargerComparaison;')(
    { ami: a }, { bornesDePeriode: (p) => ({ de: p, a: p }), periodeDeLaBase: (x) => ({ nom: x, exercices: {} }), periodeDesLignes: () => ({ exercices: {} }), comparaisonPeriode: (moi, lui) => lui.nom },
    { socialPeriode: (id, de) => new Promise((oui, non) => attente.push({ de, oui, non })) }, { seriesComptees: () => [] }, () => {}, () => false, String, async () => {}, () => 'raté', () => {});
  const p1 = f(a); a.periode = 'semaine'; const p2 = f(a); a.periode = 'mois'; const p3 = f(a);
  attente[2].oui('mois'); await p3;
  attente[0].oui('annee'); attente[1].non(new Error('x')); await p1; await p2;
  expect([a.comparatif, a.message]).toEqual(['mois', undefined]);
});

test('un commentaire pas supprimé : la raison reste, rien n’est relu', async () => {
  const comm = { liste: [] }, lues = [];
  await new Function('comm', 'Donnees', 'phraseDuReseau', 'console', 'texteErreur', 'dessinerCommentaires', 'chargerCommentaires',
    extraire('supprimerCommentaire') + 'return supprimerCommentaire(1);')(
    comm, { supprimerCommentaire: async () => { throw new Error('réseau'); } }, (x) => 'Il faut le réseau pour ' + x + '.', { warn() {} }, String, () => {}, async () => { lues.push(1); });
  expect(comm.erreur).toBe('Il faut le réseau pour supprimer ce commentaire.');
  expect(lues).toEqual([]);
});

test('le pseudo « constructor » se suit comme un autre, et un exercice de ce nom se lit', () => {
  const f = new Function('Social', 'poserGesteSocial', 'allerAmi', extraire('personneDeRecherche') + 'return personneDeRecherche;')(Social, () => {}, () => {});
  const vide = { abonnements: [], demandesEnvoyees: [], abonnes: [] };
  expect(f({ pseudo: 'constructor' }, vide).bouton.texte).toBe('Suivre');
  expect(Social.detailParExercice([{ exercise_slug: 'constructor', rang: 1 }])[0].series).toHaveLength(1);
});

test('tant que les séances d’un ami ne sont pas lues, aucun chiffre ; « ← Retour » oublie l’invitation', () => {
  expect(extraire('rendreAmi')).toMatch(/seances: null \}/);
  expect(extraire('vueDeLAmi')).toMatch(/if \(a\.seances\) vue\.mois =/);
  expect(app).toMatch(/\$\('btn-retour-invitation'\)\.addEventListener\('click', sortirDeLInvitation\)/);
});

test('un titre coupé au milieu d’un emoji reste un texte valable (sinon la base refuse la séance pour toujours)', () => {
  require('../../v2/js/modele.js');
  const Modele = global.THModele || require('../../v2/js/modele.js');
  const long = 'a'.repeat(119) + '💪 suite';
  expect(Modele.couperTexte(long, 120)).toBe('a'.repeat(119));
  expect(Modele.couperTexte('a'.repeat(118) + '💪 suite', 120)).toBe('a'.repeat(118) + '💪');
  expect(Modele.couperTexte('court', 120)).toBe('court');
  const seance = fs.readFileSync(path.join(__dirname, '../../v2/js/seance.js'), 'utf8');
  expect(seance).toMatch(/couperTexte\(t, max\)/);
});

test('le fil déjà à l’écran y reste pendant sa relecture ; une lecture ratée le dit', async () => {
  const jouer = async (ecran, lecture) => {
    const social = { fil: [{ session_id: 'ancien' }], urlsPhotos: {}, jeton: 0, horloge: 1 }, vus = [];
    const f = new Function('social', 'ecranCourant', 'montrer', 'Routeur', 'ouvrirEcranSocial', 'dessinerFil', 'chargerLiens', 'publierScoresForce', 'lireLePointDActivite', 'Donnees', 'Social', 'medaillesDe', 'erreurSociale', 'texteErreur',
      extraire('rendreFil') + 'return rendreFil;')(
      social, ecran, () => {}, {}, () => {}, () => vus.push(social.fil && social.fil.map((l) => l.session_id)), async () => {}, async () => {}, () => {},
      { socialFilComplet: lecture }, { filRange: (x) => x }, async () => [], () => 'raté', String);
    await f();
    return { vus, erreur: social.erreurFil };
  };
  const neuf = async () => [{ session_id: 'neuf' }], rate = async () => { throw new Error('réseau'); };
  expect((await jouer('fil', neuf)).vus).toEqual([['ancien'], ['neuf']]);
  expect((await jouer('guilde', neuf)).vus).toEqual([null, ['neuf']]);
  expect(await jouer('fil', rate)).toEqual({ vus: [['ancien'], null], erreur: 'raté' });
});
