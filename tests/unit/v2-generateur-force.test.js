/** @jest-environment node */
//
// 193-2 — LES FAMILLES DE FORCE (Force = powerlifting, Les deux = powerbuilding), 2 à 6 jours, comptes sans historique.
//
// Référence : la table « Les règles » de `maquette-programmes-force-v2.html` (31/10/2026), pas `gen60b.py` (une trace épinglée par
// empreinte, jamais étendue). Les cas sont dans `fixtures/cas-193-2-programmes-force.json` ; les cas de 60-6 qui changent (Force et
// Les deux avec barre) y sont rejoués, avec leur raison, dans `reprises_de_60_6`. Ce que le fichier ne dit pas, les règles ci-dessous
// le vérifient sur CHAQUE famille, de 2 à 6 jours : fréquence, espacement, places liées, reculs, zones.
const fs = require('fs');
const { verticalNeutre, ecart163, ecartDuProgramme, entree8, aUneZone, sansColonne } = require('./helpers-ecart-163');
const path = require('path');

// 11/12/2026 — « Pompes en Pic » fusionnée en base dans « Pompes Pike » (v2_158) : le motif `militaire` cite `pompes_pike` ; les fichiers de cas
// (octets épinglés) gardent l'ancien slug, l'écart s'écrit ici (voir v2-generateur.test.js). 13/12/2026 (quatre zones) : le roumain à 8 reps est
// en Mix, plus en Hypertrophie (le 8 est du Mix seul) ; même écart, écrit ici.
const NOM = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8').replace(/pompes_pic\b/g, 'pompes_pike').replace(/("jambes_tendues",\s*"S",\s*\d+,\s*8,\s*)"hypertrophie"/g, '$1"mix"'));
const F = NOM('cas-193-2-programmes-force.json');
const CAS = NOM('cas-60-6-generateur.json');

require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/profil.js');
const G = require('../../v2/js/generateur.js');

const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  Object.keys(F.catalogue_ajouts).forEach((slug) => {
    const [equipement, primaires, secondaires, mouvement] = F.catalogue_ajouts[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice(), mouvement };
  });
  return c;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const champs = (x) => [x.exercise_slug, x.motif, x.role, x.series, x.reps, x.zone || null, x.reculs || 0, x.reps_recul || null,
  !!x.lourd, x.lien || null, x.prioritaire, x.barre_fixe, !!x.au_max];
// 18/12/2026 — la colonne `menage` des fichiers de cas (rang 11 de 193-2, rang 6 de 60-6) n'existe plus dans les lignes rendues, et les cas dont l'entrée porte
// une zone à ménager ne sont plus rejoués (voir `helpers-ecart-163.js`). Les fichiers ne changent pas (octets épinglés).
const sansMenage14 = sansColonne(11), sansMenage8 = sansColonne(6);
// 17/12/2026 — les HUIT groupes : la ligne « pourquoi » du fichier de cas (six zones) se relit sur les exercices ATTENDUS, avec les noms et le partage des
// huit groupes (`Semaine.ZONES`) ; le reste du fichier ne change pas.
// 18/12/2026 — plus aucun recul écrit d'office : une grosse série suivie de reculs du fichier se lit en séries ÉGALES (1 + N séries de la zone lourd, mêmes barres) ;
// les reculs se PROPOSENT (carte « séries plus légères »). Le fichier ne change pas (octets épinglés), l'écart s'écrit ici.
const egales = (attendu) => attendu.map((rt) => Object.assign({}, rt, { exercices: rt.exercices.map((a) => (a[6] > 0
  ? a.map((v, i) => (i === 3 ? a[3] + a[6] : i === 6 ? 0 : i === 7 ? null : v)) : a)) }));
const huit = (cat, attendu) => egales(sansMenage14(attendu)).map((rt) => Object.assign({}, rt, { pourquoi: G.pourquoi(cat, { exercices: rt.exercices.map((a) => ({
  exercise_slug: a[0], motif: a[1], role: a[2], series: a[3], reps: a[4], zone: a[5], reculs: a[6], reps_recul: a[7], lourd: a[8], lien: a[9],
  prioritaire: a[10], barre_fixe: a[11], au_max: a[12] })) }) }));
const vue = (cat, rs) => rs.map((rt) => ({ nom: rt.nom, pourquoi: G.pourquoi(cat, rt), exercices: rt.exercices.map(champs) }));
const BASE = { materiel: 'salle_complete', anciennete: '3_a_5_ans', phase: 'maintien', priorites: [], ecartes: [], faits: {} };
const entree = (o) => Object.assign(clone(BASE), o);
const lignes = (rs) => [].concat.apply([], rs.map((rt) => rt.exercices));
const SQUAT = 'squat_barre', COUCHE = 'developpe_couche_barre', SOULEVE = 'souleve_de_terre_barre';

