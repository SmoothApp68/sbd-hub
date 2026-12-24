// 23/12/2026 — « Parler au coach », la seconde relecture (IAP-1, 2, 3, 9, 10, 11, 6) : ce qui part garde le SENS de la phrase, ne cite que ce qui est
// cité, et reconnaît la bibliothèque. Rejoué sur le catalogue entier.
global.THModele = require('../../v2/js/modele.js');
const A = global.THAssistant = require('../../v2/js/assistant.js');
for (const f of ['periode', 'moteur', 'semaine', 'routines']) require('../../v2/js/' + f + '.js');
global.THProfil = require('../../v2/js/profil.js');
const C = require('../../supabase/functions/demander-coach/controle.js');
const P = require('../../v2/js/parler.js');
const CATALOGUE = require('./fixtures/catalogue-fiches-2026-12-11.json');
const ALIAS = [['DC', 'developpe_couche_barre'], ['Pec Deck', 'ecarte_machine'], ['Cat Cow', 'chat_vache']].map(([alias, slug]) => ({ alias, slug }));
const INDEX = {}, TOUS = {};
CATALOGUE.forEach((e) => { INDEX[e.slug] = e; TOUS[e.slug] = 1; });
const part = (q) => { const r = P.epurer(q, INDEX, ALIAS); return r && r.phrase; };
const cites = (q) => P.listesPourLeModele(part(q), TOUS, INDEX, ALIAS).exercices_faits;

describe('IAP-1 — un refus et la demande contraire donnent deux textes différents', () => {
  test.each([
    ['je veux jamais faire de squat', 'je veux faire de squat', 'jamais'], ['arrête de me mettre des tractions', 'de me mettre des tractions', 'arrete'],
    ['stop les fentes', 'les fentes', 'stop'], ['évite le soulevé de terre', 'le soulevé de terre', 'evite'], ['aucune séance jambes', 'séance jambes', 'aucune'],
    ['zéro squat', 'squat', 'aucun'], ['tout sauf le squat', 'tout le squat', 'sauf'], ['hormis le squat', 'le squat', 'hormis'], ['ni dips ni tractions', 'dips tractions', 'ni'],
    ['diminue le volume pecs', 'le volume pecs', 'diminue'], ['raccourcis mes séances', 'mes séances', 'raccourcis'], ['laisse tomber les dips', 'les dips', 'laisse tomber'],
    ['je hais le squat', 'je le squat', 'hais'], ['j’en ai marre du squat', 'j’en ai du squat', 'marre'], ['interdit de dips', 'de dips', 'interdit']
  ])('%s', (refus, contraire, mot) => {
    expect(' ' + part(refus) + ' ').toContain(' ' + mot + ' ');
    expect(part(refus)).not.toBe(part(contraire));
  });
});

describe('IAP-2 — un exercice se cite au mot exact', () => {
  test.each(['coach, pourquoi cette charge ?', 'je veux prendre du muscle', 'je veux plus de force', 'programme pour mes bras'])('ne cite rien : %s', (q) => {
    expect(cites(q)).toEqual([]);
  });
  test('ce qui est nommé reste cité : au pluriel, en abrégé, avec une faute', () => {
    expect(cites('mes tractions négatives')).toContain('traction_negative');
    expect(cites('mes trations')).toContain('tractions');
    expect(cites('pourquoi 100 au DC')).toEqual(['developpe_couche_barre']);
    expect(cites('mon couché stagne')).toContain('developpe_couche_barre');
    expect(cites('je veux faire un muscle-up')).toContain('muscle_up');
  });
});

describe('IAP-3 — un exercice de la bibliothèque ou une figure n’est jamais « hors sujet »', () => {
  test.each([['comment réussir le back lever', 'exercice comment reussir le back lever'], ['je veux le drapeau', 'exercice je veux le drapeau'],
    ['élévation latérale un bras', 'exercice elevation laterale un bras']])('%s', (q, attendu) => {
    expect(part(q)).toBe(attendu);
    expect(C.sujetSensible(attendu)).toBeNull();      // la fonction déployée l'accepte telle quelle
  });
  test('sur toute la bibliothèque : 98 exercices sur 100 au moins partent, et la fonction ne refuse aucune de ces phrases', () => {
    const phrases = CATALOGUE.map((e) => part('je veux faire plus de ' + e.nom)).filter(Boolean);
    expect(phrases.length / CATALOGUE.length).toBeGreaterThan(0.98);
    phrases.forEach((p) => expect(C.sujetSensible(p)).toBeNull());
  });
  test.each(['mon épaule ?', 'plus de pecs', 'mes genoux et ma poitrine', 'ma tête tourne sur la chaise romaine', 'mon ventre dépasse sur la chaise', 'mon coude craque', 'mal au genou en fente'])(
    'le corps et la santé restent les premiers : %s', (q) => { expect(part(q)).toBeNull(); });
});

