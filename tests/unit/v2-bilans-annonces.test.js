/** @jest-environment node */
//
// 104 — L'ANNONCE D'UN BILAN NE REVIENT PAS SUR UN AUTRE APPAREIL (BILANS-V1, décision du 16/10/2026).
//
// LE DÉFAUT : l'annonce de l'année et du mois était mémorisée sur l'appareil seulement (`localStorage`) :
// un deuxième téléphone, ou le même après « effacer les données », la reposait.
//
// LE CORRECTIF : `profiles.bilans_annonces` (v2_086, `text[] NOT NULL DEFAULT '{}'`, au plus 200) — la liste des
// périodes annoncées ('2026', '2026-ete', '2026-09'). Une période est annoncée si elle n'est ni dans la colonne ni
// dans la mémoire de l'appareil ; annoncée, elle s'ajoute aux deux, au profil par son chemin d'écriture
// (`poserProfil`). L'annonce attend la lecture du profil (au plus 5 s).
//
// ⚠️ LA COLONNE PEUT NE PAS EXISTER ENCORE (migration pas lancée) : le profil doit continuer à se lire et à
// s'écrire — le défaut de #418 (une colonne nommée avant sa migration : plus de profil) ne se reproduit pas.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const mainLibre = require('./helpers-main.js');
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');   // 136 (F5) — la fenêtre de la médaille (`plancherDuMateriel`), comme dans index.html
const Bilan = require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
const Bilans = require('../../v2/js/bilans.js');
const Profil = require('../../v2/js/profil.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
};
const VARS = ['CLE_ANNONCE_BILAN', 'JOURS_D_ANNONCE', 'CLE_ANNONCE_ANNEE', 'ATTENTE_PROFIL_ANNONCE_MS', 'PREMIERE_ANNEE'].map((n) => {
  const m = new RegExp('^  var (?:[^\\n]*?\\b)?' + n + ' = [^,;]+', 'm').exec(APP);
  if (!m) throw new Error('introuvable : ' + n);
  return 'var ' + m[0].slice(m[0].indexOf(n)) + ';';
}).join('\n');
const tic = () => new Promise((r) => setImmediate(r));

// ═══ 1. LES RÈGLES PURES (profil.js) ═══════════════════════════════════════
describe('Profil — la liste des bilans annoncés', () => {
  test('`bilansAnnonces` : la liste du profil, sinon vide (profil absent, cache d’avant la colonne, valeur illisible)', () => {
    expect(Profil.bilansAnnonces({ bilans_annonces: ['2026', '2026-09'] })).toEqual(['2026', '2026-09']);
    expect(Profil.bilansAnnonces({})).toEqual([]);
    expect(Profil.bilansAnnonces(null)).toEqual([]);
    expect(Profil.bilansAnnonces({ bilans_annonces: null })).toEqual([]);
    expect(Profil.bilansAnnonces({ bilans_annonces: ['2026', null, 3, ''] })).toEqual(['2026']);
  });

  test('`ajouterBilansAnnonces` : sans doublon, dans l’ordre, sans muter l’entrée', () => {
    const l = ['2026-08', '2026-ete'];
    expect(Profil.ajouterBilansAnnonces(l, ['2026-09', '2026-ete', '2026-09'])).toEqual(['2026-08', '2026-ete', '2026-09']);
    expect(l).toEqual(['2026-08', '2026-ete']);
  });

  test('DISCRIMINANT — au plus 200 : les plus anciennes sortent, la nouvelle reste', () => {
    const l = Array.from({ length: 200 }, (_, i) => 'p' + i);
    const r = Profil.ajouterBilansAnnonces(l, ['2026-10']);
    expect(Profil.BILANS_ANNONCES_MAX).toBe(200);
    expect(r).toHaveLength(200);
    expect(r[0]).toBe('p1');
    expect(r[199]).toBe('2026-10');
  });

  test('`champsEcrits` : la liste part (ramenée à 200) ; absente ou illisible, elle ne part pas (NOT NULL)', () => {
    expect(Profil.CHAMPS_ECRITS).toContain('bilans_annonces');
    expect(Profil.champsEcrits({ bilans_annonces: ['2026'] })).toEqual({ bilans_annonces: ['2026'] });
    expect(Profil.champsEcrits({ bilans_annonces: Array.from({ length: 250 }, (_, i) => 'p' + i) }).bilans_annonces).toHaveLength(200);
    expect(Profil.champsEcrits({ bilans_annonces: null })).toEqual({});
    expect(Profil.champsEcrits({ username: 'a' })).toEqual({ username: 'a' });
  });
});

