/** @jest-environment node */
//
// 24/12/2026 — LE FILM DE L'ANNÉE (specs/deltas/2026-12-24-film-de-l-annee.md) : ses faits sortent des écrans déjà assemblés (`Annee.ecrans3D`), rien ne
// se recalcule ; quand le film n'a pas la scène qu'il faut, `null` : l'app joue les écrans d'avant. Le rendu et le secours se jouent dans
// `tests/banc/film-annee.js`. Une année inventée (`tests/banc/fixtures/film-annee.js`).

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
global.self = global;
const Modele = require('../../v2/js/modele.js');
const Annee = require('../../v2/js/annee.js');
const Film = require('../../v2/js/annee-film.js');
const F = require('../banc/fixtures/film-annee.js');
const PERSONNES = require('../banc/fixtures/film-personnes.js');
const V2 = path.join(__dirname, '../../v2');
const lire = (f) => fs.readFileSync(path.join(V2, f), 'utf8');
const tonnes = (kg, objet) => ({ tonnes: { kg, objet }, tete: { mode: 'tonnes', kg, objet, nonComptees: 0 } });

describe('les faits du film sont ceux des écrans d’avant', () => {
  const v = F.vue(), f = Film.faits(v), e = {};
  Annee.ecrans3D(v).contenu.forEach((x) => { e[x.cle] = x.donnees; });
  test('le chiffre de tête, l’objet, les muscles, ce qui a avancé, les médailles, la charge', () => {
    expect([f.tete.valeur, f.objet.genre, f.objet.n, f.objet.texte]).toEqual([812, 'avion', 5, e.tonnes.phrase]);
    expect(f.zones).toEqual(e.muscle.zones.map((z) => [z.cle, z.libelle, z.pct]));
    expect([f.avance.de, f.avance.a, f.avance.genre, f.avance.gain]).toEqual([e.avance.a, e.avance.b, 'barre', e.avance.pill]);
    expect(f.medailles.total).toBe(e.medailles.total);
    expect([f.charge.de, f.charge.a, f.charge.titre, f.charge.vie, f.charge.quand]).toEqual([90, 110, e.charge.titre, 'La plus lourde de ta vie.', 'avant 2026']);
    expect(f.phrase).toBe(Modele.suiteDeLAnnee ? Annee.ecrans3D(v).ouverture.donnees.phrase : '');
  });
  test('les tonnes au dixième, écrites comme dans l’app ; les séries non comptées se disent aussi', () => {
    expect([f.tete.texte, f.tete.note]).toEqual([Modele.tonnesTexte(812400), '']);
    const o = tonnes(812400, F.OBJET); o.tete.nonComptees = 408;
    expect(Film.faits(F.vue({}, o)).tete.note).toBe(Modele.phraseNonComptees(408));
  });
  test('avant la fin de l’année, le jour sans répéter l’année', () => {
    expect([Film.faits(F.vue({ aujourdhui: '2026-12-24' })).au, f.au]).toEqual(['au 24\u00a0déc.', '']);
  });
  test('la charge la plus lourde de la vie ne se dit que si c’est vrai', () => {
    const b = F.bilan(); b.charge.vie = false;
    expect(Film.faits(F.vue({ bilan: b })).charge.vie).toBe('');
  });
  test('la statue suit le sexe du profil ; sans réponse, celle de l’homme, comme le bonhomme des muscles', () => {
    expect([F.vue({ sexe: 'femme' }), F.vue({ sexe: null })].map((x) => Film.faits(x).sexe)).toEqual(['femme', 'homme']);
  });
});

describe('un disque vaut un poids rond, et le compte tient sur un téléphone', () => {
  test.each([[280000, 100], [431000, 200], [812400, 500], [2900000, 1000], [3420000, 2000], [9800000, 5000]])('%i kg : un disque = %i kg', (kg, u) => {
    expect(Film.kgParPiece(kg, Film.DISQUES_MAX, 10)).toBe(u);
    expect(Math.round(kg / u)).toBeLessThanOrEqual(Film.DISQUES_MAX);
  });
  test('l’écran dit la même unité que le disque gravé et que la légende de l’objet', () => {
    const f = Film.faits(F.vue({}, tonnes(431000, F.LOCOMOTIVE)));
    expect([f.disques, f.disque, f.gravure, f.objet.disques, f.objet.note]).toEqual([2155, 'Un disque = 200\u00a0kg', '200\u00a0KG', 350, 'une locomotive diesel ≈ 70 t, soit 350 disques']);
  });
});

