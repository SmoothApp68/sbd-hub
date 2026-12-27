/** @jest-environment jsdom */
//
// LA REVUE DES ÉCRANS DU 23/12/2026, LOT « STYLES » : une classe posée par le code et absente de la feuille de style rend
// un bouton blanc du navigateur ; un sélecteur trop large aplatit une action ; une seconde règle du même nom en casse une
// autre. Ces défauts se voient à l'œil, pas dans un calcul : ici, on tient leur CAUSE, dans la feuille de style et dans le
// vrai rendu (jsdom). Les tailles et les couleurs calculées se constatent sur les captures et au téléphone.
process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
const Semaine = require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
const Rendu = window.THRendu;

const V2 = path.join(__dirname, '../../v2');
const CSS = fs.readFileSync(path.join(V2, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const JS = fs.readdirSync(path.join(V2, 'js')).filter((f) => /\.js$/.test(f))
  .map((f) => ({ f, s: fs.readFileSync(path.join(V2, 'js', f), 'utf8') }));
// Les déclarations d'un sélecteur exact, toutes ses règles réunies ('' s'il n'a aucune règle).
const regle = (selecteur) => [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((m) => m[1].split(',').some((x) => x.trim() === selecteur)).map((m) => m[2]).join(';');

const lum = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255)
  .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)))
  .reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const jeton = (nom) => new RegExp('--' + nom + ':\\s*(#[0-9a-fA-F]{6})').exec(CSS)[1];

describe('Les boutons posés par le code ont un style', () => {
  const CLASSES = new Set([...CSS.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));
  // Habillé par le sélecteur de son contenant (`.toast-annuler button`), pas par sa classe.
  const PAR_LE_CONTENANT = ['toast-b'];

  test('⚠️ DISCRIMINANT — chaque `el(\'button\', …)` porte au moins une classe connue de styles.css', () => {
    const vus = [], nus = [];
    JS.forEach(({ f, s }) => [...s.matchAll(/el\('button',\s*'([^']+)'/g)].forEach((m) => {
      const classes = m[1].trim().split(/\s+/);
      vus.push(m[1]);
      if (!classes.some((c) => CLASSES.has(c) || PAR_LE_CONTENANT.includes(c))) nus.push(f + ' : ' + m[1]);
    }));
    expect(vus.length).toBeGreaterThan(200);   // la lecture trouve bien les boutons
    expect(nus).toEqual([]);
  });

  test('les noms de bouton sans règle ne reviennent pas : `btn-primaire`, `btn-secondaire`, `accent-menu`', () => {
    JS.forEach(({ s }) => expect(s).not.toMatch(/btn-primaire|btn-secondaire|accent-menu/));
  });

  test('un bouton principal grandit avec sa phrase : une hauteur minimale, jamais une hauteur fixe', () => {
    const p = regle('.principal');
    expect(p).toContain('min-height:44px');
    expect(p).not.toMatch(/(^|;|\s)height:/);
  });

  test('« Séries plus légères » : Oui est l’action principale, Non et Retour sont discrets', () => {
    const vue = { titre: 't', phrase: 'p', reco: 'r', aucunGain: 'a', oui: 'Oui', non: 'Non', retour: 'Retour' };
    const c = document.createElement('div');
    Rendu.rendreFeuilleReculs(c, Object.assign({ etat: 'propose' }, vue));
    expect([...c.querySelectorAll('button')].map((b) => b.className)).toEqual(['principal reculs-oui', 'discret reculs-non']);
    Rendu.rendreFeuilleReculs(c, Object.assign({ etat: 'actif' }, vue));
    expect([...c.querySelectorAll('button')].map((b) => b.className)).toEqual(['discret reculs-retour']);
  });
});

