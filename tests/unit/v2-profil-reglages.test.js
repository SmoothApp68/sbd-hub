//
// NAVIGATION PR 2 (20/12/2026) — le Profil : réglages derrière la roue ⚙, graphique Durée / Volume, « Voir comme les autres me voient »,
// une porte par notion. Environnement jsdom ; le rendu est le vrai, la vue du Profil est celle de `app.js` (aide `profilEcran`).
require('../../v2/js/routeur.js');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
const fs = require('fs');
const path = require('path');
const Routeur = require('../../v2/js/routeur.js');
const Profil = require('../../v2/js/profil.js');
const Social = require('../../v2/js/social.js');
const { profilEcran } = require('./aide-profil-ecran.js');

const HTML = fs.readFileSync(path.join(__dirname, '../../v2/index.html'), 'utf8');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const PROFIL = { id: 'u1', intention: 'progresser', rythme_progression: 'franc', questionnaire_fait_le: '2026-10-07T10:00:00.000Z', username: 'aurel', objectif: 'muscle' };

describe('la route /profil/reglages', () => {
  test('elle s\'analyse, se construit et allume l\'onglet Profil', () => {
    expect(Routeur.analyser('/profil/reglages')).toEqual({ vue: 'reglages', params: {} });
    expect(Routeur.construire(Routeur.REGLAGES, {})).toBe('/profil/reglages');
    expect(Routeur.ongletDe(Routeur.REGLAGES)).toBe(Routeur.PROFIL);
    expect(Routeur.analyser('/profil/exercices').vue).toBe('exercices');   // les URL d'avant ne bougent pas
  });
  test('index.html : la roue ⚙ du bandeau et l\'écran Réglages avec son retour', () => {
    expect(HTML).toContain('id="btn-reglages"');
    expect(HTML).toContain('<section id="vue-reglages" hidden>');
    expect(HTML).toContain('id="btn-retour-reglages"');
    expect(HTML).toContain('id="reglages-corps"');
    expect(HTML).toContain('id="onglet-profil"');
  });
});