describe('193-2 — le format du fichier de cas', () => {
  test('les 14 champs sont ceux que le module rend, dans cet ordre', () => {
    // le fichier garde ses 14 colonnes (octets épinglés) ; le module n'en rend plus que 13, sans `menage` (18/12/2026)
    expect(F.format_exercice).toEqual(['exercise_slug', 'motif', 'role', 'series', 'reps', 'zone', 'reculs', 'reps_recul', 'lourd', 'lien',
      'prioritaire', 'menage', 'barre_fixe', 'au_max']);
    const cat = catalogue();
    G.generer(cat, entree({ objectif: 'force', jours: 3 })).forEach((rt) => rt.exercices.forEach((l) => expect(l).not.toHaveProperty('menage')));
  });
});

describe('193-2 — generer : les cas du fichier, à l’identique', () => {
  // 14/12/2026 — LE SEUL ÉCART aux cas de Force à 5 et 6 jours (recherche/FORCE-5-6-JOURS-*) : les jours 5 et 6 sont des jours d'accessoires réglés sur la
  // semaine (le fichier garde les octets d'avant). Les quatre premiers jours sont ceux du fichier ; les jours en plus s'écrivent ici.
  const JOURS_EN_PLUS = {
    force_5j: [['Haut du corps', ['rowing_haltere', 'tirage_poitrine_poulie', 'oiseau_haltere', 'elevation_laterale_haltere', 'curl_biceps_barre_ez',
      'extension_des_triceps_au_dessus_de_la_tete_cable']]],
    force_6j: [['Haut du corps', ['rowing_haltere', 'tirage_poitrine_poulie', 'oiseau_haltere', 'elevation_laterale_haltere', 'curl_biceps_barre_ez',
      'extension_des_triceps_au_dessus_de_la_tete_cable']], ['Bas du corps', ['leg_curl_assis', 'leg_curl_allonge_machine', 'extension_mollets_debout_machine', 'crunch_poulie']]]
  };
  F.cas.filter((c) => !aUneZone(c)).forEach((c) => {
    test(c.id + ' — ' + c.raison, () => {
      const cat = catalogue();
      const vu = verticalNeutre(11)(vue(cat, G.generer(cat, entree8(clone(c.entree)))));
      if (!JOURS_EN_PLUS[c.id]) return expect(vu).toEqual(verticalNeutre(11)(huit(cat, c.attendu)));
      expect(vu.slice(0, 4)).toEqual(verticalNeutre(11)(huit(cat, c.attendu.slice(0, 4))));
      const places = (rs) => rs.map(([nom, slugs]) => [nom, slugs.map((x) => (/^(tractions|tirage_poitrine_|vertical)/.test(x) ? 'vertical' : x))]);
      expect(places(vu.slice(4).map((rt) => [rt.nom, rt.exercices.map((x) => x[0])]))).toEqual(places(JOURS_EN_PLUS[c.id]));
    });
  });
  test('14/12/2026 — Force à 5-6 jours : aucun lift de plus que ceux de 4 jours, jamais de presse ni de hip thrust le jour 6, ni d’incliné le jour 5', () => {
    const cat = catalogue();
    const nb = (rs, slug) => lignes(rs).filter((x) => x.exercise_slug === slug).length;
    const quatre = G.generer(cat, entree({ objectif: 'force', jours: 4 }));
    [5, 6].forEach((jours) => {
      const rs = G.generer(cat, entree({ objectif: 'force', jours }));
      [SQUAT, COUCHE, SOULEVE].forEach((b) => expect(nb(rs, b)).toBe(nb(quatre, b)));
      const en = rs.slice(4).map((rt) => rt.exercices.map((x) => x.motif)).reduce((a, b) => a.concat(b), []);
      expect(en).not.toContain('incline'); expect(en).not.toContain('ecarte');
      if (jours === 6) { expect(rs[5].exercices.map((x) => x.motif)).not.toContain('presse'); expect(rs[5].exercices.map((x) => x.motif)).not.toContain('hip_thrust'); }
    });
    // Les deux : ses jours ne changent pas (le muscle y est le but).
    expect(G.generer(cat, entree({ objectif: 'les_deux', jours: 6 })).slice(4).map((rt) => rt.nom)).toEqual(['Haut du corps', 'Bas du corps']);
  });
  test('les cas à zone des fichiers (force_3j_dos, les_deux_4j_genou ; neuf_4j_les_deux_dos, neuf_6j… de 60-6) ne sont plus rejoués : une zone dans l’entrée est ignorée', () => {
    const cat = catalogue();
    const avecZone = F.cas.concat(F.reprises_de_60_6).filter(aUneZone);
    expect(avecZone.map((c) => c.id).sort()).toEqual(['force_3j_dos', 'les_deux_4j_genou', 'neuf_4j_les_deux_dos']);
    avecZone.forEach((c) => {
      const e = entree8(clone(c.entree));
      expect(G.generer(cat, e)).toEqual(G.generer(cat, Object.assign({}, e, { menager: [] })));
    });
  });
  F.reprises_de_60_6.filter((c) => !aUneZone(c)).forEach((c) => {
    test('cas de 60-6 « ' + c.id + ' » — nouvelle sortie des familles', () => {
      const cat = catalogue();
      expect(verticalNeutre(11)(vue(cat, G.generer(cat, entree8(clone(c.entree)))))).toEqual(verticalNeutre(11)(huit(cat, c.attendu)));
    });
  });
});

