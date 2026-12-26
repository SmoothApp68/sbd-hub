//
// 60-4 (6/7) — LE PROGRAMME CONSTRUIT, AU PROFIL (ECRAN-PROFIL §4 bis, G10).
//
//   · deux lignes dans la section du matériel : « Exercices écartés »
//     (la liste, « Reprendre » sur chacun ; vide : la ligne ne s'affiche pas), « Refaire mon programme » ;
//     leurs phrases, au mot près ;
//   · « Refaire mon programme » : les DEUX questions de l'écran 8b seules (pas de barre, pas de « Plus tard », un
//     retour qui ramène au Profil, « Voir mon programme »), les mêmes écritures, puis l'aperçu ; rien n'est écrit
//     avant le bouton, et un retour n'écrit rien.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/moteur.js');   // `Profil.phraseRaides` lit `Moteur.MOBILITE_ZONES_MAX` (les nombres de la phrase ne sont plus écrits)
const Profil = require('../../v2/js/profil.js');
const Generateur = require('../../v2/js/generateur.js');
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Questionnaire = require('../../v2/js/questionnaire.js');
require('../../v2/js/rendu.js');
const { profilEcran } = require('./aide-profil-ecran.js');
const Rendu = () => window.THRendu;

const texte = (n) => n.textContent.replace(/\s+/g, ' ').trim();
const clone = (o) => JSON.parse(JSON.stringify(o));

// ═══ LES LIGNES (`profil.js`) ═══════════════════════════════════════════════
describe('Profil.lignesProgramme — trois lignes, leurs phrases au mot près', () => {
  const ouvertes = [];
  const lignes = (p) => Profil.lignesProgramme(p, (quoi) => ouvertes.push(quoi));

  test('« Exercices écartés » (si non vide), « Refaire mon programme », dans cet ordre', () => {
    expect(lignes({ exercices_ecartes: ['squat_barre'] }).map((l) => l.libelle))
      .toEqual(['Exercices écartés', 'Refaire mon programme', 'Zones raides']);
  });

  test('⚠️ DISCRIMINANT — la liste vide : la ligne « Exercices écartés » ne s’affiche pas (null, [] ou absente)', () => {
    [{}, { exercices_ecartes: null }, { exercices_ecartes: [] }, { exercices_ecartes: 'x' }].forEach((p) => {
      expect(lignes(p).map((l) => l.libelle)).toEqual(['Refaire mon programme', 'Zones raides']);
    });
  });

  test('les phrases d’aide, telles que la spec les écrit (G10)', () => {
    const l = lignes({ exercices_ecartes: ['a'] });
    expect(l[0].sous).toBe('Un exercice écarté n’est plus proposé dans tes programmes. Il reste au catalogue, en fin de liste.');
    expect(l[1].sous).toBe('Je te pose quelques questions et je te construis un nouveau dossier. Le tien reste tel quel.');
  });

  test('les valeurs : le nombre d’écartés, rien pour « Refaire »', () => {
    expect(lignes({ exercices_ecartes: ['a', 'b', 'c'] })[0].valeur).toBe('3');
    expect(lignes({})[0].sansValeur).toBe(true);
  });

  test('chaque ligne ouvre SA feuille : ecartes, refaire, raides', () => {
    ouvertes.length = 0;
    lignes({ exercices_ecartes: ['a'] }).forEach((l) => l.surChoix());
    expect(ouvertes).toEqual(['ecartes', 'refaire', 'raides']);
  });
});