describe('deux écrans, une seule construction', () => {
  test('le Profil garde « Mon coach » et « Mon programme » ; les trois autres groupes passent derrière ⚙', () => {
    const e = profilEcran(PROFIL);
    expect(e.partielle.sections.every((s) => !s || ['Mon coach', 'Mon programme'].includes(s.groupe))).toBe(true);
    expect(e.partielle.complement.map((s) => s.groupe).filter((g, i, a) => a.indexOf(g) === i)).toEqual(['Moi', 'Mon compte', 'Mes données', 'À propos']);
    expect(e.partielle.pied).toBe(false);
    // La vue entière les porte toutes : aucune ligne n'est perdue, aucune n'est en double.
    const groupes = e.vue.sections.filter(Boolean).map((s) => s.groupe).filter((g, i, a) => a.indexOf(g) === i);
    expect(groupes).toEqual(['Mon coach', 'Mon programme', 'Moi', 'Mon compte', 'Mes données', 'À propos']);
  });

  test('rendu du Profil : ni Quitter, ni Supprimer, ni interrupteur du jeu ; « Voir comme », le graphique et les tuiles y sont', () => {
    const e = profilEcran(PROFIL);
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, Object.assign({}, e.partielle, { graphique: Profil.vueDesChiffres([], 'duree'), mesChiffres: [{ cle: 'records', libelle: 'Records', surChoix: () => {} }] }));
    expect(cible.querySelector('#btn-deconnexion')).toBeNull();
    expect(cible.querySelector('#btn-supprimer-compte')).toBeNull();
    expect(cible.querySelector('.p-gr[data-groupe="Moi"]')).toBeNull();
    expect(cible.querySelector('.p-gr[data-groupe="Mon coach"]')).not.toBeNull();
    expect(cible.querySelector('.p-devant').textContent).toContain('Voir comme les autres me voient');
    expect(cible.querySelector('.p-mes-chiffres .p-graphique')).not.toBeNull();
  });

  test('rendu de Réglages : Moi, Mon compte, À propos, l\'interrupteur du jeu, Quitter et Supprimer', () => {
    const e = profilEcran(PROFIL);
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, {
      sections: e.vue.sections.filter((s) => s && !['Mon coach', 'Mon programme'].includes(s.groupe)),
      groupeCompte: e.vue.groupeCompte, resumes: e.vue.resumes, jeu: e.vue.jeu, surQuitter: () => {}, surSupprimer: () => {}
    });
    expect(Array.from(cible.querySelectorAll('.p-gr')).map((n) => n.dataset.groupe)).toEqual(['Moi', 'Mon compte', 'Mes données', 'À propos']);
    expect(cible.querySelector('#btn-deconnexion')).not.toBeNull();
    expect(cible.querySelector('#btn-supprimer-compte')).not.toBeNull();
    expect(cible.textContent).toContain('LE JEU');
    expect(cible.querySelector('.p-acompleter')).toBeNull();
  });

  test('« À compléter » compte aussi les réglages vides de Réglages et y renvoie', () => {
    const e = profilEcran(PROFIL);
    let manque = null;
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, Object.assign({}, e.partielle, { surACompleter: (l) => { manque = l; } }));
    const porte = cible.querySelector('.p-acompleter');
    porte.click();
    expect(porte.querySelector('.p-val').textContent).toBe(manque.length + ' questions');
    const libelles = manque.map((l) => l.libelle);
    expect(libelles).toContain('Date de naissance');   // un réglage de « Moi », vide : il compte dans la ligne du Profil
    ['Bio', 'Pseudo', 'Ma salle'].forEach((l) => expect(libelles).not.toContain(l));   // facultatifs
    // La feuille : une ligne par réponse, qui ouvre la sienne.
    const feuille = document.createElement('div'), dits = [];
    window.THRendu.rendreFeuilleACompleter(feuille, { lignes: manque, surChoix: (l) => dits.push(l.libelle), surFermer: () => {} });
    Array.from(feuille.querySelectorAll('.p-ligne')).forEach((b) => b.click());
    expect(dits).toEqual(libelles);
  });

  test('« Mon coach » et « Mon programme » sont des pages : fermées, une ligne chacune ; ouverte, elle seule se voit', () => {
    const e = profilEcran(PROFIL);
    const dessiner = (page) => {
      const cible = document.createElement('div');
      window.THRendu.rendreProfil(cible, Object.assign({}, e.partielle, { page, niveau: { libelle: 'Mon niveau et mes succès', surChoix: () => {} } }));
      return cible;
    };
    const ferme = dessiner(null);
    expect(Array.from(ferme.querySelectorAll('.p-gr-corps')).every((c) => c.hidden)).toBe(true);
    ferme.querySelector('.p-gr[data-groupe="Mon coach"] .p-gr-tete').click();
    expect(e.pages).toEqual(['Mon coach']);
    const page = dessiner('Mon coach');
    const visible = (n) => { for (let x = n; x && x !== page; x = x.parentNode) if (x.hidden) return false; return true; };
    expect(visible(page.querySelector('.p-gr[data-groupe="Mon coach"] .p-ligne'))).toBe(true);
    expect(visible(page.querySelector('.p-gr[data-groupe="Mon programme"]'))).toBe(false);
    expect(visible(page.querySelector('.p-mes-chiffres'))).toBe(false);
    expect(visible(page.querySelector('.p-devant'))).toBe(false);
  });

  test('app.js : la roue, le retour et la route sont câblés ; un rafraîchissement ne tire pas de Réglages vers le Profil', () => {
    expect(APP).toContain("$('btn-reglages').addEventListener('click'");
    expect(APP).toContain("['reglages', Routeur.PROFIL, function () { rendreProfilEcran(true); }]");
    expect(APP).toContain('if (cible.vue === Routeur.REGLAGES)');
    expect(APP).toContain("if (ecranCourant === 'reglages' && !retour) return rendreReglagesEcran();");
    expect(APP).toContain("reglages: $('vue-reglages')");
  });
});

