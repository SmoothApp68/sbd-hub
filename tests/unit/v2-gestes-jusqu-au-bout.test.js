'use strict';
// 30/12/2026 — un geste va jusqu'au bout, ou l'app le dit (specs/deltas/2026-12-30-un-geste-va-jusqu-au-bout.md). Les vraies fonctions d'app.js et de donnees.js.
const fs = require('fs');
const path = require('path');
['modele', 'moteur', 'routines'].forEach((f) => require('../../v2/js/' + f + '.js'));
const Social = require('../../v2/js/social.js');
const Attente = require('../../v2/js/attente.js');
const J = require('../../v2/js/journal-seances.js');
const R = globalThis.THRoutines, Modele = globalThis.THModele;
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); if (i < 0) return ''; return app.slice(i, app.indexOf('\n  }\n', i) + 5).replace(/^((?:.*\}))\n(?=  (?:async )?function)[\s\S]*/, '$1'); };
const jouer = (bac, noms, rendre) => new Function(...Object.keys(bac), noms.map(extraire).join('\n') + '\nreturn ' + rendre + ';')(...Object.values(bac));
const muet = jest.spyOn(console, 'warn').mockImplementation(() => {});
afterAll(() => muet.mockRestore());
const G = Social.GESTES;

describe('un message du groupe retiré avant la réponse de la base', () => {
  function discussion() {
    const base = new Set(), reseau = { coupe: false, perdre: false };
    const grp = { moi: { id: 'g' }, messages: [], file: [{ id: 'm1', groupe_id: 'g', texte: 'Coucou', le: 'j' }], partis: [], horloge: 0, lecture: 0, derniere: 0, envoi: null, message: null };
    let n = 0;
    const Donnees = {
      groupeEnvoyer: async (t, g, id) => { if (reseau.coupe) throw new TypeError('Failed to fetch'); base.add(id); if (reseau.perdre) { reseau.perdre = false; throw new TypeError('Failed to fetch'); } },
      groupeSupprimerMessage: async (id) => { if (reseau.coupe) throw new TypeError('Failed to fetch'); base.delete(id); },
      groupeMoi: async () => ({ id: 'g' }), groupeMessages: async () => [...base].map((id) => ({ id, moi: true, pseudo: 'moi', texte: 'Coucou' })) };
    const f = jouer({ grp, Social, Donnees, Attente, sessionExpiree: () => false, texteErreur: String, generation: 1, generationValide: () => true, Cache: { peutEnvoyer: () => true }, compteDuMoment: () => () => true,
      garderFileGroupe: async () => {}, uuid: () => 'n' + (++n), redessinerGroupe() {}, messageGroupe: String, horsLigne: () => reseau.coupe },
    ['messageRetire', 'refusDuGroupe', 'envoyerFileGroupe', 'envoyerGesteDuGroupe', 'supprimerMonMessage', 'lireLaDiscussion'], '{ envoyer: envoyerFileGroupe, supprimer: supprimerMonMessage, lire: lireLaDiscussion }');
    return { base, reseau, grp, f, vus: () => Social.discussionDuGroupe(grp.messages, grp.file, 'g', grp.partis).map((m) => m.texte) };
  }
  test('⚠️ DISCRIMINANT — arrivé sans que la réponse revienne, puis retiré hors ligne : au retour du réseau, il disparaît de la base', async () => {
    const d = discussion();
    d.reseau.perdre = true;
    await d.f.envoyer().catch(() => {});
    expect([...d.base]).toEqual(['m1']);
    d.reseau.coupe = true;
    await d.f.supprimer({ id: 'm1', attente: true });
    expect(d.vus()).toEqual([]);
    d.reseau.coupe = false;
    await d.f.envoyer(); await d.f.lire();
    expect([[...d.base], d.grp.file, d.vus()]).toEqual([[], [], []]);
  });
  test('la file relue au démarrage garde ce retrait ; sans identifiant de message, il ne vaut rien', () => {
    const e = { id: 'x', geste: 'effacer', message_id: 'm1', groupe_id: 'g', le: 'j' };
    expect(Social.fileDeMessages([e, Object.assign({}, e, { id: 'y', message_id: '' })]).map((m) => m.id)).toEqual(['x']);
  });
});

