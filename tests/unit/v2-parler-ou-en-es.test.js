// « Parler au coach » — « je veux faire un muscle-up » : le chemin jusqu'à la figure, lu dans les séances. Refait le 23/12/2026 (maquette en deux colonnes,
// validée par Aurélien : le muscle-up tout en haut, tirer d'un côté, pousser de l'autre). UNE lecture, `Modele.ouEnEstPourFigure`, pour le chat ET le programme.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
global.THModele = require('../../v2/js/modele.js');
global.THPeriode = require('../../v2/js/periode.js');
global.THMoteur = require('../../v2/js/moteur.js');
global.THSemaine = require('../../v2/js/semaine.js');
global.THProfil = require('../../v2/js/profil.js');
global.THAssistant = require('../../v2/js/assistant.js');
global.THRoutines = require('../../v2/js/routines.js');
const M = global.THModele;
const G = require('../../v2/js/generateur.js');
const P = require('../../v2/js/parler.js');

const x = (echelle, rg, slug, nom, o) => Object.assign({ slug, nom, echelle, echelle_rang: rg, mesure: 'reps', charge: 'aucune', nature: 'habilete', habilete: true, equipement: 'aucun',
  muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [] }, o || {});
const FORCE = { nature: 'force', habilete: false }, AIDE = { charge: 'assistance', mesure: 'charge_reps' }, LEST = Object.assign({ charge: 'ajoutee' }, FORCE, { mesure: 'charge_reps' });
const T = (s) => ({ mesure: 'temps', echelle_seuil_s: s });
// le catalogue de la base après v2_183
const index = {};
[
  x('tractions', 1, 'traction_assistee', 'Tractions Assistées', Object.assign({}, FORCE, AIDE)), x('tractions', 2, 'traction_negative', 'Tractions Négatives', FORCE),
  x('tractions', 3, 'tractions', 'Tractions', FORCE), x('tractions', 4, 'tractions_leste', 'Tractions Lestées', LEST),
  x('dips_torse', 2, 'dips_negatif', 'Dips Négatifs', FORCE), x('dips_torse', 3, 'dips_torse', 'Dips Torse', FORCE), x('dips_torse', 4, 'dips_torse_lestes', 'Dips Torse Lestés', LEST),
  x('pompes', 3, 'pompes', 'Pompes', FORCE), x('pompes_pike', 1, 'pompes_pike', 'Pompes Pike', FORCE),
  x('squat_poids_du_corps', 1, 'squat_poids_du_corps', 'Squat', FORCE), x('pont_fessier', 1, 'pont_fessier', 'Pont', FORCE), x('rowing_inverse', 1, 'rowing_inverse', 'Rowing Inversé', FORCE),
  x('muscle_up', 1, 'tractions_explosives', 'Tractions Explosives', { echelle_voie: 'tirer' }), x('muscle_up', 1, 'dips_barre_droite', 'Dips Barre Droite', { echelle_voie: 'pousser' }),
  x('muscle_up', 2, 'tractions_poitrine_barre', 'Tractions Poitrine à la Barre', Object.assign({ echelle_voie: 'tirer' }, FORCE)),
  x('muscle_up', 3, 'muscle_up_negatif', 'Muscle-Up Négatif'), x('muscle_up', 3, 'transition_muscle_up', 'Transition de Muscle-Up'),
  x('muscle_up', 3, 'muscle_up_elastique', 'Muscle-Up (Élastique)', AIDE), x('muscle_up', 4, 'muscle_up', 'Muscle-Up (Barre Fixe)'),
  x('muscle_up_anneaux', 1, 'soutien_anneaux', 'Soutien (Anneaux)', T(null)), x('muscle_up_anneaux', 2, 'muscle_up_anneaux', 'Muscle-Up (Anneaux)'),
  x('front_lever', 1, 'front_lever_groupe', 'Front Lever Groupé', T(20)), x('front_lever', 5, 'front_lever', 'Front Lever', T(null)),
  x('l_sit', 1, 'l_sit_pieds_sol', 'L-Sit Pieds au Sol', T(30)), x('poirier', 1, 'trepied', 'Trépied', T(30)), x('poirier', 4, 'poirier', 'Poirier', T(null)),
  x('ecart_facial', 1, 'fente_basse', 'Fente Basse', T(null)), x('ecart_facial', 7, 'grand_ecart_facial', 'Grand Écart Facial', T(null)),
  x('ecart_lateral', 1, 'squat_repos', 'Squat de Repos', T(null)), x('ecart_lateral', 7, 'grand_ecart_lateral', 'Grand Écart Latéral', T(null))
].forEach((e) => { index[e.slug] = e; });
const f = (reps, o) => Object.assign({ date: '2026-12-11', reps, duree: null, tenue: reps >= 5, meilleure: null }, o || {});
const etapes = (faits, figure, o) => M.ouEnEstPourFigure(index, figure || 'muscle_up', (s) => faits[s] || null, o).chemins[0].etapes.map((e) => e.slug);
const BASES = { tractions: f(8), dips_torse: f(10) };

