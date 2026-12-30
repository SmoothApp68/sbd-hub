// « Parler au coach » (11/12/2026) — B : l'app. `parler.js` (tri local, listes construites depuis le Profil, validation, actions) et les
// feuilles existantes qui acceptent un pré-remplissage SANS rien changer quand il manque.
const fs = require('fs');
const path = require('path');
global.THModele = require('../../v2/js/modele.js');
global.THMoteur = require('../../v2/js/moteur.js');
global.THSemaine = require('../../v2/js/semaine.js');
global.THPeriode = require('../../v2/js/periode.js');
global.THProfil = require('../../v2/js/profil.js');
global.THRoutines = require('../../v2/js/routines.js');
const A = global.THAssistant = require('../../v2/js/assistant.js');
const C = require('../../supabase/functions/demander-coach/controle.js');
const P = require('../../v2/js/parler.js');

const src = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const index = { squat_barre: { slug: 'squat_barre', nom: 'Squat barre', equipement: 'barre' }, curl_barre: { slug: 'curl_barre', nom: 'Curl barre', equipement: 'barre' } };
const parExercice = { squat_barre: 12, curl_barre: 3, inconnu_hors_catalogue: 9, 'Pas-Valide': 4 };

describe('trier : le tri local, jamais l’IA pour le sensible', () => {
  test('santé : phrase fixe, aucune puce', () => {
    const t = P.trier('Je me suis fait mal au genou hier au foot');
    expect(t.sujet).toBe('sante');
    expect(t.texte).toBe('Je ne parle pas de santé avec l’IA : ça reste sur ton téléphone. Douleur forte, gonflement, engourdissement : vois un médecin ou un kiné.');
    expect(t.puces).toEqual([]);
  });
  test('alimentation : une phrase, aucune puce', () => {
    const t = P.trier('combien de kcal par jour');
    expect(t).toMatchObject({ sujet: 'alimentation', texte: 'Je ne parle pas d’alimentation.', puces: [] });
  });
  test('corps : « Tu veux le travailler davantage ? » et une puce', () => {
    const t = P.trier('mon épaule ?');
    expect(t.texte).toBe('Tu veux le travailler davantage ?');
    expect(t.puces.map((x) => x.libelle)).toEqual(['Ma priorité']);
  });
  test('une phrase ordinaire n’est pas triée : elle peut partir', () => {
    ['je veux un programme 4 jours', 'plus que 45 min', 'je veux un muscle-up'].forEach((q) => expect(P.trier(q)).toBeNull());
  });
  test('le tri est celui de `assistant.js`, identique à celui de la fonction', () => {
    ['je suis opéré', 'je veux maigrir', 'mon dos ?', 'fais-moi un programme'].forEach((q) => expect(A.sujetSensible(q)).toBe(C.sujetSensible(q)));
  });
});

