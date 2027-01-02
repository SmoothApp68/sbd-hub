// v2/js/donnees.js — accès Supabase.
//
// LECTURE pour tout le corpus importé, et ÉCRITURE pour les routines seulement
// (section en bas de fichier). Le corpus reste intouchable : ce module n'écrit
// jamais dans `sessions` ni dans `sets`. En particulier il n'écrit jamais
// `validee_a` : cette colonne est NULL sur les 28 103 séries importées. Elle est
// en revanche LUE, parce qu'elle dit à elle seule si la chronologie existe pour
// une série (ECRAN-SAISIE-V1 §7.3).
//
// Aucune requête ne filtre sur `user_id`. C'est délibéré : le cloisonnement est
// le travail du RLS, et filtrer côté client masquerait un RLS défaillant au lieu
// de le révéler.
//
// PAGINATION PAR CURSEUR DE CLÉ — PostgREST plafonne une réponse à 1 000
// lignes, et `.range()` s'appuie sur OFFSET. Or OFFSET ne veut RIEN DIRE sans
// ordre total : mesuré en base, les 28 103 séries ne portent que 6 valeurs
// distinctes de `created_at`, dont un groupe de 16 704 ex æquo. Trier là-dessus
// n'ordonne rien, chaque tranche tire 1 000 lignes arbitraires — 3 tranches
// rendaient 1 721 lignes distinctes sur 3 000 demandées, et une pagination
// complète 20 100 séries sur 28 103. 8 003 séries jamais reçues, sur 310
// séances, et le curseur avançait quand même : « Rafraîchir » ne les ramenait
// jamais.
//
// On pagine donc sur une CLÉ UNIQUE — `id` pour sessions et sets, `slug` pour
// exercises, toutes clés primaires — avec `clé > dernière vue`. L'ordre devient
// total, donc la pagination déterministe ; et on évite au passage un OFFSET
// 28 000 qui fait retrier la table à chaque tranche.

