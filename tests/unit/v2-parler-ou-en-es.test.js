// « Parler au coach » (14/12/2026) — « je veux faire un muscle-up » : la carte « Où tu en es », lue dans les séances, échelle par échelle.
// Les liens entre échelles (`Modele.LIENS_DE_FIGURES`) : un repère chiffré seulement s'il est sourcé ; une absence se DEMANDE, ne se compte jamais.
const fs = require('fs');
const path = require('path');
global.THModele = require('../../v2/js/modele.js');
global.THMoteur = require('../../v2/js/moteur.js');
global.THSemaine = require('../../v2/js/semaine.js');
global.THPeriode = require('../../v2/js/periode.js');
global.THProfil = require('../../v2/js/profil.js');
global.THAssistant = require('../../v2/js/assistant.js');
global.THRoutines = require('../../v2/js/routines.js');
const M = global.THModele;
const P = require('../../v2/js/parler.js');

const rang = (echelle, rg, slug, nom) => ({ slug, nom, echelle, echelle_rang: rg });
const catalogue = [
  rang('tractions', 1, 'traction_assistee', 'Tractions Assistées'), rang('tractions', 3, 'tractions', 'Tractions'), rang('tractions', 4, 'tractions_leste', 'Tractions Lestées'),
  rang('dips_torse', 3, 'dips_torse', 'Dips Torse'), rang('dips_torse', 4, 'dips_torse_lestes', 'Dips Torse Lestés'),
  rang('pompes', 3, 'pompes', 'Pompes'), rang('pompes_pike', 1, 'pompes_pike', 'Pompes Pike'),
  rang('muscle_up', 1, 'tractions_explosives', 'Tractions Explosives'), rang('muscle_up', 2, 'transition_muscle_up', 'Transition'),
  rang('muscle_up', 3, 'muscle_up', 'Muscle-Up (Barre Fixe)'), rang('front_lever', 5, 'front_lever', 'Front Lever'),
  rang('poirier', 1, 'trepied', 'Trépied'), rang('poirier', 2, 'poirier_contre_mur', 'Poirier contre le Mur'), rang('poirier', 4, 'poirier', 'Poirier'),
  rang('ecart_facial', 1, 'fente_basse_genou_coussin', 'Fente Basse'), rang('ecart_facial', 2, 'demi_grand_ecart', 'Demi-Grand Écart'),
  rang('ecart_facial', 7, 'grand_ecart_facial', 'Grand Écart Facial'),
  rang('ecart_lateral', 1, 'squat_repos', 'Squat de Repos'), rang('ecart_lateral', 7, 'grand_ecart_lateral', 'Grand Écart Latéral')
];
const index = {}; catalogue.forEach((x) => { index[x.slug] = x; });
const fait = (t) => (slug) => (t[slug] ? { date: t[slug] } : null);

