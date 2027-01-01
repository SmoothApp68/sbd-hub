// v2/service-worker.js — service worker du socle v2.
//
// Hébergement : Cloudflare Pages sert `v2/` **à la racine du domaine**. Le service
// worker est donc servi depuis `/service-worker.js` et son scope est `/` — il n'y
// a plus de préfixe `/sbd-hub/`, et le v1 n'est plus servi du tout.
//
// Règle du socle : AUCUNE réponse Supabase n'est mise en cache. Un service worker
// trop zélé qui sert des données périmées coûte cher à diagnostiquer.
//
// ══ LA RÈGLE À RETENIR DE TOUT CE FICHIER ══════════════════════════════════
//
//   AUCUN `await` SANS ISSUE DANS LE GESTIONNAIRE `fetch`.
//
// Un service worker qui pend dans `respondWith` est le SEUL cas vraiment
// irrécupérable : la navigation ne finit jamais, la trappe de sortie ci-dessous
// pend avec elle, et la mise à jour du service worker peut ne jamais aboutir.
// Tout `await` doit porter sur quelque chose qui se règle — un `fetch` (qui
// échoue), une opération de cache — jamais sur une promesse qui peut ne jamais
// se résoudre. Un service worker cassé se remplace ; un service worker figé
// s'efface à la main, dans les réglages du téléphone.
//
// ══ POURQUOI LA COQUILLE EST SERVIE DEPUIS LE CACHE ════════════════════════
//
// Réseau d'abord tient tant que le réseau ÉCHOUE : `fetch` rejette aussitôt et
// le repli joue. Ça ne tient pas quand le réseau RÉPOND MAL — un wifi de salle
// qui s'associe sans donner d'accès ne fait pas échouer `fetch`, il le fait
// PENDRE, et c'est alors l'app entière qui pend. La coquille est versionnée par
// CACHE_V2 : la servir depuis le cache est sans risque, et une nouvelle version
// prend la main par le cycle install/activate, pas par une requête.
//
// ══ ET POURQUOI LA RÉPONSE EN CACHE DOIT ÊTRE VALIDÉE ══════════════════════
//
// Parce que servir la coquille en cache sans la vérifier a rendu l'app
// INACCESSIBLE EN LIGNE (chantier 19). Voir `utilisable` et `desempoisonner`.

const CACHE_V2 = 'trainhub-v2-310';

// 23/12/2026 — L'EMPREINTE DE CHAQUE FICHIER DE CODE, estampée au déploiement par le même outil que `CACHE_V2` (ne pas la remplir à la main :
// `null` ici = rien à vérifier, en local et aux bancs). Voir `concorde`.
const EMPREINTES = null;

// Le chemin de la trappe de sortie. Tapé à la main dans la barre d'adresse
// quand tout le reste est cassé : il doit rester court et mémorisable.
const CHEMIN_SORTIE = '/__sw-off';

const SHELL = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  // 134 (I-15) — l'icône de l'écran d'accueil de l'iPhone, opaque.
  './icons/apple-touch-icon.png',
  // 56-1 (la forge) — les polices, servies par l'app : sans elles en cache,
  // l'app hors ligne retomberait sur la police système.
  './fonts/barlow-400.woff2',
  './fonts/barlow-500.woff2',
  './fonts/barlow-600.woff2',
  './fonts/barlow-700.woff2',
  './fonts/barlow-condensed-600.woff2',
  './fonts/barlow-condensed-700.woff2',
  './fonts/barlow-condensed-800.woff2',
  './fonts/archivo-variable.woff2',
  // L'écran de secours « L'app n'a pas pu démarrer » : chargé en premier, sans dépendance.
  './js/secours.js',
  './js/erreurs.js',
  './js/retours.js',
  './vendor/supabase.js',
  './js/config.js',
  './js/client.js',
  './js/auth.js',
  './js/donnees.js',
  './js/modele.js',
  './js/sync.js',
  './js/semaine.js',
  './js/palier.js',
  './js/moteur.js',
  './js/routines.js',
  './js/mon-exercice.js',
  './js/attente.js',
  './js/seance.js',
  './js/reserve.js',
  './js/assistant.js',
  './js/parler.js',
  './js/aide.js',
  './js/arrivee.js',
  './js/ouverture.js',
  './js/liste-attente.js',
  './js/reco.js',
  './js/notes-ia.js',
  './js/deraille.js',
  './js/equilibres.js',
  './js/accueil.js',
  './js/pourquoi.js',
  './js/seance-proposee.js',
  './js/journal-seances.js',
  './js/etirements.js',
  './js/priorite.js',
  './js/figure.js',
  './js/tenues.js',
  './js/autre-sport.js',
  './js/un-cote.js',
  './js/autre-machine.js',
  './js/ma-priorite.js',
  './js/point.js',
  './js/retenu.js',
  './js/ou-ca-lache.js',
  './js/film-attendu.js',
  './js/fiches-machines.js',
  './js/tours.js',
  './js/objectif.js',
  './js/plan.js',
  './js/comment-decide.js',
  './js/periode.js',
  './js/poids.js',
  './js/corps.js',
  './js/widget.js',
  './js/push.js',
  './js/push-natif.js',
  './js/repos-natif.js',
  './js/cloche.js',
  './js/pouls.js',
  './js/pouls-fin.js',
  './js/montre-native.js',
  './js/photos.js',
  './js/video.js',
  './js/courbe.js',
  './js/bilan.js',
  './js/parcours.js',
  './js/bilans.js',
  './js/faits.js',
  './js/jeu.js',
  './js/insolites.js', './js/insolites-textes.js',
  './js/calendrier.js',
  './js/social.js',
  './js/traces.js',
  './js/salles.js',
  './js/profil.js',
  './js/generateur.js',
  './js/construction.js',
  './js/construction-par-cibles.js',
  './js/questionnaire.js',
  './js/importhevy.js',
  './js/fichier-recu.js',
  './js/export.js',
  './js/mentions.js',
  './js/silhouettes.js',
  './js/ecran.js',
  // 271 — le module du mouvement (petit). Les bibliothèques, le corps et les exercices restent HORS coquille : à la demande.
  './js/mouvement.js',
  // 26/12/2026 — la médaille en main : le module qui grave (petit) ; sa scène 3D (`medaille-scene.js`) et three restent hors coquille.
  './js/medaille.js',
  './js/routeur.js',
  './js/sortie.js',
  './js/cache.js',
  './js/rendu.js',
  './js/partage-image.js',
  './js/annee.js',
  './js/rejeu.js',
  './js/quitter.js',
  './js/app.js'
];

