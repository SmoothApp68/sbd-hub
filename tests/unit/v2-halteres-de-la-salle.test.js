/**
 * 23/12/2026 (décision d'Aurélien, maquette « Les haltères de ta salle » v1) — les haltères de la salle se lisent de nouveau,
 * par la colonne qui existe (`ma_salle.halteres`, les tranches de 123) : UNE lecture (`Profil.chargesDHalteres`), lue par le moteur
 * (`salleDeLExercice`) et par le rack des scènes ; des gestes purs pour la feuille de Ma salle.
 */
const fs = require('fs');
const path = require('path');
const racine = path.join(__dirname, '..', '..', 'v2', 'js');
global.window = global; global.self = global;
['periode.js', 'modele.js', 'moteur.js', 'profil.js'].forEach((f) => { require(path.join(racine, f)); });
const Profil = global.THProfil, Modele = global.THModele, Moteur = global.THMoteur;

const INDEX = Modele.indexerExercices([
  { slug: 'curl_haltere', nom: 'Curl Haltère', equipement: 'haltere', charge: 'externe', muscles_primaires: ['biceps'] },
  { slug: 'developpe_couche_haltere', nom: 'Développé couché haltères', equipement: 'haltere', charge: 'externe', muscles_primaires: ['pectoraux'] },
  { slug: 'curl_biceps_barre_ez', nom: 'Curl barre EZ', equipement: 'barre', charge: 'externe', muscles_primaires: ['biceps'] }
]);
const GRANDE = { halteres: [{ jusqua: 10, pas: 1 }, { jusqua: 40, pas: 2 }] };

describe('la lecture : UNE liste de charges notées', () => {
  test('la paire (× 2) pour un exercice aux deux haltères, l’haltère tenu (× 1) quand la personne l’a dit', () => {
    const p = { ma_salle: GRANDE };
    const paire = Profil.chargesDHalteres(p, INDEX.developpe_couche_haltere, null);
    expect(paire.slice(0, 4)).toEqual([2, 4, 6, 8]);
    expect(paire[paire.length - 1]).toBe(80);
    const un = Profil.chargesDHalteres(p, INDEX.developpe_couche_haltere, { halteres: 'un' });
    expect(un.slice(0, 3)).toEqual([1, 2, 3]);
    expect(un[un.length - 1]).toBe(40);
  });
  test('rien sans déclaration, rien hors des haltères', () => {
    expect(Profil.chargesDHalteres({ ma_salle: null }, INDEX.curl_haltere, null)).toEqual([]);
    expect(Profil.chargesDHalteres({ ma_salle: GRANDE }, INDEX.curl_biceps_barre_ez, null)).toEqual([]);
  });
  test('le moteur reçoit une salle « halteres » (la clé isolation suit le muscle), jamais pour une barre', () => {
    const s = Profil.salleDeLExercice({ ma_salle: GRANDE }, 'curl_haltere', INDEX);
    expect(s.materiel).toBe('halteres');
    expect(s.charges[0]).toBe(2);
    expect(Profil.salleDeLExercice({ ma_salle: GRANDE }, 'curl_biceps_barre_ez', INDEX)).toBeNull();
  });
  test('⚠️ DISCRIMINANT — le cran du moteur est un cran de la liste : jamais un haltère qui n’existe pas', () => {
    const s = Profil.salleDeLExercice({ ma_salle: { halteres: { max: 30, pas: 2 } } }, 'curl_haltere', INDEX);
    expect(Moteur.salleEnVigueur(s, 20).charges).toContain(24);
    expect(Moteur.salleEnVigueur(s, 20).charges).not.toContain(22);
  });
});

describe('les gestes de la feuille', () => {
  const vide = Profil.brouillonSalle({ ma_salle: null });
  test('un modèle pose ses plages ; « Je ne sais pas » les retire', () => {
    const b = Profil.poserModeleDeSalle(vide, 'grande');
    expect(b.halteres.map((t) => [t.jusqua, t.pas])).toEqual([[10, 1], [40, 2]]);
    expect(Profil.modeleDeSalleDe(b)).toBe('grande');
    expect(Profil.poserModeleDeSalle(b, null).halteres).toBeNull();
  });
  test('un cran de plus ou de moins respecte les bornes', () => {
    let b = Profil.poserModeleDeSalle(vide, 'quartier');
    b = Profil.bougerTranche(b, 0, 'jusqua', 1);
    expect(b.halteres[0].jusqua).toBe(32);
    expect(Profil.modeleDeSalleDe(b)).toBeNull();
    b = Profil.bougerTranche(b, 0, 'pas', -1);
    expect(b.halteres[0].pas).toBe(1.5);
    const trop = Profil.bougerTranche(Profil.poserModeleDeSalle(vide, 'maison'), 0, 'pas', -1);
    expect(trop.halteres[0].pas).toBe(1.5);
    let bas = { halteres: [{ jusqua: 1, pas: 0.5, pasChoisi: true }] };
    expect(Profil.bougerTranche(bas, 0, 'pas', -1)).toBe(bas);
  });
  test('ajouter (3 plages au plus) et retirer', () => {
    let b = Profil.poserModeleDeSalle(vide, 'quartier');
    b = Profil.ajouterTranche(b);
    expect(b.halteres.map((t) => t.jusqua)).toEqual([30, 40]);
    b = Profil.ajouterTranche(b);
    b = Profil.ajouterTranche(b);
    expect(b.halteres.length).toBe(3);
    b = Profil.retirerTranche(b, 2);
    b = Profil.retirerTranche(b, 1);
    b = Profil.retirerTranche(b, 0);
    expect(b.halteres).toBeNull();
  });
  test('l’aperçu donne l’haltère et sa paire ; ce qui s’écrit est la salle normalisée', () => {
    const b = Profil.poserModeleDeSalle(vide, 'grande');
    const a = Profil.apercuDesHalteres(b);
    expect(a[0]).toEqual({ haltere: 1, paire: 2 });
    expect(a.find((x) => x.haltere === 12)).toEqual({ haltere: 12, paire: 24 });
    expect(Profil.champsSalle(b).ma_salle.halteres).toEqual([{ jusqua: 10, pas: 1 }, { jusqua: 40, pas: 2 }]);
    expect(Profil.debutsDesTranches(b)).toEqual([1, 12]);
  });
});

describe('une seule lecture : le rack des scènes passe par la même fonction', () => {
  test('faits.js ne relit plus les tranches à sa façon', () => {
    const src = fs.readFileSync(path.join(racine, 'faits.js'), 'utf8');
    expect(src).toMatch(/Profil\.chargesDHalteres\(/);
    expect(src).not.toMatch(/Profil\.chargesDesTranches\(/);
  });
});