// ═══ L'ÉCRAN PROFIL ═════════════════════════════════════════════════════════
describe('l’écran Profil : la section du matériel porte le programme construit', () => {
  test('« CE QUE JE FAIS » : Matériel puis les lignes du programme (213 : « Ma salle » est dans « Moi ») ; chaque ligne ouvre sa feuille par `ouvrirProgrammeProfil`', () => {
    // 163 — « Ma salle » n'est là que si un exercice à l'élastique est dans une routine, l'historique ou la séance.
    const e = profilEcran({ id: 'u1', exercices_ecartes: ['squat_barre'] }, { elastique: true });
    const s = e.section('CE QUE JE FAIS');
    expect(s.lignes.map((l) => l.libelle)).toEqual(['Matériel', 'Exercices écartés', 'Refaire mon programme', 'Zones raides']);
    s.lignes.slice(1).forEach((l) => l.surChoix());
    expect(e.programmesOuverts).toEqual(['ecartes', 'refaire', 'raides']);
    e.section('MA SALLE').lignes[0].surChoix();
    expect(e.sallesOuvertes).toEqual([true]);
  });

  test('sans écarté : deux lignes seulement (et Ma salle, avec un exercice à l’élastique)', () => {
    const e = profilEcran({ id: 'u1' }, { elastique: true });
    expect(e.section('CE QUE JE FAIS').lignes.map((l) => l.libelle)).toEqual(['Matériel', 'Refaire mon programme', 'Zones raides']);
  });

  // 190 — « Ma salle » est toujours dans le Profil (le plus petit disque, la barre de traction) ; 163 la cachait sans élastique.
  test('190 — sans exercice à l’élastique : « Ma salle » est quand même dans le Profil', () => {
    const e = profilEcran({ id: 'u1' });
    expect(e.section('CE QUE JE FAIS').lignes.map((l) => l.libelle)).toEqual(['Matériel', 'Refaire mon programme', 'Zones raides']);
    expect(profilEcran({ id: 'u1' }).section('MA SALLE').lignes.map((l) => l.libelle)).toEqual(['Ma salle']);
  });

  test('le rendu réel : la phrase d’aide sous chaque libellé, « à renseigner » jamais pour « Refaire »', () => {
    const cible = document.createElement('div');
    Rendu().rendreProfil(cible, { kpis: [], sections: [{ titre: 'CE QUE JE FAIS',
      lignes: Profil.lignesProgramme({ exercices_ecartes: ['a', 'b'] }, () => {}) }] });
    const l = Array.from(cible.querySelectorAll('.p-ligne'));
    expect(l.map((n) => [n.querySelector('.p-lib').firstChild.textContent, texte(n.querySelector('.p-lib small'))])).toEqual([
      ['Exercices écartés', 'Un exercice écarté n’est plus proposé dans tes programmes. Il reste au catalogue, en fin de liste.'],
      ['Refaire mon programme', 'Je te pose quelques questions et je te construis un nouveau dossier. Le tien reste tel quel.'],
      ['Zones raides', Profil.phraseRaides().replace(/\u00a0/g, ' ')]]);
    expect(texte(l[0].querySelector('.p-val'))).toBe('2');
    expect(l[1].querySelector('.p-val')).toBeNull();
  });
});

