/** @jest-environment node */
//
// 66C — LE GÉNÉRATEUR V2 : LE PROGRAMME DÉDUIT COMPLÉTÉ (QUESTIONNAIRE-COACH-V2 §5 quater.3). `Generateur.completer`
// rejoue les quinze cas de la référence (`fixtures/gen66c.py`, `fixtures/cas-66c-generateur.json`) À L'IDENTIQUE —
// Profil B, Profil A, Profil C, Aurélien au 10/10/2026, et onze synthétiques. Un écart se rapporte : il ne se corrige pas dans
// le cas.
//
// Puis ses invariants (`verifierComplement`, V1 à V5) : vides sur les quinze cas, et chacun MORD SEUL sur une sortie
// trafiquée. Puis sa pureté, et la colonne `habilete` (v2_071) : lue, et absente elle vaut `false`.

const fs = require('fs');
const path = require('path');

global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/routines.js');
const G = require('../../v2/js/generateur.js');

const DONNEES = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-66c-generateur.json'), 'utf8'));
const copie = (x) => JSON.parse(JSON.stringify(x));
const entreeDe = (cas, catalogue) => copie(Object.assign({}, cas.entree, { catalogue: catalogue || DONNEES.catalogue }));
const cas = (nom) => DONNEES.cas.filter((c) => c.nom === nom)[0];
const complete = (nom) => { const e = entreeDe(cas(nom)); return { e, s: G.completer(e) }; };
const routine = (s, nom) => s.routines.filter((r) => r.nom === nom)[0];
const ligne = (s, nom, slug) => routine(s, nom).exercices.filter((x) => x.exercise_slug === slug)[0];

describe('66C — completer : les quinze cas de la référence, à l’identique', () => {
  test('le fichier a quinze cas, chacun avec son nom, son pourquoi, son entrée et son attendu', () => {
    expect(DONNEES.reference).toBe('gen66c.py');
    expect(DONNEES.cas.map((c) => c.nom)).toEqual(['reel-profil_b', 'reel-profil_a', 'reel-profil_c', 'reel-aurel_br',
      'reprise-la-plus-recente', 'serie-de-plus', 'jamais-une-habilete', 'jamais-une-barre-lourde', 'aucune-seance-de-sa-zone',
      'taille-de-seance', 'onze-par-seance', 'priorite-hors-seche', 'priorite-en-seche', 'jamais-au-dessus-du-max',
      'tirage-poussee']);
    DONNEES.cas.forEach((c) => {
      expect([c.nom, typeof c.pourquoi === 'string' && c.pourquoi.length > 0, !!c.entree, !!c.attendu])
        .toEqual([c.nom, true, true, true]);
    });
  });

  DONNEES.cas.forEach((c) => {
    test(c.nom + ' — ' + c.pourquoi, () => {
      expect(G.completer(entreeDe(c))).toEqual(c.attendu);
    });
  });

  test('Profil B : DOS A repris (4 séances) ; le muscle-up, son exercice le plus fait pour les triceps, jamais ajouté', () => {
    const { s } = complete('reel-profil_b');
    expect(s.journal[0]).toEqual({ type: 'reprise', routine: 'DOS A' });
    expect(s.routines.length).toBe(4);
    expect(s.routines.some((r) => r.exercices.some((x) => x.exercise_slug === 'muscle_up'))).toBe(false);
  });
});

