/** @jest-environment node */
// 23/12/2026 — LES FICHIERS DU STOCKAGE PARTENT AVEC CE QU'ILS ILLUSTRENT. Les lignes `seance_photos` partent en cascade ; le fichier,
// lui, ne part que si l'app le retire. Un échec arrête tout (rien ne reste orphelin en silence) et la personne peut recommencer.
const fs = require('fs');
const path = require('path');
global.self = global;
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

// Faux client : un stockage `{ dossier: [{ name, id }] }`, un journal des appels dans l'ordre, et des pannes à la demande.
function monde(opts) {
  opts = opts || {};
  const journal = [];
  const arbre = opts.arbre || {};
  const retires = [];
  const stockage = {
    from: (bucket) => ({
      list: async (dossier) => { journal.push('list ' + bucket + ' ' + dossier); return { data: arbre[dossier] || [], error: null }; },
      remove: async (chemins) => {
        journal.push('remove ' + chemins.join(','));
        if (opts.panneRetrait) return { data: null, error: { message: 'reseau' } };
        retires.push.apply(retires, chemins); return { data: chemins.map((n) => ({ name: n })), error: null };
      }
    })
  };
  const lignes = opts.lignes || [];
  const client = {
    storage: stockage,
    rpc: async (nom) => { journal.push('rpc ' + nom); return { data: null, error: null }; },
    from: (table) => ({
      select: () => ({ eq: async () => { journal.push('select ' + table); return { data: lignes, error: null }; } }),
      delete: () => ({ eq: async () => { journal.push('delete ' + table); return { error: null }; } })
    })
  };
  global.THClient = { obtenir: () => client };
  let D;
  jest.isolateModules(() => { D = require('../../v2/js/donnees.js'); });
  return { D, journal, retires };
}
afterEach(() => { delete global.THClient; });

describe('supprimer le compte', () => {
  const arbre = {
    moi: [{ name: 'seanceA', id: null }, { name: 'seanceB', id: null }],
    'moi/seanceA': [{ name: '0.webp', id: 'x1' }],
    'moi/seanceB': [{ name: '0.webp', id: 'x2' }, { name: '1.webp', id: 'x3' }]
  };
  test('les fichiers partent AVANT la fonction de la base, tous (même sans ligne en base)', async () => {
    const w = monde({ arbre });
    await w.D.supprimerCompte('moi');
    expect(w.retires.sort()).toEqual(['moi/seanceA/0.webp', 'moi/seanceB/0.webp', 'moi/seanceB/1.webp']);
    const iRetrait = w.journal.findIndex((j) => j.indexOf('remove') === 0), iRpc = w.journal.indexOf('rpc delete_user_complete_data');
    expect(iRetrait).toBeGreaterThan(-1);
    expect(iRetrait).toBeLessThan(iRpc);
  });
  test('si le retrait échoue, le compte n’est PAS supprimé et l’erreur remonte', async () => {
    const w = monde({ arbre, panneRetrait: true });
    await expect(w.D.supprimerCompte('moi')).rejects.toMatchObject({ message: 'reseau' });
    expect(w.journal).not.toContain('rpc delete_user_complete_data');
  });
  test('sans aucun fichier, la suppression suit son cours', async () => {
    const w = monde({});
    await w.D.supprimerCompte('moi');
    expect(w.journal).toContain('rpc delete_user_complete_data');
  });
});

describe('supprimer une séance et ses photos', () => {
  test('les fichiers de la séance partent avant la séance ; un échec laisse la séance (la file réessaie)', async () => {
    const w = monde({ lignes: [{ chemin: 'moi/s/0.webp' }] });
    await w.D.supprimerSeance('s');
    expect(w.retires).toEqual(['moi/s/0.webp']);
    expect(w.journal.findIndex((j) => j.indexOf('remove') === 0)).toBeLessThan(w.journal.indexOf('delete sessions'));
    const p = monde({ lignes: [{ chemin: 'moi/s/0.webp' }], panneRetrait: true });
    await expect(p.D.supprimerSeance('s')).rejects.toMatchObject({ message: 'reseau' });
    expect(p.journal).not.toContain('delete sessions');
  });
});

describe('supprimer sa photo', () => {
  test('le fichier d’abord, la ligne ensuite ; un échec du fichier garde la ligne', async () => {
    const w = monde({});
    await w.D.retirerPhotoSeance('moi/s/0.webp');
    expect(w.journal).toEqual(['remove moi/s/0.webp', 'delete seance_photos']);
    const p = monde({ panneRetrait: true });
    await expect(p.D.retirerPhotoSeance('moi/s/0.webp')).rejects.toMatchObject({ message: 'reseau' });
    expect(p.journal).toEqual(['remove moi/s/0.webp']);
  });
  test('l’écran : « Supprimer » seulement sur SES photos, avec un second toucher', () => {
    expect(lire('app.js')).toMatch(/surSupprimer: l\.mienne \? function/);
    expect(lire('rendu.js')).toMatch(/Toucher encore pour supprimer/);
  });
});

