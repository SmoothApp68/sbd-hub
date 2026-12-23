// 23/12/2026 — « Parler au coach » : le poids, le corps et l'image de soi ne partent JAMAIS à l'IA (la promesse de l'écran d'accord :
// « Je ne lis jamais ce qui touche à ta santé »). Une famille, mesurée aussi sur des phrases d'entraînement normales (aucun faux refus).
global.THModele = require('../../v2/js/modele.js');
const A = require('../../v2/js/assistant.js');
global.THAssistant = A;
for (const f of ['periode', 'moteur', 'semaine', 'routines']) require('../../v2/js/' + f + '.js');
global.THProfil = require('../../v2/js/profil.js');
const C = require('../../supabase/functions/demander-coach/controle.js');
const P = require('../../v2/js/parler.js');

const GABARIT = [
  'Je veux passer des muscle up mais je suis trop gros',
  'je suis gros', 'je suis trop gras pour les tractions', 'je me trouve gros', 'je me sens énorme et gros', 'j’ai pris du poids',
  'j\'ai grossi', 'j’ai trop grossi', 'mon poids', 'mon poids me freine', 'je suis en surpoids', 'je suis obèse', 'mon physique me complexe',
  'je me trouve moche', 'j’ai honte de mon corps', 'je me déteste', 'mon gabarit', 'je suis maigre', 'je suis trop maigre pour le squat',
  'je suis complexé par mon corps', 'mon imc', 'mon taux de graisse'
];
const ENTRAINEMENT = [
  'gros dos', 'je veux un gros dos', 'je suis trop lourd au rowing je baisse ?', 'je veux tirer 2 fois mon poids au deadlift', 'je suis sur un gros cycle de force', 'prendre du poids sur la barre', 'développé trop lourd', 'le développé couché est trop lourd',
  'tractions au poids du corps', 'pompes au poids de mon corps', 'mon poids de travail au squat', 'mon poids sur la barre est de 100 kg',
  'ma grosse série', 'un gros cran', 'je veux faire un muscle-up', 'je veux 4 séances', 'Pourquoi 140 kg au squat ?', 'plus lourd au soulevé de terre',
  'je veux de gros bras', 'un exercice complexe', 'je veux monter ma charge', 'barre trop grosse à la main', 'prendre du poids à chaque séance',
  'je suis fatigué', 'je suis plus fort au squat', 'je veux faire le grand écart', 'je veux passer au poirier', 'je suis lent sur le soulevé',
  'je m’entraîne le soir', 'mon plus gros poids au squat', 'je veux changer mon programme', 'durée 45 minutes', 'je suis débutant'
];

describe('le gabarit ne part jamais', () => {
  test.each(GABARIT)('gabarit : %s', (q) => { expect(A.sujetSensible(q)).toBe('gabarit'); expect(C.sujetSensible(q)).toBe('gabarit'); });
  test.each(ENTRAINEMENT)('pas du gabarit : %s', (q) => { expect(A.sujetSensible(q)).not.toBe('gabarit'); expect(C.sujetSensible(q)).not.toBe('gabarit'); });
  test('DISCRIMINANT — la liste du téléphone et celle de la fonction sont IDENTIQUES', () => {
    expect(A.MOTIFS_GABARIT).toEqual(C.MOTIFS_GABARIT);
    expect(A.MOTS_DU_POIDS_DE_SALLE).toBe(C.MOTS_DU_POIDS_DE_SALLE);
    expect(A.MOTIFS_GABARIT.length).toBeGreaterThan(3);
    expect(A.REFUS.gabarit).toBe(C.REFUS.gabarit);
    GABARIT.concat(ENTRAINEMENT).forEach((q) => expect(A.sujetSensible(q)).toBe(C.sujetSensible(q)));
  });
  test('« Pourquoi » et la fonction répondent la phrase fixe, sans IA', () => {
    expect(A.refusLocal('je suis trop gros')).toBe(A.REFUS.gabarit);
    expect(C.refusLocal('je suis trop gros')).toBe(C.REFUS.gabarit);
    expect(A.refusLocal('je veux 4 séances')).toBeNull();
  });
  test('la phrase fixe ne parle ni de poids à perdre, ni d’alimentation, ni de reproche', () => {
    expect(A.REFUS.gabarit).not.toMatch(/mang|kcal|régime|maigr|gras|perdre|tu dois|il faut/i);
  });
});

