//
// 173 (refonte « Vivant », lot 3) — l'accueil : « Prochaine séance » = la première qui reste à faire dans le tour de son dossier ;
// [Démarrer] est le même démarrage que Saisie ; pendant une séance en cours, [Continuer la séance].
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const Routines = window.THRoutines;

const R = (id, nom, rang, dossier, extra) => Object.assign({ id, nom, rang, dossier: dossier || null, exercices: [] }, extra || {});
const S = (routine_id, debut) => ({ routine_id, debut });

describe('la prochaine séance, dans l’ordre du dossier (173)', () => {
  const rs = [R('a', 'Haut A', 1, 'Prise'), R('b', 'Bas', 2, 'Prise'), R('c', 'Haut B', 3, 'Prise'), R('z', 'Autre', 4, 'Sèche')];

  test('la suivante, pas la première', () => {
    const r = Routines.routineSuivante(rs, [S('a', '2026-10-20T10:00:00Z'), S('b', '2026-10-22T10:00:00Z')]);
    expect(r.routine.id).toBe('c');
  });

  test('après la dernière du dossier, on reprend la première ; l\'ordre des séances importe peu', () => {
    const r = Routines.routineSuivante(rs, [S('c', '2026-10-24T10:00:00Z'), S('a', '2026-10-20T10:00:00Z'), S('b', '2026-10-22T10:00:00Z')]);
    expect(r.routine.id).toBe('a');
  });

  test('le dossier en cours est celui de la dernière routine faite', () => {
    const r = Routines.routineSuivante(rs.concat([R('y', 'Sèche 2', 5, 'Sèche')]), [S('a', '2026-10-20T10:00:00Z'), S('z', '2026-10-23T10:00:00Z')]);
    expect(r.routine.id).toBe('y');
  });

  test('sans séance faite, un programme a un début : la première routine de son dossier (F10) ; sans programme, rien', () => {
    expect(Routines.routineSuivante(rs, [], ['Prise'])).toEqual({ routine: rs[0], derniere: null });
    expect(Routines.routineSuivante(rs, [], ['Sèche', 'Prise']).routine.id).toBe('z');       // le construit d'abord
    expect(Routines.routineSuivante(rs, [], ['Vide', 'Prise']).routine.id).toBe('a');        // un dossier sans routine est passé
    expect(Routines.routineSuivante(rs, [], ['Vide'])).toBeNull();
    expect(Routines.routineSuivante(rs, [], [null, ''])).toBeNull();
    expect(Routines.routineSuivante(rs, [S(null, '2026-10-20T10:00:00Z')], ['Prise']).routine.id).toBe('a');   // une séance vide ne suit rien
    const arch = [R('a', 'A', 1, 'Prise', { archivee_a: '2026-01-01' }), R('b', 'B', 2, 'Prise')];
    expect(Routines.routineSuivante(arch, [], ['Prise']).routine.id).toBe('b');
  });

  test('une séance faite décide, le programme ne la double pas (F10)', () => {
    expect(Routines.routineSuivante(rs, [S('z', '2026-10-23T10:00:00Z')], ['Prise']).routine.id).toBe('z');
  });

  test('aucune séance de routine, ou une routine disparue ou archivée : pas de carte', () => {
    expect(Routines.routineSuivante(rs, [])).toBeNull();
    expect(Routines.routineSuivante(rs, [S(null, '2026-10-20T10:00:00Z'), S('fantome', '2026-10-21T10:00:00Z')])).toBeNull();
    const arch = [R('a', 'A', 1, null, { archivee_a: '2026-01-01' }), R('b', 'B', 2, null)];
    expect(Routines.routineSuivante(arch, [S('a', '2026-10-20T10:00:00Z')])).toBeNull();
  });
});

