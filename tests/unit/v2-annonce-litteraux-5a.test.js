/** @jest-environment node */
//
// « Les mots disent vrai » PR 5a (MOTEUR §9.48, I164 sens 1) — UN SEUL ENDROIT POUR LES ANNONCES. Les littéraux « la prochaine fois », « Prochaine séance » et
// « il te manque » (un état FUTUR de l'exercice) ne s'écrivent que dans la région « L'ANNONCE » de `moteur.js` (`Moteur.annonceDe`) et dans la région de
// l'invariant qui les relit (`verifierAnnonce`). Une annonce ne s'écrit jamais dans un écran, un module de partage ou un second producteur. Les exceptions
// sont listées avec leur raison ; une de plus est un geste conscient (jamais un contournement silencieux).

const fs = require('fs');
const path = require('path');

const DOSSIER = path.join(__dirname, '../../v2/js');
const MOTIF = /la prochaine fois|prochaine séance|prochaine fois|il te manque/i;
const EXCEPTIONS = [
  { re: /la prochaine fois, on retente au-dessus/, raison: 'la règle de bord (famille 3, MOTEUR §9.1.2) : une promesse du gris dont le texte reste inchangé en 5a (A8) ; la date-ou-silence de la PR 5b la reprendra' },
  { re: /la prochaine séance dira si c/, raison: 'la phrase « une seule séance ne fait pas une habitude » du Pourquoi (3i) : simulée, la 2e séance rend bien l’état bord ; notée, inchangée (MOTEUR §9.48)' },
  { re: /Le coach en tiendra compte la prochaine fois/, raison: 'notes-ia.js : le texte de consentement de la lecture des notes, une promesse d’interface, pas une annonce de l’exercice (hors périmètre, listée au rapport)' },
  { re: /la prochaine séance propose/, raison: 'plan.js, I10 : le message d’une erreur d’invariant (jamais affiché à la personne)' },
  { re: /La prochaine fois, je pars de ce que tu auras noté/, raison: 'moteur.js, « Essayer la marche » (16/11/2026, MOTEUR §9.17 bis delta) : la phrase fixe de l’essai, dictée par la règle validée, sans chiffre ni consigne — ce n’est pas l’annonce de l’exercice (la consigne suivante se dit par `annonceDe`)' },
  { re: /La prochaine fois que tu feras /, raison: 'bilan.js, « Point de départ » (23/12/2026) : la première séance de la personne, une phrase fixe sans exercice, charge ni consigne' },
  { re: /, dès la prochaine séance\./, raison: 'moteur.js, la carte des séries plus légères repliée après « Oui » (M49, 23/12/2026) : elle dit quand la routine choisie prend effet, sans charge ni consigne' },
  { re: /'Ta prochaine séance, ' \+ nom|reste ta prochaine séance\./, raison: 'deraille.js, « Copier la séance » (24/12/2026) : la ROUTINE qui suit, nommée pour demander où va la copie, sans exercice, charge ni consigne (comme la carte d’accueil)' },
  { re: /La prochaine fois compte\./, raison: 'rendu.js, la fiche d’un succès insolite (24/12/2026) : la règle du jeu, on part de zéro à la sortie ; sans exercice, charge ni consigne' },
  { re: /', ta prochaine séance'/, raison: 'rendu.js, « Séance libre » (24/12/2026) : la ROUTINE qui suit, nommée pour la proposer avant une séance libre, sans exercice, charge ni consigne (comme la carte d’accueil)' },
  { re: /ta prochaine séance, travaille (aussi|d’autres muscles)|' pour ' \+ suite\.nom \+ ', ta prochaine séance\.'|', ta prochaine séance \?'/, raison: 'seance-proposee.js, « Le coach te propose une séance » (25/12/2026) : la ROUTINE qui suit, nommée pour choisir sa zone et demander « à la place ou en plus », sans exercice, charge ni consigne' },
  { re: /'Dès ta prochaine séance, ' \+ repsCitees/, raison: 'moteur.js, « Effort du bloc » (25/12/2026) : elle dit quand l’arrêt de la montée prend effet, sans charge ni consigne' },
  { re: /'Prochaine séance : ' \+ s\.nom \+ '\.'/, raison: 'fiches-machines.js, la fin d’une séance de débutant (26/12/2026) : la ROUTINE qui suit et combien d’exercices y sont nouveaux, sans charge ni consigne (comme la carte d’accueil)' },
  { re: /'Il propose la prochaine séance et l/, raison: 'routines.js, « quel dossier le coach suit » (26/12/2026) : ce que le choix règle, sans exercice, charge ni consigne' },
  { re: /attend\.nom \+ ' attend la prochaine fois\.'/, raison: 'autre-sport.js, la carte du jour (26/12/2026) : la ROUTINE décalée et sa cause, sans exercice, charge ni consigne' },
  { re: /PROCHAINE SÉANCE/, raison: 'rendu.js : le libellé de la carte d’accueil (« Prochaine séance » = la routine qui suit), pas une annonce du coach (173)' }
];

function lignesDeCode(fichier) {
  const brut = fs.readFileSync(path.join(DOSSIER, fichier), 'utf8').split('\n');
  let dedans = false, invariant = false;
  return brut.map((l, i) => {
    if (l.indexOf('// ══ PR 5a (chantier « Les mots disent vrai », MOTEUR §9.48)') >= 0) dedans = true;
    if (l.indexOf('// ══ FIN DE L\'ANNONCE') >= 0) dedans = false;
    if (/^\s*function verifierAnnonce\b/.test(l)) invariant = true;
    if (/^\s*function causesTues\b/.test(l)) invariant = false;
    const code = l.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '');
    return { n: i + 1, code, dedans: dedans || invariant };
  });
}