describe('le chemin d’une figure : les étapes', () => {
  test('les bases là : la première marche de CHAQUE colonne, puis la marche manquante, puis le tronc, puis rien au sommet', () => {
    expect(etapes(BASES)).toEqual(['tractions_explosives', 'dips_barre_droite']);
    expect(etapes({ ...BASES, tractions_explosives: f(5) })).toEqual(['tractions_poitrine_barre', 'dips_barre_droite']);
    expect(etapes({ ...BASES, tractions_poitrine_barre: f(5) })).toEqual(['dips_barre_droite']);
    const pret = { ...BASES, tractions_poitrine_barre: f(5), dips_barre_droite: f(6) };
    expect(etapes(pret)).toEqual(['muscle_up_negatif', 'transition_muscle_up']);
    expect(etapes({ ...pret, transition_muscle_up: f(5) })).toEqual(['muscle_up']);
    expect(etapes({ muscle_up: f(1) })).toEqual([]);
  });
  test('une marche essayée mais pas tenue reste l’étape', () => {
    expect(etapes({ ...BASES, tractions_explosives: f(2) })[0]).toBe('tractions_explosives');
  });
  test('la base d’abord : 0 traction complète → les négatives ; 3 tractions → les tractions ; 5 suffisent (le bas de la fourchette lue)', () => {
    expect(etapes({ traction_assistee: f(8), dips_torse: f(10) })).toEqual(['traction_negative', 'dips_barre_droite']);
    expect(etapes({ tractions: f(3), dips_torse: f(10) })[0]).toBe('tractions');
    expect(etapes({ tractions: f(5), dips_torse: f(10) })[0]).toBe('tractions_explosives');
    expect(etapes({ tractions_leste: f(3), dips_torse: f(10) })[0]).toBe('tractions_explosives');   // plus dur que la base : la base est là
  });
  test('ce qui est dit au questionnaire compte ; une base sans donnée se demande (`connu: false`)', () => {
    expect(etapes({}, 'muscle_up', { depart: { tractions: 6, dips: 8 } })).toEqual(['tractions_explosives', 'dips_barre_droite']);
    const r = M.ouEnEstPourFigure(index, 'muscle_up', () => null).chemins[0];
    expect(r.commence).toBe(false);
    expect(r.etapes.every((e) => e.socle && e.connu === false)).toBe(true);
  });
  test('l’élastique ne prouve pas la base ni la marche : il ne se montre que fait', () => {
    expect(etapes({ ...BASES, muscle_up_elastique: f(5) })).toEqual(['tractions_explosives', 'dips_barre_droite']);
    const noms = (faits) => M.ouEnEstPourFigure(index, 'muscle_up', (s) => faits[s] || null).chemins[0].tronc.map((r) => r.marches.map((m) => m.slug));
    expect(noms(BASES)).toEqual([['muscle_up_negatif', 'transition_muscle_up'], ['muscle_up']]);
    expect(noms({ muscle_up_elastique: f(5) })[0]).toContain('muscle_up_elastique');
  });
  test('une tenue : le seuil de la marche ouvre la suivante', () => {
    expect(etapes({ tractions: f(8) }, 'front_lever')).toEqual(['front_lever_groupe']);
    expect(etapes({ front_lever_groupe: f(null, { duree: 12 }) }, 'front_lever')).toEqual(['front_lever_groupe']);
    expect(etapes({ front_lever_groupe: f(null, { duree: 20 }) }, 'front_lever')).toEqual(['front_lever']);
  });
  test('figure inconnue : null ; les figures visables ont leur échelle au catalogue', () => {
    expect(M.ouEnEstPourFigure(index, 'nimporte', () => null)).toBeNull();
    expect(M.figuresVisables(index).sort()).toEqual(['front_lever', 'grand_ecart', 'muscle_up', 'muscle_up_anneaux', 'poirier']);
  });
  test('les liens : un slug, une voie, une source ; un repère chiffré n’est jamais une convention', () => {
    Object.values(M.LIENS_DE_FIGURES).forEach((d) => d.liens.forEach((l) => {
      expect(['tirer', 'pousser']).toContain(l.voie);
      expect(l.marche).toMatch(/^[a-z0-9_]+$/);
      expect(l.niveau).toBe('C');
    }));
  });
});