describe('la carte « Prochaine séance » (173)', () => {
  function rendre(extra) {
    const cible = document.createElement('div');
    const appels = { demarrer: [], reprendre: 0, autre: 0 };
    window.THRendu.rendreProchaineSeance(cible, Object.assign({
      routine: R('b', 'Bas', 2, 'Prise'), catalogue: [], temps: () => ({ texte: 'Environ 55 min (estimation)', court: 'environ 55 min' }),
      enCours: false,
      surDemarrer: (id) => appels.demarrer.push(id), surReprendre: () => { appels.reprendre++; }, surAutre: () => { appels.autre++; }
    }, extra || {}));
    return { cible, appels };
  }

  test('« AUJOURD’HUI », le nom, le résumé ; Démarrer lance la routine montrée, le « ⋯ » ouvre le menu (Navigation PR 2)', () => {
    const menus = [];
    const { cible, appels } = rendre({ surMenu: () => menus.push(1) });
    expect(cible.hidden).toBe(false);
    expect(cible.querySelector('.prochaine-eti').textContent).toBe('AUJOURD’HUI');
    expect(cible.querySelector('.prochaine-nom').textContent).toBe('Bas');
    expect(cible.querySelector('.prochaine-meta').textContent).toMatch(/^0 exercice · environ 55 min$/)  // D11 (11/12) : une routine sans série de travail ne dit pas « 0 série »;
    cible.querySelector('.prochaine-go').click();
    cible.querySelector('.prochaine-menu').click();
    expect(appels).toEqual({ demarrer: ['b'], reprendre: 0, autre: 0 });
    expect(menus).toEqual([1]);
    // Plus de lien « Autre routine » ni « J'ai peu de temps » sur la carte : ils sont dans le menu.
    expect(cible.querySelector('.prochaine-autre')).toBeNull();
    expect(cible.querySelector('.prochaine-peu-de-temps')).toBeNull();
  });

  test('une séance a commencé aujourd’hui : « PROCHAINE SÉANCE », le mot de Programme (M28)', () => {
    expect(rendre({ faiteAujourdhui: true }).cible.querySelector('.prochaine-eti').textContent).toBe('PROCHAINE SÉANCE');
    expect(rendre({ faiteAujourdhui: false }).cible.querySelector('.prochaine-eti').textContent).toBe('AUJOURD’HUI');
    const D = require('../../v2/js/deraille.js');
    expect(D.seanceFaiteLe([S('a', '2026-10-20T10:00:00Z')], '2026-10-20')).toBe(true);
    expect(D.seanceFaiteLe([S('a', '2026-10-20T10:00:00Z')], '2026-10-21')).toBe(false);
    expect(D.seanceFaiteLe([{ debut: null }, null], '2026-10-21')).toBe(false);
  });

  test('pendant une décharge, le compte de séries est celui de la séance allégée (M29)', () => {
    const catalogue = [{ slug: 'x', nom: 'X', mesure: 'charge_reps', muscles_primaires: ['pectoraux'] }];
    const exos = [{ exercise_slug: 'x', ordre: 1, series: [1, 2, 3, 4].map((o) => ({ ordre: o, type_serie: 'travail' })) }];
    const meta = (temps) => rendre({ routine: R('b', 'Bas', 2, 'Prise', { exercices: exos }), catalogue, temps: () => temps }).cible.querySelector('.prochaine-meta').textContent;
    expect(meta({ texte: '' })).toBe('1 exercice · 4 séries');
    expect(meta({ texte: '', seriesEnMoins: 2 })).toBe('1 exercice · 2 séries');
    expect(meta({ texte: '', seriesEnMoins: 3 })).toBe('1 exercice · 1 série');
  });

  test('pendant une séance en cours, le bouton devient « Continuer la séance »', () => {
    const { cible, appels } = rendre({ enCours: true });
    expect(cible.querySelector('.prochaine-go').textContent).toBe('Continuer la séance');
    cible.querySelector('.prochaine-go').click();
    expect(appels.reprendre).toBe(1);
    expect(appels.demarrer).toEqual([]);
  });

  test('sans routine déduite : pas de carte', () => {
    const { cible } = rendre({ routine: null });
    expect(cible.hidden).toBe(true);
    expect(cible.children.length).toBe(0);
  });
});

describe('revue de l\u2019app, P1-4 — sans routine à suivre, l\u2019accueil offre « Séance libre »', () => {
  const montrer = (extra) => {
    const cible = document.createElement('div');
    const appels = { vide: 0, autre: 0 };
    window.THRendu.rendreProchaineSeance(cible, Object.assign({ routine: null, surSeanceLibre: () => { appels.vide += 1; }, surAutre: () => { appels.autre += 1; } }, extra));
    return { cible, appels };
  };
  test('routines lues, aucune à suivre : « Séance libre » et « Choisir une routine »', () => {
    const { cible, appels } = montrer({ sansRoutine: true });
    expect(cible.hidden).toBe(false);
    expect(cible.querySelector('.prochaine-go').textContent).toBe('Séance libre');
    cible.querySelector('.prochaine-go').click();
    cible.querySelector('.prochaine-autre').click();
    expect(appels).toEqual({ vide: 1, autre: 1 });
  });
  test('routines pas encore lues (sansRoutine faux) : toujours pas de carte', () => {
    const { cible } = montrer({ sansRoutine: false });
    expect(cible.hidden).toBe(true);
    expect(cible.children.length).toBe(0);
  });
  test('app.js : sansRoutine ne vaut vrai que routines « ok », sans séance en cours ni suivante', () => {
    const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(APP).toMatch(/sansRoutine: !seance && etatRoutines\.code === 'ok' && !suivante/);
  });
});

