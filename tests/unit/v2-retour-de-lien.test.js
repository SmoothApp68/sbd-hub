/** @jest-environment node */
//
// 70 — L'ENTRÉE QUI MARCHE (ECRAN-PROFIL §5.6, précisé le 11/10/2026).
//
// Constat du 11/10 : le lien « mot de passe oublié » du profil C ouvrait bien une
// session, mais l'app, sans session enregistrée, routait vers /connexion et
// réécrivait l'adresse AVANT que le SDK ait lu le `#access_token=…` : session
// perdue. Et une inscription avec une adresse déjà inscrite disait « Compte
// créé » — sans qu'aucun mail ne parte.
//
// Depuis le 16/11/2026 les e-mails portent un CODE, et depuis le 23/12/2026 (CPT-7) l'app ne lit plus aucun lien : une adresse
// forgée avec les jetons d'un autre compte faisait changer de compte sans rien demander. Ici : le réglage du SDK, la phrase
// d'inscription (la même quelle que soit l'adresse) et l'événement transmis par `surChangement`. Le chemin entier, dans le vrai
// navigateur : banc `profil-creation.js`, sections 2 et [E70].

function charger(auth) {
  jest.resetModules();
  global.THClient = { CLE_AUTH: 'th-v2-auth', obtenir: () => ({ auth: auth || {} }) };
  require('../../v2/js/auth.js');
  return global.THAuth;
}

afterEach(() => { delete global.THClient; delete global.THAuth; });

describe('CPT-7 — un lien n’ouvre jamais de session (23/12/2026)', () => {
  test('DISCRIMINANT — le SDK est créé sans lecture de l’adresse : les jetons d’un lien ne sont jamais adoptés', () => {
    jest.resetModules();
    let options = null;
    global.supabase = { createClient: (url, cle, o) => { options = o; return { auth: {} }; } };
    global.THConfig = { URL: 'https://x.test', CLE_PUBLISHABLE: 'k' };
    require('../../v2/js/client.js');
    global.THClient.obtenir();
    expect(options.auth.detectSessionInUrl).toBe(false);
    delete global.supabase; delete global.THConfig;
  });
});

describe('70 — l’inscription dit toujours la même chose (ne jamais révéler qui est inscrit)', () => {
  const PHRASE = 'Si l\'adresse est nouvelle, un code vient de partir : entre-le ici. ' +
    'Si tu as déjà un compte avec cette adresse, aucun mail ne part : utilise « Mot de passe oublié ? ».';

  // Ce que `signUp` rend, avec la confirmation d'e-mail du projet :
  //   · une adresse NEUVE : l'utilisateur, avec son identité, sans session ;
  //   · une adresse DÉJÀ INSCRITE : un utilisateur masqué (aucune identité), sans session — ou rien.
  const neuf = { data: { user: { id: 'u-neuf', email: 'a@b.fr', identities: [{ provider: 'email' }] }, session: null }, error: null };
  const deja = { data: { user: { id: 'u-masque', email: 'a@b.fr', identities: [] }, session: null }, error: null };
  const rien = { data: { user: null, session: null }, error: null };

  test('DISCRIMINANT — adresse neuve, adresse déjà inscrite, rien : la MÊME phrase, au mot près (§5.6)', async () => {
    const phrases = [];
    for (const reponse of [neuf, deja, rien]) {
      const Auth = charger({ signUp: async () => reponse });
      phrases.push(Auth.phraseInscription(await Auth.inscrire('a@b.fr', 'motdepasse1', 'https://x.fr/', 'a_b')));
    }
    expect(phrases).toEqual([PHRASE, PHRASE, PHRASE]);
  });

  test('avec une session (pas de confirmation exigée), on entre : aucune phrase', async () => {
    const Auth = charger({ signUp: async () => ({ data: { user: { id: 'u' }, session: { access_token: 'a', user: { id: 'u' } } }, error: null }) });
    expect(Auth.phraseInscription(await Auth.inscrire('a@b.fr', 'motdepasse1'))).toBeNull();
  });

  test('la phrase ne dit jamais qu’une adresse a déjà un compte', () => {
    const Auth = charger();
    expect(Auth.phraseInscription({ session: null, user: null })).not.toMatch(/existe déjà|déjà utilisée|déjà inscrite/);
  });
});

describe('70 — `surChangement` transmet l’événement', () => {
  test('DISCRIMINANT — `PASSWORD_RECOVERY` arrive jusqu’à l’app, avec la session', () => {
    let abonne = null;
    const Auth = charger({ onAuthStateChange: (fn) => { abonne = fn; } });
    const recu = [];
    Auth.surChangement((session, evenement) => recu.push([session, evenement]));
    const s = { user: { id: 'u' } };
    abonne('PASSWORD_RECOVERY', s);
    abonne('SIGNED_OUT', null);
    expect(recu).toEqual([[s, 'PASSWORD_RECOVERY'], [null, 'SIGNED_OUT']]);
  });
});
