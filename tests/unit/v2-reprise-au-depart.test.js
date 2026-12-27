/** @jest-environment node */
//
// 27/12/2026 — « ON REPART EN DOUCEUR ? » RESTÉE SANS RÉPONSE SE POSE AVANT LA SÉANCE (specs/deltas/2026-12-27-reprise-avant-la-seance.md, `apresLaReprise`).
// Le vrai code d'`app.js`, ses voisins remplacés. À l'écran : tests/banc/reprise-ecran.js, scénarios J et K.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(nom) {
  const i = APP.search(new RegExp('\\n  (async )?function ' + nom + '\\('));
  if (i < 0) throw new Error('fonction absente : ' + nom);
  return APP.slice(i + 1, APP.indexOf('\n  }\n', i) + 5);
}
// `questions` : ce que l'accueil a encore à demander ; une réponse retire la première.
const decor = (o) => {
  const faits = [], questions = (o.questions || []).slice();
  const ctx = {
    faits, vue: null, DELAI_AVANT_COMMENCER: 200, setTimeout, Date, Promise, prete: o.prete !== false,
    horsLigne: () => o.horsLigne === true, lectureDeLaReprise: () => ctx.prete, $: (id) => id,
    cartesDeLAccueil: () => { const q = (cle) => (auDepart) => (auDepart === true && questions[0] === cle
      ? { accueil: { carte: { cle } }, surProposition: (c, p) => { faits.push('oui ' + cle); questions.shift(); }, surPlusTard: () => { faits.push('non ' + cle); questions.shift(); if (cle === 'reprise') questions.length = 0; } } : null);
      return { reprise: q('reprise'), figures: q('figures') }; },
    Rendu: { rendreRepriseAuDepart: (cible, vue) => { ctx.vue = vue; faits.push('question ' + vue.accueil.carte.cle); } },
    ouvrirVoile: () => faits.push('ouverte'), fermerVoile: () => faits.push('fermée'), avantDeCommencer: (f) => { faits.push('relu'); return f(); }
  };
  vm.createContext(ctx);
  vm.runInContext(extraire('apresLaReprise'), ctx);
  return { ctx, faits, questions, partir: () => ctx.apresLaReprise(() => { faits.push('séance'); }) };
};

describe('la question de la reprise, au départ d’une séance', () => {
  test('rien à demander : la séance démarre, sans feuille', async () => {
    const d = decor({}); await d.partir();
    expect(d.faits).toEqual(['séance']);
  });
  test('⚠️ DISCRIMINANT — sans réponse : la question se pose et la séance attend ; « Oui », puis les figures, puis la séance', async () => {
    const d = decor({ questions: ['reprise', 'figures'] }); await d.partir();
    expect(d.faits).toEqual(['question reprise', 'ouverte']);
    await d.ctx.vue.surProposition({}, { type: 'reprise:oui' });
    expect(d.faits.slice(2)).toEqual(['fermée', 'oui reprise', 'relu', 'question figures', 'ouverte']);
    await d.ctx.vue.surPlusTard({});
    expect(d.faits.slice(7)).toEqual(['fermée', 'non figures', 'relu', 'séance']);
  });
  test('« Non » aux charges : la séance, rien d’autre', async () => {
    const d = decor({ questions: ['reprise', 'figures'] }); await d.partir();
    await d.ctx.vue.surPlusTard({});
    expect(d.faits.slice(2)).toEqual(['fermée', 'non reprise', 'relu', 'séance']);
  });
  test('⚠️ sans réseau : la question se pose avec ce que le téléphone sait', async () => {
    const d = decor({ questions: ['reprise'], prete: false, horsLigne: true }); await d.partir();
    expect(d.faits).toEqual(['question reprise', 'ouverte']);
  });
  test('⚠️ le serveur finit d’être lu pendant l’attente et la réponse y était déjà : aucune question', async () => {
    const d = decor({ questions: ['reprise'], prete: false });
    setTimeout(() => { d.questions.length = 0; d.ctx.prete = true; }, 60);
    await d.partir();
    expect(d.faits).toEqual(['séance']);
  });
  test('la lecture ne finit pas : l’attente a une fin, et la question se pose', async () => {
    const d = decor({ questions: ['reprise'], prete: false }); await d.partir();
    expect(d.faits).toEqual(['question reprise', 'ouverte']);
  });
  test('les trois départs coachés passent par elle ; une activité et des étirements, non', () => {
    ['demarrerSeance', 'demarrerSeanceLibre', 'refaireSeance'].forEach((n) => expect(extraire(n)).toMatch(/avantDeCommencer\(function \(\) \{\s*return apresLaReprise\(/));
    ['commencerLesEtirements', 'enregistrerActivite'].forEach((n) => expect(extraire(n)).not.toMatch(/apresLaReprise/));
  });
});

describe('les mots de la feuille du départ (écrits par le moteur)', () => {
  require('../../v2/js/modele.js'); require('../../v2/js/profil.js'); require('../../v2/js/palier.js'); require('../../v2/js/periode.js');
  const M = require('../../v2/js/moteur.js');
  const mots = (coupure, doses) => M.invitationDeReprise(coupure, doses).auDepart;
  test('les charges : un texte court, trois réponses qui disent ce qu’elles font', () => {
    const m = mots({ remontee: 'marche' });
    expect(m.fait).toBe('Je pars plus léger qu’avant aux exercices avec une charge. Si ta première série est facile, la charge remonte dès la séance, sinon à la suivante. Ton niveau ne change pas.');
    expect([m.oui, m.pas, m.conseil('Oui')]).toEqual(['Oui, en douceur', 'Ne pas démarrer', 'Conseillé : oui. Pourquoi ?']);
  });
  test('une partie des exercices, et moins de séries : dits aussi', () => {
    expect(mots({ remontee: 'marche' }, { doses: 1, charges: 3 }).fait).toMatch(/^Je pars plus léger qu’avant sur un exercice\. Si /);
    expect(mots({ remontee: 'marche', moinsDeSeries: true }).fait).toMatch(/Ta première séance compte aussi moins de séries\./);
  });
  test('les figures : son nom en titre quand elle est seule, jamais « On repart en douceur ? » une seconde fois', () => {
    const FL = { nom: 'Front Lever Une Jambe', dernier: 10, dessous: { nom: 'Front Lever Groupé Avancé', seuil: 12 } }, LS = { nom: 'L-Sit Groupé', dernier: 20, dessous: null };
    const une = M.invitationDeFigures({ figure: 'choix' }, [FL], 'normal').auDepart, deux = M.invitationDeFigures({ figure: 'choix' }, [FL, LS], 'normal').auDepart;
    expect([une.titre, une.note]).toEqual(['Front Lever Une Jambe', 'Les deux se pratiquent, à toi de choisir.']);
    expect(une.fait).toMatch(/^Tu gardes ta figure avec des tenues de 6 s/);
    expect(deux.titre).toBe('Tes figures');
    expect(deux.fait).toMatch(/^Front Lever Une Jambe : tu gardes .* L-Sit Groupé : tu gardes /);
    expect(M.invitationDeFigures({ figure: 'choix' }, [LS], 'normal').auDepart.note).toBe('Un repère de pratiquants, pas une étude : à toi de choisir.');
  });
});