describe('une photo déjà envoyée, puis supprimée ailleurs', () => {
  function telephone(o) {
    const fichiers = new Set(o.fichiers || []), lignes = new Set(o.lignes || []), D = { deposes: [] };
    const donnees = fs.readFileSync(path.join(__dirname, '../../v2/js/donnees.js'), 'utf8');
    const client = {
      storage: { from: () => ({
        list: async (dossier) => (o.illisible ? { error: new Error('Failed to fetch') } : { data: [...fichiers].filter((f) => f.startsWith(dossier + '/')).map((f) => ({ name: f.split('/').pop() })) }),
        upload: async (c) => { D.deposes.push(c); if (fichiers.has(c)) return { error: { statusCode: '409' } }; fichiers.add(c); return {}; },
        remove: async (l) => { l.forEach((c) => fichiers.delete(c)); return {}; } }) },
      from: () => ({ select: () => ({ eq: (k, c) => ({ limit: async () => ({ data: lignes.has(c) ? [{ chemin: c }] : [] }) }) }),
        insert: async (l) => { if (o.sansLigne) return { error: new Error('Failed to fetch') }; lignes.add(l.chemin); return {}; } }) };
    const racine = { THClient: { obtenir: () => client }, THModele: Modele, console, setTimeout };
    new Function('window', 'globalThis', 'self', 'module', donnees + '\n')(racine, racine, racine, undefined);
    return Object.assign(D, { fichiers, lignes, envoyer: (p) => racine.THDonnees.envoyerPhotosSeance('s', 'moi', [Object.assign({ id: 'p', blob: { type: 'image/webp' } }, p)]) });
  }
  test('⚠️ DISCRIMINANT — ce téléphone la savait déposée, elle n’y est plus : il ne la remet pas en ligne, et la sort de sa file', async () => {
    const t = telephone({}); let sortie = 0;
    await t.envoyer({ depose: true, noterDepot: async () => true, apres: async () => { sortie++; } });
    expect([[...t.fichiers], [...t.lignes], sortie]).toEqual([[], [], 1]);
  });
  test('⚠️ on ne sait pas la lire : rien n’est renvoyé, rien n’est oublié', async () => {
    const t = telephone({ illisible: true }); let sortie = 0;
    await expect(t.envoyer({ depose: true, noterDepot: async () => true, apres: async () => { sortie++; } })).rejects.toThrow('Failed to fetch');
    expect([t.deposes, sortie]).toEqual([[], 0]);
  });
  test('jamais déposée : elle part, et le dépôt se note avant la ligne ; la ligne refusée, le fichier repart et la note aussi', async () => {
    const t = telephone({}), notes = [];
    await t.envoyer({ depose: false, noterDepot: async (oui) => { notes.push(oui); return true; } });
    expect([[...t.lignes], notes]).toEqual([['moi/s/p.webp'], [true]]);
    const u = telephone({ sansLigne: true }), suite = [];
    await expect(u.envoyer({ depose: false, noterDepot: async (oui) => { suite.push(oui); return true; } })).rejects.toThrow();
    expect([[...u.fichiers], suite]).toEqual([[], [true, false]]);
    const plein = telephone({ sansLigne: true });   // le retrait ne peut pas se noter : le fichier reste, l'essai suivant le retrouve
    await expect(plein.envoyer({ depose: false, noterDepot: async (oui) => oui })).rejects.toThrow();
    expect([...plein.fichiers]).toEqual(['moi/s/p.webp']);
  });
});

