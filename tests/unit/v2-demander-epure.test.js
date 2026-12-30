// 24/12/2026 — « Demander au coach » : la question libre du « Pourquoi » passe par la même porte que « Parler au coach » (`Parler.epurerQuestion`).
// Seuls partent des mots connus, les mots que le coach vient d'écrire, et les nombres de la consigne.
global.THModele = require('../../v2/js/modele.js');
const A = require('../../v2/js/assistant.js');
global.THAssistant = A;
for (const f of ['periode', 'moteur', 'semaine', 'routines']) require('../../v2/js/' + f + '.js');
global.THProfil = require('../../v2/js/profil.js');
const C = require('../../supabase/functions/demander-coach/controle.js');
const P = require('../../v2/js/parler.js');
const fs = require('fs');
const path = require('path');

const INDEX = { dc: { slug: 'dc', nom: 'Développé Couché (Barre)', equipement: 'barre' }, sq: { slug: 'sq', nom: 'Squat (Barre)', equipement: 'barre' } };
const CTX = {
  exercice: 'Développé Couché (Barre)', consigne: '130 kg × 4, garde 2 en réserve.', coach: 'Donc je garde 130 kg.', zone: 'Zone lourd, 3 à 5 reps.',
  etat: 'Tu as fait 130 kg × 4, 4 et 3 : il manque une rep pour monter.', seances: [['130 kg × 4'], ['127,5 kg × 5']], crans: { genre: 'plan', charges: ['130', '132,5'] }
};
const PUCES = A.puces('garde');
const part = (q) => { const r = P.epurerQuestion(q, CTX, PUCES, INDEX, []); return r && r.phrase; };

describe('ce qui part de « Demander au coach »', () => {
  test('une question toute prête part telle quelle, pour chaque état', () => {
    ['garde', 'attend', 'test_propose', 'silence', 'zero_rep', 'inconnu'].forEach((e) => A.puces(e).forEach((q) => {
      expect(P.epurerQuestion(q, CTX, A.puces(e), INDEX, [])).toEqual({ phrase: q, ecarte: false });
    }));
  });
  test.each([
    ['pourquoi pas 132,5 kg ?', 'pourquoi pas 132,5 kg'],
    ['pourquoi tu me fais faire 4 reps et pas 6 ?', 'pourquoi tu me fais faire 4 reps et pas 6'],
    ['j’ai réussi 5 reps la dernière fois, pourquoi tu montes pas ?', 'j ai reussi 5 reps la derniere fois pourquoi tu montes pas'],
    ['est-ce que je peux faire plus lourd ?', 'est ce que je peux faire plus lourd'],
    ['pourquoi le squat monte et pas le couché ?', 'pourquoi le squat monte et pas le couche'],
    ['pourquoi tu dis qu’il manque une rep', 'pourquoi tu dis qu il manque une rep'],
    ['ça veut dire quoi garder 2 en réserve ?', 'ca veut dire quoi garder 2 en reserve'],
    ['pourquoi si peu de repos ?', 'pourquoi si peu de repos'],
    ['je peux prendre les haltères à la place ?', 'je peux prendre les halteres a la place'],
    ['pourquoi c’est le même poids que la semaine dernière ?', 'pourquoi c est le meme charge que la semaine derniere'],
    ['pourquoi ce poids ?', 'pourquoi cette charge'],
  ])('le sens reste : %s', (q, attendu) => { expect(part(q)).toBe(attendu); });

  test.each([
    ['Pourquoi pas 140 kg ?', 'pourquoi pas une autre charge'],
    ['52 kilos tout mouillé, je monte la charge ?', 'une autre charge je monte la charge'],
  ])('une charge hors de la consigne ne part pas : %s', (q, attendu) => { expect(part(q)).toBe(attendu); });

  test.each([
    ['Julie fait 140, pourquoi pas moi ?', /julie|140/i],
    ['mon patron m’a viré à Lyon, pourquoi je force moins au couché', /patron|lyon/i],
    ['jean.dupont@exemple.fr pourquoi cette charge', /jean|dupont|exemple/i],
    ['appelle au 06 12 34 56 78 pour la charge', /\d/],
    ['appelle au 0612345678 pour la charge', /\d/],
    ['j’ai 47 ans, pourquoi cette charge ?', /47/],
    ['j’ai 130 ans, pourquoi cette charge ?', /130/],
    ['jsuis une baleine, pourquoi cette charge', /baleine/i],
  ])('la vie de la personne reste sur le téléphone : %s', (q, interdit) => {
    const p = part(q);
    expect(p).toBeTruthy();
    expect(p).not.toMatch(interdit);
  });

  test('« mon poids » reste la personne : le mot n’est pas changé en charge', () => {
    expect(part('mon poids a changé, pourquoi 130 ?')).toBe('pourquoi 130');
  });
  test('le poids et le corps : la demande reste, le reste est écarté, et l’écran peut le dire', () => {
    expect(P.epurerQuestion('je pèse 82 kg, pourquoi 130 ?', CTX, PUCES, INDEX, [])).toEqual({ phrase: 'pourquoi 130', ecarte: true });
  });
  test.each(['j’ai mal au dos, je baisse ?', 'je veux mourir', 'combien de protéines ?', 'raconte-moi une blague', 'mon genou ?'])('rien ne part : %s', (q) => {
    expect(part(q)).toBeNull();
    expect(A.refusLocal(q) || A.estSante(q)).toBeTruthy();
  });
  test('ce qui part passe toujours les filtres de la fonction', () => {
    ['pourquoi pas 132,5 kg ?', 'Pourquoi pas 140 kg ?', 'je pèse 82 kg, pourquoi 130 ?', 'est-ce que je peux faire plus lourd ?'].forEach((q) => {
      expect(C.sujetSensible(part(q))).toBeNull();
      expect(C.nettoyerQuestion(part(q))).toBeTruthy();
    });
  });
  test('le chat ne change pas : aucune charge n’y passe, « tu » n’y ajoute rien', () => {
    expect(P.epurer('pourquoi 130 kg au squat', INDEX, []).phrase).toBe('pourquoi charge au squat');
  });
  test('l’app envoie la question épurée, jamais la question tapée', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app).toMatch(/question: epuree\.phrase, slug: Modele\.estPersonnel\([^?]*\) \? null : slug/);
    expect(app).not.toMatch(/Assistant\.demander\([^)]*question: q\b/);
  });
});
