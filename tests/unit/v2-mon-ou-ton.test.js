/** @jest-environment node */
//
// 26/12/2026 — « MON » OU « TON » (deltas/2026-12-26-mon-ou-ton.md) : ce que la personne regarde, range ou touche se dit « mon » ;
// ce que le coach dit se dit « ton ». La garde lit les titres d'écran et de rubrique, et les mots cités par une phrase du coach.

const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');

const TON = '(?:Ton|Ta|Tes|TON|TA|TES)\\b';

describe('« mon » pour ce que la personne regarde ou range', () => {
  test('un titre d’écran, de rubrique ou de salle ne commence jamais par « ton », sauf une phrase entière du coach', () => {
    const titres = [];
    const formes = [new RegExp("'(?:section-t|eq-titre|titre-vue|rl-h2|te-titre|feuille-t)', '(" + TON + "[^']*)'", 'g'),
      new RegExp("(?:coquilleBloc|teteFeuille|enteteDeSalle)\\((?:cible, )?'(" + TON + "[^']*)'", 'g')];
    formes.forEach((rx) => { let m; const t = lire('rendu.js'); while ((m = rx.exec(t))) titres.push(m[1]); });
    expect(titres).toEqual(['Ta séance dure ']);   // « Ta séance dure 2 h. » : le coach le dit
  });

  test('le Profil : ses rubriques, et ce que les autres voient', () => {
    const profil = lire('profil.js') + lire('app.js');
    expect(profil).not.toMatch(/titre: '(?:TON|TA|TES) /);
    expect(Profil.phraseRefusProfil(['phase'])).toMatch(/^Pas enregistré : Ma phase\./);
  });

  test('une phrase du coach recopie le nom de l’écran tel qu’il est affiché', () => {
    expect(lire('moteur.js')).toContain("\\u00c0 propos de mon coach.'");
    expect(lire('bilan.js')).toContain("'À propos de mon coach'");
    expect(lire('app.js')).not.toMatch(/(?:Programme|Profil), «\\u00a0Ta priorité/);
  });
});

describe('« ton » pour ce que le coach dit', () => {
  test('ses phrases ne passent pas à « mon »', () => {
    expect(lire('questionnaire.js')).toContain("titre: 'Ton programme est prêt'");
    expect(lire('app.js')).toContain("titre: 'Ta semaine de mesure est finie.'");
    expect(lire('rendu.js')).toContain('Tu choisis tes exercices');
  });

  test('« Juste un carnet » : la ligne des avis ne fait pas parler un coach qui se tait', () => {
    expect(lire('app.js')).toContain("echellesSeules ? 'Mes échelles' : carnet ? 'Mon carnet' : 'Le coach te dit'");
  });
});