describe('Une règle ne casse pas l’écran d’à côté', () => {
  test('le mois du calendrier : une seule règle `.cal-mois`, une rangée, des flèches de 44 px', () => {
    expect(regle('.cal-mois')).toContain('display:flex');
    expect(regle('.cal-mois')).not.toContain('grid');
    expect(regle('.cal-mois span')).toBe('');
    expect(regle('.cal-mois button')).toMatch(/width:44px;height:44px/);
  });

  test('la recherche d’exercice est ancrée en haut : le champ ne bouge pas quand la liste change de longueur', () => {
    expect(regle('#catalogue')).toContain('align-items:start');
  });

  test('« Zone de travail » venue de la routine : deux gestes sans rond, donc une seule colonne', () => {
    const c = document.createElement('div');
    Rendu.rendreFeuilleZonePlan(c, { nom: 'Squat', libelle: 'Force', surRoutine() {}, surAujourdhui() {}, surFermer() {} });
    const o = [...c.querySelectorAll('.option-zone')];
    expect(o.length).toBe(2);
    o.forEach((b) => {
      expect(b.querySelector('.oz-rond')).toBeNull();
      expect(b.classList.contains('sans-rond')).toBe(true);
    });
    expect(regle('.option-zone.sans-rond')).toContain('grid-template-columns:1fr');
  });

  test('« Fermer » reste en bas d’une longue feuille, mais pas sur une page, qui a déjà sa barre collée', () => {
    expect(regle('.voile:not(.voile-page) > .fen > .fermer')).toContain('position:sticky;bottom:0');
    expect(regle('.fen > .fermer')).toBe('');
    expect(regle('.fin-pied')).toContain('position:sticky;bottom:0');
  });

  test('la bande du superset : le texte tourne, pas la bande', () => {
    expect(regle('.rail')).not.toMatch(/transform|writing-mode/);
    expect(regle('.rail span')).toMatch(/writing-mode:vertical-rl;transform:rotate\(180deg\)/);
  });

  test('les barres fixes du bas : une seule règle dit la zone du geste d’accueil, chacune ne dit que ce qui est sous elle', () => {
    ['#repos', '#pied-reorg', '.bandeau-maj', '.toast-annuler'].forEach((s) => {
      expect(regle(s)).toContain('--bas-libre:max(0px, env(safe-area-inset-bottom,0px) - var(--sous-moi))');
      expect(regle(s)).toContain('bottom:var(--sous-moi)');
    });
    ['.repos', '#pied-reorg', '.bandeau-maj', '.toast-annuler'].forEach((s) => {
      expect(regle(s)).toContain('--sous-moi:');
      expect(regle(s)).toContain('var(--bas-libre, 0px)');
    });
    expect(CSS).not.toContain('html:has(#onglets[hidden])');
  });

  test('les contrôles du téléphone sont sombres comme l’app, et chaque 100vh a son 100dvh', () => {
    expect(regle('html')).toContain('color-scheme:dark');
    [...CSS.matchAll(/\{([^{}]*min-height:[^;}]*100vh[^{}]*)\}/g)].forEach((m) => expect(m[1]).toContain('100dvh'));
  });
});

describe('Lisible : le texte secondaire garde 4,5:1', () => {
  test('« Écrire à l’équipe » : le motif choisi s’écrit en sombre sur l’ambre', () => {
    expect(regle('.signal-motif.choisi')).toBe('background:var(--accent);color:var(--sur-accent)');
    expect(contraste(jeton('sur-accent'), jeton('accent'))).toBeGreaterThanOrEqual(4.5);
  });

  test('ce qui est mis en retrait l’est par une couleur, pas par une transparence', () => {
    ['.serie.hors-travail', '.option-indisponible', '.tr-ligne.deduit', '.imp-seance.grise']
      .forEach((s) => expect(regle(s)).not.toContain('opacity'));
    ['.serie.hors-travail .mesure', '.option-indisponible', '.tr-ligne.deduit .tr-reps', '.imp-seance.grise']
      .forEach((s) => expect(regle(s)).toContain('color:var(--texte-3)'));
    ['fond', 'panneau'].forEach((f) => expect(contraste(jeton('texte-3'), jeton(f))).toBeGreaterThanOrEqual(4.5));
  });
});

