//
// 64B — LES TEXTES DU JEU (JEU-V1 §9.2), sur le vrai rendu (jsdom) : le singulier, les restes arrondis à l'entier
// SUPÉRIEUR, « Niveau 100 » sans prochain ni Ω, une série à 0 qui ne dit que la meilleure, aucun bloc série sans
// semaine active, les libellés des succès. Le rendu ne nomme pas le jeu : il reçoit des données.

global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
const Rendu = window.THRendu;

const MUSCLES = ['quadriceps', 'fessiers_ischios', 'mollets', 'dos', 'poitrine', 'epaules', 'bras', 'tronc', 'cardio'];
function etat(o) {
  const muscles = {};
  MUSCLES.forEach((m) => { muscles[m] = Object.assign({ points: 0, niveau: 0, prochain: 3 }, (o.muscles || {})[m]); });
  return {
    semaines: Object.assign({ actives: 10 }, o.semaines),
    muscles,
    niveau: Object.assign({ niveau: 12, omega: null, prochain: 7.2, reserve: 1000 }, o.niveau),
    succes: Object.assign({ nombre: 3, points: 30, ids: [] }, o.succes),
    titre: o.titre === undefined ? null : o.titre
  };
}
// Les espaces ordinaires seulement : l'espace fine et l'insécable font partie des textes.
const texte = (n) => n.textContent.replace(/[ \t\n]+/g, ' ').trim();
// `mots` (24/12/2026, succès insolites) : le nom du titre porté et le mot de droite des portes Insolites et Titres, reçus tout faits.
function accueil(e, proches, mots) {
  const c = document.createElement('div');
  Rendu.rendreJeuAccueil(c, Object.assign({ etat: e, titre: null, insolites: '0 sur 35', titres: '', jauge: 0.4, proches: proches || [], nombreDeMuscles: 9,
    surMuscles() {}, surSucces() {}, surInsolites() {}, surTitres() {}, surDeblocages() {} }, mots));
  return c;
}

describe('l’accueil du jeu — les textes', () => {
  test('le niveau : « niveau N+1 dans R points », R arrondi à l’entier SUPÉRIEUR, le titre PORTÉ s’il y en a un', () => {
    const c = accueil(etat({ niveau: { niveau: 87, prochain: 759.2 }, titre: 'polyvalent' }), null, { titre: 'Mode bourrin' });
    expect(texte(c.querySelector('.j-tete'))).toBe('Niveau 87 · Mode bourrin');   // le nom reçu, jamais celui que l'état calcule
    expect(texte(c)).toContain('niveau 88 dans 760 points');
    expect(texte(accueil(etat({ niveau: { niveau: 87 } })).querySelector('.j-tete'))).toBe('Niveau 87');
  });

  test('un reste de 1 : le singulier ; un reste entier ne monte pas d’un cran', () => {
    expect(texte(accueil(etat({ niveau: { prochain: 0.4 } })))).toContain('niveau 13 dans 1 point');
    expect(texte(accueil(etat({ niveau: { prochain: 7 } })))).toContain('dans 7 points');
  });

  test('⚠️ à 100 : « Niveau 100 », sans prochain et sans Ω (l’Ω ne se montre qu’au Profil)', () => {
    const t = texte(accueil(etat({ niveau: { niveau: 100, omega: 3, prochain: 1200 } })));
    expect(t).toContain('Niveau 100');
    expect(t).not.toContain('niveau 101');
    expect(t).not.toContain('Ω');
  });

  test('le fil : « N semaines actives », rien d’autre (ni gels, ni meilleure série, ni « d’affilée ») ; sans semaine active, pas de bloc', () => {
    let t = texte(accueil(etat({ semaines: { actives: 1 } })));
    expect(t).toContain('1 semaine active');
    t = texte(accueil(etat({ semaines: { actives: 14 } })).querySelector('.j-serie'));
    expect(t).toBe('14 semaines actives');
    expect(t).not.toMatch(/gel|affilée|Meilleure|\b0 semaine/);
    const c = accueil(etat({ semaines: { actives: 0 } }));
    expect(c.querySelector('.j-serie')).toBeNull();
  });


  test('⚠️ le plus proche : les restes à l’entier supérieur, les unités, le singulier', () => {
    const c = accueil(etat({}), [
      { type: 'muscle', cle: 'tronc', cible: 23, reste: 6.5, fait: 0.9 },
      { type: 'muscle', cle: 'cardio', cible: 9, reste: 29.916667, fait: 0.8 },
      { type: 'categorie', cle: 'seances', cible: 1000, reste: 387, fait: 0.7 }]);
    const lignes = Array.from(c.querySelectorAll('.j-proches .j-ligne')).map(texte);
    expect(lignes).toEqual(['Abdos, niveau 23dans 7 points', 'Cardio, niveau 9dans 30 min', 'Séances : 1 000dans 387 séances']);
    const d = accueil(etat({}), [{ type: 'categorie', cle: 'serie', cible: 26, reste: 1, fait: 0.9 },
      { type: 'categorie', cle: 'rando', cible: 250, reste: 92.3, fait: 0.5 },
      { type: 'categorie', cle: 'decouverte', cible: 25, reste: 1, fait: 0.4 }]);
    expect(Array.from(d.querySelectorAll('.j-proches .j-ligne')).map(texte))
      .toEqual(['Semaines actives : 26dans 1 semaine', 'Randonnée : 250 kmdans 93 km', 'Découverte : 25 exercicesdans 1 exercice']);
  });

  test('les cinq portes, chacune la sienne', () => {
    const appels = [], sur = {};
    ['surMuscles', 'surSucces', 'surInsolites', 'surTitres', 'surDeblocages'].forEach((k) => { sur[k] = () => appels.push(k); });
    const portes = Array.from(accueil(etat({ succes: { nombre: 69, points: 1365 } }), null, Object.assign({ insolites: '2 à retourner', titres: 'Mode bourrin' }, sur)).querySelectorAll('.j-porte'));
    expect(portes.map(texte)).toEqual(['Muscles9›', 'Succès69 · 1 365 points›', 'Insolites2 à retourner›', 'TitresMode bourrin›', 'Déblocagescadres›']);
    portes.forEach((p) => p.click());
    expect(appels).toEqual(Object.keys(sur));
  });
});

