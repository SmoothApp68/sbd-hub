// 16/12/2026 — DEUX APPAREILS SUR LA MÊME SÉANCE : UNE SÉRIE ÉTRANGÈRE GARDE SON RANG.
//
// Constaté en prod (compte test) : 5 séries écrites par un autre appareil (rangs 20 à 24), inconnues de celui-ci.
// En validant une série plus haut, cet appareil a renuméroté les siennes (+1) et heurté ces rangs :
// `23505 sets_rang_unique`, code définitif, « 1 envoi refusé » à vie, séance jamais terminée en base.
// `remplacerSeries` écarte désormais ses rangs de ceux des séries qu'il ne possède pas.
require('../../v2/js/modele.js');

// Un faux client qui joue la contrainte : UNIQUE (session_id, rang), vérifiée à la fin du lot (différée).
function clientFactice(base) {
  const fin = (data, error) => ({ then: (ok) => ok({ data: data || null, error: error || null }) });
  return {
    from() {
      return {
        select() { return { eq: (_c, sid) => fin(base.filter((s) => s.session_id === sid).map((s) => ({ id: s.id, rang: s.rang }))) }; },
        delete() {
          return { in: (_c, ids) => {
            for (let i = base.length - 1; i >= 0; i--) if (ids.indexOf(base[i].id) >= 0) base.splice(i, 1);
            return fin([]);
          } };
        },
        upsert(lignes) {
          const copie = base.map((s) => Object.assign({}, s));
          lignes.forEach((l) => {
            const i = copie.findIndex((s) => s.id === l.id);
            if (i >= 0) copie[i] = Object.assign({}, copie[i], l); else copie.push(Object.assign({}, l));
          });
          const vus = {};
          for (const s of copie) {
            const k = s.session_id + '/' + s.rang;
            if (vus[k]) return fin(null, { code: '23505', message: 'duplicate key value violates unique constraint "sets_rang_unique"' });
            vus[k] = true;
          }
          base.length = 0; copie.forEach((s) => base.push(s));
          return fin([]);
        }
      };
    }
  };
}

const ligne = (id, rang) => ({ id, session_id: 'S', rang, exercise_slug: 'x', type_serie: 'travail' });

describe('rangsSansHeurt', () => {
  let D;
  beforeEach(() => {
    delete require.cache[require.resolve('../../v2/js/donnees.js')];
    D = require('../../v2/js/donnees.js');
  });

  test('aucune série étrangère : rien ne bouge', () => {
    const l = [ligne('a', 1), ligne('b', 2)];
    expect(D.rangsSansHeurt(l, [{ id: 'a', rang: 1 }])).toBe(l);
  });

  test('un rang étranger heurté : la ligne et celles qui suivent passent au rang libre suivant', () => {
    const l = [ligne('a', 1), ligne('b', 2), ligne('c', 3)];
    const r = D.rangsSansHeurt(l, [{ id: 'z', rang: 2 }]);
    expect(r.map((x) => x.rang)).toEqual([1, 3, 4]);
  });

  test('un rang étranger plus loin, sans heurt : rien ne change', () => {
    const l = [ligne('a', 1), ligne('b', 2)];
    const r = D.rangsSansHeurt(l, [{ id: 'z', rang: 20 }]);
    expect(r.map((x) => x.rang)).toEqual([1, 2]);
  });

  test('l’ordre local est gardé et le rang d’une série étrangère n’est jamais pris', () => {
    const l = [ligne('c', 3), ligne('a', 1), ligne('b', 2)];
    const r = D.rangsSansHeurt(l, [{ id: 'z1', rang: 1 }, { id: 'z2', rang: 3 }]);
    const parId = {}; r.forEach((x) => { parId[x.id] = x.rang; });
    expect(parId.a).toBeLessThan(parId.b);
    expect(parId.b).toBeLessThan(parId.c);
    r.forEach((x) => expect([1, 3]).not.toContain(x.rang));
  });
});

describe('remplacerSeries avec des séries d’un autre appareil', () => {
  afterEach(() => { delete globalThis.THClient; });
  const jouer = (b) => {
    globalThis.THClient = { obtenir: () => clientFactice(b) };
    delete require.cache[require.resolve('../../v2/js/donnees.js')];
    return require('../../v2/js/donnees.js');
  };
  // Le cas prouvé en prod : les nôtres aux rangs 1-2, celles de l'autre appareil aux rangs 3-4 ;
  // une série validée plus haut décale les nôtres d'un rang.
  const base = () => [ligne('a', 1), ligne('b', 2), ligne('e1', 3), ligne('e2', 4)];
  const locales = () => [ligne('n', 1), ligne('a', 2), ligne('b', 3)];

  test('DISCRIMINANT — le faux client refuse bien le décalage envoyé tel quel (le défaut)', () => {
    const b = base();
    let erreur = null;
    clientFactice(b).from('sets').upsert(locales()).then((r) => { erreur = r.error; });
    expect(erreur && erreur.code).toBe('23505');
  });

  test('l’envoi passe, la série étrangère garde son rang, aucun rang en double', async () => {
    const b = base();
    const D = jouer(b);
    await D.remplacerSeries('S', locales(), ['a', 'b']);
    expect(['e1', 'e2'].map((id) => b.find((s) => s.id === id).rang)).toEqual([3, 4]);
    const rangs = b.map((s) => s.rang);
    expect(new Set(rangs).size).toBe(rangs.length);
    expect(b.map((s) => s.id).sort()).toEqual(['a', 'b', 'e1', 'e2', 'n']);
  });

  test('l’ordre local est gardé : n avant a avant b', async () => {
    const b = base();
    await jouer(b).remplacerSeries('S', locales(), ['a', 'b']);
    const r = (id) => b.find((s) => s.id === id).rang;
    expect(r('n')).toBeLessThan(r('a'));
    expect(r('a')).toBeLessThan(r('b'));
  });

  test('un seul appareil : le décalage seul passe comme avant, rien d’autre ne change', async () => {
    const b = [ligne('a', 1), ligne('b', 2)];
    await jouer(b).remplacerSeries('S', [ligne('n', 1), ligne('a', 2), ligne('b', 3)], ['a', 'b']);
    expect(b.map((s) => s.id + ':' + s.rang).sort()).toEqual(['a:2', 'b:3', 'n:1']);
  });
});
