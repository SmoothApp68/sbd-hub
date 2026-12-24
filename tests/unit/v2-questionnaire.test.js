/** @jest-environment node */
//
// 60-2a — LE QUESTIONNAIRE DU COACH, ses RÈGLES (QUESTIONNAIRE-COACH-V2 §2, §3).
//
// Trois couches, toutes pures :
//   · `Profil.doitOuvrirQuestionnaire` — QUAND il s'ouvre ;
//   · `Profil.preparerChamps` — QUELLES colonnes une réponse écrit (la fonction
//     que le Profil appelle aussi) ;
//   · `THQuestionnaire` — QUELS écrans, QUAND « Continuer » s'allume, ce que
//     chaque écran écrit, ses textes.
//
// ⚠️ CHAQUE RÈGLE A SON TÉMOIN OU SON DISCRIMINANT : un test « la pesée n'est
// pas écrite si elle n'a pas changé » ne prouve rien tant qu'un test voisin ne
// prouve pas qu'elle l'est quand elle change.

process.env.TZ = 'Europe/Paris';

const Modele = require('../../v2/js/modele.js');
const Semaine = require('../../v2/js/semaine.js');
const Periode = require('../../v2/js/periode.js');
const Poids = require('../../v2/js/poids.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
require('../../v2/js/moteur.js');            // 190 — le pas de la barre (`Moteur.pasDeLaBarre`) : la charge de départ le lit
const Q = require('../../v2/js/questionnaire.js');
const FIXTURE = require('./fixtures/cas-51-1-peu-de-temps.json');

const MAINTENANT = new Date(2026, 9, 7, 10, 30);          // 7 octobre 2026, heure locale
const ISO = MAINTENANT.toISOString();

describe('60-2a — QUAND le questionnaire s’ouvre (la ligne de profil est connue)', () => {
  test('profil inconnu : faux — on n’ouvre rien sur une supposition', () => {
    expect(Profil.doitOuvrirQuestionnaire(null, false)).toBe(false);
    expect(Profil.doitOuvrirQuestionnaire(undefined, false)).toBe(false);
  });

  test('DISCRIMINANT — une ligne SANS la colonne (cache d’avant, ligne partielle hors ligne) : faux ; `null` : vrai', () => {
    expect(Profil.doitOuvrirQuestionnaire({ username: 'x', onboarding_completed: true }, false)).toBe(false);
    expect(Profil.doitOuvrirQuestionnaire({ username: 'x', questionnaire_fait_le: null }, false)).toBe(true);
  });

  test('rempli : faux ; déjà ouvert sur cet appareil : faux', () => {
    expect(Profil.doitOuvrirQuestionnaire({ questionnaire_fait_le: '2026-10-07T08:00:00.000Z' }, false)).toBe(false);
    expect(Profil.doitOuvrirQuestionnaire({ questionnaire_fait_le: null }, true)).toBe(false);
  });

  test('`onboarding_completed` n’est PLUS lu : vrai ou faux, seul compte `questionnaire_fait_le`', () => {
    expect(Profil.doitOuvrirQuestionnaire({ onboarding_completed: false, questionnaire_fait_le: '2026-10-07T08:00:00Z' }, false)).toBe(false);
    expect(Profil.doitOuvrirQuestionnaire({ onboarding_completed: true, questionnaire_fait_le: null }, false)).toBe(true);
  });
});

describe('60-2a — les LISTES sont celles de la base (relevées par Claude.ai le 07/10)', () => {
  test('objectif, temps, historique : les clés des CHECK de v2_065', () => {
    expect(Profil.OBJECTIFS.map((o) => o.cle)).toEqual(['force', 'muscle', 'les_deux', 'forme', 'calisthenie']);
    expect(Profil.TEMPS_REPONSES.map((o) => o.cle)).toEqual(['max', 'marge', 'moins', 'varie']);
    expect(Profil.HISTORIQUES.map((o) => o.cle)).toEqual(['import', 'non_note', 'debutant']);
  });

  test('un libellé par valeur : ceux du questionnaire sont ceux du Profil', () => {
    expect(Profil.OBJECTIFS.map((o) => o.libelle)).toEqual(['Force', 'Muscle', 'Force et muscle', 'Forme et santé', 'Calisthénie']);
    expect(Profil.HISTORIQUES.map((o) => o.libelle)).toEqual([
      'Oui, dans une autre app', 'Oui, mais je ne l’ai pas noté', 'Non, je débute']);
  });

  test('les cinq exercices prioritaires sont des slugs réels (la fixture tirée de la base les porte)', () => {
    const texte = JSON.stringify(FIXTURE);
    Profil.EXERCICES_PRIORITAIRES.forEach((x) => {
      expect(texte).toContain('"slug":"' + x.cle + '"');
    });
    expect(Profil.EXERCICES_PRIORITAIRES.map((x) => x.libelle)).toEqual(
      ['Squat', 'Couché', 'Soulevé', 'Militaire', 'Tractions']);
  });

  test('les six muscles sont les ZONES de semaine.js, dans l’ordre du radar de periode.js', () => {
    const m = Profil.musclesPrioritaires();
    expect(m.map((x) => x.cle)).toEqual(Periode.ORDRE);
    expect(m.map((x) => x.cle).sort()).toEqual(Semaine.ZONES.map((z) => z.cle).sort());
    m.forEach((x) => expect(x.libelle).toBe(Semaine.ZONES.filter((z) => z.cle === x.cle)[0].libelle));
  });

  test('la liste blanche porte les 7 colonnes écrites, `programme_choix` depuis 60-3, les 4 du programme construit depuis 60-4… et PAS les autres', () => {
    ['objectif', 'objectif_depuis', 'priorites', 'temps_reponse', 'historique_declare',
      'phase_confirmee_le', 'questionnaire_fait_le', 'programme_choix'].forEach((c) => expect(Profil.CHAMPS_ECRITS).toContain(c));
    ['exercices_ecartes', 'programme_construit_dossier', 'programme_construit_le', 'carte_cycles_le']
      .forEach((c) => expect(Profil.CHAMPS_ECRITS).toContain(c));
    ['zones_a_menager', 'zone_force_reponse', 'zone_force_reponse_le', 'is_admin', 'tier']
      .forEach((c) => expect(Profil.CHAMPS_ECRITS).not.toContain(c));
    expect(Profil.champsEcrits({ objectif: 'force', is_admin: true, zone_force_reponse: 'x', zones_a_menager: ['dos'] }))
      .toEqual({ objectif: 'force' });
  });
});

describe('60-2a — la préparation des champs (une fois, pour le questionnaire et le Profil)', () => {
  const prep = (profil, entrees) => Profil.preparerChamps(profil, entrees, MAINTENANT);

  test('rien qui n’ait changé n’est écrit ; une réponse vide ne vide rien', () => {
    const p = { objectif: 'force', sexe: 'homme', materiel: 'salle_complete', taille_cm: 182 };
    expect(prep(p, { objectif: 'force', sexe: 'homme', materiel: 'salle_complete', taille_cm: 182 })).toEqual({});
    expect(prep(p, { objectif: null, sexe: '', materiel: undefined, taille_cm: null })).toEqual({});
    expect(prep({}, {})).toEqual({});
  });

  test('une valeur hors liste ou hors bornes ne part pas (un 23514 retenterait le profil ENTIER sans fin)', () => {
    expect(prep({}, { objectif: 'gagner', temps_reponse: 'toujours', historique_declare: 'peut-etre',
      materiel: 'garage', taille_cm: 99, seances_par_semaine: 15, duree_seance_min: 9, date_naissance: '2099-01-01' })).toEqual({});
  });

  describe('l’objectif', () => {
    test('témoin : un objectif qui change écrit `objectif` ET `objectif_depuis`', () => {
      expect(prep({ objectif: 'force' }, { objectif: 'muscle' })).toEqual({ objectif: 'muscle', objectif_depuis: ISO });
      expect(prep({}, { objectif: 'les_deux' })).toEqual({ objectif: 'les_deux', objectif_depuis: ISO });
    });
    test('DISCRIMINANT : le même objectif ne réécrit rien — `objectif_depuis` garde sa date', () => {
      expect(prep({ objectif: 'force', objectif_depuis: '2026-09-01T00:00:00Z' }, { objectif: 'force' })).toEqual({});
    });
  });

  describe('la phase', () => {
    test('une phase qui change écrit `phase`, `phase_depuis` ET `phase_confirmee_le`', () => {
      expect(prep({ phase: 'seche', phase_depuis: '2026-09-01T00:00:00Z' }, { phase: 'prise_de_masse' }))
        .toEqual({ phase: 'prise_de_masse', phase_depuis: ISO, phase_confirmee_le: ISO });
    });
    test('DISCRIMINANT : la même phase ne touche PAS `phase_depuis`, mais `phase_confirmee_le` est TOUJOURS posée', () => {
      expect(prep({ phase: 'seche', phase_depuis: '2026-09-01T00:00:00Z' }, { phase: 'seche' }))
        .toEqual({ phase_confirmee_le: ISO });
    });
    test('⚠️ DISCRIMINANT (60-2c) — « Je ne sais pas » écrit le VIDE, jamais `maintien` : la clé `inconnue` ne part jamais', () => {
      const c = prep({ phase: 'seche', phase_depuis: '2026-09-01T00:00:00Z' }, { phase: 'inconnue' });
      // La phase EFFECTIVE change (sèche → maintien par défaut) : elle se date.
      expect(c).toEqual({ phase: null, phase_depuis: ISO, phase_confirmee_le: ISO });
      expect(c.phase).toBeNull();
      expect(JSON.stringify(c)).not.toContain('inconnue');
      expect(JSON.stringify(c)).not.toContain('maintien');
    });
    test('« Je ne sais pas » sur une phase déjà vide : seule la confirmation s’écrit (la base est déjà NULL)', () => {
      expect(prep({}, { phase: 'inconnue' })).toEqual({ phase_confirmee_le: ISO });
      expect(prep({ phase: null }, { phase: 'inconnue' })).toEqual({ phase_confirmee_le: ISO });
      expect(prep({ phase: '' }, { phase: 'inconnue' })).toEqual({ phase_confirmee_le: ISO });
    });
    test('« Je ne sais pas » sur un « maintien » DÉCLARÉ : le vide s’écrit, la phase effective ne change pas (pas de `phase_depuis`)', () => {
      expect(prep({ phase: 'maintien', phase_depuis: '2026-09-01T00:00:00Z' }, { phase: 'inconnue' }))
        .toEqual({ phase: null, phase_confirmee_le: ISO });
    });
    test('un vide valait déjà maintien : répondre maintien écrit la phase mais ne date pas un changement', () => {
      expect(prep({ phase: null }, { phase: 'maintien' })).toEqual({ phase: 'maintien', phase_confirmee_le: ISO });
    });
    test('une réponse vide (`null`) en ENTRÉE ne vide rien ; seule la clé `inconnue` est « Je ne sais pas »', () => {
      expect(prep({ phase: 'seche' }, { phase: null })).toEqual({});
      expect(prep({ phase: 'seche' }, { phase: '' })).toEqual({});
    });
  });

  describe('la date de naissance', () => {
    test('une date nouvelle s’écrit COMPLÈTE, jamais un jour inventé', () => {
      expect(prep({}, { date_naissance: '1997-10-28' })).toEqual({ date_naissance: '1997-10-28' });
      expect(prep({ date_naissance: '1990-05-12' }, { date_naissance: '1997-10-28' })).toEqual({ date_naissance: '1997-10-28' });
    });
    test('DISCRIMINANT : la même date n’écrit rien (aurel_br : 1997-10-28)', () => {
      expect(prep({ date_naissance: '1997-10-28' }, { date_naissance: '1997-10-28' })).toEqual({});
    });
    test('une date absurde ne part pas, une année seule non plus (plus de 1er janvier fabriqué)', () => {
      expect(prep({}, { date_naissance: '1850-01-01' })).toEqual({});
      expect(prep({}, { date_naissance: '2099-01-01' })).toEqual({});
      expect(prep({}, { date_naissance: '1997' })).toEqual({});
      expect(prep({}, { annee_naissance: 1997 })).toEqual({});
    });
  });

  describe('les priorités', () => {
    test('deux au plus, connues, sans doublon, dans l’ordre choisi', () => {
      expect(prep({}, { priorites: ['squat_barre', 'dos', 'squat_barre', 'quadriceps', 'bras', 'inconnu'] }))
        .toEqual({ priorites: ['squat_barre', 'dos'] });
    });
    test('trois déjà enregistrées, rien de changé : rien ne s’écrit (on ne coupe pas la troisième)', () => {
      const trois = ['squat_barre', 'dos', 'quadriceps'];
      expect(prep({ priorites: trois }, { priorites: trois.slice() })).toEqual({});
      expect(prep({ priorites: trois }, { priorites: ['squat_barre', 'dos'] })).toEqual({ priorites: ['squat_barre', 'dos'] });
    });
    test('« Pas de priorité » est `[]` — une RÉPONSE, qui s’écrit ; null n’est pas une réponse', () => {
      expect(prep({}, { priorites: [] })).toEqual({ priorites: [] });
      expect(prep({ priorites: null }, { priorites: [] })).toEqual({ priorites: [] });
      expect(prep({}, { priorites: null })).toEqual({});
      expect(prep({}, { priorites: undefined })).toEqual({});
    });
    test('la même liste ne réécrit rien', () => {
      expect(prep({ priorites: ['squat_barre', 'dos'] }, { priorites: ['squat_barre', 'dos'] })).toEqual({});
      expect(prep({ priorites: [] }, { priorites: [] })).toEqual({});
    });
  });

  test('la durée de séance : écrite seulement si elle a changé', () => {
    expect(prep({ duree_seance_min: 90 }, { duree_seance_min: 90 })).toEqual({});
    expect(prep({ duree_seance_min: 90 }, { duree_seance_min: 60 })).toEqual({ duree_seance_min: 60 });
    expect(prep({}, { duree_seance_min: 120 })).toEqual({ duree_seance_min: 120 });
  });

  test('`fait` pose `questionnaire_fait_le`, et seulement lui', () => {
    expect(prep({}, { fait: true })).toEqual({ questionnaire_fait_le: ISO });
    expect(prep({}, { fait: false })).toEqual({});
  });

  test('l’horloge est passée : deux appels à la même heure rendent les mêmes dates', () => {
    expect(prep({}, { objectif: 'force' }).objectif_depuis).toBe(prep({}, { objectif: 'force' }).objectif_depuis);
  });
});

describe('60-2a — la pesée à écrire (écran « Toi »)', () => {
  const LIGNES = [{ id: 'a', date: '2026-09-01', poids_kg: 97.5, source: 'import_hevy' },
                  { id: 'b', date: '2026-09-20', poids_kg: 98, source: 'manuel' }];

  test('un poids qui diffère de la dernière pesée s’écrit, au jour de la personne', () => {
    expect(Poids.peseeAEcrire(LIGNES, 98.4, '2026-10-07')).toEqual({ date: '2026-10-07', poids_kg: 98.4 });
  });
  test('DISCRIMINANT : le même poids que la dernière pesée n’écrit RIEN — confirmer n’est pas se peser', () => {
    expect(Poids.peseeAEcrire(LIGNES, 98, '2026-10-07')).toBeNull();
    expect(Poids.peseeAEcrire(LIGNES, 98.04, '2026-10-07')).toBeNull();   // même dixième
  });
  test('sans aucune pesée, un poids valide s’écrit', () => {
    expect(Poids.peseeAEcrire([], 84, '2026-10-07')).toEqual({ date: '2026-10-07', poids_kg: 84 });
    expect(Poids.peseeAEcrire(null, 84, '2026-10-07')).toEqual({ date: '2026-10-07', poids_kg: 84 });
  });
  test('la dernière pesée est la plus RÉCENTE par date, pas la dernière de la liste', () => {
    const desordre = [LIGNES[1], LIGNES[0]];
    expect(Poids.peseeAEcrire(desordre, 98, '2026-10-07')).toBeNull();
    expect(Poids.peseeAEcrire(desordre, 97.5, '2026-10-07')).not.toBeNull();
  });
  test('les bornes de la base : 20 < p < 400, au dixième', () => {
    expect(Poids.poidsValide(20)).toBeNull();
    expect(Poids.poidsValide(20.1)).toBe(20.1);
    expect(Poids.poidsValide(399.9)).toBe(399.9);
    expect(Poids.poidsValide(400)).toBeNull();
    expect(Poids.poidsValide('abc')).toBeNull();
    expect(Poids.poidsValide(null)).toBeNull();
    expect(Poids.poidsValide(84.46)).toBe(84.5);
  });
  test('rien ne part sans poids valide ni sans jour lisible', () => {
    expect(Poids.peseeAEcrire(LIGNES, null, '2026-10-07')).toBeNull();
    expect(Poids.peseeAEcrire(LIGNES, 99, 'demain')).toBeNull();
    expect(Poids.peseeAEcrire(LIGNES, 12, '2026-10-07')).toBeNull();
  });

  describe('la synchronisation n’efface pas une pesée en attente', () => {
    const serveur = [{ id: 'u1', date: '2026-10-05', poids_kg: 98 }, { id: 'u2', date: '2026-10-07', poids_kg: 97 }];
    const locales = [{ id: 'pesee-2026-10-07', date: '2026-10-07', poids_kg: 98.4, source: 'app' }, serveur[0]];
    test('témoin : sans attente, la liste du serveur fait foi', () => {
      expect(Poids.fondreEnAttente(serveur, locales, {})).toEqual(serveur);
    });
    test('DISCRIMINANT : une pesée en attente est gardée et REMPLACE celle du serveur pour le même jour', () => {
      const r = Poids.fondreEnAttente(serveur, locales, { 'pesee-2026-10-07': true });
      expect(r.map((x) => x.id).sort()).toEqual(['pesee-2026-10-07', 'u1']);
      expect(r.filter((x) => x.date === '2026-10-07')).toHaveLength(1);
      expect(r.filter((x) => x.date === '2026-10-07')[0].poids_kg).toBe(98.4);
    });
    test('une pesée locale qui n’attend plus n’est pas réinjectée (le serveur la connaît)', () => {
      expect(Poids.fondreEnAttente(serveur, locales, { autre: true })).toEqual(serveur);
    });
  });
});

describe('60-2a — les ÉCRANS visibles, dans l’ordre', () => {
  const ids = (ctx) => Q.ecransVisibles(ctx);

  test('avec des séances en base : 3a (« Ce que je sais »), jamais 3b', () => {
    expect(ids({ aDesSeances: true, historique: 'import' })).toEqual(
      ['anciennete', 'sait', 'toi', 'but', 'salle', 'raides', 'priorites', 'temps', 'coach', 'recap']);
    expect(ids({ aDesSeances: true, historique: null })).toContain('sait');
    expect(ids({ aDesSeances: true, historique: 'non_note' })).toContain('sait');
  });
  test('sans séance : jamais 3a (187 : la question des jours et de la durée a quitté l’écran 3b)', () => {
    expect(ids({ aDesSeances: false, historique: 'debutant' })).toEqual(
      ['anciennete', 'toi', 'but', 'salle', 'raides', 'priorites', 'temps', 'coach', 'recap']);
    expect(ids({ aDesSeances: false, historique: 'import' })).not.toContain('sait');
    expect(ids({ aDesSeances: false, historique: 'import' })).not.toContain('sans_historique');
  });
  test('DISCRIMINANT : des séances MAIS « je commence » : pas 3a', () => {
    expect(ids({ aDesSeances: true, historique: 'debutant' })).not.toContain('sait');
  });
  test('187 (A5) — « Une série récente ? » : un an ou plus ET aucune séance en base, sinon jamais', () => {
    ['1_a_3_ans', '3_a_5_ans', 'plus_5_ans'].forEach((depuis) => {
      expect(ids({ aDesSeances: false, historique: 'non_note', depuis })).toContain('recente');
      // DISCRIMINANT — des séances en base : le coach a déjà de quoi proposer.
      expect(ids({ aDesSeances: true, historique: 'import', depuis })).not.toContain('recente');
    });
    ['commence', 'moins_1_an', null, undefined].forEach((depuis) => {
      expect(ids({ aDesSeances: false, historique: 'non_note', depuis })).not.toContain('recente');
    });
    expect(ids({ aDesSeances: false, historique: 'non_note', depuis: '1_a_3_ans' })).toEqual(
      ['anciennete', 'toi', 'but', 'salle', 'raides', 'recente', 'priorites', 'temps', 'coach', 'recap']);
  });
  test('60-3 — l’écran 8 (« Ton programme ») seulement quand on SAIT qu’il n’y a aucune routine', () => {
    expect(Q.ECRANS.join(',')).toMatch(/temps,programme,construit,tractions,volume,isolations,supersets,coach/);
    // Les routines pas encore lues (hors ligne) : l'écran n'existe pas.
    expect(ids({ aDesSeances: true, historique: 'import' })).toHaveLength(10);
    expect(ids({ aDesSeances: true, historique: 'import', aDesRoutines: null })).not.toContain('programme');
    // ⚠️ DISCRIMINANT — une routine, et l'écran n'existe pas.
    expect(ids({ aDesSeances: true, historique: 'import', aDesRoutines: true })).not.toContain('programme');
    // 15/12/2026 (voie tôt) : avec des séances et sans routine, le chemin du programme suit « Ce que je sais ».
    expect(ids({ aDesSeances: true, historique: 'import', aDesRoutines: false })).toEqual(
      ['anciennete', 'sait', 'programme', 'toi', 'but', 'salle', 'raides', 'priorites', 'temps', 'coach', 'recap']);
    // La barre le compte quand il est là, et seulement alors.
    const v = ids({ aDesSeances: true, historique: 'import', aDesRoutines: false });
    expect(Q.progression(v, 'recap')).toEqual({ rang: 10, total: 11, pourcent: 100 });
    expect(Q.ecranSuivant(v, 'sait')).toBe('programme');
    expect(Q.ecranSuivant(v, 'programme')).toBe('toi');
    expect(Q.ecranPrecedent(v, 'coach')).toBe('temps');
  });
  test('⚠️ 60-4 — les TROIS cas de QUESTIONNAIRE §3 : une routine · aucune routine et aucune séance · aucune routine et des séances', () => {
    const programme = (ctx) => ids(ctx).indexOf('programme') >= 0;
    // (1) une routine : l'écran n'existe pas, séances ou non.
    expect(programme({ aDesSeances: true, historique: 'import', aDesRoutines: true })).toBe(false);
    expect(programme({ aDesSeances: false, historique: 'debutant', aDesRoutines: true })).toBe(false);
    // (2) aucune routine ET aucune séance : l'écran EXISTE (60-4) — « Construis-le-moi » lui donne deux choix,
    // « Garder ce que je fais » n'y est pas (voir l'écran) ; la barre le compte.
    expect(programme({ aDesSeances: false, historique: 'debutant', aDesRoutines: false })).toBe(true);
    expect(programme({ aDesSeances: false, historique: 'import', aDesRoutines: false })).toBe(true);
    expect(programme({ aDesSeances: false, historique: null, aDesRoutines: false })).toBe(true);
    // (3) aucune routine ET des séances : l'écran existe, comme avant.
    expect(programme({ aDesSeances: true, historique: 'import', aDesRoutines: false })).toBe(true);
    expect(programme({ aDesSeances: true, historique: 'debutant', aDesRoutines: false })).toBe(true);
    const sans = ids({ aDesSeances: false, historique: 'import', aDesRoutines: false });
    expect(sans).toEqual(['anciennete', 'toi', 'but', 'salle', 'raides', 'priorites', 'temps', 'programme', 'coach', 'recap']);
    expect(Q.progression(sans, 'recap')).toEqual({ rang: 9, total: 10, pourcent: 100 });
    expect(Q.ecranSuivant(sans, 'temps')).toBe('programme');
    // Les routines pas encore lues (hors ligne) : l'écran n'existe toujours pas.
    expect(programme({ aDesSeances: false, historique: 'import', aDesRoutines: null })).toBe(false);
  });
  test('15/12/2026 — l’écran 8b n’est plus du parcours complet (les jours sont sur l’écran du temps) ; « Garder ce que je fais » saute les priorités', () => {
    const base = { aDesSeances: true, historique: 'import', aDesRoutines: false };
    ['deduit', 'moi', 'construis', null, undefined].forEach((programme) => {
      expect(ids(Object.assign({ programme }, base))).not.toContain('construit');
    });
    // DISCRIMINANT — seule la voie « Garder » retire les priorités ; la salle reste (d'autres écrans la lisent).
    expect(ids(Object.assign({ programme: 'deduit' }, base))).toEqual(['anciennete', 'sait', 'programme', 'toi', 'but', 'salle', 'raides', 'temps', 'coach', 'recap']);
    ['moi', 'construis'].forEach((programme) => expect(ids(Object.assign({ programme }, base))).toContain('priorites'));
    // Sans séance, ou avec une routine : « Garder » n'existe pas, les priorités restent et le programme garde sa place d'avant.
    const sans = ids({ aDesSeances: false, historique: 'import', aDesRoutines: false, programme: 'deduit' });
    expect(sans).toContain('priorites');
    expect(sans.indexOf('programme')).toBeGreaterThan(sans.indexOf('temps'));
    expect(ids(Object.assign({}, base, { programme: 'deduit', aDesRoutines: true }))).toContain('priorites');
    // Le parcours court ne change pas.
    expect(Q.voieTot({ aDesSeances: true, historique: 'import', aDesRoutines: false })).toBe(true);
    expect(Q.voieTot({ aDesSeances: true, historique: 'debutant', aDesRoutines: false })).toBe(false);
    expect(Q.voieTot({ aDesSeances: true, historique: 'import', aDesRoutines: null })).toBe(false);
  });
  test('la barre compte les écrans visibles : 0 % au premier, 100 % au dernier', () => {
    const v = ids({ aDesSeances: true, historique: 'import' });
    expect(Q.progression(v, 'anciennete')).toEqual({ rang: 0, total: 10, pourcent: 0 });
    expect(Q.progression(v, 'recap')).toEqual({ rang: 9, total: 10, pourcent: 100 });
    expect(Q.ecranSuivant(v, 'anciennete')).toBe('sait');
    expect(Q.ecranPrecedent(v, 'salle')).toBe('but');
    expect(Q.ecranSuivant(v, 'recap')).toBeNull();
    expect(Q.ecranPrecedent(v, 'anciennete')).toBeNull();
  });
});

describe('60-2a — « Continuer » : obligatoire aux écrans 2, 5 et 9, actif ailleurs', () => {
  test('2 (historique), 5 (objectif ET phase), 9 (coach)', () => {
    expect(Q.ecranPret('anciennete', {})).toBe(false);
    expect(Q.ecranPret('anciennete', { depuis: 'commence' })).toBe(true);
    // 187 — une fourchette d'ancienneté demande aussi si les séances sont notées quelque part.
    expect(Q.ecranPret('anciennete', { depuis: '1_a_3_ans' })).toBe(false);
    expect(Q.ecranPret('anciennete', { depuis: '1_a_3_ans', notees: 'non' })).toBe(true);
    expect(Q.ecranPret('but', { objectif: 'force' })).toBe(false);
    expect(Q.ecranPret('but', { phase: 'seche' })).toBe(false);
    expect(Q.ecranPret('but', { objectif: 'force', phase: 'seche' })).toBe(true);
    expect(Q.ecranPret('coach', {})).toBe(false);
    expect(Q.ecranPret('coach', { coach: 'carnet' })).toBe(true);
  });
  test('tous les autres : actif sans réponse (priorités et temps comprises)', () => {
    ['sait', 'salle', 'raides', 'recente', 'toi', 'priorites', 'recap'].forEach((id) => {
      expect(Q.ecranPret(id, {})).toBe(true);
    });
    // 15/12/2026 : l'écran du temps porte les jours (sauf « Garder ce que je fais ») : « Continuer » les attend.
    expect(Q.ecranPret('temps', {})).toBe(false);
    expect(Q.ecranPret('temps', { seances: 4 })).toBe(true);
    expect(Q.ecranPret('temps', { programme: 'deduit' })).toBe(true);
  });
});

describe('60-2a — ce que chaque écran ÉCRIT', () => {
  const ecrit = (id, rep, profil, ctx) => Q.champsDeLEcran(id, rep, profil || {}, Object.assign(
    { pesees: [], jour: '2026-10-07', maintenant: MAINTENANT }, ctx || {}));

  // 187 (A1) — UNE question : « Tu t'entraînes depuis combien de temps ? », et « Tes séances sont notées quelque part ? ».
  const choisi = (rep, cle, v) => Q.appliquerChoix(rep, cle, v);
  test('2 → anciennete ET historique_declare ; 3a, 1 → rien', () => {
    expect(ecrit('anciennete', choisi(choisi({}, 'depuis', '1_a_3_ans'), 'notees', 'import')))
      .toEqual({ champs: { anciennete: '1_a_3_ans', historique_declare: 'import' }, pesee: null });
    expect(ecrit('anciennete', choisi(choisi({}, 'depuis', 'plus_5_ans'), 'notees', 'non')).champs)
      .toEqual({ anciennete: 'plus_5_ans', historique_declare: 'non_note' });
    expect(ecrit('sait', {}).champs).toEqual({});
  });
  test('⚠️ 187 (A1) — « Je commence » écrit anciennete = moins_1_an ET historique_declare = debutant (les lecteurs restent d’accord)', () => {
    expect(ecrit('anciennete', choisi({}, 'depuis', 'commence')).champs)
      .toEqual({ anciennete: 'moins_1_an', historique_declare: 'debutant' });
    // DISCRIMINANT — « Moins d'un an » écrit la même ancienneté, mais PAS « débutant » : on a déjà commencé.
    expect(ecrit('anciennete', choisi(choisi({}, 'depuis', 'moins_1_an'), 'notees', 'non')).champs)
      .toEqual({ anciennete: 'moins_1_an', historique_declare: 'non_note' });
    // Revenir de « Je commence » à une fourchette réécrit l'historique déclaré.
    const apres = choisi(choisi(choisi({}, 'depuis', 'commence'), 'depuis', '3_a_5_ans'), 'notees', 'non');
    expect(ecrit('anciennete', apres, { anciennete: 'moins_1_an', historique_declare: 'debutant' }).champs)
      .toEqual({ anciennete: '3_a_5_ans', historique_declare: 'non_note' });
  });
  test('187 (A3) / 245 (D-H3) — « Où tu t’entraînes ? » → matériel ; « Ajuster Ma salle » n’écrit plus les haltères', () => {
    expect(ecrit('salle', { materiel: 'salle_basique' }).champs).toEqual({ materiel: 'salle_basique' });
    // Des haltères déjà en base ne sont ni effacés ni réécrits ; une réponse `halteresMax` est ignorée.
    const avec = { ma_salle: { barres_ez: [10], barres_droites: [15], halteres: { max: 40, pas: 2 } } };
    expect(ecrit('salle', { halteresMax: 30, halteresPas: 2.5 }, avec).champs).toEqual({});
    expect(ecrit('salle', { materiel: 'salle_basique', halteresMax: 40, halteresPas: 2 }).champs).toEqual({ materiel: 'salle_basique' });
  });
  test('187 (A5) — « Une série récente ? » n’écrit rien en base (la charge de départ part avec les routines)', () => {
    expect(ecrit('recente', { rec_sq_kg: 100, rec_sq_reps: 6 })).toEqual({ champs: {}, pesee: null });
  });
  test('4 → sexe, date de naissance, taille ET la pesée, à part', () => {
    const r = ecrit('toi', { sexe: 'homme', naissance: '1997-10-28', taille: 182, poids: 98.4 }, {}, { pesees: [{ date: '2026-09-20', poids_kg: 98 }] });
    expect(r.champs).toEqual({ sexe: 'homme', date_naissance: '1997-10-28', taille_cm: 182 });
    expect(r.pesee).toEqual({ date: '2026-10-07', poids_kg: 98.4 });
  });
  test('4 : le poids inchangé n’écrit pas de pesée, la date inchangée n’écrit rien', () => {
    const r = ecrit('toi', { naissance: '1997-10-28', taille: 182, poids: 98 }, { date_naissance: '1997-10-28', taille_cm: 182 },
      { pesees: [{ date: '2026-09-20', poids_kg: 98 }] });
    expect(r).toEqual({ champs: {}, pesee: null });
  });
  test('5 → objectif (+ date) et phase (+ dates)', () => {
    expect(ecrit('but', { objectif: 'force', phase: 'seche' }).champs).toEqual({
      objectif: 'force', objectif_depuis: ISO, phase: 'seche', phase_depuis: ISO, phase_confirmee_le: ISO });
  });
  test('⚠️ DISCRIMINANT (60-2c) — 5 → « Je ne sais pas » : la phase écrite est le VIDE, jamais `maintien`', () => {
    const champs = ecrit('but', { objectif: 'force', phase: 'inconnue' }, { phase: 'seche' }).champs;
    expect(champs).toEqual({ objectif: 'force', objectif_depuis: ISO, phase: null, phase_depuis: ISO, phase_confirmee_le: ISO });
    expect(champs.phase).toBeNull();
    // Sur un profil neuf, seule la confirmation part pour la phase.
    expect(ecrit('but', { objectif: 'force', phase: 'inconnue' }).champs).toEqual({
      objectif: 'force', objectif_depuis: ISO, phase_confirmee_le: ISO });
  });
  test('6 → priorités ; « Pas de priorité » → []', () => {
    expect(ecrit('priorites', { priorites: ['squat_barre'] }).champs).toEqual({ priorites: ['squat_barre'] });
    expect(ecrit('priorites', { priorites: [] }).champs).toEqual({ priorites: [] });
    expect(ecrit('priorites', { priorites: null }).champs).toEqual({});
  });
  test('7 → temps ; la durée SEULEMENT si la personne l’a changée (la médiane montrée n’est pas une réponse)', () => {
    expect(ecrit('temps', { temps: 'moins', materiel: 'salle_basique', duree: null }, { duree_seance_min: 90 }).champs)
      .toEqual({ temps_reponse: 'moins' });
    expect(ecrit('temps', { temps: 'moins', duree: 60 }, { duree_seance_min: 90 }).champs)
      .toEqual({ temps_reponse: 'moins', duree_seance_min: 60 });
    expect(ecrit('temps', { duree: 90 }, { duree_seance_min: 90 }).champs).toEqual({});
  });
  test('9 → un rythme + progresser, ou « Juste un carnet » = entretien (le rythme est gardé)', () => {
    expect(ecrit('coach', { coach: 'franc' }).champs).toEqual({ intention: 'progresser', rythme_progression: 'franc' });
    expect(ecrit('coach', { coach: 'carnet' }).champs).toEqual({ intention: 'entretien' });
    expect(ecrit('coach', { coach: 'franc' }, { intention: 'progresser', rythme_progression: 'franc' }).champs).toEqual({});
    expect(ecrit('coach', { coach: 'carnet' }, { intention: 'entretien', rythme_progression: 'franc' }).champs).toEqual({});
  });
  test('10 → `questionnaire_fait_le`', () => {
    expect(ecrit('recap', {}).champs).toEqual({ questionnaire_fait_le: ISO });
  });
  test('toute colonne écrite passe la liste blanche du profil', () => {
    const tout = [
      ecrit('anciennete', choisi({}, 'depuis', 'commence')), ecrit('salle', { materiel: 'salle_basique', halteresMax: 40, halteresPas: 2 }),
      ecrit('toi', { sexe: 'femme', naissance: '1990-05-12', taille: 170 }), ecrit('but', { objectif: 'muscle', phase: 'seche' }),
      ecrit('priorites', { priorites: ['dos'] }), ecrit('temps', { temps: 'max', materiel: 'maison_equipee', duree: 60 }),
      ecrit('coach', { coach: 'prudent' }), ecrit('recap', {})];
    tout.forEach((r) => expect(Profil.champsEcrits(r.champs)).toEqual(r.champs));
  });
});

describe('60-2a — les réponses de départ sont ce qui est DÉJÀ en base', () => {
  test('un profil rempli est pré-rempli : on vérifie, on ne retape pas', () => {
    const rep = Q.reponsesInitiales({
      historique_declare: 'import', anciennete: '3_a_5_ans', seances_par_semaine: 5, duree_seance_min: 90,
      sexe: 'homme', date_naissance: '1997-10-28', taille_cm: 182, objectif: 'force', phase: 'seche',
      priorites: ['squat_barre'], temps_reponse: 'max', materiel: 'salle_complete',
      intention: 'progresser', rythme_progression: 'franc' }, { poids: 98 });
    expect(rep.programme).toBeNull();
    delete rep.programme;
    expect(rep).toEqual({
      entretien: [], historique: 'import', anciennete: '3_a_5_ans', debutantFin: null, depuis: '3_a_5_ans', notees: 'import', seances: 5, duree: 90, sexe: 'homme', naissance: '1997-10-28',
      taille: 182, poids: 98, objectif: 'force', phase: 'seche', priorites: ['squat_barre'], temps: 'max', volume: null, isolations: null, supersets: null,
      materiel: 'salle_complete', plusPetitDisque: null, disquesAbsents: null, barreKg: null, barreTraction: null,
      dep_tractions: null, dep_pompes: null, dep_dips: null, dep_pistol: null,
      raides: null, coach: 'franc' });
  });
  test('un profil neuf : rien de répondu, sauf le rythme par défaut et la phase vide', () => {
    const rep = Q.reponsesInitiales({}, {});
    expect(rep.objectif).toBeNull();
    expect(rep.phase).toBeNull();
    expect(rep.priorites).toBeNull();
    expect(rep.coach).toBe('normal');
  });
  test('entretien se lit « Juste un carnet » ; une priorité vide `[]` reste une réponse', () => {
    expect(Q.reponsesInitiales({ intention: 'entretien', priorites: [] }).coach).toBe('carnet');
    expect(Q.reponsesInitiales({ priorites: [] }).priorites).toEqual([]);
  });
  test('une phase en base se lit ; une valeur hors liste, jamais répondue, n’est pas une phase de départ', () => {
    expect(Q.reponsesInitiales({ phase: 'prise_de_masse' }).phase).toBe('prise_de_masse');
    expect(Q.reponsesInitiales({ phase: 'peu importe' }).phase).toBeNull();
    expect(Q.reponsesInitiales({ phase: null }).phase).toBeNull();
  });
  test('⚠️ DISCRIMINANT (60-2c) — « Je ne sais pas » se RELIT : phase vide + date de confirmation = `inconnue`, sinon « Continuer » reste éteint', () => {
    const profil = { phase: null, phase_confirmee_le: '2026-10-08T10:00:00.000Z' };
    const rep = Q.reponsesInitiales(profil, {});
    expect(rep.phase).toBe('inconnue');
    expect(Q.ecranPret('but', Object.assign({}, rep, { objectif: 'force' }))).toBe(true);
    // Sans confirmation, rien n'a été répondu.
    expect(Q.reponsesInitiales({ phase: null }, {}).phase).toBeNull();
    expect(Q.reponsesInitiales({}, {}).phase).toBeNull();
    // Une phase déclarée se lit telle quelle, confirmation ou non.
    expect(Q.reponsesInitiales({ phase: 'seche', phase_confirmee_le: profil.phase_confirmee_le }, {}).phase).toBe('seche');
  });
});

describe('60-2a — les priorités : deux au plus, « Pas de priorité » vide la liste', () => {
  test('toucher ajoute, retoucher retire', () => {
    expect(Q.basculerPriorite(null, 'dos')).toEqual(['dos']);
    expect(Q.basculerPriorite(['dos'], 'jambes')).toEqual(['dos', 'jambes']);
    expect(Q.basculerPriorite(['dos', 'jambes'], 'dos')).toEqual(['jambes']);
  });
  test('la troisième est sans effet ; trois déjà là se retirent une à une', () => {
    expect(Q.basculerPriorite(['dos', 'jambes'], 'tronc')).toEqual(['dos', 'jambes']);
    expect(Q.basculerPriorite(['dos', 'jambes', 'bras'], 'bras')).toEqual(['dos', 'jambes']);
  });
});

describe('60-2a — les TEXTES des écrans (la maquette v4, avec ses écarts décidés le 07/10)', () => {
  const vue = (id, etat) => Q.vueDe(id, Object.assign({ rep: Q.reponsesInitiales({}, {}), aDesSeances: true, faits: null }, etat || {}));
  const blocs = (v, type) => v.blocs.filter((b) => b.type === type);

  test('lot 5, n° 4 (26/11/2026) — plus d’écran « Bienvenue » : la première question porte sa voix, sa note, et « Continuer »', () => {
    expect(Q.ECRANS).not.toContain('bienvenue');
    expect(Q.BIENVENUE).toBeUndefined();
    expect(Q.vueDe('bienvenue', {})).toBeNull();
    const v = vue('anciennete');
    expect(v.progression.rang).toBe(0);
    expect(v.voix).toBe('Je te propose la charge de chaque série et je te dis pourquoi. Tu décides toujours.');
    expect(blocs(v, 'note').map((b) => b.texte)).toEqual(['Tout se change ensuite dans Profil.']);
    expect(v.bouton.libelle).toBe('Continuer');
    expect(v.bouton.actif).toBe(false);
    expect(v.retour).toBe(false);
    // Aucun mot de l'ancien écran sur le chemin.
    expect(JSON.stringify(Q.ecransVisibles({ aDesSeances: true, historique: 'import' }).map((id) => vue(id).titre)))
      .not.toMatch(/Deux minutes|Je suis ton coach/);
  });

  test('187 (A1, A2) — « Tu t’entraînes depuis combien de temps ? » : cinq puces ; « Tes séances sont notées quelque part ? » : trois réponses', () => {
    const v = vue('anciennete');
    expect(v.titre).toBe('Tu t’entraînes depuis combien de temps ?');
    expect(blocs(v, 'puces')[0].options.map((o) => [o.cle, o.libelle])).toEqual([
      ['commence', 'Je commence'], ['moins_1_an', 'Moins d’un an'], ['1_a_3_ans', '1 à 3 ans'],
      ['3_a_5_ans', '3 à 5 ans'], ['plus_5_ans', 'Plus de 5 ans']]);
    // Rien de répondu : « Continuer » éteint, et la question des séances ne se pose pas encore.
    expect(v.bouton.actif).toBe(false);
    expect(blocs(v, 'options')).toEqual([]);
    // « Je commence » : rien à importer, la question n'est pas posée, « Continuer » s'allume.
    const commence = vue('anciennete', { rep: Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'depuis', 'commence') });
    expect(blocs(commence, 'options')).toEqual([]);
    expect(commence.bouton).toEqual({ libelle: 'Continuer', actif: true });
    // Une fourchette : la question des séances, avec ses sous-lignes ; « Dans mes notes » est retiré (243, 05/11/2026), rien de désactivé ni de « Bientôt ».
    const depuis = vue('anciennete', { rep: Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'depuis', '1_a_3_ans') });
    const q = blocs(depuis, 'options')[0];
    expect(q.titre).toBe('Tes séances sont notées quelque part ?');
    expect(q.options.map((o) => [o.libelle, o.desactive === true, o.pastille || null])).toEqual([
      ['Oui, dans Hevy ou Strong', false, null], ['Non', false, null]]);
    expect(q.options[0].sous).toBe('J’importe ton fichier ici : je connaîtrai tes charges dès la première séance.');
    expect(depuis.bouton.actif).toBe(false);
  });
  test('187 (A2) — « Oui, dans Hevy ou Strong » : le bouton devient « Importer mon fichier » ; une autre valeur (l’ancien « Dans mes notes ») n’est pas une réponse', () => {
    const r0 = Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'depuis', '3_a_5_ans');
    const hevy = vue('anciennete', { rep: Q.appliquerChoix(r0, 'notees', 'import') });
    expect(hevy.bouton).toEqual({ libelle: 'Importer mon fichier', actif: true });
    expect(vue('anciennete', { rep: Q.appliquerChoix(r0, 'notees', 'non') }).bouton).toEqual({ libelle: 'Continuer', actif: true });
    // DISCRIMINANT — l'ancien « Dans mes notes » n'est plus un choix du code : la valeur 'notes' n'allume rien ni n'écrit rien.
    expect(Q.ecranPret('anciennete', Q.appliquerChoix(r0, 'notees', 'notes'))).toBe(false);
    expect(Q.champsDeLEcran('anciennete', Q.appliquerChoix(r0, 'notees', 'notes'), {}, { maintenant: MAINTENANT }).champs.historique_declare)
      .toBeUndefined();
  });
  test('187 (A1) — un profil déjà rempli : « Je commence » se relit de `debutant`, la fourchette de `anciennete`', () => {
    expect(Q.reponsesInitiales({ historique_declare: 'debutant', anciennete: 'moins_1_an' }, {}).depuis).toBe('commence');
    expect(Q.reponsesInitiales({ historique_declare: 'non_note', anciennete: 'moins_1_an' }, {}).depuis).toBe('moins_1_an');
    expect(Q.reponsesInitiales({ historique_declare: 'import', anciennete: '1_a_3_ans' }, {})).toMatchObject({ depuis: '1_a_3_ans', notees: 'import' });
    expect(Q.reponsesInitiales({ historique_declare: 'non_note', anciennete: '1_a_3_ans' }, {}).notees).toBe('non');
    expect(Q.reponsesInitiales({}, {})).toMatchObject({ depuis: null, notees: null });
  });
  test('187 (A3) — « Où tu t’entraînes ? » : chaque salle avec sa sous-ligne du Profil ; « Ajuster Ma salle » est replié, puis ouvre les haltères', () => {
    const v = vue('salle');
    expect(v.titre).toBe('Où tu t’entraînes ?');
    expect(blocs(v, 'options')[0].options.map((o) => [o.libelle, o.sous])).toEqual(
      Profil.MATERIELS.map((m) => [m.libelle, m.sous]));
    const replie = blocs(v, 'replie')[0];
    expect(replie).toMatchObject({ libelle: 'Ajuster Ma salle', ouvert: false, cle: 'salleOuverte' });
    const ouvert = blocs(vue('salle', { rep: Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'salleOuverte', true) }), 'replie')[0];
    expect(ouvert.ouvert).toBe(true);
    // 190 — + le plus petit disque et la barre de traction (les lignes de `Profil.lignesMateriel`), chacune avec sa phrase.
    expect(ouvert.blocs.filter((b) => b.type === 'puces').map((b) => b.cle)).toEqual(['disques', 'barre_kg', 'barre_traction']);
    expect(ouvert.blocs.filter((b) => b.type === 'note').map((b) => b.texte)).toEqual(['Aux haltères, tu notes le poids des deux ensemble.',
      Profil.lignesMateriel({})[0].aide, Profil.lignesMateriel({})[1].aide, Profil.lignesMateriel({})[2].aide]);
    // La phrase repliée dit ce qui est réglé.
    expect(sp(blocs(vue('salle'), 'replie')[0].resume)).toBe('Rien de réglé : je pars de disques de 1,25 kg.');
    expect(vue('salle').bouton.actif).toBe(true);
  });
  test('187 (A5) — « Une série récente ? » : quatre barres en charge × reps ; une série complète devient la charge de départ, au cran de la barre', () => {
    const v = vue('recente');
    expect(v.titre).toBe('Une série récente ?');
    expect(v.voix).toBe('Si tu t’en souviens, ta première séance aura de vraies charges. Sinon, on les trouve ensemble.');
    const champs = blocs(v, 'champs')[0].champs;
    expect(champs.map((c) => c.libelle)).toEqual(['Squat', 'Squat, reps', 'Couché', 'Couché, reps', 'Soulevé', 'Soulevé, reps', 'Militaire', 'Militaire, reps']);
    expect(v.bouton.actif).toBe(true);                          // facultatif
    const lu = (cle, t) => Q.lireChamp(cle, t, Modele.lireNombre, MAINTENANT);
    expect(lu('rec_sq_kg', '102,5')).toEqual({ valeur: 102.5, erreur: null });
    expect(lu('rec_sq_kg', '0').valeur).toBeNull();
    expect(lu('rec_sq_kg', '900').valeur).toBeNull();
    expect(lu('rec_sq_reps', '6')).toEqual({ valeur: 6, erreur: null });
    expect(lu('rec_sq_reps', '5,5').valeur).toBeNull();
    expect(lu('rec_sq_reps', '').valeur).toBeNull();
    // La date de naissance se lit COMPLÈTE (AAAA-MM-JJ, le champ date) ; une année seule n'est pas une date.
    expect(lu('naissance', '1997-10-28')).toEqual({ valeur: '1997-10-28', erreur: null });
    expect(lu('naissance', '1997')).toEqual({ valeur: null, erreur: 'Une date de naissance plausible.' });
    expect(lu('naissance', '2099-01-01').valeur).toBeNull();
    expect(lu('naissance', '')).toEqual({ valeur: null, erreur: null });
    // DISCRIMINANT — une charge SANS ses reps n'est pas une série : rien n'est retenu.
    expect(Q.seriesRecentes({ rec_sq_kg: 100 })).toEqual([]);
    expect(Q.seriesRecentes({ rec_sq_kg: 100, rec_sq_reps: 6, rec_co_kg: 82.5, rec_co_reps: 8 })).toEqual([
      { slug: 'squat_barre', nom: 'Squat', kg: 100, reps: 6, depart: 100 },
      { slug: 'developpe_couche_barre', nom: 'Couché', kg: 82.5, reps: 8, depart: 82.5 }]);
    // Le départ ne dépasse jamais ce qui a été fait : 101 kg -> 100 kg (le cran de la barre en dessous).
    expect(Q.seriesRecentes({ rec_sq_kg: 101, rec_sq_reps: 6 })[0].depart).toBe(100);
  });
  test('187 (A6) — plus de question des jours ni d’écran « Sans historique » : les jours se demandent UNE fois (8b), la durée au temps', () => {
    expect(Q.ECRANS).not.toContain('sans_historique');
    expect(Q.ECRANS).not.toContain('donnees');
    expect(Q.vueDe('sans_historique', { rep: Q.reponsesInitiales({}, {}) })).toBeNull();
    // Les cinq puces de l'ancienneté sont celles de la colonne, plus « Je commence » (qui écrit moins_1_an).
    expect(Q.DEPUIS.map((o) => o.cle).filter((c) => c !== 'commence')).toEqual(Profil.ANCIENNETES.map((a) => a.cle));
  });

  test('toi : les libellés du profil, la DATE de naissance (pas l’âge), les phrases au futur', () => {
    const v = vue('toi');
    expect(blocs(v, 'puces')[0].options.map((o) => o.libelle)).toEqual(['Homme', 'Femme', 'Non précisé']);
    const champs = blocs(v, 'champs')[0].champs;
    expect(champs.map((c) => c.libelle)).toEqual(['Date de naissance', 'Taille', 'Poids']);
    // 116 (audit du 16/10/2026, 03 #9) : la taille n'a aucun lecteur, la phrase ne le promet plus ; 191 : la date en a un (la prudence de montée).
    expect(champs[0].aide).toBe('Elle règle la prudence de tes montées de charge, jamais ta charge de départ.');
    expect(champs[1].aide).toBe('Je ne m’en sers pas pour l’instant.');
    expect(champs[2].aide).toBe('Tractions, dips et pompes, et ta force rapportée à ton poids.');
    expect(v.etape).toBe('Toi · facultatif');
  });

  test('toi : les champs montrent ce qui est connu, le poids avec sa virgule, et ce qui est TAPÉ d’abord', () => {
    const rep = Object.assign(Q.reponsesInitiales({}, {}), { naissance: '1997-10-28', taille: 182, poids: 98.4 });
    const champs = blocs(vue('toi', { rep }), 'champs')[0].champs;
    expect(champs.map((c) => c.valeur)).toEqual(['1997-10-28', '182', '98,4']);
    const tape = blocs(vue('toi', { rep, textes: { poids: '98,', taille: '' } }), 'champs')[0].champs;
    expect(tape.map((c) => c.valeur)).toEqual(['1997-10-28', '', '98,']);
    const erreur = blocs(vue('toi', { rep, erreurs: { taille: 'Une taille entre 100 et 250 cm.' } }), 'champs')[0].champs;
    expect(erreur[1].erreur).toBe('Une taille entre 100 et 250 cm.');
  });

  test('ton but : objectif, puis la phase avec « Je compte comme maintien » ; il faut les DEUX', () => {
    const v = vue('but');
    // 23/12/2026 (M63) — chaque but porte une ligne qui le dit, sur le chemin long comme sur le court.
    const buts = blocs(v, 'options')[0];
    expect(buts.cle).toBe('objectif');
    expect(buts.options.map((o) => o.libelle)).toEqual(['Force', 'Muscle', 'Force et muscle', 'Forme et santé', 'Calisthénie']);
    buts.options.forEach((o) => expect(o.sous.length).toBeGreaterThan(20));
    const phases = blocs(v, 'options')[1];
    expect(phases.titre).toBe('Ta phase en ce moment ?');
    expect(phases.options.map((o) => [o.libelle, o.sous || null])).toEqual([
      ['Prise de masse', null], ['Maintien ou recomposition', 'Je ne change rien à ton programme'], ['Sèche', null],
      ['Je ne sais pas', 'Je compte comme maintien']]);
    expect(v.bouton.actif).toBe(false);
  });

  test('priorités : « 2 au plus. » — et EN SÈCHE, la phrase du coach', () => {
    const rep = (phase) => Object.assign(Q.reponsesInitiales({}, {}), { phase });
    expect(vue('priorites', { rep: rep('maintien') }).voix).toBe('2 au plus.');
    expect(vue('priorites', { rep: rep(null) }).voix).toBe('2 au plus.');
    expect(vue('priorites', { rep: rep('seche') }).voix).toBe(
      'En sèche, je garde surtout tes charges : une priorité musculaire attendra ta prochaine prise de masse. Un exercice prioritaire, oui.');
    expect(JSON.stringify(vue('priorites'))).not.toMatch(/fin de chaque bloc/);
  });

  test('priorités : cinq exercices, six muscles dans l’ordre du radar, « Pas de priorité » ; « Continuer » actif', () => {
    const v = vue('priorites');
    const puces = blocs(v, 'puces');
    expect(puces[0].options.map((o) => o.libelle)).toEqual(['Squat', 'Couché', 'Soulevé', 'Militaire', 'Tractions']);
    expect(puces[1].options.map((o) => o.cle)).toEqual(Periode.ORDRE);
    expect(puces[2].options).toEqual([{ cle: 'aucune', libelle: 'Pas de priorité' }]);
    expect(v.bouton.actif).toBe(true);
  });

  test('priorités : « Pas de priorité » est coché quand la réponse est `[]`, et seulement alors', () => {
    const cochee = (priorites) => blocs(vue('priorites', { rep: Object.assign(Q.reponsesInitiales({}, {}), { priorites }) }), 'puces')[2].valeurs;
    expect(cochee([])).toEqual(['aucune']);
    expect(cochee(null)).toEqual([]);
    expect(cochee(['dos'])).toEqual([]);
  });

  test('temps : la durée habituelle est MONTRÉE ; les quatre réponses, sous-lignes au futur ; la durée visée ouvre le Profil', () => {
    const v = vue('temps', { faits: { dureeMin: 75 } });
    // 187 (A6) — la durée n'est plus rendue comme un fait : le titre est la question.
    expect(v.titre).toBe('Combien de jours par semaine, réalistement, et combien de temps ?');
    expect(JSON.stringify(v)).not.toMatch(/durent environ/);
    const reponses = blocs(v, 'options')[0].options;
    expect(reponses.map((o) => [o.libelle, o.sous || null])).toEqual([
      ['C’est mon maximum', null],
      ['J’ai de la marge pour en faire plus', null],
      ['J’ai moins de temps en ce moment', 'Je te proposerai des séances plus courtes'],
      ['Ça varie beaucoup', 'Je te montrerai la durée des longues séances']]);
    expect(blocs(v, 'ligne')).toEqual([{ type: 'ligne', cle: 'duree', libelle: 'Durée visée', valeur: '75 min' }]);
    // 187 (A3) — le matériel a quitté cet écran (« Où tu t'entraînes ? »).
    expect(blocs(v, 'puces').map((b) => b.cle)).toEqual(['seances']);   // 15/12/2026 : les jours, et rien d'autre
  });

  test('temps : SANS durée connue, on la demande (les puces de 3b) ; la durée du profil sert quand il n’y a pas de médiane', () => {
    const sans = vue('temps', { faits: { dureeMin: null } });
    expect(sans.titre).toBe('Combien de jours par semaine, réalistement, et combien de temps ?');
    expect(blocs(sans, 'puces').map((b) => b.cle)).toEqual(['seances', 'duree']);
    expect(blocs(sans, 'puces')[1].titre).toBe('Une séance dure en général');
    expect(blocs(sans, 'ligne')).toEqual([]);
    const rep = Object.assign(Q.reponsesInitiales({}, {}), { duree: 60 });
    const profil = vue('temps', { faits: { dureeMin: null }, rep });
    expect(profil.titre).toBe('Combien de jours par semaine, réalistement, et combien de temps ?');
    expect(sp(blocs(profil, 'ligne')[0].valeur)).toBe('60 min');
    // La durée VISÉE (la ligne, la feuille, le récapitulatif) : la réponse de la personne
    // d'abord, sinon la médiane. (Inversé le 07/10 : la médiane masquait la réponse.)
    expect(Q.dureeMontree(rep, { dureeMin: 75 })).toBe(60);
    expect(Q.dureeMontree(rep, null)).toBe(60);
    expect(Q.dureeMontree(Q.reponsesInitiales({}, {}), { dureeMin: 75 })).toBe(75);
    expect(Q.dureeMontree(Q.reponsesInitiales({}, {}), null)).toBeNull();
    expect(Q.dureeHabituelle({ dureeMin: 75 })).toBe(75);
    expect(Q.dureeHabituelle({ dureeMin: null })).toBeNull();
    expect(Q.dureeHabituelle(null)).toBeNull();
  });

  const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
  test('⚠️ DISCRIMINANT — temps : la durée choisie dans la feuille se VOIT (la ligne, le récapitulatif) ; le titre ne rend plus aucun fait', () => {
    // Avec 75 min de médiane et 45 min déjà en base : la ligne dit 45, le titre 75.
    const rep45 = Object.assign(Q.reponsesInitiales({ duree_seance_min: 45 }, {}), {});
    const v = vue('temps', { faits: { dureeMin: 75 }, rep: rep45 });
    expect(sp(v.titre)).toBe('Combien de jours par semaine, réalistement, et combien de temps ?');
    expect(sp(blocs(v, 'ligne')[0].valeur)).toBe('45 min');
    // La personne choisit 60 : la ligne et le récapitulatif disent 60, jamais 75.
    const rep60 = Q.appliquerChoix(rep45, 'duree', 60);
    const v2 = vue('temps', { faits: { dureeMin: 75 }, rep: rep60 });
    expect(sp(v2.titre)).toBe('Combien de jours par semaine, réalistement, et combien de temps ?');
    expect(sp(blocs(v2, 'ligne')[0].valeur)).toBe('60 min');
    const lignes = blocs(vue('recap', { faits: { dureeMin: 75 }, rep: Object.assign({}, rep60, { temps: 'max' }) }), 'resume')[0].lignes;
    expect(sp(lignes[3].valeur)).toBe('60 min · c’est mon maximum');
    // Rien de répondu ni en base : la ligne reprend la médiane.
    const vide = vue('temps', { faits: { dureeMin: 75 } });
    expect(sp(blocs(vide, 'ligne')[0].valeur)).toBe('75 min');
  });

  test('ce que j’ai compris : « Je ne sais pas » est dit « Maintien (par défaut) » — le même mot que le Profil', () => {
    const rep = Object.assign(Q.reponsesInitiales({}, {}), { objectif: 'force', phase: 'inconnue' });
    const lignes = blocs(vue('recap', { rep }), 'resume')[0].lignes;
    expect(lignes[1]).toMatchObject({ libelle: 'Phase', valeur: 'Maintien (par défaut)', ecran: 'but' });
    expect(lignes[1].valeur).toBe(Profil.LIBELLE_PHASE_VIDE);
    const maintien = blocs(vue('recap', { rep: Object.assign({}, rep, { phase: 'maintien' }) }), 'resume')[0].lignes[1];
    expect(maintien.valeur).toBe('Maintien ou recomposition');
  });

  test('ton coach : les libellés et les phrases du PROFIL, puis « Juste un carnet »', () => {
    const o = blocs(vue('coach'), 'options')[0].options;
    expect(o.map((x) => x.libelle)).toEqual(['Me ménager', 'Normal', 'Me pousser', 'Juste un carnet']);
    expect(o[0].sous).toBe('Monte quand toutes tes séries touchent le haut de ta zone, deux séances de suite.');
    expect(o[3]).toEqual({ cle: 'carnet', libelle: 'Juste un carnet', sous: 'Je me tais : aucune proposition, aucune phrase.' });
  });

  test('ce que j’ai compris : sans la ligne Programme, chaque ligne ramène à son écran ; « Commencer »', () => {
    const rep = Object.assign(Q.reponsesInitiales({}, {}), { objectif: 'force', phase: 'seche', priorites: ['squat_barre', 'dos'],
      temps: 'moins', materiel: 'maison_minimal', coach: 'franc', duree: 60, plusPetitDisque: 2.5, barreTraction: false });
    const v = vue('recap', { rep });
    const lignes = blocs(v, 'resume')[0].lignes;
    expect(lignes.map((l) => l.libelle)).toEqual(['But d’entraînement', 'Phase', 'Priorités', 'Temps', 'Matériel', 'Plus petit disque', 'Barre de traction', 'Zones raides', 'Coach']);
    expect(lignes.map((l) => l.valeur)).toEqual(['Force', 'Sèche', 'Squat, Dos', '60 min · j’ai moins de temps en ce moment',
      'Maison, minimum', '2,5\u00a0kg', 'Non', '—', 'Me pousser']);
    expect(lignes.map((l) => l.ecran)).toEqual(['but', 'but', 'priorites', 'temps', 'salle', 'salle', 'salle', 'raides', 'coach']);
    expect(v.bouton).toEqual({ libelle: 'Commencer', actif: true });
    expect(v.voix).toBe('À ta première séance, je te propose tes charges. Tu peux toujours taper autre chose.');
  });

  test('184 (C1) : sans séance, le récapitulatif ne promet pas de charge ; avec séances, il la promet', () => {
    const rep = Object.assign(Q.reponsesInitiales({}, {}), { coach: 'franc', programme: 'construis' });
    // 187 — « on la trouve ensemble à la première séance » (la règle du calage, MOTEUR §9.21 bis).
    expect(vue('recap', { rep, aDesSeances: false }).voix).toBe('À ta première séance, on trouve ta charge ensemble. Tu peux toujours taper autre chose.');
    expect(vue('recap', { rep, aDesSeances: true }).voix).toBe('À ta première séance, je te propose tes charges. Tu peux toujours taper autre chose.');
    expect(vue('recap', { rep: Object.assign({}, rep, { coach: 'carnet' }), aDesSeances: false }).voix)
      .toBe('Je me tais. Un geste dans Profil si tu veux mes propositions.');
  });

  test('ce que j’ai compris : en carnet, la voix se tait ; une ligne sans réponse dit « — »', () => {
    const v = vue('recap', { rep: Object.assign(Q.reponsesInitiales({}, {}), { coach: 'carnet' }) });
    expect(v.voix).toBe('Je me tais. Un geste dans Profil si tu veux mes propositions.');
    expect(blocs(v, 'resume')[0].lignes[0].valeur).toBe('—');
    expect(blocs(v, 'resume')[0].lignes[8].valeur).toBe('Juste un carnet');
  });

  test('chaque écran visible a une vue, un bouton, une progression ; « Retour » existe sauf au premier', () => {
    Q.ecransVisibles({ aDesSeances: true, historique: 'import' }).forEach((id, i) => {
      const v = vue(id, { faits: { seances: 3, depuis: new Date(2025, 4, 1), rythme: 5, dureeMin: 75, maximums: [], autres: [] } });
      expect(v.id).toBe(id);
      expect(typeof v.titre).toBe('string');
      expect(v.progression.rang).toBe(i);
      expect(v.retour).toBe(i > 0);
      expect(v.bouton.libelle).toBe(id === 'recap' ? 'Commencer' : 'Continuer');
    });
    expect(Q.vueDe('inexistant', {})).toBeNull();
  });
});

