//
// NAVIGATION PR 1 — LA BARRE À 4 ONGLETS : S'entraîner · Programme · Social · Profil.
//
// Ce que la PR change et que ces tests tiennent :
//   · la barre de `index.html` : quatre boutons, les MÊMES ids qu'avant (≈770 références dans les tests), des libellés neufs ;
//   · « Social » ne change JAMAIS de libellé : `appliquerJeu` ne renomme plus rien (fini « Jeu & amis » / « Amis »),
//     et l'en-tête social porte toujours le titre « Social », jeu allumé ou éteint ;
//   · le toucher de « Social » ouvre le FIL, jeu allumé ou non ;
//   · le Profil porte « Mes chiffres · privé » (Statistiques, Records, Mesures, Exercices, Niveau si le jeu est visible).
// Environnement jsdom : `rendu.js` se pose sur `window`.

require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/modele.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const fs = require('fs');
const path = require('path');

const Routeur = require('../../v2/js/routeur.js');
const HTML = fs.readFileSync(path.join(__dirname, '../../v2/index.html'), 'utf8');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const CSS = fs.readFileSync(path.join(__dirname, '../../v2/styles.css'), 'utf8');
const Rendu = () => window.THRendu;

const barre = () => {
  const d = document.implementation.createHTMLDocument('x');
  d.body.innerHTML = HTML.slice(HTML.indexOf('<nav class="onglets"'), HTML.indexOf('</nav>') + 6);
  return d;
};

describe('la barre de index.html : quatre onglets, les ids conservés', () => {
  const boutons = () => Array.from(barre().querySelectorAll('#onglets .onglet'));

  test('quatre boutons, dans l’ordre S’entraîner · Programme · Social · Profil', () => {
    expect(boutons().map((b) => b.querySelector('.onglet-nom').textContent))
      .toEqual(['S’entraîner', 'Programme', 'Social', 'Profil']);
  });

  test('les ids et les data-vue d’avant sont gardés ; l’onglet Progression est retiré', () => {
    expect(boutons().map((b) => b.id)).toEqual(['onglet-seances', 'onglet-saisie', 'onglet-jeu', 'onglet-profil']);
    expect(boutons().map((b) => b.getAttribute('data-vue'))).toEqual(['racine', 'saisie', 'jeu', 'profil']);
    expect(barre().getElementById('onglet-progression')).toBeNull();
  });

  test('les data-vue de la barre SONT Routeur.ONGLETS (une seule liste)', () => {
    expect(boutons().map((b) => b.getAttribute('data-vue'))).toEqual(Routeur.ONGLETS);
  });

  test('chaque onglet porte une icône ; « Social » : deux personnes, plus l’hexagone du jeu', () => {
    boutons().forEach((b) => expect(b.querySelector('svg')).not.toBeNull());
    const social = barre().getElementById('onglet-jeu');
    expect(social.querySelectorAll('circle')).toHaveLength(1);
    expect(social.querySelector('svg').innerHTML).toContain('M16 5a3.5 3.5 0 0 1 0 7');
    expect(social.querySelector('svg').innerHTML).not.toContain('l8.2 4.75');
  });

  test('le CSS part sur quatre colonnes tant que `appliquerJeu` n’a pas compté', () => {
    expect(CSS).toContain('repeat(var(--n-onglets,4),1fr)');
  });
});