describe('listesPourLeModele : construites depuis le Profil, rien de recopié', () => {
  const L = P.listesPourLeModele('mon curl et mon squat', parExercice, index);
  const Pr = global.THProfil;
  test('chaque liste est celle du Profil', () => {
    expect(L.exercices_prioritaires).toEqual(Pr.EXERCICES_PRIORITAIRES.map((x) => x.cle));
    expect(L.muscles_prioritaires).toEqual(Pr.musclesPrioritaires().map((x) => x.cle));
    expect(L.durees).toEqual(Pr.DUREES.map(String));
    expect(L.objectifs).toEqual(Pr.OBJECTIFS.map((x) => x.cle));
    expect(L.materiels).toEqual(Pr.MATERIELS.map((x) => x.cle));
    expect(L.zones_raides).toEqual(Pr.ZONES_RAIDES.map((x) => x.cle));
    expect(L.muscles_prioritaires.length).toBeGreaterThan(0);
  });
  test('DISCRIMINANT — aucune valeur du Profil n’est écrite dans parler.js', () => {
    const code = sansCom(src('parler.js'));
    const valeurs = [].concat(L.exercices_prioritaires, L.muscles_prioritaires, L.objectifs, L.materiels, L.zones_raides, ['300', '105'])
      .filter((v) => v.length > 3);
    const recopiees = valeurs.filter((v) => code.indexOf("'" + v + "'") >= 0);
    expect(recopiees).toEqual([]);
  });
  test('les exercices faits : ceux du catalogue, les plus faits d’abord, des clés valides, 80 au plus', () => {
    expect(L.exercices_faits).toEqual(['squat_barre', 'curl_barre']);
    const beaucoup = {}, grand = {};
    for (let i = 0; i < 120; i++) { beaucoup['ex_' + i] = i; grand['ex_' + i] = { slug: 'ex_' + i, nom: 'Rowing ' + i }; }
    expect(P.listesPourLeModele('mon rowing', beaucoup, grand).exercices_faits).toHaveLength(80);
  });
  test('DISCRIMINANT (IA-2) — seuls les exercices CITÉS partent, jamais l’historique entier', () => {
    const cites = (q, alias) => P.listesPourLeModele(q, parExercice, index, alias).exercices_faits;
    expect(cites('pourquoi 82,5 kg au squat')).toEqual(['squat_barre']);
    expect(cites('plus de squats')).toEqual(['squat_barre']);          // au pluriel
    expect(cites('je veux 4 seances')).toEqual([]);
    expect(cites('j ai pas de barre chez moi')).toEqual([]);           // un matériel ne cite rien
    expect(cites('je veux un programme pour la semaine')).toEqual([]);
    expect(cites('150 kg au bs')).toEqual([]);
    expect(cites('150 kg au bs', [{ alias: 'BS', slug: 'squat_barre' }])).toEqual(['squat_barre']);   // un nom alternatif commun
  });
  test('un nom alternatif commun (« SDT ») est un mot du vocabulaire : il part', () => {
    expect(P.epurer('je veux 150 kg au sdt', index)).toBeNull();   // aucun exercice reconnu : ni « sdt », ni le poids
    const avecSouleve = Object.assign({ souleve: { slug: 'souleve', nom: 'Soulevé de Terre' } }, index);
    expect(P.epurer('je veux 150 kg au sdt', avecSouleve, [{ alias: 'SDT', slug: 'souleve' }]).phrase).toBe('je veux charge au sdt');
  });
  test('la fonction accepte ces listes', () => {
    expect(C.verifierListes(L)).toMatchObject({ ok: true });
  });
  test('la copie des listes par intention est IDENTIQUE à celle de la fonction', () => {
    expect(P.LISTES_DE_L_INTENTION).toEqual(C.LISTES_DE_L_INTENTION);
    expect(P.INTENTIONS.slice().sort()).toEqual(C.INTENTIONS.filter((i) => i !== 'hors_liste').sort());
  });
});

describe('valider : la revérification côté app', () => {
  const L = P.listesPourLeModele('mon curl et mon squat', parExercice, index);
  const HORS = { intention: 'hors_liste' };
  test('une clé de la liste passe', () => {
    expect(P.valider({ intention: 'duree', cle: '45' }, L, 'plus que 45 min')).toEqual({ intention: 'duree', cle: '45' });
    expect(P.valider({ intention: 'priorites', cle: 'squat_barre' }, L, 'x')).toEqual({ intention: 'priorites', cle: 'squat_barre' });
  });
  test('DISCRIMINANT — une clé hors liste est refusée', () => {
    expect(P.valider({ intention: 'duree', cle: '50' }, L, '50 min')).toEqual(HORS);
    expect(P.valider({ intention: 'raides', cle: 'epaules_inconnues' }, L, '')).toEqual(HORS);
    expect(P.valider({ intention: 'ecarter', cle: 'presse_inconnue' }, L, '')).toEqual(HORS);
    expect(P.valider({ intention: 'pourquoi', cle: 'presse_inconnue' }, L, 'pourquoi 82,5 kg ?')).toEqual(HORS);
    expect(P.valider({ intention: 'pourquoi', cle: 'inconnu_hors_catalogue' }, L, '')).toEqual(HORS);   // hors catalogue : jamais dans la liste
    expect(P.valider({ intention: 'pourquoi' }, L, '')).toEqual(HORS);
    expect(P.valider({ intention: 'objectif', cle: 'squat_barre' }, L, '')).toEqual(HORS);   // la clé d'une AUTRE liste
    expect(P.valider({ intention: 'ecrire_en_base' }, L, '')).toEqual(HORS);
    expect(P.valider(null, L, '')).toEqual(HORS);
  });
  test('DISCRIMINANT — un nombre absent de la phrase est refusé', () => {
    expect(P.valider({ intention: 'seances', jours: 4 }, L, 'je veux 4 séances')).toEqual({ intention: 'seances', jours: 4 });
    expect(P.valider({ intention: 'seances', jours: 4 }, L, 'je veux plus de séances')).toEqual(HORS);
    expect(P.valider({ intention: 'seances' }, L, 'plus de séances')).toEqual(HORS);
    expect(P.valider({ intention: 'seances', jours: 9 }, L, '9 séances')).toEqual(HORS);
    // 23/12/2026 — aucune charge ne revient de l'IA : un nombre rendu quand même (ancienne fonction) est ignoré, la feuille s'ouvre vide.
    expect(P.valider({ intention: 'objectif_charge', cle: 'squat_barre', nombre: 4 }, L, 'charge au squat 4 seances')).toEqual({ intention: 'objectif_charge', cle: 'squat_barre' });
  });
});