describe('les liens entre échelles', () => {
  test('les liens nomment une marche par son SLUG (lus sur le catalogue de la base le 14/12/2026 : tractions, dips_torse, pompes, pompes_pike)', () => {
    Object.keys(M.LIENS_DE_FIGURES).forEach((f) => M.LIENS_DE_FIGURES[f].liens.forEach((l) => {
      expect(typeof l.marche).toBe('string');
      expect(l.marche).toMatch(/^[a-z0-9_]+$/);
      expect(['C', 'S', 'K']).toContain(l.niveau);
      if (l.repere) { expect(l.repere.n).toBeGreaterThan(0); expect(l.niveau).not.toBe('K'); }   // un repère chiffré vient d'une page lue
    }));
  });
  test('le muscle-up lie les tractions ET les dips, sans aucun chiffre ; le poirier n\'a aucun lien', () => {
    const mu = M.LIENS_DE_FIGURES.muscle_up.liens;
    expect(mu.map((l) => l.echelle)).toEqual(['tractions', 'dips_torse']);
    mu.forEach((l) => expect(l.repere).toBeNull());
    expect(M.LIENS_DE_FIGURES.poirier.liens).toEqual([]);
  });
  test('aucun lien ne tourne en rond : une figure ne se lie jamais à sa propre échelle', () => {
    Object.keys(M.LIENS_DE_FIGURES).forEach((f) => M.LIENS_DE_FIGURES[f].liens.forEach((l) => expect(l.echelle).not.toBe(f)));
  });
  test('figuresVisables : seulement les figures dont l\'échelle est au catalogue', () => {
    expect(M.figuresVisables(index).sort()).toEqual(['front_lever', 'grand_ecart', 'muscle_up', 'poirier']);
    expect(M.figuresVisables({})).toEqual([]);
  });
  test('ouEnEstPourFigure : la marche la plus haute FAITE par échelle ; sans donnée, null (jamais une faiblesse)', () => {
    const r = M.ouEnEstPourFigure(index, 'muscle_up', fait({ traction_assistee: '2026-11-01', tractions: '2026-12-04' }));
    expect(r.nom).toBe('Muscle-up');
    expect(r.lignes[0]).toMatchObject({ echelle: 'tractions', fait: { slug: 'tractions', date: '2026-12-04' }, atteint: true });
    expect(r.lignes[1]).toMatchObject({ echelle: 'dips_torse', fait: null, atteint: false });
  });
  test('ouEnEstPourFigure : figure inconnue ou hors catalogue → null', () => {
    expect(M.ouEnEstPourFigure(index, 'planche_street', fait({}))).toBeNull();
    expect(M.ouEnEstPourFigure(index, 'nimporte', fait({}))).toBeNull();
  });
});

