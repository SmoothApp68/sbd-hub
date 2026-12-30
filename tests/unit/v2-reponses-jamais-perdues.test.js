/** @jest-environment node */
//
// 25/12/2026 — AUCUNE RÉPONSE À UNE CARTE NE SE PERD (delta 2026-12-25-reponses-jamais-perdues.md).
//   1. « Annuler » d'une carte ne rend que SA réponse : celle donnée entre-temps à une autre carte reste.
//   2. Un envoi arrivé au serveur sans que l'app l'apprenne : ce que la personne change ensuite s'écrit quand même.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const mainLibre = require('./helpers-main.js');
['modele', 'semaine', 'periode', 'moteur'].forEach((m) => require('../../v2/js/' + m + '.js'));   // `Questionnaire` les lit
const Profil = require('../../v2/js/profil.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
};
const copie = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const oui = { r: 'oui', le: '2026-12-25' }, non = { r: 'non', le: '2026-12-25' };

describe('1 — « Annuler » ne rend que ce que son geste a écrit', () => {
  function banc(cartes) {
    const ctx = { console, Object, Array, Promise, Profil, Modele: { copieProfonde: copie }, Moteur: { jourCivil: () => '2026-12-25' }, Date,
      profil: { cartes_semaine: copie(cartes) }, faitEquilibre: null, memoEquilibres: null, texteErreur: String,
      reponsesDesCartes: () => ctx.profil.cartes_semaine, repeindreLesEquilibres: () => {},
      Equilibres: { reponse: () => non, contexteDesRefus: () => '', phraseDuSilence: () => 'Noté.' },
      poserProfil: async (champs) => { ctx.profil = Object.assign({}, ctx.profil, champs); } };
    vm.createContext(mainLibre(ctx));
    vm.runInContext(['suiviDesReponses', 'noterLaReponse', 'noterLesReponses', 'contexteDesReponses', 'repondreALaCarte', 'pasMaintenantEquilibre', 'direLEchecDeLaCarte'].map(extraire).join('\n'), ctx);
    return ctx;
  }
  const ailleurs = (ctx, r) => { ctx.profil = Object.assign({}, ctx.profil, { cartes_semaine: Object.assign({}, ctx.profil.cartes_semaine, r) }); };

  test('⚠️ DISCRIMINANT — « Pas maintenant », puis une autre carte répondue, puis « Annuler » : l’autre réponse reste', async () => {
    const b = banc({ ancienne: oui });
    await b.pasMaintenantEquilibre({ cle: 'dos' });
    const annuler = b.faitEquilibre.surAnnuler;
    ailleurs(b, { effort_b1: oui });
    await annuler();
    expect(b.profil.cartes_semaine).toEqual({ ancienne: oui, effort_b1: oui });
  });

  test('⚠️ une réponse notée (piste, reprise) : la même règle ; une réponse remplacée retrouve sa valeur d’avant', async () => {
    const b = banc({ pistes: { squat: { ou: 'bas', le: '2026-12-01' } } });
    await b.noterLaReponse('pistes', { squat: { ou: 'bas', le: '2026-12-01' }, couche: { ou: 'haut', le: '2026-12-25' } }, true, 'Noté.');
    ailleurs(b, { decharge_b1: non });
    await b.faitEquilibre.surAnnuler();
    expect(b.profil.cartes_semaine).toEqual({ pistes: { squat: { ou: 'bas', le: '2026-12-01' } }, decharge_b1: non });
  });

  test('deux réponses sous la même clé (deux routines) : annuler la première garde la seconde', () => {
    const avant = {}, apres = { geste_routine: { r1: { squat: 'garder' } } };
    const maintenant = { geste_routine: { r1: { squat: 'garder', dips: 'retirer' }, r2: { couche: 'garder' } } };
    expect(Profil.reponsesSansLeGeste(maintenant, avant, apres)).toEqual({ geste_routine: { r1: { dips: 'retirer' }, r2: { couche: 'garder' } } });
    expect(Profil.reponsesSansLeGeste(apres, avant, apres)).toEqual({});     // rien d'autre : la clé s'en va, pas un objet vide
  });

  test('un geste qui n’a rien écrit : « Annuler » n’écrit rien', async () => {
    const b = banc({ x: oui });
    const avant = b.profil;
    await b.suiviDesReponses().rendre();
    expect(b.profil).toBe(avant);
  });

  test('garde : aucune carte ne remet la photo de toutes les réponses', () => {
    expect(APP).not.toMatch(/poserProfil\(\{ cartes_semaine: (avant|avantReponses) \}\)/);
  });
});

