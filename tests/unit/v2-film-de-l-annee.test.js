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
    expect(Film.kgParDisque(kg)).toBe(u);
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

describe('sans la scène qu’il faut : `null`, donc les écrans d’avant', () => {
  const sans = (cle) => { const b = F.bilan(); b[cle] = null; return F.vue({ bilan: b }); };
  test.each(['forme', 'calisthenie', 'sans_reponse', null])('but %s : son film n’est pas encore validé', (objectif) => { expect(Film.faits(F.vue({ objectif }))).toBeNull(); });
  test.each(['force', 'muscle', 'les_deux'])('but %s : le film', (objectif) => { expect(Film.faits(F.vue({ objectif }))).not.toBeNull(); });
  test('ni avancée, ni charge, ni médaille, ni tonnage', () => {
    expect(['avance', 'charge', 'tete'].map((c) => Film.faits(sans(c)))).toEqual([null, null, null]);
    expect(Film.faits(F.vue({ medaillesAnnee: { total: 0, medailles: [] } }))).toBeNull();
  });
  test('un objet que le film ne sait pas construire', () => {
    expect(Film.faits(F.vue({}, tonnes(90000, Object.assign({}, F.OBJET, { cle: 'autocar' }))))).toBeNull();
    Film.OBJETS.forEach((o) => { expect(fs.existsSync(path.join(V2, 'annee', o + '.js'))).toBe(true); });
  });
  test('ce qui a avancé aux haltères ou au lest ; une pile de machine illisible ou trop haute ; la charge au poids du corps', () => {
    expect([{ kind: 'halteres', crans: [10, 12] }, { kind: 'lest', disques: [10] }, { kind: 'machine', pas: 5, nb: 1 }, { kind: 'machine', pas: 2, nb: 45 }]
      .map((salleAvance) => Film.faits(F.vue({ salleAvance })))).toEqual([null, null, null, null]);
    expect(Film.faits(F.vue({ salleAvance: F.PILE })).avance).toMatchObject({ genre: 'pile', pas: 5, plaques: 20 });
    const b = F.bilan(); b.charge = { slug: 'pompes', nom: 'Pompes', variante: 'corps', kg: null, reps: 30, avant: 20, vie: true };
    expect(Film.faits(F.vue({ bilan: b }))).toBeNull();
  });
});

describe('le document et les fichiers', () => {
  const scenes = fs.readdirSync(path.join(V2, 'annee'));
  test('ni script ni style en ligne (la CSP les refuse), aucun mot de la personne dans le document', () => {
    const d = Film.documentDuFilm(Film.faits(F.vue({ qui: '<img src=x>' })));
    expect(d).not.toMatch(/<style|\sstyle=|\son[a-z]+=|<script>|<img/);
  });
  test('chaque scène chargée par le départ existe, chaque fichier du dossier est chargé', () => {
    const depart = lire('annee/depart.js'), noms = (/return \[([\s\S]*?)\]\s*\n/.exec(depart)[1].match(/'([a-z-]+)'/g) || []).map((x) => x.slice(1, -1));
    const attendus = noms.filter((n) => n !== 'statue-' && n !== 'pile').concat(['statue-homme', 'statue-femme', 'depart'], Film.OBJETS).map((n) => n + '.js').concat(['film.css']);
    expect(scenes.slice().sort()).toEqual([...new Set(attendus)].sort());
  });
  test('rien au démarrage de l’app : ni la coquille du service worker, ni la page', () => {
    const sw = lire('service-worker.js'), page = lire('index.html');
    ['annee-film.js', '/annee/'].forEach((x) => { expect(sw).not.toContain(x); expect(page).not.toContain(x); });
  });
  test('fermé tant qu’il n’a pas été essayé sur un vrai téléphone', () => {
    expect(lire('js/config.js')).toMatch(/FILM_DE_L_ANNEE_OUVERT: false/);
  });
});
