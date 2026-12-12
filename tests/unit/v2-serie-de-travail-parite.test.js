// Parité (12/12/2026) : la table de vérité écrite dans v2_130 (la fonction SQL `serie_de_travail`, appliquée en base)
// donne, ligne par ligne, le même verdict que `Modele.estTravail`.
const fs = require('fs');
const path = require('path');
const M = require('../../v2/js/modele.js');
const SQL = fs.readFileSync(path.join(__dirname, '../../v2-atelier/migrations-proposees/v2_130_serie_de_travail_aligne_esttravail.sql'), 'utf8');

const lignes = SQL.split('\n').filter((l) => /^--   \S.*\|.*\|.*\|.*$/.test(l)).map((l) => l.replace(/^--\s+/, '').split('|').map((x) => x.trim()));
const val = (t) => (t === 'NULL' ? null : t === '(vide)' ? '' : t);

describe('serie_de_travail (SQL) = Modele.estTravail', () => {
  test('la table de vérité a ses 20 lignes', () => { expect(lignes.length).toBe(20); });
  lignes.forEach(([type, reps, hors, compte]) => {
    test(type + ' | ' + reps + ' | hors_calcul ' + hors + ' → ' + compte, () => {
      const s = { type_serie: val(type), reps: reps === 'NULL' ? null : Number(reps), hors_calcul: hors === 'true' };
      expect(M.estTravail(s)).toBe(compte === 'oui');
    });
  });
  test('le corps SQL porte les mêmes branches', () => {
    expect(SQL).toMatch(/coalesce\(nullif\(p_type, ''\), 'travail'\) = 'travail'/);
    expect(SQL).toMatch(/p_type IN \('test', 'recul'\) AND p_reps IS DISTINCT FROM 0/);
    expect(SQL).toMatch(/p_type = 'echec' AND coalesce\(p_reps, 0\) >= 1/);
  });
});