describe('193-2 — Muscle et Forme sont inchangés, octet pour octet', () => {
  test('aucun objectif hors Force / Les deux n’a de famille : même sortie avec ou sans l’interrupteur, sur tous les jours et les matériels', () => {
    const cat = catalogue();
    let n = 0;
    // 197 : « forme » a son propre gabarit corps entier (tests/unit/v2-forme-sante.test.js) ; `famille: false` le rend inchangé.
    ['muscle', undefined, null].forEach((objectif) => {
      ['salle_complete', 'salle_basique', 'maison_equipee', 'maison_minimal', 'poids_du_corps', null].forEach((materiel) => {
        [1, 2, 3, 4, 5, 6, 7].forEach((jours) => {
          // 16/12/2026 : le débutant part des machines (`echelle`, tests/unit/v2-depart-debutant-machines.test.js) ; l'interrupteur `famille: false` rejoue l'avant seulement hors débutant.
          ['3_a_5_ans'].forEach((anciennete) => {
            const e = entree({ objectif, materiel, jours, anciennete, priorites: ['squat_barre'] });
            expect(G.familleApplicable(cat, e)).toBe(false);
            expect(JSON.stringify(G.generer(cat, e))).toBe(JSON.stringify(G.generer(cat, Object.assign({}, e, { famille: false }))));
            n++;
          });
        });
      });
    });
    expect(n).toBeGreaterThan(100);
  });

  test('les 32 programmes de 60-6 qui ne sont ni Force ni Les deux (avec barre) sont ceux du fichier de 60-6', () => {
    const cat = catalogue();
    const autres = CAS.generer.filter((c) => !G.familleApplicable(cat, c.entree));
    expect(autres.length).toBe(CAS.generer.length - F.reprises_de_60_6.length);
    autres.filter((c) => !aUneZone(c)).forEach((c) => {
      const rs = G.generer(cat, Object.assign(entree8(clone(c.entree)), { famille: false }));
      expect(verticalNeutre(6)(rs.map((rt) => ({ nom: rt.nom, pourquoi: G.pourquoi(cat, rt),
        exercices: rt.exercices.map((x) => [x.exercise_slug, x.motif, x.role, x.series, x.reps, x.prioritaire, x.barre_fixe]) }))))
        .toEqual(verticalNeutre(6)(sansMenage8(ecartDuProgramme(c, c.attendu))));
    });
  });

  test('sans barre (maison minimale, poids du corps) ou sans le couché à la barre au catalogue : le gabarit d’avant, même pour Force', () => {
    const cat = catalogue();
    expect(G.familleApplicable(cat, entree({ objectif: 'force', jours: 3, materiel: 'maison_minimal' }))).toBe(false);
    expect(G.familleApplicable(cat, entree({ objectif: 'les_deux', jours: 4, materiel: 'poids_du_corps' }))).toBe(false);
    const sans = clone(cat); delete sans[COUCHE];
    expect(G.familleApplicable(sans, entree({ objectif: 'force', jours: 3 }))).toBe(false);
    expect(G.familleApplicable(cat, entree({ objectif: 'force', jours: 3 }))).toBe(true);
    expect(G.familleApplicable(cat, entree({ objectif: 'force', jours: 3, famille: false }))).toBe(false);
  });
});

