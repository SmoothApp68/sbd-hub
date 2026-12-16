// Câblage P1 (12/12/2026) : les jours du calendrier, la fin sans heure d'un import et le côté de la mobilité n'ont qu'une source.
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
const M = require('../../v2/js/modele.js');
const JS = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

describe('jours du calendrier : une source, Modele.joursEntre', () => {
  test('un changement d\'heure ne décale rien', () => {
    expect(M.joursEntre(new Date(2026, 2, 28, 23, 0), new Date(2026, 2, 30, 1, 0))).toBe(2);   // nuit du passage à l'heure d'été
    expect(M.joursEntre(new Date(2026, 9, 24, 23, 0), new Date(2026, 9, 26, 1, 0))).toBe(2);   // passage à l'heure d'hiver
    expect(M.joursEntre(new Date(2026, 11, 12, 23, 59), new Date(2026, 11, 13, 0, 1))).toBe(1);
    expect(M.joursEntre(new Date(2026, 11, 13), new Date(2026, 11, 12))).toBe(-1);
  });
  test('plus aucune copie de Date.UTC(an, mois, jour) / 86400000 dans les lecteurs câblés', () => {
    ['routines.js', 'profil.js'].forEach((f) => {
      expect(JS(f)).not.toMatch(/Date\.UTC\([^)]*getFullYear/);
    });
    expect((JS('modele.js').match(/Date\.UTC\(.*getFullYear.*\/ 86400000/g) || []).length).toBe(1);   // numeroDuJourDe, et nulle part ailleurs
    expect(JS('poids.js')).not.toMatch(/Date\.UTC\(p\.date|Date\.UTC\(pts/);
    expect(JS('equilibres.js')).not.toMatch(/Date\.UTC\(db\.getFullYear/);
  });
});

describe('la fin d\'une séance sans heure de fin : une borne, celle du moteur', () => {
  test('importhevy.js lit Moteur.FIN_SANS_HEURE_MAX', () => {
    const s = JS('importhevy.js');
    expect(s).toMatch(/THMoteur\.FIN_SANS_HEURE_MAX/);
    expect(s).not.toMatch(/3 \* 3600 \* 1000/);
  });
});

describe('hors ligne : une lecture', () => {
  test('app.js ne lit navigator.onLine qu\'à un endroit', () => {
    expect((JS('app.js').match(/navigator\.onLine/g) || []).length).toBe(1);
  });
});

// P2 (12/12/2026) : « série de travail hors recul » n'a qu'une écriture, Modele.estTravailHorsRecul.
describe('série de travail hors recul : une fonction', () => {
  const fs2 = require('fs');
  const dir = path.join(__dirname, '../../v2/js');
  test('plus aucune écriture de estTravail(x) && !estRecul(x) ni de sa négation', () => {
    fs2.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'modele.js').forEach((f) => {
      const s = fs2.readFileSync(path.join(dir, f), 'utf8');
      expect(f + ' : ' + (s.match(/estTravail\((\w+)\) && !\S*estRecul\(\1\)/g) || []).join()).toBe(f + ' : ');
      expect(f + ' : ' + (s.match(/!\S*estTravail\((\w+)\) \|\| \S*estRecul\(\1\)/g) || []).join()).toBe(f + ' : ');
    });
  });
  test('sens : travail, test et échec à 1 rep et plus comptent ; un recul, une chauffe, une dégressive, une série hors calcul non', () => {
    const M2 = require('../../v2/js/modele.js');
    expect(M2.estTravailHorsRecul({ type_serie: 'travail', reps: 5 })).toBe(true);
    expect(M2.estTravailHorsRecul({ type_serie: 'test', reps: 1 })).toBe(true);
    expect(M2.estTravailHorsRecul({ type_serie: 'recul', reps: 8 })).toBe(false);
    expect(M2.estTravailHorsRecul({ type_serie: 'echauffement', reps: 8 })).toBe(false);
    expect(M2.estTravailHorsRecul({ type_serie: 'degressive', reps: 8 })).toBe(false);
    expect(M2.estTravailHorsRecul({ type_serie: 'travail', reps: 5, hors_calcul: true })).toBe(false);
  });
});

// P4 (12/12/2026) : la durée d'une séance et le seuil de 5 h n'ont qu'une source, Modele.
describe('durée d\'une séance : une fonction, un seuil', () => {
  const Mo = require('../../v2/js/modele.js');
  test('fin − début en minutes entières ; null si illisible ou fin avant début', () => {
    expect(Mo.dureeDeSeanceMin('2026-12-12T10:00:00Z', '2026-12-12T11:15:20Z')).toBe(75);
    expect(Mo.dureeDeSeanceMin('2026-12-12T10:00:00Z', '2026-12-12T09:59:00Z')).toBeNull();
    expect(Mo.dureeDeSeanceMin('2026-12-12T10:00:00Z', null)).toBeNull();
    expect(Mo.dureeDeSeanceMin(Date.parse('2026-12-12T10:00:00Z'), Date.parse('2026-12-12T10:43:00Z'))).toBe(43);
    expect(Mo.dureeDeSeanceMin('nimporte quoi', '2026-12-12T10:00:00Z')).toBeNull();
  });
  test('le seuil de 5 h est lu partout, jamais recopié', () => {
    expect(Mo.SEANCE_LONGUE_MS).toBe(5 * 3600000);
    ['seance.js', 'importhevy.js', 'faits.js'].forEach((f) => {
      expect(JS(f)).not.toMatch(/5 \* 3600000/);
    });
    expect((JS('faits.js').match(/Math\.round\(\(fin - debut\) \/ 60000\)/g) || []).length).toBe(0);
  });
});

describe('P5 — une durée en minutes s’écrit d’une seule façon (12/12/2026)', () => {
  const Mo = require('../../v2/js/modele.js');
  test('« 75 min » jusqu’à 90 min, puis les heures', () => {
    [[45, '45 min'], [75, '75 min'], [90, '90 min'], [91, '1 h 31'], [105, '1 h 45'], [120, '2 h']].forEach(([m, t]) => expect(Mo.dureeEnMinutes(m)).toBe(t));
  });
  test('une durée estimée du coach lit la même fonction', () => {
    const Moteur = require('../../v2/js/moteur.js');
    expect(Moteur.texteDureeEstimee(75 * 60)).toBe('Environ 75 min (estimation)');
    expect(Moteur.texteDureeEstimee(105 * 60)).toBe('Environ 1 h 45 (estimation)');
  });
});

describe('P6 — un seul rythme réel (12/12/2026)', () => {
  const fs = require('fs');
  test('`ceQueJeSais` ne recompte pas : il lit `habitudes`', () => {
    const src = fs.readFileSync(require('path').join(__dirname, '../../v2/js/faits.js'), 'utf8');
    expect(src).not.toMatch(/SEMAINES_DU_RYTHME/);
    expect(src).toMatch(/var habituelles = habitudes\(c\);/);
  });
});

describe('P7 — l’absence et les écarts habituels se comptent en jours civils (12/12/2026)', () => {
  test('12 jours civils (12,5 en 24 h) après un rythme de 4 jours : pile 3 × 4, ce n’est pas une coupure (règle stricte, §12.6)', () => {
    const Moteur = require('../../v2/js/moteur.js');
    const seances = [0, 4, 8, 12].map((j) => ({ debut: new Date(2026, 5, 1 + j, 10, 0).toISOString() }));
    const avant12 = new Date(2026, 5, 13 + 12, 22, 0).toISOString();    // 12 jours civils après la dernière (12 j 12 h)
    const avant13 = new Date(2026, 5, 13 + 13, 8, 0).toISOString();     // 13 jours civils (12 j 22 h)
    expect(Moteur.repriseDe(seances, avant12, {})).not.toBe(Moteur.repriseDe(seances, avant13, {}));
    expect(Moteur.repriseDe(seances, avant12, {})).toBe('aucune');
  });
});

describe('P8 — majuscule, médiane et erreur réseau n’ont qu’une source (13/12/2026)', () => {
  const Mo = require('../../v2/js/modele.js');
  test('les trois fonctions', () => {
    expect(Mo.majuscule('mardi')).toBe('Mardi');
    expect(Mo.majuscule('')).toBe('');
    expect(Mo.mediane([3, 1, 2])).toBe(2);
    expect(Mo.mediane([1, 2, 3, 4])).toBe(2.5);
    expect(Mo.mediane([])).toBeNull();
    expect(Mo.estErreurReseau('TypeError: Failed to fetch')).toBe(true);
    expect(Mo.estErreurReseau('Invalid login credentials')).toBe(false);
  });
  test('le moteur n’exporte plus de médiane à lui', () => {
    expect(require('../../v2/js/moteur.js').mediane).toBeUndefined();
  });
  test('aucune copie ne reste dans les sources', () => {
    const lire = (f) => require('fs').readFileSync(require('path').join(__dirname, '../../v2/js', f), 'utf8');
    ['annee.js', 'notes-ia.js', 'questionnaire.js', 'rendu.js'].forEach((f) => expect(lire(f)).not.toMatch(/function majuscule\(/));
    expect(lire('equilibres.js')).not.toMatch(/function mediane\(/);
    ['app.js', 'auth.js', 'routines.js'].forEach((f) => expect(lire(f)).not.toMatch(/\/fetch\|network\|Failed to fetch/));
  });
});

describe('P9 — une seule copie profonde (13/12/2026)', () => {
  const Mo = require('../../v2/js/modele.js');
  test('copieProfonde', () => {
    const o = { a: [1, { b: 2 }] };
    const c = Mo.copieProfonde(o);
    expect(c).toEqual(o); expect(c.a[1]).not.toBe(o.a[1]);
    expect(Mo.copieProfonde(undefined)).toBeUndefined();
    expect(Mo.copieProfonde(null)).toBeNull();
  });
  test('plus aucun JSON.parse(JSON.stringify( dans les sources, sauf la définition', () => {
    const fs = require('fs'), path = require('path');
    const n = fs.readdirSync(path.join(__dirname, '../../v2/js')).filter((f) => f.endsWith('.js'))
      .map((f) => [f, (fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8').match(/JSON\.parse\(JSON\.stringify\(/g) || []).length])
      .filter((x) => x[1]);
    expect(n).toEqual([['modele.js', 1]]);
  });
});

describe('P10 — le lundi, une seule règle (13/12/2026)', () => {
  const Mo = require('../../v2/js/modele.js');
  test('rang et lundi', () => {
    expect(Mo.rangDansLaSemaine(new Date(2026, 11, 14))).toBe(0);   // lundi
    expect(Mo.rangDansLaSemaine(new Date(2026, 11, 13))).toBe(6);   // dimanche
    expect(Mo.lundiDuJour('2026-12-13')).toBe('2026-12-07');
    expect(Mo.lundiDuJour('2026-12-14')).toBe('2026-12-14');
    expect(Mo.lundiDuJour('2026-01-01')).toBe('2025-12-29');
    expect(Mo.lundiQuiSuit('2026-12-14')).toBe('2026-12-21');   // le lundi même : le suivant
    expect(Mo.lundiQuiSuit('2026-12-13')).toBe('2026-12-14');
    expect(Mo.lundiQuiSuit('2026-12-31')).toBe('2027-01-04');
    expect(Mo.lundiDuJour('pas un jour')).toBeNull();
    expect(Mo.rangDuNumero(Math.round(Date.UTC(2026, 11, 14) / 864e5))).toBe(0);
  });
  test('plus aucune formule « + 6) % 7 » hors de modele.js', () => {
    const fs = require('fs'), path = require('path');
    const dir = path.join(__dirname, '../../v2/js');
    const reste = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'modele.js' && /\+ 6\) % 7/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
    expect(reste).toEqual([]);
  });
});

describe('P11 — un seul nombre fini (13/12/2026)', () => {
  const Mo = require('../../v2/js/modele.js');
  test('nombreFini', () => {
    expect([Mo.nombreFini(null), Mo.nombreFini(undefined), Mo.nombreFini(''), Mo.nombreFini('abc'), Mo.nombreFini(Infinity)]).toEqual([null, null, null, null, null]);
    expect([Mo.nombreFini(0), Mo.nombreFini('12.5'), Mo.nombreFini(-3)]).toEqual([0, 12.5, -3]);
  });
  test('la lecture stricte ne s’écrit plus qu’une fois', () => {
    const fs = require('fs'), path = require('path');
    const dir = path.join(__dirname, '../../v2/js');
    const reste = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'modele.js' &&
      /v === ''\) return null;\s*var n = Number\(v\);\s*return isFinite\(n\) \? n : null;/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
    expect(reste).toEqual([]);
  });
});

describe('P12 — les espaces insécables lus d’une seule façon (13/12/2026)', () => {
  const Mo = require('../../v2/js/modele.js');
  test('espacesNormaux', () => {
    expect(Mo.espacesNormaux('130 kg × 4')).toBe('130 kg × 4');
    expect(Mo.espacesNormaux(null)).toBe('');
  });
  test('plan.js ne réécrit plus la regex', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/plan.js'), 'utf8');
    expect(src).not.toMatch(/replace\(\/\[\\u00a0\\u202f\]\/g, ' '\)/);
  });
});

describe('P13 — les bornes de durée et les plafonds de séries n’ont qu’une source (13/12/2026)', () => {
  const Mo = require('../../v2/js/modele.js');
  const lire = (f) => require('fs').readFileSync(require('path').join(__dirname, '../../v2/js', f), 'utf8');
  test('valeurs', () => {
    expect(Mo.BORNES_DE_DUREE_DE_SEANCE).toEqual({ min: 10, max: 300 });
    expect(Mo.PLAFONDS_DE_SERIES).toEqual({ semaine: 20, priorite: 22, specialisation: 26, charge: 18, debutant: 12 });
  });
  test('plus de nombre écrit à la main', () => {
    expect(lire('equilibres.js')).not.toMatch(/DUREE_MIN = 10|DUREE_MAX = 300/);
    expect(lire('profil.js')).not.toMatch(/DUREE_MIN|DUREE_MAX/);
    expect(lire('construction.js')).not.toMatch(/PLAFOND_SEMAINE = 20|PLAFOND_PRIORITE = 22|PLAFOND_SPECIALISATION = 26/);
    expect(lire('construction-par-cibles.js')).not.toMatch(/PLAFOND = 20|PLAFOND_PRIORITE = 22|PLAFOND_CHARGE = 18/);
  });
  test('les deux constructions lisent la même table', () => {
    const T = require('../../v2/js/construction-par-cibles.js');
    expect([T.PLAFOND, T.PLAFOND_PRIORITE, T.PLAFOND_CHARGE]).toEqual([Mo.PLAFONDS_DE_SERIES.semaine, Mo.PLAFONDS_DE_SERIES.priorite, Mo.PLAFONDS_DE_SERIES.charge]);
  });
});