describe('le graphique Durée / Volume', () => {
  const SEMAINES = [
    { lundi: new Date(2026, 11, 7), duree_min: 120, volume_kg: 20000, seances: 2 },
    { lundi: new Date(2026, 11, 14), duree_min: 60, volume_kg: 10000, seances: 1 }
  ];
  test('durée : la semaine en cours dite par le formateur unique, des barres proportionnelles au plus grand', () => {
    const v = Profil.vueDesChiffres(SEMAINES, 'duree');
    expect(v.mode).toBe('duree');
    expect(v.valeur).toBe(window.THModele.dureeEnMinutes(60));
    expect(v.barres.map((b) => b.part)).toEqual([1, 0.5]);
    expect(v.vide).toBe(false);
    expect(v.boutons.map((b) => b.libelle)).toEqual(['Durée', 'Volume']);
  });
  test('volume : en tonnes, par `tonnesTexte`', () => {
    const v = Profil.vueDesChiffres(SEMAINES, 'volume');
    expect(v.valeur).toBe(window.THModele.tonnesTexte(10000));
    expect(v.barres[0].texte).toBe(window.THModele.tonnesTexte(20000));
  });
  test('sans aucune séance, le graphique le dit au lieu de dessiner du plat ; un mode inconnu retombe sur la durée', () => {
    expect(Profil.vueDesChiffres([{ lundi: new Date(2026, 11, 14), duree_min: 0, volume_kg: 0 }], 'volume').vide).toBe(true);
    expect(Profil.vueDesChiffres(SEMAINES, 'reps').mode).toBe('duree');
  });
  test('rendu : une barre par semaine, la bascule pose le mode', () => {
    const v = Object.assign(Profil.vueDesChiffres(SEMAINES, 'duree'), { surMode: jest.fn() });
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, { sections: [], mesChiffres: [{ cle: 'x', libelle: 'X', surChoix: () => {} }], graphique: v });
    expect(cible.querySelectorAll('.p-gr-barre')).toHaveLength(2);
    cible.querySelector('.p-graphique .p-seg button[data-cle="volume"]').click();
    expect(v.surMode).toHaveBeenCalledWith('volume');
    expect(cible.querySelector('.p-seg button.on').dataset.cle).toBe('duree');
  });
});

describe('faits.chiffresParSemaine : la durée et le volume de chaque semaine, par les mêmes fonctions que le détail', () => {
  test('les dix dernières semaines, la plus ancienne d\'abord ; une semaine sans séance vaut 0', () => {
    const faits = (() => { require('../../v2/js/bilan.js'); require('../../v2/js/periode.js'); require('../../v2/js/moteur.js'); return require('../../v2/js/faits.js'); })();
    const aujourdhui = new Date(2026, 11, 17, 12);   // jeudi 17 déc. : la semaine du 14
    const seance = { id: 's1', debut: new Date(2026, 11, 15, 18).toISOString(), fin: new Date(2026, 11, 15, 19, 30).toISOString(), statut: 'terminee' };
    const c = { seances: [seance], series: [], exercices: [], seriesDe: () => [], catalogue: () => ({}), alias: [], pesees: [] };
    const fn = faits.chiffresParSemaine || (faits.creer && faits.creer(c) && faits.creer(c).chiffresParSemaine);
    expect(typeof fn).toBe('function');
    const r = fn(c, aujourdhui, 10);
    expect(r).toHaveLength(10);
    expect(r[9].lundi.getDate()).toBe(14);
    expect(r[9].duree_min).toBe(90);
    expect(r[9].seances).toBe(1);
    expect(r[8].duree_min).toBe(0);
    expect(r[0].lundi.getTime()).toBeLessThan(r[1].lundi.getTime());
  });
});