// 24/12/2026 — les quinze cas portent un volume ÉCRIT : ils prouvent le complément, pas que l'habitude et le programme se comptent pareil. Ici tout part des
// séries validées, par les fonctions de l'app : l'habitude (`semainesDeVolume`, `placeDeVolume`), puis le programme déduit (`seancesQuiReviennent`).
describe('24/12/2026 — le programme se compte comme l’habitude à laquelle on le compare', () => {
  const EXOS = Object.keys(DONNEES.catalogue).map((slug) => Object.assign({ slug }, DONNEES.catalogue[slug]));
  // Quatorze semaines : squat et soulevé à chaque « Bas » ; adducteurs et abdos à 5 séries les sept premières, à 3 depuis.
  const depuisSesSeances = () => {
    const seances = [], series = [];
    for (let w = 0; w < 14; w++) {
      const n = w < 7 ? 5 : 3;
      [[0, 'Bas', { squat_barre: 4, souleve_de_terre_barre: 4, leg_curl_assis: 3, adduction_hanche: n, releve_de_jambes_suspendu: n }],
        [3, 'Haut', { developpe_couche_barre: 4, rowing_poulie_assis: 4, elevation_laterale_poulie: 3 }]].forEach(([jour, titre, exos]) => {
        const id = titre + w;
        seances.push({ id, titre, debut: new Date(Date.UTC(2026, 6, 6 + w * 7 + jour, 17)).toISOString() });
        Object.keys(exos).forEach((slug, p) => {
          for (let i = 1; i <= exos[slug]; i++) {
            series.push({ id: id + slug + i, session_id: id, exercise_slug: slug, position: p + 1, set_index: i, type: 'normal', reps: 10, charge_kg: 50 });
          }
        });
      });
    }
    const semaines = global.THSemaine.semainesDeVolume(seances, series, EXOS, new Date(Date.UTC(2026, 9, 12, 8)));
    const volume = {};
    Object.keys(semaines).forEach((m) => { volume[m] = global.THMoteur.placeDeVolume(semaines[m]); });
    const mesures = {};
    EXOS.forEach((x) => { mesures[x.slug] = x.mesure; });
    const deduit = global.THRoutines.seancesQuiReviennent(
      seances.map((s) => Object.assign({ series: series.filter((x) => x.session_id === s.id) }, s)), mesures, DONNEES.catalogue);
    return { deduit, volume, habitudes: { seances_par_semaine: 2, taille_de_seance: 21, reps: {}, series: {} }, fois: {},
      catalogue: DONNEES.catalogue, profil: { phase: null }, priorites: [] };
  };

  test('l’habitude lue sur ses séances : le squat donne ½ aux adducteurs, le squat et le soulevé rien aux abdos', () => {
    const e = depuisSesSeances();
    expect([e.volume.adducteurs.seuil, e.volume.adducteurs.moyenne]).toEqual([7, 5]);   // 5 + 4 × ½, puis 3 + 4 × ½
    expect([e.volume.abdominaux.seuil, e.volume.abdominaux.moyenne]).toEqual([5, 3]);
    expect(e.deduit.map((r) => r.nom).sort()).toEqual(['Bas', 'Haut']);
  });

  test('deux muscles passés de 5 à 3 séries en reçoivent une de plus : ni le squat ni un stabilisateur ne les fait croire pleins', () => {
    const e = depuisSesSeances(), s = G.completer(e);
    expect(s.journal.map((j) => [j.type, j.muscle, j.exercise_slug, j.de, j.a])).toEqual([
      ['serie', 'adducteurs', 'adduction_hanche', 3, 4], ['serie', 'abdominaux', 'releve_de_jambes_suspendu', 3, 4]]);
    expect(G.verifierComplement(e, s)).toEqual([]);
  });
});

describe('66C — verifierComplement : les invariants V1 à V5', () => {
  test('vide sur les quinze cas', () => {
    DONNEES.cas.forEach((c) => {
      const e = entreeDe(c);
      expect([c.nom, G.verifierComplement(e, G.completer(e))]).toEqual([c.nom, []]);
    });
  });

  test('V1 — une série retirée se voit', () => {
    const { e, s } = complete('serie-de-plus');
    const t = copie(s);
    ligne(t, 'Bas', 'leg_curl_assis').series = 2;
    expect(G.verifierComplement(e, t)).toEqual(['V1 une série retirée']);
  });

  test('V2 — une habileté ajoutée se voit (même à 0 série)', () => {
    const { e, s } = complete('jamais-une-habilete');
    const t = copie(s);
    routine(t, 'Haut').exercices.push({ exercise_slug: 'muscle_up', series: 0, reps: 5, chauffes: 0 });
    expect(G.verifierComplement(e, t)).toEqual(['V2 une habileté ajoutée']);
  });

  test('V3 — une barre lourde ajoutée se voit : un frère à la barre (le squat avec pause)', () => {
    const { e, s } = complete('jamais-une-barre-lourde');
    const t = copie(s);
    routine(t, 'Bas').exercices.push({ exercise_slug: 'squat_avec_pause_barre', series: 0, reps: 5, chauffes: 0 });
    expect(G.verifierComplement(e, t)).toEqual(['V3 une barre lourde ajoutée']);
  });

  test('V4 — une séance au-delà de sa taille habituelle + 2 se voit', () => {
    const { e, s } = complete('taille-de-seance');
    const t = copie(s);
    ligne(t, 'Haut', 'developpe_couche_barre').series += 1;
    expect(G.verifierComplement(e, t)).toEqual(['V4 une séance au-delà de sa taille + 2']);
  });

  test('V5 — un muscle poussé au-dessus de son plus haut volume par un ajout se voit', () => {
    const { e, s } = complete('jamais-au-dessus-du-max');
    const t = copie(s);
    // Une série d'extension des triceps de plus, une de rowing de moins (au-dessus de son départ : rien n'est retiré),
    // la séance garde sa taille : seul le triceps passe au-dessus de son plus haut.
    ligne(t, 'Haut', 'extension_triceps_poulie_haute').series += 1;
    ligne(t, 'Haut', 'rowing_poulie_assis').series -= 1;
    expect(G.verifierComplement(e, t)).toEqual(['V5 triceps au-dessus de son plus haut volume']);
  });
});