// 23/12/2026 — LA FILE DES MÉDIAS : une photo gardée sur le téléphone repart, sans doublon, jusqu'à ce qu'elle soit en ligne.
describe('l’envoi d’un média est rejouable', () => {
  function monde2(opts) {
    opts = opts || {};
    const envois = [], lignes = [];
    const existe = opts.existe || [];
    const client = {
      storage: { from: () => ({ upload: async (chemin, blob, o) => {
        envois.push({ chemin, upsert: !!o.upsert });
        // Le vrai stockage (constaté en prod, 23/12) : un nom déjà pris = 409, et `upsert` dessus = 403 (aucune règle de modification).
        if ((opts.fichiers || []).indexOf(chemin) >= 0) return { error: o.upsert ? { status: 400, statusCode: '403', message: 'new row violates row-level security policy' } : { status: 400, statusCode: '409', message: 'The resource already exists' } };
        return opts.panneEnvoi ? { error: { message: 'reseau' } } : { error: null };
      }, remove: async () => ({ error: null }) }) },
      from: () => ({
        select: () => ({ eq: (c, v) => ({ limit: async () => ({ data: existe.indexOf(v) >= 0 ? [{ chemin: v }] : [], error: null }) }) }),
        insert: async (l) => { lignes.push(l); return { error: null }; }
      })
    };
    global.THClient = { obtenir: () => client };
    let D;
    jest.isolateModules(() => { D = require('../../v2/js/donnees.js'); });
    return { D, envois, lignes };
  }
  const photo = (apres) => ({ id: 'm1', blob: { type: 'image/webp' }, selfie: false, ordre: 2, apres });

  test('le nom vient de l’identifiant du média : même fichier, même ligne, à chaque essai', async () => {
    const w = monde2();
    let sorti = 0;
    await w.D.envoyerPhotosSeance('s', 'moi', [photo(async () => { sorti++; })]);
    expect(w.envois[0]).toEqual({ chemin: 'moi/s/m1.webp', upsert: false });
    expect(w.lignes).toEqual([{ session_id: 's', user_id: 'moi', chemin: 'moi/s/m1.webp', ordre: 2, selfie: false }]);
    expect(sorti).toBe(1);
  });
  test('une vidéo suit le même chemin : un .mp4, sa ligne dit son genre et sa durée', async () => {
    const w = monde2();
    await w.D.envoyerPhotosSeance('s', 'moi', [{ id: 'v1', genre: 'video', duree_s: 12.3, blob: { type: 'video/mp4' }, ordre: 4 }]);
    expect(w.envois[0].chemin).toBe('moi/s/v1.mp4');
    expect(w.lignes).toEqual([{ session_id: 's', user_id: 'moi', chemin: 'moi/s/v1.mp4', ordre: 4, selfie: false, genre: 'video', duree_s: 12.3 }]);
  });
  test('un renvoi après une coupure n’écrit pas la ligne deux fois', async () => {
    const w = monde2({ existe: ['moi/s/m1.webp'], fichiers: ['moi/s/m1.webp'] });
    let sorti = 0;
    await w.D.envoyerPhotosSeance('s', 'moi', [photo(async () => { sorti++; })]);
    expect(w.lignes).toEqual([]);
    expect(sorti).toBe(1);
  });
  test('app fermée entre le fichier et sa ligne : le renvoi écrit la ligne qui manque, la photo sort de la file', async () => {
    const w = monde2({ fichiers: ['moi/s/m1.webp'] });
    let sorti = 0;
    await w.D.envoyerPhotosSeance('s', 'moi', [photo(async () => { sorti++; })]);
    expect(w.lignes).toHaveLength(1);
    expect(sorti).toBe(1);
  });
  // La réponse de l'insertion se perd : la ligne est peut-être posée. On relit avant de conclure (coordinateur, 23/12).
  describe('l’insertion rend une erreur', () => {
    async function essai(lectures) {
      const retires = []; let sorti = 0, n = 0;
      const w = monde2();
      const c = global.THClient.obtenir();
      c.storage.from = () => ({ upload: async () => ({ error: null }), remove: async (l) => { retires.push(l[0]); return { error: null }; } });
      c.from = () => ({ select: () => ({ eq: () => ({ limit: async () => lectures[n++] }) }), insert: async () => ({ error: { message: 'video_plafond' } }) });
      const fin = await w.D.envoyerPhotosSeance('s', 'moi', [photo(async () => { sorti++; })]).then(() => 'ok', (e) => e.message);
      return { fin, retires, sorti };
    }
    const absente = { data: [], error: null }, posee = { data: [{ chemin: 'moi/s/m1.webp' }], error: null };
    test('la ligne est là : le média est en ligne, son fichier reste', async () => {
      expect(await essai([absente, posee])).toEqual({ fin: 'ok', retires: [], sorti: 1 });
    });
    test('la ligne n’y est pas : le fichier est retiré, le média attend', async () => {
      expect(await essai([absente, absente])).toEqual({ fin: 'video_plafond', retires: ['moi/s/m1.webp'], sorti: 0 });
    });
    test('on ne peut pas le savoir : rien n’est retiré, le média attend', async () => {
      expect(await essai([absente, { data: null, error: { message: 'reseau' } }])).toEqual({ fin: 'reseau', retires: [], sorti: 0 });
    });
  });
  test('un refus du stockage (403) n’est pas pris pour « déjà envoyé »', async () => {
    const w = monde2();
    global.THClient.obtenir().storage.from = () => ({ upload: async () => ({ error: { status: 400, statusCode: '403', message: 'refus' } }), remove: async () => ({ error: null }) });
    await expect(w.D.envoyerPhotosSeance('s', 'moi', [photo()])).rejects.toMatchObject({ message: 'refus' });
    expect(w.lignes).toEqual([]);
  });
  test('un échec d’envoi garde le média dans la file (rien n’est sorti)', async () => {
    const w = monde2({ panneEnvoi: true });
    let sorti = 0;
    await expect(w.D.envoyerPhotosSeance('s', 'moi', [photo(async () => { sorti++; })])).rejects.toMatchObject({ message: 'reseau' });
    expect(sorti).toBe(0);
  });
  test('l’écran garde les photos dans le cache avant tout envoi', () => {
    const app = lire('app.js');
    expect(app).toMatch(/Cache\.ecrireLot\('medias'/);
    expect(app).toMatch(/envoyerLesMedias\(false\);/);
  });
});