describe('la marche suivante sur une échelle à deux colonnes', () => {
  const suivante = (slug, faits) => M.marcheSuivante(index, slug, { objectif: 'calisthenie', fait: (s) => (faits || []).includes(s) }).cible;
  test('chacun monte dans sa colonne ; avant le tronc, l’autre colonne ; jamais une aide après une marche sans aide', () => {
    expect(suivante('tractions_explosives')).toEqual(['tractions_poitrine_barre']);
    expect(suivante('tractions_poitrine_barre')).toEqual(['dips_barre_droite']);
    expect(suivante('dips_barre_droite', ['tractions_explosives'])).toEqual(['tractions_poitrine_barre']);
    expect(suivante('dips_barre_droite', ['tractions_poitrine_barre'])).toEqual(['muscle_up_negatif', 'transition_muscle_up']);
    expect(suivante('muscle_up_elastique')).toEqual(['muscle_up']);
  });
  test('le muscle-up est le sommet ; les anneaux sont une suite à part', () => {
    expect(M.finDeLEchelle(index, 'muscle_up', { objectif: 'calisthenie' }).cause).toBe('sommet');
    expect(M.finDeLEchelle(index, 'soutien_anneaux', { objectif: 'calisthenie' })).toBeNull();
    expect(M.carteDuSommet(index, 'muscle_up', { objectif: 'calisthenie', reponses: {}, seances: 1, fait: (s) => s === 'muscle_up' }).suite)
      .toMatchObject({ ouverte: true, vers: 'muscle_up_anneaux', depart: 'soutien_anneaux' });
  });
});

describe('la marche d’en dessous sur une échelle à deux colonnes (0 rep, #1128)', () => {
  const dessous = (slug) => { const d = M.marcheDEnDessous(index, slug); return d && d.slug; };
  test('elle reste dans sa colonne : sous une traction, jamais un dip', () => {
    expect(dessous('tractions_poitrine_barre')).toBe('tractions_explosives');
    expect(dessous('dips_barre_droite')).toBeNull();
    expect(dessous('tractions_explosives')).toBeNull();
  });
  test('sous le tronc commun, la marche la plus haute des colonnes', () => {
    expect(dessous('muscle_up_negatif')).toBe('tractions_poitrine_barre');
  });
});