// ═══ 2. LA COLONNE ABSENTE NE CASSE PAS LE PROFIL (donnees.js) ═════════════
// Un faux PostgREST : sans la colonne, un `select` qui la nomme rend `42703`, un `upsert` qui la porte rend
// `PGRST204` — comme la vraie base avant v2_086. Rien n'est écrit d'une requête refusée.
function fauxPostgrest(o) {
  const opt = o || {};
  const etat = { colonnes: new Set(['id', 'username', 'bio', 'jeu_actif', 'onboarding_completed'].concat(opt.avecColonne ? ['bilans_annonces'] : [])),
    ligne: Object.assign({ id: 'u1', username: 'aurel', jeu_actif: true }, opt.avecColonne ? { bilans_annonces: ['2026-09'] } : {}),
    lectures: [], ecritures: [] };
  const projeter = (cols) => {
    const out = {};
    cols.split(',').map((c) => c.trim()).forEach((c) => { out[c] = etat.ligne[c] === undefined ? null : etat.ligne[c]; });
    return out;
  };
  const manque = (cols) => cols.split(',').map((c) => c.trim()).find((c) => !etat.colonnes.has(c) &&
    ['bilans_annonces', 'colonne_inconnue'].indexOf(c) >= 0);
  const client = {
    from() {
      const q = { cols: null, upsert: null };
      const c = {
        select(cols) { q.cols = cols; return c; },
        eq() { return c; },
        upsert(ligne) { q.upsert = ligne; return c; },
        maybeSingle() { return c; },
        single() { return c; },
        then(res, rej) {
          let r;
          if (q.upsert) {
            etat.ecritures.push(Object.assign({}, q.upsert));
            const inconnue = Object.keys(q.upsert).find((k) => !etat.colonnes.has(k) && k !== 'updated_at');
            if (inconnue) r = { data: null, error: { code: 'PGRST204', details: null, hint: null,
              message: "Could not find the '" + inconnue + "' column of 'profiles' in the schema cache" } };
            else {
              Object.keys(q.upsert).forEach((k) => { if (k !== 'updated_at') etat.ligne[k] = q.upsert[k]; });
              const m = manque(q.cols);
              r = m ? { data: null, error: { code: '42703', message: 'column profiles.' + m + ' does not exist' } } : { data: projeter(q.cols), error: null };
            }
          } else {
            etat.lectures.push(q.cols);
            const m = manque(q.cols);
            r = m ? { data: null, error: { code: '42703', details: null, hint: null, message: 'column profiles.' + m + ' does not exist' } }
              : { data: projeter(q.cols), error: null };
          }
          return Promise.resolve(r).then(res, rej);
        }
      };
      return c;
    }
  };
  return { etat, client };
}
function chargerDonnees(f) {
  global.THClient = { obtenir: () => f.client };
  let D;
  jest.isolateModules(() => { D = require('../../v2/js/donnees.js'); });   // un module neuf : une session neuve
  return D;
}

describe('Donnees — `bilans_annonces` est facultative : absente en base, le profil se lit et s’écrit', () => {
  test('DISCRIMINANT — colonne absente : `monProfil` rend la ligne (avant : 42703, plus de profil)', async () => {
    const f = fauxPostgrest({ avecColonne: false });
    const D = chargerDonnees(f);
    const p = await D.monProfil('u1');
    expect(p).toMatchObject({ id: 'u1', username: 'aurel' });
    expect(p).not.toHaveProperty('bilans_annonces');
    expect(f.etat.lectures[0]).toContain('bilans_annonces');        // demandée d'abord…
    expect(f.etat.lectures[1]).not.toContain('bilans_annonces');    // …puis la même lecture, sans elle
    // La session ne la redemande plus.
    await D.monProfil('u1');
    expect(f.etat.lectures).toHaveLength(3);
    expect(f.etat.lectures[2]).not.toContain('bilans_annonces');
  });

  test('DISCRIMINANT — colonne absente : `enregistrerProfil` écrit le reste de la ligne (avant : PGRST204 à chaque envoi)', async () => {
    const f = fauxPostgrest({ avecColonne: false });
    const D = chargerDonnees(f);
    const r = await D.enregistrerProfil('u1', { bio: 'salut', bilans_annonces: ['2026-09'] });
    expect(r).toMatchObject({ id: 'u1', bio: 'salut' });
    expect(f.etat.ligne.bio).toBe('salut');
    expect(f.etat.ecritures).toHaveLength(2);
    expect(f.etat.ecritures[1]).not.toHaveProperty('bilans_annonces');
    // L'envoi suivant part directement sans elle.
    await D.enregistrerProfil('u1', { bio: 'deux', bilans_annonces: ['2026-09'] });
    expect(f.etat.ecritures).toHaveLength(3);
    expect(f.etat.ligne.bio).toBe('deux');
  });

  test('colonne présente : lue et écrite', async () => {
    const f = fauxPostgrest({ avecColonne: true });
    const D = chargerDonnees(f);
    expect((await D.monProfil('u1')).bilans_annonces).toEqual(['2026-09']);
    const r = await D.enregistrerProfil('u1', { bilans_annonces: ['2026-09', '2026-10'] });
    expect(r.bilans_annonces).toEqual(['2026-09', '2026-10']);
    expect(f.etat.ecritures).toHaveLength(1);
    expect(f.etat.lectures).toHaveLength(1);
  });

  test('⚠️ une AUTRE colonne absente reste une erreur (seules les facultatives se retirent)', async () => {
    const f = fauxPostgrest({ avecColonne: true });
    const D = chargerDonnees(f);
    await expect(D.enregistrerProfil('u1', { colonne_inconnue: 1 })).rejects.toMatchObject({ code: 'PGRST204' });
    const g = fauxPostgrest({ avecColonne: true });
    g.client.from = ((orig) => () => { const c = orig(); const s = c.select; c.select = () => s.call(c, 'id, colonne_inconnue'); return c; })(g.client.from);
    const D2 = chargerDonnees(g);
    await expect(D2.monProfil('u1')).rejects.toMatchObject({ code: '42703' });
  });
});

