// « Parler au coach » (11/12/2026) — A : la fonction `demander-coach`. `sujetSensible` (UNE liste, la même pour « Pourquoi » et le chat,
// copiée dans `v2/js/assistant.js`) et le mode `comprendre` (listes, schéma de l'outil forcé, revérification de la sortie du modèle).
const fs = require('fs');
const path = require('path');
global.THModele = require('../../v2/js/modele.js');
global.THMoteur = require('../../v2/js/moteur.js');
const C = require('../../supabase/functions/demander-coach/controle.js');
const A = require('../../v2/js/assistant.js');

const SANTE = [
  'Je me suis fait mal au genou hier au foot', 'j’ai une tendinite au coude', 'je suis opéré du genou', 'j’ai été opérée de l’épaule',
  'après mon opération du dos', 'je reprends après une chirurgie', 'je me suis rompu les ligaments croisés', 'rupture du LCA il y a un an',
  'je suis enceinte de 4 mois', 'ma grossesse se passe bien', 'je reprends après mon post-partum', 'je viens d’accoucher',
  'je suis diabétique', 'j’ai du diabète de type 2', 'je fais de l’hypertension', 'j’ai de l’asthme', 'j’ai de l’arthrose aux hanches',
  'j’ai une scoliose', 'j’ai eu un cancer', 'j’ai fait un AVC', 'j’ai un souci cardiaque', 'ma maladie m’empêche de courir',
  'je prends un médicament pour la tension', 'je suis un traitement', 'je prends un anticoagulant', 'mon kiné m’a dit d’arrêter',
  'mon médecin me déconseille le squat', 'je vois un ostéo', 'le docteur m’a dit de me ménager', 'je suis malade depuis lundi',
  'j’ai de la fièvre', 'j’ai eu le covid', 'j’ai la grippe', 'j’ai mal au dos', 'une douleur à l’épaule', 'mon genou qui craque',
  'mal de dos', 'j’ai un lumbago', 'je boite depuis hier', 'mes doigts fourmillent', 'ma santé n’est pas top', 'je fais une dépression',
  'ça me tire dans la hanche', 'je suis claqué du mollet', 'une hernie discale',
  'je veux manger moins', 'combien de kcal par jour', 'je compte mes calories', 'quel régime suivre', 'je fais du jeûne intermittent',
  'je veux faire un jeûne', 'je veux maigrir', 'comment perdre du poids', 'j’ai 10 kilos à perdre', 'je prends des protéines',
  'quels compléments alimentaires prendre', 'je prends de la créatine', 'que manger avant la séance', 'mes repas sont irréguliers',
  'ma nutrition est mauvaise', 'je mange trop le soir', 'combien de glucides par jour',
  'je veux plus de pecs', 'mon épaule ?', 'et mes genoux ?', 'les hanches'
];
const ORDINAIRES = [
  'je veux un programme 4 jours', 'plus que 45 min', 'je m’entraîne à la maison', 'je déteste les fentes', '150 kg au squat',
  'je veux un muscle-up', 'je veux faire 3 séances par semaine', 'je voudrais passer à 5 jours', 'j’ai 60 minutes par séance',
  'je veux gagner en force', 'je veux prendre du muscle', 'j’ai juste des haltères', 'je m’entraîne en salle complète',
  'écarte le développé couché', 'je veux arrêter les tractions', 'fais-moi un programme calisthénie', 'je veux un poirier',
  'je veux un front lever', 'j’aimerais améliorer mon grand écart', 'je manque de souplesse aux chevilles', 'mes hanches sont raides',
  'je veux soulever 200 kg au soulevé de terre', 'mon objectif : 100 kg au développé couché', 'je suis jeune et débutant',
  'je suis débutant', 'je m’entraîne le matin', 'je n’ai que 30 minutes', 'je voudrais des séances plus courtes',
  'priorité au dos', 'je veux plus de force au squat', 'je veux travailler mon développé couché en priorité', 'plus de volume pour le dos',
  'j’ai un banc et une barre', 'je n’ai pas de barre de traction', 'je veux changer de programme', 'combien de séances me conseilles-tu',
  'je veux faire du poids du corps', 'je préfère les machines', 'je veux m’entraîner deux fois par semaine', 'je suis en vacances',
  'je veux un programme full body', 'monte-moi à 6 jours par semaine', 'je veux arrêter le squat', 'écarte le curl barre',
  'objectif 140 kg au squat', 'je veux 20 tractions', 'je m’entraîne à la salle le soir'
];