describe('« Social » : un libellé constant', () => {
  test('`appliquerJeu` ne réécrit plus le nom de l’onglet', () => {
    const m = APP.match(/^  function appliquerJeu\(\)[\s\S]*?^  }/m);
    expect(m).not.toBeNull();
    expect(m[0]).not.toMatch(/textContent/);
    expect(m[0]).not.toContain('Jeu & amis');
    expect(m[0]).not.toContain('\'Amis\'');
    expect(m[0]).not.toContain('onglet-jeu-nom');
    // Le bouton n'est plus jamais caché : le social ne dépend pas de l'interrupteur du jeu.
    expect(m[0]).toContain('bouton.hidden = false');
  });

  // 23/12/2026 (revue des écrans, M37) — trois copies de l'en-tête avaient divergé : Découvrir sans cloche ni loupe, Guilde sans Découvrir.
  test('un seul en-tête Social pour Fil, Découvrir et Guilde : la page ne porte que sa place', () => {
    ['vue-fil', 'vue-decouvrir', 'vue-guilde'].forEach((id) => {
      const i = HTML.indexOf('<section id="' + id + '"');
      const bloc = HTML.slice(i, HTML.indexOf('</section>', i));
      expect(bloc).toContain('<div class="s-tete-social"></div>');
      expect(bloc).not.toContain('data-social');
    });
    expect(APP).toContain("['fil', 'decouvrir', 'guilde'].forEach(function (cle) { Rendu.rendreEnteteSocial(");
  });

  test.each([['fil'], ['decouvrir'], ['guilde']])('`rendreEnteteSocial` sur %s : « Social », la cloche, la loupe, les trois onglets, un geste chacun', (actif) => {
    const v = document.createElement('div');
    const faits = [];
    const sur = {};
    ['fil', 'decouvrir', 'guilde', 'activite', 'amis'].forEach((k) => { sur[k] = () => faits.push(k); });
    Rendu().rendreEnteteSocial(v, actif, sur);
    expect(v.querySelector('.s-titre').textContent).toBe('Social');
    const o = [...v.querySelectorAll('.s-onglet')];
    expect(o.map((b) => b.textContent)).toEqual(['Fil', 'Découvrir', 'Guilde']);
    expect(o.filter((b) => b.classList.contains('actif')).map((b) => b.getAttribute('data-social'))).toEqual([actif]);
    expect(v.querySelector('.s-cloche .s-point').hidden).toBe(true);
    [...o, v.querySelector('[aria-label="Activité"]'), v.querySelector('[aria-label="Trouver des amis"]')].forEach((b) => b.click());
    expect(faits).toEqual(['fil', 'decouvrir', 'guilde', 'activite', 'amis']);
  });

  test('le toucher de l’onglet Social ouvre le fil, jeu allumé ou éteint', () => {
    const m = APP.match(/if \(vue === Routeur\.JEU\) \{ allerA\(Routeur\.FIL, \{\}\); return rendreFil\(\); \}/);
    expect(m).not.toBeNull();
  });

  test('l’accueil du jeu n’est plus un sous-onglet social : il a son « ← Retour » vers le Profil', () => {
    const i = HTML.indexOf('<section id="vue-jeu"');
    const bloc = HTML.slice(i, HTML.indexOf('</section>', i));
    expect(bloc).toContain('id="btn-retour-jeu"');
    expect(bloc).not.toContain('data-social');
    expect(bloc).toContain('<h1>Niveau</h1>');
  });
});