// ═══ 3. L'ANNONCE : LE PROFIL, PUIS L'APPAREIL (app.js, rejoué) ════════════
// Deux appareils, une base. Chaque appareil a sa mémoire (`localStorage`) et son profil en mémoire ; la base garde la
// ligne. L'annonce, la lecture du profil et son envoi sont les vraies fonctions d'`app.js`.
function horlogeA(iso) {
  const t = new Date(iso).getTime();
  const V = Date;
  function D(...a) { return a.length ? new V(...a) : new V(t); }
  D.prototype = V.prototype; D.now = () => t; D.parse = V.parse; D.UTC = V.UTC;
  return D;
}
function appareil(base, o) {
  const opt = o || {};
  const stock = {};
  const etat = { annonces: [], posts: [] };
  const ctx = {
    console, Promise, Object, Array, Math, String, Number, Error,
    Date: horlogeA(opt.maintenant || '2026-11-03T09:00:00'),
    Profil, Bilans, Bilan,
    Moteur: { jourCivil: (v) => { const d = new Date(v); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } },
    // L'accueil dessine sa carte (`rendreCoachDeLAccueil`, jouée plus bas pour de vrai) ; ici, la personne la voit et répond « Plus tard ».
    etatRoutines: { code: 'ok' },
    rendreCoachDeLAccueil: () => {
      const c = ctx.bilanDeLAccueil();
      if (!c) return;
      etat.annonces.push(c.texte);
      if (!opt.sansReponse) c.surPlusTard();
    },
    racine: {
      localStorage: opt.sansMemoire ? { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } }
        : { getItem: (k) => (k in stock ? stock[k] : null), setItem: (k, v) => { stock[k] = String(v); }, removeItem: (k) => { delete stock[k]; } },
      // La borne d'attente du profil (5 s en vrai) est ramenée à 50 ms pour ne pas ralentir les tests ; `sansBorne` la
      // supprime quand le test pilote LUI-MÊME la lecture (un verrou) : sinon la borne et la lecture se courent après sur un
      // runner chargé, et l'annonce part avant le profil (flake de la CI du 16/11/2026, type G).
      setTimeout: (f, ms) => { if (opt.sansBorne && ms >= 1000) return 0; return setTimeout(f, Math.min(ms, 50)); }
    },
    // BILANS-V2 delta §3 : l'annonce du mois lit `faits.recordsDuMois` (un record au moins) ; par défaut, le mois en a un.
    corpus: () => ({}), faits: { recordsDuMois: () => (opt.sansRecord ? [] : [{ nom: 'Squat' }]) },
    bilanPeriode: () => ({ vide: false, sousPlancher: !!opt.sousPlancher }), bilanDeLAnnee: () => ({ vide: false }),
    jourDesAnnonces: null, bilanAAnnoncer: null, bilansCherchesLe: null, jourDuJour: () => ctx.Moteur.jourCivil(ctx.Date.now()),
    FilmAttendu: require('../../v2/js/film-attendu.js'), chargerLesNotifications: opt.notifs || (async () => {}),
    ouvrirBilan: () => {}, ouvrirAnnee: () => {}, anneeDemandee: () => null, periodeDemandee: () => null,
    generation: 1, generationValide: (g) => g === ctx.generation,
    Cache: { peutEnvoyer: () => true }, userId: () => 'u1', identifiantDuProfil: async () => 'u1', metadonneesDuCompte: async () => null,
    profil: opt.profil === undefined ? null : opt.profil, profilAEnvoyer: false, envoiProfil: null, versionProfil: 0, ligneACreer: false,
    pseudoAInscrire: null,
    mesuresSuiventLeProfil: async () => {}, accordMesuresLu: false, vidanger: () => {}, sauverProfilLocal: async () => {}, effacerPseudoPris: () => {}, retenirPseudoPris: () => {},
    texteErreur: (e) => String(e && e.message || e),
    ecranCourant: opt.ecran || 'liste', rendreProfilEcran: () => {}, objectifsSuiventLeProfil: () => {}, rendreBandeauQuestionnaire: () => {}, rendreBandeauPhase: () => {},
    rendreCarteCycles: () => {}, preparerLesFiches: () => {}, jeuSuitLeProfil: () => {}, parcoursSuitLeProfil: () => {}, accueilSuitLeProfil: () => {}, niveauSuitLeProfil: () => {}, Questionnaire: require('../../v2/js/questionnaire.js'), refermerLInscriptionFinie: () => {}, ouvrirQuestionnaireSiDu: () => {},
    Donnees: {
      monProfil: async () => {
        if (opt.horsReseau) throw new Error('réseau');
        if (opt.lenteur) await new Promise((r) => setTimeout(r, opt.lenteur));
        if (opt.verrou) await opt.verrou;
        return JSON.parse(JSON.stringify(base.ligne));
      },
      enregistrerProfil: async (id, champs) => {
        etat.posts.push(JSON.parse(JSON.stringify(champs)));
        if (opt.horsReseau) throw new Error('réseau');
        Object.keys(champs).forEach((c) => { if (c !== 'bilans_annonces' || base.avecColonne) base.ligne[c] = champs[c]; });
        return JSON.parse(JSON.stringify(base.ligne));
      }
    }
  };
  vm.createContext(mainLibre(ctx));
  vm.runInContext(VARS, ctx);
  ['annoncesDuJour', 'cleAnnonce', 'annonceDejaVue', 'noterAnnonces', 'annonceAutorisee', 'annoncerUnBilan', 'annoncerLAnnee', 'proposerLeBilan', 'repondreAuBilan', 'bilanDeLAccueil', 'apresSynchroAnnee', 'annoncerLesBilans', 'quandLeProfilEstLu',
    'envoyerProfil', 'envoyerProfilMaintenant', 'poserProfil', 'chargerProfil'].forEach((n) => vm.runInContext(extraire(n), ctx));
  // Le démarrage tel que la synchronisation le fait : la lecture du profil, PAS attendue, puis l'annonce.
  etat.demarrer = async () => {
    const lu = ctx.chargerProfil();
    await ctx.apresSynchroAnnee('u1', lu);
    for (let i = 0; i < 5; i++) await tic();
  };
  etat.ctx = ctx; etat.stock = stock;
  return etat;
}
const nouvelleBase = (o) => Object.assign({ avecColonne: true, ligne: { id: 'u1', username: 'aurel', jeu_actif: true, bilans_annonces: [] } }, o || {});

