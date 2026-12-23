/** @jest-environment jsdom */
//
// 23/12/2026 (revue des écrans, L22 à L28) — LES PETITS MOTS : un nombre s'accorde, une durée s'écrit par une seule fonction, un nom de case se dit,
// un bouton dit ce qu'il fait. Chaque test rend l'écran et lit son texte.
process.env.TZ = 'Europe/Paris';
['modele', 'semaine', 'periode', 'palier', 'bilan', 'poids', 'corps', 'profil', 'courbe', 'moteur', 'routines', 'seance', 'tours', 'rendu', 'social'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = window.THModele, Rendu = window.THRendu, Profil = window.THProfil, Corps = window.THCorps, Social = window.THSocial;
const lire = (f) => require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/' + f + '.js'), 'utf8');
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

describe('les nombres s’accordent (L23, L24, L28)', () => {
  const tuiles = (det) => {
    const c = document.createElement('div');
    Rendu.rendreDetail(c, { id: 's', titre: 'T', debut: '2026-12-20T10:00:00Z' }, [{ exercices: [], series: [] }], { incomplet: true, detail: Object.assign({ duree_min: 40, volume_texte: '1 t' }, det) });
    return Array.from(c.querySelectorAll('.detail-tuiles .recap-tuile')).map((t) => t.querySelector('b').textContent + ' ' + t.querySelector('span').textContent);
  };
  test('le détail d’une séance : « 1 série », « 1 exercice », « 1 record »', () => {
    expect(tuiles({ series: 1, exercices: 1 })).toEqual(expect.arrayContaining(['1 série', '1 exercice']));
    expect(tuiles({ series: 12, exercices: 4 })).toEqual(expect.arrayContaining(['12 séries', '4 exercices']));
    expect(tuiles({ series: 1, records: 1 })).toEqual(expect.arrayContaining(['1 record']));
    expect(tuiles({ series: 9, records: 2 })).toEqual(expect.arrayContaining(['2 records']));
  });
  test('au récap, « Pèse-toi pour les compter » a son bouton ; ni sans série à compter, ni ailleurs (`surPeser` absent)', () => {
    const boutons = (recap, vue) => {
      const c = document.createElement('div');
      Rendu.rendreRecap(c, Object.assign({ recap: Object.assign({ duree_min: 40, series: 3, volume_texte: '0 t', exercices: 1, records: [] }, recap) }, vue));
      return c.querySelectorAll('.recap-peser');
    };
    let peser = 0;
    const b = boutons({ non_comptees: 3 }, { surPeser: () => { peser++; } });
    expect(b).toHaveLength(1);
    expect(b[0].textContent).toBe('Me peser');
    b[0].click();
    expect(peser).toBe(1);
    expect(boutons({}, { surPeser: () => {} })).toHaveLength(0);
    expect(boutons({ non_comptees: 3 }, {})).toHaveLength(0);
  });
  test('LA GARDE : aucun compteur (tuile, chiffre du Profil) n’écrit un pluriel en dur à côté d’un nombre', () => {
    const fautes = [];
    ['rendu', 'app', 'social'].forEach((f) => lire(f).split('\n').forEach((l, i) => {
      if (/^\s*\/\//.test(l)) return;
      if (/tuile\(String\([^)]*\), '[^']*s'/.test(l) || /valeur: (String|nombreGroupe)\([^)]*\), libelle: '[^']*s'/.test(l) || /\.faits \+ ' [^']*s'/.test(l)) fautes.push(f + '.js:' + (i + 1));
    }));
    expect(fautes).toEqual([]);
  });
  test('le premier jour n’est pas « 1 mois d’historique »', () => {
    expect(sp(Profil.libelleAnciennete(0))).toBe('< 1 mois');
    expect(Profil.libelleAnciennete(1 / 12)).toBe('1 mois');
    expect(Profil.libelleAnciennete(0.25)).toBe('3 mois');
  });
  test('le côté s’accorde avec la zone, la clé ne change pas', () => {
    const l = {}; Corps.champs().forEach((c) => { l[c.cle] = c.libelle; });
    expect(l['cuisse:droit']).toBe('Cuisse droite');
    expect(l['cuisse:gauche']).toBe('Cuisse gauche');
    expect([l['bras:droit'], l['mollet:droit'], l['avant_bras:droit']]).toEqual(['Bras droit', 'Mollet droit', 'Avant-bras droit']);
  });
});

describe('un bouton dit ce qu’il fait (L22, L24)', () => {
  test('« Voir la série », « Voir les séries » : le bouton ne valide rien', () => {
    expect([Rendu.libelleVoirRemplies(1), Rendu.libelleVoirRemplies(3)]).toEqual(['Voir la série', 'Voir les séries']);
    ['app', 'rendu'].forEach((f) => expect(lire(f)).not.toMatch(/'(La|Les) valider'/));
  });
  test('les mots d’un champ, pour un lecteur d’écran', () => {
    const dit = (n, nature) => M.motDeChamp(M.champDeMesure(n), nature);
    expect(['charge_kg', 'reps', 'duree', 'distance_km', 'denivele_m', 'etages'].map((n) => dit(n)))
      .toEqual(['Charge', 'Répétitions', 'Durée', 'Distance', 'Dénivelé +', 'Étages']);
    expect([dit('charge_kg', 'aide'), dit('charge_kg', 'lest'), dit('reps', 'aide')]).toEqual(['Aide', 'Lest', 'Répétitions']);
  });
});

describe('une durée s’écrit par une seule fonction (L25)', () => {
  test('la courbe d’un exercice tenu : « 1 min 7 », l’écart « +17 s », jamais « 67 s »', () => {
    const c = document.createElement('div');
    const pts = [{ debut: '2026-12-01T10:00:00Z', valeur: 50 }, { debut: '2026-12-08T10:00:00Z', valeur: 67 }];
    const geo = window.THCourbe.geometrie(pts, undefined, 'temps');
    Rendu.rendrePageExercice(c, { nom: 'Gainage', mesure: 'temps', onglet: 'resume', historique: [], volume: {}, table: [],
      courbe: { genre: 'temps', nom: 'Gainage', geo, resume: window.THCourbe.resume(pts), periode: '6m', periodes: [], periodeLongue: '6 mois', aujourdhui: '2026-12-20' } });
    expect(sp(c.querySelector('.courbe-val').textContent)).toBe('1 min 7');
    expect(sp(c.querySelector('.courbe-sous').textContent)).toContain('+17 s');
    expect(sp(c.textContent)).not.toMatch(/67 s/);
  });
});

describe('la carte des échelles et la carte vide (L25, L27)', () => {
  const echelle = (nom, marche) => ({ nom, marche: { slug: 'm', nom: marche }, fait: null, nouvelle: null, suite: { phrase: 'P', ronds: null, serie: '10, 11, 9' }, sommet: null, ouvre: 'm' });
  const carte = (e) => { const c = document.createElement('div'); Rendu.rendreCarteEchelles(c, { libelle: '14 au 20 déc.', echelles: [e] }); return c; };
  test('la marche qui porte le nom de l’échelle ne se redit pas ; la semaine passée est « cette semaine-là »', () => {
    expect(carte(echelle('Dips Torse', 'Dips Torse')).querySelector('.ce-marche').textContent).toBe('ta marche');
    expect(carte(echelle('Traction', 'Traction Australienne')).querySelector('.ce-marche').textContent).toBe('ta marche : Traction Australienne');
    expect(sp(carte(echelle('A', 'B')).textContent)).toContain('Cette semaine-là : 10, 11, 9.');
  });
  test('l’accueil des statistiques : « Tes exercices » vide dit quand il se remplit', () => {
    expect(lire('app')).toMatch(/'Se remplit après ta première séance\.'/);
    expect(lire('rendu')).toMatch(/v\.vide && !\(v\.lignes \|\| \[\]\)\.length/);
  });
});

describe('les mots retirés (L26)', () => {
  test('ni « ta douleur », ni « plus d’onglet » pour le jeu, ni « à renseigner » pour une proposition', () => {
    expect(lire('profil')).not.toMatch(/ta douleur'/);
    expect(lire('rendu')).not.toMatch(/plus d(’|\\u2019)onglet, plus de bloc/);
    expect(lire('app')).toMatch(/libelle: 'Semaine de mesure', valeur: 'Proposée'/);
  });
});
