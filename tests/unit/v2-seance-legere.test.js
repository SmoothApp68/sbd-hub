// 31/12/2026 — L'ÉCRAN DE SÉANCE ALLÉGÉ (delta 2026-12-31-seance-legere.md, maquette validée par Aurélien) : une information une seule fois, et rien ne se perd en route.
const fs = require('fs');
const path = require('path');
require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/seance.js');
require('../../v2/js/rendu.js');
const M = require('../../v2/js/moteur.js');
const Rendu = window.THRendu;
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const sp = (t) => (t === null || t === undefined ? t : String(t).replace(/\s/g, ' '));

describe('la barre de repos', () => {
  const vue = (q, plus) => Object.assign({ restant: 59, cible: 60, pas: 15, sourdine: false, question: q && Object.assign({ cle: 'a', serie: '40 kg × 9', choisi: null, surChoix() {}, surPasser() {} }, q) }, plus);
  const barre = (q, plus) => { const c = document.createElement('div'); Rendu.rendreRepos(c, vue(q, plus)); return c; };
  const texte = (c) => sp(c.querySelector('.repos-q').textContent);

  test.each([['reste_0', '0 rep'], ['reste_1', '1 rep'], ['reste_2', '2 reps'], ['reste_3_plus', '3 reps ou plus'], ['reste_3_5', '3 à 5 reps'], ['reste_6_9', '6 à 9 reps'], ['reste_10_plus', '10 reps ou plus']])(
    'répondue (%s), la question tient en une ligne', (r, dit) => { expect(texte(barre({ choisi: r }))).toBe('40 kg × 9 : il te restait ' + dit + 'Changer'); });
  test('« Changer » rouvre la question avec la réponse allumée, un tic ne la referme pas, une réponse la replie', () => {
    const recu = [], c = barre({ choisi: 'reste_2' }), surChoix = (r) => recu.push(r);
    c.querySelector('.repos-q-changer').click();
    expect(c.querySelector('.repos-q .sel').textContent).toBe('2');
    Rendu.rendreRepos(c, vue({ choisi: 'reste_2', surChoix }, { restant: 58 }));
    expect(c.querySelectorAll('.repos-q button[data-ressenti]').length).toBe(4);
    c.querySelector('button[data-ressenti="reste_1"]').click();
    Rendu.rendreRepos(c, vue({ choisi: 'reste_1', surChoix }));
    expect(texte(c)).toBe('40 kg × 9 : il te restait 1 repChanger');
  });
  test('les premières séries d’un débutant : ce que veut dire 0 reste, le reste de l’explication est dans « Pourquoi ? »', () => {
    const c = barre({ fine: true, explication: { zero: '0 = tu n’aurais pas pu en faire une de plus.' } });
    expect(texte(c)).toBe('40 kg × 9. Il te restait combien de reps ?0123-56-910+0 = tu n’aurais pas pu en faire une de plus.Sans réponse');
  });
  test('le son se coupe dans le menu de la séance ; coupé, la barre le dit et le rétablit', () => {
    const son = (c) => Array.from(c.querySelectorAll('.repos-b')).filter((b) => /^Son/.test(b.textContent))[0];
    expect(son(barre(null)).hidden).toBe(true);
    expect(son(barre(null, { sourdine: true })).hidden).toBe(false);
    [[false, 'Couper le son du repos'], [true, 'Rétablir le son du repos']].forEach(([coupe, mot]) => {
      const f = document.createElement('div'); let n = 0;
      Rendu.rendreFeuilleMenuSeance(f, { titre: 'A', surModifier() {}, sonDuRepos: { coupe, surClic() { n++; } } });
      const b = f.querySelector('.menu-son'); b.click();
      expect([b.textContent, n]).toEqual([mot, 1]);
    });
  });
});