describe('60-2a — « Ce que je sais » : les faits mis en mots', () => {
  test('une ligne par fait connu, dans l’ordre ; une ligne dont le fait manque n’existe pas', () => {
    const lignes = Q.lignesDeCeQueJeSais({
      seances: 164, depuis: new Date(2025, 4, 12), rythme: 6, dureeMin: 75,
      maximums: [{ slug: 'developpe_couche_barre', charge: 95 }, { slug: 'squat_barre', charge: 125 },
                 { slug: 'souleve_de_terre_barre', charge: 140 }, { slug: 'developpe_militaire_barre', charge: 60 }],
      autres: ['randonnée', 'escalade'] });
    expect(lignes).toEqual([
      { libelle: 'Historique', valeur: '164 séances · depuis mai 2025' },
      { libelle: 'Rythme habituel', valeur: 'environ 6 par semaine' },
      { libelle: 'Durée habituelle', valeur: '≈ 75 min' },
      { libelle: 'Couché · squat · soulevé · militaire', valeur: '95 · 125 · 140 · 60 kg' },
      { libelle: 'Autres activités', valeur: 'randonnée, escalade' }]);
  });
  test('seulement les barres faites ; sans rythme, sans durée, sans sortie : l’historique seul', () => {
    const lignes = Q.lignesDeCeQueJeSais({ seances: 1, depuis: new Date(2026, 9, 1), rythme: null, dureeMin: null,
      maximums: [{ slug: 'squat_barre', charge: 80 }], autres: [] });
    expect(lignes).toEqual([
      { libelle: 'Historique', valeur: '1 séance · depuis octobre 2026' },
      { libelle: 'Squat', valeur: '80 kg' }]);
    expect(Q.lignesDeCeQueJeSais(null)).toEqual([]);
  });
  test('les barres montrées sont des exercices prioritaires du catalogue', () => {
    Q.BARRES.forEach((slug) => expect(Profil.EXERCICES_PRIORITAIRES.map((x) => x.cle)).toContain(slug));
  });
});

