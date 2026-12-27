/** @jest-environment jsdom */
// 24/12/2026 — pages légales justes (M68, M69, M70, L43) : les chemins existent dans l'app, « qui voit tes séances » se lit à la source
// des écrans, les adresses se touchent.
const fs = require('fs');
const path = require('path');
const M = require('../../v2/js/mentions.js');
const Profil = require('../../v2/js/profil.js');
const G = require('../../v2-atelier/outils/pages-publiques.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const conf = () => M.page('confidentialite').blocs;
const texte = (blocs) => blocs.map((b) => b.titre + ' ' + b.texte).join('\n');

describe('M68 — les chemins', () => {
  test('un groupe du Profil se cite sans la roue, un groupe des Réglages avec : la liste est celle de l’app', () => {
    const app = lire('js/app.js');
    const duProfil = [.../var GROUPES_DU_PROFIL = \[([^\]]+)\]/.exec(app)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const tout = texte(conf()) + texte(M.page('suppression').blocs);
    const chemins = [...tout.matchAll(/Profil › (Réglages \(la roue\) › )?([^›.,:»(]*[^›.,:»(\s])/g)];
    expect(chemins.length).toBeGreaterThan(4);
    chemins.forEach((c) => {
      const roue = !!c[1], groupe = c[2];
      expect(app).toContain("dansLeGroupe('" + groupe + "'");
      expect([groupe, roue]).toEqual([groupe, duProfil.indexOf(groupe) < 0]);
    });
    // Les notifications sont une section DE « Mon compte » ; « Compte privé » est derrière la loupe de Social.
    expect(tout).toMatch(/Mon compte › Notifications/);
    expect(tout).toMatch(/Social, la loupe « Trouver des amis »/);
    expect(lire('js/rendu.js')).toContain("'Trouver des amis'");
    expect(tout).not.toMatch(/Profil, tout en bas/);
    expect(tout).toContain('Mes données › Exporter mes données');
  });
});

describe('M69 et M70 — ce qui est gardé, qui voit quoi', () => {
  test('les photos de progression restent sur le téléphone', () => {
    expect(texte(conf().filter((b) => b.titre === 'Photos de progression'))).toMatch(/restent sur ce téléphone.*jamais envoyées/);
  });
  test('la page dit les phrases de l’écran Amis et les trois niveaux de Découvrir, lus à leur source', () => {
    const t = texte(conf());
    expect(t).toContain(Profil.COMPTE_PRIVE_DIT.allume.slice(1));
    expect(t).toContain(Profil.COMPTE_PRIVE_DIT.coupe);
    Profil.APERCUS_INCONNUS.forEach((a) => expect(t).toContain('« ' + a.libelle + ' »'));
    expect(t).toMatch(/séance en groupe, ses membres voient/);
    expect(t).toMatch(/un abonné ton niveau et ton fil, avec la charge de tes records/);
    expect(t).toMatch(/Ta bio et ton titre se lisent par tes abonnés et ta guilde/);   // 24/12/2026 : le titre choisi (`profiles.jeu_titre`) était déjà lisible, il se dit
    expect(t).toMatch(/arrive dans le fil de tes abonnés/);
    expect(t).toMatch(/trouver ton pseudo en le cherchant, même si ton compte est privé/);
    expect(lire('js/rendu.js')).not.toContain('Chaque abonnement attend ton accord');
    expect(lire('js/app.js')).toMatch(/priveDit: Profil\.COMPTE_PRIVE_DIT/);
  });
});

describe('L43 — des adresses qui se touchent, tes droits avant Garmin', () => {
  test('les morceaux redonnent le texte de chaque bloc de chaque page', () => {
    M.pages().concat(M.pagesDuWebSeulement()).forEach((p) => p.blocs.forEach((b) => {
      expect(M.morceaux(b).map((m) => m.texte).join('')).toBe(b.texte);
    }));
  });
  test('contact, adresse sans https et adresses des crédits', () => {
    const vers = (cle) => M.page(cle).blocs.flatMap((b) => M.morceaux(b)).filter((m) => m.vers).map((m) => m.vers);
    expect(vers('mentions')).toEqual(['mailto:' + M.CONTACT, 'https://cloudflare.com/turnstile-privacy-policy']);
    expect(vers('suppression')).toEqual(['/mentions-legales']);
    expect(vers('credits')).toEqual(['https://equipements.sports.gouv.fr', 'https://www.z-anatomy.com', 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr', 'https://registry.opendata.aws/terrain-tiles/', 'https://threejs.org', 'https://www.clubcardiosport.com/10-regles-or']);
    expect(vers('confidentialite')).toEqual([]);
  });
  test('la page publique de suppression porte un vrai lien, plus un chemin écrit', () => {
    const html = G.fabriquer('suppression-compte');
    expect(html).toContain('<a href="/mentions-legales">mentions légales</a>');
    expect(html).not.toContain('(/mentions-legales)');
  });
  test('la feuille de l’app pose les mêmes liens', () => {
    require('../../v2/js/modele.js');
    require('../../v2/js/rendu.js');
    const Rendu = globalThis.THRendu;
    const c = document.createElement('div');
    const p = M.page('mentions');
    Rendu.rendreFeuilleMentions(c, { titre: p.titre, blocs: p.blocs, morceaux: M.morceaux });
    const liens = [...c.querySelectorAll('a')];
    expect(liens.map((a) => a.getAttribute('href'))).toEqual(['mailto:' + M.CONTACT, 'https://cloudflare.com/turnstile-privacy-policy']);
    expect(liens.map((a) => a.target)).toEqual(['', '_blank']);
    expect(c.textContent).toContain(p.blocs[0].texte);
  });
  test('tes droits passent avant la montre Garmin, qui reste', () => {
    const titres = conf().map((b) => b.titre);
    const g = titres.findIndex((t) => /Garmin/.test(t));
    expect(g).toBeGreaterThan(titres.indexOf('Tes droits'));
    expect(titres.indexOf('Tes droits')).toBeGreaterThan(0);
  });
});
