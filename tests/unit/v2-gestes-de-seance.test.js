// Revue des écrans, lots 2 et 3 (23/12/2026) : le ✓ qui rebondit, la suppression qui se rattrape, la saisie illisible, le titre d'une série,
// le retour du téléphone dans une feuille ou un mode.
const fs = require('fs'), path = require('path'), vm = require('vm');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const APP = lire('js/app.js');
const extraire = (nom) => {
  const m = APP.match(new RegExp('\\n  (?:async )?function ' + nom + '\\([\\s\\S]*?(?:\\n  }|})\\n(?=\\n|  [^ ])'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
};
const bac = (noms, ctx, avant) => {
  vm.createContext(ctx);
  vm.runInContext((avant || '') + noms.map(extraire).join('\n'), ctx);
  return ctx;
};
['modele', 'semaine', 'bilan', 'profil', 'palier', 'moteur', 'seance', 'periode', 'faits', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));

describe('F03, F04 — l’anti-rebond du ✓', () => {
  const ligne = APP.match(/ {2}var ANTI_REBOND_OK_MS[^\n]*\n[^\n]*\n/)[0];
  const jouer = (touchers) => {
    const valides = [];
    const ctx = bac(['toucherDe', 'estUnRebond', 'validerSerieSansRebond'],
      { racine: { performance: { now: () => 0 } }, tenirLaLigne: () => {}, validerSerie: async (i, j) => { valides.push(i + ':' + j); }, Promise, Math, Infinity }, ligne);
    touchers.forEach((t) => ctx.validerSerieSansRebond(t[0], t[1], { timeStamp: t[2], clientX: t[3], clientY: t[4] }));
    return valides;
  };
  test('deux touchers sur la même case : un seul compte', () => {
    expect(jouer([[0, 0, 1000, 300, 400], [0, 0, 1180, 300, 400]])).toEqual(['0:0']);
  });
  test('la page a bougé sous le doigt : une autre série au même endroit ne se valide pas', () => {
    expect(jouer([[0, 0, 1000, 300, 400], [0, 1, 1180, 302, 398]])).toEqual(['0:0']);
  });
  test('deux séries validées vite, chacune à sa place : les deux comptent', () => {
    expect(jouer([[0, 0, 1000, 300, 400], [0, 1, 1180, 300, 450]])).toEqual(['0:0', '0:1']);
  });
  test('un vrai second geste, une demi-seconde plus tard, dévalide', () => {
    expect(jouer([[0, 0, 1000, 300, 400], [0, 0, 1500, 300, 400]])).toEqual(['0:0', '0:0']);
  });
  test('au clavier, sans place : la même case seule rebondit', () => {
    expect(jouer([[0, 0, 1000, 0, 0], [0, 1, 1100, 0, 0]])).toEqual(['0:0', '0:1']);
  });
  test('le bouton donne son événement : l’heure est celle du doigt', () => {
    expect(APP).toMatch(/ev\.timeStamp > 0 \? ev\.timeStamp/);
    expect(lire('js/rendu.js')).toMatch(/surValider\([^)]*, ev\)/);
  });
});

describe('L01 — un exercice retiré se remet à sa place', () => {
  const S = () => window.THSeance;
  const exo = (slug, groupe) => ({ exercise_slug: slug, groupe_superset: groupe || null, series: [{ type_serie: 'travail', rang: 1 }] });
  const depart = () => ({ id: 's', exercices: [exo('a', 1), exo('b', 1), exo('c')], gestes: [] });
  const retirer = (s, i) => S().retirerExercices(S().noterGeste(s, { geste: 'retrait', slug: s.exercices[i].exercise_slug }), [i]);

  test('à sa place, avec son groupe, et le retrait n’est plus noté', () => {
    const s = depart(), apres = retirer(s, 1);
    expect(apres.exercices.map((e) => e.exercise_slug)).toEqual(['a', 'c']);
    const remise = S().remettreExercices(apres, s.exercices, [1]);
    expect(remise.exercices.map((e) => [e.exercise_slug, e.groupe_superset])).toEqual([['a', 1], ['b', 1], ['c', null]]);
    expect((remise.gestes || []).filter((g) => g.geste === 'retrait')).toEqual([]);
  });
  test('ce qui a été saisi depuis sur les autres exercices reste', () => {
    const s = depart(), apres = retirer(s, 0);
    apres.exercices[1] = Object.assign({}, apres.exercices[1], { note: 'plus tard' });
    expect(S().remettreExercices(apres, s.exercices, [0]).exercices[2].note).toBe('plus tard');
  });
  test('la liste a bougé entre-temps : rien n’est deviné', () => {
    const s = depart(), apres = retirer(s, 1);
    expect(S().remettreExercices({ id: 's', exercices: apres.exercices.slice().reverse(), gestes: [] }, s.exercices, [1])).toBeNull();
  });
});

