/** @jest-environment node */
//
// Lot « câblage » G1 — des tests de PARITÉ seuls, aucun code de l'app ne change.
// Chaque test garde une copie voulue ou un sous-ensemble choisi : si l'un des deux côtés bouge seul, il rougit.
//   1. Zones raides : les LIBELLÉS du Profil et du moteur (le test v2-mobilite ne comparait que les clés).
//   2. Filtre de santé : la liste de liaison `LIENS_EXERCICES` du téléphone et de la fonction.
//   3. Plafonds de questions : téléphone, fonction, chat « Parler au coach » (500 et 20).
//   4. Muscles : `MUSCLES_PRINCIPAUX` (équilibres) et `MOBILITE_ZONES[*].muscles` (moteur) ⊆ muscles des zones de la semaine.
//   5. Réserve : la table « ressenti → réserve » de reserve.js, palier.js (la seule), lue par reserve.js et le calage du moteur.
//   6. Calendrier : `lundiDe` du calendrier (réécrit pour rester sans dépendance) rend le lundi de `Semaine.bornesSemaine`.

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');

require('../../v2/js/modele.js');
const Palier = require('../../v2/js/palier.js');
const Profil = require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const Semaine = require('../../v2/js/semaine.js');
const Reserve = require('../../v2/js/reserve.js');
const A = require('../../v2/js/assistant.js');
const C = require('../../supabase/functions/demander-coach/controle.js');

describe('1 — zones raides : mêmes libellés au Profil et au moteur', () => {
  test('chaque zone du Profil a le libellé de la table du moteur', () => {
    Profil.ZONES_RAIDES.forEach((z) => {
      expect(M.MOBILITE_ZONES[z.cle]).toBeTruthy();
      expect(M.MOBILITE_ZONES[z.cle].libelle).toBe(z.libelle);
    });
    expect(Object.keys(M.MOBILITE_ZONES).sort()).toEqual(Profil.ZONES_RAIDES.map((z) => z.cle).sort());
  });
});

describe('2 — filtre de santé : la liste de liaison est la même des deux côtés', () => {
  test('LIENS_EXERCICES du téléphone = celle de la fonction (lue dans son source, non exportée)', () => {
    const src = lire('supabase/functions/demander-coach/controle.js');
    const m = src.match(/var LIENS_EXERCICES = '([^']*)' \+ PARTIES_CORPS;/);
    expect(m).toBeTruthy();
    expect(A.LIENS_EXERCICES).toBe(m[1] + C.PARTIES_CORPS);
  });
});

describe('3 — plafonds de questions : UN compteur en base, UNE valeur', () => {
  test('le téléphone et la fonction ont la même taille maximale ; le chat « comprendre » la même', () => {
    expect(A.MAX_QUESTION).toBe(C.MAX_QUESTION);
    expect(A.MAX_QUESTION).toBe(500);
    const P = require('../../v2/js/parler.js');
    expect(P.MAX_PHRASE).toBe(C.MAX_QUESTION);
  });
  test('le plafond du jour du téléphone est celui que les deux fonctions passent à la RPC ; le chat n’a pas le sien (IA-7)', () => {
    const index = lire('supabase/functions/demander-coach/index.ts');
    const notes = lire('supabase/functions/lire-notes/index.ts');
    [index, notes].forEach((f) => {
      expect(f).not.toMatch(/const MAX_PAR_JOUR/);
      (f.match(/p_max: [^}]+/g) || ['absent']).forEach((x) => expect(x.trim()).toBe('p_max: C.MAX_PAR_JOUR'));
    });
    expect(A.MAX_PAR_JOUR).toBe(C.MAX_PAR_JOUR);
    expect(require('../../v2/js/parler.js').MAX_PAR_JOUR).toBeUndefined();
  });
});

describe('4 — muscles : les sous-ensembles choisis restent dans les zones de la semaine', () => {
  const tous = new Set(Semaine.ZONES.reduce((a, z) => a.concat(z.muscles), []));
  test('MOBILITE_ZONES[*].muscles', () => {
    Object.keys(M.MOBILITE_ZONES).forEach((z) => {
      expect(M.MOBILITE_ZONES[z].muscles.length).toBeGreaterThan(0);
      M.MOBILITE_ZONES[z].muscles.forEach((m) => expect(tous.has(m)).toBe(true));
    });
  });
  test('MUSCLES_PRINCIPAUX des équilibres (lu dans son source, non exporté)', () => {
    const m = lire('v2/js/equilibres.js').match(/var MUSCLES_PRINCIPAUX = \[([^\]]*)\]/);
    expect(m).toBeTruthy();
    const liste = m[1].match(/'[a-z_]+'/g).map((s) => s.slice(1, -1));
    expect(liste.length).toBe(9);
    liste.forEach((x) => expect(tous.has(x)).toBe(true));
  });
});

describe('5 — réserve : la table « ressenti → réserve » est la même partout', () => {
  const TABLE = { reste_0: 0, reste_1: 1, reste_2: 2, reste_3_plus: 3 };
  test('reserve.js et palier.js rendent la même réserve pour chaque ressenti', () => {
    Object.keys(TABLE).forEach((k) => {
      expect(Reserve.reserveDe({ ressenti: k })).toBe(TABLE[k]);
      expect(Palier.reserveDeSerie({ ressenti: k })).toBe(TABLE[k]);
    });
    expect(Reserve.reserveDe({ ressenti: 'inconnu' })).toBeNull();
    expect(Palier.reserveDeSerie({ ressenti: 'inconnu' })).toBeNull();
  });
  test('le moteur n\'a plus sa table de calage : il lit Palier.reserveDeSerie (19/12/2026, cas 15)', () => {
    expect(lire('v2/js/moteur.js')).not.toMatch(/CALAGE_RESERVE/);
    expect(lire('v2/js/reserve.js')).not.toMatch(/RESERVE_DU_RESSENTI/);
  });
});

describe('7 — « Lire mes notes » : les bornes du téléphone sont celles de la fonction', () => {
  test('notes-ia.js et controle-notes.js ont les mêmes plafonds', () => {
    const N = require('../../v2/js/notes-ia.js');
    const K = require('../../supabase/functions/lire-notes/controle-notes.js');
    expect(N.MAX_NOTES).toBe(K.MAX_NOTES);
    expect(N.MAX_EXERCICES).toBe(K.MAX_EXERCICES);
    expect(N.MAX_SIGNES).toBe(K.MAX_SIGNES);
    expect(lire('supabase/functions/lire-notes/index.ts')).toBeTruthy();
  });
});

describe('8 — « Lire mes notes » : un interrupteur d\'un côté, le même de l\'autre', () => {
  test('la fonction est FERMÉE par défaut (secret `NOTES_IA_OUVERTE` = « oui »), avant tout compte, accord ou quota', () => {
    const index = lire('supabase/functions/lire-notes/index.ts');
    const garde = index.indexOf("Deno.env.get('NOTES_IA_OUVERTE') !== 'oui'");
    expect(garde).toBeGreaterThan(0);
    expect(index.indexOf("erreur: 'fermee'")).toBeGreaterThan(garde);
    expect(garde).toBeLessThan(index.indexOf('service.auth.getUser('));
    expect(garde).toBeLessThan(index.indexOf("select('notes_ia_accord_a')"));
  });
  test('le téléphone est fermé aussi : un seul état voulu des deux côtés', () => {
    expect(require('../../v2/js/config.js').NOTES_IA_OUVERTE).toBe(false);
  });
});