// BILANS-V2 delta §3 (décision d'Aurélien, 12/12/2026) — L'ANNONCE DU MOIS NE SE DÉCLENCHE QUE S'IL Y A AU MOINS UN RECORD.
// 24/12/2026 — le but choisit les écrans d'un bilan (le film, les mots) : demandé par l'adresse sur un appareil neuf, il s'ouvrait avant que le but soit lu.
describe('un bilan demandé par l’adresse (`?bilan=2026`)', () => {
  const demander = async (opt) => {
    const a = appareil(nouvelleBase(), opt), vus = [];
    Object.assign(a.ctx, { anneeDemandee: () => 2026, ouvrirBilan: (p) => vus.push([p.cle, a.ctx.profil && a.ctx.profil.username]) });
    await a.demarrer();
    return { vus, annonces: a.annonces };
  };
  test('appareil neuf : il attend le profil', async () => { expect(await demander({ lenteur: 20 })).toEqual({ vus: [['2026', 'aurel']], annonces: [] }); });
  test('profil déjà sur le téléphone : tout de suite', async () => { expect(await demander({ lenteur: 20, profil: { username: 'ici' } })).toEqual({ vus: [['2026', 'ici']], annonces: [] }); });
});

// 25/12/2026 — les restes de la place unique (relectures des PR 1291 et 1293).
describe('la place de l’accueil : rien de perdu, jamais deux cartes de suite', () => {
  const JANVIER = '2027-01-04T09:00:00';
  test('⚠️ la place attend que les bilans soient cherchés : une carte arrivée avant eux prendrait leur jour', async () => {
    const a = appareil(nouvelleBase(), { maintenant: JANVIER });
    expect(a.ctx.bilansCherchesLe).toBeNull();
    await a.demarrer();
    expect([a.annonces, a.ctx.bilansCherchesLe]).toEqual([['Ton année 2026 est prête.'], '2027-01-04']);
    const rien = appareil(nouvelleBase(), { maintenant: '2026-11-20T10:00:00' });
    await rien.demarrer();
    expect([rien.annonces, rien.ctx.bilansCherchesLe]).toEqual([[], '2026-11-20']);
  });
  test('⚠️ R167-1 — app gardée ouverte la nuit du 31 : le bilan de l’année passe avant les équilibres, il n’attend pas le 2', async () => {
    require('../../v2/js/moteur.js');
    const Accueil = require('../../v2/js/accueil.js');
    // Un bilan ouvert par l'adresse la veille compte comme une recherche : le lendemain cherche de nouveau.
    for (const adresse of [false, true]) {
      const a = appareil(nouvelleBase(), { maintenant: '2026-12-31T22:00:00' });
      if (adresse) { a.ctx.profil = {}; a.ctx.anneeDemandee = () => 2025; }
      let memoire = null, vues = [];
      Object.assign(a.ctx, { niveauSeancesCompletes: true, niveauProfilLu: true, sessionActive: {}, feuille: null, voileOuvert: null, faitEquilibre: null, jourDessine: '2026-12-31', ECRANS_A_REDESSINER: ['liste'],
        doc: { activeElement: null }, Routeur: { analyser: () => null }, rendreRoute: () => a.ctx.rendreCoachDeLAccueil() });
      a.ctx.racine.location = { pathname: '/' };
      a.ctx.rendreCoachDeLAccueil = () => {
        const jour = a.ctx.jourDuJour();
        const choix = Accueil.choisir({ pret: a.ctx.accueilPret(), jour, memoire }, (cle) => (cle === 'bilan' ? a.ctx.bilanDeLAccueil() : cle === 'equilibres' ? { id: 'jours' } : null));
        if (choix) memoire = Accueil.montree(memoire, choix, jour);
        vues.push(jour + ' ' + (choix && choix.cle));
      };
      ['accueilPret', 'suivreLeJour'].forEach((n) => vm.runInContext(extraire(n), a.ctx));
      await a.demarrer();
      a.ctx.rendreCoachDeLAccueil();
      expect(vues.pop()).toBe('2026-12-31 equilibres');
      a.ctx.Date = horlogeA('2027-01-01T08:00:00');
      vues = [];
      a.ctx.suivreLeJour();
      for (let i = 0; i < 5; i++) await tic();
      expect(vues).toEqual(['2027-01-01 null', '2027-01-01 bilan']);
    }
  });
  test('stockage plein : « Plus tard » est retenu par le profil', async () => {
    const base = nouvelleBase(), a = appareil(base, { maintenant: JANVIER });
    a.ctx.racine.localStorage.setItem = () => { throw new Error('plein'); };
    await a.demarrer();
    expect(base.ligne.bilans_annonces).toContain('2026');
  });
  test('un niveau que la place n’a pas montré survit au départ de la séance ; montré, il se ferme', () => {
    const stock = {}, ctx = { userId: () => 'u1', CLE_NIVEAU_ANNONCE: 'n-', niveauAnnonceEnMemoire: null, Object, JSON, Profil: { annonceDeNiveau: () => ({}) },
      racine: { localStorage: { getItem: (k) => stock[k] || null, setItem: (k, v) => { stock[k] = v; }, removeItem: (k) => { delete stock[k]; } } } };
    vm.createContext(mainLibre(ctx));
    ['annonceDeNiveauPosee', 'poserAnnonceDeNiveau', 'fermerLAnnonceDeNiveau', 'niveauDeLAccueil'].forEach((n) => vm.runInContext(extraire(n), ctx));
    ctx.poserAnnonceDeNiveau({ de: 'a', vers: 'b', sortDuDebutant: false });
    ctx.fermerLAnnonceDeNiveau();
    expect(ctx.annonceDeNiveauPosee()).toMatchObject({ vers: 'b' });
    expect(ctx.niveauDeLAccueil()).toBeTruthy();
    ctx.fermerLAnnonceDeNiveau();
    expect(ctx.annonceDeNiveauPosee()).toBeNull();
    // « Annuler » : la place dit « annulé » (l'annonce garde `sortDuDebutant`, sinon elle était oubliée), puis le départ de la séance la retire.
    Object.assign(ctx, { rendreCoachDeLAccueil: () => {}, poserProfil: async () => {}, jourDuJour: () => '2027-01-04', Profil: { annonceDeNiveau: () => ({ annule: 'Annulé.' }) } });
    vm.runInContext(extraire('annulerLeNiveau'), ctx);
    ctx.annulerLeNiveau({ de: 'a', vers: 'b', sortDuDebutant: false });
    expect(ctx.niveauDeLAccueil()).toEqual({ id: 'b', annulee: 'Annulé.' });
    ctx.fermerLAnnonceDeNiveau();
    expect(ctx.annonceDeNiveauPosee()).toBeNull();
  });
});

