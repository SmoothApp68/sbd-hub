// 16/12/2026 — UNE SÉANCE RESTÉE OUVERTE (maquette « Fin d'une séance oubliée », décision d'Aurélien : 6 h, carte de l'accueil).
//   · `Seance.finOubliee` (pure) : dernière série à plus de 6 h strictes, la séance vide, l'exception des sorties ;
//   · la carte de l'accueil et la feuille « Autre heure » (gestes câblés, rien ne s'écrit sans toucher).
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
require('../../v2/js/routines.js');
require('../../v2/js/seance.js');
require('../../v2/js/rendu.js');
const Modele = window.THModele;
const Seance = window.THSeance;

const CATALOGUE = [
  { slug: 'dc', nom: 'Développé couché', nature: 'muscu' },
  { slug: 'rando', nom: 'Randonnée', nature: 'cardio', charge: 'aucune', mesure: 'distance_temps' }
];
const INDEX = Modele.indexerExercices(CATALOGUE);
const H = 3600000, MIN = 60000;
const DEBUT = Date.parse('2026-12-15T12:00:00Z');
const iso = (t) => new Date(t).toISOString();
function seance(exos) {
  return { id: 's', debut: iso(DEBUT), statut: 'en_cours', exercices: exos.map(([slug, vs]) => ({
    exercise_slug: slug, series: vs.map((v) => ({ validee_a: v === null ? null : iso(DEBUT + v), source: v === null ? null : 'app' }))
  })) };
}
const fo = (s, ms) => Seance.finOubliee(s, INDEX, new Date(DEBUT + ms));

describe('Seance.finOubliee (pure)', () => {
  test('6 h 01 après la dernière série : propose cette heure ; à 6 h pile et en dessous : rien', () => {
    const s = seance([['dc', [0, 2 * H + 14 * MIN]]]);
    const a = fo(s, 2 * H + 14 * MIN + 6 * H + MIN);
    expect(a).toMatchObject({ derniere: iso(DEBUT + 2 * H + 14 * MIN), vide: false, duree_ms: 2 * H + 14 * MIN });
    expect(fo(s, 2 * H + 14 * MIN + 6 * H)).toBeNull();
    expect(fo(s, 3 * H)).toBeNull();
  });

  test('séance vide (aucune série validée) ouverte depuis plus de 6 h : « vide », pas d’heure de fin', () => {
    const s = seance([['dc', [null, null]]]);
    expect(fo(s, 6 * H + MIN)).toMatchObject({ derniere: null, vide: true });
    expect(fo(s, 6 * H)).toBeNull();
  });

  test('des sorties seules (rando) : JAMAIS de carte', () => {
    const s = seance([['rando', [0]]]);
    expect(fo(s, 30 * H)).toBeNull();
  });

  test('sans séance : null', () => {
    expect(Seance.finOubliee(null, INDEX, new Date())).toBeNull();
  });

  test('le seuil est celui de la décision du 16/12 (6 h)', () => {
    expect(Seance.SEUIL_FIN_OUBLIEE_MS).toBe(6 * H);
  });
});

describe('la carte de l’accueil', () => {
  function rendre(oubliee) {
    const cible = document.createElement('div');
    const appels = [];
    window.THRendu.rendreProchaineSeance(cible, {
      enCours: true, seance: { titre: 'Bas R', nbExercices: 4, nbSeries: 12, faites: 5 }, catalogue: [],
      oubliee,
      surTerminerA: () => appels.push('terminer-a'), surAutreHeure: () => appels.push('autre-heure'),
      surReprendre: () => appels.push('reprendre'), surAbandonner: () => appels.push('abandonner')
    });
    return { cible, appels };
  }
  const click = (cible, choix) => cible.querySelector('[data-choix="' + choix + '"]').click();

  test('quatre gestes, chacun son appel ; rien ne se ferme tout seul', () => {
    const { cible, appels } = rendre({ termineA: 'Terminer à 14 h 14 · 2 h 14', phrase: 'Dernière série validée mardi à 14 h 14, il y a 6 h 05.' });
    expect(cible.querySelector('.prochaine-nom').textContent).toBe('Bas R est encore ouverte');
    expect(cible.querySelector('.prochaine-meta').textContent).toMatch(/il y a 6 h 05/);
    expect(cible.querySelector('[data-choix="terminer-a"]').textContent).toBe('Terminer à 14 h 14 · 2 h 14');
    ['terminer-a', 'autre-heure', 'reprendre', 'abandonner'].forEach((c) => click(cible, c));
    expect(appels).toEqual(['terminer-a', 'autre-heure', 'reprendre', 'abandonner']);
  });

  test('une séance vide : ni « Terminer à » ni « Autre heure », seulement Reprendre et Abandonner', () => {
    const { cible } = rendre({ termineA: null, phrase: 'Aucune série validée, ouverte il y a 25 h.' });
    expect(cible.querySelector('[data-choix="terminer-a"]')).toBeNull();
    expect(cible.querySelector('[data-choix="autre-heure"]')).toBeNull();
    expect(cible.querySelector('[data-choix="reprendre"]')).not.toBeNull();
    expect(cible.querySelector('[data-choix="abandonner"]')).not.toBeNull();
  });

  test('sans `oubliee`, la carte « SÉANCE EN COURS » d’avant est inchangée', () => {
    const { cible } = rendre(null);
    expect(cible.querySelector('.prochaine-eti').textContent).toBe('SÉANCE EN COURS');
    expect(cible.querySelector('.prochaine-oubliee')).toBeNull();
  });
});

describe('la feuille « Autre heure »', () => {
  function rendre(extra) {
    const cible = document.createElement('div');
    const appels = [];
    window.THRendu.rendreFeuilleHeureDeFin(cible, Object.assign({
      titre: 'Bas R', heure: '14 h 14', duree: '2 h 14',
      peutMoins: false, peutMoins30: false, peutPlus: true, peutPlus30: true,
      surMoins: () => appels.push('-5'), surMoins30: () => appels.push('-30'), surPlus: () => appels.push('+5'), surPlus30: () => appels.push('+30'),
      surTerminer: () => appels.push('terminer'), surAnnuler: () => appels.push('annuler')
    }, extra || {}));
    return { cible, appels };
  }

  test('l’heure, la durée, et les pas qui ne sortent pas de la plage sont désactivés', () => {
    const { cible } = rendre();
    expect(cible.querySelector('.heure-fin-valeur').textContent).toBe('14 h 14');
    expect(cible.textContent).toMatch(/La séance aura duré 2 h 14\./);
    const boutons = cible.querySelectorAll('.heure-fin-reglage button');
    expect([...boutons].map((b) => b.disabled)).toEqual([true, true, false, false]);
  });

  test('Terminer et Annuler appellent leur geste', () => {
    const { cible, appels } = rendre();
    cible.querySelector('[data-choix="terminer-a"]').click();
    cible.querySelector('[data-choix="annuler"]').click();
    expect(appels).toEqual(['terminer', 'annuler']);
  });
});