// ═══ 60-3 — L'ÉCRAN 8 (« Ton programme »), QUESTIONNAIRE §3 ═════════════════
describe('60-3 — l’écran 8 : « Ton programme », sans routine', () => {
  const vue = (id, etat) => Q.vueDe(id, Object.assign({ rep: Q.reponsesInitiales({}, {}), aDesSeances: true, faits: null,
    visibles: Q.ecransVisibles({ aDesSeances: true, historique: 'import', aDesRoutines: false }) }, etat || {}));

  test('le titre, les trois chemins et leurs sous-lignes (maquette v4)', () => {
    const v = vue('programme');
    expect(v.etape).toBe('Ton programme');
    expect(v.titre).toBe('Comment veux-tu t’entraîner ?');
    expect(v.blocs[0].cle).toBe('programme');
    expect(v.blocs[0].options).toEqual([
      { cle: 'deduit', libelle: 'Garder ce que je fais', sous: 'Je retrouve tes séances qui reviennent et j’en fais tes routines' },
      { cle: 'moi', libelle: 'Je crée mes routines moi-même', sous: 'L’éditeur de routines, à ton rythme' },
      { cle: 'construis', libelle: 'Construis-le-moi', sous: 'Quelques questions, et je te propose des séances toutes prêtes' }
    ]);
  });

  test('⚠️ 60-4 — « Garder ce que je fais » n’est proposé qu’avec au moins une séance : sans, deux choix, et jamais un seul', () => {
    expect(vue('programme').blocs[0].options.map((o) => o.cle)).toEqual(['deduit', 'moi', 'construis']);
    const avant = global.THReco;
    global.THReco = require('../../v2/js/reco.js');
    // 23/12/2026 (M63) — sans séance, « Construis-le-moi » passe en premier, et c'est le coach qui le conseille (`THReco`).
    expect(vue('programme', { aDesSeances: false }).blocs[0].reco.cles).toEqual(['construis']);
    expect(vue('programme', { aDesSeances: false }).blocs[0].options.map((o) => o.cle)).toEqual(['construis', 'moi']);
    expect(vue('programme').blocs[0].reco).toBeNull();
    global.THReco = avant;
  });

  test('« Continuer » attend un chemin : « tout est facultatif sauf le chemin du programme » (§1.3)', () => {
    expect(Q.ecranPret('programme', {})).toBe(false);
    expect(Q.ecranPret('programme', { programme: 'moi' })).toBe(true);
    expect(vue('programme').bouton).toEqual({ libelle: 'Continuer', actif: false });
  });

  test('le choix s’écrit dans `programme_choix`, par `preparerChamps` ; une valeur hors liste ne part pas', () => {
    const rep = Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'programme', 'deduit');
    expect(rep.programme).toBe('deduit');
    expect(Q.champsDeLEcran('programme', rep, {}, { maintenant: MAINTENANT }).champs).toEqual({ programme_choix: 'deduit' });
    expect(Q.champsDeLEcran('programme', { programme: 'moi' }, {}, { maintenant: MAINTENANT }).champs).toEqual({ programme_choix: 'moi' });
    // Inchangé : rien n'est écrit.
    expect(Q.champsDeLEcran('programme', { programme: 'moi' }, { programme_choix: 'moi' }, { maintenant: MAINTENANT }).champs).toEqual({});
    // `construis` (60-4) est permis par la base et proposé : il s'écrit.
    expect(Profil.preparerChamps({}, { programme_choix: 'construis' }, MAINTENANT)).toEqual({ programme_choix: 'construis' });
    expect(Profil.preparerChamps({}, { programme_choix: 'autre' }, MAINTENANT)).toEqual({});
  });

  test('rouvert, l’écran repart de ce qui est en base', () => {
    expect(Q.reponsesInitiales({ programme_choix: 'deduit' }, {}).programme).toBe('deduit');
    expect(Q.reponsesInitiales({ programme_choix: 'construis' }, {}).programme).toBe('construis');
    expect(Q.reponsesInitiales({ programme_choix: 'inconnu' }, {}).programme).toBeNull();
  });

  test('le récapitulatif ajoute « Programme » quand l’écran est du parcours — et seulement alors', () => {
    const rep = Object.assign(Q.reponsesInitiales({}, {}), { programme: 'deduit' });
    const lignes = (visibles) => vue('recap', { rep, visibles }).blocs[0].lignes;
    const avec = lignes(Q.ecransVisibles({ aDesSeances: true, historique: 'import', aDesRoutines: false }));
    expect(avec.map((l) => l.libelle)).toEqual(['But d’entraînement', 'Phase', 'Priorités', 'Temps', 'Matériel', 'Plus petit disque', 'Barre de traction', 'Zones raides', 'Programme', 'Coach']);
    expect(avec[8]).toEqual({ libelle: 'Programme', valeur: 'Garder ce que je fais', ecran: 'programme' });
    const sans = lignes(Q.ecransVisibles({ aDesSeances: true, historique: 'import', aDesRoutines: true }));
    expect(sans.map((l) => l.libelle)).not.toContain('Programme');
    // 60-4 — aucune routine et aucune séance : l'écran 8 est du parcours, la ligne « Programme » aussi.
    const sansSeance = lignes(Q.ecransVisibles({ aDesSeances: false, historique: 'import', aDesRoutines: false }));
    expect(sansSeance.map((l) => l.libelle)).toContain('Programme');
  });
});