(function (racine) {
  'use strict';

  var PAGE = 1000;

  // Borne dure du nombre de tranches. 200 tranches = 200 000 lignes, sept fois
  // le volume actuel. Un serveur qui ignorerait le filtre de curseur ferait
  // tourner la boucle sans fin : une app figée est pire qu'une app incomplète,
  // et le compte de contrôle dira ce qui manque.
  var MAX_TRANCHES = 200;

  function client() { return racine.THClient.obtenir(); }

  // Enchaîne les tranches jusqu'à ce que le serveur en rende moins qu'une page.
  // `tranche(derniereCle, taille)` rend une promesse { data, error }.
  // `surPage(n)` (facultatif) : le nombre de lignes déjà arrivées, à chaque page (la barre de la première lecture).
  async function paginerParCle(tranche, cle, surPage) {
    var tout = [];
    var dernier = null;
    for (var tours = 0; tours < MAX_TRANCHES; tours++) {
      var r = await tranche(dernier, PAGE);
      if (r.error) throw r.error;
      var lot = r.data || [];
      tout = tout.concat(lot);
      if (surPage) surPage(tout.length);
      if (lot.length < PAGE) return tout;

      var suivant = lot[lot.length - 1][cle];
      // Le curseur n'avance pas : la clé n'est pas celle qu'on croit. On rend ce
      // qu'on a plutôt que de boucler sans fin — le compte de contrôle dira que
      // c'est incomplet, ce qui vaut mieux qu'une app figée ou muette.
      if (suivant === null || suivant === undefined || suivant === dernier) return tout;
      dernier = suivant;
    }
    return tout;
  }

  // Fabrique une tranche à partir d'un constructeur de requête et d'une clé.
  function trancheur(construire, cle) {
    return function (dernier, taille) {
      var q = construire();
      if (dernier !== null && dernier !== undefined) q = q.gt(cle, dernier);
      return q.order(cle, { ascending: true }).limit(taille);
    };
  }

  // Ce que le serveur ANNONCE, sans rapatrier une seule ligne. C'est l'autre
  // moitié du compte de contrôle : sans lui, on ne sait pas ce qui manque.
  // 73 — la table est NOMMÉE à l'appel (`compterSeances`…), jamais passée en variable : la carte des écritures
  // (v2-architecture) exige un nom de table littéral à chaque `.from(`.
  async function compter(requete) {
    var r = await requete().select('*', { count: 'exact', head: true });
    if (r.error) throw r.error;
    return typeof r.count === 'number' ? r.count : null;
  }

  // ⚠️ LES LISTES NE SONT PLUS RECOPIÉES ICI (chantier 34).
  //
  // Elles l'étaient, et elles étaient plus COURTES que ce que `seance.js`
  // écrit : `user_id`, `ressenti` et `repos_s` partaient en base et n'en
  // revenaient jamais. Une correction de séance les réécrivait alors à null —
  // et `user_id` étant NOT NULL, la requête partait en 23502, code que la file
  // classe DÉFINITIF : toute la file se bloquait derrière.
  //
  // Elles se CONSTRUISENT donc depuis `THSeance`, seul endroit qui sait ce qui
  // s'écrit. La liste lue est un sur-ensemble de la liste écrite par
  // construction ; l'écart n'est plus une chose à surveiller, c'en est une
  // qu'on ne peut plus créer.
  //
  // ⚠️ ACCÈS PARESSEUX, PAS AU CHARGEMENT. `donnees.js` est chargé AVANT
  // `seance.js` (index.html, lignes 229 et 236) : `THSeance` n'existe pas
  // encore quand ce fichier s'évalue. Toutes les fonctions ci-dessous, elles,
  // s'appellent bien après le démarrage.
  function S() { return racine.THSeance; }
  function colonnesSeance() {
    return S().COLONNES_SESSION.concat(S().COLONNES_SESSION_EN_PLUS).join(', ');
  }
  function colonnesSerie() {
    return S().COLONNES_SET.concat(S().COLONNES_SET_EN_PLUS).filter(function (c) { return !SERIES.absentes[c]; }).join(', ');
  }

  // ══ LES COLONNES FACULTATIVES, UN SEUL FILET (câblage P3, 12/12/2026) ══════════════════════════════════════════════════════════════════
  // Quatre tables avaient chacune leur copie du même filet (séries 268, routine_exercises 250, blocs 267, profil 104), et les copies avaient déjà
  // divergé (`PGRST200` et `hint` lus par une seule). UNE fabrique : une colonne nommée dans une requête alors que la base ne l'a pas encore
  // (migration pas lancée) fait échouer la lecture ENTIÈRE (`42703`) ou l'écriture ENTIÈRE (`PGRST204` ; `PGRST200` quand la colonne est lue
  // dans une relation). Si le message, le détail ou l'indice nomme une colonne de la liste, elle quitte la lecture ET l'écriture POUR LA SESSION et
  // la même requête repart une fois sans elle (la boucle finit : chaque colonne ne sort qu'une fois). Une colonne obligatoire n'entre JAMAIS dans une liste.
  //   absente(err) → la colonne que l'erreur dit absente, ou null (toute autre erreur reste une erreur) ; marquer(c) l'écarte ;
  //   colonnes() → celles qui restent ; sans(ligne) → la ligne sans les écartées ; avec(faire) → rejoue `faire` tant qu'une colonne sort.
  var CODES_COLONNE_ABSENTE = ['42703', 'PGRST204', 'PGRST200'];
  // `liste` : un tableau, ou une fonction qui le rend (la liste de la guilde vit dans `THSocial`, chargé après ce module).
  function facultatives(source) {
    var absentes = {};
    function liste() { return typeof source === 'function' ? source() : source; }
    function absente(err) {
      if (!err || CODES_COLONNE_ABSENTE.indexOf(err.code) < 0) return null;
      var txt = String(err.message || '') + ' ' + String(err.details || '') + ' ' + String(err.hint || '');
      var l = liste();
      for (var i = 0; i < l.length; i++) if (!absentes[l[i]] && txt.indexOf(l[i]) >= 0) return l[i];
      return null;
    }
    return {
      liste: liste, absentes: absentes, absente: absente,
      marquer: function (c) { absentes[c] = true; },
      colonnes: function () { return liste().filter(function (c) { return !absentes[c]; }); },
      sans: function (ligne) {
        var out = {};
        Object.keys(ligne || {}).forEach(function (c) { if (!absentes[c]) out[c] = ligne[c]; });
        return out;
      },
      avec: async function (faire) {
        for (;;) {
          try { return await faire(); }
          catch (e) {
            var c = absente(e);
            if (!c) throw e;
            absentes[c] = true;
          }
        }
      }
    };
  }

  // ⚠️ 268 (B, v2_140) — UNE COLONNE DE `sets` FACULTATIVE NE CASSE JAMAIS LA LECTURE NI LA FILE (le même défaut que #418, 104, pour les
  // séries). La pente moyenne du tapis (`pente_pct`) existe dans le code avant d'exister en base : nommée dans un `select`, elle fait échouer
  // la lecture ENTIÈRE (`42703`) ; nommée dans un `upsert`, l'écriture ENTIÈRE (`PGRST204`) — et la file la rejouerait sans fin. Si la base dit
  // qu'elle n'existe pas, elle quitte la lecture et l'écriture POUR LA SESSION, et la même requête repart une fois sans elle. La valeur
  // reste sur l'appareil (la séance locale la garde) et part avec la prochaine écriture, la migration lancée. Une colonne obligatoire n'entre
  // JAMAIS ici.
  // 21/11/2026 (I253) — `serie_de_mesure` (la marque de la série de mesure, MOTEUR §9.32) aussi : absente, la série de mesure se tait (pas de
  // mesure, jamais une mesure fausse), la marque reste sur l'appareil.
  var COLONNES_SERIE_FACULTATIVES = ['pente_pct', 'sans_coach', 'serie_de_mesure', 'autre_machine'];
  var SERIES = facultatives(COLONNES_SERIE_FACULTATIVES);

  // Rafraîchissement COMPLET : 545 Ko, et `sessions` n'a aucune colonne de
  // modification. C'est le seul moyen de voir un titre changé ou une séance
  // supprimée.
  //
  // ⚠️ PAS DE FILTRE SUR `statut` ICI, ET C'EST DÉLIBÉRÉ.
  //
  // Le premier jet du chantier 23 filtrait `statut = 'terminee'` au serveur,
  // pour « ne pas transporter ce qui sera jeté ». C'était faux, et de peu :
  // cette liste ne sert pas qu'à l'affichage. Elle sert AUSSI à répondre à
  // « quelles séances EXISTENT ? » — c'est elle qui autorise
  // `purgerSeriesOrphelines` à effacer les séries d'une séance supprimée, et
  // c'est `compterSeances` qui atteste qu'elle est complète.
  //
  // Filtrée, elle répondait « quelles séances sont TERMINÉES ? » à une question
  // qui n'était pas celle-là. Conséquence, pendant toute la durée d'une séance :
  // ses séries montées étaient purgées du cache alors que `compterSeries` les
  // comptait encore côté serveur, donc `decisionDeCommit` refusait d'avancer le
  // curseur, donc « N séries manquantes » s'affichait et 15 Mo se
  // retéléchargeaient à chaque synchronisation. Pendant qu'on s'entraîne.
  //
  // Le filtre d'affichage vit donc à UN seul endroit — `rangerSeances`
  // (app.js), là où la liste du serveur devient le corpus qu'on lit et ce qu'on
  // écrit au cache. Une ligne de plus transportée par séance ouverte est un
  // prix nul ; la cohérence entre la purge et son compte ne l'est pas.
  function toutesLesSeances() {
    return paginerParCle(trancheur(function () {
      return client().from('sessions').select(colonnesSeance());
    }, 'id'), 'id');
  }

  function compterSeances() { return compter(function () { return client().from('sessions'); }); }
  function compterSeries() { return compter(function () { return client().from('sets'); }); }

  // Pesées : 116 lignes en tout, une page, aucun incrémental à inventer. On
  // rafraîchit en entier comme le catalogue — et comme `sessions`, c'est le
  // seul moyen de voir une pesée corrigée ou supprimée.
  //
  // Colonnes relevées AU SCHÉMA (information_schema.columns), pas supposées :
  // id uuid · user_id uuid · date date · poids_kg numeric · source text ·
  // created_at timestamptz · masse_grasse_pct numeric. On n'en lit que quatre —
  // `masse_grasse_pct` existe et n'a pas encore d'écran, `user_id` ne se filtre
  // pas côté client (c'est le travail du RLS).
  function toutesLesPesees() {
    return paginerParCle(trancheur(function () {
      return client().from('body_weight_log').select('id, date, poids_kg, source, masse_grasse_pct');
    }, 'id'), 'id');
  }

  // INCRÉMENTAL : 15 Mo, qu'on ne retélécharge pas. Une ligne neuve porte
  // `created_at`, une ligne retouchée porte `modifie_a` — il faut les deux.
  function seriesDepuis(curseur, surPage) {
    return SERIES.avec(function () {
      return paginerParCle(trancheur(function () {
        var q = client().from('sets').select(colonnesSerie());
        // Le filtre incrémental et le curseur de clé se combinent : PostgREST
        // conjugue les filtres de premier niveau — (neuve OU retouchée) ET id > x.
        if (curseur) q = q.or('created_at.gt.' + curseur + ',modifie_a.gt.' + curseur);
        return q;
      }, 'id'), 'id', surPage);
    });
  }

  // 117 (audit du 16/10, 06 #1) — LES SEULS IDENTIFIANTS des séries de quelques séances (`id`, `session_id`), pour
  // rapprocher le cache du serveur quand une série a été effacée ailleurs (`Sync.rapprocherSeries`). Deux colonnes,
  // un lot de séances : quelques dizaines de kilo-octets, jamais les 15 Mo du corpus.
  function seriesDesSeances(idsSeances) {
    var ids = (idsSeances || []).filter(Boolean);
    if (!ids.length) return Promise.resolve([]);
    return paginerParCle(trancheur(function () {
      return client().from('sets').select('id, session_id').in('session_id', ids);
    }, 'id'), 'id');
  }

  // 21/11/2026 (synchro-filet) — LES SEULES SÉRIES QUI MANQUENT au cache, par identifiant, par paquets de 100 (une URL
  // d'identifiants ne grandit pas sans fin). Toutes les colonnes, comme `seriesDepuis` : ce sont des séries entières.
  async function seriesParIds(ids) {
    var tous = (ids || []).filter(Boolean), out = [];
    for (var i = 0; i < tous.length; i += 100) {
      var paquet = tous.slice(i, i + 100);
      var lignes = await SERIES.avec(async function () {
        var r = await client().from('sets').select(colonnesSerie()).in('id', paquet);
        if (r.error) throw r.error;
        return r.data || [];
      });
      out = out.concat(lignes);
    }
    return out;
  }

  // ⚠️ 118 (audit du 16/10, 03 #3) — LES SÉANCES D'UN IMPORT DÉJÀ EN BASE, lues juste avant de les écrire : par
  // l'identifiant tiré du nom (`import|<personne>|<source_ref>`, celui qu'on s'apprête à écrire) et par la référence
  // d'import (`source_ref` : une séance importée autrement, l'import d'août, n'a pas cet identifiant). L'anti-doublon
  // de l'aperçu ne voit que le cache de l'appareil : un cache incomplet laissait réécrire — séance ET séries — une
  // séance déjà importée, et peut-être corrigée. Deux colonnes, un paquet de séances (25 au plus).
  async function seancesDejaEnBase(ids, refs) {
    var a = (ids || []).filter(Boolean), b = (refs || []).filter(Boolean), out = [];
    if (a.length) {
      var r = await client().from('sessions').select('id, source_ref').in('id', a);
      if (r.error) throw r.error;
      out = out.concat(r.data || []);
    }
    if (b.length) {
      var r2 = await client().from('sessions').select('id, source_ref').in('source_ref', b);
      if (r2.error) throw r2.error;
      out = out.concat(r2.data || []);
    }
    return out;
  }

  // Catalogue partagé, 237 lignes. `mesure` et `charge` reconnaissent une sortie
  // (THModele.estExerciceSortie) ; les deux tableaux de muscles portent le
  // volume hebdomadaire, pondéré 1 en primaire et 0,5 en secondaire.
  //
  // ⚠️ `equipement` DEPUIS 48b-3, et sans elle le moteur se tait. Elle porte le
  // matériel de l'exercice — barre, haltere, poulie, machine, machine_smith,
  // elastique, kettlebell, disque, aucun — et c'est d'elle que vient le repli
  // du MOTEUR §10.2, quand l'historique ne donne pas le pas de la salle.
  // PostgREST ne renvoie QUE ce qu'on nomme : omise, elle vaudrait `undefined`
  // sur les 237 exercices et le repli ne parlerait jamais, sans une erreur.
  //
  // ⚠️ `mouvement` DEPUIS 49-U20 (MOTEUR §13.6, migration `v2_053`) : les
  // frères d'un exercice. Omise, aucun frère, en silence — le même piège. Un
  // catalogue déjà en cache sans elle est réécrit en entier à la prochaine
  // synchronisation (`remplacerTout`) : rien à migrer.
  //
  // ⚠️ `parent` DEPUIS 50-1 (MOTEUR §9.17) : la version lestée d'un exercice
  // libre est l'exercice dont `parent` EST lui (`THModele.lesteDe`, la seule
  // lecture de la colonne). Omise, `parent` vaudrait `undefined` sur les 237
  // exercices et la carte du lest ne trouverait jamais sa version lestée — sans
  // une erreur : le même piège que `equipement` et `mouvement`.
  //
  // ⚠️ `muscles_stabilisateurs` DEPUIS 65 (v2_069, REGLE-VOLUME §1 bis) : les
  // muscles qui tiennent la position, comptés ¼ au jeu et à l'affichage des abdominaux, 0 au volume.
  // Omise, les 176 stabilisateurs disparaîtraient du volume, du jeu et du compte
  // des polyarticulaires — sans une erreur. Une ligne sans la colonne (cache
  // d'avant v2_069, faux serveur du banc) se lit vide ; le catalogue en cache
  // est réécrit en entier à la synchronisation suivante (`remplacerTout`).
  // ⚠️ `habilete` DEPUIS 66C (v2_071, QUESTIONNAIRE §5 quater.3) — MÊME PIÈGE : omise, elle vaudrait `undefined`, et
  // le générateur ne saurait plus qu'un muscle-up ne s'ajoute jamais. Une ligne sans la colonne (cache d'avant v2_071,
  // faux serveur) se lit `false` : le générateur lit `!fiche.habilete`.
  // ⚠️ `schema_mouvement` DEPUIS 67A (v2_074, MOTEUR §13.6 bis) — MÊME PIÈGE : omise, elle vaudrait `undefined`, et
  // « Même famille » disparaîtrait de « Remplacer » sans une erreur. Une ligne sans la colonne (cache d'avant v2_074,
  // faux serveur) se lit sans famille : `Modele.cousinsDe` rend `[]`.
  // ⚠️ `nature`, `description`, `actif` DEPUIS 125 (v2_096, v2_097, ECRAN-SAISIE §7 quater.5) — MÊME PIÈGE : omises,
  // elles vaudraient `undefined` sur tout le catalogue, sans une erreur. `description` nourrit l'onglet « Comment
  // faire » (absente : pas d'onglet). `nature` (force, habilete, mobilite, cardio) est gardée sur la fiche, lue par
  // aucun écran ni aucune règle encore. ⚠️ COLLISION DE NOM : `nature` existe déjà sur des objets qui NE SONT PAS des
  // fiches du catalogue — le gabarit de saisie (`Modele.gabaritDe` : `aide` / `lest`), le pas de salle
  // (`pas.nature === 'exact'`), les citations du coach (`q.nature`, I26). Aucun de ces chemins ne reçoit une fiche.
  // ⚠️ `actif` : UN EXERCICE DÉSACTIVÉ N'ENTRE PAS DANS LE CATALOGUE DE L'APPAREIL, et le filtre vit ICI, seulement
  // ici : c'est le seul passage de tout le catalogue, et le faux serveur des bancs ne filtre pas. `actif === false`
  // seulement : une ligne SANS la colonne (cache d'avant, faux serveur) est gardée. Sûr parce qu'on ne désactive
  // jamais un exercice déjà utilisé (§7 quater.5).
  // ⚠️ `hors_salle` DEPUIS 126 (v2_098, ECRAN-SAISIE §7 quindecies.11) — MÊME PIÈGE : omise, elle vaudrait `undefined`
  // sur tout le catalogue, et la recherche mettrait la natation au rang de la musculation, sans une erreur. Une ligne
  // SANS la colonne (cache d'avant v2_098, faux serveur) se lit `false` : la recherche lit `e.hors_salle` comme un
  // booléen. Le catalogue en cache est réécrit en entier à la synchronisation suivante (`remplacerTout`).
  //
  // ⚠️ `echelle` ET `echelle_rang` DEPUIS 127 (v2_099, MOTEUR §9.17 bis), `barre_charge_fixe` DEPUIS 128 (v2_099,
  // MOTEUR §10 bis) — MÊME PIÈGE : omises, elles vaudraient `undefined` sur tout le catalogue, sans une erreur ; la
  // page d'exercice perdrait « Ton échelle » et un curl EZ ne saurait plus qu'il se fait avec une barre de la salle.
  // Lues par une seconde lecture en 127-128, le temps que v2_099 soit lancée (nommer une colonne que la base n'a pas
  // fait refuser TOUTE la requête, `42703` : le piège vu en #457) ; elles rejoignent ce `select` en 129, v2_099 lancée.
  // `echelle_voie` (v2_183, 23/12/2026) : la colonne d'une marche (tirer, pousser) ; `null` se lit comme absente (`Modele.voieDe`). La migration passe avant la fusion.
  // Le résultat pour l'app n'a pas changé (`sansColonnesVides`) : l'échelle n'est posée que sur un exercice d'une
  // échelle (une clé ET un rang), `barre_charge_fixe` que si c'est un booléen — une colonne vide (`null`) reste
  // ABSENTE de la fiche (`undefined`), comme une ligne sans la colonne (cache d'avant v2_099, faux serveur), et les
  // replis d'avant restent : pas d'échelle, l'ancienne règle de Ma salle (`Profil.salleDeLExercice`).
  function tousLesExercices() {
    return paginerParCle(trancheur(function () {
      return client().from('exercises')
        .select('slug, nom, mesure, charge, parent, equipement, muscles_primaires, muscles_secondaires, ' +
                'muscles_stabilisateurs, mouvement, habilete, schema_mouvement, nature, description, actif, hors_salle, ' +
                'echelle, echelle_rang, echelle_seuil_s, echelle_voie, barre_charge_fixe, champs_series, type_elastique, accent_allonge, coef_pdc, proprietaire, ressemble_a, unilateral, famille');
    }, 'slug'), 'slug').then(function (lignes) {
      // ⚠️ `champs_series` DEPUIS 131 (v2_101, ECRAN §3 ter.5) — DANS LE `select` PRINCIPAL : la migration passe
      // avant la fusion (décision du prompt 131). Un tableau, `[]` par défaut : une ligne sans la colonne (cache
      // d'avant, faux serveur) ou à `null` n'a aucun champ en plus.
      // ⚠️ `type_elastique` DEPUIS 132 (v2_102, MOTEUR §10 ter) — DANS LE `select` PRINCIPAL, comme `champs_series`
      // (décision du prompt 132 : la migration passe avant la fusion). `grand` (ma_salle.elastiques) ou `mini`
      // (ma_salle.mini_bandes) ; toute autre valeur, ou une ligne sans la colonne (cache d'avant, faux serveur), se lit
      // `null` : l'exercice n'a pas de liste, rien ne change.
      return lignes.filter(function (e) { return !e || e.actif !== false; }).map(sansColonnesVides).map(function (e) {
        if (!e) return e;
        var x = !Array.isArray(e.champs_series) ? Object.assign({}, e, { champs_series: [] }) : e;
        // 196 (v2_126) — « le muscle travaille étiré » : un booléen, `false` pour une ligne sans la colonne (cache d'avant, faux serveur).
        if (x.accent_allonge !== true && x.accent_allonge !== false) x = Object.assign(x === e ? Object.assign({}, e) : x, { accent_allonge: false });
        // 16/12/2026 (v2 `exercises.unilateral`) — un booléen, `false` pour une ligne sans la colonne (cache d'avant, faux serveur) ou à `null`.
        if (x.unilateral !== true && x.unilateral !== false) x = Object.assign(x === e ? Object.assign({}, e) : x, { unilateral: false });
        var t = x.type_elastique === 'grand' || x.type_elastique === 'mini' ? x.type_elastique : null;
        return x.type_elastique === t ? x : Object.assign(x === e ? Object.assign({}, e) : x, { type_elastique: t });
      });
    });
  }

  // Une fiche sans ses colonnes d'échelle ni `barre_charge_fixe` quand elles sont vides (une copie de la ligne, et
  // seulement si elle en porte une) : les deux colonnes d'échelle ensemble ou aucune, `barre_charge_fixe` booléen ou
  // absent. Elle recopie les colonnes telles quelles, sans les interpréter (l'échelle se lit dans `modele.js`).
  function sansColonnesVides(e) {
    if (!e) return e;
    var aEchelle = 'echelle' in e || 'echelle_rang' in e, aBarre = 'barre_charge_fixe' in e;
    var echelleOk = typeof e.echelle === 'string' && !!e.echelle && typeof e.echelle_rang === 'number';
    var barreOk = typeof e.barre_charge_fixe === 'boolean';
    // 149 (v2_108, MOTEUR §9.17 ter) — le seuil de la marche, en secondes : un entier > 0, sur un exercice d'échelle ;
    // sinon absent (comme `echelle`/`echelle_rang`) — vide au sommet d'une échelle et pour les échelles en reps.
    var aSeuil = 'echelle_seuil_s' in e;
    var seuilOk = echelleOk && typeof e.echelle_seuil_s === 'number' && isFinite(e.echelle_seuil_s) &&
      e.echelle_seuil_s > 0 && Math.floor(e.echelle_seuil_s) === e.echelle_seuil_s;
    if ((!aEchelle || echelleOk) && (!aBarre || barreOk) && (!aSeuil || seuilOk)) return e;
    var c = Object.assign({}, e);
    if (!echelleOk) { delete c.echelle; delete c.echelle_rang; }
    if (!barreOk) delete c.barre_charge_fixe;
    if (!seuilOk) delete c.echelle_seuil_s;
    return c;
  }

  // ══ ROUTINES — la première écriture du projet v2 ═════════════════════════
  //
  // Lecture ET écriture. Le corpus importé, lui, reste en lecture seule.
  //
  // Aucun `.eq('user_id', …)` ici non plus, pas même sur une table qu'on écrit :
  // le cloisonnement est le travail du RLS. `routines.user_id` est en revanche
  // RENSEIGNÉ à l'insertion — sans lui, le WITH CHECK de la policy refuse la
  // ligne, ce qui est exactement ce qu'on veut d'une valeur obligatoire.
  //
  // `routine_exercises` n'a pas de `user_id` : sa propriété est héritée de
  // `routines` par un EXISTS. Une insertion sur la routine d'autrui est refusée
  // côté serveur, et l'erreur remonte — elle n'est jamais avalée.
  //
  // Pas de pagination ici, contrairement à tout le reste du fichier. Le volume
  // est d'un autre ordre : une bibliothèque de routines se compte en dizaines,
  // pas en dizaines de milliers. La pagination par curseur existe pour les
  // 28 103 séries, pas par principe.

  // ⚠️ `rang` DEPUIS v2_043 (ch. 46). Sans elle dans cette liste, PostgREST ne
  // renvoie jamais la colonne — la bibliothèque trierait sur un champ absent et
  // retomberait silencieusement sur le nom.
  // ⚠️ ET `dossier` DEPUIS v2_057 (ch. 52, §7 duodecies.3) : une étiquette,
  // NULL pour « Sans dossier ». Même raison que `rang` : absente d'ici, la
  // bibliothèque ne saurait jamais regrouper.
  // ⚠️ ET `jours` DEPUIS v2_084 (99, MOTEUR §9.24) : les jours prévus (1 = lundi … 7 = dimanche, NULL = sans
  // jour). Le même piège : absente d'ici, elle serait écrite et jamais relue.
  var COLONNES_ROUTINE = 'id, nom, note, archivee_a, rang, dossier, jours, created_at, modifiee_a';
  // `note` est LUE et jamais écrite par l'éditeur de routine — c'est la fin de
  // séance qui la pose (§7 septies.1, « la note suit l'exercice quand on le
  // réutilise »). La tenir hors de `CHAMPS_EXERCICE` (routines.js) est ce qui
  // garantit qu'un réordonnancement ne l'efface pas.
  // ⚠️ `series` ET `reps_visees` NE SONT PLUS LUES (chantier 43). Depuis
  // `v2_042_routine_sets`, la structure d'un exercice de routine est une LIGNE
  // PAR SÉRIE, comme en séance. Garder les deux entiers à côté, c'était deux
  // sources pour la même information — ce que `CADRAGE-V2` §2 undecies
  // interdit. Les colonnes restent en base le temps de la conversion ; ce code
  // ne les lit plus et ne les écrit plus.
  var COLONNES_ROUTINE_EXO =
    'id, routine_id, exercise_slug, rang, repos_cible_s, note, groupe_superset, zone';

  // 20/11/2026 (MOTEUR §9.41 delta, I250) — `routine_exercises.chauffes_du_coach` (boolean) : le coach choisit les chauffes de cet exercice
  // (un programme qu'il a construit). COLONNE FACULTATIVE tant que la migration (Claude.ai) n'est pas passée — le même filet que les séries
  // (268) : nommée dans un `select`, elle ferait échouer la lecture ENTIÈRE ; si la base dit qu'elle n'existe pas, elle quitte la lecture et
  // l'écriture pour la session, et la requête repart sans elle. Sans elle, l'app se comporte comme avant (la carte de chauffes).
  var COLONNES_ROUTINE_EXO_FACULTATIVES = ['chauffes_du_coach'];
  var ROUTINE_EXO = facultatives(COLONNES_ROUTINE_EXO_FACULTATIVES);
  function colonnesRoutineExo() {
    return COLONNES_ROUTINE_EXO + ROUTINE_EXO.colonnes().map(function (c) { return ', ' + c; }).join('');
  }

  // Le miroir de `sets` pour les routines. Même forme, donc même rendu.
  // « Au max » disparaît (20/11/2026, I251) : `au_max` (v2_123) n'est plus lue ; la colonne reste en base, les versions d'avant la sélectionnent encore.
  var COLONNES_ROUTINE_SET =
    'id, routine_exercise_id, rang, type_serie, reps_visees, charge_cible_kg, ' +
    'duree_cible_s, distance_cible_m';

  // Les routines AVEC leurs exercices, en une requête. L'imbrication PostgREST
  // suit la clé étrangère `routine_exercises.routine_id`.
  async function mesRoutines() {
    return ROUTINE_EXO.avec(async function () {
      var r = await client().from('routines')
        .select(COLONNES_ROUTINE + ', routine_exercises(' + colonnesRoutineExo() +
                ', routine_sets(' + COLONNES_ROUTINE_SET + '))')
        .order('rang', { ascending: true, nullsFirst: false })
        .order('nom', { ascending: true });
      if (r.error) throw r.error;
      return r.data || [];
    });
  }

  // ══ UNE ROUTINE S'ÉCRIT EN UNE FOIS (v2_182, 23/12/2026) ═══════════════
  //
  // Trois fonctions de la base, chacune une transaction : l'état d'une routine et sa version, l'écriture de la routine entière, l'ordre de la
  // bibliothèque. Avant, une écriture faisait jusqu'à dix requêtes, et une coupure au milieu laissait des exercices sans série.
  // Qui les appelle, et comment deux versions se fondent : `Routines.ecrire`.
  // 30/12/2026 — UNE FENÊTRE QUI LIT SEULEMENT N'ÉCRIT PAS NON PLUS AU SERVEUR. Son disque refuse déjà tout (`LECTEUR`, cache.js) : une routine
  // partait quand même en base, sans ce qui l'accompagne sur le téléphone. Même code, donc la même phrase pour qui la dit.
  function exigerLaMain() {
    var C = racine.THCache;
    if (!C || !C.peutEnvoyer || C.peutEnvoyer()) return;
    var e = new Error('Une autre fenêtre a la main');
    e.code = 'LECTEUR';
    throw e;
  }
  async function appelerRoutines(fonction, args) {
    var r = await client().rpc(fonction, args);
    if (r.error) throw r.error;
    return r.data;
  }
  // `{ routine, version }`, ou `null` : cette routine n'existe pas (ou plus).
  function etatDeRoutine(id) { return appelerRoutines('routine_etat', { p_id: id }); }
  // `{ etat }`, `{ conflit, etat }` (la base a bougé depuis `version`, rien n'est écrit) ou `{ absente }`.
  async function enregistrerRoutine(id, champs, exercices, version, creer) {
    exigerLaMain();
    if (api.avantUneRoutine) await api.avantUneRoutine();   // les exercices que la personne vient d'ajouter montent avant la routine qui les cite
    return appelerRoutines('routine_enregistrer', { p_id: id, p_champs: champs, p_exercices: exercices, p_version: version, p_creer: creer });
  }
  async function rangerRoutines(ids) { exigerLaMain(); return appelerRoutines('routines_ranger', { p_ids: ids }); }

  // Renommer un dossier : UNE requête, pour toutes les routines qui le portent EN BASE (celles créées ailleurs depuis comprises). Tout passe,
  // ou rien.
  async function renommerDossier(ancien, nouveau) {
    exigerLaMain();
    var r = await client().from('routines').update({ dossier: nouveau, modifiee_a: new Date().toISOString() }).eq('dossier', ancien);
    if (r.error) throw r.error;
  }

  // Une réponse du chantier 26 encore en file (une ligne, des champs) : le seul appelant (`executer`, app.js).
  async function majExercice(id, champs) {
    await ROUTINE_EXO.avec(async function () {
      var propres = ROUTINE_EXO.sans(champs);
      if (!Object.keys(propres).length) return;
      exigerLaMain();
      var r = await client().from('routine_exercises').update(propres).eq('id', id);
      if (r.error) throw r.error;
    });
  }

  // Supprimer une routine entière : le geste « Supprimer » de l'éditeur (§7 duodecies.1), qui remplace l'archivage.
  //
  // ⚠️ CE QUI PART, ET CE QUI RESTE — relevé sur les contraintes, pas supposé :
  //   `routine_exercises_routine_id_fkey`  ON DELETE CASCADE  → les exercices
  //      de la routine partent avec elle ;
  //   `sessions_routine_fk`                ON DELETE SET NULL → les séances
  //      DÉJÀ FAITES restent intactes, avec toutes leurs séries.
  // Rien de ce qui a été fait ne dépend de la routine dont c'est issu.
  async function supprimerRoutine(id) {
    exigerLaMain();
    var r = await client().from('routines').delete().eq('id', id);
    if (r.error) throw r.error;
  }

  // ══ SÉANCES ET SÉRIES — l'écriture de l'écran de saisie ══════════════════
  //
  // Tout passe par des `upsert` sur l'`id` fabriqué côté client. C'est ce qui
  // rend l'envoi IDEMPOTENT : rejouer la file après une coupure ne crée pas de
  // doublon, elle écrase la même ligne. Aucune de ces fonctions n'est appelée
  // depuis la saisie — seule la VIDANGE de la file les appelle, et seulement
  // quand le réseau répond.
  //
  // `user_id` est écrit sur les deux tables : leur policy RLS est
  // `user_id = auth.uid()` en USING **et** en WITH CHECK. Sans lui, la ligne
  // est refusée — ce qui est exactement ce qu'on veut d'une valeur obligatoire.

  async function enregistrerSeance(ligne) {
    var r = await client().from('sessions').upsert(ligne, { onConflict: 'id' });
    if (r.error) throw r.error;
  }

  // La séance part avec ses séries : `sets_session_id_fkey` est ON DELETE
  // CASCADE. Un abandon ne laisse donc aucune orpheline.
  async function supprimerSeance(id) {
    // Les fichiers d'abord : la ligne `seance_photos` part avec la séance (cascade), mais PAS le fichier du stockage. Si le retrait
    // échoue, la séance reste et l'envoi réessaie (la file garde l'intention) : rien ne reste orphelin en silence.
    await retirerFichiersDeSeance(id);
    var r = await client().from('sessions').delete().eq('id', id);
    if (r.error) throw r.error;
  }

  // 83 (12/10/2026) — CE QUE L'ENVOI SUPPRIME : les séries en base de la séance
  // que CET APPAREIL CONNAÎT (`connues` : celles qu'il a envoyées ou chargées
  // depuis la base pour elle) et qui ne sont plus dans sa liste. Une série
  // jamais vue par l'appareil — validée sur un autre, pendant ce temps — n'est
  // jamais supprimée par lui (ECRAN-SAISIE §7 duovicies.1 bis). `connues` absent
  // (une entrée de file posée avant ce correctif) : l'ancienne règle, tout ce qui
  // n'est pas dans la liste. Pure : `existantes` et `liste` sont des ids.
  function aRetirerDe(existantes, liste, connues) {
    var gardes = {}, connu = null;
    (liste || []).forEach(function (id) { gardes[id] = true; });
    if (Array.isArray(connues)) {
      connu = {};
      connues.forEach(function (id) { connu[id] = true; });
    }
    return (existantes || []).filter(function (id) {
      return !gardes[id] && (connu === null || connu[id] === true);
    });
  }

  // Met la base À L'IMAGE de ce que l'app a en local pour cette séance — pour
  // les séries que cet appareil CONNAÎT (83) : celles d'un autre appareil
  // restent, l'upsert ne touche que les siennes.
  //
  // ⚠️ L'UPSERT EST EN UN SEUL LOT, et ce n'est pas une optimisation :
  // `sets_rang_unique` est UNIQUE (session_id, rang) **DEFERRABLE INITIALLY
  // DEFERRED**. Différée, elle n'est vérifiée qu'à la fin de la transaction —
  // donc un lot peut permuter des rangs sans heurt. Envoyées une par une,
  // chacune dans sa transaction, les mêmes lignes échoueraient sur la première.
  //
  // On lit ce qui existe AVANT d'écrire, plutôt que de deviner : c'est ce qui
  // permet de supprimer ce qui a été dévalidé. Mais on ne supprime que ce qu'on
  // connaît (`aRetirerDe`, 83) : deux appareils sur la même séance
  // s'effaçaient l'un l'autre (prouvé au banc, 82).
  // Les lignes à envoyer, sans le rang d'une série que cet appareil ne possède pas (`restantes` : { id, rang } laissées
  // en base). Une ligne dont le rang est libre ne bouge pas ; une ligne qui le heurte, ou qui suit un décalage,
  // prend le plus petit rang libre au-dessus de la précédente : l'ordre local est gardé, aucune série étrangère n'est touchée.
  function rangsSansHeurt(lignes, restantes) {
    var pris = {}, mine = {};
    (lignes || []).forEach(function (l) { mine[l.id] = true; });
    (restantes || []).forEach(function (e) {
      if (e && !mine[e.id] && typeof e.rang === 'number') pris[e.rang] = true;
    });
    if (!Object.keys(pris).length) return lignes;
    var ordre = (lignes || []).map(function (l, i) { return { l: l, i: i }; })
      .sort(function (a, b) { return (a.l.rang || 0) - (b.l.rang || 0) || a.i - b.i; });
    var curseur = 0, rangs = {};
    ordre.forEach(function (x) {
      var r = Math.max(typeof x.l.rang === 'number' ? x.l.rang : 1, curseur + 1);
      while (pris[r]) r++;
      rangs[x.i] = r; curseur = r;
    });
    return (lignes || []).map(function (l, i) {
      return rangs[i] === l.rang ? l : Object.assign({}, l, { rang: rangs[i] });
    });
  }

  // La main se relit avant CHAQUE écriture (`exigerLaMain`) : une autre fenêtre a pu la prendre, et corriger ces séries, pendant qu'on attendait la
  // réponse d'avant. L'envoi reste alors dans la file, que cette autre fenêtre tient désormais.
  async function remplacerSeries(sessionId, lignes, connues) {
    var liste = lignes || [];

    var existantes = await client().from('sets').select('id,rang').eq('session_id', sessionId);
    if (existantes.error) throw existantes.error;

    var aRetirer = aRetirerDe((existantes.data || []).map(function (e) { return e.id; }),
      liste.map(function (l) { return l.id; }), connues);

    // ⚠️ UNE SÉRIE D'UN AUTRE APPAREIL GARDE SON RANG (16/12/2026). `aRetirerDe` la laisse en base, mais le rang que cet
    // appareil lui prend en renumérotant se heurtait au sien : `23505` sur `sets_rang_unique`, code définitif, la file
    // bloquée à vie (« 1 envoi refusé ») et la séance jamais terminée en base. Nos lignes s'écartent de ses rangs.
    var restantes = (existantes.data || []).filter(function (e) { return aRetirer.indexOf(e.id) < 0; });
    liste = rangsSansHeurt(liste, restantes);

    // ⚠️ SUPPRIMER D'ABORD, UPSERTER ENSUITE. L'ordre inverse est cassé, et il
    // l'était : retirer une série du MILIEU décale les suivantes vers le bas,
    // donc l'upsert écrirait le rang 2 sur une ligne alors que l'ancienne
    // ligne de rang 2 est encore là. `sets_rang_unique` n'est différée qu'À
    // L'INTÉRIEUR d'une transaction — et la suppression, faite après, est une
    // transaction séparée. Collision garantie.
    //
    // Défaut trouvé au banc d'écran, en retirant une série du milieu d'une
    // séance déjà montée. Retirer la dernière ne l'aurait jamais montré : aucun
    // rang ne bouge.
    //
    // Si l'upsert échoue après la suppression, rien n'est perdu : tout est en
    // local, l'intention reste dans la file, et le prochain passage rejoue.
    if (aRetirer.length) {
      exigerLaMain();
      var d = await client().from('sets').delete().in('id', aRetirer);
      if (d.error) throw d.error;
    }

    if (liste.length) {
      // 268 — la même ligne, sans la colonne facultative que la base dit absente (rien n'a été écrit).
      await SERIES.avec(async function () {
        exigerLaMain();
        var r = await client().from('sets').upsert(liste.map(SERIES.sans), { onConflict: 'id' });
        if (r.error) throw r.error;
      });
    }
    return { envoyees: liste.length, retirees: aRetirer.length };
  }

  // Les séances encore ouvertes. Sert au démarrage : une seule séance en cours
  // à la fois, et si une existe on la reprend au lieu d'en créer une seconde.
  // Pas de filtre sur `user_id` — c'est le travail du RLS.
  async function seancesEnCours() {
    var r = await client().from('sessions')
      .select(colonnesSeance()).eq('statut', 'en_cours');
    if (r.error) throw r.error;
    return r.data || [];
  }

  // Referme une séance restée `en_cours` en base (chantier 36, D7).
  //
  // UPDATE CIBLÉ, jamais un upsert de la ligne entière : `sessions` porte des
  // colonnes GÉNÉRÉES (`salle_norme`) que Postgres refuse en écriture, et on
  // n'a aucune raison de réécrire des colonnes qu'on n'a pas lues.
  //
  // `fin` n'est PAS renseignée, et c'est délibéré : on sait que la séance est
  // terminée, on ne sait pas QUAND. Inventer une fin — maintenant, ou l'heure
  // du début — écrirait un fait faux dans la colonne qui dit précisément
  // combien de temps elle a duré. `sessions.fin` accepte NULL.
  async function refermerSeance(id) {
    var r = await client().from('sessions').update({ statut: 'terminee' }).eq('id', id);
    if (r.error) throw r.error;
  }

  // Les séries d'une séance, pour reprendre une séance ouverte sur un autre
  // appareil — ou après une réinstallation.
  async function seriesDeSeance(sessionId) {
    return SERIES.avec(async function () {
      var r = await client().from('sets').select(colonnesSerie())
        .eq('session_id', sessionId).order('rang', { ascending: true });
      if (r.error) throw r.error;
      return r.data || [];
    });
  }

  // ══ LES CORRECTIONS DE ZONE (§9.1.1, chantier 48b-7) ═════════════════════
  //
  // `zones_exercice` est un HISTORIQUE EN AJOUT SEUL : chaque choix ajoute une
  // ligne, la plus récente par `corrigee_a` fait foi, une zone vide ramène à la
  // déduction. La politique du propriétaire est `(select auth.uid())` : la
  // lecture ne ramène que les siennes, on ne filtre donc pas par `user_id`.
  // §9.22 (53-2, v2_058) — `origine` (`personne` | `bloc`) et `bloc_id` : un bloc
  // pose ses zones comme des lignes datées, lues comme les autres (§9.1.2
  // amendé). Absentes, `origine` vaut `personne` en base (défaut).
  var COLONNES_ZONE = 'id, user_id, exercise_slug, zone, corrigee_a, created_at, origine, bloc_id';

  function mesZones() {
    return paginerParCle(trancheur(function () {
      return client().from('zones_exercice').select(COLONNES_ZONE);
    }, 'id'), 'id');
  }

  // ⚠️ `upsert` SUR `id`, ET L'IDENTIFIANT VIENT DE L'APPAREIL. C'est ce qui
  // rend l'envoi idempotent : la file peut rejouer la même intention sans
  // jamais doubler la ligne. `user_id` et `corrigee_a` sont posés par l'app,
  // jamais laissés au défaut du serveur — l'ordre des choix faits hors ligne
  // est celui des gestes, pas celui du retour du réseau.
  async function enregistrerZone(ligne) {
    var r = await client().from('zones_exercice').upsert(ligne, { onConflict: 'id' })
      .select(COLONNES_ZONE).single();
    if (r.error) throw r.error;
    return r.data;
  }

  // ══ LE MODE DE CHAQUE EXERCICE (§9.17, 50-1) ═════════════════════════════
  //
  // `modes_exercice` — `progresser` ou `entretien` — suit EXACTEMENT le patron
  // de `zones_exercice` : un historique en ajout seul, la ligne la plus récente
  // par `choisi_a` fait foi, la politique du propriétaire est
  // `(select auth.uid())` (la lecture ne ramène que les siennes), l'identifiant
  // vient de l'appareil (l'envoi est idempotent), `user_id` et `choisi_a` sont
  // posés par l'app au geste. Un réglage EXPLICITE : le coach ne le propose
  // jamais (CADRAGE, 15/09 : l'intention ne se déduit pas des données).
  var COLONNES_MODE = 'id, user_id, exercise_slug, mode, choisi_a, created_at';

  function mesModes() {
    return paginerParCle(trancheur(function () {
      return client().from('modes_exercice').select(COLONNES_MODE);
    }, 'id'), 'id');
  }

  async function enregistrerMode(ligne) {
    var r = await client().from('modes_exercice').upsert(ligne, { onConflict: 'id' })
      .select(COLONNES_MODE).single();
    if (r.error) throw r.error;
    return r.data;
  }

  // ══ LES PRÉDICTIONS (§9.11, 48c) ═════════════════════════════════════════
  //
  // ⚠️ UN INSERT QUI IGNORE LES DOUBLONS, JAMAIS UN UPSERT. Le trigger
  // `predictions_immuable` (`v2_046`) compare `to_jsonb(new)` moins les trois
  // colonnes d'observation à `to_jsonb(old)` moins ces mêmes colonnes, et lève
  // une exception si ça diffère : un upsert rejoué par la file ferait un
  // UPDATE qui touche les autres colonnes, donc une erreur DÉFINITIVE et une
  // entrée bloquée pour toujours. `ignoreDuplicates` rend l'envoi idempotent
  // par la porte que le trigger laisse ouverte : ne rien faire.
  var COLONNES_PREDICTION = 'id, user_id, module, module_version, emise_a, exercise_slug, ' +
    'grandeur, horizon_jours, valeur_predite, borne_basse, borne_haute, fondement, ' +
    'valeur_observee, observee_a, set_observe';

  // §12.9 (49-U13) — les séances qui portent au moins un pari, par exercice :
  // trois colonnes, pas quinze. `session_id` est une colonne GÉNÉRÉE en base
  // (`fondement->>'seance'`) : on n'a pas à rapatrier le fondement pour la lire.
  // MOTEUR §14.4 (49-U14) : plus `compteur`, le compteur de l'exercice à
  // l'ouverture que chaque pari de consigne fige dans son fondement — le seul
  // champ du fondement qui descend (`fondement->compteur`).
  function seancesAvecPari() {
    return paginerParCle(trancheur(function () {
      // §9.22 (53-2) — plus `module`, et la valeur prédite et observée : le
      // bilan de fin de bloc compte les paris de consigne tenus. 25/12/2026 : et la zone
      // que la séance a reçue (`Moteur`, `zonesRecues` ; jamais `borne_basse`, qu'une série ratée remplace) : une séance se juge dans la zone où elle a été demandée.
      return client().from('predictions').select('id, exercise_slug, session_id, compteur:fondement->compteur, pas:fondement->pas, repart:fondement->repart, etat:fondement->etat, ' +
        // 02/01/2027 — ce qu'il faut pour vérifier une prévision faite sur un autre appareil : la série, la réserve visée, et les deux drapeaux qui l'écartent du compte.
        'zone:fondement->>zone, module, valeur_predite, valeur_observee, set_observe, reserve_visee:fondement->reserve_visee, allegee:fondement->allegee, jourSans:fondement->jourSans');
    }, 'id'), 'id');
  }

  // MOTEUR §14.4 (49-U14) — les paris de l'ESCALIER, en entier (une ligne par
  // carte : peu). `module = 'escalier'` les distingue des paris de consigne.
  function parisEscalier() {
    return paginerParCle(trancheur(function () {
      return client().from('predictions').select(COLONNES_PREDICTION).eq('module', 'escalier');
    }, 'id'), 'id');
  }

  // §9.22 (53-2) — les paris de PROGRAMME, en entier (un par bloc : peu).
  function parisProgramme() {
    return paginerParCle(trancheur(function () {
      return client().from('predictions').select(COLONNES_PREDICTION).eq('module', 'programme');
    }, 'id'), 'id');
  }

  // ══ LES BLOCS D'UN PROGRAMME (MOTEUR §9.22, 53-2, v2_058) ══════════════════
  //
  // Un bloc : un dossier, une zone (Lourd ou Mix), un début, une durée, une
  // décharge, ses exercices, un statut. La politique du propriétaire : la
  // lecture ne ramène que les siens. L'identifiant vient de l'appareil et
  // l'écriture est un `upsert` sur `id` : la file peut la rejouer sans doubler
  // (le statut change par la même porte).
  var COLONNES_BLOC = 'id, user_id, dossier, zone, debut, semaines, decharge, exercices, statut, precedent, ' +
    'created_at, modifie_a, grosse_serie';

  // 21/11/2026 (MOTEUR §9.22, I267) — `blocs.arrete_a` (timestamptz NULL, l'instant de l'arrêt, posé par `terminerBloc`) : COLONNE
  // FACULTATIVE tant que la migration (Claude.ai) n'est pas passée — le même filet que les séries (268) : si la base dit qu'elle n'existe pas,
  // elle quitte la lecture et l'écriture pour la session et la requête repart sans elle (le moteur relit alors `modifie_a`,
  // `Moteur.arretDuBloc`). Sans ce filet, l'`upsert` d'un bloc arrêté resterait dans la file pour toujours (PGRST204).
  var COLONNES_BLOC_FACULTATIVES = ['arrete_a'];
  var BLOCS = facultatives(COLONNES_BLOC_FACULTATIVES);
  function colonnesBloc() {
    return COLONNES_BLOC + BLOCS.colonnes().map(function (c) { return ', ' + c; }).join('');
  }

  function mesBlocs() {
    return BLOCS.avec(function () {
      return paginerParCle(trancheur(function () {
        return client().from('blocs').select(colonnesBloc());
      }, 'id'), 'id');
    });
  }

  async function enregistrerBloc(ligne) {
    return BLOCS.avec(async function () {
      var r = await client().from('blocs').upsert(BLOCS.sans(ligne), { onConflict: 'id' }).select(colonnesBloc()).single();
      if (r.error) throw r.error;
      return r.data;
    });
  }

  // L'outil de rejeu (développement seulement, `rejeu.js`) — les paris d'UNE
  // séance, en LECTURE : `session_id` est la colonne générée depuis le
  // fondement. Rien d'autre ne l'appelle.
  function parisDeSeance(sessionId) {
    return paginerParCle(trancheur(function () {
      return client().from('predictions').select(COLONNES_PREDICTION).eq('session_id', sessionId);
    }, 'id'), 'id');
  }

  // ⚠️ LE PARI S'INSÈRE SANS SON OBSERVATION (§9.11, 27/09/2026). L'observation
  // part par sa propre entrée, derrière les séries qu'elle désigne : insérée
  // avec le pari, `set_observe` pouvait viser une série dévalidée entre-temps,
  // et l'insertion entière échouait en 23503.
  async function enregistrerPrediction(ligne) {
    var sansObservation = Object.assign({}, ligne,
      { valeur_observee: null, observee_a: null, set_observe: null });
    var r = await client().from('predictions')
      .upsert(sansObservation, { onConflict: 'id', ignoreDuplicates: true });
    if (r.error) throw r.error;
    return ligne;
  }

  // L'observation part par une mise à jour ÉTROITE : trois colonnes, pas la
  // ligne. C'est la seule forme que le trigger accepte sur une ligne déjà là —
  // et celle qui rejoue sans risque quand l'insert, lui, n'a rien fait.
  //
  // ⚠️ ELLE DOIT PROUVER QU'ELLE A TOUCHÉ LE PARI (27/09/2026). Un UPDATE qui ne
  // trouve aucune ligne répond 204 sans erreur : partie avant son pari, elle
  // comptait comme faite et quittait la file. On relit l'identifiant touché
  // (`return=representation`) : zéro ligne, ce n'est pas fait — une erreur
  // temporaire, que la vidange retente.
  var AUCUNE_LIGNE = 'TH000';

  async function observerPrediction(id, champs) {
    var r = await client().from('predictions').update({
      valeur_observee: champs.valeur_observee,
      observee_a: champs.observee_a,
      set_observe: champs.set_observe === undefined ? null : champs.set_observe
    }).eq('id', id).select('id');
    if (r.error) throw r.error;
    if (!r.data || !r.data.length) {
      throw { code: AUCUNE_LIGNE, message: 'observation : aucun pari touché (' + id + ')' };
    }
    return true;
  }

  // ══ LE JOURNAL DES RECORDS (MOTEUR §9.23, 58-2 ; v2_061, v2_062) ══════════
  //
  // Chaque record battu, une fois : une ligne par série et par type. La
  // politique du propriétaire ne permet que de LIRE et d'AJOUTER ses lignes ;
  // `records_immuable` refuse toute modification, et une ligne ne disparaît
  // qu'avec sa série (cascade, ou `sets_efface_records` quand la série est
  // corrigée). Aucune suppression par l'app.
  var COLONNES_RECORD = 'id, user_id, set_id, session_id, exercise_slug, type, valeur, reps, charge, ' +
    'unite, palier_m, ancien, ancien_le, sur_douze_mois, battu_le, created_at';

  // INCRÉMENTAL sur `created_at` : une ligne ne se modifie jamais, une neuve
  // est la seule nouveauté possible. Ce qui DISPARAÎT ne revient pas par ici —
  // c'est le compte (`compterRecords`) qui le révèle (`app.js`, `synchroniserJournal`).
  function recordsDepuis(curseur) {
    return paginerParCle(trancheur(function () {
      var q = client().from('records').select(COLONNES_RECORD);
      if (curseur) q = q.gt('created_at', curseur);
      return q;
    }, 'id'), 'id');
  }

  function compterRecords() { return compter(function () { return client().from('records'); }); }

  // ⚠️ LE SEUL ÉCRIVAIN DU JOURNAL, et il n'est appelé que par la vidange de la
  // file (`app.js`, `executer`). UN AJOUT QUI IGNORE LES DOUBLONS, JAMAIS UN
  // UPSERT QUI MODIFIE : `ON CONFLICT (set_id, type) DO NOTHING`. Un envoi
  // rejoué — la file après une coupure, le remplissage repris, une Édition qui
  // réécrit toute la séance — ne touche pas aux lignes déjà là ; un upsert qui
  // fusionne les réécrirait, et `records_immuable` le refuserait.
  // L'identifiant n'est pas envoyé : la base le tire (`gen_random_uuid()`).
  async function ajouterRecords(lignes) {
    if (!lignes || !lignes.length) return;
    var r = await client().from('records')
      .upsert(lignes, { onConflict: 'set_id,type', ignoreDuplicates: true });
    if (r.error) throw r.error;
  }

  // ══ LA PESÉE (60-2a, QUESTIONNAIRE-COACH-V2 §3, écran « Toi ») ═══════════
  //
  // L'ÉCRIVAIN UNIQUE de `body_weight_log` (le garde d'architecture le dit :
  // la table ne s'écrit que dans cette fonction, et elle ne s'appelle que depuis
  // `executer`, `app.js`). Jusqu'ici la table n'était que lue.
  //
  // UN UPSERT SUR (`user_id`, `date`), QUI FUSIONNE : deux pesées le même jour
  // ne font qu'une, la DERNIÈRE l'emporte. À l'inverse du journal des records,
  // une pesée se corrige — le contraire d'`ignoreDuplicates`. Le SDK pose
  // `on_conflict=user_id,date` et `Prefer: resolution=merge-duplicates` ; la
  // règle d'accès est `FOR ALL` propriétaire, donc `ligne.user_id` est celui de
  // la session. L'identifiant n'est pas envoyé : la base le tire.
  // ══ 99 (MOTEUR §9.24, v2_085) — LES CHOIX DE LA SEMAINE QUI DÉRAILLE ══════
  // Colonnes de la migration : `user_id`, `semaine` (le lundi), `routine_id`, `choix`, `detail`, `cree_le`.
  // Lus au démarrage (les semaines récentes suffisent : un choix ne vaut que pour sa semaine) ; écrits par la file,
  // un `upsert` sur la clé (user_id, semaine, routine_id).
  var COLONNES_SEMAINE_CHOIX = 'user_id, semaine, routine_id, choix, detail, cree_le';
  async function mesChoixDeSemaine(depuis) {
    var r = await client().from('semaine_choix').select(COLONNES_SEMAINE_CHOIX).gte('semaine', depuis);
    if (r.error) throw r.error;
    return r.data || [];
  }
  async function enregistrerChoixDeSemaine(ligne) {
    var r = await client().from('semaine_choix').upsert(ligne, { onConflict: 'user_id,semaine,routine_id' });
    if (r.error) throw r.error;
  }

  // ══ CARNET CORPOREL, étape 2 (17/12/2026, v2_131) — LES MENSURATIONS ═══════════════════════════════════════
  // Colonnes relevées au schéma : user_id · date · zone · cote · valeur_cm · cree_le. Lues en entier (quelques dizaines de
  // lignes par an) ; écrites par la file, un `upsert` qui FUSIONNE sur (user_id, date, zone, cote) — le dernier relevé gagne.
  // L'ÉCRIVAIN UNIQUE de `body_measurements` : `enregistrerMensuration`, appelée depuis `executer` (`app.js`) seulement.
  // Pas de curseur par clé : la clé (date, zone, cote) n'est pas UNE colonne, et plusieurs lignes partagent une date — un
  // curseur sur `date` sauterait des lignes à la frontière d'une page. On pagine par PLAGE, sur l'ordre complet de la clé.
  async function mesMensurations() {
    var tout = [];
    for (var tours = 0; tours < MAX_TRANCHES; tours++) {
      var r = await client().from('body_measurements').select('date, zone, cote, valeur_cm, cree_le')
        .order('date', { ascending: true }).order('zone', { ascending: true }).order('cote', { ascending: true })
        .range(tours * PAGE, (tours + 1) * PAGE - 1);
      if (r.error) throw r.error;
      var lot = r.data || [];
      tout = tout.concat(lot);
      if (lot.length < PAGE) return tout;
    }
    return tout;
  }
  async function enregistrerMensuration(ligne) {
    var r = await client().from('body_measurements').upsert(ligne, { onConflict: 'user_id,date,zone,cote' });
    if (r.error) throw r.error;
  }

  // ══ WIDGET D'ÉCRAN D'ACCUEIL (17/12/2026, table `widget_apercu`, migration `widget-apercu`) ═══════════════════
  // Une ligne par personne : `user_id` (clé), `jeton_hash` (le SHA-256 en hexadécimal du lien secret — le jeton lui-même n'est
  // JAMAIS stocké), `payload` (l'aperçu de la prochaine séance, ≤ 8000 caractères, écrit par l'app depuis `planDeSeance`), `maj`.
  // RLS propriétaire. Le widget ne lit que par `widget_lire(jeton)` (le pont `functions/api/widget.js`), jamais cette table.
  //   · `etatDuWidget` : la ligne existe-t-elle, et depuis quand ? (une lecture) ;
  //   · `poserLienDuWidget` : créer ou REMPLACER le lien (l'ancien ne marche plus) — un upsert sur `user_id` ;
  //   · `ecrireApercuDuWidget` : réécrire l'aperçu SEUL ; sans ligne (aucun lien créé), rien n'est écrit ;
  //   · `retirerLeWidget` : supprimer la ligne (le geste de la personne, « Retirer »).
  async function etatDuWidget() {
    var r = await client().from('widget_apercu').select('maj').limit(1);
    if (r.error) throw r.error;
    var l = (r.data || [])[0];
    return l ? { existe: true, maj: l.maj || null } : { existe: false, maj: null };
  }
  async function poserLienDuWidget(userId, jetonHash, payload) {
    var r = await client().from('widget_apercu')
      .upsert({ user_id: userId, jeton_hash: jetonHash, payload: payload || {}, maj: new Date().toISOString() }, { onConflict: 'user_id' });
    if (r.error) throw r.error;
  }
  async function ecrireApercuDuWidget(userId, payload) {
    var r = await client().from('widget_apercu')
      .update({ payload: payload || {}, maj: new Date().toISOString() }).eq('user_id', userId);
    if (r.error) throw r.error;
  }
  async function retirerLeWidget(userId) {
    var r = await client().from('widget_apercu').delete().eq('user_id', userId);
    if (r.error) throw r.error;
  }

  // ══ 23/12/2026 — LES NOTIFICATIONS WEB DU SOCIAL (migration v2_174) ══════════════════════════════════════════════
  // Aucune table lue ni écrite directement, sauf la lecture de MES appareils (RLS propriétaire) : tout passe par les fonctions de la base,
  // qui valident (hôte du service d'envoi, fuseau, type) et reprennent un appareil d'un autre compte (`push_abonnement_poser`).
  //   · `lireReglagesNotifs` : { types: [{ type, libelle, actif }], calmes_de, calmes_a, montrer_debut } (libellés et défauts : `notifs_types`) ;
  //   · `poserReglagesNotifs(patch)` : { types: { reaction: false }, calmes_de: '22:00', calmes_a: '08:00', montrer_debut: true } ;
  //   · `appareilPushConnu(endpoint)` ; `poserAppareilPush({ endpoint, p256dh, auth, fuseau })` ; `quitterAppareilPush(endpoint)`.
  async function lireReglagesNotifs() {
    return rpc('notifs_reglages_lire');
  }
  async function poserReglagesNotifs(patch) {
    var r = await client().rpc('notifs_reglages_poser', { p_patch: patch });
    if (r.error) throw r.error;
  }
  async function appareilPushConnu(endpoint) {
    var r = await client().from('push_abonnements').select('id').eq('endpoint', endpoint).limit(1);
    if (r.error) throw r.error;
    return (r.data || []).length > 0;
  }
  // Un de MES appareils, n'importe lequel, reçoit déjà des notifications.
  async function unAppareilPush() {
    var r = await client().from('push_abonnements').select('id').limit(1);
    if (r.error) throw r.error;
    return (r.data || []).length > 0;
  }
  async function poserAppareilPush(a) {
    var r = await client().rpc('push_abonnement_poser', { p_endpoint: a.endpoint, p_p256dh: a.p256dh, p_auth: a.auth, p_fuseau: a.fuseau });
    if (r.error) throw r.error;
  }
  async function quitterAppareilPush(endpoint) {
    var r = await client().rpc('push_abonnement_quitter', { p_endpoint: endpoint });
    if (r.error) throw r.error;
  }

  // Le mot de passe change : mes AUTRES appareils ne reçoivent plus rien (un téléphone perdu). `endpoint` : celui-ci, gardé, ou `null`. `avant` :
  // le jour du changement quand l'envoi revient plus tard ; un appareil rallumé depuis reste.
  async function quitterMesAutresAppareilsPush(userId, endpoint, avant) {
    var q = client().from('push_abonnements').delete().eq('user_id', userId);
    if (avant) q = q.lte('cree_le', avant);
    var r = await (endpoint ? q.neq('endpoint', endpoint) : q);
    if (r.error) throw r.error;
  }

  // ══ 18/12/2026 — LE JOURNAL D'ERREURS DE LA BÊTA (table `erreurs_client`, migration `erreurs-client`) ════════════════════
  // Insertion SEULE (aucune politique de lecture pour l'utilisateur), `user_id` posé par la base (`auth.uid()`), plafond par jour
  // et par personne côté serveur (au-delà, la ligne est ignorée sans erreur). Les lignes viennent de `THErreurs`, déjà nettoyées.
  async function ajouterErreursClient(lignes) {
    if (!lignes || !lignes.length) return;
    var r = await client().from('erreurs_client').insert(lignes);
    if (r.error) throw r.error;
  }

  // ══ 18/12/2026 — « ÉCRIRE À L'ÉQUIPE » (table `retours_testeurs`) : insertion seule, `user_id` posé par la base, plafond de 10 par jour
  // côté serveur. Une écriture directe (elle demande le réseau et le dit) ; la ligne vient de `THRetours.ligne`.
  async function ajouterRetourTesteur(ligne) {
    var r = await client().from('retours_testeurs').insert(ligne);
    if (r.error) throw r.error;
  }

  // ══ 109 (MOTEUR §9.25, v2_089) — LES OBJECTIFS ════════════════════════════
  // Un par exercice : clé (`user_id`, `exercise_slug`). Lus en entier (peu de lignes) ; écrits par la file, un
  // `upsert` qui FUSIONNE sur la clé (le changer réécrit la ligne), ou une suppression (le retirer). Sans la
  // migration, la lecture échoue : l'app le sait (`tableAbsente`) et ne montre pas la carte.
  var COLONNES_OBJECTIF = 'user_id, exercise_slug, charge_kg, reps, pose_le, depart_kg, projection, echeance, pari_id';
  async function mesObjectifs() {
    var r = await client().from('objectifs').select(COLONNES_OBJECTIF);
    if (r.error) throw r.error;
    return r.data || [];
  }
  async function enregistrerObjectif(ligne) {
    var r = await client().from('objectifs').upsert(ligne, { onConflict: 'user_id,exercise_slug' });
    if (r.error) throw r.error;
  }
  async function retirerObjectif(slug) {
    var r = await client().from('objectifs').delete().eq('exercise_slug', slug);
    if (r.error) throw r.error;
  }
  // Une table que la base ne connaît pas (migration pas lancée) : PostgREST répond PGRST205 (ou 42P01).
  function tableAbsente(erreur) {
    var code = String((erreur && erreur.code) || '');
    return code === 'PGRST205' || code === '42P01';
  }
  // Les paris d'objectif, en entier (un par pose : peu). `module = 'objectif'`.
  function parisObjectif() {
    return paginerParCle(trancheur(function () {
      return client().from('predictions').select(COLONNES_PREDICTION).eq('module', 'objectif');
    }, 'id'), 'id');
  }

  async function enregistrerPesee(ligne) {
    var r = await client().from('body_weight_log').upsert(ligne, { onConflict: 'user_id,date' });
    if (r.error) throw r.error;
  }

  // 246 — LE SECOND ÉCRIVAIN de `body_weight_log`, pour l'IMPORT des mesures de Hevy : un AJOUT SEUL. Un jour déjà
  // pesé (n'importe quelle source) garde sa valeur : `ignoreDuplicates` pose `ON CONFLICT (user_id, date) DO NOTHING`
  // (`body_weight_log_une_par_jour`), jamais un upsert qui fusionne — l'import ne remplace jamais une pesée.
  async function ajouterPesees(lignes) {
    if (!lignes || !lignes.length) return;
    var r = await client().from('body_weight_log').upsert(lignes, { onConflict: 'user_id,date', ignoreDuplicates: true });
    if (r.error) throw r.error;
  }

  // ══ LES NOMS D'EXERCICES IMPORTÉS (69, ECRAN-PROFIL §2.4 quater) ══════════
  //
  // Colonnes RELEVÉES AU SCHÉMA (information_schema.columns, 11/10/2026), pas
  // supposées :
  //   `exercise_alias` — alias text (clé primaire, le nom TEL QUEL, pas
  //     normalisé) · slug text · source text · created_at ; lecture seule pour
  //     tous (`exercise_alias_read_all`). ⚠️ La colonne s'appelle `slug`, pas
  //     `exercise_slug`.
  //   `alias_exercice` (`v2_076`) — id uuid · user_id uuid (défaut
  //     `auth.uid()`) · alias text · alias_norme text GÉNÉRÉE (lue, jamais
  //     envoyée) · exercise_slug text · created_at ; les siennes seulement
  //     (`alias_exercice_owner`), unicité (`user_id`, `alias_norme`).
  // L'import demande une connexion : ces deux lectures sont faites à l'aperçu,
  // jamais mises en cache.
  // 126 (ECRAN-SAISIE §7 quindecies.11) — les noms alternatifs communs, LUS PAR LA SYNCHRONISATION avec le catalogue
  // et gardés dans le cache local (magasin `alias`) : la recherche d'exercice les cherche, hors ligne comprise.
  // L'import les relit ici, en ligne, comme avant.
  function aliasCommuns() {
    return paginerParCle(trancheur(function () {
      return client().from('exercise_alias').select('alias, slug, source');
    }, 'alias'), 'alias');
  }

  function mesAlias() {
    return paginerParCle(trancheur(function () {
      return client().from('alias_exercice').select('id, user_id, alias, alias_norme, exercise_slug, created_at');
    }, 'id'), 'id');
  }

  // L'ÉCRIVAIN UNIQUE d'`alias_exercice` (la garde d'architecture le dit :
  // la table ne s'écrit que dans cette fonction, et elle ne s'appelle que
  // depuis `executer`, `app.js`). UN UPSERT SUR (`user_id`, `alias_norme`) QUI
  // FUSIONNE : rattacher de nouveau le même nom remplace le choix d'avant.
  // `alias_norme` est générée et n'est JAMAIS envoyée ; l'identifiant non plus
  // (la base le tire). `ligne` : `{ user_id, alias, exercise_slug }`.
  async function enregistrerAlias(ligne) {
    var r = await client().from('alias_exercice').upsert(ligne, { onConflict: 'user_id,alias_norme' });
    if (r.error) throw r.error;
  }

  // 30/12/2026 (`THMonExercice`) — L'ÉCRIVAIN UNIQUE d'`exercises` : les exercices que la personne a ajoutés, jamais le catalogue (la règle d'accès
  // refuse une ligne qui n'est pas à elle). La ligne entière, rejouable. Supprimer ce qui a déjà des séries est refusé par la base (23503).
  async function enregistrerExercice(ligne) {
    var r = await client().from('exercises').upsert(ligne, { onConflict: 'slug' });
    if (r.error) throw r.error;
  }
  async function supprimerExercice(slug) {
    var r = await client().from('exercises').delete().eq('slug', slug);
    if (r.error) throw r.error;
  }

  // ══ 207 — EXPORTER MES DONNÉES (lecture seule) ═══════════════════════════
  //
  // Tout ce que la personne a dans la base, lu avec SA session, page par page (`paginerParCle`, clé `id`). Aucun filtre
  // `user_id` : le RLS cloisonne (relu le 01/11). Seule exception, `exercises` : le catalogue est lisible de tous, on ne
  // garde que les exercices créés par la personne (`proprietaire`). Aucune écriture. Les noms de table sont littéraux
  // (la garde d'architecture). `surEtape(n)` : appelé après chaque table, avec le nombre de lignes lues jusque-là.
  // 23/12/2026 (APP4-7) — tout le reste (mensurations, objectifs, choix de semaine, social, messages…) vient d'UNE fonction de la
  // base, `mes_autres_donnees` : certaines tables ne sont pas lisibles par l'app, et la liste oubliait les nouvelles. Une table
  // nouvelle se classe dans `tests/unit/v2-export.test.js`, qui échoue sinon.
  async function exporterTout(userId, surEtape) {
    var tables = {};
    var lues = 0;
    function pose(nom, lignes) { tables[nom] = lignes; lues += lignes.length; if (surEtape) surEtape(lues); }
    function parId(construire) { return paginerParCle(trancheur(construire, 'id'), 'id'); }
    var p = await client().from('profiles').select('*').eq('id', userId).maybeSingle();
    if (p.error) throw p.error;
    pose('profiles', p.data ? [p.data] : []);
    pose('sessions', await parId(function () { return client().from('sessions').select('*'); }));
    pose('sets', await parId(function () { return client().from('sets').select('*'); }));
    pose('routines', await parId(function () { return client().from('routines').select('*'); }));
    pose('routine_exercises', await parId(function () { return client().from('routine_exercises').select('*'); }));
    pose('routine_sets', await parId(function () { return client().from('routine_sets').select('*'); }));
    pose('records', await parId(function () { return client().from('records').select('*'); }));
    pose('predictions', await parId(function () { return client().from('predictions').select('*'); }));
    pose('body_weight_log', await parId(function () { return client().from('body_weight_log').select('*'); }));
    pose('alias_exercice', await parId(function () { return client().from('alias_exercice').select('*'); }));
    pose('zones_exercice', await parId(function () { return client().from('zones_exercice').select('*'); }));
    pose('modes_exercice', await parId(function () { return client().from('modes_exercice').select('*'); }));
    pose('blocs', await parId(function () { return client().from('blocs').select('*'); }));
    pose('exercises', await paginerParCle(trancheur(function () {
      return client().from('exercises').select('*').eq('proprietaire', userId);
    }, 'slug'), 'slug'));
    var autres = (await rpc('mes_autres_donnees')) || {};
    Object.keys(autres).forEach(function (nom) { pose(nom, autres[nom] || []); });
    return tables;
  }

  // ══ LE PROFIL (chantier 46 §2) ═══════════════════════════════════════════
  //
  // Une ligne, la sienne. `profiles_select_own` est `auth.uid() = id` : ce
  // `.eq('id', …)` ne cloisonne rien — le RLS s'en charge — il désigne
  // simplement la ligne qu'on veut, parce que `maybeSingle` sur une table qui
  // en rendrait deux serait une erreur qu'on ne veut pas courir.
  //
  // `maybeSingle` et pas `single` : AUCUN TRIGGER NE CRÉE LA LIGNE. Relevé sur
  // `pg_trigger` — il n'y a rien sur `auth.users`. Un compte tout neuf n'a donc
  // pas de profil, et `single` ferait remonter une erreur là où la bonne réponse
  // est « pas encore ».
  // ⚠️ `rythme_progression` DEPUIS 48b-4. Elle existe en base depuis `v2_046`
  // avec un défaut `normal`, et PostgREST ne renvoie QUE ce qu'on nomme :
  // omise, elle vaudrait `undefined` à chaque lecture, l'écran afficherait
  // toujours « Normal », et le choix de l'utilisateur disparaîtrait à chaque
  // rechargement — sans une erreur, sans une trace. Même piège pour `phase` et
  // `phase_depuis` (49-U11, `v2_051`) : omises, la phase serait toujours lue
  // « maintien ».
  //
  // 60-1 — `mode_entrainement`, `unites`, `niveau_declare` et `jours_vises` ne
  // sont plus lues ni écrites ; ces quatre colonnes ont été supprimées de la base
  // le 18/12/2026 (SCHEMA-REEL, delta du 18/12/2026).
  var COLONNES_PROFIL =
    'id, username, bio, sexe, date_naissance, ' +
    // 23/12/2026 — `tier` (member | premium) : LU seulement, jamais écrit (un trigger le remet à sa valeur pour un non-admin ; `CHAMPS_ECRITS` ne le contient pas). C'est la SEULE source de l'accès à l'IA (`Profil.accesALIA`, et `demander-coach` le revérifie).
    'tier, ' +
    'anciennete, debutant_fin, anciennete_choisie_le, intention, rythme_progression, phase, phase_depuis, materiel, ' +
    'lest_reponse, lest_reponse_le, ' +
    // 127 (`v2_099`, MOTEUR §9.17 bis) — la réponse à la carte « marche suivante ». FACULTATIVE : ci-dessous.
    'marche_reponses, ' +
    // 131 (`v2_101`, ECRAN §3 ter.5) — « Je ne sais plus » : les groupes refusés de « Ce qui manque à tes séances »
    // (« slug:colonne »). Dans la lecture principale : la migration passe avant la fusion.
    'completer_refus, ' +
    'seances_par_semaine, duree_seance_min, ' +
    // 60-2a (`v2_065`) — le questionnaire du coach. Omises ici, elles seraient
    // écrites mais jamais relues, et `profil = rendu` les effacerait de l'état
    // local après le premier envoi : le piège de `rythme_progression` et de
    // `phase`. `programme_choix` depuis 60-3 (l'écran 8) ; `zone_force_reponse*` n'y est PAS.
    'objectif, objectif_depuis, priorites, temps_reponse, historique_declare, ' +
    'phase_confirmee_le, questionnaire_fait_le, programme_choix, ' +
    // 60-4 (`v2_066`) — le programme construit : écrites, donc relues (le même piège).
    'exercices_ecartes, programme_construit_dossier, programme_construit_le, carte_cycles_le, ' +
    // 64B (`v2_068`, NOT NULL DEFAULT true) — l'interrupteur du jeu : écrit, donc relu (le même piège).
    'jeu_actif, ' +
    // 87 (`v2_078`) — le social : le compte privé (NOT NULL DEFAULT true), et le niveau et le titre du jeu
    // que l'app publie (`jeu_niveau`, `jeu_titre`). Écrits, donc relus (le même piège).
    // 24/12/2026 — `titre_actif` : le titre que la personne a choisi de porter (`Insolites.titrePorte`). Une colonne de la v1, vide partout : obligatoire, donc.
    'compte_prive, jeu_niveau, jeu_titre, titre_actif, ' +
    // 104 (`v2_086`) — les bilans déjà annoncés. Écrite, donc relue (le même piège). FACULTATIVE : ci-dessous.
    'bilans_annonces, ' +
    // 108 (`v2_088`) — ma salle (MOTEUR §10 bis). FACULTATIVE aussi : absente, la salle n'est pas déclarée.
    // 136 (audit du 16/10, 03 #18) — `onboarding_completed` n'est plus lue ni écrite : la colonne reste en base.
    'ma_salle, ' +
    // 160 (`v2_112`) — l'accord à « Demander au coach ». FACULTATIVE : absente, le profil se lit sans elle.
    'assistant_accord_a, ' +
    // 188-1 (`v2_118`) — les réponses aux cartes de la semaine. FACULTATIVE : absente, le profil se lit sans elle.
    'cartes_semaine, ' +
    // 194-1 (`v2_124`) — les zones raides (NULL : pas répondu, `{}` : aucune). FACULTATIVE : absente, le profil se lit sans elle.
    'zones_raides, ' +
    // 195 (`v2_125`) — le départ de la calisthénie. FACULTATIVE : absente, le profil se lit sans elle.
    'depart_calisthenie, ' +
    // 225 (`v2_129`) — les objectifs en entretien. FACULTATIVE : absente, le profil se lit sans elle.
    'objectifs_entretien, ' +
    // 242 (`v2_131`) — les notes d'exercice épinglées ou retirées (`{ slug: { texte | masquee, a } }`). FACULTATIVE : absente, le profil se lit sans elle.
    'notes_exercices, ' +
    // 250 (`v2_137`, L9) — « Lire mes notes » : l'accord (timestamptz, NULL = pas d'accord ou retiré) et la question posée (la même, qui ne
    // revient jamais après « Non merci »). FACULTATIVES : absentes, la fonction est simplement inactive.
    'notes_ia_accord_a, notes_ia_question_a, ' +
    // 11/12/2026 — « Parler au coach » : l'accord (timestamptz NULL). FACULTATIVE : absente, le profil se lit sans elle.
    'coach_parler_accord_a, ' +
    // 30/12/2026 (`v2_212`) — l'accord pour les mesures du corps, « Pas maintenant », et le dernier retrait (écrit par `mesures_retirer` seule).
    'mesures_accord_a, mesures_question_a, mesures_retrait_a, ' +
    // 12/12/2026 — le contrat Winter Arc (jsonb NULL, v2_159). FACULTATIVE : absente, le profil se lit sans elle.
    'winter_arc, ' +
    // 17/12/2026 (`v2_132`, jsonb NULL) — ce que la personne passe dans « Ton année » : écrite, donc relue (le même piège). FACULTATIVE : ci-dessous.
    'bilan_corps, ' +
    // 13/12/2026 — « Comment veux-tu travailler tes muscles ? » (text NULL, CHECK leger · standard · charge). FACULTATIVE : absente, le profil se lit sans elle.
    'volume_programme, ' +
    // 14/12/2026 — la figure visée (text NULL). FACULTATIVE : absente, le profil se lit sans elle.
    'figure_visee, ' +
    // 15/12/2026 — le matériel exercice par exercice (jsonb NULL, v2_164). FACULTATIVE : absente, le profil se lit sans elle.
    'reglages_exercices, ' +
    // 23/12/2026 — ce qu'un inconnu voit dans Découvrir (text NULL, v2_167). FACULTATIVE : absente, le profil se lit sans elle.
    'apercu_inconnus, ' +
    'format_semaine, ' +
    'isolations_en_plus, ' +
    // 23/12/2026 — le choix des supersets et les paires séparées (jsonb NULL, v2_173). FACULTATIVE : absente, le profil se lit sans elle.
    'supersets';

  // ⚠️ 104 — UNE COLONNE FACULTATIVE NE CASSE JAMAIS LE PROFIL (le défaut de #418). Nommer une colonne que la base
  // n'a pas encore (migration pas lancée) fait échouer la lecture ENTIÈRE (`42703`, « column … does not exist ») et
  // l'écriture ENTIÈRE (`PGRST204`, « Could not find the '…' column ») : plus de profil, et un envoi retenté sans fin.
  // Une colonne de cette liste n'est qu'un confort (l'appareil garde sa propre mémoire) : si la base dit qu'elle
  // n'existe pas, elle quitte la lecture et l'écriture POUR LA SESSION, et la même requête repart une fois sans elle.
  // La migration lancée, le prochain démarrage la reprend. Une colonne obligatoire n'entre JAMAIS ici.
  var COLONNES_FACULTATIVES = ['bilans_annonces', 'ma_salle', 'marche_reponses', 'assistant_accord_a', 'cartes_semaine', 'zones_raides', 'depart_calisthenie', 'objectifs_entretien', 'notes_exercices', 'notes_ia_accord_a', 'notes_ia_question_a', 'coach_parler_accord_a', 'mesures_accord_a', 'mesures_question_a', 'mesures_retrait_a', 'winter_arc', 'bilan_corps', 'volume_programme', 'figure_visee', 'reglages_exercices', 'apercu_inconnus', 'isolations_en_plus', 'supersets', 'format_semaine'];
  var PROFIL = facultatives(COLONNES_FACULTATIVES);
  function colonnesProfil() {
    return COLONNES_PROFIL.split(', ').filter(function (c) { return !PROFIL.absentes[c]; }).join(', ');
  }

  async function monProfil(id) {
    for (;;) {
      var r = await client().from('profiles').select(colonnesProfil()).eq('id', id).maybeSingle();
      var absente = PROFIL.absente(r.error);
      if (absente) { PROFIL.marquer(absente); continue; }   // une fois par colonne : la boucle finit
      if (r.error) throw r.error;
      return r.data || null;
    }
  }

  // `upsert` plutôt qu'`insert` puis `update` : c'est la même écriture dans les
  // deux cas, et le profil d'un compte neuf n'existe pas encore. `id` est la
  // clé primaire, donc le conflit est exactement celui qu'on veut écraser.
  //
  // ⚠️ `champs` EST DÉJÀ FILTRÉ PAR `THProfil.champsEcrits` chez l'appelant —
  // `is_admin`, `tier` et les visibilités ne traversent pas cette fonction.
  async function enregistrerProfil(id, champs) {
    for (;;) {
      var ligne = Object.assign({ id: id }, PROFIL.sans(champs), { updated_at: new Date().toISOString() });
      var r = await client().from('profiles').upsert(ligne, { onConflict: 'id' })
        .select(colonnesProfil()).single();
      var absente = PROFIL.absente(r.error);
      if (absente) { PROFIL.marquer(absente); continue; }   // la même ligne, sans elle (rien n'a été écrit)
      if (r.error) throw r.error;
      return r.data;
    }
  }

  // ── « Ce pseudo est-il pris ? » ──────────────────────────────────────────
  //
  // ⚠️ CETTE QUESTION NE PEUT PAS SE POSER EN SELECT, ET C'EST VÉRIFIÉ.
  //   · `profiles_select_own` restreint le SELECT à `auth.uid() = id` — la ligne
  //     de quelqu'un d'autre ne remonte JAMAIS ;
  //   · la vue `public_profiles` est en `security_invoker=on`, donc soumise au
  //     même RLS, et `anon` n'a aucun GRANT dessus ;
  //   · à l'inscription il n'y a pas encore de session du tout.
  // Un `select … where username = …` rendrait donc « zéro ligne » pour un pseudo
  // PRIS. Répondre « libre » là-dessus serait affirmer le contraire de la
  // vérité : on ne le fait pas.
  //
  // La seule réponse juste vient du serveur, par une fonction SECURITY DEFINER.
  // Tant qu'elle n'existe pas, PostgREST répond PGRST202 et on rend `null` —
  // « on ne sait pas » — ce que `THProfil.verdictPseudo` traduit par un silence.
  // Le disjoncteur évite de reposer la question à chaque frappe une fois la
  // réponse connue comme indisponible.
  var pseudoSansReponse = false;

  async function pseudoPris(nom) {
    if (pseudoSansReponse || !nom) return null;
    var r = await client().rpc('pseudo_libre', { nom: nom });
    if (r.error) {
      // 404 de fonction, ou refus de droit : la question n'a pas de réponse, et
      // elle n'en aura pas de la session. Tout autre échec (réseau) reste
      // ponctuel et sera reposé à la frappe suivante.
      if (r.error.code === 'PGRST202' || r.error.code === '42883' ||
          r.error.code === '42501') pseudoSansReponse = true;
      return null;
    }
    if (typeof r.data !== 'boolean') return null;
    return !r.data;
  }

  // Droit à l'oubli. La fonction existe en base depuis la v1
  // (`delete_user_complete_data(target_user_id uuid)`), et c'est ELLE qui sait
  // ce qui part — pas ce fichier. On ne réécrit pas une suppression en
  // plusieurs DELETE côté client : c'est exactement ainsi qu'on en oublie un.
  async function supprimerCompte(id) {
    // Les fichiers du stockage ne partent pas avec les lignes : on les retire d'abord. Dans l'autre ordre,
    // une coupure laisserait des photos que plus personne ne peut effacer. Un échec arrête tout : le compte et les séances
    // restent, seules des photos ont pu partir, et la personne recommence.
    await retirerFichiersDuCompte(id);
    var r = await client().rpc('delete_user_complete_data', { target_user_id: id });
    if (r.error) throw r.error;
  }

  // ══ LE SOCIAL (87, SOCIAL-V1, migration `v2_078`) ═════════════════════════
  //
  // ⚠️ LES AUTRES NE SE LISENT QUE PAR LES FONCTIONS DE LA BASE : elles ne
  // rendent que les colonnes autorisées (jamais poids de corps, note, RPE,
  // ressenti, douleur) et appliquent les cercles et les blocages côté serveur.
  // Aucune lecture directe de `sessions`, `sets` ou `profiles` d'autrui.
  // ⚠️ 107 (SOCIAL-V1 §8) — LES GESTES PASSENT PAR LA FILE : les écrivains
  // ci-dessous (`sAbonner` … `retirerReaction`, `gesteDeGuilde`) ne sont
  // appelés que par la vidange (`app.js`, `executer` → `executerGesteSocial`).
  // Un geste fait hors ligne part au retour du réseau, comme une séance.
  // ⚠️ 117 (audit du 16/10, 06 #3) — `rpc` NE FAIT QUE LIRE. Les fonctions de la base qui ÉCRIVENT ont chacune leur
  // écrivain au registre des écritures (`v2-architecture`) : `gesteDeGuilde` (guilde, par la file), `groupeEcrire`
  // (groupe, en direct). Les appeler par ici est refusé : la garde ne verrait pas l'écriture.
  // ⚠️ 121 (audit du 16/10/2026, 05 #18) — CE QUE L'APP LIT D'UN AUTRE COMPTE PASSE PAR UN INSPECTEUR, quand l'app en
  // pose un (`inspecterLectures`) : la garde de développement (`THPlan.creerGarde`, hors production) y vérifie qu'aucune
  // donnée interdite n'arrive (`Social.champsInterditsDans` : poids de corps, note, RPE, ressenti, douleur). Les
  // fonctions du social, de la guilde et du groupe sont les seules lectures d'un autre compte. En production, aucun
  // inspecteur : rien ne change. Un inspecteur qui lève ne casse jamais la lecture.
  var inspecteurLectures = null;
  function inspecterLectures(fn) { inspecteurLectures = typeof fn === 'function' ? fn : null; }
  var LECTURE_D_UN_AUTRE = /^(social|guilde|groupe)_/;
  async function rpc(nom, args) {
    if (GESTES_GUILDE.indexOf(nom) >= 0 || GESTES_GROUPE.indexOf(nom) >= 0) {
      throw { code: '42501', message: '« rpc » ne lit que ; « ' + nom + ' » écrit' };
    }
    var r = await client().rpc(nom, args || {});
    if (r.error) throw r.error;
    if (inspecteurLectures && LECTURE_D_UN_AUTRE.test(nom)) {
      try { inspecteurLectures(nom, r.data); } catch (e) { /* la garde ne casse jamais une lecture */ }
    }
    return r.data;
  }
  async function socialProfil(pseudo) {
    var d = await rpc('social_profil', { p_pseudo: pseudo });
    return (Array.isArray(d) ? d[0] : d) || null;
  }
  async function socialRechercher(debut) { return (await rpc('social_rechercher', { p_debut: debut })) || []; }
  // Signaler un compte (v2_160) : une écriture, hors de `rpc` qui ne lit que ; la base borne à 10 par jour (`signalement_plafond`).
  async function socialSignaler(pseudo, motif, mot) {
    var r = await client().rpc('social_signaler', { p_pseudo: pseudo, p_motif: motif, p_mot: mot || null });
    if (r.error) throw r.error;
    return true;
  }
  // Signaler UN commentaire (v2_169) : le serveur retrouve l'auteur et copie le texte ; je n'envoie que l'identifiant. Même plafond du jour.
  async function socialSignalerCommentaire(id, motif, mot) {
    var r = await client().rpc('social_signaler_commentaire', { p_commentaire: id, p_motif: motif, p_mot: mot || null });
    if (r.error) throw r.error;
    return true;
  }
  // Signaler UN message du groupe (v2_187) : le serveur copie le texte, le message, lui, s'efface.
  async function socialSignalerMessage(id, motif, mot) {
    var r = await client().rpc('social_signaler_message', { p_message: id, p_motif: motif, p_mot: mot || null });
    if (r.error) throw r.error;
    return true;
  }
  // Signaler UNE photo ou UNE vidéo (v2_177) : le serveur retrouve l'auteur et le fichier ; le média ne me sera plus montré.
  async function socialSignalerMedia(id, motif, mot) {
    var r = await client().rpc('social_signaler_media', { p_media: id, p_motif: motif, p_mot: mot || null });
    if (r.error) throw r.error;
    return true;
  }
  async function socialFil() { return (await rpc('social_fil')) || []; }
  // v2_162 (19/12/2026) — LE FIL COMPLET : mes séances et celles que je suis, avec légende, photos (chemins), noms de ceux qui ont réagi
  // (vus de moi : jamais un inconnu) et nombre de commentaires. `null` tant que la fonction n'existe pas : le fil retombe sur `social_fil`.
  async function socialFilComplet() {
    try { return (await rpc('social_fil_complet')) || []; }
    catch (e) { if (e && (e.code === 'PGRST202' || e.code === '42883')) return null; throw e; }
  }
  // v2_165 — l'Activité : ce qui s'est passé autour de moi (demandes, nouveaux abonnés, réactions, commentaires, réponses), 30 jours.
  async function socialActivite() { return (await rpc('social_activite')) || []; }
  // « Tout lu » : la base ne garde que « lu jusqu'à » (`activite_vue_le`), rien d'autre.
  async function socialActiviteVue() {
    var r = await client().rpc('social_activite_vue');
    if (r.error) throw r.error;
  }
  // v2_166 — Découvrir : les séances récentes des profils publics que je ne suis pas encore (la base borne tout : 30 jours, 50 lignes).
  async function socialDecouvrir() { return (await rpc('social_decouvrir')) || []; }
  // v2_165 — les invitations à jeton : un lien à usage unique, 7 jours, révocable. La base borne (5 en attente, 20 par jour).
  async function invitationCreer() {
    var r = await client().rpc('invitation_creer');
    if (r.error) throw r.error;
    return r.data;
  }
  async function invitationRevoquer(jeton) {
    var r = await client().rpc('invitation_revoquer', { p_code: jeton });
    if (r.error) throw r.error;
  }
  // La liste d'attente (`liste-attente.js`, v2_200) : sans session. La base ne rend jamais une ligne ; le cle de l'écran permet seul de
  // corriger ou de retirer. L'inscription passe par `functions/api/liste.js`, qui fait vérifier `jeton` (anti-robot) avant d'écrire (v2_206).
  async function listeInscrire(cle, r, jeton) {
    var x = await racine.fetch('/api/liste', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({}, r, { cle: cle, preuve: jeton })) });
    if (x.status === 204) return;
    var corps = await x.json().catch(function () { return null; });
    throw new Error((corps && corps.erreur) || 'indisponible');
  }
  async function listeRetirer(cle) {
    var x = await client().rpc('liste_attente_retirer', { p_cle: cle });
    if (x.error) throw x.error;
  }

  // Ce que l'invité voit avant de répondre : le pseudo de l'invitant et si le lien est encore bon (`null` : lien inconnu).
  async function invitationLire(jeton) {
    var l = (await rpc('invitation_lire', { p_code: jeton })) || [];
    return l.length ? { pseudo: l[0].pseudo, valide: !!l[0].valide } : null;
  }
  // Utiliser le lien = demander à suivre l'invitant ; rend le statut (`accepte` | `demande`), `null` si le lien n'est plus bon.
  // `choix` : « mutuel » (l'invitant te suit aussi, une fois qu'il a confirmé) ou « suivre » (seulement toi).
  async function invitationUtiliser(jeton, choix) {
    var r = await client().rpc('invitation_utiliser', { p_code: jeton, p_choix: choix === 'mutuel' ? 'mutuel' : 'suivre' });
    if (r.error) throw r.error;
    return r.data || null;
  }
  // Les commentaires d'une séance, avec les pseudos (`commentaires_seance`, v2_163) : la base ne rend que ce que je peux voir
  // (séance visible, auteur non bloqué). Une réponse porte `parent_id` (le commentaire de tête) et `repond_a_pseudo` (à qui).
  async function commentairesDe(sessionId) { return (await rpc('commentaires_seance', { p_session: sessionId })) || []; }
  // Écrire passe par `commenter` (la base borne : 280 signes, aucun lien, cadence, accès) ; on ne fait jamais d'INSERT direct.
  async function commenter(sessionId, texte, parentId) {
    var r = await client().rpc('commenter', { p_session: sessionId, p_texte: texte, p_parent: parentId || null });
    if (r.error) throw r.error;
    return r.data;
  }
  async function supprimerCommentaire(id) {
    var r = await client().rpc('commentaire_supprimer', { p_id: id });
    if (r.error) throw r.error;
    return true;
  }
  // ── Photos et vidéo de séance (bucket privé « seances », dossier = id de l'auteur ; une ligne de `seance_photos` par fichier) ──
  // La vidéo arrive déjà réduite (`THVideo.preparer`) ; ici elle suit le même chemin qu'une photo.
  // Réduite SUR L'APPAREIL : 1280 px au plus, WebP (JPEG à défaut), sans aucune métadonnée (le canvas redessine : EXIF, GPS et date
  // disparaissent). Supabase gratuit = 1 Go : ~200 Ko par photo.
  async function reduirePhoto(fichier, maxPx) {
    var max = maxPx || 1280;
    var bmp = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
    var k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    if (bmp.close) bmp.close();
    var blob = await new Promise(function (ok) { c.toBlob(ok, 'image/webp', 0.8); });
    if (!blob || blob.type !== 'image/webp') blob = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.82); });
    if (!blob) throw new Error('Photo illisible');
    return blob;
  }
  // La séance doit exister en base avant ses photos (la file d'attente l'y pose) : on l'attend un moment, sinon on rend `false`.
  async function seanceEnLigne(sessionId, tentatives) {
    for (var i = 0; i < (tentatives || 20); i++) {
      var r = await client().from('sessions').select('id').eq('id', sessionId).limit(1);
      if (!r.error && r.data && r.data.length) return true;
      await new Promise(function (ok) { setTimeout(ok, 2000); });
    }
    return false;
  }
  // Le stockage refuse un nom déjà pris (409). Le nom venant de l'identifiant du média, ce fichier est le bon : un essai d'avant l'a
  // envoyé, il ne manque que sa ligne. (Écraser, `upsert`, est refusé : aucune règle ne permet de modifier un fichier.)
  function fichierDejaEnvoye(erreur) { return String(erreur.statusCode || erreur.status) === '409'; }
  async function mediaEnLigne(chemin) {
    var r = await client().from('seance_photos').select('chemin').eq('chemin', chemin).limit(1);
    if (r.error) throw r.error;
    return !!(r.data && r.data.length);
  }
  // 30/12/2026 — supprimer retire le fichier PUIS sa ligne (`retirerPhotoSeance`). Un fichier que ce téléphone a su en ligne et qui n'y est plus a
  // donc été supprimé, ici ou ailleurs : le renvoyer le republierait. Une lecture qui échoue remonte : on ne décide rien sans savoir.
  async function fichierSupprime(chemin) {
    var ou = chemin.lastIndexOf('/'), nom = chemin.slice(ou + 1);
    var r = await client().storage.from('seances').list(chemin.slice(0, ou), { limit: 1000 });
    if (r.error) throw r.error;
    return !(r.data || []).some(function (f) { return f.name === nom; });
  }
  // `p.depose` : son fichier a été déposé par un essai d'avant ; `p.noterDepot(oui)` le retient sur le téléphone.
  async function envoyerPhotosSeance(sessionId, moi, photos) {
    var faites = 0;
    for (var i = 0; i < photos.length; i++) {
      var p = photos[i];
      var ext = { 'image/webp': 'webp', 'video/mp4': 'mp4' }[p.blob.type] || 'jpg';
      // Le nom vient de l'identifiant du média (`p.id`) : un renvoi après une coupure retombe sur le MÊME fichier et la MÊME ligne.
      var chemin = moi + '/' + sessionId + '/' + (p.id || (i + '-' + Date.now())) + '.' + ext;
      if (p.depose && await fichierSupprime(chemin)) { if (p.apres) await p.apres(); continue; }
      var up = await client().storage.from('seances').upload(chemin, p.blob, { contentType: p.blob.type });
      if (up.error && !fichierDejaEnvoye(up.error)) throw up.error;
      if (p.noterDepot && !p.depose) await p.noterDepot(true);
      if (!(await mediaEnLigne(chemin))) {
        var ligne = { session_id: sessionId, user_id: moi, chemin: chemin, ordre: p.ordre != null ? p.ordre : i, selfie: !!p.selfie };
        if (p.genre === 'video') { ligne.genre = 'video'; ligne.duree_s = p.duree_s; }   // une photo est le défaut de la base
        var ins = await client().from('seance_photos').insert(ligne);
        // Une erreur ne dit pas que la ligne manque (la réponse a pu se perdre) : on relit. Absente = le fichier ne reste pas sans
        // ligne ; illisible = on ne touche à rien, le prochain essai reprendra.
        if (ins.error && !(await mediaEnLigne(chemin))) {
          // Noté AVANT de le retirer : ce retrait-là n'est pas une suppression. Pas noté (téléphone plein), le fichier reste, l'essai suivant le retrouve.
          if (!p.noterDepot || await p.noterDepot(false)) await client().storage.from('seances').remove([chemin]);
          throw ins.error;
        }
      }
      if (p.apres) await p.apres();   // le média est en ligne : l'appelant le sort de sa file
      faites++;
    }
    return faites;
  }
  // Mes photos et vidéos en ligne (`genre` : un seul des deux), les vidéos d'abord, puis la plus ancienne : pour choisir quoi retirer.
  async function mesMedias(moi, genre) {
    var q = client().from('seance_photos').select('chemin, genre, duree_s, cree_le, sessions(titre, debut)').eq('user_id', moi);
    var r = await (genre ? q.eq('genre', genre) : q).order('genre', { ascending: false }).order('cree_le');
    if (r.error) throw r.error;
    return r.data || [];
  }
  function mesVideos(moi) { return mesMedias(moi, 'video'); }
  // v2_192 — la place prise par mes fichiers : { octets, max, tout_plein }. Illisible, `null` : on tente l'envoi, la base tranche.
  async function maPlaceMedias() {
    try { return await rpc('ma_place_medias'); } catch (e) { return null; }
  }
  // La base refuse la 21e vidéo (`media_controle`, v2_177).
  function plafondDeVideos(erreur) { return !!erreur && String(erreur.message || '').indexOf('video_plafond') >= 0; }
  // Retirer un fichier de séance : le fichier d'abord, la ligne ensuite. Une erreur remonte (rien n'est dit « supprimé » à moitié) ;
  // retirer un fichier déjà absent ne fait pas d'erreur, donc la personne peut recommencer.
  async function retirerPhotoSeance(chemin) {
    var f = await client().storage.from('seances').remove([chemin]);
    if (f.error) throw f.error;
    var l = await client().from('seance_photos').delete().eq('chemin', chemin);
    if (l.error) throw l.error;
  }
  async function retirerFichiersDeSeance(sessionId) {
    var r = await client().from('seance_photos').select('chemin').eq('session_id', sessionId);
    if (r.error) throw r.error;
    var chemins = (r.data || []).map(function (x) { return x.chemin; });
    if (!chemins.length) return;
    var f = await client().storage.from('seances').remove(chemins);
    if (f.error) throw f.error;
  }
  // Tout le dossier de la personne (`<id>/<séance>/<fichier>`) : on LISTE le stockage plutôt que de lire `seance_photos`, pour attraper
  // aussi un fichier envoyé dont la ligne n'a jamais été écrite.
  async function retirerFichiersDuCompte(id) {
    var chemins = [];
    var dossier = await client().storage.from('seances').list(id, { limit: 1000 });
    if (dossier.error) throw dossier.error;
    for (var i = 0; i < (dossier.data || []).length; i++) {
      var e = dossier.data[i];
      if (e.id) { chemins.push(id + '/' + e.name); continue; }   // un fichier posé à la racine (pas de séance)
      var sous = await client().storage.from('seances').list(id + '/' + e.name, { limit: 1000 });
      if (sous.error) throw sous.error;
      (sous.data || []).forEach(function (f) { if (f.id) chemins.push(id + '/' + e.name + '/' + f.name); });
    }
    for (var j = 0; j < chemins.length; j += 100) {
      var f = await client().storage.from('seances').remove(chemins.slice(j, j + 100));
      if (f.error) throw f.error;
    }
  }
  // Des adresses signées (1 h) pour des chemins du bucket privé : { chemin: url }.
  async function urlsPhotos(chemins) {
    var out = {};
    if (!chemins || !chemins.length) return out;
    var r = await client().storage.from('seances').createSignedUrls(chemins, 3600);
    if (r.error) throw r.error;
    (r.data || []).forEach(function (l) { if (l.signedUrl) out[l.path] = l.signedUrl; });
    return out;
  }
  async function socialLiens() { return (await rpc('social_liens')) || []; }
  async function socialRecordsSeance(id) { return (await rpc('social_records_seance', { p_session: id })) || []; }
  // v2_204 — les records de plusieurs séances en une lecture : `{ session_id: lignes }`, une ligne de base par séance (jamais coupée à 1 000).
  // `null` tant que la fonction n'existe pas : une séance à la fois.
  async function recordsEnsemble(nom, ids) {
    try {
      var out = {};
      ((await rpc(nom, { p_sessions: ids })) || []).forEach(function (l) { out[l.session_id] = l.records || []; });
      return out;
    } catch (e) { if (e && (e.code === 'PGRST202' || e.code === '42883')) return null; throw e; }
  }
  function socialRecordsSeances(ids) { return recordsEnsemble('social_records_seances', ids); }
  function guildeRecordsSeances(ids) { return recordsEnsemble('guilde_records_seances', ids); }
  async function socialCalendrier(userIdCible, de, a) {
    return (await rpc('social_calendrier', { p_user: userIdCible, p_de: de, p_a: a })) || [];
  }
  async function socialDetailSeance(id) { return (await rpc('social_detail_seance', { p_session: id })) || []; }
  // ══ L'ANNUAIRE DES SALLES (24/12/2026, v2_193) ══
  // Mes rattachements (`salles_perso`), écrits par la file ; `cle` est GÉNÉRÉE, jamais envoyée.
  var COLONNES_SALLES = 'texte, lien, reference, libelle, depuis, modifie_le';
  async function mesSalles() {
    var r = await client().from('salles_perso').select(COLONNES_SALLES);
    if (r.error) throw r.error;
    return r.data || [];
  }
  async function enregistrerSalle(ligne) {
    var r = await client().from('salles_perso').upsert(ligne, { onConflict: 'user_id,cle' });
    if (r.error) throw r.error;
  }
  // ══ CE QUI S'EST GAGNÉ (24/12/2026, v2_194) : succès insolites, marches d'heures, titres à porter ══
  // Une ligne par clé, 68 au plus. La base n'accorde que l'ajout et le changement de `lu` : la première date écrite reste. Donc deux pas, écrits par la file :
  // l'ajout, qui ignore une clé déjà là, puis « lu » sur les cartes retournées. Rejoué, rien ne change.
  async function mesInsolites() {
    var r = await client().from('insolites').select('cle, gagne_le, lu');
    if (r.error) throw r.error;
    return r.data || [];
  }
  async function enregistrerInsolites(lignes) {
    var r = await client().from('insolites').upsert(lignes, { onConflict: 'user_id,cle', ignoreDuplicates: true });
    if (r.error) throw r.error;
    var lues = lignes.filter(function (l) { return l.lu; }).map(function (l) { return l.cle; });
    if (!lues.length) return;
    r = await client().from('insolites').update({ lu: true }).in('cle', lues);
    if (r.error) throw r.error;
  }
  // Les salles ajoutées par les autres et moi, et les trois gestes dessus : en direct, jamais par la file (ils disent leur refus tout de suite).
  async function sallesAjoutees() { return (await rpc('salles_liste')) || []; }
  async function ajouterSalle(nom, ville) {
    var r = await client().rpc('salle_ajouter', { p_nom: nom, p_ville: ville });
    if (r.error) throw r.error;
    return r.data;
  }
  async function retirerSalle(id) {
    var r = await client().rpc('salle_retirer', { p_salle: id });
    if (r.error) throw r.error;
    return r.data === true;
  }
  async function signalerSalle(id, motif) {
    var r = await client().rpc('salle_signaler', { p_salle: id, p_motif: motif });
    if (r.error) throw r.error;
  }
  // Les salles des séances d'un ami mutuel : `{ session_id: { libelle, chez_moi } }`, vide pour tous les autres.
  async function socialSalles(ids) {
    var out = {};
    if (ids.length) ((await rpc('social_salles', { p_sessions: ids })) || []).forEach(function (l) { out[l.session_id] = l; });
    return out;
  }
  // social 3 (v2_144) — la STRUCTURE d'une séance d'un mutuel, sans aucune charge : `[{ exercise_slug, rang, type_serie, reps, duree_s,
  // groupe_superset, repos_s }]`, par rang ; vide si la séance n'est pas d'un mutuel, pas terminée ou privée. `null` tant que la fonction
  // n'existe pas (PGRST202 ou 42883) : « En faire une routine » ne s'affiche pas.
  async function socialStructureSeance(id) {
    try {
      return (await rpc('social_structure_seance', { p_session: id })) || [];
    } catch (e) {
      if (e && (e.code === 'PGRST202' || e.code === '42883')) return null;
      throw e;
    }
  }
  async function socialMesReactions(id) {
    var d = await rpc('social_mes_reactions', { p_session: id });
    var n = Number(Array.isArray(d) ? d[0] : d);
    return isFinite(n) ? n : 0;
  }
  // 89 (SOCIAL-V1 « Étage 2 », v2_079) — réservé aux mutuels, gardé par la base (`social_mutuel`).
  async function socialExercicesAmi(userIdCible) { return (await rpc('social_exercices_ami', { p_user: userIdCible })) || []; }
  // 23/12/2026 (v2_190) — les séries datées d'un ami sur ces exercices : un seul objet, la forme de `faits.carnetPartage`.
  async function socialSeriesCommunes(userIdCible, slugs) {
    return (await rpc('social_series_communes', { p_user: userIdCible, p_slugs: slugs })) || { seances: [], exercices: {} };
  }
  async function socialScoresForce(slug) { return (await rpc('social_scores_force', { p_slug: slug })) || []; }
  // 114 (v2_091) — la meilleure charge de mes mutuels sur 12 mois, lue dans leurs séances visibles (ceux qui ont un
  // score publié pour cet exercice) : `[{ user_id, charge_max }]`. `null` tant que la fonction n'existe pas (avant
  // v2_091 : PGRST202 ou 42883) — « Entre amis » ne s'affiche pas.
  async function socialMeilleuresCharges(slug) {
    try {
      return (await rpc('social_meilleures_charges', { p_slug: slug })) || [];
    } catch (e) {
      if (e && (e.code === 'PGRST202' || e.code === '42883')) return null;
      throw e;
    }
  }
  // 90 (SOCIAL-V1 « Guilde », v2_080) — tout passe par les fonctions de la base, qui gardent les règles (30 membres,
  // une guilde par personne, inviter un mutuel seulement, l'administration transmise au plus ancien).
  async function guildeMoi() { var d = await rpc('guilde_moi'); return (Array.isArray(d) ? d[0] : d) || null; }
  async function guildeMembres() { return (await rpc('guilde_liste_membres')) || []; }
  async function guildeInvitationsRecues() { return (await rpc('guilde_invitations_recues')) || []; }
  async function guildeSemaine() { var d = await rpc('guilde_semaine'); return (Array.isArray(d) ? d[0] : d) || null; }
  async function guildeProgression() { return (await rpc('guilde_progression')) || []; }
  async function guildeFil() { return (await rpc('guilde_fil')) || []; }
  async function guildeRecordsSeance(id) { return (await rpc('guilde_records_seance', { p_session: id })) || []; }
  // 107 — L'ÉCRIVAIN UNIQUE DES GESTES DE GUILDE, appelé par la vidange seulement (`executerGesteSocial`). Une
  // fonction de la base qui n'est pas un geste de guilde (`GESTES_GUILDE`) ne part pas par ici : un refus définitif.
  var GESTES_GUILDE = ['guilde_creer', 'guilde_modifier', 'guilde_inviter', 'guilde_repondre', 'guilde_quitter',
    'guilde_retirer_membre', 'guilde_transmettre', 'guilde_choisir_defi', 'guilde_choisir_rang'];
  async function gesteDeGuilde(nom, args) {
    if (GESTES_GUILDE.indexOf(nom) < 0) throw { code: '42501', message: 'geste de guilde inconnu : ' + nom };
    var r = await client().rpc(nom, args || {});
    if (r.error) throw r.error;
    return true;
  }
  // 91 (SOCIAL-V1 « Groupe », v2_082) — le groupe de séance : tout passe par les fonctions de la base, qui gardent les
  // règles (6 membres, mutuels seulement, un groupe à la fois, aucun blocage entre membres, messages ≤ 140 caractères
  // réservés aux membres). Le groupe ne porte que l'identifiant de ma séance, ma liste d'exercices et mon XP.
  async function groupeMoi() { var d = await rpc('groupe_moi'); return (Array.isArray(d) ? d[0] : d) || null; }
  async function groupeEtat() { return (await rpc('groupe_etat')) || []; }
  async function groupeDirect() { return (await rpc('groupe_direct')) || []; }
  async function groupeMessages() { return (await rpc('groupe_messages_lire')) || []; }
  async function groupeInvitationsRecues() { return (await rpc('groupe_invitations_recues')) || []; }
  async function groupeInvitationsEnvoyees() { return (await rpc('groupe_invitations_envoyees')) || []; }
  async function groupeRecap() { return (await rpc('groupe_recap')) || []; }
  async function groupeRecapSeance(session) {
    var d = await rpc('groupe_recap_seance', { p_session: session });
    return (Array.isArray(d) ? d[0] : d) || null;
  }
  // ⚠️ 117 (audit du 16/10, 06 #3) — L'ÉCRIVAIN UNIQUE DES GESTES DU GROUPE. Ils passaient par `rpc`, inscrite au
  // registre des écritures comme une LECTURE : la garde ne les voyait pas. Ils restent EN DIRECT, hors de la file —
  // le groupe est du temps réel, fait réseau présent, et « le direct est une décoration, jamais une dépendance »
  // (SOCIAL-V1 §7) ; les messages écrits hors ligne ont leur propre file (`grp.file`, app.js). Chacun est au
  // registre, avec ses appelants et sa raison.
  var GESTES_GROUPE = ['groupe_creer', 'groupe_inviter', 'groupe_annuler_invitation', 'groupe_repondre', 'groupe_publier',
    'groupe_envoyer', 'groupe_message_supprimer', 'groupe_fermer', 'groupe_quitter'];
  async function groupeEcrire(nom, args) {
    if (GESTES_GROUPE.indexOf(nom) < 0) throw { code: '42501', message: 'geste de groupe inconnu : ' + nom };
    var r = await client().rpc(nom, args || {});
    if (r.error) throw r.error;
    return r.data;
  }
  function groupeGeste(nom, args) { return groupeEcrire(nom, args).then(function () { return true; }); }
  function groupeCreer(session, exercices) { return groupeEcrire('groupe_creer', { p_session: session, p_exercices: exercices || [] }); }
  function groupeInviter(user) { return groupeGeste('groupe_inviter', { p_user: user }); }
  function groupeAnnulerInvitation(user) { return groupeGeste('groupe_annuler_invitation', { p_user: user }); }
  function groupeRejoindre(groupe, session, exercices) {
    return groupeGeste('groupe_repondre', { p_groupe: groupe, p_rejoindre: true, p_session: session, p_exercices: exercices || [] });
  }
  // 177 — « Non merci » : l'invitation s'efface, rien d'autre (`groupe_repondre` sans rejoindre).
  function groupeRefuser(groupe) {
    return groupeGeste('groupe_repondre', { p_groupe: groupe, p_rejoindre: false, p_session: null, p_exercices: null });
  }
  function groupePublier(exercices, xp) {
    return groupeGeste('groupe_publier', { p_exercices: exercices || null, p_xp: xp === undefined ? null : xp });
  }
  // 106 (v2_087) — le message part pour le groupe où il a été écrit, une seule fois (son identifiant, fabriqué par l'app).
  // v2_187 — effacer MON message, pour tout le monde. Déjà parti ou pas le mien : la base ne fait rien, sans erreur.
  function groupeSupprimerMessage(id) { return groupeGeste('groupe_message_supprimer', { p_id: id }); }
  function groupeEnvoyer(texte, groupe, id) {
    return groupeGeste('groupe_envoyer', { p_texte: texte, p_groupe: groupe || null, p_id: id || null });
  }
  function groupeFermer() { return groupeGeste('groupe_fermer', {}); }
  function groupeQuitter() { return groupeGeste('groupe_quitter', {}); }
  async function ecrire(promesse) { var r = await promesse; if (r.error) throw r.error; return true; }
  // `statut` est posé par la base (`demande`, ou `accepte` d'office vers un compte public).
  function sAbonner(moi, suivi) { return ecrire(client().from('abonnements').insert({ suiveur: moi, suivi: suivi })); }
  function retirerAbonnement(suiveur, suivi) {
    return ecrire(client().from('abonnements').delete().eq('suiveur', suiveur).eq('suivi', suivi));
  }
  function accepterDemande(suiveur, moi) {
    return ecrire(client().from('abonnements').update({ statut: 'accepte' }).eq('suiveur', suiveur).eq('suivi', moi));
  }
  // 89 — MES SCORES DE FORCE (`scores_force`, v2_079) : le score DOTS par exercice. ⚠️ NI LE POIDS DE CORPS NI LA
  // CHARGE NE SONT DANS CE CORPS (audit du 16/10/2026, prompt 114) : les lignes de `Social.scoresAPublier` (exercice,
  // score sur le poids flouté), et rien d'autre — la table n'a pas de colonne de poids (v2_079) et refuse la charge
  // (v2_091) ; avant v2_091 elle l'exige (23502) et l'app retire ses scores plutôt que de la donner. Le banc le
  // vérifie (faux-social, « fuites »).
  function publierScores(moi, scores) {
    if (!scores || !scores.length) return Promise.resolve(true);
    return ecrire(client().from('scores_force').upsert(scores.map(function (s) {
      return Object.assign({ user_id: moi }, s);
    }), { onConflict: 'user_id,exercise_slug' }));
  }
  // 30/12/2026 (`v2_212`) — « Retirer et effacer » : la base efface tout ou rien, chez la personne connectée, et rend ce qu'elle a effacé.
  async function retirerMesures() {
    exigerLaMain();
    var r = await client().rpc('mesures_retirer');
    if (r.error) throw r.error;
    return r.data;
  }
  function retirerScores(moi) { return ecrire(client().from('scores_force').delete().eq('user_id', moi)); }
  // 90 — MES NOMBRES DE GUILDE (`guilde_scores`, v2_080), déjà calculés sur l'appareil (`faits.scoresDeGuilde`) :
  // les colonnes de la table, et rien d'autre.
  //
  // ⚠️ 120 (D3, `v2_093`) — `series_semaine` et `series_moyenne` (le défi des séries de travail) sont FACULTATIVES, comme
  // les colonnes du profil (104) : tant que v2_093 n'est pas lancée, la base répond `PGRST204` ; elles quittent alors
  // l'écriture POUR LA SESSION et la même ligne repart une fois sans elles (rien n'a été écrit). Le défi par défaut reste
  // alors celui que la base dit (« seances »).
  // Les colonnes sont écrites une fois, dans `THSocial` (124, audit du 16/10/2026, 06 #16) : celle qui publie et celle
  // qui voit un changement disent les mêmes.
  function facultativesGuilde() { return racine.THSocial.COLONNES_GUILDE_FACULTATIVES; }
  function obligatoiresGuilde() {
    return racine.THSocial.COLONNES_GUILDE.filter(function (k) { return facultativesGuilde().indexOf(k) < 0; });
  }
  var GUILDE = facultatives(facultativesGuilde);
  async function publierScoresGuilde(moi, s) {
    for (;;) {
      var l = { user_id: moi };
      obligatoiresGuilde().forEach(function (k) { l[k] = s[k]; });
      facultativesGuilde().forEach(function (k) { if (!GUILDE.absentes[k] && s[k] !== undefined) l[k] = s[k]; });
      var r = await client().from('guilde_scores').upsert(l, { onConflict: 'user_id' });
      var absente = GUILDE.absente(r.error);
      if (absente) { GUILDE.marquer(absente); continue; }   // une fois par colonne : la boucle finit
      if (r.error) throw r.error;
      return true;
    }
  }
  // Mon poids ROND (10 kg près, décalage secret) pour que la base compte le tonnage à poids de corps de mes séances
  // visibles (v2_165 : `tonnage_seance`). Jamais le vrai poids. La colonne absente (migration pas lancée) : on ne dit rien.
  async function publierPoidsFlou(moi, kg) {
    var r = await client().from('profiles').update({ poids_flou_kg: kg }).eq('id', moi);
    if (r.error && CODES_COLONNE_ABSENTE.indexOf(r.error.code) < 0) throw r.error;
    return !r.error;
  }
  function bloquer(moi, autre) { return ecrire(client().from('blocages').insert({ bloqueur: moi, bloque: autre })); }
  function debloquer(moi, autre) {
    return ecrire(client().from('blocages').delete().eq('bloqueur', moi).eq('bloque', autre));
  }
  function reagir(sessionId, moi) {
    return ecrire(client().from('reactions_seance').insert({ session_id: sessionId, user_id: moi }));
  }
  function retirerReaction(sessionId, moi) {
    return ecrire(client().from('reactions_seance').delete().eq('session_id', sessionId).eq('user_id', moi));
  }

  var api = {
    toutesLesSeances: toutesLesSeances,
    inspecterLectures: inspecterLectures,
    seriesDepuis: seriesDepuis,
    seriesParIds: seriesParIds,
    seriesDesSeances: seriesDesSeances,
    seancesDejaEnBase: seancesDejaEnBase,
    tousLesExercices: tousLesExercices, enregistrerExercice: enregistrerExercice, supprimerExercice: supprimerExercice,
    toutesLesPesees: toutesLesPesees,
    enregistrerPesee: enregistrerPesee,
    ajouterPesees: ajouterPesees,
    mesChoixDeSemaine: mesChoixDeSemaine,
    mesMensurations: mesMensurations,
    mesInsolites: mesInsolites, enregistrerInsolites: enregistrerInsolites,
    mesSalles: mesSalles, enregistrerSalle: enregistrerSalle, sallesAjoutees: sallesAjoutees, ajouterSalle: ajouterSalle, retirerSalle: retirerSalle,
    signalerSalle: signalerSalle, socialSalles: socialSalles,
    enregistrerMensuration: enregistrerMensuration,
    etatDuWidget: etatDuWidget, poserLienDuWidget: poserLienDuWidget, ecrireApercuDuWidget: ecrireApercuDuWidget, retirerLeWidget: retirerLeWidget,
    lireReglagesNotifs: lireReglagesNotifs, poserReglagesNotifs: poserReglagesNotifs, appareilPushConnu: appareilPushConnu, unAppareilPush: unAppareilPush, poserAppareilPush: poserAppareilPush, quitterAppareilPush: quitterAppareilPush, quitterMesAutresAppareilsPush: quitterMesAutresAppareilsPush,
    ajouterErreursClient: ajouterErreursClient, ajouterRetourTesteur: ajouterRetourTesteur,
    mesObjectifs: mesObjectifs,
    enregistrerObjectif: enregistrerObjectif,
    retirerObjectif: retirerObjectif,
    tableAbsente: tableAbsente,
    parisObjectif: parisObjectif,
    enregistrerChoixDeSemaine: enregistrerChoixDeSemaine,
    aliasCommuns: aliasCommuns,
    mesAlias: mesAlias,
    exporterTout: exporterTout,
    enregistrerAlias: enregistrerAlias,
    mesZones: mesZones,
    enregistrerZone: enregistrerZone,
    mesModes: mesModes,
    enregistrerMode: enregistrerMode,
    parisDeSeance: parisDeSeance,
    seancesAvecPari: seancesAvecPari,
    parisEscalier: parisEscalier,
    parisProgramme: parisProgramme,
    mesBlocs: mesBlocs,
    enregistrerBloc: enregistrerBloc,
    enregistrerPrediction: enregistrerPrediction,
    recordsDepuis: recordsDepuis,
    compterRecords: compterRecords,
    ajouterRecords: ajouterRecords,
    observerPrediction: observerPrediction,
    mesRoutines: mesRoutines,
    etatDeRoutine: etatDeRoutine,
    enregistrerRoutine: enregistrerRoutine,
    rangerRoutines: rangerRoutines,
    renommerDossier: renommerDossier,
    supprimerRoutine: supprimerRoutine,
    majExercice: majExercice,
    enregistrerSeance: enregistrerSeance,
    supprimerSeance: supprimerSeance,
    remplacerSeries: remplacerSeries,
    seancesEnCours: seancesEnCours,
    refermerSeance: refermerSeance,
    aRetirerDe: aRetirerDe,
    rangsSansHeurt: rangsSansHeurt,
    seriesDeSeance: seriesDeSeance,
    compterSeances: compterSeances,
    compterSeries: compterSeries,
    monProfil: monProfil,
    enregistrerProfil: enregistrerProfil,
    pseudoPris: pseudoPris,
    supprimerCompte: supprimerCompte,
    socialProfil: socialProfil, socialRechercher: socialRechercher, socialSignaler: socialSignaler, socialSignalerCommentaire: socialSignalerCommentaire, socialSignalerMedia: socialSignalerMedia, socialSignalerMessage: socialSignalerMessage, socialFil: socialFil, socialFilComplet: socialFilComplet, socialActivite: socialActivite, socialDecouvrir: socialDecouvrir, socialActiviteVue: socialActiviteVue,
    invitationCreer: invitationCreer, invitationRevoquer: invitationRevoquer, invitationLire: invitationLire, listeInscrire: listeInscrire, listeRetirer: listeRetirer, invitationUtiliser: invitationUtiliser, commentairesDe: commentairesDe, commenter: commenter,
    supprimerCommentaire: supprimerCommentaire, reduirePhoto: reduirePhoto, seanceEnLigne: seanceEnLigne,
    envoyerPhotosSeance: envoyerPhotosSeance, mesVideos: mesVideos, mesMedias: mesMedias, maPlaceMedias: maPlaceMedias, plafondDeVideos: plafondDeVideos, retirerPhotoSeance: retirerPhotoSeance, urlsPhotos: urlsPhotos,
    socialLiens: socialLiens, socialRecordsSeance: socialRecordsSeance, socialRecordsSeances: socialRecordsSeances, socialCalendrier: socialCalendrier,
    socialDetailSeance: socialDetailSeance, socialStructureSeance: socialStructureSeance, socialMesReactions: socialMesReactions,
    sAbonner: sAbonner, retirerAbonnement: retirerAbonnement, accepterDemande: accepterDemande,
    bloquer: bloquer, debloquer: debloquer, reagir: reagir, retirerReaction: retirerReaction,
    socialExercicesAmi: socialExercicesAmi, socialSeriesCommunes: socialSeriesCommunes,
    socialScoresForce: socialScoresForce, socialMeilleuresCharges: socialMeilleuresCharges, publierScores: publierScores, retirerScores: retirerScores, retirerMesures: retirerMesures,
    guildeMoi: guildeMoi, guildeMembres: guildeMembres, guildeInvitationsRecues: guildeInvitationsRecues,
    guildeSemaine: guildeSemaine, guildeProgression: guildeProgression, guildeFil: guildeFil,
    guildeRecordsSeance: guildeRecordsSeance, guildeRecordsSeances: guildeRecordsSeances, gesteDeGuilde: gesteDeGuilde, GESTES_GUILDE: GESTES_GUILDE,
    publierScoresGuilde: publierScoresGuilde,
    publierPoidsFlou: publierPoidsFlou,
    groupeMoi: groupeMoi, groupeEtat: groupeEtat, groupeDirect: groupeDirect, groupeMessages: groupeMessages,
    groupeInvitationsRecues: groupeInvitationsRecues, groupeInvitationsEnvoyees: groupeInvitationsEnvoyees,
    groupeRecap: groupeRecap, groupeRecapSeance: groupeRecapSeance, groupeCreer: groupeCreer, groupeInviter: groupeInviter,
    groupeAnnulerInvitation: groupeAnnulerInvitation, groupeRejoindre: groupeRejoindre, groupeRefuser: groupeRefuser, groupePublier: groupePublier,
    groupeEnvoyer: groupeEnvoyer, groupeSupprimerMessage: groupeSupprimerMessage, groupeFermer: groupeFermer, groupeQuitter: groupeQuitter,
    // Exposée pour les tests : c'est la logique de pagination qu'il faut
    // pouvoir exercer sans réseau, pas les requêtes qui l'utilisent.
    paginerParCle: paginerParCle,
    trancheur: trancheur,
    PAGE: PAGE
  };

  racine.THDonnees = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