describe('193-2 — les règles, sur chaque famille de 2 à 6 jours', () => {
  const cat = catalogue();
  const programme = (objectif, jours, o) => G.generer(cat, entree(Object.assign({ objectif, jours }, o || {})));
  // Une barre « est faite » dans une séance : son exercice, ou une variante de sa famille (la prise serrée est un couché).
  const SQUAT_PAUSE = 'squat_avec_pause_barre', COUCHE_PAUSE = 'developpe_couche_avec_pause';
  const COUCHES = [COUCHE, 'developpe_couche_prise_serree', COUCHE_PAUSE];   // 266 : la 2e exposition d'une barre est sa version à pause en Force
  const compte = (rs, slugs, filtre) => lignes(rs).filter((x) => slugs.indexOf(x.exercise_slug) >= 0 && (!filtre || filtre(x))).length;

  ['force', 'les_deux'].forEach((objectif) => {
    [2, 3, 4, 5, 6].forEach((jours) => {
      describe(objectif + ' · ' + jours + ' jours', () => {
        const rs = programme(objectif, jours);

        test('autant de séances que de jours, aucune vide', () => {
          expect(rs.length).toBe(jours);
          rs.forEach((rt) => expect(rt.exercices.length).toBeGreaterThan(0));
        });

        test('la fréquence : le squat 2 fois (une seule à 2 jours), le couché 2 fois (Force : 3 dès 3 jours), le soulevé 1 fois lourd', () => {
          const squat = compte(rs, [SQUAT, SQUAT_PAUSE]);
          const couche = compte(rs, COUCHES);
          const souleve = compte(rs, [SOULEVE]);
          expect(squat).toBe(jours === 2 ? 1 : 2);
          expect(couche).toBe(objectif === 'force' ? (jours === 2 ? 2 : 3) : (jours === 2 ? 1 : 2));
          expect(souleve).toBe(1);
          expect(compte(rs, [SOULEVE], (x) => x.zone === 'lourd')).toBe(1);
          // la charnière légère (le roumain) : Force dès 2 jours, Les deux dès 3 jours
          const roumain = compte(rs, ['souleve_de_terre_roumain_barre']);
          expect(roumain).toBe(objectif === 'force' || jours >= 3 ? 1 : 0);
        });

        test('chaque barre lourde porte sa zone, en séries égales, sans recul (18/12/2026 : les reculs se proposent, jamais préécrits)', () => {
          lignes(rs).filter((x) => x.lourd).forEach((x) => {
            expect(x.zone).toBe('lourd');
            expect(x.reculs).toBeUndefined(); expect(x.reps_recul).toBeUndefined(); expect(x.series).toBeGreaterThanOrEqual(3);
          });
          // jamais un recul d'office, Force comme Les deux (MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent »)
          lignes(rs).forEach((x) => expect(x.reculs).toBeUndefined());
        });

        test('l’espacement : squat lourd et soulevé lourd jamais dans la même séance ; dès 4 jours, jamais dans deux séances qui se suivent', () => {
          const lourde = (rt, slug) => rt.exercices.some((x) => x.exercise_slug === slug && x.zone === 'lourd');
          const i = rs.findIndex((rt) => lourde(rt, SQUAT)), j = rs.findIndex((rt) => lourde(rt, SOULEVE));
          expect(i).toBeGreaterThanOrEqual(0);
          expect(j).toBeGreaterThanOrEqual(0);
          expect(i).not.toBe(j);
          if (jours >= 4) expect(Math.abs(i - j)).toBeGreaterThan(1);
        });

        test('les places liées : la même barre, deux zones DIFFÉRENTES, le même exercice', () => {
          const parLien = {};
          lignes(rs).filter((x) => x.lien).forEach((x) => { (parLien[x.lien] = parLien[x.lien] || []).push(x); });
          Object.keys(parLien).forEach((lien) => {
            const l = parLien[lien];
            // 266 : « le même exercice, ou sa version à pause en Force » (la principale reste la barre)
            const slugs = new Set(l.map((x) => x.exercise_slug));
            if (slugs.size === 2) {
              expect(objectif).toBe('force');
              const [barre] = l.filter((x) => x.lourd).map((x) => x.exercise_slug);
              expect([SQUAT, COUCHE]).toContain(barre);
              expect(l.filter((x) => !x.lourd).map((x) => x.exercise_slug)).toEqual([barre === SQUAT ? SQUAT_PAUSE : COUCHE_PAUSE]);
            } else expect(slugs.size).toBe(1);
            if (l.length > 1) expect(new Set(l.map((x) => x.zone)).size).toBe(l.length);
          });
        });

        test('aucune charge, aucune chauffe, aucun repos : le générateur n’en pose pas', () => {
          lignes(rs).forEach((x) => expect(Object.keys(x).filter((k) => /charge|chauffe|repos/.test(k))).toEqual([]));
        });

        test('pur : deux appels, même sortie ; l’entrée n’est pas modifiée', () => {
          const e = entree({ objectif, jours }), avant = clone(e);
          expect(JSON.stringify(G.generer(cat, e))).toBe(JSON.stringify(G.generer(cat, e)));
          expect(e).toEqual(avant);
        });

        test('I148 (266) : la variante à pause est à sa place sur chaque programme', () => {
          expect(G.verifierPauses(entree({ objectif, jours }), rs)).toEqual([]);
        });
      });
    });
  });

  test('Force 5 et 6 jours : la base de 4 jours puis « Haut du corps » (5), puis « Bas du corps » (6), sans barre lourde ni zone', () => {
    const f6 = programme('force', 6);
    expect(f6.slice(0, 4).map((r) => r.nom)).toEqual(programme('force', 4).map((r) => r.nom));
    expect(f6.slice(4).map((r) => r.nom)).toEqual(['Haut du corps', 'Bas du corps']);
    lignes(f6.slice(4)).forEach((x) => { expect(x.zone).toBeUndefined(); expect(x.lourd).toBeUndefined(); });
    expect(programme('les_deux', 5).slice(4).map((r) => r.nom)).toEqual(['Haut du corps']);
  });

  test('la prise serrée est la 3ᵉ séance du couché : Force dès 3 jours, jamais en Les deux ni chez le débutant', () => {
    expect(compte(programme('force', 2), ['developpe_couche_prise_serree'])).toBe(0);
    [3, 4, 5, 6].forEach((j) => expect(compte(programme('force', j), ['developpe_couche_prise_serree'])).toBe(1));
    [2, 3, 4].forEach((j) => expect(compte(programme('les_deux', j), ['developpe_couche_prise_serree'])).toBe(0));
    expect(compte(programme('force', 4, { anciennete: 'moins_1_an' }), ['developpe_couche_prise_serree'])).toBe(0);
  });

  test('moins d’un an : 3 × 5 sur les barres, sans zone, sans recul, la même fréquence ; aucune phase (rien n’est lourd à protéger… sauf la grosse série)', () => {
    ['force', 'les_deux'].forEach((objectif) => {
      [2, 3, 4].forEach((jours) => {
        const rs = programme(objectif, jours, { anciennete: 'moins_1_an' });
        lignes(rs).forEach((x) => { expect(x.zone).toBeUndefined(); expect(x.reculs).toBeUndefined(); });
        lignes(rs).filter((x) => x.lien).forEach((x) => { expect(x.series).toBe(3); expect(x.reps).toBe(5); });
        expect(compte(rs, [SQUAT])).toBe(jours === 2 ? 1 : 2);
      });
    });
  });

  test('priorité : +1 série à une barre de Force comme de Les deux, jamais un recul', () => {
    const f = lignes(programme('force', 4, { priorites: [SQUAT] })).filter((x) => x.exercise_slug === SQUAT || x.exercise_slug === SQUAT_PAUSE);   // 266 : la 2e exposition est la pause
    expect(f.map((x) => x.series).sort()).toEqual([5, 5]);
    const d = lignes(programme('les_deux', 4, { priorites: [SQUAT] })).filter((x) => x.exercise_slug === SQUAT && x.zone === 'lourd')[0];
    expect(d.series).toBe(4);                                  // 3 séries égales de la table + 1
    expect(d.reculs).toBeUndefined();
  });

  test('une zone dans l’entrée n’est plus lue (18/12/2026) : le squat garde ses séries lourdes, la barre, aucune variante douce', () => {
    const f = lignes(programme('force', 3, { menager: ['dos'] }));
    const sq = f.filter((x) => x.motif === 'squat');
    expect(sq.length).toBe(2);
    expect(sq.some((x) => x.zone === 'lourd')).toBe(true);
    expect(sq.some((x) => x.exercise_slug === 'belt_squat_machine')).toBe(false);
    expect(programme('force', 3, { menager: ['dos'] })).toEqual(programme('force', 3));
    const d = lignes(programme('les_deux', 4, { menager: ['genou'] })).filter((x) => x.motif === 'squat');
    expect(d.some((x) => x.zone === 'lourd' && x.series >= 3)).toBe(true);
    expect(programme('les_deux', 4, { menager: ['genou'] })).toEqual(programme('les_deux', 4));
  });

  test('un exercice écarté : le lourd ET sa reprise prennent le même remplaçant ; la prise serrée écartée → Larsen → la barre en Hypertrophie', () => {
    const a = lignes(programme('force', 3, { ecartes: [COUCHE] })).filter((x) => x.lien === 'c');
    expect(a.length).toBe(2);
    expect(new Set(a.map((x) => x.exercise_slug))).toEqual(new Set(['developpe_couche_haltere']));
    const l = lignes(programme('force', 3, { ecartes: ['developpe_couche_prise_serree'] })).filter((x) => x.zone === 'hypertrophie' && x.motif === 'couche_serre');
    expect(l[0].exercise_slug).toBe('developpe_couche_larsen');
    const b = lignes(programme('force', 3, { ecartes: ['developpe_couche_prise_serree', 'developpe_couche_larsen'] }))
      .filter((x) => x.motif === 'couche_serre');
    expect(b[0].exercise_slug).toBe(COUCHE);
    expect(b[0].zone).toBe('hypertrophie');
  });
});

