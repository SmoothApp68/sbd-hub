//
// 26/12/2026 — VOIR LE GESTE AVANT DE CHOISIR UN EXERCICE (delta `2026-12-26-voir-le-geste.md`).
//
//   · dans Programme seulement : jamais pendant une séance, ni en rattachant un nom d'import ;
//   · l'image ouvre le geste, le nom choisit, comme avant ;
//   · sans mouvement ou hors ligne : les muscles, sans triangle, et toujours les étapes écrites ;
//   · en économie de données, le mouvement attend qu'on le demande.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const V2 = path.join(__dirname, '../../v2');
const Modele = require('../../v2/js/modele.js');
['semaine', 'palier', 'moteur', 'profil', 'silhouettes', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
globalThis.THSilhouettes = globalThis.THSilhouettes || window.THSilhouettes;
const Rendu = () => window.THRendu;
const APP = fs.readFileSync(path.join(V2, 'js/app.js'), 'utf8');
const texte = (n) => n.textContent.replace(/\s+/g, ' ').trim();
const extraire = (nom) => {
  const m = new RegExp('\\n  function ' + nom + '\\([\\s\\S]*?\\n  }\\n').exec(APP);
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
};

const POULIE = { slug: 'curl_marteau_poulie', nom: 'Curl Marteau (Poulie)', equipement: 'poulie', muscles_primaires: ['biceps'], description: 'Tire.' };
const HALTERE = { slug: 'curl_marteau_haltere', nom: 'Curl Marteau (Haltère)', equipement: 'haltere', muscles_primaires: ['biceps'],
  muscles_secondaires: ['avant_bras'], description: 'Debout.\nMonte.' };
const SANS_3D = { slug: 'mobilite', nom: 'Mobilité de Cheville', muscles_primaires: [], description: 'Avance le genou.' };
const imageDe = (s) => (s === SANS_3D.slug ? null : '/vignettes/' + s + '.webp');

describe('la petite image, à gauche de la ligne', () => {
  const lignes = (voir, exos) => {
    const c = document.createElement('div'), choisis = [];
    Rendu().rendreResultatsExo(c, exos || [HALTERE, SANS_3D], (e) => choisis.push(e.slug), [], null, null, voir);
    return { c, choisis };
  };
  test('l’image montre, le nom choisit : deux boutons séparés', () => {
    const vus = [];
    const { c, choisis } = lignes({ sexe: 'homme', image: imageDe, surVoir: (e) => vus.push(e.slug) });
    const l = c.querySelector('.resultat-ligne');
    const v = l.querySelector('.geste-vignette');
    expect(v.getAttribute('aria-label')).toBe('Voir le geste\u00a0: Curl Marteau (Haltère)');
    expect(v.querySelector('img').getAttribute('src')).toBe('/vignettes/curl_marteau_haltere.webp');
    expect(v.querySelector('img').loading).toBe('lazy');
    v.click();
    expect([vus, choisis]).toEqual([['curl_marteau_haltere'], []]);
    l.querySelector('.resultat').click();
    expect([vus, choisis]).toEqual([['curl_marteau_haltere'], ['curl_marteau_haltere']]);
  });
  test('sans `voir` (la séance, l’import) : la ligne d’avant, seule', () => {
    const { c } = lignes(null);
    expect(c.querySelectorAll('.geste-vignette,.resultat-ligne').length).toBe(0);
    expect(c.querySelectorAll('.resultat').length).toBe(2);
  });
  test('le triangle seulement si le geste bouge ; une image qui ne vient pas laisse les muscles et retire le triangle', () => {
    const { c } = lignes({ sexe: 'femme', image: imageDe, surVoir: () => {} });
    const [a, b] = c.querySelectorAll('.geste-vignette');
    expect([a.classList.contains('bouge'), b.classList.contains('bouge')]).toEqual([true, false]);
    expect(b.querySelector('.geste-vide')).not.toBeNull();
    a.querySelector('img').dispatchEvent(new window.Event('error'));
    expect(a.classList.contains('bouge')).toBe(false);
    expect(a.querySelectorAll('.bh .geste-prim').length).toBe(1);
  });
  test('le petit dessin montre le côté et la moitié du muscle', () => {
    const cadre = (sexe, m) => {
      const { c } = lignes({ sexe, image: () => null, surVoir: () => {} }, [{ slug: 'x', nom: 'X', muscles_primaires: m }]);
      return c.querySelector('.geste-cadre svg').getAttribute('viewBox').split(' ').map(Number);
    };
    const V = globalThis.THSilhouettes.VUES;
    ['homme', 'femme'].forEach((s) => {
      const av = V[s + '_avant'].vb.split(' ').map(Number), ar = V[s + '_arriere'].vb.split(' ').map(Number);
      expect(cadre(s, ['pectoraux'])[0]).toBe(av[0]);
      expect(cadre(s, ['ischio_jambiers'])[0]).toBe(ar[0]);
      expect(cadre(s, ['quadriceps'])[1]).toBeGreaterThan(cadre(s, ['pectoraux'])[1]);
    });
  });
});

describe('la vue du geste', () => {
  const vue = (plus) => Object.assign({ exo: HALTERE, nom: HALTERE.nom, sexe: 'homme', image: '/widget/x.webp', mentions: [],
    muscles: [['Travaille', 'Biceps', 'thm-prim'], ['Aide', '', 'thm-sec']], aussi: [{ exo: POULIE, libelle: 'Poulie' }],
    comment: { description: HALTERE.description, materiel: '', travaille: '', aussi: '' }, choisir: 'Choisir\u00a0: Haltère',
    surChoisir: jest.fn(), surVoir: jest.fn(), surRetour: jest.fn() }, plus);
  test('le nom, ce qui travaille, les autres matériels, les étapes, et UN bouton qui choisit', () => {
    const c = document.createElement('div'), v = vue();
    const scene = Rendu().rendreGeste(c, v);
    expect(scene.querySelectorAll('.geste-muscles svg').length).toBe(2);
    expect(texte(c)).toContain('Curl Marteau (Haltère)');
    expect(c.querySelectorAll('.thm-leg li').length).toBe(1);
    expect(texte(c)).toContain('Monte.');
    c.querySelector('.geste-lien').click();
    expect(v.surVoir).toHaveBeenCalledWith(POULIE);
    expect(c.querySelectorAll('.principal').length).toBe(1);
    c.querySelector('.principal').click();
    c.querySelector('.fiche-exo-retour').click();
    expect([v.surChoisir.mock.calls.length, v.surRetour.mock.calls.length]).toEqual([1, 1]);
  });
  test('ni image ni muscle : pas de cadre vide, les étapes suffisent', () => {
    const c = document.createElement('div');
    expect(Rendu().rendreGeste(c, vue({ exo: SANS_3D, image: null, muscles: [], aussi: [] }))).toBeNull();
    expect(c.querySelector('.geste-scene')).toBeNull();
    expect(c.querySelector('.geste-aussi')).toBeNull();
  });
});

describe('les gestes de l’app', () => {
  function bac(options) {
    const o = options || {};
    document.body.innerHTML = '<div id="catalogue"><div id="resultats-exo"></div></div>';
    const monte = [];
    const ctx = vm.createContext({
      $: (id) => document.getElementById(id), Modele, Rendu: Rendu(),
      Mouvement: { existe: (s) => s !== SANS_3D.slug }, lireSilhouette: () => 'homme',
      intentionCatalogue: { rattacher: o.rattacher || null },
      local: { exercices: [HALTERE, POULIE, Object.assign({}, POULIE, { slug: 'curl_marteau_machine', nom: 'Curl Marteau (Machine)' }), SANS_3D] },
      Profil: { estHorsDeMaSalle: (s) => (o.hors || []).indexOf(s) >= 0 }, libelleDePuce: (_, e) => Modele.materielDuNom(e.nom),
      vueCommentFaire: (e) => ({ description: e.description, travaille: 'Biceps', aussi: '' }), poserCran: (f) => { ctx.cran = f; },
      rendreCatalogue: jest.fn(), arreterMouvement: jest.fn(), monterLaVue: (place, exo, encore) => monte.push([exo.slug, encore]),
      racine: { navigator: { connection: { saveData: !!o.eco } } }
    });
    vm.runInContext('var gesteOuvert = null, mouvementDejaCharge = false, HAUTEUR_DU_GESTE = 232;', ctx);
    vm.runInContext('var monExo = null; function quitterMonExo() {} function exercicesDuCatalogue() { return local.exercices; } function ouvrirMonExo() {}', ctx);   // 30/12/2026 : « Mon exercice » a son test (v2-mon-exercice)
    ['imageDuGeste', 'voirDuCatalogue', 'memeGesteAilleurs', 'ouvrirLeGeste', 'faireBougerLeGeste', 'monterLeGeste', 'quitterLeGeste'].forEach((n) => vm.runInContext(extraire(n), ctx));
    ctx.monte = monte;
    ctx.choisir = jest.fn();
    ctx.voir = (seance) => ctx.voirDuCatalogue(!!seance, { ecartes: o.ecartes || [], faits: o.faits || {}, exclu: o.exclu }, ctx.choisir, () => []);
    return ctx;
  }
  test('⚠️ jamais pendant une séance, ni en rattachant un nom d’import', () => {
    expect(bac().voir(true)).toBeNull();
    expect(bac({ rattacher: 'Bench' }).voir(false)).toBeNull();
    expect(bac().voir(false)).not.toBeNull();
    // Et la règle est bien nourrie par la portée du catalogue, à son unique appel.
    expect(APP.match(/voirDuCatalogue\(/g).length).toBe(2);
    expect(APP).toContain('var voir = voirDuCatalogue(pourSeance, o, choisir, mentions);');
  });
  test('ouvrir monte le mouvement ; retour l’arrête, redessine la liste et laisse le champ revenir', () => {
    const b = bac();
    b.voir().surVoir(HALTERE);
    expect(b.monte[0][0]).toBe(HALTERE.slug);
    expect(b.monte[0][1]()).toBe(true);
    expect(document.getElementById('catalogue').classList.contains('voit-geste')).toBe(true);
    b.cran();
    expect(b.monte[0][1]()).toBe(false);
    expect(b.arreterMouvement).toHaveBeenCalledTimes(1);
    expect(b.rendreCatalogue).toHaveBeenCalledTimes(1);
    expect(document.getElementById('catalogue').classList.contains('voit-geste')).toBe(false);
  });
  test('« Voir aussi » : le même geste sur un autre matériel, sans l’écarté ni ce qui n’est pas dans la salle ; le bouton dit lequel', () => {
    const lire = (o) => { const b = bac(o); b.voir().surVoir(HALTERE); return [...document.querySelectorAll('.geste-lien')].map(texte); };
    expect(lire()).toEqual(['Poulie', 'Machine']);
    expect(texte(document.querySelector('.geste-choisir'))).toBe('Choisir : Haltère');
    expect(lire({ ecartes: ['curl_marteau_poulie'], hors: ['curl_marteau_machine'] })).toEqual([]);
    expect(texte(document.querySelector('.geste-choisir'))).toBe('Choisir cet exercice');
    expect(lire({ hors: ['curl_marteau_machine'], faits: { curl_marteau_machine: 3 } })).toEqual(['Poulie', 'Machine']);
  });
  test('économie de données : rien ne se charge avant qu’on le demande', () => {
    const b = bac({ eco: true });
    b.voir().surVoir(HALTERE);
    expect(b.monte).toEqual([]);
    document.querySelector('.geste-bouge').click();
    expect(b.monte.map((x) => x[0])).toEqual([HALTERE.slug]);
    expect(document.querySelector('.geste-bouge')).toBeNull();
  });
  test('fermer la fenêtre arrête le mouvement, et un exercice sans mouvement n’en monte aucun', () => {
    expect(APP).toContain("ouvrirVoile($('catalogue'), function () { quitterLeGeste();");
    const b = bac();
    b.voir().surVoir(SANS_3D);
    expect(b.monte).toEqual([]);
  });
  test('chaque mouvement a sa petite image, et aucune ne traîne', () => {
    require('../../v2/js/mouvement.js');
    const M = globalThis.THMouvement || window.THMouvement;
    const cat = Array.isArray(M.CATALOGUE) ? M.CATALOGUE : Object.keys(M.CATALOGUE);
    expect(fs.readdirSync(path.join(V2, 'vignettes')).map((f) => f.replace('.webp', '')).sort()).toEqual(cat.slice().sort());
  });
});