describe('« Dis-moi combien il t’en restait » : une seule question à la fois', () => {
  test('elle se tait sous l’exercice dont la barre pose la question, jamais sous un autre, et revient ensuite', () => {
    const r = document.createElement('div');
    r.innerHTML = '<div class="legende-exo" data-iexo="0"></div><div class="legende-exo" data-iexo="1"></div>';
    const etat = () => Array.from(r.children).map((n) => [n.classList.contains('question-posee'), n.classList.contains('question-cherche')]);
    Rendu.majQuestionPosee(r, { iExo: 1, fine: true });
    expect(etat()).toEqual([[false, false], [true, true]]);
    Rendu.majQuestionPosee(r, null);
    expect(etat()).toEqual([[false, false], [false, false]]);
    expect(lire('styles.css')).toMatch(/\.question-posee \.demande-effort\{display:none\}/);
  });
  test('la phrase entière ne change pas ; le court et la demande la partagent', () => {
    const c = (s) => M.libellesCalage({ essai: 2, n: 10, mode: 'debutant', suivante: Object.assign({ role: 'calage', charge: 40, reps: 10, depuis: 40, repsFaites: 9, crans: 0, bande: { bas: 9, haut: 12 } }, s) });
    const tenue = c({ pourquoi: 'tenue', reps: 9 });
    expect(sp(tenue.pourquoi)).toMatch(/^40 kg × 9, pour 9 à 12 visées : je garde cette charge\. Dis-moi combien il t’en restait\.$/);
    expect([tenue.court, tenue.demande]).toEqual(['Je garde cette charge.', 'Dis-moi combien il t’en restait.']);
    expect(c({ pourquoi: 'tenue', ressenti: 'reste_1' }).demande).toBeNull();
    expect(c({ pourquoi: 'bloc_loin', loin: 45, ressenti: 'reste_2' }).court).toBe('Même charge, une rep de plus.');
    expect(c({ pourquoi: 'un_cran', charge: 42.5, crans: 1, ressenti: 'reste_2' }).court).toBe('Je monte d’un cran.');
    expect(sp(c({ pourquoi: 'facile', charge: 47.5, crans: 3, ressenti: 'reste_6_9' }).court)).toBe('Je monte de 7,5 kg.');
    expect(c({ pourquoi: 'trop_lourd', charge: 35, crans: 1 }).court).toBeNull();
  });
});

describe('ce que le titre dit déjà ne se redit pas', () => {
  const t = ['34 kg × 12'];
  test.each([
    ['Tu restes à 34 kg × 12.', null],
    ['À toutes tes séries : 34 kg × 12.', null],
    ['Une rep de plus : 34 kg × 12.', 'Une rep de plus.'],
    ['Reprise après une pause : je pars plus léger, 34 kg × 12.', 'Reprise après une pause : je pars plus léger.'],
    ['Reprise après une pause : je pars plus léger, 34 kg × 12. On remonte ensuite.', 'Reprise après une pause : je pars plus léger. On remonte ensuite.'],
    ['Ta cible passe à 34 kg × 12.', 'Ta cible passe à 34 kg × 12.'],
    ['Tu restes à 34 kg × 12, vers tes 6-8.', 'Tu restes à 34 kg × 12, vers tes 6-8.'],
    ['Une rep de plus : 32 kg × 12.', 'Une rep de plus : 32 kg × 12.'],
    [null, null]
  ])('%s', (avant, apres) => {
    expect(M.sansRedite(avant, t)).toBe(apres);
    if (avant) expect(sp(M.sansRedite(avant.replace(/ (kg|×|:)/g, '\u00a0$1'), t))).toBe(apres);
  });
});