describe('les libellés des succès (§9.2)', () => {
  const d = (categorie, palier, cle, nom) => Rendu.libelleSucces({ categorie, palier, cle: cle || null, nom });
  test('par catégorie et palier ; un cap rond par le nom court de l’exercice', () => {
    expect(d('seances', 1000)).toBe('1 000 séances');
    expect(d('serie', 104)).toBe('104 semaines');
    expect(d('records', 1)).toBe('1 record');
    expect(d('muscle', 40, 'epaules')).toBe('Épaules niveau 40');
    expect(d('tous', 30)).toBe('Tous les muscles à 30');
    expect(d('sortie', 20)).toBe('Grande sortie : 20 km');
    expect(d('cap', 140, 'developpe_couche_barre', 'développé couché')).toBe('Cap rond : développé couché 140 kg');
  });
});

describe('les vues Muscles, Succès, Déblocages', () => {
  test('Muscles : sept lignes dans l’ordre reçu, « min » pour Cardio, « niveau maximal » à 50', () => {
    const c = document.createElement('div');
    const e = etat({ muscles: { dos: { niveau: 50, prochain: null }, cardio: { niveau: 3, prochain: 4.2 }, tronc: { niveau: 0, prochain: 1 } } });
    Rendu.rendreJeuMuscles(c, { etat: e, ordre: MUSCLES, jauges: { muscles: {} } });
    const l = Array.from(c.querySelectorAll('.j-metier')).map((x) => x.dataset.muscle);
    expect(l).toEqual(MUSCLES);
    expect(texte(c.querySelector('[data-muscle="dos"]'))).toContain('niveau maximal');
    expect(texte(c.querySelector('[data-muscle="cardio"]'))).toContain('niveau 4 dans 5 min');
    expect(texte(c.querySelector('[data-muscle="tronc"]'))).toContain('niveau 1 dans 1 point');
  });

  test('Succès : « obtenus / total · prochain », les caps sans total ; les titres ont leur écran (24/12/2026)', () => {
    const c = document.createElement('div');
    Rendu.rendreJeuSucces(c, { etat: etat({ succes: { nombre: 69, points: 1365 } }),
      categories: [{ cle: 'seances', obtenus: 5, total: 6, prochain: 1000 }, { cle: 'decouverte', obtenus: 4, total: 4, prochain: null },
        { cle: 'rando', obtenus: 2, total: 5, prochain: 250 }, { cle: 'cap', obtenus: 21, total: null, prochain: null }],
      raretes: [{ rarete: 'commun', points: 10 }, { rarete: 'majeur', points: 100 }] });
    expect(Array.from(c.querySelectorAll('.j-cat')).map(texte)).toEqual(['Séances5 / 6 · prochain : 1 000',
      'Découverte4 / 4', 'Randonnée2 / 5 · prochain : 250 km', 'Caps ronds21']);
    expect(c.querySelector('.j-titres')).toBeNull();
  });

  test('Déblocages : les cadres et leur condition, rien sur des gels', () => {
    const c = document.createElement('div');
    Rendu.rendreJeuDeblocages(c, { cadres: [{ cle: 'vitrine', obtenu: true, affiche: false }, { cle: 'or', obtenu: true, affiche: true },
      { cle: 'grave', obtenu: false, affiche: false }],
    conditions: { vitrine: 10, grave: 'athlete' } });
    const t = Array.from(c.querySelectorAll('.j-ligne')).map(texte);
    expect(t).toEqual(['Cadre de vitrine10 succès · ✓', 'Cadre d’or · affichéun succès exceptionnel · ✓',
      'Cadre gravéle titre Athlète']);
  });
});