describe('un geste de guilde fait hors ligne vaut pour la guilde où il a été fait', () => {
  function executer(laMienne) {
    const envois = [];
    const f = jouer({ Social, userId: () => 'moi', Donnees: { guildeMoi: async () => laMienne, gesteDeGuilde: async (fn) => { envois.push(fn); return true; } } }, ['executerGesteSocial'], 'executerGesteSocial');
    return { envois, f: (d) => f(Object.assign({ moi: 'moi', geste: G.GUILDE }, d)) };
  }
  test('⚠️ DISCRIMINANT — entrée ailleurs entre-temps : quitter, modifier, retirer un membre ne partent pas', async () => {
    for (const laMienne of [{ id: 'B' }, null]) {
      const e = executer(laMienne);
      for (const fn of ['guilde_quitter', 'guilde_modifier', 'guilde_retirer_membre']) await e.f({ fn, args: {}, guilde: 'A' });
      expect(e.envois).toEqual([]);
    }
  });
  test('toujours dans la même, ou une guilde créée hors ligne (pas encore d’identifiant) : le geste part', async () => {
    const e = executer({ id: 'A' });
    await e.f({ fn: 'guilde_quitter', args: {}, guilde: 'A' }); await e.f({ fn: 'guilde_modifier', args: {}, guilde: null }); await e.f({ fn: 'guilde_creer', args: {} });
    expect(e.envois).toEqual(['guilde_quitter', 'guilde_modifier', 'guilde_creer']);
  });
  test('le geste posé retient la guilde de l’écran ; entrer dans une guilde n’en retient aucune', () => {
    const poses = [], g = { g: { id: 'A', nom: 'Les A' }, n: 0 };
    const poser = jouer({ social: { guilde: g }, Social, userId: () => 'moi', gestesDepuis: () => [], poserGesteSocial: (d) => { poses.push(d); return Promise.resolve(); }, profil: {}, local: {},
      monPseudo: () => 'moi', redessinerSocial() {}, dessinerGuilde() {} }, ['poserGuilde'], 'poserGuilde');
    poser('guilde_quitter', {}); poser('guilde_repondre', { p_guilde: 'B', p_rejoindre: true });
    expect(poses.map((d) => d.guilde)).toEqual(['A', null]);
  });
});

test('⚠️ DISCRIMINANT — un autre commentaire commencé pendant l’envoi du premier reste dans le champ, avec sa réponse', async () => {
  const champ = { value: 'Premier' }; let finir;
  const comm = { l: { session_id: 's' }, reponseA: null, erreur: null };
  const envoyer = jouer({ comm, Donnees: { commenter: () => new Promise((r) => { finir = r; }) }, $: () => champ, chargerCommentaires: async () => {}, Social, texteErreur: String, dessinerCommentaires() {} }, ['envoyerCommentaire'], 'envoyerCommentaire');
  let p = envoyer('Premier'); champ.value = 'Second, en cours'; comm.reponseA = { id: 'c9' }; finir(); await p;
  expect([champ.value, comm.reponseA]).toEqual(['Second, en cours', { id: 'c9' }]);
  comm.reponseA = null; champ.value = 'Deux '; p = envoyer('Deux'); finir(); await p;
  expect(champ.value).toBe('');
});

describe('une fenêtre qui lit seulement n’écrit rien au serveur', () => {
  function fenetre(main) {
    const appels = [], q = { update: () => q, delete: () => q, eq: async () => { appels.push('ligne'); return {}; } };
    const racine = { THClient: { obtenir: () => ({ rpc: async (f) => { appels.push(f); return { data: {} }; }, from: () => q }) }, THModele: Modele, THCache: { peutEnvoyer: () => main }, console, setTimeout };
    new Function('window', 'globalThis', 'self', 'module', fs.readFileSync(path.join(__dirname, '../../v2/js/donnees.js'), 'utf8') + '\n')(racine, racine, racine, undefined);
    return { appels, D: racine.THDonnees };
  }
  const gestes = (D) => [() => D.enregistrerRoutine('r', {}, [], 1, false), () => D.rangerRoutines(['r']), () => D.renommerDossier('a', 'b'), () => D.supprimerRoutine('r')];
  test('⚠️ DISCRIMINANT — enregistrer, ranger, renommer, supprimer : rien ne part, et la phrase dit pourquoi', async () => {
    const f = fenetre(false);
    for (const g of gestes(f.D)) await expect((async () => g())()).rejects.toMatchObject({ code: 'LECTEUR' });
    expect(f.appels).toEqual([]);
    expect(R.MESSAGES.lecture).toBe('Ouvert dans une autre fenêtre : ici, tu peux lire, pas modifier.');
  });
  test('avec la main, tout part ; un envoi coupé par l’autre fenêtre attend, il n’est jamais refusé', async () => {
    const f = fenetre(true);
    for (const g of gestes(f.D)) await g();
    expect(f.appels).toHaveLength(4);
    expect(Attente.classerLErreur({ code: 'LECTEUR' })).toBe('panne');
  });
});