// ═══ 60-4 — L'ÉCRAN 8b (« Construis-le-moi »), QUESTIONNAIRE §3 et §5 bis ═══════
describe('60-4 — l’écran 8b : les jours', () => {
  const ctx = { aDesSeances: true, historique: 'import', aDesRoutines: false, programme: 'construis' };
  const rep0 = (profil) => Q.reponsesInitiales(profil || {}, {});
  const vue = (rep, etat) => Q.vueDe('construit', Object.assign({ rep, aDesSeances: true, faits: null, visibles: Q.ecransVisibles(ctx) }, etat || {}));

  test('le titre, les cinq jours, la voix du coach', () => {
    const v = vue(rep0());
    expect(v.etape).toBe('Ton programme');
    expect(v.titre).toBe('Combien de jours par semaine, réalistement ?');
    expect(v.blocs[0]).toMatchObject({ type: 'puces', cle: 'seances' });
    expect(v.blocs[0].options).toEqual([2, 3, 4, 5, 6].map((n) => ({ cle: n, libelle: String(n) })));
    expect(v.blocs).toHaveLength(1);
    expect(v.bouton).toEqual({ libelle: 'Continuer', actif: false });
  });

  test('« Continuer » attend les jours : 2 à 6, les bornes du générateur', () => {
    [null, undefined, 1, 7, 3.5, '4'].forEach((v) => expect(Q.ecranPret('construit', { seances: v })).toBe(false));
    [2, 3, 4, 5, 6].forEach((v) => expect(Q.ecranPret('construit', { seances: v })).toBe(true));
    expect(Q.joursValides(4)).toBe(true);
  });

  test('⚠️ les jours sont pré-cochés : ceux déjà dits (bornés), sinon le rythme de l’écran 3a (arrondi, borné), sinon rien', () => {
    expect(Q.joursPrecoches({ seances: 5 }, null)).toBe(5);
    expect(Q.joursPrecoches({ seances: 1 }, null)).toBe(2);                // 1 séance déclarée : bornée à 2
    expect(Q.joursPrecoches({ seances: 9 }, null)).toBe(6);                // 9 déclarées : bornées à 6
    expect(Q.joursPrecoches({ seances: null }, { rythme: 3.4 })).toBe(3);  // le rythme montré, arrondi
    expect(Q.joursPrecoches({ seances: null }, { rythme: 3.6 })).toBe(4);
    expect(Q.joursPrecoches({ seances: null }, { rythme: 0.6 })).toBeNull(); // moins d'une séance par semaine : rien
    expect(Q.joursPrecoches({ seances: null }, { rythme: 12 })).toBe(6);
    expect(Q.joursPrecoches({ seances: 4 }, { rythme: 2 })).toBe(4);        // la réponse prime sur le rythme
    expect(Q.joursPrecoches({ seances: null }, null)).toBeNull();
    expect(Q.joursPrecoches({}, {})).toBeNull();
  });

  // 116 (audit du 16/10/2026, 03 #10) — 7 séances déclarées au Profil (la base permet 1 à 14) arrivaient pré-cochées à 6
  // sur 8b, et « Continuer » ÉCRIVAIT 6 : la pré-coche bornée ne réécrit plus la valeur déclarée.
  test('⚠️ DISCRIMINANT (116) — 7 déclarées, pré-cochées à 6 : « Continuer » sans toucher les puces n’écrit pas les séances', () => {
    const profil = { seances_par_semaine: 7 };
    const rep = Q.precocherJours(Q.reponsesInitiales(profil, {}), null);
    expect(rep.seances).toBe(6);                                   // l'écran montre 6 (le générateur va de 2 à 6)
    expect(Q.ecranPret('construit', rep)).toBe(true);
    const champs = Q.champsDeLEcran('construit', rep, profil, { maintenant: MAINTENANT }).champs;
    expect(champs).toEqual({});                                    // avant 116 : { seances_par_semaine: 6 }
    // « Retour » jusqu'à 3b puis « Continuer » : pas davantage.
    expect(Q.champsDeLEcran('sans_historique', rep, profil, { maintenant: MAINTENANT }).champs).not.toHaveProperty('seances_par_semaine');
  });

  test('(116) une puce touchée est une réponse : même 6, elle s’écrit ; 1 déclarée, pré-cochée à 2, idem', () => {
    const profil = { seances_par_semaine: 7 };
    let rep = Q.precocherJours(Q.reponsesInitiales(profil, {}), null);
    rep = Q.appliquerChoix(rep, 'seances', 6);
    expect(Q.champsDeLEcran('construit', rep, profil, { maintenant: MAINTENANT }).champs)
      .toEqual({ seances_par_semaine: 6 });
    const un = { seances_par_semaine: 1 };
    const r1 = Q.precocherJours(Q.reponsesInitiales(un, {}), null);
    expect(r1.seances).toBe(2);
    expect(Q.champsDeLEcran('construit', r1, un, { maintenant: MAINTENANT }).champs).toEqual({});
  });

  test('(116) une pré-coche venue du rythme (rien de déclaré) s’écrit comme avant ; une valeur 2-6 déjà dite ne bouge pas', () => {
    const r = Q.precocherJours({ seances: null }, { rythme: 3.6 });
    expect(r).toEqual({ seances: 4 });
    expect(Q.champsDeLEcran('construit', r, {}, { maintenant: MAINTENANT }).champs).toEqual({ seances_par_semaine: 4 });
    const d = { seances: 5 };
    expect(Q.precocherJours(d, { rythme: 2 })).toEqual({ seances: 5 });
    expect(Q.precocherJours({ seances: null }, null)).toEqual({ seances: null });
  });

  test('⚠️ l’écran des jours écrit `seances_par_semaine` ; les zones raides : rien d’inchangé', () => {
    const jours = (rep, profil) => Q.champsDeLEcran('construit', rep, profil || {}, { maintenant: MAINTENANT }).champs;
    expect(jours({ seances: 4 })).toEqual({ seances_par_semaine: 4 });
    // 194-1 — les zones raides : pas répondu n'écrit rien ; « aucune » écrit la liste vide ; la même réponse n'écrit rien.
    const raides = (rep, profil) => Q.champsDeLEcran('raides', rep, profil || {}, { maintenant: MAINTENANT }).champs;
    expect(raides({ raides: null })).toEqual({});
    expect(raides({ raides: [] })).toEqual({ zones_raides: [] });
    expect(raides({ raides: ['ischios', 'hanches'] })).toEqual({ zones_raides: ['hanches', 'ischios'] });
    expect(raides({ raides: [] }, { zones_raides: [] })).toEqual({});
    expect(Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'raide', 'hanches').raides).toEqual(['hanches']);
    expect(Q.appliquerChoix(Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'raide', 'hanches'), 'raide', 'aucune').raides).toEqual([]);
  });

  test('le récapitulatif dit « Construis-le-moi · 4 jours » ; sans l’écran 8b, le choix seul', () => {
    const recap = (rep, ctxe) => Q.vueDe('recap', { rep, aDesSeances: true, faits: null,
      visibles: Q.ecransVisibles(ctxe) }).blocs[0].lignes.filter((l) => l.libelle === 'Programme')[0];
    const rep = Object.assign(rep0(), { programme: 'construis', seances: 4 });
    expect(recap(rep, ctx)).toEqual({ libelle: 'Programme', valeur: 'Construis-le-moi · 4\u00a0jours', ecran: 'programme' });
    // Les jours viennent de l'écran 8b : sans jours valides, on ne les invente pas.
    expect(recap(Object.assign({}, rep, { seances: null }), ctx).valeur).toBe('Construis-le-moi');
    // Un autre chemin ne dit pas de jours, même si `seances` est rempli.
    expect(recap(Object.assign({}, rep, { programme: 'moi' }), Object.assign({}, ctx, { programme: 'moi' })).valeur)
      .toBe('Je crée mes routines moi-même');
  });

  test('« Construis-le-moi » s’écrit dans `programme_choix`', () => {
    expect(Q.champsDeLEcran('programme', { programme: 'construis' }, {}, { maintenant: MAINTENANT }).champs)
      .toEqual({ programme_choix: 'construis' });
  });
});

