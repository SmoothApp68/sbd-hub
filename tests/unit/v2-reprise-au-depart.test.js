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
    Rendu: { rendreCoachDeLAccueil: (cible, vue) => { ctx.vue = vue; faits.push('question ' + vue.accueil.carte.cle); } },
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