describe('Records du mois : une liste, le type à côté de chaque médaille', () => {
  test('le total, puis chaque médaille avec son type ; un toucher ouvre sa séance', () => {
    const c = document.createElement('div'), vues = [];
    Rendu.rendreRecordsDuMois(c, { titre: 'décembre', surPrecedent() {}, surSuivant() {}, surSeance: (id) => vues.push(id),
      records: ['Force estimée', 'Reps au poids du corps'].map((t, i) => ({ seanceId: 's' + i, date: '2 déc.', texte: 'Squat', types: t })) });
    expect(c.querySelector('.medailles-total').textContent).toBe('2 médailles');
    expect([...c.querySelectorAll('.medaille-types')].map((x) => x.textContent)).toEqual(['Force estimée', 'Reps au poids du corps']);
    expect(c.querySelector('[aria-expanded]')).toBeNull();
    c.querySelectorAll('.medailles-liste .lien')[1].click();
    expect(vues).toEqual(['s1']);
    expect(regle('.medaille-types')).toContain('font-size:12px');
  });
});

describe('Le radar de Volume : aucun nom de zone coupé', () => {
  test('un nom de plusieurs mots passe sur deux lignes, un nom d’un mot reste sur une seule', () => {
    const c = document.createElement('div');
    const zones = Object.keys(Semaine.ZONES).slice(0, 6).map((z) => ({ zone: z, libelle: Semaine.ZONES[z].libelle || z, courante: 1, precedente: 1 }));
    zones[2].libelle = 'Fessiers et ischios';
    zones[0].libelle = 'Dos';
    const points = () => Array.from({ length: 6 }, () => ({ x: 0, y: 0 }));
    Rendu.rendreRadar(c, { zones, max: 1 }, { courante: 'a', precedente: 'b' }, { hexagone: points, polygone: points });
    const t = [...c.querySelectorAll('.radar-et')];
    expect([...t[2].querySelectorAll('tspan')].map((x) => x.textContent)).toEqual(['Fessiers', 'et ischios']);
    expect(t[0].textContent).toBe('Dos');
    expect(t[0].querySelector('tspan')).toBeNull();
  });
});

// 26/12/2026 : ces classes ont un nom fabriqué (`'s-n' + teinte`, `classe + '-nom'`). Une recherche du nom entier dans le code ne les trouve pas : elles ont failli partir avec le code mort.
describe('Le social : chaque classe au nom fabriqué a sa règle, et chaque couleur citée existe', () => {
  const sansRegle = (elements) => [...new Set(elements.flatMap((x) => (x.getAttribute('class') || '').split(' ')))].filter((k) => {
    const r = regle('.' + k), variables = [...r.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
    return !r || variables.some((v) => !CSS.includes(v + ':'));
  });

  test('le calendrier d’un ami : les trois teintes du tonnage, et leur légende', () => {
    const c = document.createElement('div');
    const jours = [0, 1, 2, 3].map((teinte) => ({ jour: teinte + 1, cle: '2026-12-0' + (teinte + 1), teinte, seances: teinte ? [{}] : [] }));
    Rendu.rendreAmi(c, { etat: 'ok', profil: { pseudo: 'nage' }, calendrier: { libelle: 'décembre', lignes: [{ jours }] }, surMois() {}, surJour() {} });
    const vus = [...c.querySelectorAll('.s-jour'), ...c.querySelectorAll('.s-lg i')];
    expect(vus.map((x) => (/s-n\d/.exec(x.className) || ['aucune'])[0])).toEqual(['aucune', 's-n1', 's-n2', 's-n3', 's-n1', 's-n2', 's-n3']);
    expect(sansRegle(vus)).toEqual([]);
  });

  test('les deux courbes d’un exercice et leurs deux noms', () => {
    const c = document.createElement('div'), mois = [{ valeur: 100 }, { valeur: 110 }];
    Rendu.rendreExerciceAmi(c, { etat: 'ok', profil: {}, pseudo: 'nage', nom: 'Squat', libelle: 'Charge la plus lourde', lui: { charge: '110 kg', mois }, moi: { charge: '100 kg', mois } });
    const vus = [...c.querySelectorAll('.s-courbe [class]')];
    expect(vus.map((x) => x.getAttribute('class'))).toEqual(['s-courbe-lui', 's-courbe-lui-nom', 's-courbe-moi', 's-courbe-moi-nom']);
    expect(sansRegle(vus)).toEqual([]);
  });
});