// Le serveur : `perdre` = il écrit, mais la réponse n'arrive jamais (réseau coupé, app fermée).
function serveur(cartes) { return { ligne: { id: 'u1', cartes_semaine: copie(cartes) }, perdre: false }; }
function appareil(base, disque) {
  const d = disque || {};
  const ctx = { console: { warn: () => {} }, Promise, Date, Object, Array, JSON, Profil, texteErreur: String,
    profil: copie(d.profil || base.ligne), profilAEnvoyer: d.attente ? copie(d.attente) : false, envoiProfil: null, versionProfil: 0, ligneACreer: false, pseudoAInscrire: null,
    generation: 1, generationValide: () => true, ecranCourant: 'saisie', objectifsSuiventLeProfil: () => {}, effacerPseudoPris: () => {},
    Cache: { peutEnvoyer: () => true }, userId: () => 'u1', identifiantDuProfil: async () => 'u1',
    rendreBandeauQuestionnaire: () => {}, Questionnaire: require('../../v2/js/questionnaire.js'), refermerLInscriptionFinie: () => {}, ouvrirQuestionnaireSiDu: () => {}, refusProfil: null,
    disque: { profil: copie(d.profil || base.ligne), attente: d.attente || false },
    sauverProfilLocal: async () => { ctx.disque = { profil: copie(ctx.profil), attente: copie(ctx.profilAEnvoyer) }; },
    Donnees: { monProfil: async () => copie(base.ligne),
      enregistrerProfil: async (id, champs) => {
        base.auDepart = copie(ctx.disque);
        Object.assign(base.ligne, copie(champs));
        if (base.perdre) throw new Error('Failed to fetch');
        return copie(base.ligne);
      } } };
  vm.createContext(mainLibre(ctx));
  ['envoyerProfil', 'envoyerProfilMaintenant', 'poserProfil'].forEach((n) => vm.runInContext(extraire(n), ctx));
  return { ctx, poser: async (cartes) => { await ctx.poserProfil({ cartes_semaine: cartes }); await ctx.envoiProfil; }, envoyer: () => ctx.envoyerProfil() };
}

describe('2 — parti sans réponse du serveur : le geste suivant compte', () => {
  const TARD = { 'question:sexe': { tard: '2026-12-25', fois: 1 } };

  test('⚠️ DISCRIMINANT — « Plus tard » arrivé sans confirmation, puis « Annuler » : le serveur l’oublie', async () => {
    const base = serveur({ ancienne: oui }), a = appareil(base);
    base.perdre = true;
    await a.poser(Object.assign({ ancienne: oui }, TARD));
    expect(base.ligne.cartes_semaine).toEqual(Object.assign({ ancienne: oui }, TARD));   // arrivé, l'app ne le sait pas
    base.perdre = false;
    await a.poser({ ancienne: oui });
    expect(base.ligne.cartes_semaine).toEqual({ ancienne: oui });                          // avant : TARD restait
    expect(a.ctx.profilAEnvoyer).toBe(false);
  });

  test('⚠️ une annulation arrivée sans confirmation, l’app fermée, la réponse redonnée à l’identique : elle tient', async () => {
    const base = serveur(TARD), a = appareil(base);
    base.perdre = true;
    await a.poser({});
    const b = appareil(base, a.ctx.disque);           // l'app rouverte sur ce que le téléphone a gardé
    base.perdre = false;
    await b.poser(TARD);
    expect(base.ligne.cartes_semaine).toEqual(TARD);   // avant : la réponse se perdait
    expect(b.ctx.profil.cartes_semaine).toEqual(TARD);
  });

  test('⚠️ ce qui part est noté sur le téléphone AVANT de partir', async () => {
    const base = serveur({}), a = appareil(base);
    await a.poser(TARD);
    expect(base.auDepart.attente._partis).toEqual({ cartes_semaine: [TARD] });
  });

  test('deux envois perdus de suite, puis le retour au début : rien des deux ne reste', async () => {
    const base = serveur({}), a = appareil(base);
    base.perdre = true;
    await a.poser({ a: oui }); await a.poser({ a: oui, b: oui });
    base.perdre = false;
    await a.poser({});
    expect(base.ligne.cartes_semaine).toEqual({});
  });

  test('ce qu’un autre appareil a posé entre-temps reste, avec ou sans envoi perdu', async () => {
    const base = serveur({}), a = appareil(base);
    base.perdre = true;
    await a.poser({ a: oui });
    base.ligne.cartes_semaine.ailleurs = non;
    base.perdre = false;
    await a.poser({});
    expect(base.ligne.cartes_semaine).toEqual({ ailleurs: non });
  });

  test('l’attente ne grossit pas : la même valeur ne se note qu’une fois, et la confirmation l’efface', () => {
    const c = { cartes_semaine: TARD };
    const x = Profil.noterLeDepart(Profil.noterLeDepart(c, c), c);
    expect(x._partis.cartes_semaine).toEqual([TARD]);
    expect(Profil.retirerEnvoyes(x, c)).toBe(false);
    expect(Profil.noterLeDepart(true, c)).toBe(true);
    expect(Profil.champsEnAttente(x, {})).toEqual(c);   // `_partis` ne part jamais en base
  });
});

describe('3 — une clé à étages retirée ailleurs (relecture de la 1304)', () => {
  const fondre = (base, avant, ici) => Profil.fusionnerParCle({ cartes_semaine: ici }, { cartes_semaine: base }, { cartes_semaine: ici, _avant: { cartes_semaine: avant } }).cartes_semaine;
  test('⚠️ DISCRIMINANT — la base n’a plus la clé : seulement ce qui a changé ici y retourne', () => {
    expect(fondre({}, { geste: { x: 1 } }, { geste: { x: 1, y: 2 } })).toEqual({ geste: { y: 2 } });
    expect(fondre({}, { geste: { x: 1, y: 2 } }, { geste: { x: 1 } })).toEqual({});           // ici, seulement un retrait : rien à remettre
  });
  test('une clé neuve, ou une réponse datée, part entière', () => {
    expect(fondre({}, {}, { geste: { x: 1 } })).toEqual({ geste: { x: 1 } });
    expect(fondre({}, { c: { r: 'non', le: '2026-12-24' } }, { c: { r: 'oui', le: '2026-12-25' } })).toEqual({ c: { r: 'oui', le: '2026-12-25' } });
  });
});