// Les deux fichiers sans lesquels « hors ligne » ne veut rien dire : la page et
// le script qui la fait vivre. Depuis « Démarrage sans page blanche », TOUTE la
// coquille est exigée à l'installation (voir `installer`) : un script manquant
// (config.js, client.js…) casse le démarrage aussi sûrement que app.js. Cette
// liste reste le noyau, et le test qui le relie à SHELL.
const INDISPENSABLES = ['./index.html', './js/app.js'];

// ── LA GARDE ────────────────────────────────────────────────────────────────
//
// ⚠️ `redirected` EST LA SEULE PROPRIÉTÉ QUI ATTRAPE CE CAS. Ne la retire pas,
// et ne « simplifie » pas ce test en `!!r` ou en `r.ok`.
//
// La réponse empoisonnée est un **200**, elle est **`ok`**, elle est de type
// **`basic`**, et son corps est le bon octet pour octet. Rien d'autre ne la
// distingue d'une réponse saine. Un test sur le statut passe à côté ; un test
// sur `r.ok` passe à côté. Mesuré au chantier 19 :
//
//     /index.html → { status: 200, ok: true, type: 'basic', redirected: true }
//     /           → { status: 200, ok: true, type: 'basic', redirected: false }
//
// C'est un piège qui se réintroduit tout seul à la première relecture pressée.
function utilisable(r, url) {
  return !!r && r.ok && r.status === 200 &&
         !r.redirected && r.type !== 'error' && r.type !== 'opaqueredirect' &&
         typeCoherent(url, r);
}