describe('REN1-1, REN1-5, REN1-6 — une saisie illisible se dit, elle ne se valide pas avec le chiffre gris', () => {
  const refus = (...a) => window.THFaits.creer({}).refusDeSaisie(...a);
  test.each([
    ['charge_kg', null, '82,,5', null, '« 82,,5 » n’est pas un nombre.'],
    ['reps', null, 'huit', null, '« huit » n’est pas un nombre.'],
    ['reps', -5, '-5', null, 'Les reps ne peuvent pas être négatives.'],
    ['reps', 8.5, '8,5', null, 'Les reps sont un nombre entier.'],
    ['charge_kg', -20, '-20', { charge: 'barre' }, 'La charge ne peut pas être négative.'],
    ['distance_m', null, '5,,2', null, '« 5,,2 » n’est pas un nombre.'],
    ['denivele_m', null, '12O', null, '« 12O » n’est pas un nombre.'],
    ['distance_m', -5, '-5', null, 'Pas de valeur négative ici.']
  ])('%s « %s » « %s »', (champ, v, texte, fiche, dit) => { expect(refus(champ, v, texte, fiche).texte).toBe(dit); });
  test('une case vide, un nombre à virgule, une aide : aucun refus', () => {
    expect(refus('charge_kg', null, '', null)).toBeNull();
    expect(refus('charge_kg', 82.5, '82,5', null)).toBeNull();
    expect(refus('charge_kg', -20, '20', { charge: 'assistance' })).toBeNull();
    // Le pavé de la durée et la case de l'élastique ne se tapent pas au clavier : ils ne donnent pas de texte, rien à juger.
    expect(refus('duree_s', null, undefined, null)).toBeNull();
    expect(refus('elastique', 'Bande verte', undefined, null)).toBeNull();
    expect(refus('distance_m', 5.2, '5,2', null)).toBeNull();
  });
});

