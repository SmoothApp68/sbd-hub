//
// « Séance libre » (24/12/2026, v2-atelier/specs/deltas/2026-12-24-seance-libre.md) : la page qui remplace le départ d'une séance vide, « Tu notes, le coach se tait »
// (le silence d'une séance entière), et les cours (yoga, pilates) dans « Ajouter une activité ».
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
const Modele = require('../../v2/js/modele.js');
const Semaine = require('../../v2/js/semaine.js');
const Moteur = require('../../v2/js/moteur.js');
const Seance = require('../../v2/js/seance.js');
require('../../v2/js/rendu.js');
const { bac } = require('./aide-bac-app.js');

const Rendu = window.THRendu;
const boutons = (c) => Array.from(c.querySelectorAll('button')).map((b) => b.textContent);
const vide = () => Seance.creer({ id: 's', userId: 'u', titre: null, routine: null, idSerie: () => 'x' });

describe('le silence d’une séance entière', () => {
  test('« Tu notes, le coach se tait » puis « Remettre le coach » : le dernier geste fait foi', () => {
    let s = vide();
    expect(Seance.leCoachSeTait(s)).toBe(false);
    expect(Seance.leCoachSeTait(null)).toBe(false);
    s = Seance.noterGeste(s, { geste: 'coach_tait' });
    expect(Seance.leCoachSeTait(s)).toBe(true);
    s = Seance.noterGeste(s, { geste: 'retrait', slug: 'dc' });   // un autre geste n'y change rien
    expect(Seance.leCoachSeTait(s)).toBe(true);
    s = Seance.noterGeste(s, { geste: 'coach_reprend' });
    expect(Seance.leCoachSeTait(s)).toBe(false);
  });
  test('DISCRIMINANT — remis en cours de séance : muet sur l’exercice déjà commencé, présent sur les autres, aussi après une relecture de la base', () => {
    let n = 0;
    const id = () => 'l' + (++n);
    let s = Seance.noterGeste(vide(), { geste: 'coach_tait' });
    s = Seance.ajouterExercice(s, 'dc', id, { series: 2 });
    s = Seance.ajouterExercice(s, 'row', id, { series: 2 });
    s = Seance.modifierSerie(s, 0, 0, { charge_kg: 80, reps: 6 });
    s = Seance.valider(s, 0, 0, new Date('2026-12-24T10:00:00Z'));
    s = Seance.remettreLeCoach(s);
    const relue = { gestes: JSON.parse(JSON.stringify(Seance.ligneSession(s).gestes)) };
    [s, relue].forEach((x) => {
      expect([Seance.leCoachSeTait(x), Seance.leCoachSeTait(x, 'dc'), Seance.leCoachSeTait(x, 'row')]).toEqual([false, true, false]);
    });
    const p = { intention: 'progresser' };
    expect(intention(s, p).exercice).toBe('entretien');
    expect(intention(s, p).moment).toBe('progresser');
  });
  test('DISCRIMINANT — les séries d’une séance silencieuse ne portent AUCUNE marque : elles restent lues pour les charges suivantes', () => {
    let n = 0;
    const id = () => 'l' + (++n);
    let s = Seance.noterGeste(vide(), { geste: 'coach_tait' });
    s = Seance.ajouterExercice(s, 'dc', id, { series: 1 });
    s = Seance.modifierSerie(s, 0, 0, { charge_kg: 80, reps: 6 });
    s = Seance.valider(s, 0, 0, new Date('2026-12-24T10:00:00Z'));
    const lignes = Seance.lignes(s);
    expect(lignes).toHaveLength(1);
    expect(lignes[0].sans_coach).not.toBe(true);
    expect(Seance.occurrenceSansCoach(s.exercices[0])).toBe(false);
    expect(Modele.estTravail(lignes[0])).toBe(true);
  });

  const intention = (seance, profil) => {
    const f = bac({ seance, profil, Seance, Moteur, Profil: { rythmeDe: () => 'normal' }, enEdition: () => false, modeDe: () => null },
      ['intentionDuMoment', 'modeDuMoment', 'intentionDeLExercice', 'cleConsignes']);
    return { moment: f.intentionDuMoment(), exercice: f.intentionDeLExercice('dc'), cle: f.cleConsignes() };
  };
  test('le silence vaut « Juste un carnet » pour cette séance seulement, et change la clé des consignes', () => {
    const p = { intention: 'progresser' };
    const parle = intention(vide(), p), tait = intention(Seance.noterGeste(vide(), { geste: 'coach_tait' }), p);
    expect(parle.exercice).toBe('progresser');
    expect(tait.exercice).toBe('entretien');
    expect(Moteur.coachSeTait(tait.moment)).toBe(true);
    expect(tait.cle).not.toBe(parle.cle);
    expect(intention(null, p).moment).toBe('progresser');
    expect(intention(null, null).moment).toBe(null);
  });
  test('la ligne « Le coach se tait. » rend le coach, et disparaît sans silence', () => {
    const c = document.createElement('div');
    let remis = 0;
    Rendu.rendreCoachQuiSeTait(c, { surRemettre: () => { remis += 1; } });
    expect(c.hidden).toBe(false);
    expect(c.textContent).toBe('Le coach se tait.Remettre le coach');
    c.querySelector('button').click();
    expect(remis).toBe(1);
    Rendu.rendreCoachQuiSeTait(c, { surRemettre: null });
    expect(c.textContent).toBe('Le coach reprend à l’exercice suivant.');
    Rendu.rendreCoachQuiSeTait(c, null);
    expect(c.hidden).toBe(true);
    expect(c.children).toHaveLength(0);
  });
});