describe('un seul endroit pour les annonces', () => {
  const fichiers = fs.readdirSync(DOSSIER).filter((f) => /\.js$/.test(f));
  test('aucun littéral d’annonce hors de la région « L’ANNONCE » (hors exceptions listées)', () => {
    const hors = [];
    fichiers.forEach((f) => lignesDeCode(f).forEach((l) => {
      if (l.dedans || !MOTIF.test(l.code)) return;
      if (EXCEPTIONS.some((e) => e.re.test(l.code))) return;
      hors.push(f + ':' + l.n + ' ' + l.code.trim().slice(0, 120));
    }));
    expect(hors).toEqual([]);
  });
  test('la région existe, dans moteur.js, une fois, et porte ses littéraux (« La prochaine fois », « Il te manque »)', () => {
    const l = lignesDeCode('moteur.js').filter((x) => x.dedans);
    expect(l.filter((x) => /'La prochaine fois'/.test(x.code)).length).toBe(1);
    // 5b-2 : UN SEUL libellé. « Prochaine séance » n'existe plus dans le moteur (ni dans la région, ni ailleurs).
    expect(l.filter((x) => /'Prochaine séance'/.test(x.code)).length).toBe(0);
    expect(/'Prochaine séance|'Prochaine fois'|\. Prochaine fois/.test(fs.readFileSync(path.join(DOSSIER, 'moteur.js'), 'utf8').split('\n').map((c) => c.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '')).join('\n'))).toBe(false);
    expect(l.filter((x) => /'Il te manque '/.test(x.code)).length).toBe(1);
    expect(fs.readFileSync(path.join(DOSSIER, 'moteur.js'), 'utf8').split('// ══ PR 5a (chantier « Les mots disent vrai », MOTEUR §9.48)').length).toBe(2);
  });
  test('chaque exception est utilisée (la liste dit ce qui est)', () => {
    const toutes = [];
    fichiers.forEach((f) => lignesDeCode(f).forEach((l) => { if (!l.dedans && MOTIF.test(l.code)) toutes.push(l.code); }));
    EXCEPTIONS.forEach((e) => expect([e.raison, toutes.some((c) => e.re.test(c))]).toEqual([e.raison, true]));
  });
  test('un littéral écrit hors région est attrapé (discriminant)', () => {
    ["return 'Prochaine séance : ' + x;", "return 'Il te manque ' + n;", "texte = 'La prochaine fois : ' + x;"].forEach((faux) => {
      expect(MOTIF.test(faux) && !EXCEPTIONS.some((e) => e.re.test(faux))).toBe(true);
    });
  });
});