describe('actionDe : « J’ai compris » et une puce qui ouvre la feuille existante, pré-remplie', () => {
  const ctx = { profil: { duree_seance_min: 75, priorites: ['epaules'], objectif: 'force' }, index };
  test('la durée : le compris, l’avant, la feuille et son brouillon', () => {
    const a = P.actionDe({ intention: 'duree', cle: '45' }, ctx);
    expect(a.compris).toEqual({ titre: 'Durée d’une séance : 45 min', sous: 'Avant : 75 min.' });
    expect(a.puce).toMatchObject({ feuille: 'duree', pre: { valeur: 45 } });
  });
  test('les intentions et leur feuille', () => {
    const f = (r) => P.actionDe(r, ctx).puce && P.actionDe(r, ctx).puce.feuille;
    expect(f({ intention: 'priorites', cle: 'poitrine' })).toBe('priorites');
    expect(f({ intention: 'seances', jours: 4 })).toBe('seances');
    expect(f({ intention: 'objectif', cle: 'muscle' })).toBe('objectif');
    expect(f({ intention: 'materiel', cle: 'poids_du_corps' })).toBe('materiel');
    expect(f({ intention: 'raides', cle: 'hanches' })).toBe('raides');
    expect(f({ intention: 'ecarter', cle: 'curl_barre' })).toBe('ecartes');
    const o = P.actionDe({ intention: 'objectif_charge', cle: 'squat_barre' }, ctx);
    expect(o.puce).toMatchObject({ feuille: 'objectif_charge', pre: { slug: 'squat_barre' } });
    expect(o.compris.sous).toBe(P.TEXTES.chargeATaper);
    expect(P.actionDe({ intention: 'programme', jours: 4 }, ctx).puce).toMatchObject({ feuille: 'programme', pre: { jours: 4 } });
  });
  test('pourquoi : la clé d’un exercice fait passe, le nombre dit n’est jamais gardé', () => {
    const L = P.listesPourLeModele('mon curl et mon squat', parExercice, index);
    expect(P.valider({ intention: 'pourquoi', cle: 'squat_barre', nombre: 82.5 }, L, 'pourquoi 82,5 kg au squat ?')).toEqual({ intention: 'pourquoi', cle: 'squat_barre' });
  });
  test('pourquoi : la carte porte la phrase fixe et le Pourquoi lu hors séance ; aucune puce, aucune écriture', () => {
    const lu = [];
    const pq = { seance: { date: 'mardi', lignes: [] }, zone: 'Zone.', etat: 'État.', reglage: 'Mon réglage : normal. Il se change dans Profil.', fin: 'Fin.' };
    const a = P.actionDe({ intention: 'pourquoi', cle: 'squat_barre' }, { index, profil: {}, pourquoiDe: (s) => { lu.push(s); return pq; } });
    expect(lu).toEqual(['squat_barre']);
    expect(a).toEqual({ compris: null, texte: 'Voilà ce que je te proposerais si tu t’entraînais maintenant.', puce: null, carte: { nom: 'Squat barre', pourquoi: pq } });
  });
  test('pourquoi : sans historique, la phrase fixe seule ; sans lecteur, le repli', () => {
    expect(P.actionDe({ intention: 'pourquoi', cle: 'squat_barre' }, { index, pourquoiDe: () => null }))
      .toEqual({ compris: null, texte: 'Pas encore d’historique sur cet exercice.', puce: null });
    expect(P.actionDe({ intention: 'pourquoi', cle: 'squat_barre' }, { index })).toEqual(P.repliSansIA());
    expect(P.actionDe(P.valider({ intention: 'pourquoi', cle: 'hors_liste_x' }, P.listesPourLeModele('mon squat', parExercice, index), ''), { index, pourquoiDe: () => ({}) })).toEqual(P.repliSansIA());
  });
  test('compétence : la phrase fixe, aucune puce. Hors liste : « Je ne sais pas encore faire ça. » et le Profil', () => {
    expect(P.actionDe({ intention: 'competence' }, ctx)).toEqual({ compris: null, texte: 'Pas encore : je sais le noter, pas encore le construire.', puce: null });
    const h = P.actionDe({ intention: 'hors_liste' }, ctx);
    expect(h.texte).toBe('Je ne sais pas encore faire ça.');
    expect(h.puce.feuille).toBe('profil');
    expect(P.repliSansIA().texte).toBe('Je ne sais pas encore faire ça.');
  });
  test('les phrases fixes : mention, accord, quota, réseau', () => {
    expect(P.TEXTES.mention).toBe('Tu parles à une IA : elle comprend ta demande, le coach calcule. Rien ne change sans ton accord.');
    expect(P.TEXTES.accord[0].join('')).toBe('Tes phrases partent chez un service d’IA (Anthropic) pour être comprises, avec les exercices que tu cites, sans ton nom ni ton compte. Rien n’est gardé dans TrainBase, Anthropic les efface sous 30 jours. Je ne lis jamais ce qui touche à ta santé.');
    expect(P.TEXTES.accordOk).toBe('J’ai compris, continuer');
    expect(P.TEXTES.quota).toBeUndefined();   // un seul compteur, un seul texte : `Assistant.TEXTES.quota`
    expect(A.TEXTES.quota).toBe('Tu as envoyé tes 20 messages au coach pour aujourd’hui. Le compteur repart demain.');
    expect(P.TEXTES.horsLigne).toBe('Demande le réseau');
    expect(P.PHRASE_PRE).toBe('Pré-rempli d’après ta phrase.');
  });
  test('parler.js n’écrit rien : ni file, ni cache, ni base, ni stockage, ni réseau', () => {
    expect(sansCom(src('parler.js'))).not.toMatch(/\bposer[A-Z]\w*\(|\becrire[A-Z]\w*\(|\bexecuter\(|THDonnees|\bCache\.|THCache|THAttente|localStorage|sessionStorage|fetch\(/);
  });
});

describe('les feuilles existantes : un pré-remplissage facultatif, un BROUILLON', () => {
  const app = src('app.js');
  const corps = (nom) => { const i = app.indexOf('function ' + nom + '('); return app.slice(i, app.indexOf('\n  }\n', i)); };
  test('chaque feuille accepte `pre`, et le pré-rempli est signalé par la phrase fixe', () => {
    ['ouvrirPrioritesProfil(pre)', 'ouvrirRythmeProfil(cle, pre)', 'ouvrirChoixProfil(cle, pre)', 'ouvrirReponseProfil(cle, pre)', 'ouvrirRaidesProfil(pre, apres)',
      'ouvrirRetenu(aEcarter)', 'ouvrirFeuilleObjectif(slug, apres)'].forEach((s) => expect(app).toContain('function ' + s));
    ['ouvrirPrioritesProfil', 'ouvrirRythmeProfil', 'ouvrirChoixProfil', 'ouvrirRaidesProfil', 'rendreRetenuEcran']
      .forEach((n) => expect(corps(n)).toMatch(/Parler\.PHRASE_PRE/));
    expect(corps('ouvrirReponseProfil')).toMatch(/Parler\.PHRASE_PRE/);
    expect(src('rendu.js').match(/feuille-pre/g).length).toBeGreaterThanOrEqual(2);
  });
  test('DISCRIMINANT — avec `pre`, le choix ne s’écrit pas : seul « Valider » écrit', () => {
    const r = corps('ouvrirRythmeProfil');
    expect(r).toMatch(/surChoix: pre \? function \(v\) \{ brouillon = v; redessiner\(\); \}/);
    expect(r).toMatch(/surValider: pre \? function \(\) \{ ecrire\(brouillon\); \} : null/);
    const c = corps('ouvrirChoixProfil');
    expect(c).toMatch(/surChoix: pre \? function \(v\) \{ brouillon = v; redessiner\(\); \}/);
    expect(c).toMatch(/surValider: pre \? function \(\) \{ fermerVoile\(\); ecrireProfil\(champsDuChoixProfil\(cle, brouillon\)\); \}/);
    const o = corps('ouvrirReponseProfil');
    // 24/12/2026 — tout toucher d'un but est un brouillon (pré-rempli ou non) : seul « Valider » écrit.
    expect(o).toMatch(/if \(objectif\) \{\s*brouillonObjectif = v;[\s\S]{0,120}?redessiner\(\);\s*return;/);
    expect(o).not.toMatch(/return choisirLeBut\(v\)/);
    // les listes à cocher : le brouillon se coche, `ecrireReponse` n'est appelée que par `surValider`
    ['ouvrirPrioritesProfil', 'ouvrirRaidesProfil'].forEach((n) => {
      const b = corps(n);
      const avantValider = b.slice(0, b.indexOf('surValider'));
      expect(avantValider).not.toMatch(/ecrireReponse\(|ecrireProfil\(|poserProfil\(/);
    });
    // l'objectif de charge : rien n'est posé avant « Poser l'objectif » (`poserObjectif` n'est appelée que par `surValider`)
    const ob = corps('ouvrirFeuilleObjectif');
    expect(ob.slice(0, ob.indexOf('surValider'))).not.toMatch(/poserObjectif\(/);
  });
  test('sans `pre`, le comportement est celui d’avant (le choix écrit et ferme, aucun « Valider » ajouté)', () => {
    expect(corps('ouvrirRythmeProfil')).toMatch(/redessiner\(\); \} : ecrire,/);   // 30/12/2026 : écrit, puis « Refaire mon programme » si le programme suit un autre nombre
    expect(corps('ouvrirChoixProfil')).toMatch(/: function \(v\) \{ fermerVoile\(\); ecrireProfil\(champsDuChoixProfil\(cle, v\)\); \},/);
    expect(corps('ouvrirChoixProfil')).toMatch(/pre: pre \? Parler\.PHRASE_PRE : null/);
  });
  test('la puce du chat n’appelle que ces feuilles, et le programme par le questionnaire (`jours` existant)', () => {
    const f = corps('ouvrirFeuilleDuChat');
    ['ouvrirPrioritesProfil(pre)', "ouvrirRythmeProfil('duree_seance_min', pre)", "ouvrirRythmeProfil('seances_par_semaine', pre)",
      "ouvrirReponseProfil('objectif', pre)", "ouvrirChoixProfil('materiel', pre)", 'ouvrirRaidesProfil(pre)', 'ouvrirRetenu(pre.slug)',
      'ouvrirFeuilleObjectif(pre.slug)', 'ouvrirQuestionnaire({ refaire: true, jours: pre && pre.jours, pre: true })'].forEach((s) => expect(f).toContain(s));
  });
  test('l’écran : une conversation en mémoire, vidée avec le compte, rien écrit hors l’accord', () => {
    expect(corps('oublierLaMemoireDuCompte')).toMatch(/parler = null/);
    const bloc = app.slice(app.indexOf('« PARLER AU COACH » (11/12/2026'), app.indexOf('// ── 160 — « DEMANDER AU COACH »'));
    expect(bloc).not.toMatch(/localStorage|sessionStorage|Cache\.|ecrireBrouillon|poser\(\{/);
    // Deux écritures, chacune à UN toucher : l'accord et « Combien d'affilée ? » (`direOuJenSuis`). La figure se choisit sur « Ma priorité » (26/12/2026) : le chat l'ouvre, il n'écrit rien.
    expect((bloc.match(/poserProfil\(/g) || []).length).toBe(2);
    expect(bloc).toMatch(/poserProfil\(\{ depart_calisthenie: d \}\)/);
    expect(bloc).toMatch(/x\.surViser = function \(\) \{ ouvrirPrioritesProfil\(\{ cle: b\.echelles\.viser\.cle \}\); \}/);
    expect(bloc).toMatch(/poserProfil\(\{ coach_parler_accord_a: new Date\(\)\.toISOString\(\) \}\)/);
    // aucune écriture sans accord : l'écran ne s'ouvre qu'avec lui ; le bouton n'existe que connecté
    expect(bloc).toMatch(/if \(!\(profil && profil\.coach_parler_accord_a\)\) return ouvrirAccordParler\(\)/);
    expect(bloc).toMatch(/cible\.hidden = !userId\(\)/);
  });
  test('santé : le téléphone répond AVANT tout envoi (le tri précède `Assistant.comprendre`)', () => {
    const e = corps('envoyerAuCoach');
    expect(e.indexOf('Parler.trier(q)')).toBeGreaterThan(0);
    expect(e.indexOf('Assistant.comprendre(')).toBeGreaterThan(e.indexOf('Parler.trier(q)'));
    expect(e).toMatch(/Parler\.valider\(res\.reponse, listes, q\)/);
  });
  test('M73 : une panne se dit (« réessaie plus tard »), sans puce ; « Je ne sais pas encore faire ça. » reste pour une demande hors liste', () => {
    expect(P.panne()).toEqual({ compris: null, texte: 'Je ne peux pas répondre pour l’instant, réessaie plus tard.', puce: null });
    const e = corps('envoyerAuCoach'), apres = e.slice(e.indexOf("res.genre === 'compris'"));
    expect(apres).toMatch(/else action = Parler\.panne\(\);/);          // `indisponible` et `reseau` : tout ce qui n'a pas de réponse à lire
    expect(apres).not.toMatch(/repliSansIA|horsListe/);
    expect(e).not.toMatch(/TEXTES\.horsListe/);
  });
  test('la colonne `coach_parler_accord_a` : facultative, écrite par la file du profil, relue', () => {
    expect(src('donnees.js')).toMatch(/COLONNES_FACULTATIVES = \[[^\]]*'coach_parler_accord_a'/);
    expect(src('donnees.js')).toMatch(/notes_ia_accord_a, notes_ia_question_a, ' \+[\s\S]*?'coach_parler_accord_a'/);
    expect(global.THProfil.champsEcrits({ coach_parler_accord_a: '2026-12-11T10:00:00.000Z' })).toEqual({ coach_parler_accord_a: '2026-12-11T10:00:00.000Z' });
    expect(global.THProfil.champsEcrits({ coach_parler_accord_a: 12 })).toEqual({});
    // IAP-6 (23/12/2026) — un accord se retire : `null` s'écrit, pour les deux.
    expect(global.THProfil.champsEcrits({ coach_parler_accord_a: null, assistant_accord_a: null })).toEqual({ coach_parler_accord_a: null, assistant_accord_a: null });
  });
  test('index.html et le service worker portent parler.js', () => {
    expect(fs.readFileSync(path.join(__dirname, '../../v2/index.html'), 'utf8')).toContain('<script defer src="/js/parler.js"></script>');
    expect(fs.readFileSync(path.join(__dirname, '../../v2/service-worker.js'), 'utf8')).toContain("'./js/parler.js'");
  });
  test('le chat : jamais en séance (« Pourquoi » y reste seul), deux portes hors séance (S\'entraîner et Profil › Mon coach)', () => {
    const app = src('app.js');
    expect(app).toMatch(/cible\.hidden = !userId\(\) \|\| !!seance \|\| !Profil\.accesALIA\(profil\);/);
    expect(app).toMatch(/function ouvrirParler\(\) \{\s*if \(!userId\(\) \|\| seance \|\| !Profil\.accesALIA\(profil\)\) return;/);
    expect(app).toMatch(/function sectionParlerAuCoach\(\) \{\s*if \(!userId\(\)\) return null;\s*var acces = Profil\.accesALIA\(profil\);\s*var lignes = acces && !seance \? \[\{[^\]]*surChoix: ouvrirParler \}\] : \[\];/);
    expect(app).toMatch(/Profil\.ligneTemps\(p, ouvrirReponseProfil\)\s*\] \},[\s\S]{0,300}?\n\s*sectionParlerAuCoach\(\)\s*\]\),/);
  });
});
