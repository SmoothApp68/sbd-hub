/** @jest-environment node */
//
// 49-U9 — LA VOIX DU COACH (MOTEUR §20, §20.2).
//
//   1. LE FORMATEUR (`modele.js`) : charges, reps, dates relatives — le seul,
//      appelé par le moteur ET le plan.
//   2. LA GARDE DE LA VOIX : toutes les phrases que le coach PRODUIT, sur les
//      trois fichiers de cas qui figent du texte et sur des plans générés,
//      passent les règles du §20.2. Une phrase qui les viole fait échouer le
//      test avec sa famille, la règle, et la phrase.
//   3. Les textes qu'aucun test ne figeait : « retour à ta charge de
//      travail », « la montée a tenu à … », « la montée continue », et l'en-tête
//      de forme inhabituelle, lu directement sur `enteteDeDisposition`.

// ⚠️ LE FUSEAU AVANT TOUTE DATE : « mardi » se compte en jours du calendrier
// LOCAL, et le passage à l'heure d'hiver (25/10/2026) doit être éprouvé.
process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/bilan.js');   // 124 : le bilan de bloc compte par `THBilan`
require('../../v2/js/profil.js');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/periode.js');   // MOTEUR §9.51 ter : le moteur lit `THPeriode` (comme index.html, qui le charge avant lui)
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const NB = ' ';
const CONSIGNES = require('./fixtures/consigne-48b7.json');
const CONSTATS = require('./fixtures/constat-48b6b.json');
const REACTION = require('./fixtures/reaction-49r1.json');

// ── 1. LE FORMATEUR ─────────────────────────────────────────────────────────
describe('§20.2 — le formateur de la voix (`modele.js`)', () => {
  const REF = '2026-09-20T10:00:00+02:00';   // un dimanche
  test('`quand` : aujourd\'hui, le nom du jour de 1 à 6 jours, sinon la date', () => {
    expect(Modele.quand('2026-09-20T07:00:00+02:00', REF)).toBe('aujourd\'hui');
    expect(Modele.quand('2026-09-19T23:30:00+02:00', REF)).toBe('samedi');          // 1 jour
    expect(Modele.quand('2026-09-14T10:00:00+02:00', REF)).toBe('lundi');           // 6 jours
    expect(Modele.quand('2026-09-13T10:00:00+02:00', REF)).toBe('le 13' + NB + 'sept.');  // 7 jours
  });
  test('`quand` en tête de phrase : la majuscule', () => {
    expect(Modele.quand('2026-09-15T10:00:00+02:00', REF, true)).toBe('Mardi');
    expect(Modele.quand('2026-09-20T10:00:00+02:00', REF, true)).toBe('Aujourd\'hui');
    expect(Modele.quand('2026-09-13T10:00:00+02:00', REF, true)).toBe('Le 13' + NB + 'sept.');
  });
  test('`quand` : un changement de mois ne change rien au compte', () => {
    expect(Modele.quand('2026-09-29T18:00:00+02:00', '2026-10-02T09:00:00+02:00')).toBe('mardi');
    expect(Modele.quand('2026-08-31T18:00:00+02:00', '2026-09-07T09:00:00+02:00')).toBe('le 31' + NB + 'août');
  });
  test('`quand` : un changement d\'heure (25/10/2026) ne décale pas le jour', () => {
    // Samedi 24 à 23 h 30 (heure d'été), lundi 26 à 0 h 30 (heure d'hiver) :
    // 49 heures, mais DEUX jours du calendrier.
    expect(Modele.quand('2026-10-24T23:30:00+02:00', '2026-10-26T00:30:00+01:00')).toBe('samedi');
    // Et le passage à l'heure d'été (29/03/2026) : 23 h dans la journée.
    expect(Modele.quand('2026-03-28T00:30:00+01:00', '2026-03-29T23:30:00+02:00')).toBe('samedi');
    expect(Modele.quand('2026-03-22T12:00:00+01:00', '2026-03-29T12:00:00+02:00')).toBe('le 22' + NB + 'mars');
  });
  test('`quand` sans référence : la date absolue — jamais l\'horloge', () => {
    expect(Modele.quand('2026-09-13T10:00:00+02:00')).toBe('le 13' + NB + 'sept.');
    expect(Modele.quand(null, REF)).toBe('');
  });
  test('`chargeFois`, `charge`, `serie` : la charge d\'abord, avec kg, la virgule', () => {
    expect(Modele.chargeFois(127.5, 5)).toBe('127,5' + NB + 'kg' + NB + '×' + NB + '5');
    expect(Modele.charge(125)).toBe('125' + NB + 'kg');
    expect(Modele.charge(null)).toBe('le cran au-dessus');
    expect(Modele.serie(125, [4, 4, 4])).toBe('125' + NB + 'kg' + NB + '×' + NB + '4, 4, 4');
    expect(Modele.serie(20.25, [8])).toBe('20,25' + NB + 'kg' + NB + '×' + NB + '8');
  });
});