describe('le Profil (§9.3)', () => {
  const bandeau = (e, titre) => {
    const rond = document.createElement('div'), ligne = document.createElement('div');
    Rendu.rendreBandeauJeu(rond, ligne, e, 'A', titre || null);
    return { rond, ligne };
  };

  test('jeu éteint : l’initiale revient, rien du jeu', () => {
    const b = bandeau(null);
    expect(b.rond.className).toBe('p-rond');
    expect(b.rond.textContent).toBe('A');
    expect(b.ligne.hidden).toBe(true);
    expect(b.ligne.textContent).toBe('');
  });

  test('jeu allumé : l’hexagone du niveau dans son cadre, le titre porté, « Polyvalent · niveau 87 »', () => {
    const b = bandeau(Object.assign(etat({ niveau: { niveau: 87 } }), { cadre: 'or' }), 'Polyvalent');
    expect(b.rond.className).toBe('p-rond-jeu cadre-or');
    expect(b.rond.querySelector('.j-cadre .j-hex.r-4').textContent).toBe('87');
    expect(b.ligne.hidden).toBe(false);
    expect(b.ligne.textContent).toBe('Polyvalent · niveau 87');
  });

  test('⚠️ après 100, l’Ω se montre ICI : « niveau 100 · Ω3 » ; sans titre ni cadre, le niveau seul', () => {
    expect(bandeau(Object.assign(etat({ niveau: { niveau: 100, omega: 3 } }), { cadre: 'grave' })).ligne.textContent)
      .toBe('niveau 100 · Ω3');
    const b = bandeau(Object.assign(etat({ niveau: { niveau: 4 } }), { cadre: null }));
    expect(b.ligne.textContent).toBe('niveau 4');
    expect(b.rond.querySelector('.j-cadre')).toBeNull();
  });

  const profil = (o) => {
    const c = document.createElement('div');
    Rendu.rendreProfil(c, Object.assign({ kpis: [], sections: [], surQuitter() {}, surSupprimer() {} }, o));
    return c;
  };

  test('la vitrine : ses cases (libellés), sa phrase ; aucune → pas de vitrine', () => {
    const c = profil({ vitrine: [{ categorie: 'seances', palier: 1000, rarete: 'majeur', cle: null },
      { categorie: 'cap', palier: 140, rarete: 'commun', cle: 'developpe_couche_barre', nom: 'développé couché' }] });
    expect(Array.from(c.querySelectorAll('.j-case span:last-child')).map((x) => x.textContent))
      .toEqual(['1 000 séances', 'Cap rond : développé couché 140 kg']);
    expect(c.textContent).toContain('Tes trois succès les plus rares.');
    // ⚠️ Ni la vitrine ni l'interrupteur ne prennent la classe d'un réglage (`.p-pied`, « Depuis le … » de la
    // phase) : le premier `.p-pied` du Profil doit rester celui d'un réglage (banc complet, [U11]).
    const avecJeu = profil({ vitrine: [{ categorie: 'seances', palier: 10, rarete: 'commun', cle: null }],
      jeu: { actif: true, surBascule() {} } });
    expect(avecJeu.querySelectorAll('.p-pied').length).toBe(0);
    expect(avecJeu.querySelectorAll('.j-pied').length).toBe(2);
    expect(profil({ vitrine: [] }).querySelector('.j-vitrine')).toBeNull();
    expect(profil({ vitrine: null }).querySelector('.j-vitrine')).toBeNull();
  });

  test('l’interrupteur : un `switch` qui dit son état, et qui appelle sa bascule', () => {
    let n = 0;
    const c = profil({ jeu: { actif: false, surBascule: () => { n += 1; } } });
    const b = c.querySelector('#interrupteur-jeu');
    expect(b.getAttribute('role')).toBe('switch');
    expect(b.getAttribute('aria-checked')).toBe('false');
    b.click();
    expect(n).toBe(1);
    expect(profil({ jeu: { actif: true, surBascule() {} } }).querySelector('#interrupteur-jeu').getAttribute('aria-checked')).toBe('true');
  });
});
