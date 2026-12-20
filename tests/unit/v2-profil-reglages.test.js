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
    expect(e.partielle.complement.map((s) => s.groupe).filter((g, i, a) => a.indexOf(g) === i)).toEqual(['Moi', 'Mon compte', 'À propos']);
    expect(e.partielle.pied).toBe(false);
    // La vue entière les porte toutes : aucune ligne n'est perdue, aucune n'est en double.
    const groupes = e.vue.sections.filter(Boolean).map((s) => s.groupe).filter((g, i, a) => a.indexOf(g) === i);
    expect(groupes).toEqual(['Mon coach', 'Mon programme', 'Moi', 'Mon compte', 'À propos']);
  });

  test('rendu du Profil : ni Quitter, ni Supprimer, ni interrupteur du jeu ; « Voir comme » et les tuiles y sont, sans graphique', () => {
    const e = profilEcran(PROFIL);
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, Object.assign({}, e.partielle, { mesChiffres: [{ cle: 'records', libelle: 'Records', surChoix: () => {} }] }));
    expect(cible.querySelector('#btn-deconnexion')).toBeNull();
    expect(cible.querySelector('#btn-supprimer-compte')).toBeNull();
    expect(cible.querySelector('.p-gr[data-groupe="Moi"]')).toBeNull();
    expect(cible.querySelector('.p-gr[data-groupe="Mon coach"]')).not.toBeNull();
    expect(cible.querySelector('.p-voir-comme').textContent).toBe('Voir comme les autres me voient');
    expect(cible.querySelector('.p-mes-chiffres .p-graphique')).toBeNull();
    expect(cible.querySelector('.p-mes-chiffres .p-mc-tuile')).not.toBeNull();
  });

  test('rendu de Réglages : Moi, Mon compte, À propos, l\'interrupteur du jeu, Quitter et Supprimer', () => {
    const e = profilEcran(PROFIL);
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, {
      sections: e.vue.sections.filter((s) => s && !['Mon coach', 'Mon programme'].includes(s.groupe)), sansAComplete: true,
      groupeCompte: e.vue.groupeCompte, resumes: e.vue.resumes, jeu: e.vue.jeu, surQuitter: () => {}, surSupprimer: () => {}
    });
    expect(Array.from(cible.querySelectorAll('.p-gr')).map((n) => n.dataset.groupe)).toEqual(['Moi', 'Mon compte', 'À propos']);
    expect(cible.querySelector('#btn-deconnexion')).not.toBeNull();
    expect(cible.querySelector('#btn-supprimer-compte')).not.toBeNull();
    expect(cible.textContent).toContain('LE JEU');
    expect(cible.querySelector('.p-acompleter')).toBeNull();
  });

  test('« À compléter » compte aussi les réglages vides de Réglages et y renvoie', () => {
    const e = profilEcran(PROFIL);
    const dits = [];
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, Object.assign({}, e.partielle, { surAilleurs: (g, l) => dits.push([g, l.libelle]) }));
    const lignes = Array.from(cible.querySelectorAll('.p-ac-ligne')).map((b) => b.querySelector('.p-lib').textContent);
    expect(lignes).toEqual(expect.arrayContaining(['Date de naissance']));   // un réglage de « Moi », vide : il est dans la carte du Profil
    const b = Array.from(cible.querySelectorAll('.p-ac-ligne')).filter((x) => x.querySelector('.p-lib').textContent === 'Date de naissance')[0];
    b.click();
    expect(dits).toEqual([['Moi', 'Date de naissance']]);
  });

  test('app.js : la roue, le retour et la route sont câblés ; un rafraîchissement ne tire pas de Réglages vers le Profil', () => {
    expect(APP).toContain("$('btn-reglages').addEventListener('click'");
    expect(APP).toContain("$('btn-retour-reglages').addEventListener('click'");
    expect(APP).toContain('if (cible.vue === Routeur.REGLAGES)');
    expect(APP).toContain("if (ecranCourant === 'reglages' && !retour) return rendreReglagesEcran();");
    expect(APP).toContain("reglages: $('vue-reglages')");
  });
});

describe('« Voir comme les autres me voient »', () => {
  test('lit les règles du social : l\'inconnu ne voit ni le fil ni le détail, l\'abonné le fil, le mutuel le détail', () => {
    const a = Profil.apercuDeMonProfil({ comptePrive: true, jeu: true }, Social);
    const voit = (cle) => a.cercles.filter((c) => c.cle === cle)[0].voit;
    expect(voit('inconnu')).toEqual(['Ton pseudo et ton blason', 'Ton niveau du jeu']);
    expect(voit('suivi')).toEqual(expect.arrayContaining(['Le fil de tes séances : titre, date, records, tonnage', 'Ton calendrier : les jours, un résumé au toucher']));
    expect(voit('suivi').join('|')).not.toContain('Le détail');
    expect(voit('mutuel').join('|')).toContain('Le détail de tes séances');
    expect(a.phraseCompte).toContain('Compte privé');
    expect(a.jamais.join('|')).toContain('poids');
  });
  test('jeu éteint : le niveau n\'est plus cité ; compte ouvert : la phrase change', () => {
    const a = Profil.apercuDeMonProfil({ comptePrive: false, jeu: false }, Social);
    expect(a.cercles[0].voit).toEqual(['Ton pseudo et ton blason']);
    expect(a.phraseCompte).toContain('Compte ouvert');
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