describe('66C — completer est pure, et lit la colonne `habilete`', () => {
  test('l’entrée n’est pas modifiée (copie profonde comparée avant et après), sur les quinze cas', () => {
    DONNEES.cas.forEach((c) => {
      const e = entreeDe(c);
      const avant = copie(e);
      G.verifierComplement(e, G.completer(e));
      expect([c.nom, e]).toEqual([c.nom, avant]);
    });
  });

  test('`habilete` absente vaut `false` : sans la colonne, le muscle-up (le plus fait) serait ajouté — avec, jamais', () => {
    const catalogue = copie(DONNEES.catalogue);
    delete catalogue.muscle_up.habilete;
    const sans = G.completer(Object.assign(entreeDe(cas('jamais-une-habilete'), catalogue), { repsDerniere: () => 5 }));
    expect(sans.journal.filter((j) => j.type === 'exercice').map((j) => j.exercise_slug)).toEqual(['muscle_up']);
    const avec = complete('jamais-une-habilete').s;
    expect(avec.journal.filter((j) => j.type === 'exercice').map((j) => j.exercise_slug))
      .toEqual(['extension_triceps_poulie_haute']);
  });

  test('les constantes, une fois, avec leur valeur ; `PAR_SEANCE` et `MUSCLES` sont ceux de la relecture', () => {
    expect([G.ECART, G.SERIES_MAX, G.MARGE_SEANCE, G.PAR_SEANCE]).toEqual([1, 5, 2, 11]);
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/generateur.js'), 'utf8');
    ['ECART', 'SERIES_MAX', 'MARGE_SEANCE', 'PAR_SEANCE', 'MUSCLES', 'TIRAGE'].forEach((t) => {
      expect([t, (src.match(new RegExp('\\bvar ' + t + '\\b', 'g')) || []).length]).toEqual([t, 1]);
    });
    // Une seule définition du tirage, de la poussée et de la barre lourde, lue par la relecture et le complément.
    ['function estTirage', 'function estPoussee', 'function estBarreLourde', 'function familleDeBarre'].forEach((f) =>
      expect([f, src.split(f).length - 1]).toEqual([f, 1]));
  });
});

describe('13/12/2026 — le plafond borne l’AJOUT du complément (une table : `Modele.PLAFONDS_DE_SERIES`)', () => {
  // « serie-de-plus » ajoute deux séries d'élévations latérales (de 3 à 5) : on abaisse le plafond le temps du test pour voir l'ajout s'arrêter
  // à lui (un volume réel à 20 séries demanderait un cas de vingt lignes ; la fonction lue est la même).
  const T = global.THModele.PLAFONDS_DE_SERIES;
  const avant = Object.assign({}, T);
  afterEach(() => { Object.assign(T, avant); });
  const lateral = (s) => s.routines.reduce((t, r) => t + r.exercices.reduce((u, x) => u + (x.exercise_slug === 'elevation_laterale_haltere' ? x.series : 0), 0), 0);
  const entree = () => entreeDe(cas('serie-de-plus'));
  test('sans plafond bas, l’ajout va jusqu’à 5 séries (le témoin : le cas de référence)', () => {
    expect(lateral(G.completer(entree()))).toBe(5);
  });
  test('l’ajout s’arrête au plafond de la semaine', () => {
    T.semaine = 4; T.priorite = 4;
    const e = entree();
    const s = G.completer(e);
    expect(lateral(s)).toBe(4);
    expect(G.verifierComplement(e, s)).toEqual([]);
  });
  test('un muscle d’une zone prioritaire (hors sèche) monte jusqu’au plafond « priorité »', () => {
    T.semaine = 4; T.priorite = 5;
    const e = entree();
    e.priorites = ['epaules'];
    expect(lateral(G.completer(e))).toBe(5);
  });
  test('un volume DÉJÀ au-dessus du plafond n’est jamais retiré (V1), seul l’ajout est borné', () => {
    T.semaine = 2; T.priorite = 2;
    const e = entree();
    const s = G.completer(e);
    expect(lateral(s)).toBe(3);                                         // les 3 séries d'avant, aucune de plus ni de moins
    expect(G.verifierComplement(e, s)).toEqual([]);
  });
  test('V6 mord SEUL : une série de plus au-dessus du plafond se voit', () => {
    T.semaine = 4; T.priorite = 4;
    const e = entree();
    const t = copie(G.completer(e));
    ligne(t, 'Haut', 'elevation_laterale_haltere').series += 1;
    expect(G.verifierComplement(e, t)).toEqual(['V6 deltoide_lateral au-dessus du plafond']);
  });
});