describe('la carte « Où tu en es » du chat', () => {
  const L = P.listesPourLeModele('je veux un muscle up', {}, index);
  const ctx = (tabl, extra) => Object.assign({ index, ouEnEst: (f) => M.ouEnEstPourFigure(index, f, fait(tabl)), jourEnTexte: (d) => 'le 4 déc.' }, extra || {});
  test('la clé vient de la liste `figures` ; une figure absente est refusée', () => {
    expect(L.figures.sort()).toEqual(['front_lever', 'grand_ecart', 'muscle_up', 'poirier']);
    expect(P.valider({ intention: 'competence', cle: 'muscle_up' }, L, 'je veux faire un muscle-up')).toEqual({ intention: 'competence', cle: 'muscle_up' });
    expect(P.valider({ intention: 'competence', cle: 'planche_street' }, L, 'planche')).toEqual({ intention: 'hors_liste' });
  });
  test('muscle-up : UNE échelle, le socle en tête (tractions faites, dips non), « pas de donnée » pour les dips, « conseillé » sans chiffre, aucune écriture', () => {
    const a = P.actionDe({ intention: 'competence', cle: 'muscle_up' }, ctx({ tractions: '2026-12-04', tractions_explosives: '2026-12-02' }));
    expect(a.puce).toBeNull(); expect(a.compris).toBeNull(); expect(a.texte).toBeNull();
    expect(a.echelles.titre).toBe('Muscle-up : où tu en es');
    expect(a.echelles.lignes).toHaveLength(1);
    const l = a.echelles.lignes[0];
    expect(l.titre).toBe('Ton chemin : Muscle-up');
    expect(l.valeur).toBe('Tractions Explosives · dernière fois le 4 déc.');
    expect(l.marches.map((m) => [m.nom, m.etat])).toEqual([
      ['Socle : tractions', 'fait'], ['Socle : dips torse', null],
      ['Tractions Explosives', 'derniere'], ['Transition', null], ['Muscle-Up (Barre Fixe)', null]
    ]);
    expect(l.faits).toEqual(['Tractions : Tractions · dernière fois le 4 déc.', 'Dips : pas de donnée : je te demande']);
    expect(a.echelles.conseils.join(' ')).toMatch(/Dips : conseillé/);
    expect(a.echelles.conseils.join(' ')).not.toMatch(/\d+ tractions/);
    expect(a.echelles.notes.join(' ')).toMatch(/pas des conditions/);
    expect(a.echelles.viser).toEqual({ cle: 'muscle_up', vise: false });
  });
  test('le socle ne reprend jamais le sommet d\'une échelle voisine : « Tractions Lestées » n\'y entre pas', () => {
    const a = P.actionDe({ intention: 'competence', cle: 'muscle_up' }, ctx({ tractions_leste: '2026-12-04' }));
    const noms = a.echelles.lignes[0].marches.map((m) => m.nom).join('|');
    expect(noms).not.toMatch(/Lest/);
    expect(a.echelles.lignes[0].marches[0]).toMatchObject({ nom: 'Socle : tractions', etat: 'fait' });   // lestées = au-dessus de la marche du lien
  });
  test('front lever : un repère chiffré SOURCÉ, présenté comme un repère courant', () => {
    const a = P.actionDe({ intention: 'competence', cle: 'front_lever' }, ctx({}));
    expect(a.echelles.conseils[0]).toBe('Tractions : repère courant : 8 tractions strictes (FitnessVolt)');
  });
  test('poirier : ses 3 marches en pastilles, aucun prérequis lu, la phrase le dit, « Viser » gardé', () => {
    const a = P.actionDe({ intention: 'competence', cle: 'poirier' }, ctx({ poirier_contre_mur: '2026-12-04' }));
    expect(a.echelles.lignes).toHaveLength(1);
    expect(a.echelles.lignes[0].marches.map((m) => [m.nom, m.etat])).toEqual([['Trépied', 'fait'], ['Poirier contre le Mur', 'derniere'], ['Poirier', null]]);
    expect(a.echelles.notes.join(' ')).toMatch(/aucun prérequis/);
    expect(a.echelles.viser).toEqual({ cle: 'poirier', vise: false });
  });
  test('grand écart : UNE figure, DEUX échelles (facial, latéral), aucun bouton « Viser », la note de la recherche, jamais un reproche', () => {
    const a = P.actionDe({ intention: 'competence', cle: 'grand_ecart' }, ctx({ demi_grand_ecart: '2026-12-03' }));
    expect(a.echelles.titre).toBe('Grand écart : où tu en es');
    expect(a.echelles.lignes.map((l) => l.titre)).toEqual(['Facial', 'Latéral']);
    expect(a.echelles.lignes[0].valeur).toBe('Demi-Grand Écart · dernière fois le 4 déc.');
    expect(a.echelles.lignes[0].marches.map((m) => m.etat)).toEqual(['fait', 'derniere', null]);
    expect(a.echelles.lignes[1].valeur).toBe('pas de donnée : je te demande');
    expect(a.echelles.lignes[1].marches.every((m) => m.etat === null)).toBe(true);
    expect(a.echelles.viser).toBeNull();
    const notes = a.echelles.notes.join(' ');
    expect(notes).toMatch(/Aucun délai/);
    expect(notes).toMatch(/pas encore dans ton programme/);
    expect(notes).not.toMatch(/prérequis/);
  });
  test('un lien muet (65 ans et plus, « Me ménager ») : les faits seuls, ni repère ni conseil', () => {
    const a = P.actionDe({ intention: 'competence', cle: 'front_lever' }, ctx({ tractions: '2026-12-04' }, { muet: true }));
    expect(a.echelles.lignes).toHaveLength(1);
    expect(a.echelles.conseils).toEqual([]);
    expect(a.echelles.notes.join(' ')).not.toMatch(/conditions/);
  });
  test('sans lecteur (ou clé absente) : la phrase fixe d\'avant', () => {
    expect(P.actionDe({ intention: 'competence' }, { index })).toEqual({ compris: null, texte: 'Pas encore : je sais le noter, pas encore le construire.', puce: null });
  });
  test('app.js câble le lecteur sur LA fonction d\'historique, jamais une copie ; rendu.js ne calcule rien', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app).toMatch(/Modele\.ouEnEstPourFigure\(index, figure, function \(slug\) \{ var d = derniereSeanceDe\(slug\)/);
    expect(app).toMatch(/muet: Profil\.plus65DuProfil\(profil, new Date\(\)\) === true \|\| Profil\.rythmeDe\(profil\) === 'prudent'/);
  });
});