describe('« J\u2019ai peu de temps » sur « Prochaine séance » (27/11/2026, MOTEUR §9.18)', () => {
  function rendre(extra) {
    const cible = document.createElement('div');
    const appels = { peu: [], demarrer: [], autre: 0 };
    window.THRendu.rendreProchaineSeance(cible, Object.assign({
      routine: R('b', 'Bas', 2, 'Prise'), catalogue: [], temps: () => ({ texte: '≈ 70 min (estimation)', peuDeTemps: true }),
      enCours: false,
      surDemarrer: (id) => appels.demarrer.push(id), surPeuDeTemps: (id) => appels.peu.push(id), surAutre: () => { appels.autre++; }
    }, extra || {}));
    return { cible, appels };
  }

  test('le menu « ⋯ » : « J’ai peu de temps » (même geste, pour la routine montrée), « Autre routine », « Séance libre »', () => {
    const cible = document.createElement('div');
    const faits = [];
    window.THRendu.rendreFeuilleDeGestes(cible, { titre: 'Aujourd’hui', entrees: [
      { classe: 'aujourdhui-peu-de-temps', libelle: 'J’ai peu de temps', surClic: () => faits.push('peu') },
      { classe: 'aujourdhui-autre', libelle: 'Autre routine', surClic: () => faits.push('autre') },
      { classe: 'aujourdhui-libre', libelle: 'Séance libre', surClic: () => faits.push('libre') }
    ] });
    expect(Array.from(cible.querySelectorAll('.feuille-menu button')).map((b) => b.textContent))
      .toEqual(['J’ai peu de temps', 'Autre routine', 'Séance libre']);
    cible.querySelector('.aujourdhui-peu-de-temps').click();
    cible.querySelector('.aujourdhui-autre').click();
    cible.querySelector('.aujourdhui-libre').click();
    expect(faits).toEqual(['peu', 'autre', 'libre']);
  });

  test('app.js : « J’ai peu de temps » n’entre dans le menu que sous les mêmes conditions (`temps.peuDeTemps`)', () => {
    const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    const m = APP.match(/^  function ouvrirMenuAujourdhui\(routine\)[\s\S]*?^  }/m);
    expect(m).not.toBeNull();
    expect(m[0]).toMatch(/if \(t && t\.peuDeTemps\) entrees\.push\(\{ classe: 'aujourdhui-peu-de-temps'/);
    expect(m[0]).toContain('ouvrirPeuDeTemps(routine)');
  });

  test('3 + 1 : le nom, le résumé et « Démarrer » ; un seul « ⋯ » discret, aucune carte de plus', () => {
    const { cible } = rendre();
    expect(cible.querySelectorAll('.prochaine-pied button.principal').length).toBe(1);
    expect(cible.querySelectorAll('.prochaine-pied button.discret').length).toBe(0);
    expect(cible.querySelectorAll('button.prochaine-menu').length).toBe(1);
  });

  test('pendant une séance en cours, ni menu ni « Autre routine »', () => {
    const { cible } = rendre({ enCours: true, seance: { titre: 'Haut B', nbExercices: 5, nbSeries: 16, faites: 3 } });
    expect(cible.querySelector('.prochaine-menu')).toBeNull();
  });
});

describe('la carte pendant une séance en cours (21/11/2026)', () => {
  function rendre(extra) {
    const cible = document.createElement('div');
    const appels = { reprendre: 0, autre: 0, demarrer: [] };
    window.THRendu.rendreProchaineSeance(cible, Object.assign({
      routine: R('b', 'Bas A', 2, 'Prise'), catalogue: [], temps: () => ({ texte: '≈ 42 min' }),
      enCours: true, seance: { titre: 'Haut B', nbExercices: 5, nbSeries: 16, faites: 3 },
      surDemarrer: (id) => appels.demarrer.push(id), surReprendre: () => { appels.reprendre++; }, surAutre: () => { appels.autre++; }
    }, extra || {}));
    return { cible, appels };
  }

  test('elle nomme la séance en cours, pas la routine qui suit', () => {
    const { cible, appels } = rendre();
    expect(cible.querySelector('.prochaine-eti').textContent).toBe('SÉANCE EN COURS');
    expect(cible.querySelector('.prochaine-nom').textContent).toBe('Haut B');
    expect(cible.querySelector('.prochaine-meta').textContent).toBe('5 exercices · 3/16 séries');
    expect(cible.textContent).not.toMatch(/Bas A|PROCHAINE/);
    expect(cible.querySelector('.prochaine-go').textContent).toBe('Continuer la séance');
    cible.querySelector('.prochaine-go').click();
    expect(appels).toEqual({ reprendre: 1, autre: 0, demarrer: [] });
  });

  test('« Autre routine » est masqué', () => {
    expect(rendre().cible.querySelector('.prochaine-autre')).toBeNull();
  });

  test('sans routine suivante, la séance en cours a quand même sa carte', () => {
    const { cible } = rendre({ routine: null });
    expect(cible.hidden).toBe(false);
    expect(cible.querySelector('.prochaine-nom').textContent).toBe('Haut B');
  });
});

describe('l\'accueil suit la ligne de profil (F10)', () => {
  const app = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  const extraire = (nom) => {
    const m = app.match(new RegExp('\\n  (?:async )?function ' + nom + '\\([\\s\\S]*?\\n  }\\n'));
    if (!m) throw new Error('introuvable : ' + nom);
    return m[0];
  };

  test('peint avant l\'arrivée du profil, l\'accueil montre la première routine du programme dès que la ligne arrive', async () => {
    const vm = require('vm');
    const rien = () => {};
    const rs = [R('a', 'Corps entier A', 1, 'Mon programme'), R('b', 'Corps entier B', 2, 'Mon programme')];
    const peints = [];
    let boutons = 0;
    const ctx = {
      Moteur: window.THMoteur, Profil: window.THProfil, Routines, Deraille: { routineDuJour: () => null, etatDepuisLignes: () => null },
      Donnees: { monProfil: async () => ({ id: 'u1', intention: 'progresser', programme_construit_dossier: 'Mon programme' }) },
      faits: { seancesDEntrainement: () => [], seancesTenues: () => [], signaturesDesSeances: () => [] }, corpus: () => ({}), profil: null, routines: rs, local: { seances: [], blocs: [] }, ecranCourant: 'liste', Date, console, Object, Promise,
      generation: 1, versionProfil: 0, ligneACreer: false, pseudoAInscrire: null, profilAEnvoyer: false,
      userId: () => 'u1', generationValide: () => true, identifiantDuProfil: async () => 'u1', mesuresSuiventLeProfil: async () => {}, accordMesuresLu: false, vidanger: () => {}, sauverProfilLocal: async () => {},
      rendreProfilEcran: rien, rendreBandeauQuestionnaire: rien, rendreBandeauPhase: rien, rendreCarteCycles: rien, preparerLesFiches: rien, jeuSuitLeProfil: rien,
      parcoursSuitLeProfil: rien, niveauSuitLeProfil: rien, ouvrirQuestionnaireSiDu: rien, objectifsSuiventLeProfil: rien,
      rendreCoachDeLAccueil: rien, routineDeLaQuestion: () => null, majAFaireDeProgramme: rien, rendreBoutonParler: () => { boutons += 1; },
      programmeMuet: false, programmePriorite: false, programmeSuivi: null, programmeSport: null, cleDeLAutreSport: () => null, sportDeLaPersonne: () => null, prioriteMontree: () => false, programmes: 0, rendreSaisie() { ctx.programmes += 1; }
    };
    vm.createContext(ctx);
    ['reponsesDesCartes', 'dossierSuivi', 'dossierSuiviMontre', 'marquesDuDebutDeSemaine', 'laSeanceDAujourdhui', 'accueilSuitLeProfil', 'chargerProfil'].forEach((n) => vm.runInContext(extraire(n), ctx));
    // 25/12/2026 — l'inscription en trois blocs : chargerProfil referme celle qu'un autre téléphone a finie.
    Object.assign(ctx, { Questionnaire: require('../../v2/js/questionnaire.js'), refermerLInscriptionFinie: rien });
    ctx.rendreProchaineSeance = () => { const s = ctx.laSeanceDAujourdhui(); peints.push(s ? s.routine.nom : null); };
    ctx.rendreProchaineSeance();
    await ctx.chargerProfil();
    expect(peints).toEqual([null, 'Corps entier A']);
    ctx.ecranCourant = 'saisie';
    await ctx.chargerProfil();
    expect(peints.length).toBe(2);
    // M21 — « Parler au coach » suit la ligne de profil sur les deux écrans où il vit.
    expect(boutons).toBe(2);
    // 25/12/2026 — Programme ne se redessine que si « Juste un carnet » a changé depuis son dernier affichage.
    expect(ctx.programmes).toBe(0);
    ctx.programmeMuet = true;
    await ctx.chargerProfil();
    expect(ctx.programmes).toBe(1);
  });

  test('un dossier construit sans routine n\'est pas un « programme en cours » de la bibliothèque : deux notions, deux noms', () => {
    expect(app.match(/function dossiersDeProgramme\(/g)).toHaveLength(1);
    expect(extraire('dossiersDeProgramme')).not.toMatch(/programme_construit/);
  });
});