// ── 2. LA GARDE DE LA VOIX ─────────────────────────────────────────────────
//
// Les règles du §20.2, lues sur chaque phrase produite :
//   · « palier » n'apparaît jamais ;
//   · « le moteur » n'apparaît jamais ;
//   · un « ? » seulement dans la phrase de seconde charge (le choix entre
//     deux charges, R2) ;
//   · un « × » toujours précédé de « kg » — ou du cran sans chiffre (« le
//     cran au-dessus × 10 »), que la table garde tel quel ;
//   · aucune date au format absolu pour une séance à 6 jours ou moins de la
//     référence.
const MOIS = Modele.MOIS_COURTS;
const jourLocal = (iso) => { const d = new Date(iso); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
const absolue = (iso) => { const d = new Date(iso); return d.getDate() + NB + MOIS[d.getMonth()]; };
const SECONDE_CHARGE = /, si tu te sens bien \?$/;

const REGLES_181 = require('./fixtures/voix-regles-181.json');
const motifDe = (i, attendu) => {
  const r = REGLES_181.interdits[i];
  if (r.motif.indexOf(attendu) < 0) throw new Error('voix-regles-181.json : l\'ordre a changé, le motif ' + i + ' n\'est plus « ' + attendu + ' »');
  // \b ne voit pas « é » comme une lettre : « validé\b », « régularité\b », « bien joué\b » ne se déclenchaient jamais.
  // Les bords du motif deviennent des bords de LETTRES (accents compris).
  const lettre = '[\\wÀ-ÿ]';
  const motif = r.motif.replace(/^\\b/, '(?<!' + lettre + ')').replace(/\\b$/, '(?!' + lettre + ')').replace(/\\w\*/g, lettre + '*');
  return new RegExp(motif, r.drapeaux);
};
// PR 4a (MOTEUR §9.47) — le lexique FERMÉ du verbe de la consigne : les motifs interdits (fixtures/voix-verbes-162.json), balayés sur CHAQUE phrase produite.
const VERBES_162 = require('./fixtures/voix-verbes-162.json').interdits.map((r) => ({ nom: 'le verbe : ' + r.regle, re: new RegExp(r.motif, r.drapeaux) }));
const AUTRES_REGLES = [
  { nom: 'un compliment (« bravo », principe 5 : un fait)', re: motifDe(2, 'bravo') },
  { nom: 'du jargon du moteur (« rampe », « bascule », « étirement », « niveau validé »)', re: motifDe(3, 'rampe') },
  { nom: 'l’assiduité ou une absence (CADRAGE §3.1 bis)', re: motifDe(5, 'assidu') },
  { nom: 'un ordre ou un reproche (« il faut », « tu dois »…)', re: motifDe(6, 'il faut') },
  { nom: '« vous » (principe 4 : « tu »)', re: motifDe(7, 'vous') },
  { nom: 'un point décimal (MOTEUR §20.2 règle 1 : la virgule)', re: motifDe(8, '\\d+\\.\\d+') },
  { nom: 'une comparaison à une autre personne (CADRAGE §3)', re: motifDe(13, 'que les autres') },
  { nom: '« la science » / « les études » (un réglage n’est pas la science)', re: motifDe(14, 'la science') }
];
// Les 15 motifs du fichier : palier, le moteur, ×, ?, 1RM et max sont appliqués dans `reglesViolees`, les huit ci-dessus
// par la table, et « cran » (index 4) est ADMIS (D2, 28/10/2026 : mot du produit) — le test « 181 » compte les motifs.
const MOTIF_ADMIS = motifDe(4, 'crans?');

function reglesViolees(phrase, famille, dates, reference) {
  const t = String(phrase);
  const v = [];
  if (/palier/i.test(t)) v.push('« palier »');
  if (/le moteur/i.test(t)) v.push('« le moteur »');
  // 53-1 (MOTEUR §9.10, CLAUDE.md §7) — un maximum estimé ne se dit jamais :
  // l'estimation du report reste en coulisse.
  // 55-1 (MOTEUR §9.23) faisait une exception pour la médaille (« 1RM estimé :
  // ≈ 147 kg. ») ; 120 (D1, 16/10/2026) la retire : la force estimée sort des
  // records et des médailles. Plus aucune famille ne dit un 1RM.
  // 181 (B-M4) — « max » : les figures disent « Ton dernier max : 20 s » (la tenue la plus longue, 149) ; la
  // contradiction relevée par l'audit du 28/10/2026 se tranche ainsi — « max » est permis dans la famille 'figures' et
  // nulle part ailleurs ; 1RM, e1RM, « maximum » restent interdits partout.
  if (/\b1\s?RM\b|\be1RM\b|\bmaximum\b|\bmaximale?\b/i.test(t) || (famille !== 'figures' && /\bmax\b/i.test(t))) {
    v.push('un maximum (« 1RM », « max »)');
  }
  // 181 : la carte PROPOSE (VOIX-V1 principe 6 : « une question quand le coach propose ») — « Une série de plus ? »,
  // « Une dégressive après ta dernière série ? » : un seul « ? », en fin de phrase, famille 'carte' seulement.
  const questionDeCarte = famille === 'carte' && t.indexOf('?') === t.length - 1 && t.split('?').length === 2;
  if (t.indexOf('?') >= 0 && !questionDeCarte && !(famille === 'réaction' && SECONDE_CHARGE.test(t) &&
      t.indexOf('?') === t.length - 1)) v.push('un « ? » hors du choix entre deux charges');
  // 181 (B-M4) — les règles de VOIX-V1 et du CADRAGE que la garde ne lisait pas : les motifs et leurs faux positifs
  // réels sont dans fixtures/voix-regles-181.json (audit du 28/10/2026). « cran » (index 4) est un mot du produit (D2).
  AUTRES_REGLES.forEach((r) => { if (r.re.test(t)) v.push(r.nom); });
  VERBES_162.forEach((r) => { if (r.re.test(t)) v.push(r.nom); });
  for (let i = t.indexOf('×'); i >= 0; i = t.indexOf('×', i + 1)) {
    const avant = t.slice(0, i).replace(/[\s ]+$/, '');
    // 50-1 : « Poids du corps × 8 » — au poids du corps, la charge est le corps.
    if (!/kg$/.test(avant) && !/Poids du corps$/.test(avant) && !/cran (au-dessus|en dessous|du dessus)$/i.test(avant)) {
      v.push('un « × » sans « kg » devant');
      break;
    }
  }
  (dates || []).forEach((d) => {
    if (!d || !reference) return;
    const ecart = Math.round((jourLocal(reference) - jourLocal(d)) / 86400000);
    if (ecart >= 0 && ecart <= 6 && t.indexOf(absolue(d)) >= 0) {
      v.push('la date absolue « ' + absolue(d) + ' » pour une séance à ' + ecart + ' jour(s)');
    }
  });
  return v;
}

// Tout le texte d'une feuille « Pourquoi » (moteur), d'un en-tête, etc.
function textesDe(o) {
  const out = [];
  (function marcher(x) {
    if (x === null || x === undefined) return;
    if (typeof x === 'string') { if (x) out.push(x); return; }
    if (Array.isArray(x)) { x.forEach(marcher); return; }
    if (typeof x === 'object') Object.keys(x).forEach((k) => marcher(x[k]));
  })(o);
  return out;
}

const plusJours = (iso, n) => new Date(new Date(iso).getTime() + n * 86400000).toISOString();

describe('§20.2 — la garde de la voix : toutes les phrases produites', () => {
  const vues = [];          // { famille, source, phrase, dates, reference }
  const noter = (famille, source, phrases, dates, reference) => {
    (Array.isArray(phrases) ? phrases : [phrases]).forEach((p) => {
      if (p === null || p === undefined || p === '') return;
      vues.push({ famille, source, phrase: String(p), dates, reference });
    });
  };

  // (a) L'en-tête et la feuille, sur les 47 cas — à la référence du fichier
  // (`avant`, 7 jours après la dernière séance), puis à 2 jours de la dernière
  // séance : c'est là que « mardi » doit remplacer la date.
  CONSIGNES.forEach((c) => {
    const k = M.consignePour(c.seances, c.avant, { reglage: c.reglage, equipement: c.equipement, correction: c.correction });
    const f = k.fondement || {};
    const dates = [f.date, f.test && f.test.date, f.zoneFigee && f.zoneFigee.date].filter(Boolean);
    const proche = f.date ? plusJours(f.date, 2) : c.avant;
    [c.avant, proche].forEach((ref) => {
      const l = M.libellesConsigne(k, ref);
      noter('en-tête', 'consigne-48b7 ' + c.id, l.jaune.concat([l.gris]), dates, ref);
      noter('feuille', 'consigne-48b7 ' + c.id, textesDe(M.pourquoiConsigne(k, c.reglage, ref)), dates, ref);
    });
  });

  // (b) Le constat, sur les 17 cas — à la référence du fichier (le jour de la
  // séance), puis à 3 jours de la séance d'avant.
  CONSTATS.forEach((c) => {
    const o = { reglage: c.reglage, equipement: c.equipement, correction: null };
    const a = M.consignePour(c.seances, c.avant, o);
    const b = M.consignePour(c.seances.concat([c.seanceDuJour]), c.apres, o);
    const fa = a.fondement || {};
    const dates = [fa.date, fa.test && fa.test.date].filter(Boolean);
    [c.seanceDuJour.debut, fa.date ? plusJours(fa.date, 3) : c.seanceDuJour.debut].forEach((ref) => {
      noter('constat', 'constat-48b6b ' + c.id, textesDe(M.constatDe(a, b, c.reglage, c.cranSuivant, ref)), dates, ref);
    });
  });

  // (c) La réaction, pas après pas, sur les 55 cas du fichier.
  REACTION.reaction.forEach((c) => {
    const k = c.consigne;
    const consigne = { etat: k.etat, zone: k.zone === null ? null : k.zone.nom, palier: k.palier,
      n: k.n, ligne: k.ligne, haut: k.haut };
    const faites = c.faites.map((s) => ({ charge_kg: s.charge, reps: s.reps, rpe: s.rpe === undefined ? null : s.rpe, ressenti: null }));
    for (let i = 0; i <= faites.length; i++) {
      const r = M.reactionPour(consigne, faites.slice(0, i), c.contexte);
      if (r.message) noter('réaction', 'reaction-49r1 ' + c.id, M.phraseReaction(r.message, consigne.zone));
    }
  });

  // (d) Des PLANS GÉNÉRÉS : chaque consigne du fichier, en séance, sous des
  // gestes qui font parler le coach (propositions, montées, retours, constat).
  const AVANT = '2026-09-26T10:00:00+00:00';
  const APRES = '2026-09-26T12:00:00+00:00';
  const GESTES = [['plan', 'plan', 'plan', 'plan'], ['+3', 'accepte', 'plan', 'plan'],
    ['+5', 'accepte', 'accepte', 'plan'], ['+3', 'bas', 'plan', 'plan'], ['+3', 'refuse', 'plan', 'plan']];
  CONSIGNES.forEach((c) => {
    const opts = { reglage: c.reglage, equipement: c.equipement, correction: c.correction };
    const k = M.consignePour(c.seances, c.avant, opts);
    const obj = { consigne: k, libelles: M.libellesConsigne(k, AVANT),
      contexte: M.contexteReaction(c.seances, c.avant, k, c.equipement, null) };
    GESTES.forEach((gestes) => {
      let n = 0;
      const id = () => 'x-s' + (++n);
      let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
      se = S.ajouterExercice(se, 'x', id, { series: 4 });
      const paris = [];
      const entrees = () => {
        const travail = se.exercices[0].series.filter((s) => S.typeDe(s) === 'travail');
        const fini = travail.every((s) => S.partEnBase(s));
        let suites = {};
        if (fini) {
          const tous = c.seances.concat(M.contratDe([{ seance: { debut: AVANT }, series: travail }], null, 'charge_reps'));
          const apres = M.consignePour(tous, APRES, opts);
          suites = { x: { consigne: apres, cranSuivant: apres.palier === null || apres.palier === undefined
            ? null : M.chargeVoisine(tous, APRES, apres.palier, c.equipement, 1) } };
        }
        return { seance: { id: 'S', debut: AVANT, edition: false, exercices: se.exercices },
          consignes: { x: obj }, reglage: c.reglage, paris: paris.slice(), suites };
      };
      const lire = () => {
        const x = T.planDeSeance(entrees()).exercices[0];
        const dates = [k.fondement && k.fondement.date].filter(Boolean);
        noter('en-tête', 'plan ' + c.id, (x.entete ? x.entete.jaune : []).concat([x.entete && x.entete.gris]), dates, AVANT);
        noter('feuille', 'plan ' + c.id, [x.donc].concat(textesDe(x.pourquoi)), dates, AVANT);
        if (x.message) noter('réaction', 'plan ' + c.id, x.message.phrase);
        if (x.constat) noter('constat', 'plan ' + c.id, [x.constat.verdict, x.constat.suite], dates, AVANT);
        return x;
      };
      gestes.forEach((g, i) => {
        const x = lire();
        const l = x.lignes && x.lignes[i];
        if (!l || l.role === 'hors') return;
        const charge = l.charge === null || l.charge === undefined ? (k.palier || 20) + 2.5 : l.charge;
        const vise = l.vise === null || l.vise === undefined ? (l.fourchette ? l.fourchette[0] : 5) : l.vise;
        const reps = g === '+3' ? vise + 3 : g === '+5' ? vise + 5 : g === 'bas' ? 1 : vise;
        const kg = g === 'refuse' ? charge - 2.5 : charge;
        se = S.modifierSerie(se, 0, i, { charge_kg: kg, reps: reps });
        se = S.valider(se, 0, i, new Date('2026-09-26T10:30:00Z'));
        const y = T.planDeSeance(entrees()).exercices[0];
        const q = y.paris && y.paris[i];
        if (q) paris.push(Object.assign({}, q, { set_observe: se.exercices[0].series[i].id }));
      });
      lire();
    });
  });

  // (e) MOTEUR §9.15 (49-U10) — les chauffes et la dégressive : les 32 cas du
  // fichier, ce que la règle rend, et la note de la feuille sur un plan dont la
  // routine prévoit plus de chauffes que la table.
  const CHAUFFES = require('./fixtures/cas-49u10-chauffes.json');
  CHAUFFES.chauffes.forEach((c) => {
    const r = M.chauffesDe(c.entree);
    noter('chauffes', 'cas-49u10 ' + c.id, [r.phrase, r.phrase_proposition]);
  });
  // 237 (§9.41) — les propositions : la phrase des charges et le Pourquoi (quatre cas, comme les quatre d'avant).
  [{ equipement: 'barre', reference: 100, e1rm: 120, premier: true },
   { equipement: 'barre', reference: 180, premier: true, sol: true },
   { equipement: 'poulie', reference: 30, premier: true, premierExercice: true, isolation: true, cran: 2.5 },
   { equipement: 'machine', reference: 80, premier: true, cran: 5, peuDeTemps: false }].forEach((en, k) => {
    const r = M.propositionDeChauffes(en);
    noter('chauffes', 'proposition 237 ' + k, [r.phrase, M.pourquoiDesChauffes(r)]);
  });
  CHAUFFES.degressives.forEach((c) => noter('chauffes', 'cas-49u10 ' + c.id, M.degressiveDe(c.entree).phrase));
  (() => {
    let n = 0;
    const id = () => 'w-s' + (++n);
    let se = S.creer({ id: 'W', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'developpe_couche_barre', id, { series: 2 });
    se = S.insererChauffes(se, 0, [[0, 10], [0, 6], [0, 3], [0, 1], [0, 1]], id);
    const k = { etat: 'progression', zone: 'force', palier: 125, niveau: 5, n: 2,
      ligne: { charge: 125, vise: 5 }, haut: null, fondement: {} };
    const x = T.planDeSeance({ seance: { id: 'W', debut: '2026-09-26T10:00:00+00:00', edition: false, exercices: se.exercices },
      consignes: { developpe_couche_barre: { consigne: k, libelles: M.libellesConsigne(k) } },
      catalogue: { developpe_couche_barre: { equipement: 'barre', muscles_primaires: ['pectoraux'] } },
      paris: [] }).exercices[0];
    noter('chauffes', 'plan 49-U10', [x.chauffes && x.chauffes.phrase, x.pourquoi && x.pourquoi.chauffes]);
  })();

  // (f) MOTEUR §9.2 bis (49-U12) — la chute : l'en-tête et la feuille des 23
  // cas, à la référence du cas puis à 1 jour de la dernière séance (« Mardi »).
  require('./fixtures/cas-49u12-chute.json').cas.forEach((c) => {
    const k = M.consignePour(c.seances, c.avant, { reglage: c.reglage, equipement: c.equipement, correction: null });
    const d = k.fondement && k.fondement.date;
    [c.avant, d ? plusJours(d, 1) : c.avant].forEach((ref) => {
      const l = M.libellesConsigne(k, ref);
      noter('chute', 'cas-49u12 ' + c.id, l.jaune.concat([l.gris]), [d].filter(Boolean), ref);
      noter('chute', 'cas-49u12 ' + c.id, textesDe(M.pourquoiConsigne(k, c.reglage, ref)), [d].filter(Boolean), ref);
    });
  });

  // (f bis) C6 (13/12/2026, I68 amendé) — le cran qu'aucun test ne tiendrait : « De 9 à 11,5 kg, c'est +28 % : environ 10 reps d'écart. Je ne propose pas de test à ce cran : les
  // reps montent d'abord. » — jouée en feuille, à deux références de date, pour que la garde des mots interdits (« échec »,
  // « bravo »…) la couvre.
  (() => {
    const jours = ['2026-09-23', '2026-09-30', '2026-10-07'];
    const seances = jours.map((j) => ({ debut: j + 'T18:00:00+00:00', palier: 9,
      series: [1, 2, 3].map(() => ({ charge_kg: 9, reps: 12, rpe: null, ressenti: null, role: 'palier' })) }));
    const k = M.consignePour(seances, '2026-10-10T10:00:00+00:00', { reglage: 'franc', equipement: 'machine', correction: null, mesure: 'charge_reps',
      salle: { materiel: 'machine', charges: [7, 9, 11.5, 14] } });
    ['2026-10-10T10:00:00+00:00', '2026-10-09T10:00:00+00:00'].forEach((ref) => {
      const l = M.libellesConsigne(k, ref);
      noter('cran intenable', 'C6 ' + ref, l.jaune.concat([l.gris]), [jours[2] + 'T18:00:00+00:00'], ref);
      noter('cran intenable', 'C6 ' + ref, textesDe(M.pourquoiConsigne(k, 'franc', ref)), [jours[2] + 'T18:00:00+00:00'], ref);
    });
  })();

  // (g) MOTEUR §12.9 (49-U13) — le compteur de stagnation : la phrase des 14
  // cas, et des meilleurs décimaux, de 4 à 12 séances, avec et sans « plus long
  // que d'habitude ».
  require('./fixtures/cas-49u13-compteur.json').cas.forEach((c) => {
    const r = M.compteurDe(c.seances, c.avant, { reglage: c.reglage, equipement: c.equipement, correction: null, toutes: true, pasImpose: 4 });   // I283 : le seuil des cas du simulateur
    noter('compteur', 'cas-49u13 ' + c.id, M.phraseCompteur(r, c.blocages_termines === null ? undefined : c.blocages_termines));
  });
  [4, 5, 9, 12].forEach((k) => [[122.5, 6], [16, 10], [275.7, 12]].forEach(([kg, n]) => {
    noter('compteur', 'compteur ' + k, M.phraseCompteur({ compteur: k, meilleur: { palier: kg, niveau: n } }));
    noter('compteur', 'compteur ' + k, M.phraseCompteur({ compteur: k, meilleur: { palier: kg, niveau: n } }, [1, 1, 1, 1, 1, 1, 1, 1]));
  }));

  // (h) MOTEUR §14.4 (49-U14) — l'escalier : la carte (les 16 cas de détection,
  // phrase et détail), la consigne allégée (14 cas, en-tête et gris), les trois
  // bandeaux de période et celui du refus. Aucun « ? » : le coach suggère, il ne
  // demande pas pourquoi.
  const ESC = require('./fixtures/cas-49u14-semaine-allegee.json');
  ESC.detection.forEach((c) => {
    const b = M.blocageGeneralise(c.jours, c.date);
    if (b) noter('escalier', 'cas-49u14 ' + c.id, [M.phraseCarte(b.cites), M.DETAIL_CARTE]);
  });
  ESC.consigne_allegee.forEach((c) => {
    const k = c.consigne;
    const a = M.consigneAllegee({ etat: k.etat, zone: k.zone[0], ligne: { charge: k.ligne[0], vise: k.ligne[1] },
      haut: k.haut ? { charge: k.haut[0], vise: k.haut[1], k: k.haut[2] } : null }, c.series_routine);
    noter('escalier', 'cas-49u14 ' + c.id, [M.phraseAllegee(a), M.detailAllegee(a)]);
  });
  ESC.bandeau.forEach((b) => noter('escalier', 'bandeau ' + b.acceptee_le, [M.bandeauAllegee(M.finAllegee(b.acceptee_le))]));
  noter('escalier', 'refus', [M.PHRASE_REFUS]);

  // (i) MOTEUR §14.5 (49-U15) — le blocage isolé : les 3 cartes de schéma
  // (phrase, détail, deux boutons), la phrase de la sèche, celle du silence,
  // et les 2 replis trouvés — à la référence du cas, puis à 3 jours de la
  // séance du repli : « mardi » doit y remplacer la date. Aucun « palier ».
  const ISO = require('./fixtures/cas-49u15-blocage-isole.json');
  ISO.schema.forEach((c) => {
    const k = M.carteSchema(c.zone, { palier: c.meilleur[0], niveau: c.meilleur[1] }, c.compteur, c.autres_avancent, 'force');
    noter('escalier isolé', 'cas-49u15 ' + c.id, [k.phrase, k.detail, k.oui, k.non]);
    // 26/11/2026 — le même détail à qui n'est ni en Force ni en Les deux : sans « En force ».
    const k2 = M.carteSchema(c.zone, { palier: c.meilleur[0], niveau: c.meilleur[1] }, c.compteur, c.autres_avancent, 'muscle');
    noter('escalier isolé', 'cas-49u15 ' + c.id + ' muscle', [k2.phrase, k2.detail, k2.oui, k2.non]);
  });
  noter('escalier isolé', 'sèche', [M.phraseSeche({ compteur: 4, meilleur: { palier: 27, niveau: 12 }, blocages: [] })]);
  noter('escalier isolé', 'silence', [M.phraseCompteur({ compteur: 12, meilleur: { palier: 80, niveau: 10 }, blocages: [] })]);
  // (j) MOTEUR §14.7 (49-U17) — la série de plus : les 4 cartes (phrase,
  // détail, deux boutons) et le gris qui suit l'acceptation. Les muscles par
  // leurs noms au catalogue.
  require('./fixtures/cas-49u17-serie-de-plus.json').carte.forEach((c, i) => {
    const k = M.carteSerieDePlus({ palier: c.meilleur[0], niveau: c.meilleur[1] }, c.compteur, { ajoute: 170, seance: i % 2 ? 3900 : null });
    noter('carte', 'cas-49u17 carte ' + (i + 1), [k.phrase, k.detail, k.oui, k.non]);
  });
  // 25/12/2026 — les essais du coach (repos, série, dégressive) : la carte du repos, où en est l'essai, le retrait et chacune de ses raisons.
  const bas = { palier: 27, niveau: 10 }, haut = { palier: 27, niveau: 11 }, lourd = { palier: 29, niveau: 9 };
  [{ reel: 72, regle: 120, propose: 120 }, { reel: 72, regle: null, propose: 120 }, { reel: 72, regle: 60, propose: 120 }].forEach((r) => {
    const k = M.carteDuRepos(bas, 4, r);
    noter('carte', 'carte du repos', [k.phrase, k.detail, k.oui, k.non]);
  });
  ['repos', 'serie_de_plus', 'degressive'].forEach((marche) => {
    noter('essai du coach', marche, [{ etat: 'essai', k: 1, n: 4, repos: 120 }, { etat: 'gardee', avant: bas, maintenant: haut }, { etat: 'gardee', avant: bas, maintenant: lourd },
      { etat: 'gardee', avant: null, maintenant: haut }].map((o) => M.phraseDeLEssai(Object.assign({ marche }, o))).filter(Boolean));
    if (marche === 'repos') return;
    ['sans_effet', 'tour'].concat(Object.keys(M.RAISONS_DU_RETRAIT)).forEach((raison) => {
      [null, { palier: 25, niveau: 12 }].forEach((repli) => [true, false].forEach((suite) => {
        const r = M.phraseDuRetrait({ marche, raison, n: 4, meilleur: haut, repli, suite });
        noter('essai du coach', 'retrait ' + raison, [r.titre, r.gris]);
      }));
    });
  });
  ISO.repli.filter((c) => c.attendu).forEach((c) => {
    const r = M.repliEscalier(c.seances, c.avant, { palier: c.meilleur[0], niveau: c.meilleur[1] }, c.zone);
    noter('escalier isolé', 'cas-49u15 ' + c.id, [M.phraseRepli(r, c.avant)], [r.debut], c.avant);
    const proche = plusJours(r.debut, 3);
    noter('escalier isolé', 'cas-49u15 ' + c.id + ' à 3 jours', [M.phraseRepli(r, proche)], [r.debut], proche);
  });

  // (i bis) MOTEUR §9.29 — la ligne « Ta routine fixe cet exercice en… » du « Pourquoi », dans tous ses modes (25/12/2026 : elle disait « ton palier », aucune garde ne la lisait).
  M.ZONES.forEach((z) => [{ mode: 'zone' }, { mode: 'zone', origine: 'aujourdhui' }, { mode: 'moteur' }, { mode: 'moteur', perimee: true }, {}].forEach((x) => [true, false].forEach((fait) =>
    noter('ligne de routine', z.cle + ' ' + (x.mode || 'sans mode'), [M.pourquoiPlan(Object.assign({ zone: z.cle, n: 3 }, x), fait)]))));

  // (k) MOTEUR §13.6 (49-U20) — les frères : la phrase des 10 cas (7 en ont
  // une), sans « avant » et avec la flèche. Le nom du frère est libre (son nom
  // au catalogue) : la règle du « × » vaut pour ses deux chiffres.
  const FR = require('./fixtures/cas-49u20-freres.json');
  const mFr = (m) => (m ? { palier: m[0], niveau: m[1] } : null);
  const vFr = (l) => l.map((v) => ({ debut: v.debut, zone: v.zone, progres: v.progres, meilleur: mFr(v.meilleur) }));
  FR.cas.forEach((c) => {
    const r = M.frereQuiProgresse({ verdicts: vFr(c.bloque.verdicts) },
      Object.keys(c.freres).map((nom) => ({ id: nom, nom, verdicts: vFr(c.freres[nom]) })), c.avant);
    if (r) noter('frères', 'cas-49u20 ' + c.id, [M.phraseFrere(r)]);
  });

  // 50-1 bis (§9.17) — ce que la page d'un exercice en reps dit de sa charge : le
  // formateur la porte (`Modele.PHRASE_POIDS_DU_CORPS`), la garde la lit.
  noter('page d’exercice', 'poids du corps', [Modele.PHRASE_POIDS_DU_CORPS]);

  // 193-2 — le programme de famille (Force, Les deux) : l'en-tête de l'aperçu, la zone sous la ligne, le badge et la carte de fin
  // d'une PHASE. Des faits (« squat 2 fois »), jamais un ordre ni un compliment.
  {
    const G = require('../../v2/js/generateur.js');
    const CAS60 = require('./fixtures/cas-60-6-generateur.json');
    const F193 = require('./fixtures/cas-193-2-programmes-force.json');
    const cat = {};
    Object.keys(CAS60.catalogue).forEach((sl) => { const [e, p1, p2] = CAS60.catalogue[sl]; cat[sl] = { equipement: e, muscles_primaires: p1, muscles_secondaires: p2 }; });
    Object.keys(F193.catalogue_ajouts).forEach((sl) => { const [e, p1, p2, mv] = F193.catalogue_ajouts[sl]; cat[sl] = { equipement: e, muscles_primaires: p1, muscles_secondaires: p2, mouvement: mv }; });
    ['force', 'les_deux'].forEach((objectif) => [2, 3, 4, 5, 6].forEach((jours) => {
      const e = { objectif, jours, materiel: 'salle_complete', anciennete: '3_a_5_ans', phase: 'maintien', priorites: [], ecartes: [], faits: {} };
      const rs = G.generer(cat, e);
      const ph = G.phrasesDeLApercu(rs, e, (sl) => sl, rs.length);
      noter('aperçu', 'famille ' + objectif + ' ' + jours + ' jours', ph.famille);
      rs.forEach((rt) => rt.exercices.forEach((x) => noter('aperçu', 'mention ' + objectif + ' ' + jours, G.mentionsDeLigne(x, e))));
    }));
    const bloc = { id: 'b', dossier: 'Mon programme', zone: 'lourd', debut: '2026-11-02', semaines: 5, decharge: true, exercices: ['squat_barre'], statut: 'en_cours' };
    ['2026-10-30', '2026-11-10', '2026-12-20'].forEach((j) => noter('phase', 'badge ' + j, M.badgeDuBloc(bloc, j, true)));
    const fin = M.carteFinDeBloc(bloc, { exercices: { squat_barre: { premiere: [100, 5], derniere: [105, 5], change: true } }, paris: { verifies: 2, juste: 1, basse: 0, haute: 1 } },
      { squat_barre: 'Squat' }, { predite: 1, observee: 1 }, true);
    noter('phase', 'carte de fin', textesDe([fin.titre, fin.entete, fin.paris, fin.pari, fin.suivant, fin.commencer, fin.arreter]));
  }

  // 52-1 (§9.21) — la charge de départ, la première fois : l'en-tête (jaune
  // et gris) et la feuille, sur trois charges dont une décimale et une sans
  // reps de routine.
  [[60, 10], [22.5, 8], [100, null]].forEach(([charge, reps]) => {
    const r = M.consigneDExercice([], undefined, '2026-10-05T10:00:00Z', { mesure: 'charge_reps',
      equipement: 'barre', intention: 'progresser', reglage: 'normal', depart: { charge, reps, n: 3 } });
    noter('départ', 'charge de départ ' + charge, r.libelles.jaune.concat([r.libelles.gris]));
    noter('départ', 'charge de départ ' + charge, textesDe(M.pourquoiConsigne(r.consigne, 'normal', '2026-10-05T10:00:00Z')));
  });

  // 53-1 (§9.10) — le report au changement de zone : la ligne, la phrase grise
  // et la feuille, estimée et tenue, vers Mix et vers Lourd ; et le constat.
  {
    let rg = 0;
    const g = (debut, charge, reps) => ({ seance: { id: debut, debut, fin: debut.replace('T10', 'T11') },
      series: reps.map((r) => ({ id: 'z' + (++rg), rang: rg, charge_kg: charge, reps: r, type_serie: 'travail' })) });
    const lourd = [g('2026-09-01T10:00:00Z', 100, [5, 5, 5]), g('2026-09-04T10:00:00Z', 100, [5, 5, 5]),
      g('2026-09-08T10:00:00Z', 100, [5, 5, 5])];
    const mix = [g('2026-09-01T10:00:00Z', 100, [7, 7, 7]), g('2026-09-04T10:00:00Z', 100, [7, 7, 7]),
      g('2026-09-07T10:00:00Z', 100, [7, 7, 7])];
    const AV = '2026-09-11T10:00:00Z';
    const o = (zone) => ({ mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal',
      correction: zone, correctionsDeZone: [{ id: '1', exercise_slug: 'x', zone, corrigee_a: '2026-09-10T20:00:00Z' }] });
    // 53-1 bis (Z3) — le militaire du 01/10 : Volume 52,5 × 10 → Mix, la charge monte.
    const militaire = [g('2026-09-01T10:00:00Z', 52.5, [10, 10, 10]), g('2026-09-04T10:00:00Z', 52.5, [10, 10, 10]),
      g('2026-09-08T10:00:00Z', 52.5, [10, 10, 10])];
    [[lourd, 'mix'], [[g('2026-08-20T10:00:00Z', 90, [7, 7, 7])].concat(lourd), 'mix'], [mix, 'lourd'],
     [militaire, 'mix']].forEach(([gs, zone], i) => {
      const r = M.consigneDExercice(gs, undefined, AV, o(zone));
      const dates = gs.map((x) => x.seance.debut);
      noter('nouvelle zone', 'report ' + i, r.libelles.jaune.concat([r.libelles.gris]), dates, AV);
      noter('nouvelle zone', 'report ' + i, textesDe(M.pourquoiConsigne(r.consigne, 'normal', AV)), dates, AV);
    });
    const avant = M.consigneDExercice(lourd, undefined, AV, o('mix'));
    const apres = M.consigneDExercice(lourd.concat([g('2026-09-11T10:00:00Z', 95, [6, 6, 6])]), undefined, '2026-09-11T12:00:00Z', o('mix'));
    noter('nouvelle zone', 'constat', [M.constatDe(avant.consigne, apres.consigne, 'normal', 97.5, '2026-09-11T12:00:00Z').verdict]);
  }

  // 53-2 (§9.22) — le programme : le badge (pendant, avant, après), le bandeau
  // de la décharge, et la carte de fin de bloc (avec et sans pari de programme).
  {
    const CY = require('./fixtures/cas-53-2-cycles.json').cas;
    const bloc = CY.semaine_du_bloc[0].bloc;
    ['2026-10-19', '2026-10-08', '2026-11-09'].forEach((j) => noter('programme', 'badge ' + j, [M.badgeDuBloc(bloc, j)]));
    noter('programme', 'bandeau', [M.bandeauDecharge(4, 4), M.bandeauDecharge(6, 6)]);
    const b = CY.bilan[0];
    const bilan = M.bilanDuBloc(b.bloc, b.seances, b.paris);
    const noms = { squat_barre: 'Squat (Barre)', developpe_couche_barre: 'Développé Couché (Barre)' };
    [null, { predite: 2, observee: 1 }, { predite: 2, observee: 2 }].forEach((pari, i) => {
      const k = M.carteFinDeBloc(b.bloc, bilan, noms, pari);
      noter('programme', 'fin de bloc ' + i, [k.titre, k.entete].concat(k.lignes.map((l) => l.valeur),
        [k.paris, k.pari, k.suivant, k.commencer, k.ajuster, k.arreter]));
    });
    // 27/12/2026 — aucun pari fait : rien ne s'écrit. Une barre qui n'a pas monté depuis plusieurs phases : la ligne, et la phrase de la semaine de mesure.
    expect(M.carteFinDeBloc(b.bloc, { exercices: {}, paris: null }, {}, null).paris).toBeNull();
    const plate = { premiere: [100, 4], derniere: [100, 4], change: false, sansMonter: { phases: 3, memes: 3 } }, prop = { propose: true, voie: 'programme', raison: null };
    noter('programme', 'sans monter', [M.carteFinDeBloc(b.bloc, { exercices: { squat_barre: plate }, paris: null }, noms, null, true).lignes[0].valeur,
      M.phraseProposeTest(prop, { noms: ['couché'], memes: true }), M.phraseProposeTest(prop, { noms: ['squat', 'couché'], memes: false })]);
    // 26/11/2026 (D1) — la fin de bloc selon le but : sans comparaison à d'autres hors Force et Les deux.
    ['muscle', 'forme', 'force', 'les_deux', null].forEach((objectif) => ['mix', 'hypertrophie'].forEach((zone) => {
      const k = M.carteFinDeBloc(Object.assign({}, b.bloc, { zone }), bilan, noms, null, false, objectif);
      noter('programme', 'fin de bloc ' + objectif + ' ' + zone, [k.suivant, k.commencer]);
    }));
    // 53-2 bis — la phrase grise d'un exercice pendant la décharge du programme.
    noter('programme', 'décharge', [M.grisAllegee({ allegee: { series: 2, routine: 4, decharge: true } })]);
  }

  // 53-2 bis (D1) — le début d'un bloc : « Nouveau bloc : Mix. », la même
  // phrase, estimée et tenue.
  {
    let rg = 0;
    const g = (debut, charge, reps) => ({ seance: { id: debut, debut, fin: debut.replace('T10', 'T11') },
      series: reps.map((r) => ({ id: 'y' + (++rg), rang: rg, charge_kg: charge, reps: r, type_serie: 'travail' })) });
    const lourd = [g('2026-09-01T10:00:00Z', 100, [5, 5, 5]), g('2026-09-04T10:00:00Z', 100, [5, 5, 5]),
      g('2026-09-08T10:00:00Z', 100, [5, 5, 5])];
    const AV = '2026-09-11T10:00:00Z';
    const ligne = { id: 'b', exercise_slug: 'x', zone: 'mix', corrigee_a: '2026-09-10T00:00:00', origine: 'bloc', bloc_id: 'b1' };
    const o = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal',
      correction: 'mix', correctionsDeZone: [ligne], ligneDeZone: ligne };
    [lourd, [g('2026-08-20T10:00:00Z', 90, [7, 7, 7])].concat(lourd)].forEach((gs, i) => {
      const r = M.consigneDExercice(gs, undefined, AV, o);
      noter('nouvelle zone', 'début de bloc ' + i, r.libelles.jaune.concat([r.libelles.gris]), gs.map((x) => x.seance.debut), AV);
    });
  }

  // 55-1 (MOTEUR §9.23) — la médaille : toutes les phrases du fichier de cas
  // (le rejeu et les synthétiques), avec la date de l'ancien record et celle de
  // la séance comme référence ; puis un record d'il y a 2 jours, dit « mardi ».
  {
    const RC = require('./fixtures/cas-55-1-records.json');
    const col = RC.colonnes_serie;
    const serieDe = (t) => ({ exercise_slug: t[col.indexOf('slug')], type_serie: t[col.indexOf('type')],
      charge_kg: t[col.indexOf('kg')], reps: t[col.indexOf('reps')], duree_s: t[col.indexOf('duree_s')],
      distance_m: t[col.indexOf('distance_m')], _equip: t[col.indexOf('equip')] });
    const seanceDe = (se) => ({ debut: se.debut, series: se.series.map(serieDe) });
    const medaille = (historique, se, i, source) => {
      const x = se.series[i];
      const r = Modele.recordsBattus(historique, se, i, { equipement: x._equip, corps: x._equip === 'aucun' });
      const p = Modele.phraseDeRecord(r.records, 'squat', se.debut, null, r.types);
      if (p) noter('record', source, p, r.records.concat(r.types).map((q) => q.ancien_le).filter(Boolean), se.debut);
    };
    const toutes = RC.rejeu.seances.map(seanceDe);
    const parDebut = {};
    toutes.forEach((x) => { parDebut[x.debut] = x; });
    RC.rejeu.attendus.forEach((a) => medaille(toutes, parDebut[a.seance], a.indice, 'rejeu ' + a.seance));
    RC.synthetiques.forEach((c) => medaille(c.historique.map(seanceDe), seanceDe(c.seance), c.indice, c.titre));
    const h = [{ debut: '2026-09-15T18:00:00+02:00', series: [{ exercise_slug: 'x', type_serie: 'travail', charge_kg: 100, reps: 5 }] }];
    medaille(h, { debut: '2026-09-17T18:00:00+02:00',
      series: [{ exercise_slug: 'x', type_serie: 'travail', charge_kg: 100, reps: 6, _equip: 'barre' }] }, 0, 'avant-hier');
  }

  // (l) 181 (B-M4, audit du 28/10/2026) — LES CARTES que la garde ne balayait pas : la marche suivante (en kg, en reps,
  // en Franc, en secondes), le lest (avec et sans variante), la carte d'alléger (3 modes), la dégressive, le plafond
  // (série de plus, dégressive, leviers), les leviers (3 sens), le gros cran, le bord, le rappel d'une marche refusée.
  {
    const MEI = { palier: 107, niveau: 10 };
    const cM = (o) => M.carteMarche(Object.assign({ marche: { proposable: true, cible: ['x'] }, nomCible: 'Tractions',
      nomDepart: 'Tractions (Élastique)',
      reglage: 'normal', haut: 8, aide: false, seances: [{ niveau: 9, charge: 10 }, { niveau: 9, charge: 10 }] }, o));
    const carte = (source, k) => {
      if (!k) throw new Error('181 : la carte « ' + source + ' » ne se construit plus — la fixture ne tient plus le chemin visé');
      noter('carte', source, [k.titre, k.detail, k.phrase, k.oui, k.non, k.gris_apres]);
    };
    carte('marche en kg', cM({ aide: true }));
    carte('marche en reps', cM({}));
    carte('marche en Franc', cM({ reglage: 'franc', seances: [{ niveau: 10 }] }));
    // 16/11/2026 (« Essayer la marche ») — l'essai, le repli et la carte de fin.
    noter('carte', 'essai de marche', [
      M.phraseEssaiDeMarche({ nom: 'Tractions', n: 3, faites: 0, nomDepart: 'Tractions (Élastique)' }),
      M.phraseEssaiDeMarche({ nom: 'Tractions', n: 2, faites: 1, nomDepart: 'Tractions (Élastique)' }),
      M.phraseEssaiDeMarche({ nom: 'Tractions', n: 2, faites: 2, nomDepart: 'Tractions (Élastique)' }),
      M.phraseRepliDeMarche({ nom: 'Tractions', reps: 2, nomDepart: 'Tractions (Élastique)' }),
      M.remettreDepart('Tractions (Élastique)'), M.CONTINUER_MARCHE]);
    ['lest', 'dur', 'facile', 'retour'].forEach((genre) => [['Dos'], ['Dos', 'Haut'], ['Dos', 'Haut', 'Bras']].forEach((seances) => {
      const q = M.questionDeVersion({ nom: 'Tractions', nomDepart: 'Tractions (Élastique)', fait: '5, 5 et 4 reps', genre, seances });
      noter('carte', 'où garder ' + genre + ' ' + seances.length, [q.titre, q.note].concat(q.choix.map((c) => c.texte)));
    }));
    const dS = M.carteMarcheEnSecondes({ marche: { proposable: true, cible: ['fl'] }, nomCible: 'Front Lever', seuil: 15,
      tenues: [16, 22], duJour: true, reglage: 'normal' });
    noter('figures', 'marche en secondes', [M.carteMarcheTitre(dS), M.carteMarcheDetail(dS)]);
    carte('lest', M.carteLest({ niveau: 10, bas: 5, reglage: 'normal' }));
    carte('lest et variante', M.carteLest({ niveau: 10, bas: 5, variante: 'Tractions Australiennes', reglage: 'franc' }));
    ['serie', 'force', 'autre'].forEach((mode) => carte('alléger ' + mode, M.carteAlleger(MEI, 13, { mode, routine: 3 })));
    ['serie', 'force'].forEach((mode) => noter('carte', 'rappel ' + mode, [M.phraseRappelAlleger(MEI, 13, mode)]));
    carte('dégressive', M.carteDegressive(MEI, 8));
    ['serie_de_plus', 'degressive', 'leviers'].forEach((m) =>
      carte('plafond ' + m, M.cartePlafond(m, MEI, 8, { sens: 'aide', muscles: [] })));
    ['aide', 'resistance', null].forEach((s) => carte('leviers ' + s, M.carteLeviers(MEI, s)));
    carte('gros cran', M.carteLeviersGros(MEI, { pct: 7, de: 100, vers: 107.5, reps: 4, plancher: 3 }));
    carte('bord', M.carteBordSchema({ charge: 140, reps: 2, total: 6, aRecule: true }));
    carte('bord sans recul', M.carteBordSchema({ charge: 140, reps: 1, total: 6, aRecule: false }));
    // Les figures (149) : la tenue max d'hier, la première fois, la tenue battue, et sous 5 s (« la marche d'en dessous »).
    noter('figures', 'tenue max', [M.phraseDeLaTenueMax({ dernier: 20 }), M.phraseDeLaTenueMax({}), M.phraseSansTenueMax({ dernier: 20, vise: 12 }),
      M.phraseDesTenues({ max: 22, dernier: 20, vise: 13, dessous: null }),
      M.phraseDesTenues({ max: 18, dernier: 20, vise: 11, dessous: null }),
      M.phraseDesTenues({ max: 3, dernier: 4, vise: 2, dessous: 'Front Lever Groupé' })]);
  }

  // 251 — LE COACH EN TEMPS RÉEL (MOTEUR §9.39) : la carte de la forme du jour, énumération « A, B et C » (D1).
  {
    const f = (baisses, nSous) => ({ niveau: 'seance', cas: 'S', silence: false, n: 2, sur: 3, nSous, baisses, veille: null });
    noter('carte', 'forme du jour 3 noms', [M.phraseDeRate(f(['Développé Couché (Barre)', 'Rowing (Barre)', 'Curl (Haltères)'], 2)),
      M.phraseDeRate(f(['Rowing (Barre)', 'Curl (Haltères)'], 0)), M.phraseDeRate(f([], 2))]);
  }

  // 251 (D2) — LA PORTE DU CRAN : la phrase sous la série (fermée sous la zone, à l'échec, après un « Prendre », tentée), ses boutons et les Pourquoi.
  {
    const base = { cran: { charge: 110, vise: 3 }, serie: { charge: 107.5, reps: 2 }, force: 113, repsAuCran: 2, zone: { bas: 3, haut: 5 } };
    const d = (o) => Object.assign({}, base, o);
    noter('réaction', 'porte', [M.phraseDeLaPorte(d({ raison: 'sous_la_zone', tente: false })), M.phraseDeLaPorte(d({ raison: 'echec', tente: false })),
      M.phraseDeLaPorte(d({ raison: 'prise', tente: false })), M.phraseDeLaPorte(d({ raison: 'sous_la_zone', tente: true })),
      M.boutonDeLaPorte(d({ raison: 'sous_la_zone', tente: false })), M.boutonDeLaPorte(d({ raison: 'sous_la_zone', tente: true })),
      M.pourquoiDeLaPorte(d({ raison: 'sous_la_zone', tente: false })), M.pourquoiDeLaPorte(d({ raison: 'echec', tente: false })),
      M.pourquoiDeLaPorte(d({ raison: 'prise', tente: false })), M.pourquoiDeLaPorte(d({ raison: 'forme', tente: false }))].filter(Boolean));
  }

  test('251 — les phrases de la porte, mot pour mot, sans « max » ni « rampe » ni « ? »', () => {
    const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
    const base = { cran: { charge: 110, vise: 3 }, serie: { charge: 107.5, reps: 2 }, force: 113, repsAuCran: 2, zone: { bas: 3, haut: 5 } };
    const d = (o) => Object.assign({}, base, o);
    const dit = {
      ferme: sp(M.phraseDeLaPorte(d({ raison: 'sous_la_zone', tente: false }))),
      echec: sp(M.phraseDeLaPorte(d({ raison: 'echec', tente: false }))),
      prise: sp(M.phraseDeLaPorte(d({ raison: 'prise', tente: false }))),
      revient: sp(M.phraseDeLaPorte(d({ raison: 'sous_la_zone', tente: true }))),
      tenter: sp(M.boutonDeLaPorte(d({ raison: 'sous_la_zone', tente: false }))),
      annuler: sp(M.boutonDeLaPorte(d({ raison: 'sous_la_zone', tente: true }))),
      pqZone: sp(M.pourquoiDeLaPorte(d({ raison: 'sous_la_zone', tente: false }))),
      pqEchec: sp(M.pourquoiDeLaPorte(d({ raison: 'echec', tente: false, serie: { charge: 107.5, reps: 4 } }))),
      pqForme: sp(M.pourquoiDeLaPorte(d({ raison: 'forme', tente: false })))
    };
    expect(dit.ferme).toBe('Pas de test à 110 kg aujourd’hui : ta série est sous ta zone.');
    expect(dit.echec).toBe('Pas de test à 110 kg aujourd’hui : ta série est allée jusqu’à l’échec.');
    expect(dit.prise).toBe('Pas de test à 110 kg aujourd’hui : tu as baissé la charge.');
    expect(dit.revient).toBe('Le test à 110 kg revient.');
    expect(dit.tenter).toBe('Tenter 110 kg quand même');
    expect(dit.annuler).toBe('Annuler');
    expect(dit.pqZone).toBe('Ta série à 107,5 kg × 2 est sous ta zone (3 à 5 reps) : le test à 110 kg × 3 attend une autre séance. ' +
      'Ta force du jour, d’environ 113 kg, donne environ 2 reps à 110 kg.');
    expect(sp(M.pourquoiDeLaPorte(d({ raison: 'prise', tente: false })))).toBe('Tu as baissé la charge après ta série à 107,5 kg × 2 : le test à 110 kg × 3 attend une autre séance.');
    expect(dit.pqEchec).toMatch(/^Ta série à 107,5 kg × 4 est allée jusqu’à l’échec : le test à 110 kg × 3 attend une autre séance\./);
    expect(dit.pqForme).toBe('Tu as ajusté la fin de séance à ta forme du jour : pas de test aujourd’hui.');
    expect(M.pourquoiDeLaPorte(d({ raison: 'sous_la_zone', tente: true }))).toBeNull();      // tenté : le Pourquoi ne dit pas le contraire
    Object.values(dit).forEach((t) => { expect(t).not.toMatch(/\bmax\b|rampe|porte|\?/i); });
  });

  test('chaque famille est jouée, et la date relative l\'est vraiment', () => {
    // 181 : les cartes (21 cartes × leurs textes) et les figures sont balayées.
    expect(vues.filter((v) => v.famille === 'carte').length).toBeGreaterThan(60);
    expect(vues.filter((v) => v.famille === 'figures').length).toBe(2 + 6);
    expect(vues.filter((v) => v.famille === 'figures' && /\bmax\b/.test(v.phrase)).length).toBe(4);   // 24/12/2026 : le dernier max, l'écart avec lui, le jour sans max, « deux max de suite »
    const parFamille = {};
    vues.forEach((v) => { parFamille[v.famille] = (parFamille[v.famille] || 0) + 1; });
    expect(parFamille['en-tête']).toBeGreaterThan(200);
    expect(parFamille.feuille).toBeGreaterThan(500);
    expect(parFamille['réaction']).toBeGreaterThan(50);
    expect(parFamille.constat).toBeGreaterThan(50);
    // 30 phrases des 37 cas (les cas sans chauffe ni proposition n'en ont
    // pas) + la phrase et la note de la feuille sur le plan.
    // 20/11/2026 (MOTEUR §9.15 delta) : 35 — une routine à 5 chauffes les a toutes remplies, la note « le coach en calcule 4 » n'existe plus.
    expect(parFamille.chauffes).toBe(35);
    // 6 phrases des 14 cas (les 8 autres sont à 0-3 : rien) + 24 synthétiques.
    expect(parFamille.compteur).toBe(29);
    // 6 cartes × 2 phrases + 14 consignes allégées × 2 (moins les 2 à 1 série de routine, dont la clause des séries n'existe plus : « Les mots
    // disent vrai » PR 1) + 3 bandeaux + le refus.
    expect(parFamille.escalier).toBe(42);
    // 3 cartes × 4 textes + la sèche + le silence + 2 replis × 2 références,
    // (25/12/2026 : les cartes de la série de plus et du repos sont des questions, famille 'carte' ; la suite, 'essai du coach').
    // 49-U18 : R004 n'est plus un repli atteint (l'écart habituel sur les 8
    // derniers écarts fait repartir son compteur de zéro) — 2 phrases de moins.
    expect(parFamille['escalier isolé']).toBe(16 + 3 * 4);   // + 26/11/2026 : les 3 cartes de schéma, redites sans « En force »
    // 3 marches × 4 états moins le repos gardé (3), puis 2 marches × 9 raisons × 4 cas × 2 textes.
    expect(parFamille['essai du coach']).toBe(9 + 2 * 9 * 4 * 2);
    // 49-U20 : 7 phrases des 10 cas de frères (3 sans frère qui progresse).
    expect(parFamille['frères']).toBe(7);
    // 50-1 bis : une phrase, celle de la page d'un exercice au poids du corps.
    expect(parFamille['page d’exercice']).toBe(1);
    // 51-3 : la carte de reprise après une douleur est retirée (15/12/2026) : plus de famille « douleur ».
    expect(parFamille.douleur).toBeUndefined();
    // 52-1 : 3 charges de départ × (jaune, gris, puis la feuille : donc, état, réglage, fin).
    expect(parFamille['départ']).toBe(3 * 6);
    // 53-1 : 3 reports × (jaune, gris, puis 13 textes de feuille : la date et les
    // 3 séries de la séance — texte et rôle —, zone, charge de travail, état,
    // donc, réglage, fin) + le constat.
    // 53-2 bis (D1) : + 2 débuts de bloc × (jaune, gris).
    expect(parFamille['nouvelle zone']).toBe(4 * (2 + 13) + 1 + 2 * 2);
    // 55-1 : 5 médailles du rejeu (toutes avec ligne grise) + 11 synthétiques (dont 1 sans ligne grise :
    // un record à 10 reps sans précédent) + celle d'avant-hier.
    // 12/12/2026 — plus de médaille de volume de séance (la règle validée se lit sur tout l'historique) :
    // le fichier de cas est régénéré, 7 → 5 et 13 → 11.
    // 23/12/2026 — une seule médaille : 3 au rejeu, 10 dans les cas (une machine se compare à toute la vie), chacune en deux lignes.
    expect(parFamille.record).toBe((3 * 2) + (10 * 2) + 2);
    expect(vues.filter((v) => v.famille === 'record' && /^Avant : 5 reps, mardi\.$/.test(v.phrase)).length).toBe(1);
    // 120 (D1) — plus aucune médaille ne dit le 1RM estimé.
    expect(vues.filter((v) => v.famille === 'record' && /1RM/.test(v.phrase)).length).toBe(0);
    expect(vues.filter((v) => v.famille === 'nouvelle zone' && /^Nouveau bloc : Mix\. /
      .test(v.phrase.replace(/[\u00a0\u202f]/g, ' '))).map((v) => v.source)).toEqual(['début de bloc 0', 'début de bloc 1']);
    // 53-2 : 3 badges + 2 bandeaux + 3 cartes de fin de bloc (titre, « Pendant
    // ce bloc », 2 lignes, paris, suivant, 3 gestes ; et le pari de programme
    // sur 2 d'entre elles) + les 3 phrases d'une barre qui n'a pas monté + (53-2 bis) le gris de
    // la décharge.
    expect(parFamille.programme).toBe(3 + 2 + 3 * 9 + 2 + 3 + 1 + 5 * 2 * 2);   // + D1 (26/11/2026) : 5 buts × 2 zones × (suivant, commencer)
    const prog = vues.filter((v) => v.famille === 'programme').map((v) => v.phrase.replace(/[\u00a0\u202f]/g, ' '));
    expect(prog).toContain('Bloc Mix · dès le lundi 12 oct.');
    expect(prog).toContain('Bloc Mix terminé');
    expect(prog.filter((t) => t === 'Le suivant, comme le font les programmes de force : Lourd (3-5) sur tes mouvements ' +
      'à la barre, 4 semaines, décharge la dernière semaine. Les autres exercices gardent leur zone.').length).toBe(4);   // D1 : Force et Les deux seulement (2 buts × 2 zones)
    expect(prog.filter((t) => /^Le suivant : Hypertrophie \(9-12\) sur tes mouvements/.test(t)).length).toBeGreaterThanOrEqual(3 + 2);   // sans réponse : sans la comparaison
    expect(prog).toContain('Décharge : 2 séries au lieu de 4.');   // le rang de la semaine n'est pas connu de ce décor
    expect(vues.filter((v) => v.famille === 'programme' && /^4 prévisions vérifiées sur ce bloc : 2 justes, 1 trop basse, 1 trop haute\.$/
      .test(v.phrase.replace(/[\u00a0\u202f]/g, ' '))).length).toBe(3);
    expect(vues.filter((v) => v.famille === 'nouvelle zone' && /^Nouvelle zone : Mix\. Ta charge déjà tenue en Mix, le 20 août : 90 kg × 7\.$/
      .test(v.phrase.replace(/[\u00a0\u202f]/g, ' '))).length).toBe(1);
    // 53-1 bis (Z3) — vers moins de reps, la charge monte : la phrase le dit,
    // et « un peu en dessous » ne s'écrit plus que pour une charge qui baisse.
    expect(vues.filter((v) => v.famille === 'nouvelle zone' && /^Nouvelle zone : Lourd\. Moins de reps, plus de charge : estimée depuis ton 100 kg × 7\.$/
      .test(v.phrase.replace(/[\u00a0\u202f]/g, ' '))).length).toBe(1);
    expect(vues.filter((v) => v.famille === 'nouvelle zone' && /^Nouvelle zone : Mix\. Moins de reps, plus de charge : estimée depuis ton 52,5 kg × 10\.$/
      .test(v.phrase.replace(/[\u00a0\u202f]/g, ' '))).length).toBe(1);
    expect(vues.filter((v) => v.famille === 'nouvelle zone' && /un peu en dessous/.test(v.phrase))
      .map((v) => v.source).sort()).toEqual(['début de bloc 0', 'report 0', 'report 0']);
    expect(vues.filter((v) => v.famille === 'départ' && /^Première fois ici : on part de ta charge de départ, 22,5 kg\.$/
      .test(v.phrase.replace(/[\u00a0\u202f]/g, ' '))).length).toBe(1);
    expect(vues.filter((v) => v.famille === 'frères' && / → /.test(v.phrase)).length).toBe(5);
    // INVERSÉ le 25/11/2026 (« Les chutes », §9.2 ter) : « Je ne compte pas la dernière série » n'existe plus ; la phrase de la dernière série tombée (« Dernière série à 10 : tu restes à … ») est bien jouée.
    expect(vues.filter((v) => v.famille === 'chute' && /Je ne compte pas la dernière série/.test(v.phrase)).length).toBe(0);
    expect(vues.filter((v) => v.famille === 'chute' && /Dernière série à \d+ : (?:tu restes à |ta cible, )/.test(v.phrase.replace(/[\u00a0\u202f]/g, ' '))).length)
      .toBeGreaterThanOrEqual(12);   // 13/12/2026 (C6) : 14 → 12, le cas H015 (haltères 8 → 10 kg, +25 %) n'a plus de test à remplacer par « tenir » : il est joué sous « cran intenable »
    // C6 — la phrase du cran intenable est jouée (les deux cas, en feuille) et la garde des mots interdits la couvre.
    const intenables = vues.filter((v) => v.famille === 'cran intenable' && /Je ne propose pas de test à ce cran\s*:\s*les reps montent d'abord\./.test(v.phrase.replace(/[\u00a0\u202f]/g, ' ')));
    expect(intenables.length).toBeGreaterThanOrEqual(2);
    intenables.forEach((v) => expect(v.phrase).not.toMatch(/échec|bravo/i));
    // 20/11/2026 : 1 — la note « le coach en calcule 4 » n'existe plus (chaque ligne a sa marche).
    expect(vues.filter((v) => v.source === 'plan 49-U10').length).toBe(1);
    // Sans ces phrases, la règle des dates ne serait jamais éprouvée.
    const jours = vues.filter((v) => /(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)/i.test(v.phrase));
    expect(jours.length).toBeGreaterThan(50);
    expect(vues.some((v) => SECONDE_CHARGE.test(v.phrase))).toBe(true);
    // 163 (24/10/2026) — INVERSÉ (avant : « le cran au-dessus × », la charge sans chiffre) : une charge jamais faite se
    // dit « ≈ 35 kg × 10 » ; plus de « cran » sans chiffre pour un exercice en kg.
    expect(vues.some((v) => /≈\s*[0-9,]+\s*kg\s*×/.test(v.phrase))).toBe(true);
  });

  test('⚠️ LA GARDE — aucune phrase ne viole les règles de la voix (§20.2)', () => {
    const fautes = [];
    vues.forEach((v) => {
      reglesViolees(v.phrase, v.famille, v.dates, v.reference).forEach((r) => {
        fautes.push('[' + v.famille + ' · ' + v.source + '] ' + r + ' : « ' + v.phrase.replace(/ /g, ' ') + ' »');
      });
    });
    expect(Array.from(new Set(fautes))).toEqual([]);
  });

  test('181 — le fichier des motifs est tenu : 15 motifs, « cran » admis (D2), « max » admis aux seules figures', () => {
    expect(REGLES_181.interdits).toHaveLength(15);
    // « cran » est un mot du produit : aucune règle ne le refuse, nulle part.
    expect(MOTIF_ADMIS.test('Un cran de moins, un gros cran, deux crans d’un coup')).toBe(true);
    expect(reglesViolees('Un cran de moins.', 'constat')).toEqual([]);
    expect(reglesViolees('Ton dernier max : 20' + NB + 's.', 'figures')).toEqual([]);
    expect(reglesViolees('Ton dernier max : 20' + NB + 's.', 'feuille')).toContain('un maximum (« 1RM », « max »)');
    expect(reglesViolees('Ton maximum : 20' + NB + 's.', 'figures')).toContain('un maximum (« 1RM », « max »)');
  });

  test('la garde attrape les règles de VOIX-V1 et du CADRAGE qu’elle ne lisait pas (181, B-M4)', () => {
    const attrape = (texte, morceau) => expect(reglesViolees(texte, 'constat').join(' | ')).toContain(morceau);
    attrape('Bravo, 130' + NB + 'kg' + NB + '×' + NB + '4.', 'compliment');
    attrape('Excellent, tu progresses.', 'compliment');
    attrape('Rampe, ne compte pas.', 'jargon');
    attrape('Le niveau validé est 8.', 'jargon');
    attrape('La bascule vers le haut.', 'jargon');
    attrape('Ton assiduité baisse.', 'assiduité');
    attrape('Tu es absent depuis 12 jours.', 'assiduité');
    attrape('Tu dois monter.', 'ordre');
    attrape('Il faut alléger.', 'ordre');
    attrape('Vous avez progressé.', '« vous »');
    attrape('Votre squat monte.', '« vous »');
    attrape('127.5' + NB + 'kg', 'point décimal');
    attrape('Plus fort que les autres.', 'comparaison');
    attrape('La science dit de monter.', 'science');
    // Les faux positifs réels du fichier ne sont PAS pris : « tentative manquée » (une série), « maximal » du jeu, hors famille coach.
    expect(reglesViolees('Tentative manquée.', 'constat')).toEqual([]);
    expect(reglesViolees('Tu tiens 130' + NB + 'kg' + NB + '×' + NB + '4, 127,5' + NB + 'kg' + NB + '×' + NB + '5.', 'constat')).toEqual([]);
    // Une question de carte est admise (principe 6), un « ? » ailleurs non.
    expect(reglesViolees('Une série de plus ?', 'carte')).toEqual([]);
    expect(reglesViolees('Une série de plus ?', 'constat')).toContain('un « ? » hors du choix entre deux charges');
    expect(reglesViolees('Pourquoi ? Une série de plus ?', 'carte')).toContain('un « ? » hors du choix entre deux charges');
  });

  test('la garde elle-même attrape chaque règle (sinon elle serait muette)', () => {
    const ref = '2026-09-20T10:00:00+02:00';
    expect(reglesViolees('Ton palier est 125 kg.', 'feuille')).toContain('« palier »');
    expect(reglesViolees('le moteur n\'a rien à proposer.', 'feuille')).toContain('« le moteur »');
    expect(reglesViolees('125 kg × 8 : 130 kg dès la série 2 ?', 'réaction'))
      .toContain('un « ? » hors du choix entre deux charges');
    expect(reglesViolees('Ou 55 kg, si tu te sens bien ?', 'réaction')).toEqual([]);
    expect(reglesViolees('Ou 55 kg, si tu te sens bien ?', 'feuille'))
      .toContain('un « ? » hors du choix entre deux charges');
    expect(reglesViolees('130 × 2 : pas encore.', 'constat')).toContain('un « × » sans « kg » devant');
    expect(reglesViolees('130 kg × 2 : pas encore.', 'constat')).toEqual([]);
    expect(reglesViolees('Le cran au-dessus × 10', 'en-tête')).toEqual([]);
    // 120 (D1) — le 1RM estimé n'est plus permis nulle part, pas même à la médaille.
    expect(reglesViolees('1RM estimé : ≈' + NB + '147' + NB + 'kg.', 'record')).toContain('un maximum (« 1RM », « max »)');
    expect(reglesViolees('1RM estimé : ≈' + NB + '147' + NB + 'kg.', 'feuille')).toContain('un maximum (« 1RM », « max »)');
    expect(reglesViolees('Ton 1RM : 147 kg.', 'record')).toContain('un maximum (« 1RM », « max »)');
    expect(reglesViolees('Le 15' + NB + 'sept.' + NB + ': 125 kg × 5.', 'en-tête',
      ['2026-09-15T10:00:00+02:00'], ref)).toContain('la date absolue « 15' + NB + 'sept. » pour une séance à 5 jour(s)');
    expect(reglesViolees('Le 13' + NB + 'sept.' + NB + ': 125 kg × 5.', 'en-tête',
      ['2026-09-13T10:00:00+02:00'], ref)).toEqual([]);
  });
});

// ── 3. LES TEXTES QU'AUCUN TEST NE FIGEAIT ─────────────────────────────────
describe('§20.2 — les lignes de la feuille en séance, et l\'en-tête de forme inhabituelle', () => {
  const AVANT = '2026-09-26T10:00:00+00:00';
  const esp = (x) => (x === null || x === undefined ? x : String(x).replace(/ /g, ' '));
  // Hypertrophie 8-10, 50 × 9 sur 4 séries, le cran au-dessus est 52,5.
  const C = { etat: 'progression', zone: 'hypertrophie', palier: 50, niveau: 9, n: 4,
    ligne: { charge: 50, vise: 9 }, haut: null, fondement: {} };
  function seance() {
    let n = 0;
    const id = () => 's' + (++n);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'x', id, { series: 4 });
    const paris = [];
    const obj = { consigne: C, libelles: M.libellesConsigne(C, AVANT), contexte: { cran: 52.5, haut: null } };
    const entrees = () => ({ seance: { id: 'S', debut: AVANT, edition: false, exercices: se.exercices },
      consignes: { x: obj }, paris: paris.slice(), suites: {} });
    const api = {
      exo: () => T.planDeSeance(entrees()).exercices[0],
      valider: (i, kg, reps) => {
        se = S.modifierSerie(se, 0, i, { charge_kg: kg, reps: reps });
        se = S.valider(se, 0, i, new Date('2026-09-26T10:30:00Z'));
        const q = api.exo().paris[i];
        if (q) paris.push(Object.assign({}, q, { set_observe: se.exercices[0].series[i].id }));
      },
      devalider: (i) => { se = S.devalider(se, 0, i); },
      verifier: () => T.verifierPlan(T.planDeSeance(entrees()), entrees()).erreurs
    };
    return api;
  }
  const ligne = (l) => [l.libelle, l.raison].filter(Boolean).map(esp).join(' · ');

  test('P28 — « retour à ta charge de travail » : la montée pas encore tenue', () => {
    const s = seance();
    s.valider(0, 50, 12);
    s.valider(1, 52.5, 6);
    expect(s.exo().pourquoi.lignes.map(ligne)).toEqual([
      'consigne',
      'proposée par le coach · proposée après 50 kg × 12',
      'retour à ta charge de travail · je reviens à 50 kg après 52,5 kg × 6',
      'retour à ta charge de travail · je reviens à 50 kg après 52,5 kg × 6'
    ]);
    expect(s.verifier()).toEqual([]);
  });

  test('P30 — « la montée a tenu à … » : la montée tenue gagne les séries suivantes', () => {
    const s = seance();
    s.valider(0, 50, 12);
    s.valider(1, 52.5, 9);
    expect(s.exo().pourquoi.lignes.map(ligne)).toEqual([
      'consigne',
      'proposée par le coach · proposée après 50 kg × 12',
      'proposée par le coach · la montée a tenu à 52,5 kg × 9',
      'proposée par le coach · la montée a tenu à 52,5 kg × 9'
    ]);
    expect(s.verifier()).toEqual([]);
  });

  test('P30 — « la montée continue » : la première montée dévalidée, la suivante déjà faite', () => {
    const s = seance();
    s.valider(0, 50, 12);
    s.valider(1, 52.5, 9);
    s.valider(2, 52.5, 9);
    s.devalider(1);
    const l = s.exo().pourquoi.lignes;
    expect(l.map(ligne)).toEqual([
      'consigne',
      'proposée par le coach · proposée après 50 kg × 12',
      'proposée par le coach · la montée continue',
      'consigne'
    ]);
    expect(esp(l[2].faite)).toBe('faite : 52,5 kg × 9');
    expect(esp(l[2].texte)).toBe('52,5 kg × 9 à 12');
  });

  test('J5 — l\'en-tête d\'une forme inhabituelle se dit segment par segment', () => {
    const c = { etat: 'etend', zone: 'lourd', palier: 125, n: 3,
      ligne: { charge: 125, vise: 5 }, haut: { charge: 130, vise: 4, k: 1 } };
    expect(M.enteteDeDisposition(c, ['ligne', 'haut', 'ligne']).jaune.map(esp))
      .toEqual(['125 kg × 5 sur une série', 'puis 130 kg × 4 sur une série', 'puis 125 kg × 5 sur une série']);
    expect(M.enteteDeDisposition(c, ['ligne', 'ligne', 'haut', 'ligne']).jaune.map(esp))
      .toEqual(['125 kg × 5 sur 2 séries', 'puis 130 kg × 4 sur une série', 'puis 125 kg × 5 sur une série']);
    // Et une charge inconnue en tête : « Le cran au-dessus × 4 ».
    const d = Object.assign({}, c, { haut: { charge: null, vise: 4, k: 1 } });
    expect(M.enteteDeDisposition(d, ['haut', 'ligne']).jaune.map(esp))
      .toEqual(['Le cran au-dessus × 4 sur une série', 'puis 125 kg × 5 sur une série']);
  });
});

// PR 4a — le lexique fermé du verbe n'est pas vide : un verbe interdit est attrapé, les verbes admis passent.
describe('PR 4a — le lexique fermé du verbe de la consigne (fixtures/voix-verbes-162.json)', () => {
  const dit = (t) => reglesViolees(t, 'consigne', [], null).filter((x) => /^le verbe/.test(x));
  test('les verbes admis passent', () => {
    ['Mardi : 70 kg × 8, 8, 8. Une rep de plus : 70 kg × 9.', 'Mardi : 70 kg × 8, 8, 8, la dernière sans marge. Tu restes à 70 kg × 8.',
      '130 kg × 5, sans marge. Je garde 130 kg la prochaine fois.', '102,5 kg × 0 : pas encore. Je baisse à 97,5 kg.',
      'Pour cet exercice, je vise 2 en réserve. Tu notes ce que tu veux.'].forEach((t) => expect([t, dit(t)]).toEqual([t, []]));
  });
  test('⚠️ DISCRIMINANT — les verbes refusés sont attrapés', () => {
    ['Je garde 8 reps.', '125 kg × 5, sans marge : on ne rajoute pas de rep.', 'Ta dernière série est allée jusqu\'au bout.', 'On garde 130 kg la prochaine fois.',
      'Je ne compte pas la dernière série : on tient 80 kg × 10.', 'Ta zone Lourd va jusqu\'à 5 : je vise 5.', 'Une rep de plus sur chaque série.']
      .forEach((t) => expect([t, dit(t).length > 0]).toEqual([t, true]));
  });
});