describe('« 0 » en distance — il se dit à la sortie de la case, le chiffre gris ne le remplace pas', () => {
  const borne = (...a) => window.THFaits.creer({}).refusDeBorne(...a);
  test('une distance de 0 est refusée ; « 0,5 » et une case vide passent', () => {
    expect(borne('distance_km', '0')).toMatchObject({ champ: 'distance_km', refus: true, texte: 'Pas de 0 ici.', boutons: [] });
    expect(borne('distance_m', '0,2')).not.toBeNull();   // moins d'un demi-mètre s'enregistrerait 0
    ['0,5', '5,2', '', null].forEach((v) => expect(borne('distance_km', v)).toBeNull());
  });
  test('un 0 qui veut dire quelque chose reste permis : 0 rep, 0 kg, 0 étage, pente à plat ; le négatif garde sa phrase', () => {
    ['reps', 'charge_kg', 'denivele_m', 'etages', 'pente_pct', 'duree', 'elastique'].forEach((c) => expect(borne(c, '0')).toBeNull());
    expect(borne('distance_km', '-5')).toBeNull();
  });
  test('retenu pendant la frappe, dit à la sortie de la case ou au ✓ ; une série validée garde sa distance', () => {
    const bloc = (nom) => APP.match(new RegExp('\\n      ' + nom + ': (?:async )?function \\(i, j[\\s\\S]*?\\n      \\},'))[0];
    const champ = bloc('surChamp'), pose = champ.indexOf("if (horsBorne) poserQuestionDeSaisie(");
    expect(pose).toBeGreaterThan(champ.indexOf('retirerQuestionDeSaisie(i, j)'));   // « 0,5 » efface d'abord le refus du « 0 »
    expect(pose).toBeLessThan(champ.indexOf('if (horsBorne && enBase) return;'));
    expect(champ.indexOf('if (horsBorne && enBase) return;')).toBeLessThan(champ.lastIndexOf('Seance.modifierSerie('));
    expect(bloc('surChampQuitte')).toMatch(/direLeRefus\(i, j\);/);
    expect(extraire('validerSerie')).toMatch(/if \(direLeRefus\(iExo, iSerie\)\) return Rendu\.focusChamp/);
  });
  test('dire le refus : seulement une case refusée, pas une question à répondre', () => {
    const joue = (e) => { const j = []; const r = bac(['direLeRefus'], { questionDe: () => e, questionSurLigne: () => 'q', $: () => null,
      Rendu: { montrerQuestion: () => j.push('dit') } }).direLeRefus(0, 0); return [r, j.length]; };
    expect(joue(null)).toEqual([false, 0]);
    expect(joue({ q: { refus: false } })).toEqual([false, 0]);
    expect(joue({ q: { refus: true } })).toEqual([true, 1]);
  });
});

describe('REN1-10 — la feuille d’une série porte son numéro à l’écran', () => {
  const s = (iExo, iSerie, o) => Object.assign({ _iExo: iExo, _iSerie: iSerie, type_serie: 'travail', estTravail: true }, o);
  test('deux chauffes puis la première série de travail : « Série 1 », pas « Série 3 »', () => {
    const blocs = [{ superset: false, exercices: [{ series: [s(0, 0, { type_serie: 'echauffement', estTravail: false }),
      s(0, 1, { type_serie: 'echauffement', estTravail: false }), s(0, 2, { tour: 1 })] }] }];
    expect(window.THRendu.titreDeSerie(blocs, 0, 2)).toBe('Série 1');
    expect(window.THRendu.titreDeSerie(blocs, 0, 0)).not.toMatch(/Série/);
  });
  test('en superset : la lettre et le tour', () => {
    const blocs = [{ superset: true, exercices: [{ series: [s(0, 0, { etiquette: 'A1' })] }, { series: [s(1, 0, { etiquette: 'B1' })] }] }];
    expect(window.THRendu.titreDeSerie(blocs, 1, 0)).toBe('Série B1');
  });
});

describe('M06, M08 — le retour du téléphone remonte d’un cran', () => {
  test('dans une feuille : l’intérieur d’abord, la fermeture ensuite', () => {
    const journal = [];
    const ctx = bac(['poserCran', 'reculerDansLeVoile'], { feuille: null, fermerVoile: () => journal.push('ferme'), retenirLaSaisie: () => false }, 'var cranDuVoile = null;');
    ctx.poserCran(() => journal.push('cran'));
    ctx.reculerDansLeVoile(); ctx.reculerDansLeVoile();
    expect(journal).toEqual(['cran', 'ferme']);
  });
  const modes = (o) => bac(['gardeDesModes'], Object.assign({ modeModifier: false, reorgEnCours: false, selectionGroupe: null,
    ecranCourant: 'seance', reculerDeLaReorganisation: 'R', annulerLeGroupage: 'G' }, o)).gardeDesModes();
  test('Réorganiser et Grouper se quittent par le retour ; sans mode, rien n’est retenu', () => {
    expect(modes({})).toBeNull();
    expect(modes({ modeModifier: true }).afficher).toBe('R');
    expect(modes({ modeModifier: true, reorgEnCours: true })).toBeNull();
    expect(modes({ selectionGroupe: 0 }).afficher).toBe('G');
  });
});