describe('IAP-9 — ni un mot sur soi, ni un poids en emoji, ni un numéro', () => {
  test.each([
    ['je suis une vache, programme 3 jours', 'je une programme 3 jours'], ['je me sens comme une crevette, séance dos', 'je me une seance dos'],
    ['tirer chat-vache', 'exercice tirer chat vache'],
    ['séance 6️⃣5️⃣ kg squat', 'seance charge squat'], ['séance 6 5 kg squat', 'seance charge squat'],
    ['06 12 34 56 78 pour mes séances', 'pour mes seances'], ['trois quatre séances', '3 4 seances']
  ])('%s → %s', (q, attendu) => { expect(part(q)).toBe(attendu); });
});

describe('IAP-10 — une durée sans « min »', () => {
  test.each([['je veux des séances de 45', 'je veux des seances de 45 min'], ['4 séances de 45 svp', '4 seances de 45 min'], ['jveux4séances', 'jveux 4 seances'],
    ['des séances de 95 kg', 'des seances de'], ['des séances de 47', 'des seances de'], ['séances de 80 au squat', 'seances de charge au squat']])('%s → %s', (q, attendu) => { expect(part(q)).toBe(attendu); });
});

describe('le câblage', () => {
  const app = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  test('IAP-11 : sans réponse, la phrase TAPÉE revient dans le champ, jamais par-dessus une autre', () => {
    expect(app).toMatch(/var tapee = q;\s*q = epuree\.phrase;/);
    expect(app).toMatch(/if \(res\.genre !== 'compris' && res\.genre !== 'local' && !p\.saisie\) p\.saisie = tapee;/);
  });
  test('IAP-6 : un interrupteur par accord, présent même sans accès à l’IA dès qu’un accord est donné ; couper écrit `null`', () => {
    expect(app).toMatch(/\[\['coach_parler_accord_a', Parler\.TEXTES\], \['assistant_accord_a', Assistant\.TEXTES\]\]/);
    expect(app).toMatch(/if \(acces \|\| donne\) lignes\.push/);
    expect(app).toMatch(/if \(profil && profil\[colonne\]\) \{\s*champs\[colonne\] = null;/);
    [P.TEXTES, A.TEXTES].forEach((t) => { expect(t.reglage).toMatch(/^Accord pour « /); expect(t.reglageAide).toMatch(/une IA\. Coupé, rien ne part\.$/); });
  });
});

// 24/12/2026 (MED-3) — « plus » dit « davantage » ou « ne … plus » : sans le mot d'à côté, la phrase arrivait avec le sens contraire.
describe('MED-3 — « plus » ne part jamais sans le mot qui lui donne son sens', () => {
  test.each([
    ["j'ai plus envie de tractions", 'j ai plus envie de tractions'], ['je supporte plus les fentes', 'je supporte plus les fentes'],
    ['le squat me gave', 'le squat me deplait'], ['les fentes me saoulent', 'les fentes me deplait'], ['je kiffe pas le squat', 'je kiffe pas le squat'],
    ['je préfère le couché au squat', 'je prefere le couche au squat'], ['plus de tractions', 'plus de tractions'], ['une série de plus', 'une serie de plus'],
    ['plus souvent des tractions', 'plus souvent des tractions'], ['je peux plus voir les fentes', 'je peux plus voir les fentes']
  ])('part avec son sens : %s', (q, attendu) => expect(part(q)).toBe(attendu));
  test.each(['je tolère plus les fentes', "j'encaisse plus les tractions", 'ça me botte plus les tractions'])('ne part pas, l’app demande : %s', (q) => {
    expect(part(q)).toBeNull();
    expect(P.repliLocal(q, INDEX, ALIAS)).toEqual({ sujet: 'sens_perdu', texte: P.TEXTES.sensPerdu, puces: [] });
  });
  test.each([ // CEC-1 : des phrases d'entraînement courantes, qu'une garde trop large arrêtait
    ['je veux être plus fort au squat', 'je veux etre plus fort au squat'], ['encore plus de squat', 'encore plus de squat'],
    ['je veux aussi plus de tractions', 'je veux aussi plus de tractions'], ['toujours plus de pompes', 'toujours plus de pompes'],
    ['je veux tenir plus longtemps en planche', 'je veux tenir plus longtemps en planche'], ['insister plus sur les fessiers', 'insister plus sur les fessiers'],
    ['progresser plus rapidement au couché', 'progresser plus rapidement au couche'], ['un peu plus de tractions', 'un peu plus de tractions']
  ])('une phrase courante ne se fait pas arrêter : %s', (q, attendu) => expect(part(q)).toBe(attendu));
  test('« je me gave » parle de l’assiette : le mot reste sur le téléphone', () => {
    expect(part('je me gave le soir, je veux faire du squat')).not.toMatch(/gave|deplait/);
  });
  test('« le plus … » et une phrase hors liste gardent leur réponse', () => {
    expect(part("le plus important c'est le squat")).not.toBeNull();
    expect(P.repliLocal('bonjour', INDEX, ALIAS).sujet).toBe('hors_liste');
  });
});