describe('le Profil : « Mes chiffres · privé »', () => {
  const profil = (mesChiffres) => {
    const c = document.createElement('div');
    Rendu().rendreProfil(c, { kpis: [], sections: [], mesChiffres });
    return c;
  };
  const tuile = (cle) => ({ cle, libelle: cle, sous: 's', surChoix: jest.fn() });

  test('le bloc, son titre, ses tuiles et leur geste', () => {
    const t = ['statistiques', 'records', 'mesures', 'exercices'].map(tuile);
    const c = profil(t);
    expect(c.querySelector('.p-mes-chiffres .p-sect').textContent).toBe('MES CHIFFRES · privé');
    expect(Array.from(c.querySelectorAll('.p-mc-tuile')).map((b) => b.getAttribute('data-tuile')))
      .toEqual(['statistiques', 'records', 'mesures', 'exercices']);
    c.querySelector('[data-tuile="records"]').click();
    expect(t[1].surChoix).toHaveBeenCalledTimes(1);
  });

  test('sans tuile (ou sans la clé), rien n’est rendu', () => {
    expect(profil([]).querySelector('.p-mes-chiffres')).toBeNull();
    expect(profil(undefined).querySelector('.p-mes-chiffres')).toBeNull();
  });

  test('app.js : les portes mènent aux bonnes routes ; « Mon niveau et mes succès » est une ligne à part, et n’existe que jeu visible', () => {
    const i = APP.indexOf('mesChiffres: [');
    const bloc = APP.slice(i, APP.indexOf('sections: [].concat(', i));
    expect(bloc).toMatch(/niveau: jeuVisible\(\) \? \{ libelle: 'Mon niveau et mes succès'/);
    expect(bloc).toContain('Routeur.PROGRESSION');
    expect(bloc).toContain('afficherRecordsDuMois');
    expect(bloc).toContain('Routeur.POIDS');
    expect(bloc).toContain('Routeur.EXERCICES');
    expect(bloc).toContain('Routeur.JEU');
    // 25/12/2026 : « Bilans » a son écran ; « Calendrier » ouvre le calendrier de la barre de semaine.
    expect(bloc).toMatch(/cle: 'bilans'[^\n]*\n[^\n]*allerA\(Routeur\.BILANS, \{\}\); rendreBilans\(\);/);
    expect(bloc).toMatch(/cle: 'calendrier'[^\n]*surChoix: ouvrirCalendrier/);
  });

  test('le bloc vient AVANT « À compléter » et les groupes de réglages', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    const ac = src.indexOf("classList.add('p-acompleter')"), mc = src.indexOf("'p-mes-chiffres'"), gr = src.indexOf('var nomCompte = vue.groupeCompte');
    expect(mc).toBeGreaterThan(0);
    expect(ac).toBeGreaterThan(mc);
    expect(gr).toBeGreaterThan(mc);
  });
});

describe('S’entraîner et Programme', () => {
  test('S’entraîner : titre, « Parler au coach » en tête, la barre de semaine et le résumé AVANT la séance du jour', () => {
    const i = HTML.indexOf('<section id="vue-liste"');
    const bloc = HTML.slice(i, HTML.indexOf('</section>', i));
    expect(bloc).toContain('<h1>S’entraîner</h1>');
    const ordre = ['id="parler-coach-accueil"', 'id="groupe-accueil"', 'id="barre-seances"', 'id="resume-semaine"',
      'id="prochaine-seance"', 'id="coach-accueil"', 'id="decharge-a-main"', 'id="liste-seances"'].map((s) => bloc.indexOf(s));
    ordre.forEach((n) => expect(n).toBeGreaterThan(0));
    expect(ordre).toEqual(ordre.slice().sort((a, b) => a - b));
  });

  test('Programme : titre et « Parler au coach » en haut (26/12/2026), puis les cartes « À faire », la ligne du coach, les routines', () => {
    const i = HTML.indexOf('<section id="vue-saisie"');
    const bloc = HTML.slice(i, HTML.indexOf('</section>', i));
    expect(bloc).toContain('<h1>Programme</h1>');
    const ordre = ['id="parler-coach"', 'id="btn-ajouter-programme"', 'id="carte-fin-saisie"', 'id="carte-semaine"', 'id="bandeau-reprise"', 'id="avis-coach"', 'id="liste-routines"']
      .map((s) => bloc.indexOf(s));
    ordre.forEach((n) => expect(n).toBeGreaterThan(0));
    expect(ordre).toEqual(ordre.slice().sort((a, b) => a - b));
  });

  test('« Parler au coach » : UNE fonction (`ouvrirParler`) pour les deux boutons', () => {
    const m = APP.match(/^  function rendreBoutonParler\(\)[\s\S]*?^  }/m);
    expect(m[0]).toContain('parler-coach-accueil');
    expect(m[0]).toContain("'parler-coach'");
    expect(m[0].match(/addEventListener\('click', ouvrirParler\)/g)).toHaveLength(1);
  });

  test('Statistiques : titre et « ← Retour » vers le Profil', () => {
    const i = HTML.indexOf('<section id="vue-progression"');
    const bloc = HTML.slice(i, HTML.indexOf('</section>', i));
    expect(bloc).toContain('id="btn-retour-progression"');
    expect(bloc).toContain('<h1>Statistiques</h1>');
  });
});