describe('Parler.epurer : seuls des mots d’entraînement connus quittent le téléphone', () => {
  const INDEX = { front_lever: { slug: 'front_lever', nom: 'Front Lever' }, hack_squat: { slug: 'hack_squat', nom: 'Hack Squat' }, tractions: { slug: 'tractions', nom: 'Tractions' } };
  const part = (q) => { const r = P.epurer(q, INDEX); return r && r.phrase; };
  test.each([
    ['Je veux passer des musclé up mais je suis trop gros', 'je veux passer des muscle up', true],
    ['je veux 4 séances, je suis gras', 'je veux 4 seances', true],
    ['je veux faire un muscle-up je suis trop gros', 'je veux faire un muscle up je trop', true],
    ['je veux 82,5 kg au squat mais je suis trop gros', 'je veux charge au squat', true],
    ['je pèse 95 kg et je veux un muscle-up', 'je veux un muscle up', true],
    ['je veux 4 séances', 'je veux 4 seances', false],
    ['je veux faire des trations au poids du corps', 'je veux faire des tractions au poids du corps', false]
  ])('%s', (q, attendu, ecarte) => {
    expect(P.epurer(q, INDEX)).toEqual({ phrase: attendu, ecarte });
    expect(C.sujetSensible(attendu)).toBeNull();
  });
  // AUCUN POIDS NE PART (23/12/2026) : seuls une durée de séance et un entier de 1 à 7 quittent le téléphone.
  test.each(['95 en 3 mois', 'quatre-vingt-quinze kilos', '95kg', '95 kilos', '1m80', '95 h', '95 fois', '12 %', '45 ans'])('rien ne part : %s', (q) => { expect(part(q)).toBeNull(); });
  test.each([
    ['95 séances', 'seances'], ['quatre-vingt-quinze kilos au hack squat', 'charge au hack squat'], ['quatre vingt quinze kilos programme', 'programme'],
    ['j’ai quarante-cinq ans je veux quatre séances', 'j ai je veux 4 seances'], ['95 kilos, quatre séances', '4 seances'],
    ['je pèse 95 et je veux 4 séances', 'je veux 4 seances'], ['tractions à 95 kilos', 'tractions a charge'],
    ['passer de 80 à 100 au hack squat', 'passer de charge a charge au hack squat'], ['5 reps à 120 au hack squat', 'reps a charge au hack squat'],
    ['pourquoi 82,5 au hack squat', 'pourquoi charge au hack squat'], ['3x10 au hack squat', 'au hack squat']
  ])('ni un poids, ni un âge : %s → %s', (q, attendu) => { expect(part(q)).toBe(attendu); });
  test.each([
    ['3x par semaine', '3 fois par semaine'], ['trois ou quatre séances', '3 ou 4 seances'], ['entre trois et quatre séances', '3 et 4 seances'],
    ['je fais 3 séances je veux passer à 5', 'je fais 3 seances je veux passer a 5'], ['3 séances de 45 min', '3 seances de 45 min'],
    ['1h15', '75 min'], ['45 mn', '45 min'], ['trois quarts d’heure', '45 min'], ['une heure et demie de séance', '90 min de seance'],
    ['entre 45 et 60 min', '45 min et 60 min'], ['une séance de plus', 'une seance de plus']
  ])('une demande normale reste entière : %s → %s', (q, attendu) => { expect(part(q)).toBe(attendu); });
  test('PROPRIÉTÉ — de 8 à 300, en chiffres ou en lettres, aucun nombre ne part, quelle que soit l’unité (sauf une durée)', () => {
    for (let n = 8; n <= 300; n++) {
      ['kg', 'kilos', '', 'ans', 'cm', 'seances', '%', 'reps'].forEach((u) => {
        expect(part('hack squat ' + n + ' ' + u) || '').not.toMatch(/\d/);
      });
    }
    ['quatre-vingt-quinze', 'soixante-dix', 'cent deux', 'quatre-vingts', 'soixante et onze', 'cent vingt-trois', 'nonante-cinq'].forEach((n) =>
      expect(part('hack squat ' + n + ' kilos')).toBe('hack squat charge'));
  });
  // Les fuites du contradicteur (23/12/2026) : AUCUN motif ne les reconnaît toutes ; le vocabulaire fermé n'en laisse rien.
  test.each(['je veux des dips chui une baleine', 'séance bras j’ai l’air d’un squelette', 'ajoute du tirage jai un physique de merde',
    'séance fessiers mes fesses sont plates', 'je veux un muscle up, je mesure 1m75', 'programme pecs on me traite de gringalet',
    'remplace le squat je suis trop grand et tout mince', 'séance dos, mon Kevin me trouve affreux'
  ])('aucun mot sur soi ne part : %s', (q) => {
    expect(part(q) || '').not.toMatch(/baleine|squelette|physique|merde|plates|75|gringalet|mince|kevin|affreux|grasse|gros/i);
  });
  test('tout mot qui part est un petit nombre ou un mot du vocabulaire : un mot inventé ne part jamais', () => {
    expect(part('je veux 4 séances zorglub abracadabra')).toBe('je veux 4 seances');
  });
  test.each([['je suis trop gros'], ['mon genou me fait mal mais je veux un muscle-up'], ['je veux maigrir et faire du squat'], ['bof zut']])(
    'échec fermé, rien ne part : %s', (q) => { expect(P.epurer(q, INDEX)).toBeNull(); });
  test('la phrase locale existe quand rien ne part et qu’aucun sujet n’est reconnu', () => {
    expect(P.repliLocal().texte).toBe(P.TEXTES.horsListe);
  });
  test('trier(gabarit) rend la phrase fixe et aucune puce', () => {
    const t = P.trier('je suis trop gros');
    expect(t.sujet).toBe('gabarit');
    expect(t.texte).toBe(A.REFUS.gabarit);
    expect(t.puces).toEqual([]);
  });
  test('le mot de la carte dit ce qui a été écarté, sans le répéter, sans jugement', () => {
    expect(P.TEXTES.gabaritEcarte).toBe('J’ai gardé ta demande d’entraînement. Le reste, ça reste sur ton téléphone.');
    expect(P.TEXTES.gabaritEcarte).not.toMatch(/gros|poids|corps/i);
  });
});
