// 23/12/2026 — les écrans revus sur maquette (revue des écrans : F07, F08, F24, M23, M24). Delta : 2026-12-23-sept-ecrans.md.
// jsdom : `rendu.js` se termine par `this`.
require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/routines.js');
const Import = require('../../v2/js/importhevy.js');
const Construction = require('../../v2/js/construction.js');
require('../../v2/js/rendu.js');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const Rendu = window.THRendu;
const rien = () => {};
const extraire = (nom) => APP.match(new RegExp('\\n  (?:async )?function ' + nom + '\\([\\s\\S]*?\\n  \\}'))[0];
const noeud = () => document.createElement('div');

describe('F08 — la barre de repos à 360 px', () => {
  const vue = (x) => Object.assign({ restant: 60, cible: 120, pas: 15, sourdine: false, question: null, surAjuster: rien, surSourdine: rien, surPasser: rien }, x);
  test('la cible vit SOUS le chrono, hors de la rangée des boutons ; un seul mot dit d’où elle vient', () => {
    const c = noeud();
    Rendu.rendreRepos(c, vue({ conseille: true }));
    const h = c.querySelector('.repos-h');
    expect(Array.from(h.children).map((n) => n.className.split(' ')[0])).toEqual(['repos-tps', 'repos-b', 'repos-b', 'repos-b', 'discret']);
    expect(c.querySelector('.repos-tps .repos-c').textContent).toBe('conseillé 2:00');
    Rendu.rendreRepos(c, vue({ conseille: false }));
    expect(c.querySelector('.repos-c').textContent).toBe('cible 2:00');
  });
});