// ── LE TYPE DOIT CORRESPONDRE AU FICHIER ────────────────────────────────────
//
// Un portail captif, un proxy ou le repli d'un hébergeur répondent 200 avec une
// PAGE HTML à n'importe quel chemin, `/js/config.js` compris. `ok`, le statut et
// `redirected` n'y voient rien. Le navigateur refuserait ce « script »
// (`nosniff`), mais le service worker l'aurait mis en cache, et l'app resterait
// cassée jusqu'au prochain déploiement. Un fichier qui n'est PAS une page ne
// s'accepte donc pas en `text/html`. Sans `url` (ou sans en-tête), on ne juge
// pas : la garde ne doit jamais rejeter ce qu'elle ne sait pas lire.
function estUnePage(url) { return /(^|\/)$|\.html?($|[?#])/.test(String(url)); }
function typeCoherent(url, r) {
  if (!url || estUnePage(url)) return true;
  const types = r && r.headers && typeof r.headers.get === 'function' ? r.headers.get('content-type') : null;
  return !(types && /^\s*text\/html/i.test(types));
}

// ── UNE COQUILLE, UNE SEULE VERSION (23/12/2026) ────────────────────────────
//
// Pendant qu'une version se publie, l'hébergeur sert quelques secondes un MÉLANGE : le nouveau service worker et d'anciens fichiers. Une
// installation tombée là rangeait 7 anciens fichiers avec 70 nouveaux sous le nom de la nouvelle version, et l'app ne démarrait plus jusqu'à
// la publication suivante (constaté en ligne le 23/12 ; le journal d'erreurs en montre une autre, 12 h de suite, le 21/12).
//
// Chaque fichier de code publié finit donc par sa propre marque (`coquille:<empreinte>`), et le service worker connaît celle de chacun : un
// fichier qui ne la porte pas vient d'une autre version (ou est coupé). Une MARQUE dans le texte, pas une empreinte des octets reçus : un
// hébergeur qui ajoute un script de mesure à la page ou recompresse un fichier ne doit pas faire croire à une autre version.
// Les scripts de `vendor/` n'ont pas de marque (la page les vérifie par `integrity`) : pour eux, l'empreinte des octets, `sha256:…`.
// Rend 'oui', 'autre' (une autre version, prouvée) ou 'sans' (aucune marque : un fichier coupé, ou réécrit en chemin).
async function concorde(url, reponse) {
  const attendu = EMPREINTES && EMPREINTES[url];
  if (!attendu) return 'oui';
  if (attendu.indexOf('sha256:') === 0) {
    if (typeof crypto === 'undefined' || !crypto.subtle) return 'oui';
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await reponse.clone().arrayBuffer()));
    return 'sha256:' + Array.from(h, (o) => o.toString(16).padStart(2, '0')).join('') === attendu ? 'oui' : 'autre';
  }
  const texte = await reponse.clone().text();
  if (texte.indexOf('coquille:' + attendu) !== -1) return 'oui';
  return /coquille:[0-9a-f]{10}/.test(texte) ? 'autre' : 'sans';
}

// ── LE DÉSEMPOISONNEMENT ────────────────────────────────────────────────────
//
// Cloudflare Pages CANONICALISE les URL : `GET /index.html` répond **308 vers
// `/`**. `fetch` suit la redirection et rend un 200 parfaitement valide — mais
// marqué `redirected: true`.
//
// Or une requête de NAVIGATION a `redirect: "manual"`, et la spec interdit d'y
// répondre par une réponse redirigée : le navigateur la convertit en erreur
// réseau. Résultat mesuré au chantier 19 : `ERR_FAILED` sur `/` ET sur
// `/semaine/…`, RÉSEAU PRÉSENT, sur un appareil où le service worker était
// installé. Seule sortie : effacer les données du site à la main.
//
// On reconstruit donc la réponse à partir de son corps. La copie est identique
// au même octet près (7 839 octets mesurés des deux côtés), sans la marque.
// C'est le correctif retenu partout où ce défaut est connu.
async function desempoisonner(reponse) {
  if (!reponse || !reponse.redirected) return reponse;
  const corps = await reponse.blob();
  return new Response(corps, {
    status: reponse.status,
    statusText: reponse.statusText,
    headers: reponse.headers
  });
}

// ── LA TRAPPE DE SORTIE ─────────────────────────────────────────────────────
//
// Câblée en TÊTE du gestionnaire `fetch`, avant tout le reste. Elle vide les
// caches, se désinscrit, et répond par une page construite EN MÉMOIRE — jamais
// fetchée, donc incapable d'échouer.
//
// Ses limites, qui sont réelles :
//   · elle demande de TAPER une URL. Personne ne la trouvera tout seul ;
//   · un service worker qui ne s'ANALYSE pas n'est jamais installé : il
//     n'intercepte rien, la trappe est inutile — mais le problème aussi, car
//     l'ancien service worker reste en place ;
//   · un service worker qui PEND est le seul cas irrécupérable. La trappe
//     pendrait avec lui. D'où la règle en tête de fichier.
//
// Elle est une SECONDE LIGNE, pas la première : mesuré au chantier 19, un
// commit de correction atteint bien un appareil cassé, au deuxième
// rechargement, même avec un cache HTTP d'un an sur le script.
//
// ⚠️ ELLE EFFACE CE QUI PEUT CASSER L'APP, ET ELLE LE DIT (chantier 35, D4). Elle ne vidait que les
// caches : la base IndexedDB — séances, séries, brouillon de séance en cours et
// FILE D'ÉCRITURE — survivait intacte. Or c'est précisément là que se loge ce
// qui empêche l'app de s'ouvrir : un brouillon illisible, une file bloquée. Une
// trappe qui laisse en place la moitié qui casse n'est pas une sortie.
//
// Et parce qu'elle efface pour de bon, elle RÉPOND CE QU'ELLE A EFFACÉ : le
// nombre de caches, les bases, et l'avertissement qui compte — ce qui n'était
// pas encore monté est perdu.
const LIGNE = (t) => '<li>' + t + '</li>';
const PAGE = (titre, corps) =>
  '<!doctype html><html lang="fr"><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>TrainBase — ' + titre + '</title>' +
  '<style>body{background:#15171A;color:#E8EAED;font:16px/1.6 system-ui,sans-serif;' +
  'margin:0;padding:32px 20px}h1{font-size:19px;margin:0 0 12px}' +
  'p{color:#959BA5;margin:0 0 12px}code{color:#E8EAED}' +
  'ul{color:#E8EAED;margin:0 0 16px;padding-left:20px}li{margin:0 0 4px}' +
  '.avert{color:#F2B705}' +
  'button{min-height:44px;margin:8px 0;padding:0 16px;border:0;border-radius:10px;background:#F2B705;color:#15171A;font:600 16px system-ui,sans-serif}' +
  'a{display:inline-block;margin-top:8px;color:#F2B705;font-weight:600}</style>' + corps + '</html>';
const CE_QUI_RESTE = '<p>Tes photos de progression et ton pouls, gardés seulement sur ce téléphone, ne sont pas touchés.</p>';

// CPT-6 (23/12/2026) — OUVRIR LE LIEN N'EFFACE RIEN. Un lien reçu dans un message suffisait à tout effacer. La trappe demande d'abord ;
// seul le bouton de CETTE page efface (`sortieConfirmee`).
const PAGE_CONFIRMATION = () => PAGE('réparer l’app',
  '<h1>Réparer TrainBase ?</h1>' +
  '<p>À faire seulement si l’app ne s’ouvre plus. Sa copie sur ce téléphone est effacée, puis tout ce qui est en ligne revient à la prochaine connexion.</p>' +
  '<p class="avert">Ce qui n’est pas encore envoyé sera perdu, une séance en cours aussi.</p>' + CE_QUI_RESTE +
  '<form method="post" action="' + CHEMIN_SORTIE + '"><button type="submit">Effacer et réparer</button></form>' +
  '<a href="/">Ne rien effacer</a>');
const PAGE_SORTIE = (items, avertir) => PAGE('données effacées',
  '<h1>Données effacées</h1>' +
  '<p>Ce qui a été retiré de cet appareil :</p>' +
  '<ul>' + items.map(LIGNE).join('') + '</ul>' +
  (avertir
    ? '<p class="avert">Ce qui n’était pas encore monté sur le serveur est perdu. ' +
      'Le reste redescendra à la prochaine connexion.</p>'
    : '') + CE_QUI_RESTE +
  '<p>Recharge l’application. Elle réinstallera une version propre.</p>' +
  '<a href="/">Ouvrir TrainBase</a>');
const enPage = (html) => new Response(html, {
  status: 200,
  headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' }
});
// Le bouton de la page de la trappe, et lui seul : un envoi venu d'un autre site porte une autre provenance, ou aucune. Rien n'est gardé en
// mémoire : le service worker peut être arrêté entre la page et le toucher.
function sortieConfirmee(req) {
  if (req.method !== 'POST') return false;
  try { const d = new URL(req.referrer); return d.origin === self.location.origin && d.pathname === CHEMIN_SORTIE; }
  catch (e) { return false; }
}

// Une fois la trappe tirée, ce service worker N'INTERCEPTE PLUS RIEN.
//
// Sans ce verrou, la trappe ne tient pas sa promesse : la désinscription
// n'écarte le service worker que lorsque toutes les pages qu'il contrôle sont
// fermées, et d'ici là il continue de répondre. Mesuré au banc — la requête de
// favicon que Chrome émet sur la page de sortie était interceptée, mise en
// cache, et RECRÉAIT le cache qu'on venait d'effacer.
let retire = false;

// CE QUE LA TRAPPE EFFACE : la base que l'app ouvre au démarrage, la seule qui peut l'empêcher de s'ouvrir. Les autres (`trainhub-photos-…`,
// `trainhub-pouls-…`) s'ouvrent à la demande et ne sont NULLE PART ailleurs que sur ce téléphone : elles restent.
const BASES_DE_LA_TRAPPE = ['trainhub-v2'];

// ⚠️ `deleteDatabase` EST LE SEUL APPEL DE CE FICHIER QUI PEUT NE JAMAIS
// RENDRE LA MAIN, et c'est exactement ce que la règle en tête de fichier
// interdit. Une page de l'app encore ouverte tient une connexion : la demande
// part alors en `blocked` et RESTE EN ATTENTE, sans succès ni erreur, jusqu'à
// la fermeture de l'autre onglet. Un `await` dessus ferait pendre la trappe —
// c'est-à-dire la seule sortie qui reste à un appareil cassé.
//
// D'où les QUATRE issues, dont une qui ne dépend de personne : succès, erreur,
// `blocked`, et un délai. Elle rend donc toujours, et toujours sous DELAI_IDB.
const DELAI_IDB = 3000;

function supprimerBase(nom) {
  return new Promise((resoudre) => {
    let rendu = false;
    // Le minuteur s'ÉTEINT dès qu'une autre issue a rendu : un service worker
    // qu'on réveille pour une requête ne doit pas traîner un timer par base
    // effacée, et un test qui en laisserait un ouvert ne rendrait pas la main.
    let minuteur = null;
    const finir = (etat) => {
      if (rendu) return;
      rendu = true;
      if (minuteur !== null) clearTimeout(minuteur);
      resoudre({ nom, etat });
    };
    minuteur = setTimeout(() => finir('bloquee'), DELAI_IDB);
    let demande;
    try { demande = indexedDB.deleteDatabase(nom); }
    catch (e) { return finir('erreur'); }
    demande.onsuccess = () => finir('effacee');
    demande.onerror = () => finir('erreur');
    demande.onblocked = () => finir('bloquee');
  });
}

async function seDesinstaller() {
  const items = [];
  let avertir = false;
  retire = true;

  try {
    const noms = await caches.keys();
    await Promise.all(noms.map((nom) => caches.delete(nom)));
    items.push(noms.length + ' cache(s) de l’application');
  } catch (e) {
    items.push('caches : effacement partiel (' + ((e && e.message) || 'erreur inconnue') + ')');
  }

  try {
    const etats = await Promise.all(BASES_DE_LA_TRAPPE.map(supprimerBase));
    const effacees = etats.filter((r) => r.etat === 'effacee').map((r) => r.nom);
    const restantes = etats.filter((r) => r.etat !== 'effacee').map((r) => r.nom);
    if (effacees.length) {
      items.push('données locales : ' + effacees.join(', ') +
        ' (séances, séries, séance en cours, file d’envoi)');
      avertir = true;
    }
    // ⚠️ ON LE DIT. Une base encore ouverte par un autre onglet n'est PAS
    // effacée, et laisser croire le contraire renverrait l'utilisateur sur le
    // même mur en pensant avoir tout nettoyé.
    if (restantes.length) {
      items.push('données locales NON effacées (' + restantes.join(', ') +
        ') : ferme les autres onglets de TrainBase et recharge cette page');
    }
  } catch (e) {
    items.push('données locales : effacement partiel (' +
      ((e && e.message) || 'erreur inconnue') + ')');
  }

  try {
    await self.registration.unregister();
    items.push('service worker désinscrit');
  } catch (e) {
    items.push('service worker : désinscription refusée (' +
      ((e && e.message) || 'erreur inconnue') + ')');
  }

  // Même en échec, on répond : une trappe qui lève laisserait l'utilisateur
  // devant la même erreur réseau que celle qu'il essaie de fuir.
  return enPage(PAGE_SORTIE(items, avertir));
}

// ── Installation ────────────────────────────────────────────────────────────
//
// Entrée par entrée, pas `addAll` : celui-ci est tout ou rien, et un seul
// fichier manqué sur un réseau capricieux laissait l'app SANS AUCUN cache.
// Et chaque entrée passe par `desempoisonner` — c'est là que la marque est
// retirée, une fois, plutôt qu'à chaque service.
// 17/12/2026 — UNE INSTALLATION RATÉE SE REPREND, ET UN FICHIER INCHANGÉ NE SE RETÉLÉCHARGE PAS.
//
// Sur un mauvais réseau, la coquille (~970 Ko compressés, 67 fichiers) est le plus gros transfert de l'app, une fois par déploiement,
// en concurrence avec les lectures Supabase. Deux gestes, aucun ne change ce qui est servi :
//   · `cache: 'no-cache'` au lieu de `'reload'` : le navigateur REVALIDE (ETag, Cloudflare Pages répond 304 pour un fichier inchangé)
//     au lieu de tout retélécharger. La réponse reste jugée par les mêmes gardes (`typeCoherent`, `utilisable` en fin d'installation).
//   · un cache ESTAMPÉ (`trainhub-v2-<10 hexadécimaux>`, empreinte du contenu de la coquille) qui contient déjà une entrée utilisable
//     pour ce chemin a, par construction, les mêmes octets : on la garde. Un cache non estampé (valeur de repli du dépôt : local,
//     bancs, tests) peut venir d'une autre version du même nom : on ne reprend RIEN, comme avant.
const CACHE_ESTAMPE = /^trainhub-v2-[0-9a-f]{10}$/;
function peutReprendre(nom) { return CACHE_ESTAMPE.test(String(nom)); }

// Un fichier d'une autre version se redemande un peu plus tard : la publication dure quelques secondes.
const ATTENTES_MS = [1000, 4000, 10000];
// ⚠️ LA GARDE NE DOIT JAMAIS BLOQUER LES MISES À JOUR POUR TOUJOURS. Si des fichiers n'ont AUCUNE marque depuis plus d'une heure, ce n'est
// plus une publication en cours : quelque chose les réécrit en chemin, et la version s'installe comme avant. Une marque DIFFÉRENTE prouve une
// autre version : elle n'est jamais tolérée. Le premier refus se note dans un
// cache à part, qui ne dépend pas du numéro de version (plusieurs versions par jour) et que la première installation réussie efface.
const CACHE_REFUS = 'coquille-refus';
const REFUS_MAX_MS = 60 * 60 * 1000;
async function refusTropAncien(maintenant) {
  try {
    const c = await caches.open(CACHE_REFUS);
    const vu = await c.match('/premier-refus');
    const depuis = vu ? Number(await vu.clone().text()) : NaN;
    if (depuis > 0 && depuis <= maintenant) return maintenant - depuis > REFUS_MAX_MS;
    await c.put('/premier-refus', new Response(String(maintenant), { status: 200 }));
  } catch (e) { /* sans mémoire, on refuse : l'essai suivant reposera la question */ }
  return false;
}

async function telecharger(url) {
  const reponse = await fetch(url, { cache: 'no-cache' });
  if (!reponse || !reponse.ok) throw new Error('réponse ' + (reponse && reponse.status));
  if (!typeCoherent(url, reponse)) throw new Error('type inattendu pour ' + url);
  return reponse;
}

async function mettreEnCache(cache, url, reprendre, o) {
  if (reprendre) {
    const deja = await cache.match(url);
    if (utilisable(deja, url)) return;
  }
  let reponse = await telecharger(url);
  for (let i = 0, avis; (avis = await concorde(url, reponse)) !== 'oui'; i++) {
    if (i >= o.attentes.length) {
      if (avis === 'sans' && await o.tolerer()) break;
      throw new Error('fichier d’une autre version : ' + url);
    }
    await new Promise((r) => setTimeout(r, o.attentes[i]));
    reponse = await telecharger(url);
  }
  await cache.put(url, await desempoisonner(reponse));
}

async function installer(reprendre, essai) {
  const o = Object.assign({ attentes: ATTENTES_MS, maintenant: Date.now() }, essai);
  let tolere = null;   // une seule question pour toute la coquille
  o.tolerer = () => (tolere = tolere || refusTropAncien(o.maintenant));
  const cache = await caches.open(CACHE_V2);
  const reprise = reprendre === undefined ? peutReprendre(CACHE_V2) : !!reprendre;
  const ranger = (urls) => Promise.all(urls.map((url) => mettreEnCache(cache, url, reprise, o).catch(() => null)));
  // LA PAGE EN DERNIER : tant qu'elle n'est pas là, tout vient du réseau ; elle ne se sert jamais avec des scripts encore absents.
  await ranger(SHELL.filter((u) => !estUnePage(u)));
  await ranger(SHELL.filter(estUnePage));
  // ÉCHEC FERMÉ : une coquille complète, ou rien. Chaque entrée de SHELL doit
  // être là ET utilisable (200, non redirigée, du bon type) : un cache qui en
  // manque une vaut un cache vide, en pire — il se croirait complet, et l'app
  // hors ligne plantait au premier script absent (page blanche). Une
  // installation qui lève est RETENTÉE, et l'ancien service worker, s'il y en a
  // un, reste en place avec son cache (scénario 9 du banc) : le seul coût d'un
  // réseau capricieux est de réessayer au prochain lancement — et, depuis le
  // 17/12, de ne reprendre que ce qui manque.
  // Relue par son NOM : « Réessayer » a pu effacer ce cache entre-temps, et la poignée d'un cache effacé se relit complète.
  const range = await caches.open(CACHE_V2);
  const presents = await Promise.all(SHELL.map((u) => range.match(u)));
  const manquantes = SHELL.filter((u, i) => !utilisable(presents[i], u));
  if (manquantes.length) {
    throw new Error('coquille incomplète ou invalide : ' + manquantes.slice(0, 3).join(', ') +
      (manquantes.length > 3 ? ' (+' + (manquantes.length - 3) + ')' : ''));
  }
  // La version est là, entière : le refus d'une publication en cours est oublié (sinon la prochaine croirait la garde en panne depuis longtemps).
  try { await caches.delete(CACHE_REFUS); } catch (e) { /* rien à oublier */ }
}

async function activer() {
  // Suppression des caches v2 périmés. Rien à purger côté v1 : il n'est plus
  // servi, donc son service worker ne peut plus rien intercepter.
  const quand = Date.now();
  const noms = await caches.keys();
  await Promise.all(noms.map((nom) => (nom === CACHE_V2 || nom === CACHE_PARTAGE ? null : caches.delete(nom))));
  await self.clients.claim();
  // Une page qui s'OUVRAIT à cet instant a pu recevoir ses premiers fichiers de l'ancienne version et les suivants de celle-ci : on lui dit
  // l'heure du passage, elle seule sait si ses scripts étaient tous arrivés (`secours.js`). Une page déjà ouverte ne bouge pas.
  if (!noms.some((nom) => nom !== CACHE_V2 && nom.startsWith('trainhub-v2-'))) return;
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  pages.forEach((p) => p.postMessage({ type: 'version', quand: quand }));
}

// Une coquille absente ou abîmée se REFAIT, en entier et vérifiée, derrière une réponse déjà servie par le réseau : « Réessayer » de l'écran de
// secours vide le cache des fichiers (`secours.js`), et l'app doit retrouver son hors-ligne sans attendre une publication. Une seule à la fois ;
// `waitUntil` la garde en vie sans retenir la page.
let refection = null;
// Une réfection refusée ne laisse pas une page devant une coquille à trous : sans page en cache, tout vient du réseau.
async function retirerLaPage() {
  const cache = await caches.open(CACHE_V2);
  await Promise.all(SHELL.filter(estUnePage).map((u) => cache.delete(u)));
}
function refaireLaCoquille(event) {
  if (refection) return refection;
  refection = installer().catch(retirerLaPage).catch(() => null).then(() => { refection = null; });
  try { if (event && event.waitUntil) event.waitUntil(refection); } catch (e) { /* l'événement est fini : la réfection vit sans lui */ }
  return refection;
}

const PAGES_PUBLIQUES = new Set(['/confidentialite', '/mentions-legales', '/sante', '/suppression-compte', '/confidentialite.html', '/mentions-legales.html', '/sante.html', '/suppression-compte.html']);

// ── Le gestionnaire de requêtes ─────────────────────────────────────────────
function repondre(event) {
  const req = event.request;
  const url = new URL(req.url);

  // Trappe déjà tirée : on ne répond plus, tout va au réseau. Le service worker
  // est en sursis jusqu'à la fermeture des pages qu'il contrôle, et pendant ce
  // sursis il ne doit plus rien remettre en cache.
  if (retire) return;

  // LA TRAPPE, EN PREMIER. Avant le filtre de méthode, avant tout : c'est le
  // seul chemin qui doit fonctionner quand plus rien ne fonctionne.
  if (url.origin === self.location.origin && url.pathname === CHEMIN_SORTIE) {
    event.respondWith(sortieConfirmee(req) ? seDesinstaller() : enPage(PAGE_CONFIRMATION()));
    return;
  }

  // Un fichier partagé depuis une autre app (menu « Partager » d'Android).
  if (url.origin === self.location.origin && url.pathname === CHEMIN_PARTAGE && req.method === 'POST') {
    event.respondWith(recevoirPartage(req, url));
    return;
  }

  // Jamais de cache sur les données : Supabase, Edge Functions, le pont du widget (`/api/`, 17/12/2026 : un lien retiré
  // restait lisible dans l'app), non-GET.
  if (url.hostname.includes('supabase.co') ||
      url.pathname.startsWith('/functions/v1/') ||
      url.pathname.startsWith('/api/') ||
      req.method !== 'GET') {
    return;
  }

  // La page de l'essai « Filmer » (23/12/2026) : de vrais fichiers, lourds (le modèle), que le cache du navigateur garde lui-même
  // (`_headers`). On ne répond pas : la coquille ne la remplace pas, et ses 23 Mo n'entrent pas dans le cache de l'app.
  if (url.pathname === '/filmer' || url.pathname.startsWith('/filmer/')) return;

  // Notre propre origine uniquement. Le scope étant devenu `/`, un filtre sur un
  // segment de chemin ne servirait plus à rien — il ne matcherait même plus.
  if (url.origin !== self.location.origin) return;

  // Les URL de vue (/semaine/…, /seance/…) ne sont pas des fichiers : le serveur
  // y répond par la coquille. On sert donc la coquille en cache — et surtout on
  // ne la met PAS en cache sous l'URL demandée, sinon chaque semaine visitée
  // créerait une entrée et une coquille périmée survivrait à une mise à jour.
  // Les pages PUBLIQUES (19/11/2026) sont de vrais fichiers, lisibles sans compte : on ne répond pas, le navigateur va au
  // réseau lui-même (aucune attente de notre part, donc rien qui puisse pendre). Sans ça, une app installée y verrait la coquille.
  if (req.mode === 'navigate' && PAGES_PUBLIQUES.has(url.pathname)) return;
  if (req.mode === 'navigate') {
    event.respondWith(servirCoquille(req, event));
    return;
  }

  event.respondWith(servirRessource(req, event));
}

// LE FICHIER PARTAGÉ (23/12/2026, js/fichier-recu.js) — rangé dans SON cache, qui survit aux mises à jour, puis l'app s'ouvre et l'import
// le lit. Aucune attente sans issue : passé le délai, on ouvre l'app quand même ; elle dit que le fichier n'est pas arrivé.
const CHEMIN_PARTAGE = '/partage', CACHE_PARTAGE = 'trainhub-partage', CLE_PARTAGE = '/partage/fichier', DELAI_PARTAGE = 8000;
async function rangerPartage(req) {
  // Le partage d'Android n'annonce aucun site ; une page web qui poste ici s'annonce. Celle qui se cache n'écrase rien (une clé par fichier),
  // et l'aperçu dit d'où vient le fichier : rien ne s'enregistre sans la personne.
  const origine = req.headers.get('origin') || '';
  if (/^https?:/.test(origine) && origine !== self.location.origin) return;
  const recu = await req.formData(), fichier = recu.get('fichier'), texte = fichier ? null : recu.get('texte');
  if (!fichier && !texte) return;
  const cache = await caches.open(CACHE_PARTAGE), le = Date.now();
  await cache.put(CLE_PARTAGE + '/' + le, new Response(fichier || texte, { headers: { 'x-recu-le': String(le), 'x-genre': fichier ? 'fichier' : 'texte' } }));
}
async function recevoirPartage(req, url) {
  await Promise.race([rangerPartage(req).catch(() => null), new Promise((fin) => setTimeout(fin, DELAI_PARTAGE))]);
  const enveloppe = /^\d{1,3}$/.exec(url.searchParams.get('enveloppe') || '');
  return Response.redirect(new URL('/?lancer=partage' + (enveloppe ? '&enveloppe=' + enveloppe[0] : ''), self.location.origin).href, 303);
}

async function servirCoquille(req, event) {
  const cache = await caches.open(CACHE_V2);
  const coquille = await cache.match('./index.html');
  if (utilisable(coquille)) return coquille;

  // LE RÉSEAU EST LA PORTE DE SORTIE. Une entrée absente, vide ou invalide
  // n'enferme personne : le hors-ligne est un repli, jamais un mode par défaut.
  // C'est ce chemin qui manquait — le chantier 18 servait l'entrée sans la
  // regarder, et ne tentait le réseau que si elle était absente.
  try {
    const reponse = await fetch(req);
    refaireLaCoquille(event);
    if (reponse) return reponse;
  } catch (e) { /* réseau muet : on tombe sur l'erreur explicite ci-dessous */ }
  return Response.error();
}

// ⚠️ 117 (audit du 16/10, 06 #8) — UN CACHE, UNE VERSION. La mise à jour en arrière-plan écrivait chaque fichier
// servi, tel que le serveur le rend AUJOURD'HUI, dans le cache de la version EN PLACE. Après un déploiement, la
// première ouverture servait l'ancienne coquille et versait les nouveaux scripts dans l'ancien cache ; si
// l'installation de la nouvelle version échouait ensuite (un indispensable manqué, un réseau capricieux), l'ancienne
// restait en place avec un cache MÉLANGÉ — l'ancien `index.html` et de nouveaux `js/*.js` —, et hors ligne l'app
// pouvait ne plus démarrer. Les fichiers de la coquille (`SHELL`) ne se mettent donc JAMAIS à jour par la bande :
// une nouvelle version n'arrive que par install/activate, dans SON cache. Ce qui n'est pas dans la coquille garde
// la revalidation en arrière-plan.
const CHEMINS_COQUILLE = new Set(SHELL.map((p) => p.replace(/^\./, '')));
function estDeLaCoquille(url) {
  try { return CHEMINS_COQUILLE.has(new URL(url).pathname); } catch (e) { return false; }
}

// Hors de la coquille aussi (bilans, 3D), un script ou un style d'une AUTRE version n'est jamais gardé : ni celui d'avant pendant une
// publication, ni celui d'après pendant que cette version sert encore. La page le reçoit, le prochain appel le redemande.
async function garder(cache, req, reponse) {
  if (await concorde('.' + new URL(req.url).pathname, reponse) === 'autre') return;
  await cache.put(req, await desempoisonner(reponse));
}
// LE RÉSEAU, PAS LA COPIE DU NAVIGATEUR (25/12/2026). Sur trainbase.dev, Cloudflare dit au navigateur de garder un fichier quatre heures : après une mise en
// ligne, il rendait le fichier d'AVANT sans rien demander, et le film se jouait dans l'ancienne version avec la nouvelle app. `no-cache` demande toujours si le
// fichier a changé (une réponse vide s'il est pareil) ; la copie qui sert hors ligne est la nôtre.
function auReseau(req) { return fetch(req, { cache: 'no-cache' }); }
async function servirRessource(req, event) {
  const cache = await caches.open(CACHE_V2);
  const enCache = await cache.match(req);
  if (utilisable(enCache, req.url)) {
    // Volontairement PAS attendu : une mise à jour en arrière-plan ne doit
    // jamais retarder une réponse qu'on a déjà. Et elle désempoisonne, pour que
    // le cache ne se repollue pas par la bande. Jamais pour la coquille (117).
    if (!estDeLaCoquille(req.url)) {
      auReseau(req)
        .then((r) => (r && r.status === 200 ? garder(cache, req, r) : null))
        .catch(() => {});
    }
    return enCache;
  }
  // Absent ou invalide : réseau. On garde une copie propre, on rend l'originale
  // — une réponse redirigée est parfaitement valide pour une sous-ressource,
  // dont le mode de redirection est `follow`.
  // Un fichier de la coquille n'entre dans le cache que par l'installation, vérifié (117, puis 23/12) : ici on le sert, sans le garder.
  const reponse = await auReseau(req);
  if (estDeLaCoquille(req.url)) { refaireLaCoquille(event); return reponse; }
  if (reponse && reponse.status === 200) {
    garder(cache, req, reponse.clone()).catch(() => {});
  }
  return reponse;
}


// ── Notifications web du social (23/12/2026) ────────────────────────────────────────────────────────────────────────────
// Deux fonctions PURES, testables sans navigateur, puis deux écouteurs (plus bas) qui ne touchent PAS à `fetch`.
// Le pont (`functions/api/push.js`) envoie { titre, corps, tag, url } ; ce qui arrive est borné et jamais cru sur parole :
// une adresse hors de l'app (`//autre.site`, `https://…`) ne s'ouvre pas, elle retombe sur l'accueil.
function estUnRepos(n) { return !!n && (n.tag === 'repos' || n.tag === 'repos-muet'); }
// La série à faire, sur l'écran verrouillé : son toucher ramène l'app devant, comme le repos ; l'effacer ne fait rien.
function estUneSerie(n) { return !!n && n.tag === 'serie'; }
function lireLaNotification(texte) {
  var d = {};
  try { d = JSON.parse(String(texte || '')) || {}; } catch (e) { d = {}; }
  var coupe = function (v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; };
  var url = coupe(d.url, 200);
  return {
    titre: coupe(d.titre, 60) || 'TrainBase',
    corps: coupe(d.corps, 200),
    tag: coupe(d.tag, 40) || 'trainbase',
    url: /^\/(?!\/)/.test(url) ? url : '/'
  };
}

// Les écouteurs ne s'enregistrent que dans un vrai service worker. Ailleurs —
// banc de test sous Node ou jsdom — le fichier se charge pour exposer ses
// fonctions pures, sans rien intercepter. `caches` n'existe que dans un
// contexte de service worker ou de page.
if (typeof self !== 'undefined' && typeof caches !== 'undefined' &&
    typeof self.addEventListener === 'function') {
  self.addEventListener('install', (event) => {
    // Le socle est en cours d'amorçage : on veut toujours la version fraîche,
    // sans étape « mise à jour disponible ».
    self.skipWaiting();
    event.waitUntil(installer());
  });
  self.addEventListener('activate', (event) => { event.waitUntil(activer()); });
  self.addEventListener('fetch', repondre);
  // Le repos sur l'écran verrouillé (`js/repos-natif.js`) : le geste fait sur la notification revient à la page, qui seule le comprend.
  // Le toucher (sans action) ramène l'app devant, sans jamais changer d'écran.
  const direALaPage = (geste) => self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
    const miennes = fenetres.filter((f) => f.url && new URL(f.url).origin === self.location.origin);
    if (geste) { miennes.forEach((f) => f.postMessage({ type: 'repos', geste: geste })); return null; }
    return miennes.length && 'focus' in miennes[0] ? miennes[0].focus() : self.clients.openWindow('/');
  });
  self.addEventListener('notificationclose', (event) => {
    if (estUnRepos(event.notification)) event.waitUntil(direALaPage('passer'));
  });
  // Une notification du social : affichée telle que le serveur l'a dite (`tag` : une par type, la suivante remplace la précédente).
  // Aucun `await` hors de `waitUntil`, rien ne touche au cache ni à `fetch`.
  self.addEventListener('push', (event) => {
    const n = lireLaNotification(event.data ? event.data.text() : '');
    event.waitUntil(self.registration.showNotification(n.titre, {
      body: n.corps, tag: n.tag, renotify: true, icon: '/icons/icon-192.png', badge: '/icons/badge-96.png', data: { url: n.url }
    }));
  });
  // Une fenêtre ouverte change d'écran ELLE-MÊME (`app.js`, `ouvrirDepuisUneNotification`) : la recharger couperait la montre et le repos en
  // cours. Sans réponse d'elle (page pas encore prête, ancienne version), on la recharge à la bonne adresse.
  const REPONSE_MS = 1500;
  const demanderALaPage = (fenetre, url) => new Promise((fin) => {
    const canal = new MessageChannel(), delai = setTimeout(() => fin(false), REPONSE_MS);
    canal.port1.onmessage = () => { clearTimeout(delai); fin(true); };
    fenetre.postMessage({ type: 'ouvrir', url: url }, [canal.port2]);
  });
  // Le toucher : une fenêtre déjà ouverte de l'app est ramenée devant et envoyée à l'écran ; sinon on en ouvre une.
  self.addEventListener('notificationclick', (event) => {
    if (estUnRepos(event.notification)) { event.waitUntil(direALaPage(event.action)); return; }
    if (estUneSerie(event.notification)) { event.waitUntil(direALaPage(null)); return; }
    event.notification.close();
    const url = lireLaNotification(JSON.stringify({ url: event.notification.data && event.notification.data.url })).url;
    event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
      for (const f of fenetres) {
        if (f.url && new URL(f.url).origin === self.location.origin && 'focus' in f) {
          return f.focus().then((c) => demanderALaPage(c || f, url).then((faite) => (!faite && c && 'navigate' in c ? c.navigate(url) : null)));
        }
      }
      return self.clients.openWindow(url);
    }));
  });
}