test('⚠️ DISCRIMINANT — « Je n’en veux pas » pendant la reprise d’une création : la séance déjà écrite ne fait pas oublier le refus', () => {
  const garde = jouer({}, ['gardesDuProgramme'], 'typeof gardesDuProgramme === "function" ? gardesDuProgramme : null');
  const routines = [{ nom: 'Haut A', exercices: [{ exercise_slug: 'dips' }] }, { nom: 'Haut B', exercices: [{ exercise_slug: 'rowing' }] }];
  expect(garde({ routines, ecritesAvant: { dips: ['Haut A'] } })).toEqual(['rowing']);
  expect(garde({ routines })).toEqual(['dips', 'rowing']);
  // Remis par la personne dans une séance pas encore écrite : c'est son choix, il vaut.
  expect(garde({ routines: routines.concat([{ nom: 'Haut C', exercices: [{ exercise_slug: 'dips' }] }]), ecritesAvant: { dips: ['Haut A'] } })).toEqual(['rowing', 'dips']);
});

describe('« Arrêter » rend ce que la personne avait', () => {
  const s = (type, reps) => R.enSaisie({ type_serie: type, reps_visees: reps });
  const ligne = (slug, series) => ({ exercise_slug: slug, groupe_superset: null, note: null, zone: null, repos_cible_s: 90, series });
  const reps = (rt) => rt.exercices[0].series.map((x) => x.reps);
  test('⚠️ DISCRIMINANT — une chauffe retirée ou ajoutée depuis : chaque série de travail retrouve SES reps', () => {
    const op = J.nouvelOp('a', 1), avant = ligne('curl_barre', [s('echauffement', 5), s('travail', 12), s('travail', 10), s('travail', 9)]);
    const baissee = J.baisserLesReps(avant, 8, op);
    const rendre = (series) => reps(J.arreter([{ id: 'a', nom: 'a', exercices: R.renumeroter([Object.assign({}, baissee, { series })]) }], { ta_priorite: { r: 'oui', ops: [op] } }, 'tractions').routines[0]);
    expect(rendre(baissee.series)).toEqual([5, 12, 10, 9]);
    expect(rendre(baissee.series.slice(1))).toEqual([12, 10, 9]);
    expect(rendre([s('echauffement', 3)].concat(baissee.series))).toEqual([3, 5, 12, 10, 9]);
  });
  test('⚠️ DISCRIMINANT — un superset fait depuis à cet endroit n’est jamais coupé en deux', () => {
    const l = (slug) => ligne(slug, [s('travail', 10)]);
    let ex = R.renumeroter([l('curl_barre'), l('leg_curl')]);
    ex = R.renumeroter(R.appliquerLiens(ex, [true]));
    const op = Object.assign(J.nouvelOp('a', 1), { avant: [{ e: l('rowing_barre'), apres: 'curl_barre', suivi: 'leg_curl', liens: [false, false], n: 0 }] });
    const d = J.arreter([{ id: 'a', nom: 'a', exercices: ex }], { ta_priorite: { r: 'oui', ops: [op] } }, 'tractions').routines[0].exercices;
    expect(d.map((e) => e.exercise_slug)).toEqual(['curl_barre', 'leg_curl', 'rowing_barre']);
    expect(R.liens(d)).toEqual([true, false]);
  });
});

test('le code utilisé et son adresse ne restent ni à l’écran ni en mémoire', () => {
  const champ = { value: '123456' }; let oublie = 0;
  const f = jouer({ $: () => champ, oublierCodeEnAttente: () => { oublie++; }, codeEtat: { adresse: 'x' } }, ['codeUtilise'], '{ jouer: codeUtilise, etat: function () { return codeEtat; } }');
  f.jouer();
  expect([champ.value, oublie, f.etat()]).toEqual(['', 1, null]);
});