// 266 (décision d'Aurélien du 07/11/2026) — LA VARIANTE À PAUSE sur la deuxième exposition du squat et du couché, en Force.
describe('266 — la variante à pause (Force, deuxième exposition)', () => {
  const cat = catalogue();
  const prog = (o) => G.generer(cat, entree(o));
  const sansPause = () => { const c = catalogue(); delete c[SQUAT_PAUSE_266]; delete c[COUCHE_PAUSE_266]; return c; };
  const SQUAT_PAUSE_266 = 'squat_avec_pause_barre', COUCHE_PAUSE_266 = 'developpe_couche_avec_pause';
  const repriseDe = (rs, barre) => lignes(rs).filter((x) => x.lien && !x.lourd && (x.exercise_slug === barre || G.PAUSE[barre] === x.exercise_slug));

  test('Force 3 jours : la reprise du squat et celle du couché sont leurs versions à pause ; le lourd ne change jamais', () => {
    const rs = prog({ objectif: 'force', jours: 3 });
    expect(repriseDe(rs, SQUAT).map((x) => x.exercise_slug)).toEqual([SQUAT_PAUSE_266]);
    expect(repriseDe(rs, COUCHE).map((x) => x.exercise_slug)).toEqual([COUCHE_PAUSE_266]);
    expect(lignes(rs).filter((x) => x.lourd).map((x) => x.exercise_slug)).toEqual(expect.arrayContaining([SQUAT, COUCHE, SOULEVE]));
    lignes(rs).filter((x) => x.lourd).forEach((x) => expect([SQUAT_PAUSE_266, COUCHE_PAUSE_266]).not.toContain(x.exercise_slug));
  });

  test('Les deux, le débutant, une maison sans barre : jamais de pause', () => {
    [2, 3, 4, 5, 6].forEach((jours) => {
      expect(lignes(prog({ objectif: 'les_deux', jours })).some((x) => G.PAUSE[x.exercise_slug] === undefined && [SQUAT_PAUSE_266, COUCHE_PAUSE_266].indexOf(x.exercise_slug) >= 0)).toBe(false);
    });
    expect(lignes(prog({ objectif: 'force', jours: 4, anciennete: 'moins_1_an' })).some((x) => [SQUAT_PAUSE_266, COUCHE_PAUSE_266].indexOf(x.exercise_slug) >= 0)).toBe(false);
    expect(lignes(prog({ objectif: 'force', jours: 3, materiel: 'maison_minimal' })).some((x) => [SQUAT_PAUSE_266, COUCHE_PAUSE_266].indexOf(x.exercise_slug) >= 0)).toBe(false);
  });

  test('une pause écartée, ou absente du catalogue : la barre', () => {
    const e = prog({ objectif: 'force', jours: 3, ecartes: [SQUAT_PAUSE_266] });
    expect(repriseDe(e, SQUAT).map((x) => x.exercise_slug)).toEqual([SQUAT]);
    expect(repriseDe(e, COUCHE).map((x) => x.exercise_slug)).toEqual([COUCHE_PAUSE_266]);
    const c = sansPause();
    expect(lignes(G.generer(c, entree({ objectif: 'force', jours: 3 }))).some((x) => [SQUAT_PAUSE_266, COUCHE_PAUSE_266].indexOf(x.exercise_slug) >= 0)).toBe(false);
  });

  test('une zone dans l’entrée ne retire plus la pause (18/12/2026) : le champ n’est plus lu', () => {
    const g = prog({ objectif: 'force', jours: 3, menager: ['genou'] });
    expect(lignes(g).some((x) => x.exercise_slug === SQUAT_PAUSE_266)).toBe(true);
    expect(g).toEqual(prog({ objectif: 'force', jours: 3 }));
    expect(G.verifierPauses(entree({ objectif: 'force', jours: 3, menager: ['genou'] }), g)).toEqual([]);
  });

  test('« Je n’en veux pas » sur la pause : la place reprend la barre, la pause rejoint les écartées ; la barre écartée : le chemin ordinaire', () => {
    const e = entree({ objectif: 'force', jours: 3 });
    const rs = G.generer(cat, e);
    const [i, k] = (() => { let o; rs.forEach((rt, a) => rt.exercices.forEach((x, b) => { if (x.exercise_slug === SQUAT_PAUSE_266) o = [a, b]; })); return o; })();
    const r = G.neVeuxPas(cat, rs, e, i, k);
    expect(r.routines[i].exercices[k].exercise_slug).toBe(SQUAT);
    expect(r.routines[i].exercices[k].lien).toBe(rs[i].exercices[k].lien);
    expect(r.ecartes).toContain(SQUAT_PAUSE_266);
    const e2 = entree({ objectif: 'force', jours: 3, ecartes: [SQUAT] });
    const rs2 = G.generer(cat, e2);
    const loc = (() => { let o; rs2.forEach((rt, a) => rt.exercices.forEach((x, b) => { if (x.exercise_slug === SQUAT_PAUSE_266) o = [a, b]; })); return o; })();
    if (loc) expect(G.neVeuxPas(cat, rs2, e2, loc[0], loc[1]).routines[loc[0]].exercices[loc[1]].exercise_slug).not.toBe(SQUAT);
  });

  test('l’aperçu le dit une fois (squat seul, couché seul, les deux)', () => {
    const e = entree({ objectif: 'force', jours: 3 });
    const rs = G.generer(cat, e);
    const dit = G.phrasesDeLApercu(rs, e, (x) => x, rs.length).famille.filter((p) => /pause/.test(p));
    expect(dit).toEqual(['Ta deuxième séance de squat et de couché se fait avec une pause\u00a0: marque un temps d’arrêt en bas. Même mouvement, plus de contrôle au point le plus dur\u00a0; retire-la si tu préfères la barre.']);
    const ec = entree({ objectif: 'force', jours: 3, ecartes: [COUCHE_PAUSE_266] });
    const rc = G.generer(cat, ec);
    expect(G.phrasesDeLApercu(rc, ec, (x) => x, rc.length).famille.filter((p) => /pause/.test(p))[0]).toMatch(/^Ta deuxième séance de squat se fait avec une pause/);
  });

  test('I148 : une pause en Les deux, pour un débutant, sur une place lourde, ou sans sa barre est refusée', () => {
    const e = entree({ objectif: 'force', jours: 3 });
    const bon = G.generer(cat, e);
    expect(G.verifierPauses(e, bon)).toEqual([]);
    expect(G.verifierPauses(Object.assign(clone(e), { objectif: 'les_deux' }), bon).join('|')).toMatch(/I148.*hors de l’objectif Force/);
    expect(G.verifierPauses(Object.assign(clone(e), { anciennete: 'moins_1_an' }), bon).join('|')).toMatch(/I148.*pour un débutant/);
    const lourd = clone(bon); lignes(lourd).filter((x) => x.exercise_slug === SQUAT_PAUSE_266).forEach((x) => { x.lourd = true; });
    expect(G.verifierPauses(e, lourd).join('|')).toMatch(/I148.*place lourde/);
    const seule = clone(bon); lignes(seule).filter((x) => x.exercise_slug === SQUAT_PAUSE_266).forEach((x) => { delete x.lien; });
    expect(G.verifierPauses(e, seule).join('|')).toMatch(/I148.*sans sa barre/);
  });

  test('la différence avec l’avant-266 se limite aux slugs des reprises du squat et du couché (champ à champ, hors exercise_slug)', () => {
    let n = 0;
    F.cas.concat(F.reprises_de_60_6).forEach((c) => {
      const avec = vue(cat, G.generer(cat, clone(c.entree)));
      const c0 = sansPause();
      const sans = vue(c0, G.generer(c0, clone(c.entree)));
      expect(avec.length).toBe(sans.length);
      avec.forEach((rt, i) => {
        expect(rt.nom).toBe(sans[i].nom);
        expect(rt.exercices.length).toBe(sans[i].exercices.length);
        rt.exercices.forEach((x, j) => {
          const y = sans[i].exercices[j];
          expect(x.slice(1)).toEqual(y.slice(1));
          if (x[0] !== y[0]) { expect(x[0]).toBe(G.PAUSE[y[0]]); expect(x[9]).not.toBeNull(); expect(x[8]).toBe(false); n++; }
        });
      });
    });
    expect(n).toBeGreaterThan(15);
  });
});