describe('la carte du chat', () => {
  const carte = (faits, cle, extra) => P.actionDe({ intention: 'competence', cle: cle || 'muscle_up' }, Object.assign({ index, jourEnTexte: () => 'le 11 déc.',
    ouEnEst: (k) => M.ouEnEstPourFigure(index, k, (s) => faits[s] || null, (extra || {}).o) }, extra || {})).echelles;
  test('le muscle-up tout en haut, le tronc, puis tirer et pousser', () => {
    const c = carte({ ...BASES, tractions_poitrine_barre: f(5) }).chemins[0];
    expect(c.sommet).toEqual({ nom: 'Muscle-up', etat: null, sous: null });
    expect(c.tronc).toEqual([[{ nom: 'Muscle-Up Négatif', etat: null, sous: 'descente lente' }, { nom: 'Transition de Muscle-Up', etat: null, sous: 'le passage au-dessus' }]]);
    expect(c.colonnes.map((k) => k.titre)).toEqual(['Tirer', 'Pousser']);
    expect(c.colonnes[0].marches.map((m) => m.nom)).toEqual(['Tractions Poitrine à la Barre', 'Tractions Explosives', 'Tractions']);
    expect(c.colonnes[1].marches).toEqual([{ nom: 'Dips Barre Droite', etat: 'etape', sous: 'ta prochaine étape' }, { nom: 'Dips', etat: 'fait', sous: 'fait le 11 déc.' }]);
  });
  test('la conclusion dit la suite, selon où en est la personne', () => {
    expect(carte(BASES).conclusion).toBe('Tu as les bases des deux côtés. La suite : tractions explosives et dips barre droite.');
    expect(carte({ ...BASES, tractions_poitrine_barre: f(5) }).conclusion).toBe('Côté tirer, c’est bon. La suite se joue côté pousser : dips barre droite.');
    expect(carte({ ...BASES, tractions_poitrine_barre: f(5), dips_barre_droite: f(5) }).conclusion)
      .toBe('Tu as ce qu’il faut pour tirer et pour pousser. La suite : muscle-up négatif ou transition de muscle-up.');
    expect(carte({ muscle_up: f(1) }).conclusion).toBe('Tu as déjà fait le muscle-up, le 11 déc.');
    expect(carte({ traction_assistee: f(8), dips_negatif: f(3) }).conclusion).toBe('On commence par les tractions et les dips. Pas encore de traction complète : je te propose les tractions négatives. Pas encore de dip complet : je te propose les dips négatifs.');
    expect(carte({ tractions: f(3), dips_torse: f(10) }).conclusion).toBe('Côté pousser, la suite : dips barre droite. Tractions : 3 d’affilée, la base en demande 5.');
    expect(carte({ tractions: f(8) }, 'front_lever').conclusion).toBe('Tu as la base. La suite : front lever groupé.');
    expect(carte({}, 'poirier').conclusion).toBe('La suite : trépied.');
  });
  test('sans aucune donnée : la question, et de quoi répondre', () => {
    const c = carte({});
    expect(c.conclusion).toBe('Le muscle-up, c’est une traction puis un dip. Dis-moi où tu en es sur les deux.');
    expect(c.demande.champs.map((k) => k.cle)).toEqual(['tractions', 'dips']);
    expect(JSON.stringify(c.chemins)).not.toMatch(/prochaine étape/);   // une absence se demande, elle ne se compte pas
    expect(carte(BASES).demande).toBeNull();
  });
  test('la force rapportée au poids : la série lestée, sinon les reps ; rien sans fait', () => {
    expect(carte({ ...BASES, tractions_leste: f(5, { meilleure: { charge: 20, reps: 5, date: '2026-12-21' } }) }).force.replace(/\u00a0/g, ' '))
      .toBe('Au muscle-up, c’est ta force par rapport à ton poids qui compte. Tes tractions lestées le montrent : +20 kg × 5 le 11 déc.');
    expect(carte(BASES).force).toBe('Au muscle-up, tu soulèves tout ton poids. Tes tractions et tes dips montrent où tu en es : 8 et 10 reps.');
    expect(carte({}).force).toBeNull();
  });
  test('ce que disent les coachs ; le repère sourcé des autres figures ; poirier sans prérequis', () => {
    expect(carte(BASES).coachs.join()).toMatch(/de 5 à 15 reps\. C’est un repère, tu peux essayer avant\./);
    expect(carte({}, 'front_lever').coachs).toEqual(['Repère courant : 8 tractions strictes (FitnessVolt). C’est un repère, tu peux essayer avant.']);
    expect(carte({}, 'poirier').coachs.join()).toMatch(/aucun prérequis/);
  });
  test('grand écart : deux chemins séparés, aucun bouton, sa note', () => {
    const c = carte({}, 'grand_ecart');
    expect(c.chemins.map((k) => k.titre)).toEqual(['Jambe devant', 'Jambes sur les côtés']);   // les noms de la base depuis v2_198
    expect(c.viser).toBeNull();
    expect(c.notes.join(' ')).toMatch(/Aucun délai.*pas encore dans ton programme/);
  });
  test('muet (65 ans et plus, « Me ménager ») : les faits seuls', () => {
    const c = carte(BASES, 'muscle_up', { muet: true });
    expect(c.conclusion).toBe('Muscle-up : où tu en es.');
    expect([c.force, c.demande, c.coachs]).toEqual([null, null, []]);
    expect(JSON.stringify(c.chemins)).not.toMatch(/étape/);
  });
  test('« En faire ma priorité » porte la figure ; sans lecteur, la phrase fixe', () => {
    expect(carte(BASES).viser).toEqual({ cle: 'muscle_up', libelle: 'En faire ma priorité' });
    expect(P.actionDe({ intention: 'competence' }, { index }).texte).toMatch(/^Pas encore/);
  });
});

