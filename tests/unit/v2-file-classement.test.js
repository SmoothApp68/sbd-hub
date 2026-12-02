/** @jest-environment node */
//
// Lot D2 (02/12/2026) — UNE SEULE FAÇON DE CLASSER UNE ERREUR D'ENVOI : `Attente.classerLErreur`.
//
// Avant : quatre classements (file, profil, social, groupe), aucun plafond ; `22003` n'était jamais un refus (une
// erreur inconnue retenait toutes les séances suivantes) ; une session expirée marquait l'envoi « refusé pour de bon ».
// La boucle de `vidange` est celle de `vidanger` (`app.js`).

const A = require('../../v2/js/attente.js');
const Social = require('../../v2/js/social.js');
const Profil = require('../../v2/js/profil.js');

const session = (id) => ({ table: A.SESSIONS, op: A.UPSERT, id, creation: true, donnees: { id } });
const poserTout = (ops) => ops.reduce((f, op) => A.poser(f, op), []);

function vidange(file, refuser, contexte) {
  const envoyes = [];
  let f = file;
  for (let garde = 200; garde > 0; garde--) {
    const op = A.prochaine(f);
    if (!op) break;
    envoyes.push(op.cle);
    const echec = refuser(op);
    if (echec) {
      const issue = A.apresEchec(f, op, echec, undefined, contexte);
      f = issue.file;
      if (issue.suite === 'arret') break;
      continue;
    }
    f = A.apresSucces(f, op);
  }
  return { file: f, envoyes };
}

describe('classerLErreur : chaque code dans la bonne case', () => {
  const refus = ['22003', '22001', '22007', '22008', '22023', 'P0001', 'PGRST100', '23502', '23503', '23505', '23514', '22P02', '42501', '42703', 'PGRST204', 'PGRST205', '42P01', 'TH001'];
  const panne = ['', '57014', '40001', '40P01', '53300', '08006', '57P01', 'PGRST000', 'PGRST002', '55P03', 'XX000', '99999'];
  const session = ['PGRST300', 'PGRST301', 'PGRST302', 'PGRST303'];
  test.each(refus)('%s : refus', (code) => expect(A.classerLErreur({ code })).toBe('refus'));
  test.each(panne)('"%s" : panne', (code) => expect(A.classerLErreur({ code })).toBe('panne'));
  test.each(session)('%s : session', (code) => expect(A.classerLErreur({ code })).toBe('session'));
  test('le réseau (aucune erreur lisible) est une panne', () => {
    expect(A.classerLErreur(null)).toBe('panne');
    expect(A.classerLErreur(new TypeError('Failed to fetch'))).toBe('panne');
  });
  test('le conflit « une seule en cours » reste une panne (résolu dans l\'envoi)', () => {
    expect(A.classerLErreur({ code: '23505', message: 'duplicate key sessions_une_seule_en_cours' })).toBe('panne');
  });
  test('42501 avec une session perdue est une session, pas un refus', () => {
    expect(A.classerLErreur({ code: '42501' }, { sessionPerdue: true })).toBe('session');
    expect(A.classerLErreur({ code: '42501' }, { sessionPerdue: false })).toBe('refus');
    expect(A.classerLErreur({ message: 'JWT expired' })).toBe('session');
  });
  test('seul un code qu\'aucune liste ne connaît est « inconnu »', () => {
    expect(A.estInconnue({ code: 'XX000' })).toBe(true);
    ['57014', '40001', '22003', '', 'PGRST301'].forEach((c) => expect(A.estInconnue({ code: c })).toBe(false));
  });
  test('le social, le profil et le groupe lisent le même classement', () => {
    expect(Social.erreurPassagere({ code: '57014' })).toBe(true);
    expect(Social.erreurPassagere({ code: 'PGRST301' })).toBe(true);
    expect(Social.erreurPassagere({ code: 'P0001' })).toBe(false);
    expect(Profil.estRefusDefinitif({ code: '22003' })).toBe(true);
    expect(Profil.estRefusDefinitif({ code: '42501' })).toBe(false);
    expect(Profil.estRefusDefinitif({ code: '57014' })).toBe(false);
  });
});

describe('la file', () => {
  test('22003 : un refus, il ne retient pas la séance suivante', () => {
    const f = poserTout([session('a'), session('b')]);
    const r = vidange(f, (op) => (op.id === 'a' ? { code: '22003', message: 'integer out of range' } : null));
    expect(r.envoyes).toEqual(['sessions:a', 'sessions:b']);
    const a = r.file.find((e) => e.id === 'a');
    expect(a.bloquee.code).toBe('22003');       // visible, jamais effacée
    expect(r.file.find((e) => e.id === 'b')).toBeUndefined();
  });

  test('une session expirée attend la reconnexion : ni refus, ni perte', () => {
    const f = poserTout([session('a'), session('b')]);
    const ctx = { sessionPerdue: true };
    let r = vidange(f, () => ({ code: '42501', message: 'new row violates row-level security policy' }), ctx);
    expect(r.file.map((e) => e.id).sort()).toEqual(['a', 'b']);
    expect(r.file.every((e) => !e.bloquee)).toBe(true);
    // la reconnexion : tout part
    r = vidange(r.file, () => null);
    expect(r.file).toEqual([]);
  });

  test('un délai de requête (57014) ne refuse jamais, même au-delà du plafond', () => {
    let f = poserTout([session('a')]);
    for (let i = 0; i < A.PLAFOND_INCONNUS + 5; i++) {
      const op = A.prochaine(f);
      f = A.apresEchec(f, op, { code: '57014' }).file;
    }
    expect(f[0].bloquee).toBeNull();
  });

  test('un code inconnu : réessayé, puis refusé au plafond, sans retenir la séance suivante', () => {
    let f = poserTout([session('a'), session('b')]);
    for (let i = 0; i < A.PLAFOND_INCONNUS - 1; i++) {
      const issue = A.apresEchec(f, A.prochaine(f), { code: 'XX000' });
      expect(issue.suite).toBe('arret');
      f = issue.file;
    }
    const issue = A.apresEchec(f, A.prochaine(f), { code: 'XX000', details: 'd', hint: 'h' });
    expect(issue.suite).toBe('bloquee');
    expect(issue.file.find((e) => e.id === 'a').bloquee.hint).toBe('h');
    expect(A.prochaine(issue.file).id).toBe('b');
  });

  test('témoin : un envoi réussi sort de la file, inchangé', () => {
    const r = vidange(poserTout([session('a'), session('b')]), () => null);
    expect(r.envoyes).toEqual(['sessions:a', 'sessions:b']);
    expect(r.file).toEqual([]);
  });
});