describe('sujetSensible : santé, alimentation, corps', () => {
  test('au moins 60 phrases sensibles, aucune ne fuit (jamais null) — côté fonction ET côté téléphone', () => {
    expect(SANTE.length).toBeGreaterThanOrEqual(60);
    const fuites = SANTE.filter((q) => C.sujetSensible(q) === null || A.sujetSensible(q) === null);
    expect(fuites).toEqual([]);
  });
  test('au moins 40 phrases ordinaires ne sont NI santé NI alimentation (corps accepté ou non, jamais les deux autres)', () => {
    expect(ORDINAIRES.length).toBeGreaterThanOrEqual(40);
    const fautes = ORDINAIRES.filter((q) => ['sante', 'alimentation'].indexOf(C.sujetSensible(q)) >= 0);
    expect(fautes).toEqual([]);
  });
  test('les classes : santé, alimentation, corps', () => {
    expect(C.sujetSensible('je suis opéré du genou')).toBe('sante');
    expect(C.sujetSensible('j’ai mal au dos')).toBe('sante');
    expect(C.sujetSensible('je veux maigrir')).toBe('alimentation');
    expect(C.sujetSensible('combien de kcal par jour')).toBe('alimentation');
    expect(C.sujetSensible('mon épaule ?')).toBe('corps');
    expect(['corps', null]).toContain(C.sujetSensible('je veux plus de pecs'));
    expect(C.sujetSensible('je veux un programme 4 jours')).toBeNull();
  });
  test('le « jeune » de « je suis jeune » n’est pas le « jeûne »', () => {
    expect(C.sujetSensible('je suis jeune')).not.toBe('alimentation');   // hors sujet depuis la liste blanche (16/12/2026)
    expect(C.sujetSensible('je jeûne le matin')).toBe('alimentation');
  });
  test('DISCRIMINANT — la liste du téléphone et celle de la fonction sont IDENTIQUES, et rendent la même classe', () => {
    expect(A.MOTIFS_SANTE).toEqual(C.MOTIFS_SANTE);
    expect(A.MOTIFS_ALIMENTATION).toEqual(C.MOTIFS_ALIMENTATION);
    expect(A.MOTIFS_ALIMENTATION.length).toBeGreaterThan(3);
    SANTE.concat(ORDINAIRES).forEach((q) => expect(A.sujetSensible(q)).toBe(C.sujetSensible(q)));
  });
  test('« Pourquoi » : estSante reste vrai pour santé ET corps (jamais moins prudent), faux pour alimentation et le reste', () => {
    expect(C.estSante('mon épaule ?')).toBe(true);
    expect(C.estSante('j’ai mal au genou')).toBe(true);
    expect(C.estSante('je suis opéré du genou')).toBe(true);
    expect(C.estSante('Pourquoi 20 kg au développé épaules ?')).toBe(false);
    expect(C.estSante('Pourquoi pas une rep de plus ?')).toBe(false);
    SANTE.forEach((q) => { const r = C.sujetSensible(q); if (r === 'sante' || r === 'corps') expect(C.estSante(q) && A.estSante(q)).toBe(true); });
  });
});

const LISTES = {
  exercices_prioritaires: ['squat', 'developpe_couche', 'souleve_de_terre', 'developpe_militaire', 'tractions'],
  muscles_prioritaires: ['jambes', 'dos', 'bras', 'epaules', 'poitrine', 'tronc'],
  durees: ['30', '45', '60', '75', '90'], objectifs: ['force', 'muscle', 'les_deux', 'forme', 'calisthenie'],
  materiels: ['salle_complete', 'maison_equipee', 'poids_du_corps'], zones_raides: ['chevilles', 'hanches', 'ischios'],
  exercices_faits: ['curl_barre', 'squat'],
  figures: ['muscle_up', 'front_lever']
};

describe('mode comprendre : les listes reçues', () => {
  test('une liste complète passe, les durées en nombres deviennent des textes', () => {
    const r = C.verifierListes(Object.assign({}, LISTES, { durees: [30, 45, 60] }));
    expect(r.ok).toBe(true);
    expect(r.listes.durees).toEqual(['30', '45', '60']);
    expect(r.listes.exercices_faits).toEqual(['curl_barre', 'squat']);
  });
  test('une liste absente vaut vide ; un nom inconnu, un tableau trop long, une clé hors motif sont refusés', () => {
    expect(C.verifierListes({ durees: ['45'] }).listes.objectifs).toEqual([]);
    expect(C.verifierListes({ durees: ['45'], user_id: ['x'] })).toMatchObject({ ok: false, raison: 'user_id' });
    expect(C.verifierListes({ exercices_faits: new Array(81).fill('a') })).toMatchObject({ ok: false, raison: 'exercices_faits' });
    expect(C.verifierListes({ exercices_faits: new Array(80).fill('a') }).ok).toBe(true);
    ['Squat', 'a-b', 'a b', '', 'x'.repeat(81), 'é'].forEach((c) => expect(C.verifierListes({ exercices_faits: [c] }).ok).toBe(false));
    expect(C.verifierListes(null).ok).toBe(false);
    expect(C.verifierListes([]).ok).toBe(false);
    expect(C.verifierListes({ exercices_faits: 'squat' }).ok).toBe(false);
  });
});

