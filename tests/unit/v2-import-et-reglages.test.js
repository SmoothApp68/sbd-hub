/** @jest-environment node */
//
// 23/12/2026 (relecture complète) — l'import Hevy et les réglages du profil :
//   PRO-2 un compte Hevy en miles ; PRO-3 / REN2-7 une valeur impossible n'arrête plus l'import ; APP4-3 l'import ne ramène
//   personne sur son écran ; REN2-6 son refus se voit ; PRO-6 une note sur deux lignes ; PRO-9 un texte collé deux fois ;
//   PRO-7 / PRO-8 les bornes d'une pesée ; PRO-1 / APP4-8 deux appareils, une même colonne rangée par clé.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
global.self = global;
['modele', 'semaine', 'profil', 'palier', 'routines', 'moteur', 'seance'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Attente = require('../../v2/js/attente.js');
const Poids = require('../../v2/js/poids.js');
const Corps = require('../../v2/js/corps.js');
const Profil = require('../../v2/js/profil.js');
const Seance = require('../../v2/js/seance.js');
const Moteur = require('../../v2/js/moteur.js');
const I = require('../../v2/js/importhevy.js');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'))[0];

const ENTETE = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n';
const SOURCES = { catalogue: [{ slug: 'squat', nom: 'Squat' }, { slug: 'tapis', nom: 'Tapis' }], miens: [], communs: [] };

describe('PRO-2 — un Hevy réglé à l’américaine (livres et miles)', () => {
  const lire = (tete, valeurs) => I.lireCsv(tete + 'Run,"16 juin 2026, 10:24","16 juin 2026, 11:24",,Tapis,,,0,normal,' + valeurs + '\n')[0].exercices[0].series[0];
  const EN_MILES = ENTETE.replace('distance_km', 'distance_miles').replace('weight_kg', 'weight_lbs');
  test('les miles deviennent des mètres, les livres des kilos', () => {
    expect(lire(EN_MILES, '225,5,3.1,1500,')).toMatchObject({ distance_m: 4989, duree_s: 1500, charge_kg: 102.1 });
    expect(lire(ENTETE, '100,5,5,1500,')).toMatchObject({ distance_m: 5000, charge_kg: 100 });
  });
  test('ni kilomètres ni miles : ce n’est pas un export', () => {
    expect(() => lire(ENTETE.replace('distance_km', 'distance'), '100,5,5,1500,')).toThrow(/distance_km ou distance_miles/);
  });
});

describe('PRO-6 et PRO-9 — le texte collé', () => {
  const texte = (note) => 'Push\nLe mardi, sept. 22, 2026 à 5:12pm\n\nSquat\n' + note + 'Série 1: 60 kg x 10\n\n@hevyapp\nhttps://hevy.com/workout/abc\n';
  test('une note sur plusieurs lignes reste une note, et l’exercice garde sa série', () => {
    const e = I.lireTexte(texte('"Dos gainé\n\ncoudes à 45°"\n'))[0].exercices;
    expect(e).toHaveLength(1);
    expect(e[0]).toMatchObject({ nom: 'Squat', note: 'Dos gainé\n\ncoudes à 45°' });
    expect(e[0].series).toHaveLength(1);
  });
  test('une note jamais refermée est refusée, jamais à moitié lue', () => {
    expect(() => I.lireTexte(texte('"Dos gainé\n'))).toThrow(/jamais refermée/);
  });
  test('le même texte deux fois : une seule séance à importer, l’autre le dit, même après un rattachement', () => {
    const o = { sources: SOURCES, base: [], fuseau: 'Europe/Paris' };
    const lignes = I.apercu(I.lireTexte(texte('') + texte('')), o);
    [lignes, I.recalculer(lignes, o)].forEach((l) => {
      expect(l.map((x) => [x.verdict, x.coche])).toEqual([['nouvelle', true], ['doublon', false]]);
    });
    expect(I.sousLigne(lignes[1])).toMatch(/une seule fois/);
  });
});

describe('PRO-7 et PRO-8 — ce que la base refuserait se dit dans la feuille', () => {
  test('la masse grasse se compare une fois arrondie', () => {
    expect([69.96, 3.04, 69.94, 3.06].map(Poids.graisseValide)).toEqual([null, null, 69.9, 3.1]);
  });
  test('une année tapée « 24 » : refusée, pour une pesée comme pour une mensuration', () => {
    expect(Poids.peseeDuProfil(80, '0024-12-20', '2026-12-23', null)).toEqual({ erreur: 'Une date à partir de 1990.' });
    expect(Corps.saisie({ taille: '80' }, '0024-12-20', '2026-12-23').erreur).toBe('Une date valide.');
    expect(Corps.saisie({ taille: '80' }, '1024-12-20', '2026-12-23').erreur).toBe('Une date à partir de 1990.');
    expect(Poids.peseeDuProfil(80, '2024-12-20', '2026-12-23', null).pesee).toEqual({ date: '2024-12-20', poids_kg: 80 });
  });
});

// Le vrai `importerHevy`, sur une fausse base qui a les CHECK de la vraie. `refuser(id)` : une séance refusée quoi qu'il arrive.
function banc(csv, o) {
  const opt = o || {};
  const base = { seances: [], series: [] };
  const ctx = {
    Import: Object.assign({}, I, { avecRecords: () => [] }), Moteur, Seance, Attente, FilmAttendu: require('../../v2/js/film-attendu.js'), poserProfil: async (c) => { ctx.profilPose = c; }, console, Date, setTimeout, Promise, Object, Math,
    Routeur: { IMPORT: 'import' }, $: () => null, rendus: [], ouvertures: 0,
    Rendu: { rendreImport: (c, v) => { ctx.rendus.push(v); } },
    cocherImport: () => {}, choisirFinImport: () => {},
    montrer: (n) => { ctx.ouvertures++; ctx.ecranCourant = n; },
    SEANCES_PAR_PAQUET: 25, ATTENTE_ENVOI_MS: 1, generation: 1, generationValide: () => true, importDuQuestionnaire: null,
    ecranCourant: 'import', userId: () => '00000000-0000-0000-0000-0000000000a1',
    enLigne: true, fenetre: false, empechementDImport: () => (!ctx.enLigne ? 'connexion' : ctx.fenetre ? 'fenetre' : null), local: { seances: [], series: [] }, attente: [],
    corpus: () => ({}), faits: {}, niveauDeFinDImport: () => null, catalogueIndexe: () => ({}), reglageDe: () => null, reponsesDesCartes: () => ({}), jourDuJour: () => '2026-12-26',
    indexDeLImport: () => I.indexDesNoms(SOURCES), adopterImportees: () => {},
    Donnees: { seancesDejaEnBase: async () => { if (opt.aChaquePaquet) opt.aChaquePaquet(ctx, base); return []; } },
    poserPaquet: async (ops) => { ops.forEach((x) => { ctx.attente = Attente.poser(ctx.attente, x); }); ctx.vidanger(); },
    vidanger: () => {
      const bloquees = {};
      ctx.attente = ctx.attente.filter((e) => {
        if (e.bloquee || bloquees[e.id]) { bloquees[e.id] = true; return true; }
        if (e.table === Attente.SESSIONS) {
          if (opt.refuser && opt.refuser(base.seances.length)) { opt.refuser = null; e.bloquee = { code: '23514' }; bloquees[e.id] = true; return true; }
          base.seances.push(e.id); return false;
        }
        if (e.donnees.some((l) => (l.distance_m !== null && l.distance_m > 1e6) || (l.duree_s !== null && (l.duree_s < 1 || l.duree_s > 86399)))) {
          e.bloquee = { code: '23514' }; return true;
        }
        base.series.push(...e.donnees); return false;
      });
    }
  };
  ctx.importHevy = { etape: 'apercu', ignores: {}, sources: SOURCES, lignes: I.apercu(I.lireCsv(csv), { sources: SOURCES, base: [], fuseau: 'Europe/Paris' }) };
  vm.createContext(ctx);
  ['serieParRang', 'attendreEnvoi', 'halteresDeLImport', 'oublierLeFichierRecu', 'annulerLImport', 'importerHevy', 'vueImport', 'rendreImportEcran', 'importNeuf', 'ouvrirImport']
    .concat(/function rafraichirImport/.test(APP) ? ['rafraichirImport', 'importAGarder'] : [])
    .forEach((n) => vm.runInContext(extraire(n), ctx));
  return { ctx, base, importer: () => vm.runInContext('importerHevy()', ctx), vue: () => vm.runInContext('vueImport()', ctx) };
}
function soixante(ligne3) {
  let csv = ENTETE;
  for (let i = 0; i < 60; i++) {
    const quand = (i % 28 + 1) + ' ' + ['mars', 'avril', 'mai'][Math.floor(i / 28)] + ' 2026, ';
    csv += `S${i},"${quand}10:24","${quand}11:24",,` + (i === 2 && ligne3 ? ligne3 : 'Squat,,,0,normal,100,5,,,') + '\n';
  }
  return csv;
}

describe('PRO-3 / REN2-7 — une valeur impossible ou un refus n’arrête plus l’import', () => {
  test('« 5000 km » : tout entre, la distance seule reste de côté, et l’aperçu l’a dit', async () => {
    const b = banc(soixante('Tapis,,,0,normal,,,5000,1500,'));
    expect(I.sousLigne(b.ctx.importHevy.lignes[2])).toBe('1 exercice · 1 série. 1 durée ou distance impossible ne sera pas reprise.');
    await b.importer();
    expect([b.base.seances.length, b.base.series.length]).toEqual([60, 60]);
    expect(b.base.series.find((x) => x.exercise_slug === 'tapis')).toMatchObject({ duree_s: 1500, distance_m: null });
    expect(b.vue().fin).toMatchObject({ titre: '60 séances importées.', alertes: [] });
  });
  test('une vraie sortie de 12 h garde sa durée (la base l’accepte)', async () => {
    const b = banc(soixante('Tapis,,,0,normal,,,42,43200,'));
    await b.importer();
    expect(b.base.series.find((x) => x.exercise_slug === 'tapis')).toMatchObject({ duree_s: 43200, distance_m: 42000 });
  });
  test('une séance refusée par la base : les 59 autres entrent, et l’écran dit ce qui s’est passé', async () => {
    const b = banc(soixante(), { refuser: (n) => n === 3 });
    await b.importer();
    expect(b.base.seances).toHaveLength(59);
    expect(b.vue().fin).toMatchObject({ titre: '59 séances importées.', alertes: ['Une séance a été refusée par le serveur. Elle reste sur ce téléphone.'] });
  });
  test('le réseau coupe après le premier paquet : ce qui reste est compté', async () => {
    const b = banc(soixante(), { aChaquePaquet: (ctx, base) => { if (base.seances.length) throw new Error('réseau'); } });
    await b.importer();
    expect(b.vue().fin.alertes).toEqual(['Le réseau a coupé : 35 séances restent à importer. Relance le même import : ce qui est déjà là ne sera pas doublé.']);
  });
});

describe('APP4-3 et REN2-6 — l’écran d’import', () => {
  test('parti sur un autre écran, on n’est jamais ramené ; le résultat attend le retour', async () => {
    const b = banc(soixante(), { aChaquePaquet: (ctx) => { ctx.ecranCourant = 'liste'; } });
    await b.importer();
    expect(b.ctx.ecranCourant).toBe('liste');
    expect(b.base.seances).toHaveLength(60);
    b.ctx.lireLeFichierRecu = () => {};                        // aucun fichier partagé en attente (v2-fichier-recu, banc du partage)
    vm.runInContext('ouvrirImport()', b.ctx);
    expect(b.ctx.rendus.pop().fin.titre).toBe('60 séances importées.');
    vm.runInContext('ouvrirImport()', b.ctx);                 // vu une fois : l'import suivant repart de zéro
    expect(b.ctx.importHevy.etape).toBe('choix');
  });
  test('« Importer » sans réseau : la vue porte le refus, et un nouvel essai l’efface', async () => {
    const b = banc(soixante());
    b.ctx.enLigne = false;
    await b.importer();
    expect(b.vue()).toMatchObject({ etape: 'apercu', erreur: I.MESSAGES.connexion });
    b.ctx.enLigne = true;
    await b.importer();
    expect(b.vue().erreur).toBeNull();
  });
  test('une fenêtre qui lit seulement (DON-6) : rien ne part, et un import en route s’arrête en disant où le relancer', async () => {
    const b = banc(soixante());
    b.ctx.fenetre = true;
    await b.importer();
    expect(b.base.seances).toHaveLength(0);
    expect(b.vue()).toMatchObject({ etape: 'apercu', erreur: I.MESSAGES.fenetre });
    let paquets = 0;
    const c = banc(soixante(), { aChaquePaquet: (ctx) => { if (++paquets === 2) ctx.fenetre = true; } });
    await c.importer();
    expect(c.vue().fin.alertes[0]).toMatch(/^Une autre fenêtre a pris la main.*Relance le même import depuis elle/);
  });
});

describe('PRO-1 / APP4-8 — une entrée posée sur un appareil n’efface pas celle de l’autre', () => {
  const note = (t) => ({ texte: t, a: '2026-12-23T10:00:00Z' });
  // Un appareil : ce qu'il a lu (`lu`), son geste, puis l'envoi sur la ligne telle que la base la tient.
  const envoyer = (lu, geste, enBase, attente) => {
    const a = Profil.fusionnerEnAttente(attente || false, geste, lu);
    return Profil.fusionnerParCle(Profil.champsEnAttente(a, {}), enBase, a);
  };
  test('deux notes posées chacune de son côté restent toutes les deux', () => {
    const lu = { notes_exercices: { squat: note('a') } };
    expect(envoyer(lu, { notes_exercices: { squat: note('a'), dips: note('ici') } }, { notes_exercices: { squat: note('a'), couche: note('ailleurs') } }))
      .toEqual({ notes_exercices: { squat: note('a'), couche: note('ailleurs'), dips: note('ici') } });
  });
  test('ce que j’efface s’efface, ce que l’autre a effacé ne revient pas', () => {
    const lu = { notes_exercices: { squat: note('a'), dips: note('b') } };
    expect(envoyer(lu, { notes_exercices: { dips: note('b') } }, lu).notes_exercices).toEqual({ dips: note('b') });
    expect(envoyer(lu, { notes_exercices: { squat: note('a'), dips: note('c') } }, { notes_exercices: { dips: note('b') } }).notes_exercices).toEqual({ dips: note('c') });
  });
  test('une réponse datée se prend entière ; une réponse rangée plus profond se fusionne', () => {
    const lu = { cartes_semaine: { b1: { r: 'oui', le: '2026-12-01' }, geste_routine: { r1: { squat: 'garder' } } } };
    const ici = { cartes_semaine: { b1: { r: 'oui', le: '2026-12-23' }, geste_routine: { r1: { squat: 'garder', dips: 'retirer' } } } };
    const enBase = { cartes_semaine: { b1: { r: 'non', le: '2026-12-10' }, geste_routine: { r1: { squat: 'garder', couche: 'garder' }, r2: { dips: 'garder' } } } };
    expect(envoyer(lu, ici, enBase).cartes_semaine).toEqual({ b1: { r: 'oui', le: '2026-12-23' },
      geste_routine: { r1: { squat: 'garder', dips: 'retirer', couche: 'garder' }, r2: { dips: 'garder' } } });
  });
  test('deux gestes hors réseau gardent le point de départ du premier ; un geste pendant l’envoi part de ce qui est parti', () => {
    const lu = { notes_exercices: { squat: note('a') } };
    const g1 = { notes_exercices: {} }, g2 = { notes_exercices: { dips: note('b') } };
    const a1 = Profil.fusionnerEnAttente(false, g1, lu), a2 = Profil.fusionnerEnAttente(a1, g2, g1);
    expect(Profil.fusionnerParCle(Profil.champsEnAttente(a2, {}), lu, a2)).toEqual(g2);
    const reste = Profil.retirerEnvoyes(a2, g1);
    expect(Profil.fusionnerParCle(Profil.champsEnAttente(reste, {}), { notes_exercices: { couche: note('c') } }, reste).notes_exercices)
      .toEqual({ couche: note('c'), dips: note('b') });
    expect(Profil.retirerEnvoyes(a2, g2)).toBe(false);
  });
  test('une attente gardée par la version d’avant : elle ajoute, elle n’efface rien', () => {
    const a = { notes_exercices: { dips: note('b') } };
    expect(Profil.fusionnerParCle(Profil.champsEnAttente(a, {}), { notes_exercices: { squat: note('a') } }, a).notes_exercices)
      .toEqual({ squat: note('a'), dips: note('b') });
  });
});