describe('137 — 03 #11 : « Plus » demande les minutes (QUESTIONNAIRE §2, écran 3b)', () => {
  const rep0 = () => Q.reponsesInitiales({}, {});
  const vue = (rep, textes, erreurs) => Q.vueDe('temps', { rep, aDesSeances: false, faits: null,
    textes: textes || {}, erreurs: erreurs || {} });
  const champsDuree = (v) => v.blocs.filter((b) => b.type === 'champs');
  const plus = (rep) => Q.appliquerChoix(rep, 'duree', 'plus');
  const tape = (rep, texte) => {
    const r = Q.lireChamp('duree', texte, require('../../v2/js/modele.js').lireNombre || ((t) => Number(String(t).replace(',', '.'))), MAINTENANT);
    return { rep: Object.assign({}, rep, { duree: r.valeur }), erreur: r.erreur };
  };

  test('sans « Plus » choisie : pas de champ ; « Plus » choisie : « Combien de minutes ? » juste sous les puces', () => {
    expect(champsDuree(vue(rep0()))).toHaveLength(0);
    const v = vue(plus(rep0()));
    expect(champsDuree(v)).toHaveLength(1);
    const i = v.blocs.findIndex((b) => b.type === 'puces' && b.cle === 'duree');
    expect(v.blocs[i + 1].type).toBe('champs');
    expect(v.blocs[i + 1].champs[0].libelle).toBe('Combien de minutes ?');
    expect(v.blocs[i].valeur).toBe('plus');
  });
  test('une puce de durée reprise : le champ disparaît, la puce vaut ses minutes', () => {
    const r = Q.appliquerChoix(plus(rep0()), 'duree', 75);
    expect(r.duree).toBe(75);
    expect(champsDuree(vue(r))).toHaveLength(0);
  });
  test('240 s’écrit dans duree_seance_min ; la durée ne vaut jamais 120 d’office', () => {
    const { rep, erreur } = tape(plus(rep0()), '240');
    expect(erreur).toBeNull();
    expect(Q.champsDeLEcran('temps', rep, {}, { maintenant: MAINTENANT }).champs.duree_seance_min).toBe(240);
    expect(plus(rep0()).duree).not.toBe(120);
  });
  test('94 et 301 sont refusés : la phrase, et rien n’est écrit', () => {
    [['94', 94], ['301', 301], ['abc', null]].forEach(([t]) => {
      const { rep, erreur } = tape(plus(rep0()), t);
      expect(erreur).toBe('Une durée entre 95 et 300 min.');
      expect(Q.champsDeLEcran('temps', rep, {}, { maintenant: MAINTENANT }).champs.duree_seance_min).toBeUndefined();
    });
  });
  test('95 et 300 sont les bornes, comprises', () => {
    expect(tape(plus(rep0()), '95').erreur).toBeNull();
    expect(tape(plus(rep0()), '300').erreur).toBeNull();
  });
  test('« Plus » sans minutes : rien n’est écrit pour la durée, « Continuer » reste actif', () => {
    const rep = plus(Q.appliquerChoix(rep0(), 'duree', 60));
    expect(rep.duree).toBeNull();
    expect(Q.champsDeLEcran('temps', rep, {}, { maintenant: MAINTENANT }).champs.duree_seance_min).toBeUndefined();
    expect(Q.ecranPret('temps', Object.assign({}, rep, { seances: 3 }))).toBe(true);   // les jours (15/12/2026) : pré-cochés en vrai
  });
  test('une durée déjà au-delà des puces (240 en base) : « Plus » est cochée et le champ la montre', () => {
    const rep = Object.assign(rep0(), { duree: 240 });
    const v = vue(rep);
    // 187 : une durée connue n'est plus demandée, elle est montrée (« Durée visée »), jamais plafonnée.
    expect(v.blocs.find((b) => b.type === 'ligne' && b.cle === 'duree').valeur).toMatch(/240/);
  });
  test('l’écran 7 sans durée connue : même comportement', () => {
    const v = Q.vueDe('temps', { rep: plus(rep0()), aDesSeances: false, faits: null, textes: {}, erreurs: {} });
    expect(v.blocs.filter((b) => b.type === 'champs')[0].champs[0].libelle).toBe('Combien de minutes ?');
  });
  test('le texte tapé et l’erreur sont ceux du champ', () => {
    const v = vue(plus(rep0()), { duree: '94' }, { duree: 'Une durée entre 95 et 300 min.' });
    expect(champsDuree(v)[0].champs[0].valeur).toBe('94');
    expect(champsDuree(v)[0].champs[0].erreur).toBe('Une durée entre 95 et 300 min.');
  });
});