describe('la fin d’un exercice', () => {
  const avant = { charge: 34, reps: [11, 11, 10], date: '2026-12-24T10:00:00Z' }, jour = '2026-12-31T10:00:00Z';
  const debut = '34\u00a0kg\u00a0: 11, 11, 10 ' + Modele.quand(avant.date, jour) + ', puis 12, 11, 10 aujourd\'hui';
  test('le verdict ne se tait que s’il répète la ligne de la fois d’avant', () => {
    expect(M.verdictDejaDit(debut + '.', avant, jour)).toBe(true);
    expect(M.verdictDejaDit(debut + ', le haut de ta zone.', avant, jour)).toBe(false);
    expect(M.verdictDejaDit(debut + '.', Object.assign({}, avant, { reps: [11, 11, 9] }), jour)).toBe(false);
    expect(M.verdictDejaDit(debut + '.', Object.assign({}, avant, { charge: 32 }), jour)).toBe(false);
    expect(M.verdictDejaDit(debut + '.', Object.assign({}, avant, { date: '2026-12-17T10:00:00Z' }), jour)).toBe(false);
    expect(M.verdictDejaDit('Cible faite.', avant, jour)).toBe(false);
  });
  test('sans la ligne de la fois d’avant, ou sans suite, il reste ; une correction le ramène', () => {
    const poser = (bande, constat) => {
      const r = document.createElement('div');
      r.innerHTML = '<div class="legende-exo" data-exo="dc" data-iexo="0"' + (bande ? ' data-bande="1"' : '') + '><div class="constat"></div></div>';
      Rendu.majConstat(r, 'dc', constat, 0);
      return r.querySelector('.constat').hidden;
    };
    const c = { verdict: 'V', suite: 'La prochaine fois : 34 kg × 12.', dejaDit: true };
    expect([poser(true, c), poser(false, c), poser(true, Object.assign({}, c, { suite: null })), poser(true, Object.assign({}, c, { dejaDit: false }))]).toEqual([true, false, false, false]);
  });
});

describe('au poids du corps, l’étiquette dit aussi la réserve', () => {
  const corps = (reps, plus) => ({ ligne: { vise: 9 }, fondement: { reps, auCorps: Object.assign({ bas: 4, haut: 12, niveau: 8, plafond: 20, reserve: 2, ouvre: 'deux' }, plus) } });
  test('ce que le haut ouvre se dit une fois ce haut touché', () => {
    expect(M.sousLEtiquette(corps([9, 8, 7]))).toMatchObject({ reserve: 2, reste: null });
    expect(sp(M.sousLEtiquette(corps([12, 8, 7])).reste)).toBe('À 12 reps à ta première série, deux séances de suite, je te propose plus dur.');
  });
  test('en décharge, l’étiquette prend la phrase du jour', () => {
    const e = M.sousLEtiquette({ n: 2, ligne: { charge: 34, vise: 9 }, allegee: { series: 2, routine: 4, base: 4 }, fondement: {} });
    expect(e.court).toMatch(/^Décharge/);
    expect([e.reserve, e.suite]).toEqual([null, 'd' + e.court.slice(1)]);
  });
  test('une phrase qui dit autre chose reste entière', () => {
    expect(M.sousLEtiquette(corps([2], { petitMax: true }))).toBeNull();
    expect(M.sousLEtiquette(corps([9], { reprise: true }))).toBeNull();
    expect(M.sousLEtiquette(corps([9], { reserve: 0 }))).toBeNull();
    expect(M.sousLEtiquette({ ligne: { charge: 34, vise: 12 }, fondement: {} })).toBeNull();
  });
});

describe('« Pourquoi ? » pendant la recherche de charge', () => {
  const Pourquoi = require('../../v2/js/pourquoi.js');
  const notes = (etat, pourquoi) => Pourquoi.feuille({ slug: 'x', consigne: { etat: 'silence', n: 3 }, lecture: null, plan: null, pourquoi: { etat }, exercice: { calage: { libelles: { pourquoi, court: 'Je garde cette charge.' } } }, reglage: 'normal', debut: '2026-12-31T19:00:00Z', fini: false, premierPari: null }).notes.map((n) => n.texte);
  const dit = '40 kg × 10, 1 en réserve : je garde cette charge.';
  test('la raison du haut ne se redit pas en note, une autre reste', () => {
    expect(notes(dit, dit)).toEqual([]);
    expect(notes(dit.replace(/40 kg/, '40\u00a0kg'), dit)).toEqual([]);
    expect(notes('Première fois ici.', dit)).toEqual([dit]);
  });
});