// 24/12/2026 — LE LIEN D'ESSAI DU FILM. Sur le téléphone d'Aurélien, le film attendait la fin de la synchronisation (plus de 20 s d'accueil) et le lien
// allumait la garde du coach, qui restait allumée et ralentissait l'app.
describe('le lien d’essai du film (`?bilan=2026&film=essai`)', () => {
  const lien = (recherche, etat) => {
    const vus = [], m = APP.match(/^  var filmADonner = [\s\S]*?^  }\)\(\);/m);
    const ctx = Object.assign({ rechercheAuChargement: recherche, garde: { active: false }, seance: null, profil: { username: 'a' }, local: { seances: [1] }, Bilans, console, texteErreur: String,
      ouvrirBilan: (p, o) => { vus.push(p.cle); ctx.fermer = o.surSortie; } }, etat);
    vm.createContext(mainLibre(ctx));
    vm.runInContext(m[0] + extraire('jouerLeFilmDemande') + extraire('anneeDemandee'), ctx);
    return { ctx, vus };
  };
  test('sans la garde, avant la synchronisation, qui attend sa fermeture ; et une seule fois', async () => {
    const { ctx, vus } = lien('?bilan=2026&film=essai');
    let suite = false;
    const attente = ctx.jouerLeFilmDemande().then(() => { suite = true; });
    await tic();
    expect([vus, suite]).toEqual([['2026'], false]);
    ctx.fermer(); await attente;
    expect([suite, ctx.anneeDemandee()]).toEqual([true, null]);
    await ctx.jouerLeFilmDemande();
    expect(vus).toEqual(['2026']);
  });
  test('la garde allumée par un ancien lien ne le rejoue pas après la synchronisation', async () => {
    const { ctx } = lien('?garde=1&bilan=2026&film=essai', { garde: { active: true } });
    const attente = ctx.jouerLeFilmDemande(); ctx.fermer(); await attente;
    expect(ctx.anneeDemandee()).toBeNull();
  });
  test.each([['une séance en cours', { seance: {} }], ['aucune séance sur l’appareil', { local: { seances: [] } }], ['aucun profil', { profil: null }]])('%s : rien ne s’ouvre ni n’attend, il vient après', async (_, etat) => {
    const { ctx, vus } = lien('?bilan=2026&film=1', etat);
    await ctx.jouerLeFilmDemande();
    expect([vus, ctx.anneeDemandee(), ctx.anneeDemandee()]).toEqual([[], 2026, null]);
  });
  test('un film qui ne s’ouvre pas n’arrête pas l’entrée', async () => {
    const { ctx } = lien('?bilan=2026&film=1', { console: { warn: () => {} }, ouvrirBilan: () => { throw new Error('non'); } });
    await expect(ctx.jouerLeFilmDemande()).resolves.toBeUndefined();
  });
  test('sans `film=`, le bilan demandé garde sa porte : hors production, après la synchronisation', async () => {
    const { ctx, vus } = lien('?bilan=2026');
    await ctx.jouerLeFilmDemande();
    expect([vus, ctx.anneeDemandee()]).toEqual([[], null]);
    expect(lien('?bilan=2026', { garde: { active: true } }).ctx.anneeDemandee()).toBe(2026);
  });
  test('l’entrée l’attend avant de synchroniser', () => {
    const e = extraire('entrerVraiment');
    expect(e.indexOf('await jouerLeFilmDemande()')).toBeGreaterThan(0);
    expect(e.indexOf('await jouerLeFilmDemande()')).toBeLessThan(e.indexOf('await synchroniser()'));
  });
});