describe('F07 — la première lecture du compte sur ce téléphone', () => {
  function app(etat) {
    const zone = noeud(), principal = noeud();
    principal.appendChild(zone);
    const ctx = Object.assign({
      Object, userId: () => 'u1', lectureDuCompte: { faite: false, manquee: null, part: 0 }, local: { seances: [] }, routines: [], seance: null,
      Cache: { estBloquee: () => false, estLecteur: () => false }, ecranCourant: 'profil', $: () => zone, Rendu, reessayerLaPremiereLecture: rien, ouvrirSeanceLibre: rien
    }, etat);
    vm.createContext(ctx);
    vm.runInContext(APP.match(/\n  var VUES_DE_L_HISTORIQUE = .*/)[0], ctx);
    ['premiereLecture', 'poserLaPremiereLecture'].forEach((n) => vm.runInContext(extraire(n), ctx));
    return { ctx, zone, principal };
  }

  test('attente, échec, reçu : un seul état ; jamais « 0 séance » avant la réponse du serveur', () => {
    const lit = (e) => app(e).ctx.premiereLecture();
    expect(lit()).toBe('attente');
    expect(lit({ lectureDuCompte: { faite: false, manquee: 'reseau' } })).toBe('echec');
    // Un compte vraiment vide, déjà lu : ses écrans normaux, même quand la synchronisation du jour échoue.
    expect(lit({ lectureDuCompte: { faite: true, manquee: 'reseau' } })).toBeNull();
    expect(lit({ local: { seances: [{ id: 's' }] }, lectureDuCompte: { faite: false, manquee: 'panne' } })).toBeNull();
    expect(lit({ userId: () => null })).toBeNull();
    // Une autre fenêtre écrit : sa carte « Utiliser ici » passe devant.
    expect(lit({ Cache: { estLecteur: () => true } })).toBeNull();
  });

  test('le panneau ne se pose que sur un écran qui raconte l’historique ; Programme garde ses routines', () => {
    const pose = (e) => { const a = app(e); a.ctx.poserLaPremiereLecture(true); return a.principal.getAttribute('data-lecture'); };
    ['liste', 'profil', 'progression', 'records', 'saisie', 'exercice'].forEach((ecranCourant) => expect(pose({ ecranCourant })).toBe('attente'));
    ['seance', 'reglages', 'fil', 'import', 'questionnaire', 'connexion'].forEach((ecranCourant) => expect(pose({ ecranCourant })).toBeNull());
    expect(pose({ ecranCourant: 'saisie', routines: [{ id: 'r' }] })).toBeNull();
  });

  test('il ne se retire qu’avec l’écran redessiné (`montrer`), jamais sous un « 0 séance » d’avant', () => {
    const a = app();
    a.ctx.poserLaPremiereLecture(true);
    a.ctx.lectureDuCompte.faite = true;
    a.ctx.poserLaPremiereLecture();
    expect(a.principal.getAttribute('data-lecture')).toBe('attente');
    a.ctx.poserLaPremiereLecture(true);
    expect(a.principal.getAttribute('data-lecture')).toBeNull();
    expect(a.zone.hidden).toBe(true);
  });

  test('la barre avance sans redessiner ; la panne dit sa cause et propose « Réessayer »', () => {
    const c = noeud(), essais = [];
    Rendu.rendrePremiereLecture(c, { etat: 'attente', part: 0.2 });
    const barre = c.querySelector('.pl-barre i');
    Rendu.rendrePremiereLecture(c, { etat: 'attente', part: 0.6 });
    expect(c.querySelector('.pl-barre i')).toBe(barre);
    expect(barre.style.width).toBe('60%');
    expect(c.querySelector('button')).toBeNull();
    Rendu.rendrePremiereLecture(c, { etat: 'echec', panne: false, surReessayer: () => essais.push(1), surSeanceLibre: rien });
    expect(c.textContent).toMatch(/Tes séances ne sont pas arrivées\.Le réseau ne répond pas\. Rien n’est perdu/);
    expect(Array.from(c.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Réessayer', 'Séance libre']);
    c.querySelector('.pl-reessayer').click();
    expect(essais).toEqual([1]);
    Rendu.rendrePremiereLecture(c, { etat: 'echec', panne: true, surReessayer: rien, surSeanceLibre: null });
    expect(c.textContent).toMatch(/Le serveur ne répond pas\./);
    expect(c.querySelectorAll('button').length).toBe(1);
  });

  test('une coupure se reconnaît aussi sur iPhone (« Load failed », Safari)', () => {
    ['Load failed', 'TypeError: Load failed', 'Failed to fetch', 'NetworkError when attempting to fetch resource.', 'The Internet connection appears to be offline.']
      .forEach((t) => expect(Modele.estErreurReseau(t)).toBe(true));
    ['permission denied for table sets', 'JWT expired'].forEach((t) => expect(Modele.estErreurReseau(t)).toBe(false));
  });
});

describe('F24 — l’aperçu d’un import', () => {
  const vue = (x) => Object.assign({ etape: 'apercu', titre: '2 séances trouvées', periode: '', noms: [{ nom: 'Machine bleue', aide: '6 séries' }], titreNoms: '1 exercice à rattacher',
    lignes: [{ titre: 'Push', quand: '', sous: '', coche: true }, { titre: 'Pull', quand: '', sous: '', coche: true, duree: '9 h 42', sansFin: true }],
    bouton: { libelle: 'Importer 2 séances', actif: false }, attend: 'Le bouton attend.', surCocher: rien, surChoisirNom: rien, surImporter: rien, surChoisirFin: rien }, x);
  test('ce qui bloque, puis le bouton, puis la liste repliée ; ouverte, elle le reste quand on coche', () => {
    const c = noeud();
    Rendu.rendreImport(c, vue());
    const rang = (s) => Array.from(c.children).findIndex((n) => n.matches(s));
    expect(rang('.imp-rattacher')).toBeGreaterThan(0);
    expect(rang('.imp-importer')).toBeGreaterThan(rang('.imp-rattacher'));
    expect(rang('.imp-liste')).toBeGreaterThan(rang('.imp-attend'));
    const liste = c.querySelector('.imp-liste');
    expect(liste.open).toBe(false);
    expect(liste.querySelector('summary').textContent).toBe('Voir les 2 séances, une par une · 1 durée à vérifier');
    expect(liste.querySelectorAll('.imp-seance').length).toBe(2);
    liste.open = true;
    Rendu.rendreImport(c, vue());
    expect(c.querySelector('.imp-liste').open).toBe(true);
  });
  test('ce que la liste repliée cacherait se dit au-dessus du bouton', () => {
    const l = (...v) => v.map((verdict) => ({ verdict }));
    expect(Import.constats(l('nouvelle', 'nouvelle'))).toEqual([]);
    expect(Import.constats(l('deja_la'))).toEqual(['Déjà dans l’app : rien de nouveau à importer.']);
    expect(Import.constats(l('deja_la', 'deja_la', 'nouvelle', 'meme_seance'))).toEqual(['Déjà dans l’app : 2 séances, laissées telles quelles.',
      'Une séance est sans doute déjà dans l’app : je l’ai décochée, vérifie-la en dessous.']);
    const c = noeud();
    Rendu.rendreImport(c, vue({ constats: ['Déjà dans l’app : rien de nouveau à importer.'] }));
    const rang = (s) => Array.from(c.children).findIndex((n) => n.matches(s));
    expect(rang('.imp-constat')).toBeGreaterThan(0);
    expect(rang('.imp-importer')).toBeGreaterThan(rang('.imp-constat'));
  });
});

describe('M23 — l’aperçu du programme construit', () => {
  const vue = (x) => Object.assign({ titre: 'Ton programme', voix: ['Devant.'], construction: ['Derrière.'], routines: [], libelleCreer: 'Créer ces 3 routines', surCreer: rien, surPasMaintenant: rien }, x);
  test('les explications sont repliées derrière une ligne qui s’ouvre et le reste au redessin ; le pied est collé', () => {
    const c = noeud();
    Rendu.rendreApercuProgramme(c, vue());
    const plis = c.querySelector('.ap-construit');
    expect(plis.open).toBe(false);
    expect(plis.querySelector('summary').textContent).toBe('Comment il est construit');
    expect(plis.textContent).toMatch(/Derrière\./);
    expect(Array.from(c.querySelectorAll('.apercu-voix')).map((n) => n.textContent)).toEqual(['Devant.']);
    expect(c.querySelector('.pied-colle .apercu-creer')).not.toBeNull();
    plis.open = true;
    Rendu.rendreApercuProgramme(c, vue());
    expect(c.querySelector('.ap-construit').open).toBe(true);
    Rendu.rendreApercuProgramme(c, vue({ construction: [] }));
    expect(c.querySelector('.ap-construit')).toBeNull();
  });
  test('un muscle sous le repère bas de la semaine se dit devant, pas derrière', () => {
    const P = Modele.PLANCHER_DE_SERIES, sous = Construction.unMuscleSousLePlancher;
    expect(sous({ ecarts: [{ texte: 'les épaules', valeur: P - 1 }] })).toBe(true);
    expect(sous({ ecarts: [{ texte: 'les épaules', valeur: P }] })).toBe(false);
    expect(sous({ ecarts: [] })).toBe(false);
    expect(sous(null)).toBe(false);
  });
});

describe('M24 — la bande de la semaine : un nom se lit en entier', () => {
  const J = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  const bande = (noms, aujourdhui) => {
    const c = noeud();
    Rendu.rendreCarteSemaine(c, { bande: J.map((jour, i) => ({ jour, routine: noms[i] || null })), aujourdhui, faits: [] });
    return { liste: c.querySelector('.semaine-bande').classList.contains('en-liste'), noms: Array.from(c.querySelectorAll('.semaine-r')).map((n) => n.textContent) };
  };
  test('sept noms courts : sept colonnes', () => {
    expect(bande(['Haut A', 'Bas A', 'Push', 'Pull', 'Jambes', 'Full A', 'Haut B'], 2)).toEqual({ liste: false, noms: ['Haut A', 'Bas A', 'Push', 'Pull', 'Jambes', 'Full A', 'Haut B'] });
  });
  test('un seul nom long : une ligne par jour, le nom entier, les jours de repos retirés sauf aujourd’hui', () => {
    expect(bande(['Haut du corps lourd — priorité dos', null, null, 'Push'], 2)).toEqual({ liste: true, noms: ['Haut du corps lourd — priorité dos', '—', 'Push'] });
    expect(bande(['Quadriceps'], 0).liste).toBe(true);
  });
});