describe('la page « Séance libre »', () => {
  function ouvrir(etat) {
    document.body.innerHTML = '<div id="feuille-seance"><div id="feuille-contenu"></div></div>';
    const faits = [];
    const vrais = Object.assign({
      seance: null, profil: { intention: 'progresser' }, Moteur, Rendu, $: (id) => document.getElementById(id),
      premiereLecture: () => null, propositionPossible: () => true, ouvrirSeanceProposee: () => { faits.push('proposée'); }, routines: [{ id: 'b', nom: 'Bas A' }], Deraille: { seanceFaiteLe: () => false }, local: { seances: [] },
      laSeanceDAujourdhui: () => ({ routine: { id: 'b', nom: 'Bas A' } }), porteDesEtirements: () => null,
      ouvrirLaSeance: () => { faits.push('la séance ouverte'); },
      demarrerRoutineParId: (id) => { faits.push('routine ' + id); },
      demarrerSeanceLibre: (g) => { faits.push('libre ' + JSON.stringify(g === undefined ? null : g)); }
    }, etat || {});
    bac(vrais, ['ouvrirSeanceLibre']).ouvrirSeanceLibre();
    return { faits, c: document.getElementById('feuille-contenu') };
  }
  test('avec un programme : la vraie routine d’abord, puis la séance du coach, puis les deux façons ; chaque choix fait son geste', () => {
    const { faits, c } = ouvrir();
    expect(Array.from(c.querySelectorAll('.mp-titre')).map((x) => x.textContent))
      .toEqual(['Bas A, ta prochaine séance', 'Le coach te propose une séance', 'Tu choisis tes exercices', 'Tu notes, le coach se tait']);
    // « Tu » est la personne, « le coach » le coach : aucun mot de cette page ne dit « je », « mes » ou « mon ».
    expect(c.textContent).not.toMatch(/(^|[^\p{L}])(je|j[’']|mes|mon|ma|moi)([^\p{L}]|$)/iu);
    c.querySelector('.libre-suivante').click();
    c.querySelector('.libre-coach').click();
    c.querySelector('.libre-choisir').click();
    c.querySelector('.libre-noter').click();
    expect(faits).toEqual(['routine b', 'proposée', 'libre []', 'libre [{"geste":"coach_tait"}]']);
  });
  test('sans séance à suivre, la séance du jour déjà faite, ou l’historique pas encore lu : trois choix, aucune séance inventée ; deux quand le coach ne peut rien proposer', () => {
    [{ laSeanceDAujourdhui: () => null }, { routines: [] }, { Deraille: { seanceFaiteLe: () => true } }, { premiereLecture: () => 'attente' }].forEach((e) => {
      expect(boutons(ouvrir(e).c)).toHaveLength(3);
    });
    expect(boutons(ouvrir({ laSeanceDAujourdhui: () => null, propositionPossible: () => false }).c)).toHaveLength(2);
  });
  test('« Tu t’étires » : la dernière ligne, jamais « Conseillé »', () => {
    const fait = [];
    const b = Array.from(ouvrir({ porteDesEtirements: () => ({ titre: 'Tu t’étires, environ 10 min', sous: 'Cinq étirements en images, surtout les jambes.', surClic: () => fait.push('ouvert') }) }).c.querySelectorAll('button'));
    expect(b).toHaveLength(5);
    expect(b[4].textContent).toBe('Tu t’étires, environ 10 minCinq étirements en images, surtout les jambes.');
    b[4].click();
    expect(fait).toEqual(['ouvert']);
  });
  test('« Juste un carnet » : pas de page, la séance démarre ; une séance déjà ouverte revient à l’écran', () => {
    const carnet = ouvrir({ profil: { intention: 'entretien' } });
    expect(carnet.faits).toEqual(['libre null']);
    expect(boutons(carnet.c)).toEqual([]);
    expect(ouvrir({ seance: vide() }).faits).toEqual(['la séance ouverte']);
  });

  const demarrer = async (extra) => {
    const faits = [];
    const vrais = Object.assign({ seance: null, voileOuvert: null, avantDeCommencer: (f) => f(), apresLaReprise: (f) => f(), ouvrirCatalogue: () => { faits.push('catalogue'); } }, extra);
    vrais.creerSeance = async (r, raccourci, gestes) => { faits.push([r, gestes]); vrais.seance = vide(); };
    await bac(vrais, ['demarrerSeanceLibre']).demarrerSeanceLibre([{ geste: 'coach_tait' }]);
    return faits;
  };
  test('une séance libre ouvre le catalogue tout de suite, jamais par-dessus une autre feuille', async () => {
    expect(await demarrer({})).toEqual([[null, [{ geste: 'coach_tait' }]], 'catalogue']);
    expect(await demarrer({ voileOuvert: {} })).toEqual([[null, [{ geste: 'coach_tait' }]]]);
  });
});

describe('« Ajouter une activité » : un cours aussi', () => {
  const YOGA = { slug: 'yoga', nom: 'Yoga', nature: 'mobilite', famille: 'conditionnement', mesure: 'temps', hors_salle: false, muscles_primaires: [] };
  const PIGEON = { slug: 'pigeon', nom: 'Pigeon', nature: 'mobilite', famille: 'etirement', mesure: 'temps', hors_salle: false, muscles_primaires: [] };
  const BURPEE = { slug: 'burpee', nom: 'Burpee', nature: 'force', famille: 'conditionnement', mesure: 'reps', hors_salle: false, muscles_primaires: ['pectoraux'] };
  const FOOT = { slug: 'football', nom: 'Football', nature: 'cardio', famille: 'cardio', mesure: 'temps', hors_salle: true, muscles_primaires: [] };
  const TAPIS = { slug: 'tapis', nom: 'Tapis', nature: 'cardio', famille: 'cardio', mesure: 'distance_temps', hors_salle: false, muscles_primaires: [] };
  const CAT = [FOOT, YOGA, PIGEON, BURPEE, TAPIS];
  test('la liste porte le yoga, jamais un étirement, un burpee ni le tapis de la salle', () => {
    const f = bac({ local: { exercices: CAT }, Semaine }, ['sportsDuCatalogue']);
    expect(f.sportsDuCatalogue().map((x) => x.cle)).toEqual(['football', 'yoga']);
  });
  test('un cours noté se lit comme une activité dans l’historique, sans compter dans le volume', () => {
    const a = Seance.activite({ id: 'A', userId: 'u', slug: 'yoga', titre: 'Yoga', minutes: 60, intensite: 'legere', fin: new Date('2026-12-24T19:00:00Z'), idSerie: () => 'a1' });
    const series = Seance.lignes(a);
    const index = Modele.indexerExercices(CAT);
    expect(Semaine.estActivite(series, index)).toBe(true);
    expect(Semaine.compteSeriesTravail(series, CAT)).toBe(0);
    expect(Semaine.estActivite([{ exercise_slug: 'pigeon', type_serie: 'travail', duree_s: 60 }], index)).toBe(false);
  });
  test('le catalogue lit la colonne `famille`', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/donnees.js'), 'utf8');
    expect(src).toMatch(/unilateral, famille'\)/);
  });
});