describe('l’annonce du mois : un record au moins (`faits.recordsDuMois`)', () => {
  test('un mois sans record : aucune annonce, rien n’est noté vu (la story reste ouvrable depuis Progression)', async () => {
    const base = nouvelleBase();
    const a = appareil(base, { sansRecord: true });
    await a.demarrer();
    expect(a.annonces).toEqual([]);
    expect(base.ligne.bilans_annonces).toEqual([]);
    expect(a.stock['th-v2-annonce-bilan:u1:mois:2026-10']).toBeUndefined();
  });
  test('un mois sous le plancher : aucune annonce, même avec un record', async () => {
    const a = appareil(nouvelleBase(), { sousPlancher: true });
    await a.demarrer();
    expect(a.annonces).toEqual([]);
  });
  test('un mois avec un record : annoncé', async () => {
    const a = appareil(nouvelleBase());
    await a.demarrer();
    expect(a.annonces).toEqual(['Ton mois d’octobre est prêt.']);
  });
});

// 24/12/2026 — « Ton année 2026 est prête » flottait sur tous les écrans et couvrait les séries d'une séance. C'est une carte de l'accueil, notée vue à la RÉPONSE.
describe('l’annonce est une carte de l’accueil, et ne se perd pas', () => {
  const janvier = { maintenant: '2027-01-02T10:00:00' };
  test('sans réponse, rien n’est noté : elle revient à l’ouverture suivante', async () => {
    const base = nouvelleBase(), a = appareil(base, { ...janvier, sansReponse: true });
    await a.demarrer();
    expect([a.annonces, base.ligne.bilans_annonces, Object.keys(a.stock)]).toEqual([['Ton année 2026 est prête.'], [], []]);
    await a.demarrer();
    expect(a.annonces).toHaveLength(2);
  });
  test('sur un autre écran que l’accueil, rien ne se dessine ; elle attend l’accueil', async () => {
    const base = nouvelleBase(), a = appareil(base, { ...janvier, ecran: 'seance' });
    await a.demarrer();
    expect([a.annonces, base.ligne.bilans_annonces]).toEqual([[], []]);
    expect(a.ctx.bilanDeLAccueil().texte).toBe('Ton année 2026 est prête.');
  });
  test('elle attend les routines (la question d’une reprise passe devant), pas leur réussite', async () => {
    const a = appareil(nouvelleBase(), { ...janvier, ecran: 'saisie' });
    await a.demarrer();
    a.ctx.etatRoutines = { code: 'charge' };
    expect(a.ctx.bilanDeLAccueil()).toBeNull();
    a.ctx.etatRoutines = { code: 'erreur' };
    expect(a.ctx.bilanDeLAccueil()).not.toBeNull();
  });
  test('répondue sur un autre appareil entre-temps : elle ne se montre plus', async () => {
    const a = appareil(nouvelleBase(), { ...janvier, ecran: 'saisie' });
    await a.demarrer();
    a.ctx.profil = { bilans_annonces: ['2026'] };
    expect(a.ctx.bilanDeLAccueil()).toBeNull();
  });
  test('« Voir » ouvre le bilan, et un bilan ouvert d’ailleurs la ferme aussi', async () => {
    const a = appareil(nouvelleBase(), { ...janvier, ecran: 'saisie' }), vus = [];
    await a.demarrer();
    a.ctx.ouvrirBilan = (p) => vus.push(p.cle);
    a.ctx.bilanDeLAccueil().surVoir();
    expect(vus).toEqual(['2026']);
    expect(extraire('ouvrirBilan')).toMatch(/bilanAAnnoncer\.periode\.cle === periode\.cle\) repondreAuBilan\(\)/);
  });
  test('l’app restée ouverte : le mois cesse d’être annoncé après son 7e jour', async () => {
    const a = appareil(nouvelleBase(), { maintenant: '2026-11-07T10:00:00', ecran: 'saisie' });
    await a.demarrer();
    expect(a.ctx.bilanDeLAccueil()).not.toBeNull();
    a.ctx.Date = horlogeA('2026-11-08T10:00:00');
    await a.ctx.annoncerLesBilans('u1', null);
    expect(a.ctx.bilanDeLAccueil()).toBeNull();
  });
});

