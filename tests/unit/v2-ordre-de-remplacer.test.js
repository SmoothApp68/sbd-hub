/** @jest-environment node */
// X08 (18/12/2026) — l'ordre de « Remplacer » / « Machine prise » : ce que la personne met d'habitude à la place (au moins 2 fois), puis
// les exercices faits (le plus récent d'abord, le muscle étiré ne passe plus devant), puis les jamais faits (matériel, muscle étiré, nom) ;
// le rang du choix et le nombre de lignes s'écrivent avec le geste. Rien n'est retiré.
require('../../v2/js/modele.js');
const S = require('../../v2/js/seance.js');
const Faits = require('../../v2/js/faits.js');
require('../../v2/js/periode.js');
const faits = Faits.creer();

const CAT = {
  a: { nom: 'Alpha', mouvement: 'm' }, b: { nom: 'Bravo', mouvement: 'm' }, c: { nom: 'Charlie', mouvement: 'm' },
  d: { nom: 'Delta', mouvement: 'm' }, e: { nom: 'Echo', mouvement: 'm' }
};
const fait = (date) => ({ date });
const ordre = (faitsDe, choisis, extra) => S.exercicesProposes(['a', 'b', 'c', 'd', 'e'], CAT, faitsDe, [], extra, choisis).map((x) => x.slug);

describe('X08 — l’ordre de la liste', () => {
  test('sans historique ni habitude : le nom', () => {
    expect(ordre({}, {})).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  test('les exercices faits d’abord, le plus récent en tête', () => {
    expect(ordre({ d: fait('2026-12-01'), b: fait('2026-12-10') }, {})).toEqual(['b', 'd', 'a', 'c', 'e']);
  });

  test('⚠️ un exercice mis 2 fois à la place passe devant un exercice fait plus récemment', () => {
    const o = ordre({ d: fait('2026-12-17'), c: fait('2026-11-01') }, { c: { n: 2, dernier: '2026-11-01' } });
    expect(o.slice(0, 2)).toEqual(['c', 'd']);
  });

  test('une seule fois ne suffit pas : l’historique le place déjà', () => {
    const o = ordre({ d: fait('2026-12-17'), c: fait('2026-11-01') }, { c: { n: 1, dernier: '2026-11-01' } });
    expect(o.slice(0, 2)).toEqual(['d', 'c']);
  });

  test('le plus de fois d’abord, puis le plus récent', () => {
    const ch = { a: { n: 2, dernier: '2026-12-01' }, b: { n: 3, dernier: '2026-10-01' }, c: { n: 2, dernier: '2026-12-09' } };
    expect(ordre({}, ch).slice(0, 3)).toEqual(['b', 'c', 'a']);
  });

  test('deux faits : la récence, jamais le muscle étiré ; jamais faits : le matériel puis le muscle étiré', () => {
    const cat = Object.assign({}, CAT, { a: { nom: 'Alpha', mouvement: 'm', accent_allonge: true } });
    const o = S.exercicesProposes(['a', 'b', 'c'], cat, { a: fait('2025-01-01'), b: fait('2026-12-01') }, [], null, {}).map((x) => x.slug);
    expect(o).toEqual(['b', 'a', 'c']);
    const p = S.exercicesProposes(['b', 'c', 'e'], Object.assign({}, CAT, { e: { nom: 'Echo', mouvement: 'm', accent_allonge: true } }), {}, [], null, {}).map((x) => x.slug);
    expect(p[0]).toBe('e');
  });

  test('rien n’est retiré, ceux déjà dans la séance restent à la fin', () => {
    const o = S.exercicesProposes(['a', 'b', 'c'], CAT, {}, ['a'], null, { a: { n: 5, dernier: '2026-12-01' } }).map((x) => x.slug);
    expect(o).toEqual(['b', 'c', 'a']);
  });
});

describe('X08 — ce que la personne a déjà mis à la place (un fait)', () => {
  const g = (geste, slug, vers) => ({ geste, slug, vers });
  const seances = [
    { id: '1', debut: '2026-12-01T10:00:00Z', gestes: [g('remplacement', 'x', 'c'), g('retrait', 'x')] },
    { id: '2', debut: '2026-12-05T10:00:00Z', gestes: [g('machine_prise', 'x', 'c'), g('machine_prise', 'x'), g('remplacement', 'y', 'd')] },
    { id: '3', debut: '2026-12-09T10:00:00Z' }
  ];
  test('le compte et la date de la dernière fois, pour CET exercice seulement', () => {
    expect(faits.remplacementsDe({ seances }, 'x')).toEqual({ c: { n: 2, dernier: '2026-12-05T10:00:00Z' } });
    expect(faits.remplacementsDe({ seances }, 'y')).toEqual({ d: { n: 1, dernier: '2026-12-05T10:00:00Z' } });
    expect(faits.remplacementsDe({ seances }, 'z')).toEqual({});
  });
});

describe('X08 — le rang et le nombre de lignes avec le geste', () => {
  test('écrits ensemble, entiers, sinon rien', () => {
    expect(S.noterGeste({ gestes: [] }, { geste: 'machine_prise', slug: 'x', vers: 'c', rang: 2, lignes: 6 }).gestes[0])
      .toEqual({ geste: 'machine_prise', slug: 'x', vers: 'c', rang: 2, lignes: 6 });
    expect(S.noterGeste({ gestes: [] }, { geste: 'remplacement', slug: 'x', vers: 'c' }).gestes[0])
      .toEqual({ geste: 'remplacement', slug: 'x', vers: 'c' });
    expect(S.noterGeste({ gestes: [] }, { geste: 'remplacement', slug: 'x', vers: 'c', rang: 7, lignes: 3 }).gestes[0].rang).toBeUndefined();
    expect(S.noterGeste({ gestes: [] }, { geste: 'retrait', slug: 'x', rang: 1, lignes: 3 }).gestes[0].rang).toBeUndefined();
  });
});

describe('X08 — la ligne « pourquoi » (le fait d’habitude)', () => {
  test('la phrase ne naît qu’à partir du seuil, avec le vrai nombre', () => {
    expect(S.phraseDeLHabitude(0)).toBeNull();
    expect(S.phraseDeLHabitude(1)).toBeNull();
    expect(S.phraseDeLHabitude(3)).toBe('Tu l\u2019as mis 3 fois à la place');
  });

  test('foisChoisi lit la même habitude que l’ordre (sous le seuil : 0)', () => {
    expect(S.foisChoisi({ b: { n: 1 }, c: { n: 4 } }, 'b')).toBe(0);
    expect(S.foisChoisi({ b: { n: 1 }, c: { n: 4 } }, 'c')).toBe(4);
    expect(S.foisChoisi(undefined, 'c')).toBe(0);
  });
});