// ═══ LE RENDU ═══════════════════════════════════════════════════════════════
describe('le rendu : la feuille des écartés, et le questionnaire sans barre', () => {
  test('« Exercices écartés » : une ligne par exercice avec « Reprendre », puis « Fermer »', () => {
    const cible = document.createElement('div');
    const repris = []; let ferme = 0;
    Rendu().rendreFeuilleEcartes(cible, { titre: 'Exercices écartés', aide: Profil.PHRASE_ECARTES,
      exercices: [{ nom: 'Squat', surReprendre: () => repris.push('squat') }, { nom: 'Tractions', surReprendre: () => repris.push('tractions') }],
      surFermer: () => { ferme++; } });
    expect(texte(cible.querySelector('.feuille-t'))).toBe('Exercices écartés');
    expect(texte(cible.querySelector('.feuille-aide'))).toBe(Profil.PHRASE_ECARTES);
    expect(Array.from(cible.querySelectorAll('.ecarte-ligne .ecarte-nom')).map(texte)).toEqual(['Squat', 'Tractions']);
    const boutons = Array.from(cible.querySelectorAll('.ecarte-reprendre'));
    expect(boutons.map(texte)).toEqual(['Reprendre', 'Reprendre']);
    boutons[1].click();
    expect(repris).toEqual(['tractions']);
    expect(cible.querySelector('.feuille-pied')).toBeNull();   // 215 : « Fermer » est celui de la feuille commune
    expect(ferme).toBe(0);
  });

  const vueQ = (extra) => Object.assign({ id: 'construit', etape: 'Ton programme', titre: 'Combien de jours par semaine, réalistement ?',
    voix: null, blocs: [], progression: { total: 11, rang: 9, pourcent: 90 }, retour: true, bouton: { libelle: 'Continuer', actif: true } }, extra);

  test('le questionnaire sans progression : pas de barre, pas de « Plus tard », le retour reste', () => {
    const cible = document.createElement('div');
    Rendu().rendreQuestionnaire(cible, vueQ({ progression: null, sansPlusTard: true }), {});
    expect(cible.querySelector('[role="progressbar"]')).toBeNull();
    expect(cible.querySelector('.q-plus-tard')).toBeNull();
    expect(texte(cible.querySelector('.q-retour'))).toBe('← Retour');
    expect(cible.querySelector('.q-prog.vide')).not.toBeNull();                 // la tête garde sa place
  });

  test('non-régression : le questionnaire du parcours garde sa barre et son « Plus tard »', () => {
    const cible = document.createElement('div');
    Rendu().rendreQuestionnaire(cible, vueQ(), {});
    expect(cible.querySelector('[role="progressbar"]').getAttribute('aria-valuemax')).toBe('11');
    expect(texte(cible.querySelector('.q-plus-tard'))).toBe('Plus tard');
  });
});

describe('l’écran 8b rejoué seul (`vueDe` avec `refaire`)', () => {
  const etat = (extra) => Object.assign({ rep: { seances: 4 }, faits: null, aDesSeances: true,
    textes: {}, erreurs: {}, visibles: [Questionnaire.CONSTRUIT] }, extra);

  test('⚠️ DISCRIMINANT — refaire : pas de progression, pas de « Plus tard », un retour, « Voir mon programme »', () => {
    const v = Questionnaire.vueDe(Questionnaire.CONSTRUIT, etat({ refaire: true }));
    expect(v.progression).toBeNull();
    expect(v.sansPlusTard).toBe(true);
    expect(v.retour).toBe(true);
    expect(v.bouton).toEqual({ libelle: 'Voir mon programme', actif: true });
    expect(v.titre).toBe('Combien de jours par semaine, réalistement ?');
  });

  test('sans jours valides : « Voir mon programme » attend', () => {
    expect(Questionnaire.vueDe(Questionnaire.CONSTRUIT, etat({ refaire: true, rep: { seances: null } })).bouton.actif).toBe(false);
  });

  test('non-régression : sans `refaire`, l’écran 8b du parcours est celui d’avant', () => {
    const v = Questionnaire.vueDe(Questionnaire.CONSTRUIT, etat({ visibles: [Questionnaire.PROGRAMME, Questionnaire.CONSTRUIT, Questionnaire.COACH] }));
    expect(v.progression).not.toBeNull();
    expect(v.sansPlusTard).toBeUndefined();
    expect(v.bouton.libelle).toBe('Continuer');
  });
});

// ═══ LES GESTES (`app.js`) ══════════════════════════════════════════════════
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
}
const FONCTIONS = ['contexteDuQuestionnaire', 'ouvrirProgrammeProfil', 'ouvrirEcartesProfil', 'reprendreEcarte', 'ecrireReponse',
  'ouvrirFeuilleProfil', 'refaireMonProgramme', 'validerRefaire', 'ouvrirQuestionnaire', 'fermerQuestionnaire',
  'continuerQuestionnaire', 'noterLesQuestionsPassees', 'reculerQuestionnaire', 'finirLaFrappe', 'vueDuQuestionnaire', 'gestesDuQuestionnaire', 'rendreQuestionnaire', 'ecransDuQuestionnaire', 'actualiserFaitsDuQuestionnaire'];