describe('où tombent les médailles : le type de tête, seulement s’il dit quelque chose', () => {
  const tete = (repartition) => Film.faits(F.vue({ repartition })).medailles.tete;
  const types = (...n) => n.map((x, i) => ({ cle: ['serie', 'force'][i], libelle: ['Meilleure série', 'Force estimée'][i], n: x }));
  test('un type devant', () => { expect(tete({ total: 48, types: types(21, 15) })).toEqual({ n: 21, quoi: Modele.typeQuiDomine({ total: 48, types: types(21, 15) }).fait, titre: 'Fan de séries', dit: Modele.DITS_DES_TYPES.serie.phrase }); });
  test('égalité en tête, trop peu de médailles, ou rien de lu : on se tait', () => {
    expect([tete({ total: 40, types: types(20, 20) }), tete({ total: 9, types: types(7, 2) }), tete({ total: 0, types: [] })]).toEqual([null, null, null]);
  });
});

describe('le film se choisit sur l’année vécue, jamais sur le but coché', () => {
  const genre = (v) => { const f = Film.faits(v); return f && f.genre; };
  const sans = (cle) => { const b = F.bilan(); b[cle] = null; return F.vue({ bilan: b }); };
  test.each(PERSONNES.map((p) => [p.cas, p]))('%s', (cas, p) => { expect(genre(p.vue)).toBe(p.film); });
  test('la même année, quel que soit le but : le même film', () => {
    ['force', 'muscle', 'les_deux', 'forme', 'calisthenie', null].forEach((objectif) => { expect(genre(F.vue({ objectif }))).toBe('charges'); });
  });
  test('il manque une scène au film des charges : « Le poids de l’année », sans cette scène', () => {
    expect(Film.faits(sans('avance'))).toMatchObject({ genre: 'poids', avance: null, medailles: { n: 48 } });
    expect(genre(sans('charge'))).toBe('poids');
    expect(Film.faits(F.vue({ medaillesAnnee: { total: 0, medailles: [] } }))).toMatchObject({ genre: 'poids', medailles: null });
    expect(genre(F.vue({}, tonnes(90000, Object.assign({}, F.OBJET, { cle: 'autocar' }))))).toBe('poids');
    Film.OBJETS.forEach((o) => { expect(fs.existsSync(path.join(V2, 'annee', o + '.js'))).toBe(true); });
    const b = F.bilan(); b.charge = { slug: 'pompes', nom: 'Pompes', variante: 'corps', kg: null, reps: 30, avant: 20, vie: true };
    expect(genre(F.vue({ bilan: b }))).toBe('poids');
  });
  test('ni tonnes, ni deux muscles : les écrans d’avant', () => {
    expect([genre(sans('tete')), genre(F.vue({}, { zones: F.ZONES.slice(0, 1) }))]).toEqual([null, null]);
  });
  test('la montée se pose dans les deux films dès que les tractions dépassent la tour Montparnasse, jamais avant', () => {
    const montee = (tractions, sur) => Film.faits(F.vue(sur, { tractions })).montee;
    expect([undefined, 0, 420].map((n) => montee(n))).toEqual([null, null, null]);
    expect(montee(421)).toMatchObject({ tractions: 421, pas: .5 });
    expect(montee(700, { salleCharge: null }).tractions).toBe(700);
    const h = montee(421).reperes.map((r) => r.h); expect(h).toEqual(h.slice().sort((x, y) => x - y));
  });
  test('l’ascension : une année au poids du corps et une échelle assez haute ; chaque scène seulement si elle a avancé', () => {
    const bilan = (sur) => Object.assign({ tonnes: { kg: 0, objet: null }, tete: { mode: 'reps', reps: 9000, series: 800 }, tractions: 900, tractionsDAffilee: { avant: 10, pendant: 10 }, tenues: {}, avance: null, charge: null }, sur);
    const f = (sur) => Film.faits(F.vue({}, bilan(sur))), tenue = (de, a) => ({ nom: 'Front Lever', de, a, jourDe: '2026-01-11', jourA: '2026-11-28' });
    expect(f({ tractions: 420 })).toBeNull();
    expect(f({})).toMatchObject({ genre: 'tractions', montee: null, tractions: 900, reps: 9000, figure: null, suite: null, tonnes: '' });
    expect(f({ tenues: { front_lever_groupe: tenue(5, 30) } }).figure).toBeNull();   // une marche avant la figure n'est pas la figure
    expect(f({ tenues: { front_lever: tenue(8, 8) } }).figure).toBeNull();
    expect(f({ tenues: { front_lever: tenue(8, 20) } }).figure).toMatchObject({ cle: 'front_lever', de: 8, a: 20 });
    expect(f({ tractionsDAffilee: { avant: 0, pendant: 9 } }).suite).toBeNull();
    expect(f({ tractionsDAffilee: { avant: 9, pendant: 14 } }).suite).toMatchObject({ de: 9, a: 14 });
  });
  test('ce qui a avancé : la pile, la barre, les haltères au pas régulier ; ailleurs, pas de scène', () => {
    const gain = (salleAvance, de, a) => { const b = F.bilan(); Object.assign(b.avance.choisi, { de, a }); return Film.faits(F.vue({ salleAvance, salleCharge: null, bilan: b })).avance; };
    expect(gain({ kind: 'halteres', crans: [10, 12, 14, 16] }, 10, 16)).toMatchObject({ genre: 'halteres', crans: 3, de: 10, a: 16, reps: '8 reps' });
    expect(gain(F.PILE, 30, 45)).toMatchObject({ genre: 'pile', pas: 5, plaques: 20 });
    expect(gain(F.SALLE, 60, 72.5)).toMatchObject({ genre: 'barre', barre: 20 });
    expect([{ kind: 'halteres', crans: [10, 12, 15, 16] }, { kind: 'lest', disques: [10] }, { kind: 'machine', pas: 5, nb: 1 }, { kind: 'machine', pas: 2, nb: 45 }].map((x) => gain(x, 10, 16))).toEqual([null, null, null, null]);
    expect(Film.faits(F.vue({ salleAvance: F.PILE })).avance).toMatchObject({ genre: 'pile', pas: 5, plaques: 20 });
  });
  test('« Le poids de l’année » : du moins au plus travaillé, une pièce au poids rond, d’au moins 5 kg, et autant d’haltères que de poids soulevé aux haltères', () => {
    PERSONNES.filter((p) => p.film === 'poids').forEach((p) => {
      const f = Film.faits(p.vue), pct = f.muscles.map((m) => m[1]);
      expect(pct).toEqual(pct.slice().sort((a, b) => a - b));
      expect(f.pieces).toBeGreaterThan(800); expect(f.pieces).toBeLessThanOrEqual(Film.PIECES_MAX);
      const t = p.vue.bilan.tonnes, u = Number(f.pieceDite.replace(/\D/g, ''));
      expect(u).toBeGreaterThanOrEqual(5); expect(Math.abs(f.pieces * u - t.kg)).toBeLessThanOrEqual(u);
      // tout aux haltères : plus de pile pour porter les noms des muscles, donc rien que des plaques
      expect(f.halteres).toBe(t.halteres === t.kg ? 0 : Math.round(t.halteres / u));
      expect(f.unite).toMatch(f.halteres ? /^Une plaque ou un haltère = / : /^Une plaque = /); expect(!!f.partHalteres).toBe(f.halteres > 0); expect(f.partHalteres).not.toMatch(/\d{4}/);
      expect(!!f.compteur).toBe(t.kg < 10000);
    });
  });
  test('le cardio se dit à la minute, jamais arrondi à l’heure ; sous une demi-heure dans l’année, pas de scène', () => {
    const cardioDeTete = { slug: 'randonnee', nom: 'Randonnée', seul: true };
    expect([null, 5, 29, 30, 31, 90].map((cardio) => (Film.faits(F.vue({ salleCharge: null }, { cardio, cardioDeTete })).cardio || {}).minutes)).toEqual([undefined, undefined, undefined, 30, 31, 90]);
  });
  test('le cardio du film est celui que la personne a fait : sa machine si le film la dessine, jamais la machine d’un autre', () => {
    const dessin = (slug, seul) => Film.faits(F.vue({ salleCharge: null }, { cardio: 90, cardioDeTete: { slug, nom: slug, seul } })).cardio;
    expect(['tapis_roulant', 'marche_inclinee_tapis', 'velo_machine', 'randonnee', 'natation', 'exercice_inconnu'].map((s) => dessin(s, true).dessin)).toEqual(['tapis', 'tapis', 'velo', '', '', '']);
    expect(dessin('natation', false)).toMatchObject({ minutes: 90, nom: 'Natation', seul: false });
  });
  test('une lumière du cardio : dix minutes, une demi-heure, une heure, puis des heures entières', () => {
    const pas = (cardio) => Film.faits(F.vue({ salleCharge: null }, { cardio, cardioDeTete: { slug: 'tapis_roulant', nom: 'Tapis', seul: true } })).cardio.pas;
    expect([30, 73, 240, 241, 720, 721, 10800, 10801].map(pas)).toEqual([10, 10, 10, 30, 30, 60, 60, 120]);
  });
  describe('la page cardio (l’escale)', () => {
    const s = (o) => Object.assign({ secondes: 3600, distance: 0, denivele: 0 }, o), escale = (slug, sorties, cardio, vue) => Film.faits(F.vue(vue || {}, { cardio: cardio || 300, cardioDeTete: { slug, nom: 'Padel', seul: true, sorties } })).escale;
    test('la montée si chaque sortie la porte, sinon les kilomètres, sinon le temps : jamais un total où il manque des sorties', () => {
      expect(escale('randonnee', [s({ distance: 8000, denivele: 600 }), s({ distance: 9000, denivele: 700 })])).toMatchObject({ decor: 'montagne', mesure: 'denivele', total: 1300, sorties: [600, 700], debut: '2 randonnées', dit: '1\u202f300\u00a0m', suite: 'de montée · 17\u00a0km' });
      expect(escale('randonnee', [s({ distance: 8000, denivele: 600 }), s({ distance: 9000 })])).toMatchObject({ mesure: 'distance', total: 17000, dit: '17\u00a0km', suite: 'en 2 h', sommet: { h: 0, tours: 0, dit: '' }, etapes: [{ v: 8000, dit: '+\u00a08\u00a0km' }, { v: 9000, dit: '+\u00a09\u00a0km' }] });
      expect(escale('randonnee', [s({ distance: 40 }), s({ distance: 12000 })]).etapes[0].dit).toBe('+\u00a040\u00a0m'); // jamais « + 0 km »
      expect(escale('cyclisme', [s({ distance: 8000 }), s()])).toMatchObject({ decor: 'route', velo: true, mesure: 'secondes', total: 7200, debut: '2 sorties à vélo', dit: '2 h', suite: '' });
    });
    const montagne = (...m) => escale('randonnee', m.map((d) => s({ denivele: d }))).sommet;
    test('la montagne : la première que l’année ne dépasse pas de plus d’un dixième ; au-delà de l’Everest, on repart du pied', () => {
      expect([12, 515, 1190, 1200, 2100, 2110, 3000, 4100, 5200, 5290, 6400, 7546, 9700].map((d) => montagne(d).cle)).toEqual(['table', 'table', 'table', 'ventoux', 'ventoux', 'canigou', 'canigou', 'fuji', 'blanc', 'kili', 'kili', 'everest', 'everest']);
      expect(montagne(7546)).toEqual({ cle: 'everest', h: 8849, tours: 0, dit: 'L’Everest en fait 8\u202f849\u00a0m' });
      expect(montagne(9900)).toMatchObject({ cle: 'everest', tours: 1, dit: 'L’Everest, et 1\u202f051\u00a0m de plus' });
      expect(montagne(20000)).toMatchObject({ tours: 2, dit: '2 fois l’Everest, et 2\u202f302\u00a0m de plus' }); expect(montagne(17698).dit).toBe('2 fois l’Everest');
      expect(montagne(300).dit).toBe('La montagne de la Table, au Cap, en fait 1\u202f086\u00a0m');
    });
    test('une étape par sortie, dans l’ordre ; au-delà de vingt-quatre, une par mois ; elles font le total', () => {
      const e = escale('trail', [s({ denivele: 499 }), s({ denivele: 1313 })]); expect(e.etapes).toEqual([{ v: 499, dit: '+\u00a0499\u00a0m' }, { v: 1313, dit: '+\u00a01\u202f313\u00a0m' }]);
      const n = (k) => escale('randonnee', Array.from({ length: k }, (_, i) => s({ denivele: 100 + i, jour: '2026-' + String(1 + Math.floor(i / 3)).padStart(2, '0') + '-05' }))); expect(n(24).etapes).toHaveLength(24);
      expect(n(25).etapes).toHaveLength(9); expect(n(25).etapes[2]).toEqual({ v: 321, dit: 'mars +\u00a0321\u00a0m' }); expect(n(25).etapes.reduce((t, x) => t + x.v, 0)).toBe(n(25).total);
      expect(escale('cyclisme', [s({ distance: 8000 })]).etapes).toBeUndefined();
    });
    test('chaque montagne a son image et son chemin, du niveau de la mer au sommet, sans sortir de l’image', () => {
      const chemins = new Function(lire('annee/sommets.js') + ';return SOMMETS;')();
      expect(Object.keys(chemins).sort()).toEqual(Film.SOMMETS.map((x) => x.cle).sort()); expect(Film.SOMMETS.map((x) => x.h)).toEqual([1086, 1910, 2785, 3776, 4807, 5895, 8849]);
      Film.SOMMETS.forEach((x) => { expect(chemins[x.cle]).toHaveLength(121); expect(Math.min(...chemins[x.cle])).toBeGreaterThan(200); expect(Math.max(...chemins[x.cle])).toBeLessThan(720); expect(fs.statSync(path.join(V2, 'annee/sommet-' + x.cle + '.webp')).size).toBeLessThan(120000); });
    });
    // la scène sans l'image : ses temps, lus par le montage et la bande son
    const scene = (m) => new Function('FAITS', lire('annee/sommets.js') + lire('annee/escale-montagne.js') + ';return Escale;')({ escale: escale('randonnee', m.map((d, i) => s({ denivele: d, jour: '2026-' + String(1 + i % 12).padStart(2, '0') + '-05' }))) });
    test('la montagne tient dans le film, d’une sortie à cent, et le total attend que tout soit arrêté', () => {
      [[640], [180, 240, 95], Array(11).fill(700), Array(24).fill(400), Array(100).fill(900)].forEach((m) => {
        const E = scene(m), c = E.coups(); expect(E.DUREE).toBeLessThanOrEqual(19.4); expect(E.DUREE - E.ARRIVE).toBeGreaterThanOrEqual(4);
        c.forEach((x, i) => { expect(x).toBeGreaterThan(i ? c[i - 1] : E.ALLUME); }); expect(c[c.length - 1]).toBeLessThan(E.ARRIVE - .5);
      });
    });
    test('chaque cardio a son paysage ; un exercice inconnu a la route et son nom', () => {
      expect(['natation', 'rameur', 'escaliers', 'tapis_roulant'].map((x) => { const e = escale(x, [s()]); return [e.decor, e.coque, e.suite]; })).toEqual([['lac', false, ''], ['lac', true, ''], ['montagne', false, ''], ['route', false, '']]);
      expect(escale('padel_a_moi', [s(), s()])).toMatchObject({ decor: 'route', velo: false, nom: 'Padel', debut: '2 séances (padel)', dit: '2 h' });
    });
    test('une seule séance se dit au singulier', () => {
      expect(escale('natation', [s({ distance: 1800 })])).toMatchObject({ debut: '1 séance de natation', nom: 'Ta séance de natation', dit: '1\u202f800\u00a0m', suite: 'en 60 min' });
      expect(['randonnee', 'trail', 'marche_inclinee_tapis', 'padel_a_moi'].map((x) => escale(x, [s()]).debut)).toEqual(['1 randonnée', '1 sortie en trail', '1 marche sur tapis', '1 séance (padel)']);
      ['alpinisme', 'escaliers', 'cyclisme', 'velo_machine', 'course_a_pieds', 'roller', 'kayak', 'rameur', 'snowboard', 'spinning'].forEach((x) => expect(escale(x, [s()]).debut).toMatch(/^1 \S+[^s ] .+$|^1 course$/));
    });
    test('un seul texte à la fois, et aucun chiffre pendant que l’image bouge', () => {
      const src = lire('annee/escale.js'), n = (k) => +new RegExp('\\b' + k + ' = ([\\d.]+)').exec(src)[1], A = n('ALLUME'), Z = n('ARRIVE');
      const mots = /  function ecrire\(t\) \{[\s\S]*?\n  \}\n/.exec(src)[0];
      expect(mots.match(/dit\([^;]*S\.\w+/g).map((x) => /S\.\w+/.exec(x)[0])).toEqual(['S.debut', 'S.dit', 'S.suite']);   // rien d'autre ne s'écrit, ni compteur ni avancée
      expect(mots).toContain('S.debut, \'Barlow Condensed\', 800, ALLUME + .1)'); expect(mots).toContain('dit(ARRIVE - .1,');
      expect(Z - A).toBeGreaterThanOrEqual(6); expect(n('DUREE') - Z).toBeGreaterThanOrEqual(3);
    });
    test('rien sous une demi-heure dans l’année, ni sans le détail des séances', () => {
      expect(escale('randonnee', [s()], 29)).toBeNull(); expect(escale('randonnee', [])).toBeNull(); expect(escale('randonnee', undefined)).toBeNull();
      expect(escale('course_a_pieds', [s({ secondes: 1800 }), s({ secondes: 0, distance: 6000 })])).toBeNull();   // aucune mesure commune aux deux
    });
    test('dans « Le poids de l’année », une machine dessinée garde sa scène, le reste a son paysage : jamais les deux', () => {
      expect(escale('tapis_roulant', [s()], 90, { salleCharge: null })).toBeNull();
      expect(escale('natation', [s()], 90, { salleCharge: null })).toMatchObject({ decor: 'lac' });
    });
  });
});

describe('le document et les fichiers', () => {
  const scenes = fs.readdirSync(path.join(V2, 'annee'));
  test('aucune puissance d’un nombre qui peut passer sous zéro : sur une vraie carte graphique, c’est un point noir', () => {
    // un bord adouci (MSAA) prolonge une coordonnée au-delà de 1, et deux directions alignées donnent parfois un peu plus que 1
    const fautes = scenes.filter((f) => /\.js$/.test(f)).flatMap((f) => (lire('annee/' + f).match(/pow\(1\.-(?:max|abs|a)\b[^;]{0,30}|pow\([yh],[^;]{0,20}|(?<!Math\.)pow\(\([^()]*[+-][^;]{0,20}/g) || []).map((x) => f + ' : ' + x));
    expect(fautes).toEqual([]);
  });
  test('ni script ni style en ligne (la CSP les refuse), aucun mot de la personne dans le document', () => {
    const d = Film.documentDuFilm(Film.faits(F.vue({ qui: '<img src=x>' })));
    expect(d).not.toMatch(/<style|\sstyle=|\son[a-z]+=|<script>|<img/);
  });
  test('chaque scène chargée par le départ existe, chaque fichier du dossier est chargé', () => {
    const listes = /var SCENES = \{([\s\S]*?)\n  \};/.exec(lire('annee/depart.js'))[1] + /var MONTEE = \[.*\];/.exec(lire('annee/depart.js'))[0] + "'escale' 'escale-son' 'montage' 'sommets' 'signature'" + (lire('js/annee-film.js').match(/decor: '(montagne|route|lac)'/g) || []).map((x) => "'escale-" + x.slice(8)).join(' '), noms = (listes.match(/'([a-z-]+)'/g) || []).map((x) => x.slice(1, -1));
    const attendus = noms.filter((n) => n !== 'statue-' && n !== 'figure-' && n !== 'pile').concat(['lecteur', 'statue-homme', 'statue-femme', 'figure-homme', 'figure-femme', 'depart'], Film.OBJETS).map((n) => n + '.js').concat(['film.css', 'nuages.webp'], Film.SOMMETS.map((x) => 'sommet-' + x.cle + '.webp'));
    expect(scenes.slice().sort()).toEqual([...new Set(attendus)].sort());
  });
  test('rien au démarrage de l’app : ni la coquille du service worker, ni la page', () => {
    const sw = lire('service-worker.js'), page = lire('index.html');
    ['annee-film.js', '/annee/'].forEach((x) => { expect(sw).not.toContain(x); expect(page).not.toContain(x); });
  });
  test('fermé tant qu’il n’a pas été essayé sur un vrai téléphone', () => {
    expect(lire('js/config.js')).toMatch(/FILM_DE_L_ANNEE_OUVERT: false/);
    expect(lire('js/config.js')).toMatch(/FILM_DU_WINTER_ARC_OUVERT: false/);
  });
});

describe('la phrase de fin suit la situation, sans jamais dire l’absence', () => {
  const Bilans = require('../../v2/js/bilans.js');
  const semaines = (de, n, pas) => Array.from({ length: n }, (_, i) => new Date(Date.parse(de) + i * (pas || 1) * 7 * 864e5).toISOString().slice(0, 10));
  const situation = (jours, fin) => Bilans.situationDe(jours, '2026-01-01', fin || '2026-12-31');
  test('les situations, aux bords', () => {
    expect(situation([])).toBeNull();
    expect(situation(['2026-11-06', '2026-11-20'])).toBe('arrive');                       // 55 jours
    expect(situation(['2026-11-05', '2026-11-20'])).toBe('parfois');                      // 56 jours, deux semaines sur neuf
    expect(situation(semaines('2026-01-05', 40))).toBe('longtemps');                      // la dernière le 5 octobre : 87 jours
    expect(situation(semaines('2026-01-05', 41))).toBe('souvent');                        // 80 jours : on ne le croit pas parti
    expect(situation(semaines('2025-01-06', 52, 2))).toBe('souvent');                     // une semaine sur deux, l'historique d'avant ne compte pas
    expect(situation(semaines('2026-01-05', 6).concat(semaines('2026-11-16', 6)))).toBe('souvent');   // un long trou, puis un retour bien lancé
    expect(situation(semaines('2026-01-05', 12).concat('2026-11-16'))).toBe('parfois');
    expect(situation(semaines('2026-11-02', 3), '2026-11-20')).toBe('arrive');            // l'année qui court : jusqu'à aujourd'hui
  });
  const fin = (s, sur, bilan) => Film.faits(F.vue(sur, Object.assign({ situation: s }, bilan))).fin.map((l) => l[0]).join(' ');
  test('les phrases, avec un fait à la personne quand il existe', () => {
    expect(fin('arrive')).toBe('2026, c’était l’échauffement. La suite en 2027.');
    expect(fin('longtemps')).toMatch(/^La salle est toujours là\. Et tes 110\s?kg aussi\.$/);
    expect(fin('souvent')).toBe('Rendez-vous en 2027.');
    expect(fin('parfois')).toMatch(/^Développé couché : 72,5\s?kg\. Et si 2027 allait plus haut \?$/);
    expect(fin('longtemps', { salleCharge: null }, { avance: null, charge: null })).toBe('La salle est toujours là. À ton rythme.');
    expect(fin('parfois', { salleCharge: null }, { avance: null, charge: null })).toBe('En 2027, tu peux faire encore mieux.');
  });
});