describe('« Voir comme les autres me voient »', () => {
  test('lit les règles du social : l\'inconnu ne voit ni le fil ni le détail, l\'abonné le fil, le mutuel le détail', () => {
    const a = Profil.apercuDeMonProfil({ comptePrive: true, jeu: true }, Social);
    const voit = (cle) => a.cercles.filter((c) => c.cle === cle)[0].voit;
    expect(voit('inconnu')).toEqual(['Mon pseudo et mon blason']);   // 23/12/2026 : le niveau ne part plus à un inconnu (v2_167)
    expect(voit('suivi')).toEqual(expect.arrayContaining(['Le fil de mes séances : titre, date, records avec leur charge, tonnage', 'Mon calendrier : les jours, un résumé au toucher']));
    expect(voit('suivi').join('|')).not.toContain('Le détail');
    expect(voit('mutuel').join('|')).toContain('Le détail de mes séances');
    expect(a.phraseCompte).toContain('Compte privé');
    expect(a.jamais.join('|')).toContain('poids');
  });
  test('jeu éteint : le niveau n\'est plus cité ; compte ouvert : la phrase change', () => {
    const a = Profil.apercuDeMonProfil({ comptePrive: false, jeu: false }, Social);
    expect(a.cercles[0].voit).toEqual(['Mon pseudo et mon blason',
      'Mes séances partagées, dans Découvrir : le titre, la légende, la date, la durée et le nombre d’exercices']);
    expect(a.phraseCompte).toContain('Compte ouvert');
    // Le réglage que lit Découvrir, en entier ; un compte privé n'y est pas.
    const inconnu = (o) => Profil.apercuDeMonProfil(Object.assign({ comptePrive: false, jeu: false }, o), Social).cercles[0].voit;
    expect(inconnu({ apercuInconnus: 'charge' })[1]).toMatch(/nombre d’exercices ; la liste de tes exercices, dans l’ordre ; ta charge la plus lourde/);
    expect(inconnu({ comptePrive: true, apercuInconnus: 'charge' })).toEqual(['Mon pseudo et mon blason']);
  });
  test('la feuille : des blocs « Visible par » puis « Privé », en lecture seule (aucun bouton)', () => {
    const cible = document.createElement('div');
    window.THRendu.rendreFeuilleVoirComme(cible, Profil.apercuDeMonProfil({ comptePrive: true, jeu: true }, Social));
    expect(cible.querySelectorAll('.vc-visible')).toHaveLength(3);
    expect(cible.querySelector('.vc-prive .vc-eti').textContent).toMatch(/^Privé/);
    expect(cible.querySelector('.vc-visible .vc-eti').textContent).toMatch(/^Visible par/);
    expect(cible.querySelectorAll('button')).toHaveLength(0);
  });
});

describe('une porte par notion', () => {
  test('« Tous mes exercices » n\'est plus une ligne du Profil (la tuile « Exercices » ouvre le même écran)', () => {
    const e = profilEcran(PROFIL);
    expect(e.vue.sections.filter(Boolean).map((s) => s.titre)).not.toContain('MES EXERCICES');
    expect(e.vue.mesChiffres.filter((t) => t.cle === 'exercices')).toHaveLength(1);
  });
  test('« Écrire à l\'équipe » : une seule porte, la tête du Profil pendant la bêta, À propos sinon', () => {
    const titres = (e) => e.vue.sections.filter(Boolean).map((s) => s.titre);
    expect(titres(profilEcran(PROFIL, { beta: true }))).not.toContain('ÉCRIRE À L’ÉQUIPE');
    expect(profilEcran(PROFIL, { beta: true }).vue.ecrire).not.toBeNull();
    expect(titres(profilEcran(PROFIL, { beta: false }))).toContain('ÉCRIRE À L’ÉQUIPE');
    expect(profilEcran(PROFIL, { beta: false }).vue.ecrire).toBeNull();
  });
});