const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', mesure: 'charge_reps' },
  { slug: 'tractions', nom: 'Tractions', mesure: 'reps' },
  { slug: 'developpe_couche_barre', nom: 'Développé couché (Barre)', mesure: 'charge_reps' }
];

function bac(options) {
  const o = options || {};
  const journal = { ecrits: [], poses: [], voile: 0, ferme: 0, feuilles: [], vuesQ: [], apercus: 0, saisie: 0, profilRendu: 0,
                    ordre: [], gardes: 0, vus: 0 };
  const ctx = {
    Profil, Modele, Questionnaire, Generateur, catalogueIndexe: () => Modele.indexerExercices(CATALOGUE),
    profil: Object.assign({ id: 'u1', seances_par_semaine: null, exercices_ecartes: null,
      objectif: 'muscle', anciennete: '1_a_3_ans', historique_declare: 'non_note', materiel: 'salle_complete' }, o.profil || {}),
    local: { exercices: CATALOGUE, pesees: [], seances: o.seances || [{ id: 's1' }] },
    Poids: { resume: () => null },
    faits: { seancesDEntrainement: () => o.seances || [{ id: 's1' }], historiqueDesExercices: () => ({}), ceQueJeSais: () => (o.faits || { seances: 12, depuis: new Date(2026, 4, 1), rythme: 3.4, dureeMin: null, maximums: [], autres: [] }) },
    corpus: () => ({}),
    jourDuJour: () => '2026-10-08',
    reponsesDesCartes: () => ctx.profil.cartes_semaine || {},
    questionnaire: null, minuteurDeFrappe: null,
    gardeQuestionnaire: null,
    feuilleProfil: null,
    seance: null,
    voileOuvert: null,
    vues: { saisie: { hidden: false } },
    etatRoutines: { code: 'ok' },
    chargerRoutines: () => Promise.resolve(),
    ajouterGarde: () => { journal.gardes++; },
    retirerGarde: () => {},
    montrer: (nom) => { journal.ordre.push('montrer:' + nom); }, poserLaPosition: () => {}, attendreUnNouveauToucher: () => {},
    $: (id) => ({ id }),
    Rendu: {
      rendreFeuilleChoixMultiple: (c, v) => { ctx.__multi = v; journal.feuilles.push('multi'); },
      rendreFeuilleEcartes: (c, v) => { ctx.__ecartes = v; journal.feuilles.push('ecartes'); },
      rendreQuestionnaire: (c, vue, actions) => { ctx.__q = vue; ctx.__actions = actions; journal.vuesQ.push(vue); }
    },
    ouvrirVoile: (noeud, apres) => { journal.voile++; ctx.voileOuvert = noeud; ctx.__apres = apres; },
    fermerVoile: () => { journal.ferme++; ctx.voileOuvert = null; const a = ctx.__apres; ctx.__apres = null; if (a) a(); },
    poserProfil: (champs) => { journal.poses.push(clone(champs)); Object.assign(ctx.profil, champs); return Promise.resolve(); },
    ecrireProfil: (champs) => { journal.ecrits.push(clone(champs)); Object.assign(ctx.profil, champs); journal.profilRendu++; return Promise.resolve(); },
    rendreProfilEcran: () => { journal.profilRendu++; journal.ordre.push('profil'); },
    afficherSaisie: () => { journal.saisie++; journal.ordre.push('saisie'); return Promise.resolve(); },
    ouvrirApercuProgramme: () => { journal.apercus++; journal.ordre.push('apercu'); return Promise.resolve(); },
    habitudesDuProgramme: () => o.habitudes || null,
    minutesDesIsolations: () => null, aDesRoutinesActivesConnu: () => true, gesteDInscription: () => {},
    plusTardQuestionnaire: () => {}, saisirDansQuestionnaire: () => {},
    ouvrirDureeDuQuestionnaire: () => {}, changerDepuisLeRecap: () => {}, terminerQuestionnaire: () => {},
    Date, Object, Array, Promise
  };
  vm.createContext(ctx);
  FONCTIONS.concat('construitDuNeuf', 'choisirDansQuestionnaire').forEach((f) => vm.runInContext(extraire(f), ctx));
  return { ctx, journal, appel: (code) => vm.runInContext(code, ctx) };
}