// Export pour le banc. `installer`, `servirCoquille` et `servirRessource` lisent
// `caches` et `fetch` dans la portée globale, au moment de l'appel : le banc leur
// donne un cache de PAPIER et un réseau de papier, et les fait jouer sans
// navigateur. Sans ça, la garde d'installation et « le réseau est la porte de
// sortie » ne seraient couverts qu'au banc navigateur, donc jamais en CI.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CACHE_V2: CACHE_V2, CHEMIN_SORTIE: CHEMIN_SORTIE, SHELL: SHELL,
    INDISPENSABLES: INDISPENSABLES, typeCoherent: typeCoherent,
    utilisable: utilisable, desempoisonner: desempoisonner, PAGE_SORTIE: PAGE_SORTIE, estDeLaCoquille: estDeLaCoquille,
    installer: installer, concorde: concorde, refaireLaCoquille: refaireLaCoquille, activer: activer, CACHE_REFUS: CACHE_REFUS, REFUS_MAX_MS: REFUS_MAX_MS, peutReprendre: peutReprendre, servirCoquille: servirCoquille, servirRessource: servirRessource,
    // La trappe est testable en CI : elle ne lit que `caches`, `indexedDB` et
    // `self.registration` dans la portée globale — tous trois remplaçables par
    // du papier. C'est la seule façon de PROUVER qu'elle rend toujours la main,
    // y compris quand `deleteDatabase` reste bloquée pour toujours.
    seDesinstaller: seDesinstaller, supprimerBase: supprimerBase,
    repondre: repondre, PAGES_PUBLIQUES: PAGES_PUBLIQUES, lireLaNotification: lireLaNotification, estUnRepos: estUnRepos, estUneSerie: estUneSerie,
    recevoirPartage: recevoirPartage, activer: activer, CACHE_PARTAGE: CACHE_PARTAGE, CLE_PARTAGE: CLE_PARTAGE,
    DELAI_IDB: DELAI_IDB, BASES_DE_LA_TRAPPE: BASES_DE_LA_TRAPPE,
    PAGE_CONFIRMATION: PAGE_CONFIRMATION, sortieConfirmee: sortieConfirmee
  };
}