// ═══ Lot 5 (26/11/2026) — n° 1 : le parcours court ; n° 3 : « Terminer mon questionnaire » reprend au premier écran sans réponse ═══
describe('lot 5 n° 1 — le parcours court : une sélection d’écrans existants', () => {
  const court = (ctx) => Q.ecransVisibles(Object.assign({ court: true }, ctx));
  const HORS_COURT = ['raides', 'recente', 'depart', 'priorites', 'temps', 'construit', 'coach', 'recap'];

  test('sans historique : depuis quand · l’année · la salle · l’objectif · le programme (5 écrans)', () => {
    expect(court({ aDesSeances: false, historique: 'debutant', aDesRoutines: false }))
      .toEqual(['anciennete', 'toi', 'but', 'salle', 'programme']);
  });
  test('avec un historique : « Ce que je sais » à la place de la salle (jamais rétrogradé par le matériel)', () => {
    expect(court({ aDesSeances: true, historique: 'import', aDesRoutines: false }))
      .toEqual(['anciennete', 'sait', 'toi', 'but', 'programme']);
  });
  test('l’écran du programme n’existe que sans routine (comme avant) ; jamais les jours à part, jamais le récapitulatif', () => {
    expect(court({ aDesSeances: false, historique: 'debutant', aDesRoutines: true })).not.toContain('programme');
    expect(court({ aDesSeances: false, historique: 'debutant', aDesRoutines: null })).not.toContain('programme');
    [{ aDesRoutines: false, programme: 'construis', objectif: 'calisthenie', depuis: '3_a_5_ans' }, { aDesRoutines: false }].forEach((ctx) => {
      HORS_COURT.forEach((id) => expect(court(ctx)).not.toContain(id));
    });
  });
  test('le parcours complet est inchangé sans `court`', () => {
    expect(Q.ecransVisibles({ aDesSeances: false, historique: 'debutant', aDesRoutines: false }))
      .toEqual(['anciennete', 'toi', 'but', 'salle', 'raides', 'priorites', 'temps', 'programme', 'coach', 'recap']);
  });
  test('⚠️ l’année de naissance reste dans le parcours court (seule réponse différable dont l’absence retire une prudence)', () => {
    expect(court({ aDesSeances: false, historique: 'debutant', aDesRoutines: false })).toContain('toi');
    expect(court({ aDesSeances: true, historique: 'import', aDesRoutines: true })).toContain('toi');
    const v = Q.vueDe('toi', { rep: Q.reponsesInitiales({}, {}), court: true, aDesSeances: false });
    const champs = v.blocs.filter((b) => b.type === 'champs')[0].champs;
    expect(champs.map((c) => c.cle)).toEqual(['naissance']);
    expect(champs[0].mode).toBe('date');
    expect(champs[0].aide).toBe('Elle règle la prudence de tes montées de charge, jamais ta charge de départ.');
    expect(v.blocs.some((b) => b.type === 'puces')).toBe(false);   // ni sexe, ni taille, ni poids
  });
  test('la date de naissance seule s’écrit — et rien d’autre : ni sexe, ni taille, ni pesée', () => {
    const rep = Object.assign(Q.reponsesInitiales({}, {}), { naissance: '1990-05-12', sexe: 'homme', taille: 180, poids: 80 });
    const e = Q.champsDeLEcran('toi', rep, {}, { pesees: [], jour: '2026-11-26', maintenant: new Date('2026-11-26T08:00:00Z'), court: true });
    expect(e.champs).toEqual({ date_naissance: '1990-05-12' });
    expect(e.pesee).toBeNull();
  });
  test('l’objectif est facultatif en court : « Continuer » allumé sans réponse, sans phase ni « garder » ; il n’écrit que l’objectif', () => {
    expect(Q.ecranPret('but', {}, true)).toBe(true);
    expect(Q.ecranPret('but', {}, false)).toBe(false);                        // le complet l'exige toujours
    const v = Q.vueDe('but', { rep: Q.reponsesInitiales({}, {}), court: true });
    expect(v.blocs.map((b) => b.cle)).toEqual(['objectif']);
    expect(v.etape).toBe('Ton but · facultatif');
    expect(v.bouton.actif).toBe(true);
    const rep = Object.assign(Q.reponsesInitiales({}, {}), { objectif: 'muscle', phase: 'seche', entretien: ['force'] });
    expect(Q.champsDeLEcran('but', rep, {}, { maintenant: new Date('2026-11-26T08:00:00Z'), court: true }).champs)
      .toEqual({ objectif: 'muscle', objectif_depuis: '2026-11-26T08:00:00.000Z' });
    expect(Q.champsDeLEcran('but', Q.reponsesInitiales({}, {}), {}, { court: true }).champs).toEqual({});   // sans réponse : rien d'écrit
  });
  test('le programme : « Construis-le-moi » ouvre les jours DESSOUS ; « Continuer » attend le chemin et les jours ; les deux s’écrivent', () => {
    let rep = Q.reponsesInitiales({}, {});
    const vue = (r) => Q.vueDe('programme', { rep: r, court: true, aDesSeances: false });
    const apres = (r) => vue(r).blocs[0].options.filter((o) => o.apres).map((o) => o.cle);
    expect(apres(rep)).toEqual([]);
    rep = Q.appliquerChoix(rep, 'programme', 'moi');
    expect(apres(rep)).toEqual([]);
    expect(Q.ecranPret('programme', rep, true)).toBe(true);
    rep = Q.appliquerChoix(rep, 'programme', 'construis');
    expect(apres(rep)).toEqual(['construis']);
    const puces = vue(rep).blocs[0].options.filter((o) => o.apres)[0].apres;
    expect(puces.options.map((o) => o.cle)).toEqual([2, 3, 4, 5, 6]);
    expect(puces.titre).toBe('Combien de jours par semaine, réalistement ?');
    expect(Q.ecranPret('programme', rep, true)).toBe(false);                  // les jours manquent
    expect(Q.ecranPret('programme', rep, false)).toBe(true);                  // le complet a son écran 8b pour eux
    rep = Q.appliquerChoix(rep, 'seances', 4);
    expect(Q.ecranPret('programme', rep, true)).toBe(false);                  // 01/12/2026 : la durée manque aussi (v2-duree-parcours-court.test.js)
    rep = Q.appliquerChoix(rep, 'duree', 60);
    expect(Q.ecranPret('programme', rep, true)).toBe(true);
    expect(Q.champsDeLEcran('programme', rep, {}, { court: true }).champs)
      .toEqual({ programme_choix: 'construis', seances_par_semaine: 4, duree_seance_min: 60, temps_reponse: 'max' });
    expect(Q.champsDeLEcran('programme', rep, {}, {}).champs).toEqual({ programme_choix: 'construis' });
  });
  test('le dernier écran dit « Commencer » ; la barre compte les 5 écrans, sans saut', () => {
    const v = court({ aDesSeances: false, historique: 'debutant', aDesRoutines: false });
    expect(Q.vueDe('programme', { rep: Q.reponsesInitiales({}, {}), court: true, visibles: v }).bouton.libelle).toBe('Commencer');
    expect(Q.vueDe('toi', { rep: Q.reponsesInitiales({}, {}), court: true, visibles: v }).bouton.libelle).toBe('Continuer');
    expect(Q.progression(v, 'programme')).toEqual({ rang: 4, total: 5, pourcent: 100 });
  });
});