describe('les gestes : « Exercices écartés »', () => {
  test('la liste, dans l’ordre où on les a écartés, avec leur nom ; « Reprendre » en retire UN, la feuille reste ouverte', () => {
    const b = bac({ profil: { exercices_ecartes: ['squat_barre', 'tractions'] } });
    b.appel('ouvrirProgrammeProfil("ecartes")');
    expect(b.ctx.__ecartes.titre).toBe('Exercices écartés');
    expect(b.ctx.__ecartes.exercices.map((x) => x.nom)).toEqual(['Squat (Barre)', 'Tractions']);
    b.ctx.__ecartes.exercices[0].surReprendre();
    expect(b.journal.ecrits).toEqual([{ exercices_ecartes: ['tractions'] }]);
    expect(b.journal.ferme).toBe(0);
    expect(b.ctx.__ecartes.exercices.map((x) => x.nom)).toEqual(['Tractions']);      // la feuille est redessinée
  });

  test('⚠️ DISCRIMINANT — le dernier repris écrit le VIDE (`null`) et ferme la feuille (la ligne du Profil s’efface)', () => {
    const b = bac({ profil: { exercices_ecartes: ['tractions'] } });
    b.appel('ouvrirProgrammeProfil("ecartes")');
    b.ctx.__ecartes.exercices[0].surReprendre();
    expect(b.journal.ecrits).toEqual([{ exercices_ecartes: null }]);
    expect(b.journal.ferme).toBe(1);
    expect(Profil.lignesProgramme(b.ctx.profil, () => {}).map((l) => l.libelle)).toEqual(['Refaire mon programme', 'Zones raides']);
  });

  test('un slug qui n’est plus au catalogue se lit quand même (son nom de repli)', () => {
    const b = bac({ profil: { exercices_ecartes: ['exercice_retire'] } });
    b.appel('ouvrirProgrammeProfil("ecartes")');
    expect(b.ctx.__ecartes.exercices.length).toBe(1);
    expect(typeof b.ctx.__ecartes.exercices[0].nom).toBe('string');
    expect(b.ctx.__ecartes.exercices[0].nom.length).toBeGreaterThan(0);
  });
});

