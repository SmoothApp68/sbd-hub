/**
 * 24/12/2026 — l'annuaire des salles (`v2-atelier/specs/deltas/2026-12-24-annuaire-des-salles.md`) : quelle salle un texte désigne, ce qu'un ami verra,
 * la liste, et les écrans « Ta salle ».
 */
const fs = require('fs'), path = require('path');
require('../../v2/js/modele.js');
const S = require('../../v2/js/salles.js');
require('../../v2/js/rendu.js');
const R = window.THRendu;
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const officielles = require('../../v2/salles/france.json');
const BF = { reference: 'I681560008', libelle: 'Basic-Fit, Issenheim' };
const T0 = '2026-12-24T09:00:00.000Z', T1 = '2026-12-24T10:00:00.000Z', HIER = '2026-12-20T09:00:00.000Z';

describe('la salle qu’un texte désigne', () => {
  test('le texte se replie comme la base (tirets, apostrophes, accents, espaces)', () => {
    expect(S.cleDe('  Basic-Fit,  Issenheim ')).toBe('basic fit, issenheim');
    expect(S.cleDe('L’Élan d\'Été')).toBe('l elan d ete');
    expect(S.identite('BASIC FIT', [])).toBe(S.identite('Basic-Fit', []));
    expect(S.identite('  ', [])).toBeNull();
  });
  test('un texte rattaché désigne la salle, défait il redevient lui-même', () => {
    let l = [S.choix(BF, [], T0, T1)];
    l = S.poser(l, S.rattachement('Basic Fit Guebwiller', BF.libelle, true, l, T1));
    expect(S.identite('basic-fit guebwiller', l)).toBe(S.identite(BF.libelle, l));
    expect(S.nomDe('Basic Fit Guebwiller', l)).toBe('Basic-Fit, Issenheim');
    l = S.poser(l, S.rattachement('Basic Fit Guebwiller', BF.libelle, null, l, T1));
    expect(S.identite('Basic Fit Guebwiller', l)).toBe('texte:basic fit guebwiller');
    expect(l).toHaveLength(2);
  });
  test('⚠️ un ami ne voit que ce qui a été CHOISI : ni un texte libre, ni « C’est la même »', () => {
    let l = [S.choix(BF, [], T0, T1)];
    l = S.poser(l, S.rattachement('Basic Fit', BF.libelle, true, l, T1));
    expect(S.seVoit(BF.libelle, l)).toBe(true);
    expect(S.seVoit('Basic Fit', l)).toBe(false);
    expect(S.seVoit('Garage', l)).toBe(false);
    expect(l[1].depuis).toBeNull();
  });
  test('⚠️ R75-1 — un texte noté qui désigne une salle déjà choisie se voit : l’écran ne dit plus « Pour toi seul »', () => {
    const chez = S.choix({ chezMoi: true }, [], T0, T1), salle = S.choix(BF, [], T0, T1);
    expect(S.quiVoit('chez moi', [chez])).toBe('Visible de tes amis mutuels');
    expect(S.quiVoit(BF.libelle.toLowerCase(), [salle])).toBe('Visible de tes amis mutuels');
    expect(S.quiVoit('chez moi', [])).toBe('Pour toi seul');
    expect(S.quiVoit('basic fit', [salle, S.rattachement('basic fit', BF.libelle, true, [salle], T1)])).toBe('Pour toi seul');
    expect(require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8')).not.toContain("'Pour toi seul'");
  });
  test('`depuis` garde le premier choix, et part de la séance du jour après un simple rattachement', () => {
    const une = S.choix(BF, [], HIER, HIER);
    expect(S.choix(BF, [une], T0, T1).depuis).toBe(HIER);
    expect(S.choix(BF, [Object.assign({}, une, { depuis: null })], T0, T1).depuis).toBe(T0);
    // R75-2 — une séance ouverte AVANT le premier choix ne le fait pas reculer : ce qui a été noté entre les deux reste privé.
    expect(S.choix(BF, [Object.assign({}, une, { depuis: T1 })], T0, T1).depuis).toBe(T1);
    expect(S.choix({ chezMoi: true }, [], T0, T1)).toEqual({ texte: 'Chez moi', lien: 'chez_moi', reference: null, libelle: null, depuis: T0, modifie_le: T1 });
  });
  test('hors ligne : la réponse la plus récente gagne, et seule celle de l’appareil repart', () => {
    const a = S.choix(BF, [], T0, T1), vieux = Object.assign({}, a, { modifie_le: HIER });
    expect(S.fondre([a], [vieux])).toEqual({ lignes: [a], aPoser: [a] });
    expect(S.fondre([vieux], [a])).toEqual({ lignes: [a], aPoser: [] });
    expect(S.fondre([a], [Object.assign({}, a, { modifie_le: '2026-12-24T10:00:00+00:00' })]).aPoser).toEqual([]);
  });
});

describe('« C’est la même salle ? »', () => {
  const s = (id, salle, debut) => ({ id, salle, debut });
  const l = [S.choix(BF, [], T0, T1)];
  test('le texte libre le plus récent qui partage un mot, une seule fois', () => {
    const seances = [s('a', 'Basic fit', '2026-12-01T10:00:00Z'), s('b', 'basic-fit Guebwiller', '2026-12-10T10:00:00Z'), s('c', 'Garage', '2026-12-20T10:00:00Z')];
    expect(S.texteARattacher(seances, BF.libelle, l, 'x')).toBe('basic-fit Guebwiller');
    const non = S.poser(l, S.rattachement('basic-fit Guebwiller', BF.libelle, false, l, T1));
    expect(S.texteARattacher(seances, BF.libelle, non, 'x')).toBe('Basic fit');
  });
  test('jamais pour « Garage », pour un texte libre du jour, ni sur la séance du jour', () => {
    expect(S.texteARattacher([s('c', 'Garage', T0)], BF.libelle, l, 'x')).toBeNull();
    expect(S.texteARattacher([s('a', 'Basic fit', T0)], 'Basic', l, 'x')).toBeNull();
    expect(S.texteARattacher([s('x', 'Basic fit', T0)], BF.libelle, l, 'x')).toBeNull();
  });
});

describe('la liste', () => {
  const liste = S.annuaire(officielles.salles, [{ id: 'u1', nom: 'Le Hangar', ville: 'Colmar', mienne: true }, { id: 'u2', nom: 'basic fit', ville: 'Issenheim' }]);
  test('la recherche croise le nom et la ville, sans accent ; « St » vaut « Saint »', () => {
    expect(S.chercher(liste, 'issenheim basic', null).salles.map((x) => x.reference)).toEqual(['I681560008']);
    expect(S.chercher(liste, 'fit st louis', null).salles.length).toBeGreaterThan(0);
    expect(S.chercher(liste, 'fitness', null).reste).toBeGreaterThan(0);
    expect(S.chercher(liste, '', null).salles).toEqual([]);
  });
  test('une salle ajoutée est « à confirmer » ; celle que le recensement a déjà ne double pas', () => {
    expect(S.chercher(liste, 'hangar colmar', null).salles[0]).toMatchObject({ reference: 'A:u1', aConfirmer: true, mienne: true });
    expect(liste.filter((x) => x.reference === 'A:u2')).toEqual([]);
  });
  test('autour de moi : les plus proches d’abord, en kilomètres ronds', () => {
    const r = S.autour(liste, { lat: 47.9, lon: 7.25 });
    expect(r[0].s.reference).toBe('I681560008');
    expect(r.every((x, i) => !i || x.km >= r[i - 1].km)).toBe(true);
    expect([S.kmTexte(0.4), S.kmTexte(3.2)]).toEqual(['moins de 1 km', '3 km']);
  });
  test('⚠️ une adresse ne s’ajoute pas ; un nom de rue dans un nom de salle, si', () => {
    expect(S.refusDAjout('12 rue des Lilas', 'Colmar')).toMatch(/Pas d’adresse/);
    expect(S.refusDAjout('Chez Tom', '68000 Colmar')).toMatch(/Pas d’adresse/);
    expect(S.refusDAjout('3 bis, allée du Parc', 'Colmar')).toMatch(/Pas d’adresse/);
    expect(S.refusDAjout('Basic-Fit rue de Pfastatt', 'Mulhouse')).toBeNull();
    expect(S.refusDAjout('', 'Colmar')).toMatch(/nom/);
    expect(S.refusDAjout('x'.repeat(40), 'y'.repeat(30))).toMatch(/trop long/);
  });
});

describe('les écrans', () => {
  const html = (f) => { const c = document.createElement('div'); f(c); return c; };
  test('la page de fin dit qui voit la salle, et pose une seule question à la fois', () => {
    const vu = [];
    const c = html((x) => R.rendreFeuilleFin(x, { compte: { travail: 3 }, titre: '', legende: '', note: '', photos: [], surTitre() {}, surLegende() {}, surNoteSeance() {},
      surTerminer() {}, surAbandonner() {}, choixDeSalle: { texte: BF.libelle, seVoit: true, surOuvrir: () => vu.push('ouvrir'), reuni: null,
        avant: { texte: 'Basic fit', surOui: () => vu.push('oui'), surNon: () => vu.push('non') } } }));
    expect(c.querySelector('.champ-salle span').textContent).toBe('Salle · visible de tes amis mutuels');
    expect(c.querySelector('.salle-carte').textContent).toContain('Tes séances d’avant sont notées « Basic fit ».');
    Array.from(c.querySelectorAll('.salle-ouvrir, .salle-carte button')).forEach((b) => b.click());
    expect(vu).toEqual(['ouvrir', 'oui', 'non']);
  });
  test('« Ta salle » : la liste suit chaque lettre, le champ garde ce qu’on tape quand l’écran se redessine, la source est citée', () => {
    const c = document.createElement('div'); document.body.appendChild(c);
    const vue = { q: '', maj: '24 déc.', surRetour() {}, lister: (q) => [{ titre: 'x' + q, lignes: [{ icone: 'lieu', nom: '<b>n</b>', sous: 'v', etiquette: 'à confirmer', sur() {}, geste: { texte: 'Signaler', sur() {} } }] }] };
    R.rendreChoixDeSalle(c, vue);
    const q = c.querySelector('input');
    q.value = 'col'; q.dispatchEvent(new Event('input'));
    expect(c.querySelector('.salle-titre').textContent).toBe('xcol');
    expect(c.querySelector('.salle-noms b').textContent).toBe('<b>n</b>');
    expect(c.querySelector('.salle-noms small').textContent).toBe('v · à confirmer');
    R.rendreChoixDeSalle(c, Object.assign(vue, { q: 'col' }));
    expect(c.querySelector('input').value).toBe('col');
    expect(c.querySelector('.salle-source').textContent).toMatch(/ministère des Sports \(24 déc\.\)/);
    c.remove();
  });
  test('chez un ami : le nom de la salle, ou « Home gym de … », sinon rien', () => {
    expect(S.pourUnAmi({ libelle: BF.libelle, chez_moi: false }, 'leo')).toBe('Basic-Fit, Issenheim');
    expect(S.pourUnAmi({ libelle: null, chez_moi: true }, 'leo')).toBe('Home gym de leo');
    expect(S.pourUnAmi(undefined, 'leo')).toBeNull();
  });
});

describe('le câblage', () => {
  const corps = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); const ligne = app.slice(i, app.indexOf('\n', i)); return /\}\s*$/.test(ligne) ? ligne : app.slice(i, app.indexOf('\n  }', i) + 4); };
  test('⚠️ la position ne sort pas de la page : ni file, ni base, ni disque', () => {
    expect(corps('chercherAutour')).not.toMatch(/Donnees|poser\(|Cache|localStorage|fetch/);
    expect(corps('fermerLaSalle')).toMatch(/feuille\.salle = null/);
  });
  test('une salle ne part que vers une base qui la connaît, et par la file', async () => {
    const essai = async (enBase) => {
      const local = { sallesPerso: [], sallesEnBase: enBase }, pose = [];
      await new Function('local', 'Salles', 'garderSallesPerso', 'poserSalle', corps('noterSalle') + 'return noterSalle;')(local, S, async () => {}, async (x) => pose.push(x))(S.choix(BF, [], T0, T1));
      return [local.sallesPerso.length, pose.length];
    };
    expect(await essai(false)).toEqual([1, 0]);
    expect(await essai(true)).toEqual([1, 1]);
  });
  test('les salles du fil qui ne se lisent pas ne coûtent que cette ligne ; les miennes ne se demandent pas', async () => {
    const demandes = [];
    const f = (Donnees) => new Function('Donnees', 'Salles', 'console', 'texteErreur', corps('poserLesSalles') + 'return poserLesSalles;')(Donnees, S, { warn() {} }, String);
    const fil = [{ session_id: 'a', pseudo: 'leo' }, { session_id: 'b', pseudo: 'moi', mienne: true }];
    await f({ socialSalles: async (ids) => { demandes.push(ids); return { a: { chez_moi: true } }; } })(fil);
    expect(demandes).toEqual([['a']]);
    expect(fil.map((l) => l.salle)).toEqual(['Home gym de leo', undefined]);
    await f({ socialSalles: async () => { throw new Error('PGRST202'); } })(fil);
    expect(fil[0].salle).toBe('Home gym de leo');
  });
});