describe('lot 5 n° 3 — « Terminer mon questionnaire » reprend au premier écran sans réponse', () => {
  const COMPLET = ['anciennete', 'toi', 'but', 'salle', 'raides', 'priorites', 'temps', 'programme', 'coach', 'recap'];
  // Ce que le parcours court a écrit pour un débutant : ancienneté, année, salle, objectif, programme.
  const apresCourt = { historique_declare: 'debutant', anciennete: 'moins_1_an', date_naissance: '1990-01-01', materiel: 'salle_complete',
                       objectif: 'muscle', phase: 'prise_de_masse', sexe: 'homme', programme_choix: 'moi', seances_par_semaine: null };
  const rep = (p) => Q.reponsesInitiales(p, {});

  test('après le parcours court : on reprend aux zones raides, qui n’ont pas d’état ; les 5 écrans qui restent, sans programme (déjà répondu), se déroulent dans l’ordre', () => {
    const r = Q.reprise(COMPLET, rep(apresCourt));
    expect(r.ecran).toBe('raides');
    expect(r.repondus).toEqual(['anciennete', 'toi', 'but', 'salle', 'programme']);
    let id = r.ecran; const vus = [id];
    while (Q.ecranSuivant(COMPLET, id, r.repondus)) { id = Q.ecranSuivant(COMPLET, id, r.repondus); vus.push(id); }
    expect(vus).toEqual(['raides', 'priorites', 'temps', 'coach', 'recap']);
    // « Retour » rejoint les écrans répondus : la liste complète reste la sienne.
    expect(Q.ecranPrecedent(COMPLET, 'coach')).toBe('programme');
  });
  test('un compte vierge : on reprend au tout premier écran, rien n’est sauté', () => {
    const r = Q.reprise(COMPLET, rep({}));
    expect(r).toEqual({ ecran: 'anciennete', repondus: [] });
  });
  test('L39 — « déjà donné est rempli » ne se dit que si un champ l’est', () => {
    const voix = (r) => Q.vueDe('toi', { rep: r, aDesSeances: true, faits: null }).voix;
    expect(voix(rep({}))).toBeNull();
    expect(voix(rep({ taille_cm: 178 }))).toMatch(/est rempli/);
  });
  test('« Qui es-tu ? » n’est répondu que si le sexe l’est : l’année seule ne le ferme pas', () => {
    expect(Q.ecranRepondu('toi', rep({ date_naissance: '1990-01-01' }))).toBe(false);
    expect(Q.ecranRepondu('toi', rep({ date_naissance: '1990-01-01', sexe: 'homme' }))).toBe(true);
  });
  test('l’objectif sans la phase n’est pas répondu ; « Je ne sais pas » (phase vide confirmée) l’est', () => {
    expect(Q.ecranRepondu('but', rep({ objectif: 'muscle' }))).toBe(false);
    expect(Q.ecranRepondu('but', rep({ objectif: 'muscle', phase: 'seche' }))).toBe(true);
    expect(Q.ecranRepondu('but', rep({ objectif: 'muscle', phase: null, phase_confirmee_le: '2026-11-01T00:00:00Z' }))).toBe(true);
  });
  test('coach et « série récente » n’ont aucun état : jamais répondus (ni en base, ni sur l’appareil)', () => {
    expect(Q.ecranRepondu('coach', rep({ intention: 'progresser', rythme_progression: 'franc' }))).toBe(false);
    expect(Q.ecranRepondu('recente', rep({}))).toBe(false);
    expect(Q.ecranRepondu('raides', rep({ zones_raides: [] }))).toBe(true);        // `[]` = « aucune » : une réponse
    expect(Q.ecranRepondu('raides', rep({ zones_raides: null }))).toBe(false);
  });
  test('le récapitulatif n’est jamais sauté, ni jamais « répondu » ; tout répondu : on reprend au récapitulatif', () => {
    expect(Q.ecranSuivant(['coach', 'recap'], 'coach', ['recap'])).toBe('recap');
    expect(Q.reprise(['anciennete', 'recap'], rep({ anciennete: '1_a_3_ans', historique_declare: 'non_note' })))
      .toEqual({ ecran: 'recap', repondus: ['anciennete'] });
  });
});