describe('les gestes : « Refaire mon programme »', () => {
  test('ouvre l’écran 8b SEUL : les jours déjà dits, rien d’écrit', () => {
    const b = bac({ profil: { seances_par_semaine: 5, objectif: 'force' } });
    b.appel('ouvrirProgrammeProfil("refaire")');
    const q = b.ctx.questionnaire;
    expect(q.refaire).toBe(true);
    expect(q.ecran).toBe('construit');
    expect(q.rep.seances).toBe(5);
    expect(q.rep.menager).toBeUndefined();
    expect(b.journal.poses).toEqual([]);
    const v = b.ctx.__q;
    expect(v.progression).toBeNull();
    expect(v.sansPlusTard).toBe(true);
    expect(v.bouton).toEqual({ libelle: 'Continuer', actif: true });         // 23/12/2026 : « Enchaîner des exercices ? » suit
    expect(b.journal.gardes).toBe(1);                                      // le retour d'Android recule
  });

  test('⚠️ 25/12/2026 — le but, l’ancienneté et le lieu jamais dits se demandent d’abord, sans « Passer » ; dits, plus jamais', () => {
    const b = bac({ profil: { objectif: null, anciennete: null, historique_declare: null, materiel: null } });
    b.appel('refaireMonProgramme()');
    expect(b.appel('ecransDuQuestionnaire()').slice(0, 4)).toEqual(['but', 'anciennete', 'salle', 'construit']);
    expect(b.ctx.__q.bouton.actif).toBe(false);
    b.ctx.__actions.surChoix('objectif', 'force'); b.ctx.continuerQuestionnaire();
    b.ctx.__actions.surChoix('depuis', '1_a_3_ans'); b.ctx.continuerQuestionnaire();
    b.ctx.__actions.surChoix('materiel', 'maison_minimal'); b.ctx.continuerQuestionnaire();
    expect(b.ctx.questionnaire.ecran).toBe('construit');
    expect(Object.assign({}, ...b.journal.poses)).toMatchObject({ objectif: 'force', anciennete: '1_a_3_ans', materiel: 'maison_minimal' });
  });

  test('les jours sans réponse : pré-cochés par le rythme des séances (arrondi, borné)', () => {
    const b = bac({ profil: { seances_par_semaine: null } });
    b.appel('refaireMonProgramme()');
    expect(b.ctx.questionnaire.rep.seances).toBe(3);                       // 3,4 → 3
  });

  test('« Voir mon programme » : écrit les jours (chemin du profil), ferme, Saisie, puis l’aperçu — dans cet ordre', async () => {
    const b = bac({ profil: { seances_par_semaine: 3, objectif: 'force' } });
    b.appel('refaireMonProgramme()');
    b.ctx.questionnaire.rep.seances = 5;
    b.ctx.questionnaire.rep.objectif = 'force';                            // un but sans cibles par muscle : pas de question sur le volume
    b.ctx.continuerQuestionnaire();
    expect(b.ctx.questionnaire.ecran).toBe('tractions');                     // « Combien de tractions ? », facultative
    b.ctx.continuerQuestionnaire();
    expect(b.ctx.questionnaire.ecran).toBe('supersets');
    expect(b.ctx.__q.bouton).toEqual({ libelle: 'Voir mon programme', actif: true });
    b.ctx.continuerQuestionnaire();                                          // sans réponse : rien ne s'écrit
    await new Promise((r) => setTimeout(r, 0));
    expect(b.journal.poses).toEqual([{ seances_par_semaine: 5 }, { cartes_semaine: { 'question:supersets': { vu: '2026-10-08' } } }]);   // 24/12/2026 — « Enchaîner ? » laissée sans réponse : vue, la carte de l’accueil ne la reposera pas
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.ordre.filter((x) => x === 'saisie' || x === 'apercu')).toEqual(['saisie', 'apercu']);
    expect(b.journal.apercus).toBe(1);
  });

  test('13/12/2026 — Muscle sans historique : les jours, puis « Comment veux-tu travailler tes muscles ? », puis l’aperçu ; le choix s’écrit', async () => {
    require('../../v2/js/construction-par-cibles.js');
    const b = bac({ profil: { seances_par_semaine: 3, objectif: 'muscle' } });
    b.appel('refaireMonProgramme()');
    const q = b.ctx.questionnaire;
    q.rep.objectif = 'muscle';
    b.ctx.continuerQuestionnaire();                                          // les jours : écrits (inchangés ici), puis la question
    expect(q.ecran).toBe('tractions');
    b.ctx.continuerQuestionnaire();
    expect(q.ecran).toBe('volume');
    expect(b.journal.apercus).toBe(0);
    expect(b.ctx.__q.bouton).toEqual({ libelle: 'Continuer', actif: true });
    q.rep.volume = 'charge';
    b.ctx.continuerQuestionnaire();
    expect(q.ecran).toBe('isolations');                                      // « Des exercices en plus ? », facultative
    b.ctx.continuerQuestionnaire();
    expect(q.ecran).toBe('supersets');
    q.rep.supersets = 'oui';
    b.ctx.continuerQuestionnaire();
    await new Promise((r) => setTimeout(r, 0));
    expect(b.journal.poses).toEqual([{ volume_programme: 'charge' }, { supersets: { choix: 'oui', refus: [] } }]);
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.apercus).toBe(1);
  });

  test('PRG-8 — avec des séances, le volume et les exercices en plus se demandent quand on construit du neuf, pas sinon', () => {
    require('../../v2/js/construction-par-cibles.js');
    const ecransPour = (seances) => {
      const b = bac({ profil: { seances_par_semaine: 3, objectif: 'muscle' }, habitudes: { deduit: [{}, {}] } });
      b.appel('refaireMonProgramme()');
      Object.assign(b.ctx.questionnaire.rep, { objectif: 'muscle', seances });
      return b.appel('ecransDuQuestionnaire()');
    };
    expect(ecransPour(5)).toEqual(['construit', 'tractions', 'volume', 'isolations', 'supersets']);
    expect(ecransPour(2)).toEqual(['construit', 'tractions', 'supersets']);
  });

  test('13/12/2026 — « Retour » depuis la question ramène aux jours, sans rien écrire', () => {
    require('../../v2/js/construction-par-cibles.js');
    const b = bac({ profil: { seances_par_semaine: 3, objectif: 'muscle' } });
    b.appel('refaireMonProgramme()');
    b.ctx.questionnaire.rep.objectif = 'muscle';
    b.ctx.continuerQuestionnaire();
    b.ctx.reculerQuestionnaire();
    expect(b.ctx.questionnaire.ecran).toBe('construit');
    expect(b.journal.poses).toEqual([]);
  });

  test('inchangé : rien à écrire, l’aperçu s’ouvre quand même', async () => {
    const b = bac({ profil: { seances_par_semaine: 4, objectif: 'force' } });   // Force : aucune question de volume (sans objectif = Muscle depuis le 13/12)
    b.appel('refaireMonProgramme()');
    b.ctx.continuerQuestionnaire();
    b.ctx.continuerQuestionnaire();                                          // « Combien de tractions ? », sans réponse
    b.ctx.continuerQuestionnaire();                                          // « Enchaîner des exercices ? », sans réponse
    await new Promise((r) => setTimeout(r, 0));
    expect(b.journal.poses).toEqual([{ cartes_semaine: { 'question:supersets': { vu: '2026-10-08' } } }]);   // aucune réponse écrite : seulement « cette question a été vue »
    expect(b.journal.apercus).toBe(1);
  });

  test('⚠️ DISCRIMINANT — « Retour » ramène au Profil SANS rien écrire ni ouvrir d’aperçu', () => {
    const b = bac({ profil: { seances_par_semaine: 4 } });
    b.appel('refaireMonProgramme()');
    b.ctx.questionnaire.rep.seances = 6;
    b.ctx.reculerQuestionnaire();
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.poses).toEqual([]);
    expect(b.journal.apercus).toBe(0);
    expect(b.journal.ordre[b.journal.ordre.length - 1]).toBe('profil');
  });

  test('sans jours valides, « Voir mon programme » n’écrit rien', () => {
    const b = bac({ profil: { seances_par_semaine: null }, faits: { seances: 0, depuis: null, rythme: null, dureeMin: null, maximums: [], autres: [] } });
    b.appel('refaireMonProgramme()');
    expect(b.ctx.questionnaire.rep.seances).toBeNull();
    b.ctx.continuerQuestionnaire();
    expect(b.journal.poses).toEqual([]);
    expect(b.ctx.questionnaire).not.toBeNull();
  });

  test('pas pendant une séance ni quand un voile est ouvert', () => {
    const a = bac();
    a.ctx.seance = { id: 'x' };
    a.appel('refaireMonProgramme()');
    expect(a.ctx.questionnaire).toBeNull();
    const b = bac();
    b.ctx.voileOuvert = {};
    b.appel('refaireMonProgramme()');
    expect(b.ctx.questionnaire).toBeNull();
  });
});
