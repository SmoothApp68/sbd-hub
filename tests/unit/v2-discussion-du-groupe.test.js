/** @jest-environment jsdom */
'use strict';
// 23/12/2026 — la discussion du groupe de séance (maquette validée) : ce qu'elle montre, ce qu'elle ne touche pas.
const Social = require('../../v2/js/social.js');
['modele', 'semaine', 'palier', 'moteur', 'routines', 'seance', 'rendu'].forEach((m) => { try { require('../../v2/js/' + m + '.js'); } catch (e) { /* ordre des modules */ } });
const R = () => window.THRendu;
let cible;
beforeEach(() => { document.body.innerHTML = '<div id="c"></div>'; cible = document.getElementById('c'); });
const msg = (id, pseudo, texte, le) => ({ id, pseudo, moi: pseudo === 'moi', texte, cree_le: le || '2026-12-23T10:00:00Z' });

describe('les messages', () => {
  test('ceux de la base, puis les miens qui attendent ; un message parti dont la réponse s’est perdue ne se montre pas deux fois', () => {
    const file = [{ id: 'a', groupe_id: 'g', texte: 'parti' }, { id: 'b', groupe_id: 'g', texte: 'attend' }, { id: 'c', groupe_id: 'autre', texte: 'non' },
      { id: 'd', groupe_id: 'g', geste: 'quitter' }];
    const l = Social.discussionDuGroupe([msg('a', 'moi', 'parti')], file, 'g');
    expect(l.map((m) => [m.id, m.attente, m.suite])).toEqual([['a', false, false], ['b', true, true]]);
  });
  test('le nom ne se répète pas pour le même auteur ; deux autres à la suite gardent chacun le leur', () => {
    const l = Social.discussionDuGroupe([msg('1', 'leo', 'x'), msg('2', 'leo', 'y'), msg('3', 'theo', 'z')], [], 'g');
    expect(l.map((m) => m.suite)).toEqual([false, true, false]);
  });
  test('un à trois émojis seuls s’affichent en grand, pas un chiffre ni un mot', () => {
    const e = (t) => Social.discussionDuGroupe([msg('1', 'leo', t)], [], 'g')[0].emoji;
    expect([e('🔥'), e('💪🏽'), e('👨‍👩‍👧'), e('❤️'), e('🔥🔥🔥')]).toEqual([true, true, true, true, true]);
    expect([e('3'), e('ok 🔥'), e('🔥🔥🔥🔥'), e('#')]).toEqual([false, false, false, false]);
  });
  test('non lus : les autres seulement, depuis le dernier que j’ai lu', () => {
    const l = [msg('1', 'leo', 'x', '2026-12-23T10:00:00Z'), msg('2', 'moi', 'y', '2026-12-23T10:01:00Z'), msg('3', 'leo', 'z', '2026-12-23T10:02:00Z')];
    expect([Social.messagesNonLus(l, null), Social.messagesNonLus(l, l[0].cree_le), Social.messagesNonLus(l, l[2].cree_le)]).toEqual([2, 1, 0]);
    expect(Social.apercuDeLaDiscussion(l)).toBe('leo : z');
    expect(Social.apercuDeLaDiscussion([])).toBeNull();
  });
});