// 23/12/2026 (vu en prod) — « Oui » aux supersets se touchait sans effet : la clé de l'écran manquait à la liste des réponses gardées (`CHOIX`), et
// chaque test posait la réponse à la main. Ici, on TOUCHE chaque réponse de chaque écran, et l'écran redessiné doit la porter.
describe('une réponse touchée est gardée, sur tous les écrans', () => {
  const FAITS = { seances: 0 };
  const etats = [];
  ['force', 'muscle', 'les_deux', 'calisthenie', 'forme'].forEach((objectif) => ['commence', '1_a_3_ans', '5_ans_plus'].forEach((depuis) => {
    let rep = Q.reponsesInitiales({ sexe: 'homme' }, {});
    [['depuis', depuis], ['objectif', objectif], ['programme', 'construis']].forEach(([k, v]) => { rep = Q.appliquerChoix(rep, k, v); });
    etats.push(rep);
  }));
  const blocsDe = (id, rep) => ((Q.vueDe(id, { rep, faits: FAITS, aDesSeances: false, profil: {}, textes: {}, erreurs: {} }) || {}).blocs || []);
  test('chaque option et chaque puce change l’écran', () => {
    const avant = global.THReco;
    global.THReco = require('../../v2/js/reco.js');   // les puces des exercices en plus viennent de la reco
    const touchees = {}, muettes = {};
    etats.forEach((rep) => Q.ECRANS.forEach((id) => blocsDe(id, rep).forEach((b) => {
      if (b.type !== 'options' && b.type !== 'puces') return;
      (b.options || []).forEach((o) => {
        if (o.cle === b.valeur || (b.valeurs || []).indexOf(o.cle) >= 0 || o.inactif || o.actif) return;
        const apres = Q.appliquerChoix(rep, b.cle, o.cle);
        touchees[b.cle] = true;
        if (JSON.stringify(blocsDe(id, apres)) === JSON.stringify(blocsDe(id, rep))) muettes[id + ' · ' + b.cle + ' · ' + o.cle] = true;
      });
    })));
    if (avant) global.THReco = avant; else delete global.THReco;
    expect(Object.keys(muettes)).toEqual([]);
    expect(touchees).toMatchObject({ supersets: true, volume: true, isolation: true, coach: true, seances: true, objectif: true });
  });
});