// 24/12/2026 — « Nouveau niveau » poussait « Démarrer » sous l'écran : il prend la place unique, sous la séance du jour.
describe('« Nouveau niveau » dans la place de l’accueil', () => {
  const jouer = (annonce, enMemoire) => {
    const e = { rendus: 0, posee: annonce };
    e.ctx = { annonceDeNiveauPosee: () => e.posee, niveauAnnonceEnMemoire: enMemoire ? annonce : null,
      poserAnnonceDeNiveau: (a) => { e.posee = a; }, rendreCoachDeLAccueil: () => { e.rendus++; }, Profil: { annonceDeNiveau: () => ({ titre: 't', annule: 'Annulé.' }) } };
    vm.createContext(mainLibre(e.ctx)); vm.runInContext(extraire('niveauDeLAccueil'), e.ctx);
    return e;
  };
  test('sans annonce : rien', () => expect(jouer(null).ctx.niveauDeLAccueil()).toBeNull());
  test('« Compris » la ferme', () => {
    const e = jouer({ vers: '1_a_3_ans' });
    const carte = e.ctx.niveauDeLAccueil();
    expect(carte.id).toBe('1_a_3_ans');   // R167-2 : le sujet est le niveau atteint
    carte.surCompris();
    expect([e.posee, e.rendus]).toEqual([null, 1]);
  });
  test('annulé : se lit cette fois-ci, puis rend la place à l’ouverture suivante', () => {
    const a = { vers: '1_a_3_ans', annulee: true };
    expect(jouer(a, true).ctx.niveauDeLAccueil()).toEqual({ id: '1_a_3_ans', annulee: 'Annulé.' });
    const e = jouer(a, false);
    expect([e.ctx.niveauDeLAccueil(), e.posee]).toEqual([null, null]);
  });
});