describe('14/12/2026 — le débutant à 5 ou 6 jours : 3 séances complètes, le reste en accessoires légers', () => {
  const cat = catalogue();
  const programme = (objectif, jours, o) => G.generer(cat, entree(Object.assign({ objectif, jours, anciennete: 'moins_1_an' }, o || {})));
  const barres = (rt) => rt.exercices.filter((x) => x.lien || x.lourd || [SQUAT, COUCHE, SOULEVE].indexOf(x.exercise_slug) >= 0);

  test('exactement 3 séances portent des barres (3 × 5, sans zone), les autres n’en portent aucune et chaque exercice a 2 séries', () => {
    ['force', 'les_deux'].forEach((objectif) => {
      [5, 6].forEach((jours) => {
        const rs = programme(objectif, jours);
        expect(rs.length).toBe(jours);
        const lourdes = rs.filter((rt) => barres(rt).length > 0), legeres = rs.filter((rt) => barres(rt).length === 0);
        expect(lourdes.length).toBe(3);
        expect(legeres.length).toBe(jours - 3);
        lourdes.forEach((rt) => barres(rt).forEach((x) => { expect(x.series).toBe(3); expect(x.reps).toBe(5); expect(x.zone).toBeUndefined(); }));
        legeres.forEach((rt) => { expect(rt.exercices.length).toBeGreaterThan(0); rt.exercices.forEach((x) => expect(x.series).toBe(2)); });
        [SQUAT, COUCHE, SOULEVE].forEach((b) => expect(lignes(rs).filter((x) => x.exercise_slug === b).length).toBeGreaterThanOrEqual(1));
      });
    });
  });

  test('deux séances lourdes ne se suivent jamais dans la semaine (≥ 1 séance légère entre deux, sauf la dernière paire à 5 jours)', () => {
    const six = programme('force', 6).map((rt) => barres(rt).length > 0);
    expect(six).toEqual([true, false, true, false, true, false]);
    const cinq = programme('force', 5).map((rt) => barres(rt).length > 0);
    expect(cinq).toEqual([true, false, true, true, false]);
  });

  test('4 jours et moins : inchangé (3 × 5, la semaine de la famille) ; non débutant à 5-6 jours : inchangé', () => {
    expect(programme('force', 4).length).toBe(4);
    expect(lignes(programme('force', 4)).some((x) => x.series === 2 && !x.lien)).toBe(true);   // la semaine de la famille, accessoires compris
    expect(programme('force', 5, { anciennete: '3_a_5_ans' }).map((rt) => rt.nom).slice(4)).toEqual(['Haut du corps']);
  });

  test('la phrase du coach : seulement pour un débutant à 5-6 jours avec une barre ; un fait, jamais une alerte', () => {
    const e = (o) => entree(Object.assign({ objectif: 'force', jours: 5, anciennete: 'moins_1_an' }, o || {}));
    const phrase = G.phraseDuDebutantAccessoires(cat, e());
    expect(phrase).toMatch(/3 séances complètes/);
    expect(phrase).not.toMatch(/attention|il faut|trop/i);
    expect(G.phraseDuDebutantAccessoires(cat, e({ jours: 4 }))).toBeNull();
    expect(G.phraseDuDebutantAccessoires(cat, e({ anciennete: '3_a_5_ans' }))).toBeNull();
    expect(G.phraseDuDebutantAccessoires(cat, e({ objectif: 'muscle' }))).toBeNull();
  });
});