describe('l’écran', () => {
  const vue = (o) => Object.assign({ mode: 'discussion', retour: 'Ma séance', surRetour() {}, pastilles: [], muet: false, surMuet() {}, repos: null, regle: 'r',
    messages: [], choisi: null, surChoisir() {}, rapides: ['🔥'], max: 140, surEnvoyer() {} }, o);
  const bulle = (id, o) => Object.assign({ id, pseudo: 'leo', moi: false, texte: id, quand: 'à l’instant', sur() {}, attente: false, suite: false, emoji: false }, o);
  test('⚠️ relue pendant que j’écris : le même champ, le même mot, le même curseur, le clavier ouvert', () => {
    R().rendreGroupeVue(cible, vue());
    const n = document.getElementById('groupe-texte');
    n.focus(); n.value = 'On se retrouve au rack'; n.setSelectionRange(3, 5);
    R().rendreGroupeVue(cible, vue({ messages: [bulle('a')], repos: { texte: 'Repos', reste: '1:00', sur() {} } }));
    expect(document.getElementById('groupe-texte')).toBe(n);
    expect([n.value, document.activeElement === n, n.selectionStart]).toEqual(['On se retrouve au rack', true, 3]);
    expect(cible.querySelectorAll('.g-b')).toHaveLength(1);
  });
  test('envoyer passe par la DERNIÈRE vue et vide le champ ; un texte vide ne part pas', () => {
    const partis = [];
    R().rendreGroupeVue(cible, vue({ surEnvoyer() { throw new Error('vue périmée'); } }));
    R().rendreGroupeVue(cible, vue({ surEnvoyer(t) { partis.push(t); } }));
    const n = document.getElementById('groupe-texte'), f = cible.querySelector('form');
    n.value = '  '; f.dispatchEvent(new Event('submit', { cancelable: true }));
    n.value = 'Ça marche'; f.dispatchEvent(new Event('submit', { cancelable: true }));
    cible.querySelector('.g-rapide').click();
    expect([partis, n.value]).toEqual([['Ça marche', '🔥'], '']);
  });
  test('le repos : le bouton ne se refait pas à chaque seconde (un toucher à cheval sur un tic serait perdu)', () => {
    let retours = 0;
    const repos = (r) => ({ texte: 'Repos', reste: r, sur() { retours++; } });
    R().rendreGroupeVue(cible, vue({ repos: repos('1:00') }));
    const b = document.getElementById('groupe-disc-repos');
    R().rendreReposDiscussion(cible, repos('0:59'));
    expect(document.getElementById('groupe-disc-repos')).toBe(b);
    expect(b.textContent).toBe('Repos0:59');
    b.click();
    expect(retours).toBe(1);
    R().rendreReposDiscussion(cible, null);
    expect(cible.querySelector('.g-disc-repos').hidden).toBe(true);
  });
  test('toucher une bulle propose « Supprimer » sur la mienne, « Signaler » sur celle d’un autre ; un message écrit par quelqu’un reste du texte', () => {
    R().rendreGroupeVue(cible, vue({ choisi: 'a', messages: [bulle('a', { texte: '<img src=x>' }), bulle('b', { moi: true })] }));
    expect([cible.querySelector('.g-b-geste').textContent, cible.querySelector('.g-b').textContent, cible.querySelectorAll('img').length]).toEqual(['Signaler', '<img src=x>', 0]);
    R().rendreGroupeVue(cible, vue({ choisi: 'b', messages: [bulle('a'), bulle('b', { moi: true })] }));
    expect(cible.querySelector('.g-b-geste').textContent).toBe('Supprimer');
  });
});

test('la carte : un seul bouton, le compte des non lus lisible par un lecteur d’écran', () => {
  R().rendreGroupeSeance(cible, { groupe: { titre: 'Groupe · 2', pastilles: [], lignes: [], discussion: { apercu: 'leo : ok', nonLus: 2, sur() {} } } });
  const b = document.getElementById('groupe-discussion');
  expect([b.querySelector('.g-apercu').textContent, b.querySelector('.g-non-lus').getAttribute('aria-label')]).toEqual(['Discussion · leo : ok', '2 messages non lus']);
  expect(cible.querySelectorAll('input')).toHaveLength(0);
});

test('⚠️ « Ensuite : … » se lit sur la séance : la notification de repos d’Android et la discussion en dépendent (un nom absent les cassait)', () => {
  const app = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  const de = (n) => { const i = app.indexOf('  function ' + n + '('); return app.slice(i, app.indexOf('\n  }\n', i) + 5); };
  const serie = (v) => ({ type: 'travail', charge_kg: null, reps: null, validee: v });
  const seance = { statut: 'en_cours', exercices: [{ exercise_slug: 'a', series: [serie(true)] }, { exercise_slug: 'b', series: [serie(false), serie(false)] }] };
  const index = { b: { slug: 'b', nom: 'Développé Couché (Barre)' } }, Seance = window.THSeance;
  const lire = (chrono, corps) => new Function('seance', 'Seance', 'Modele', 'catalogueIndexe', 'chrono', 'enEdition', 'fantomeDe', 'ordreDeLEcran', 'vueDeLaQuestion', 'secondesDeRepos', 'fermerVueGroupe',
    de('serieEnMots') + de('motsDuReposNatif') + de('reposDeLaDiscussion') + corps)(seance, Object.assign({}, Seance, { prochaineSerie: () => corps.includes('/*finie*/') ? null : { iExo: 1, iSerie: 0 } }),
    window.THModele, () => index, chrono, () => false, () => ({ charge_kg: 80, reps: 8 }), () => [], () => null, () => 30, () => {});
  expect(lire(null, 'return motsDuReposNatif().texte;')).toMatch(/^Ensuite : développé couché, série 1 sur 2, 80\skg × 8$/);
  // L'affiche : la série à part ; l'exercice seulement quand il change.
  expect(lire({ cible: 90, exo: { slug: 'a' } }, 'return motsDuReposNatif();')).toMatchObject({ valeur: expect.stringMatching(/^80\skg × 8$/), nom: 'Développé Couché' });
  expect(lire({ cible: 90, exo: { slug: 'b' } }, 'return motsDuReposNatif();').nom).toBe('');
  expect(lire(null, 'return motsDuReposNatif(); /*finie*/')).toEqual({ texte: '', valeur: '', nom: '' });
  expect(lire({ cible: 90 }, 'return reposDeLaDiscussion();')).toMatchObject({ texte: 'Repos · Ensuite : développé couché' });
  expect(lire(null, 'return reposDeLaDiscussion();')).toMatchObject({ texte: 'Ensuite : développé couché', reste: 'À toi' });
  expect(lire(null, '/*finie*/ return reposDeLaDiscussion();')).toBeNull();
});