describe('L’annonce d’un bilan ne revient pas sur un autre appareil', () => {
  test('le 3 novembre, le premier appareil annonce octobre, et l’écrit au profil ET sur l’appareil', async () => {
    const base = nouvelleBase();
    const a = appareil(base);
    await a.demarrer();
    expect(a.annonces).toEqual(['Ton mois d’octobre est prêt.']);
    expect(base.ligne.bilans_annonces).toEqual(['2026-10']);
    expect(a.posts.some((p) => JSON.stringify(p.bilans_annonces) === '["2026-10"]')).toBe(true);
    expect(a.stock['th-v2-annonce-bilan:u1:mois:2026-10']).toBe('1');
    // Rouvert sur le même appareil : rien.
    await a.demarrer();
    expect(a.annonces).toHaveLength(1);
  });

  test('DISCRIMINANT — un deuxième appareil (mémoire vide) ne la reprend pas (avant : annoncée de nouveau)', async () => {
    const base = nouvelleBase();
    await appareil(base).demarrer();
    const b = appareil(base);                 // appareil neuf : ni cache de profil, ni mémoire
    await b.demarrer();
    expect(b.annonces).toEqual([]);
    expect(b.posts).toHaveLength(0);           // rien à écrire : la base l'a déjà
  });

  test('DISCRIMINANT — l’annonce attend la lecture du profil (un profil lent ne la fait pas revenir)', async () => {
    const base = nouvelleBase();
    await appareil(base).demarrer();
    // Déterministe : la lecture du profil est tenue par un verrou, la borne d'attente supprimée. Aucun délai à courir.
    let lacher; const verrou = new Promise((r) => { lacher = r; });
    const b = appareil(base, { verrou, sansBorne: true });
    const demarrage = b.demarrer();
    for (let i = 0; i < 10; i++) await tic();
    expect(b.annonces).toEqual([]);            // le profil n'est pas lu : l'annonce attend (avant : elle partait sur le seul cache)
    lacher();
    await demarrage;
    expect(b.annonces).toEqual([]);            // lu, il dit « déjà annoncé » : elle ne revient pas
  });

  test('l’année (janvier 2027) : un seul message ; l’année ET le mois écoulé sont notés au profil', async () => {
    const base = nouvelleBase();
    const a = appareil(base, { maintenant: '2027-01-02T10:00:00' });
    await a.demarrer();
    expect(a.annonces).toEqual(['Ton année 2026 est prête.']);
    expect(base.ligne.bilans_annonces).toEqual(['2026', '2026-12']);
    const b = appareil(base, { maintenant: '2027-01-03T10:00:00' });
    await b.demarrer();
    expect(b.annonces).toEqual([]);
  });

  test('12/12/2026 — DISCRIMINANT : le 1er décembre, plus d’annonce de saison ; le mois écoulé s’annonce seul, rien de saison au profil', async () => {
    const base = nouvelleBase();
    const a = appareil(base, { maintenant: '2026-12-01T10:00:00' });
    await a.demarrer();
    expect(a.annonces).toEqual(['Ton mois de novembre est prêt.']);
    expect(base.ligne.bilans_annonces).toEqual(['2026-11']);
    ['2026-03-01', '2026-06-01', '2026-09-01', '2026-12-01'].forEach((j) => {
      expect(appareil(nouvelleBase(), { maintenant: j + 'T10:00:00' }).ctx.annoncesDuJour(new Date(j + 'T10:00:00')).map((x) => x.periode.type)).toEqual(['mois']);
    });
  });

  test('12/12/2026 — une clé de saison déjà mémorisée au profil est ignorée : elle n’empêche ni le mois ni l’année', async () => {
    const vieilles = ['2026-automne', '2026-ete', '2025-hiver'];
    const base = nouvelleBase({ ligne: { id: 'u1', username: 'aurel', jeu_actif: true, bilans_annonces: vieilles } });
    const a = appareil(base, { maintenant: '2026-12-01T10:00:00' });
    await a.demarrer();
    expect(a.annonces).toEqual(['Ton mois de novembre est prêt.']);
    expect(base.ligne.bilans_annonces).toEqual(vieilles.concat(['2026-11']));   // jamais effacées, jamais réécrites
    const an = nouvelleBase({ ligne: { id: 'u1', username: 'aurel', jeu_actif: true, bilans_annonces: vieilles } });
    const b = appareil(an, { maintenant: '2027-01-02T10:00:00' });
    await b.demarrer();
    expect(b.annonces).toEqual(['Ton année 2026 est prête.']);
    expect(an.ligne.bilans_annonces).toEqual(vieilles.concat(['2026', '2026-12']));
  });

  test('les périodes déjà au profil s’ajoutent sans doublon, la liste garde ses 200 dernières', async () => {
    const vieilles = Array.from({ length: 200 }, (_, i) => 'v' + i);
    const base = nouvelleBase({ ligne: { id: 'u1', username: 'aurel', jeu_actif: true, bilans_annonces: vieilles } });
    const a = appareil(base);
    await a.demarrer();
    expect(base.ligne.bilans_annonces).toHaveLength(200);
    expect(base.ligne.bilans_annonces[199]).toBe('2026-10');
    expect(base.ligne.bilans_annonces[0]).toBe('v1');
  });

  test('colonne absente en base : l’appareil retient seul (pas d’annonce répétée sur LUI)', async () => {
    const base = nouvelleBase({ avecColonne: false, ligne: { id: 'u1', username: 'aurel', jeu_actif: true } });
    const a = appareil(base);
    await a.demarrer();
    expect(a.annonces).toHaveLength(1);
    await a.demarrer();
    expect(a.annonces).toHaveLength(1);
  });

  test('hors réseau : décidée sur le profil en cache ; l’écriture attend (`profilAEnvoyer`)', async () => {
    const base = nouvelleBase();
    const a = appareil(base, { horsReseau: true, profil: { id: 'u1', username: 'aurel', bilans_annonces: [] } });
    await a.demarrer();
    expect(a.annonces).toHaveLength(1);
    expect(a.ctx.profil.bilans_annonces).toEqual(['2026-10']);
    expect(a.ctx.profilAEnvoyer).toEqual({ bilans_annonces: ['2026-10'] });   // 116 : la seule colonne du geste attend
  });

  test('profil jamais lu (aucun cache, hors réseau) : l’appareil retient, aucune ligne n’est créée d’une annonce', async () => {
    const base = nouvelleBase();
    const a = appareil(base, { horsReseau: true });
    await a.demarrer();
    expect(a.annonces).toHaveLength(1);
    expect(a.posts).toHaveLength(0);
    expect(a.ctx.profil).toBe(null);
  });

  test('mémoire d’appareil illisible : aucune annonce (jamais répétée)', async () => {
    const base = nouvelleBase();
    const a = appareil(base, { sansMemoire: true });
    await a.demarrer();
    expect(a.annonces).toEqual([]);
  });

  test('après le 7 du mois : rien', async () => {
    const base = nouvelleBase();
    const a = appareil(base, { maintenant: '2026-11-08T09:00:00' });
    await a.demarrer();
    expect(a.annonces).toEqual([]);
    expect(base.ligne.bilans_annonces).toEqual([]);
  });
});