describe('SWK-3 — ce qui s’ouvre par-dessus se ferme en premier', () => {
  test('« Me peser » sur le récap : le retour ferme la feuille, puis le récap', () => {
    const R = require('../../v2/js/routeur.js') && window.THRouteur;
    let gardes = [];
    const ctx = bac(['ouvrirVoile', 'fermerVoile', 'reculerDansLeVoile', 'retenirLaSaisie', 'oublierLaSaisieDuVoile', 'noterLaSaisieDuVoile'], {
      Rendu: { direLaSaisieDuVoile: () => {} }, feuille: null,
      ajouterGarde: (g) => { gardes.push(g); }, retirerGarde: (g) => { gardes = gardes.filter((x) => x !== g); }
    }, 'var voileOuvert = null, apresVoile = null, cranDuVoile = null, gardeOverlay = null; function attendreUnNouveauToucher() {}');
    ctx.ajouterGarde(() => ({ raison: 'recap' }));
    ctx.ouvrirVoile({ hidden: true, addEventListener: () => {}, querySelectorAll: () => [], classList: { remove: () => {} } }, null);
    expect(R.premiereGardeBloquante(gardes).raison).toBe('voile');
    R.premiereGardeBloquante(gardes).afficher();
    expect(R.premiereGardeBloquante(gardes).raison).toBe('recap');
  });
  test('⚠️ DISCRIMINANT — une feuille qui s’ouvre, se ferme ou passe à l’étape d’après attend un nouveau toucher ; fermer sans feuille ouverte, non', () => {
    const feuille = () => ({ hidden: true, addEventListener: () => {}, querySelectorAll: () => [], classList: { remove: () => {} } });
    let attentes = 0;
    const ctx = bac(['ouvrirVoile', 'fermerVoile', 'montrerLaFeuille', 'oublierLaSaisieDuVoile', 'noterLaSaisieDuVoile'], {
      Rendu: { direLaSaisieDuVoile: () => {} }, ajouterGarde: () => {}, retirerGarde: () => {}, attendreUnNouveauToucher: () => { attentes++; }
    }, 'var voileOuvert = null, apresVoile = null, cranDuVoile = null, gardeOverlay = null;');
    const f = feuille(), apres = (faire) => { attentes = 0; faire(); return attentes; };
    expect(apres(() => ctx.fermerVoile())).toBe(0);
    expect(apres(() => ctx.montrerLaFeuille(f))).toBe(1);
    expect(apres(() => ctx.montrerLaFeuille(f))).toBe(1);   // « Combien de dips ? » après « Combien de tractions ? »
    expect(f.hidden).toBe(false);
    expect(apres(() => ctx.fermerVoile())).toBe(1);         // « Changer ces séances » : la barre du bas est dessous
  });
  test('aucune garde ne regarde elle-même si une feuille est ouverte : l’ordre suffit', () => {
    ['gardeDesModes', 'gardeParler', 'gardeQuestionnaire'].forEach((n) => {
      const debut = Math.max(APP.indexOf('function ' + n + '()'), APP.indexOf(n + ' = function ()'));
      expect(debut).toBeGreaterThan(0);
      expect(APP.slice(debut, debut + 200)).not.toMatch(/voileOuvert/);
    });
  });
});

test('M10 — tous les « ← Retour » passent par `remonter` : aucun n’empile l’écran où il mène', () => {
  const index = lire('index.html');
  const ids = (index.match(/id="btn-retour[a-z-]*"/g) || []).map((x) => x.slice(4, -1));
  expect(ids.length).toBeGreaterThan(15);
  const table = APP.match(/\[\['relecture'[\s\S]*?\]\s*\]\.forEach/)[0];
  const VOULUS = ['btn-retour-invitation', 'btn-retour-groupe'];   // un lien ouvert, une vue qui n'est pas une page
  const manquent = ids.filter((id) => VOULUS.indexOf(id) < 0 && table.indexOf("'" + id.replace('btn-retour-', '') + "'") < 0 &&
    !new RegExp("\\$\\('" + id + "'\\)\\.addEventListener\\('click', function \\(\\) \\{[\\s\\S]{0,260}?remonter").test(APP));
  expect(manquent).toEqual([]);
});