describe('le programme lit la même étape que le chat', () => {
  const entree = (o) => Object.assign({ jours: 4, objectif: 'calisthenie', phase: 'maintien', materiel: 'poids_du_corps', barre_traction: true, anciennete: '1_a_3_ans',
    priorites: [], ecartes: [], faits: {}, depart_calisthenie: null, figure_visee: 'muscle_up' }, o || {});
  const figures = (o) => G.generer(index, entree(o)).map((rt) => rt.exercices.filter((l) => l.motif === 'cal_figure').map((l) => l.exercise_slug)).flat();
  test('deux étapes : à tour de rôle sur les jours de figure ; une seule : les deux jours', () => {
    expect(figures({ marches_faites: BASES })).toEqual(['tractions_explosives', 'dips_barre_droite']);
    expect(figures({ marches_faites: { ...BASES, tractions_poitrine_barre: f(5) } })).toEqual(['dips_barre_droite', 'dips_barre_droite']);
    expect(figures({ marches_faites: { ...BASES, tractions_poitrine_barre: f(5), dips_barre_droite: f(5) } })).toEqual(['muscle_up_negatif', 'muscle_up_negatif']);
    expect(figures({ marches_faites: { muscle_up: f(3) } })).toEqual(['muscle_up', 'muscle_up']);
  });
  test('la base manque des deux côtés : le L-sit, et le programme le dit', () => {
    expect(figures({ depart_calisthenie: { tractions: 0, dips: 0 } })).toEqual(['l_sit_pieds_sol', 'l_sit_pieds_sol']);
    const dit = (o) => { const e = entree(o); return G.avertissementsCalisthenie(e, index, G.generer(index, e)); };
    expect(dit({ materiel: 'salle_complete', depart_calisthenie: { tractions: 0, dips: 0 } })).toEqual(['Tu vises le muscle-up : on construit d’abord la base, tractions et dips.']);
    expect(dit({ marches_faites: BASES })).toEqual([]);
  });
  test('la figure par défaut : le front lever avec ses 8 tractions, le L-sit sans', () => {
    expect(figures({ figure_visee: null, depart_calisthenie: { tractions: 8 } })[0]).toBe('front_lever_groupe');
    expect(figures({ figure_visee: null, depart_calisthenie: { tractions: 4 } })[0]).toBe('l_sit_pieds_sol');
  });
  test('app.js donne les mêmes faits au chat et au programme', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app).toMatch(/marches_faites: faits\.faitsDesMarches\(corpus\(\)\)/);
    expect(app).toMatch(/var marches = faits\.faitsDesMarches\(corpus\(\)\)/);
    expect((app.match(/Modele\.ouEnEstPourFigure\(/g) || []).length).toBe(1);
  });
});