describe('14/12/2026 — 65 ans et plus en Force : la semaine est bornée, jamais le travail lourd', () => {
  const cat = catalogue();
  const prog = (objectif, jours, o) => G.generer(cat, entree(Object.assign({ objectif, jours, anciennete: '3_a_5_ans', plus65: true }, o || {})));
  const e = (o) => entree(Object.assign({ objectif: 'force', jours: 6, anciennete: '3_a_5_ans', plus65: true }, o || {}));

  test('moins d’un an : 3 séances au plus, 3 × 5 sur les barres, sans grosse série ni recul', () => {
    ['force', 'les_deux'].forEach((objectif) => {
      [3, 4, 5, 6].forEach((jours) => {
        const rs = prog(objectif, jours, { anciennete: 'moins_1_an' });
        expect(rs.length).toBe(3);
        rs.forEach((rt) => rt.exercices.filter((x) => [SQUAT, COUCHE, SOULEVE].indexOf(x.exercise_slug) >= 0)
          .forEach((x) => { expect(x.series).toBe(3); expect(x.reps).toBe(5); expect(x.zone).toBeUndefined(); }));
      });
    });
  });

  test('entraîné : 4 séances au plus, le programme d’un adulte (la zone Lourd gardée) ; en dessous, rien ne change', () => {
    [5, 6].forEach((jours) => {
      const rs = prog('force', jours);
      expect(rs.length).toBe(4);
      expect(JSON.stringify(rs)).toBe(JSON.stringify(prog('force', 4, { plus65: false })));
    });
    expect(lignes(prog('force', 4)).some((x) => x.zone === 'lourd')).toBe(true);
    expect(JSON.stringify(prog('force', 3))).toBe(JSON.stringify(prog('force', 3, { plus65: false })));
  });

  test('âge inconnu (null) ou moins de 65 ans (false) : aucun effet ; Muscle : aucun effet', () => {
    [null, false, undefined].forEach((v) => expect(prog('force', 6, { plus65: v }).length).toBe(6));
    expect(prog('muscle', 6).length).toBe(6);
  });

  test('la phrase : un fait, seulement quand la semaine construite est plus courte que celle demandée', () => {
    expect(G.phraseDuPlus65(cat, e({ anciennete: 'moins_1_an' }))).toMatch(/3 séances par semaine suffisent/);
    expect(G.phraseDuPlus65(cat, e())).toMatch(/4 séances au plus/);
    expect(G.phraseDuPlus65(cat, e({ jours: 4 }))).toBeNull();
    expect(G.phraseDuPlus65(cat, e({ anciennete: 'moins_1_an', jours: 3 }))).toBeNull();
    expect(G.phraseDuPlus65(cat, e({ plus65: false }))).toBeNull();
    expect(G.phraseDuPlus65(cat, e({ plus65: null }))).toBeNull();
    expect(G.phraseDuPlus65(cat, e({ objectif: 'muscle' }))).toBeNull();
    expect(G.phraseDuPlus65(cat, e())).not.toMatch(/attention|il faut|trop/i);
    expect(G.phraseDuDebutantAccessoires(cat, e({ anciennete: 'moins_1_an' }))).toBeNull();
  });
});