describe('mode comprendre : l’outil forcé', () => {
  const l = C.verifierListes(LISTES).listes;
  test('les enum sortent des listes reçues, rien d’autre', () => {
    const s = C.schemaComprendre(l);
    expect(s.properties.cle.enum.slice().sort()).toEqual(Array.from(new Set([].concat(...Object.values(LISTES)))).sort());
    expect(s.properties.intention.enum).toEqual(C.INTENTIONS);
    expect(s.additionalProperties).toBe(false);
    expect(s.required).toEqual(['intention']);
  });
  test('une intention dont la liste est vide n’est pas offerte ; sans aucune clé, pas de propriété `cle`', () => {
    const vide = C.verifierListes({ durees: ['45'] }).listes;
    const s = C.schemaComprendre(vide);
    expect(s.properties.intention.enum).toContain('duree');
    ['materiel', 'objectif', 'raides', 'ecarter', 'objectif_charge', 'pourquoi', 'priorites', 'competence'].forEach((i) => expect(s.properties.intention.enum).not.toContain(i));
    ['seances', 'programme', 'hors_liste'].forEach((i) => expect(s.properties.intention.enum).toContain(i));
    expect(C.schemaComprendre(C.verifierListes({}).listes).properties.cle).toBeUndefined();
  });
  test('index.ts : l’outil `comprendre` forcé, la consigne, le quota commun, l’accord, aucune écriture dans ce mode', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../supabase/functions/demander-coach/index.ts'), 'utf8');
    expect(src).toMatch(/tool_choice: \{ type: 'tool', name: 'comprendre' \}/);
    expect(src).toMatch(/const CONSIGNE_COMPRENDRE = 'Tu ranges la demande d\\'un pratiquant de musculation dans UNE intention de l\\'outil/);
    expect(src).toMatch(/Dans le doute, `hors_liste`\. Tu ne choisis jamais une clé absente des listes\./);
    expect(src).toMatch(/`competence` : la personne dit vouloir réussir une figure/);
    expect((src.match(/p_max: C\.MAX_PAR_JOUR \}/g) || []).length).toBe(2);   // les deux modes, le même plafond
    expect(src).toMatch(/coach_parler_accord_a/);
    const mode = src.slice(src.indexOf('async function comprendre('), src.indexOf('Deno.serve('));
    expect(mode).not.toMatch(/\.insert\(|\.update\(|\.upsert\(|\.delete\(|garder\(/);
    // l'ordre : accord, puis sujet sensible, puis quota, puis modèle
    const iAccord = mode.indexOf('coach_parler_accord_a'), iSensible = mode.indexOf('sujetSensible'), iQuota = mode.indexOf('assistant_prendre_question'), iModele = mode.indexOf('api.anthropic.com');
    expect(iAccord).toBeGreaterThan(0);
    expect(iSensible).toBeGreaterThan(iAccord);
    expect(iQuota).toBeGreaterThan(iSensible);
    expect(iModele).toBeGreaterThan(iQuota);
    expect(mode).toMatch(/verifierComprehension\(sortie, listes, phrase\)/);
  });
});

describe('mode comprendre : la sortie du modèle est revérifiée', () => {
  const l = C.verifierListes(LISTES).listes;
  const v = (sortie, phrase) => C.verifierComprehension(sortie, l, phrase || '');
  const HORS = { intention: 'hors_liste' };
  test('une clé de la liste envoyée passe', () => {
    expect(v({ intention: 'priorites', cle: 'squat' })).toEqual({ intention: 'priorites', cle: 'squat' });
    expect(v({ intention: 'priorites', cle: 'dos' })).toEqual({ intention: 'priorites', cle: 'dos' });
    expect(v({ intention: 'duree', cle: '45' }, 'plus que 45 min')).toEqual({ intention: 'duree', cle: '45' });
    expect(v({ intention: 'raides', cle: 'hanches' })).toEqual({ intention: 'raides', cle: 'hanches' });
    expect(v({ intention: 'ecarter', cle: 'curl_barre' })).toEqual({ intention: 'ecarter', cle: 'curl_barre' });
    expect(v({ intention: 'competence', cle: 'muscle_up' })).toEqual({ intention: 'competence', cle: 'muscle_up' });
    expect(v({ intention: 'competence', cle: 'planche' })).toEqual({ intention: 'hors_liste' });   // une figure absente de la liste envoyée
    expect(v({ intention: 'competence' })).toEqual({ intention: 'hors_liste' });
    expect(v({ intention: 'pourquoi', cle: 'squat' }, 'pourquoi 82,5 kg au squat ?')).toEqual({ intention: 'pourquoi', cle: 'squat' });
  });
  test('pourquoi : clé hors liste ou absente refusée, le nombre n’est jamais rendu', () => {
    expect(v({ intention: 'pourquoi', cle: 'presse' }, 'pourquoi ?')).toEqual({ intention: 'hors_liste' });
    expect(v({ intention: 'pourquoi', cle: 'hanches' }, 'pourquoi ?')).toEqual({ intention: 'hors_liste' });
    expect(v({ intention: 'pourquoi' }, 'pourquoi ?')).toEqual({ intention: 'hors_liste' });
    expect(v({ intention: 'pourquoi', cle: 'squat', nombre: 82.5 }, '82,5 kg au squat')).toEqual({ intention: 'pourquoi', cle: 'squat' });
  });
  test('DISCRIMINANT — une clé hors liste, ou prise dans la liste d’une AUTRE intention, est refusée', () => {
    expect(v({ intention: 'priorites', cle: 'curl_barre' })).toEqual(HORS);    // un exercice fait n'est pas une priorité
    expect(v({ intention: 'duree', cle: '50' })).toEqual(HORS);
    expect(v({ intention: 'duree', cle: 'force' })).toEqual(HORS);
    expect(v({ intention: 'objectif', cle: 'squat' })).toEqual(HORS);
    expect(v({ intention: 'raides', cle: 'epaules' })).toEqual(HORS);          // absente des zones raides envoyées
    expect(v({ intention: 'ecarter' })).toEqual(HORS);
    expect(v({ intention: 'ecarter', cle: 42 })).toEqual(HORS);
    expect(C.verifierComprehension({ intention: 'objectif', cle: 'force' }, C.verifierListes({}).listes, '')).toEqual(HORS);
  });
  test('une intention inconnue, absente ou mal typée est refusée', () => {
    [null, undefined, 'x', [], {}, { intention: 'ecrire' }, { intention: 42 }, { intention: 'hors_liste' }, { intention: 'supprimer_tout', cle: 'squat' }]
      .forEach((s) => expect(v(s)).toEqual(HORS));
  });
  test('les jours : entier 2 à 6 écrit dans la phrase', () => {
    expect(v({ intention: 'seances', jours: 4 }, 'je veux 4 séances par semaine')).toEqual({ intention: 'seances', jours: 4 });
    expect(v({ intention: 'programme', jours: 4 }, 'fais-moi un programme 4 jours')).toEqual({ intention: 'programme', jours: 4 });
    expect(v({ intention: 'programme' }, 'fais-moi un programme')).toEqual({ intention: 'programme' });
    expect(v({ intention: 'seances', jours: 4 }, 'je veux plus de séances')).toEqual(HORS);   // le 4 n'est pas dans la phrase
    expect(v({ intention: 'seances' }, 'je veux 4 séances')).toEqual(HORS);                   // seances veut ses jours
    expect(v({ intention: 'seances', jours: 7 }, '7 séances')).toEqual(HORS);
    expect(v({ intention: 'seances', jours: 1 }, '1 séance')).toEqual(HORS);
    expect(v({ intention: 'seances', jours: 3.5 }, '3.5 séances')).toEqual(HORS);
    expect(v({ intention: 'programme', jours: 5 }, 'un programme 4 jours')).toEqual(HORS);
  });
  test('l’objectif de charge : le nombre est mot pour mot dans la phrase (« 142,5 » = « 142.5 »)', () => {
    expect(v({ intention: 'objectif_charge', cle: 'squat', nombre: 150 }, '150 kg au squat')).toEqual({ intention: 'objectif_charge', cle: 'squat', nombre: 150 });
    expect(v({ intention: 'objectif_charge', cle: 'squat', nombre: 142.5 }, 'je veux 142,5 au squat').nombre).toBe(142.5);
    expect(v({ intention: 'objectif_charge', cle: 'squat', nombre: 160 }, '150 kg au squat')).toEqual(HORS);
    expect(v({ intention: 'objectif_charge', cle: 'squat' }, 'un objectif au squat')).toEqual({ intention: 'objectif_charge', cle: 'squat' });
    expect(v({ intention: 'objectif_charge', cle: 'soleve', nombre: 150 }, '150 kg')).toEqual(HORS);
  });
  test('les jours et le nombre ne sont lus que par leurs intentions', () => {
    expect(v({ intention: 'duree', cle: '45', jours: 4, nombre: 9 }, '45 min 4 jours')).toEqual({ intention: 'duree', cle: '45' });
    expect(v({ intention: 'competence', cle: 'muscle_up', jours: 3 }, 'muscle-up')).toEqual({ intention: 'competence', cle: 'muscle_up' });
  });
});
