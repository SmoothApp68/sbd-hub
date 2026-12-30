// v2/js/importhevy.js — 69 (ECRAN-PROFIL §2.4 quater) : lire ce que Hevy donne.
//
// Module PUR : aucun DOM, aucun réseau, aucune écriture. Il lit le texte que
// Hevy partage (« une séance → Partager → Copier », plusieurs à la suite) et
// l'export CSV (tout l'historique), et les deux rendent LA MÊME FORME de
// séance :
//
//   { titre, note, debut_local, fin_local, ref,
//     exercices: [{ nom, note, groupe_superset,
//                   series: [{ type_serie, charge_kg, reps, duree_s, distance_m, rpe }] }] }
//
// ⚠️ IL REPRODUIT `tests/unit/fixtures/ref69.py` RÈGLE POUR RÈGLE. C'est la
// lecture de l'import v1 (`js/import.js`, `parseHevySetLine` ; `js/engine.js`,
// `parseHevyDate`), constatée sur les vraies séances et comparée série par
// série à ce que la base porte déjà. Le code du v1 n'est pas repris : ses
// règles le sont, et pas une de plus.
//
// ⚠️ UN NOM INTROUVABLE RESTE INTROUVABLE. Le v1 devinait « au plus près » :
// une erreur fausserait les charges que le coach prescrit, sans que rien ne le
// montre. Ici un nom se trouve à l'identique (sans accents ni casse) ou il est
// « à rattacher », et c'est la personne qui choisit.
//
// Ce que le module ne fait PAS : écrire. La séance et ses séries partent par la
// file d'envoi (`app.js`), avec les identifiants tirés du nom
// (`THMoteur.idDImport`) ; `seanceAEcrire` ne fait que leur donner la forme que
// `THSeance.ligneSession` et `THSeance.lignes` savent envoyer.

(function (racine) {
  'use strict';

  // ── Les mots ────────────────────────────────────────────────────────────
  var MOIS = {
    janv: 1, janvier: 1, fevr: 2, fevrier: 2, mars: 3, avr: 4, avril: 4, mai: 5, juin: 6,
    juil: 7, juillet: 7, aout: 8, sept: 9, septembre: 9, oct: 10, octobre: 10, nov: 11,
    novembre: 11, dec: 12, decembre: 12,
    // 118 (audit du 16/10, 03 #12) — les mois d'un export réglé en ANGLAIS (« 16 Jun 2026, 10:24 »,
    // « Oct 2, 2026, 5:54 PM ») : seule la date du CSV change de langue, ses colonnes et ses types de série non.
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6,
    jul: 7, july: 7, aug: 8, august: 8, sep: 9, september: 9, october: 10, november: 11, december: 12
  };
  // Les mots qui ne sont QUE de l'anglais (« oct », « nov », « dec », « sept » valent dans les deux langues ; « am »
  // et « pm » aussi : le Hevy français les écrit) : une date illisible qui en porte un vient d'un Hevy réglé en
  // anglais, et l'écran le dit (`enAnglais`).
  var MOTS_ANGLAIS = /(^|[^a-z])(jan|january|feb|february|march|apr|april|may|jun|june|jul|july|aug|august|sep|september|october|november|december|at)([^a-z]|$)/;
  function erreurDate(texte) {
    var e = new Error('date illisible : ' + texte);
    if (MOTS_ANGLAIS.test(norme(texte))) e.enAnglais = true;
    return e;
  }
  // Les mois AFFICHÉS sont ceux du formateur unique (`modele.js`, registre des
  // notions) ; ceux d'au-dessus ne servent qu'à LIRE la date de Hevy.
  function Mo() { return racine.THModele; }

  // ⚠️ LA NORMALISATION DE LA BASE, À LA LETTRE. La colonne générée
  // `alias_exercice.alias_norme` vaut
  // `translate(lower(btrim(alias)), 'àâäéèêëîïôöùûüçœ', 'aaaeeeeiioouuuco')` :
  // un nom rattaché ici doit se retrouver là, sinon le rattachement d'hier ne
  // vaudrait pas pour l'import d'aujourd'hui.
  var AVEC = 'àâäéèêëîïôöùûüçœ', SANS = 'aaaeeeeiioouuuco';
  function norme(s) {
    var t = String(s === null || s === undefined ? '' : s).trim().toLowerCase();
    var out = '';
    for (var i = 0; i < t.length; i++) {
      var k = AVEC.indexOf(t[i]);
      out += k >= 0 ? SANS[k] : t[i];
    }
    return out;
  }

  // Un nombre lu dans ce que Hevy écrit — virgule ou point décimal — par LA
  // lecture des nombres de l'app (`THModele.lireNombre`, registre des notions).
  // ⚠️ Illisible, c'est une ERREUR (« 1.2.3 » n'est pas 1.2) : Python `float`
  // refuse, et une série à moitié lue fausserait la séance sans le dire.
  function nombreLu(x) {
    var v = Mo().lireNombre(x);
    if (v === null) throw new Error('nombre illisible : ' + x);
    return v;
  }
  // Un nombre tel que la base le rend (`trim_scale`) : 52, 31.5, 24.8.
  function nombre(x) {
    if (x === null || x === undefined) return null;
    return Math.round(nombreLu(x) * 1000) / 1000;
  }
  function entier(x) {
    var v = nombreLu(x);
    if (Math.floor(v) !== v || /[.eE]/.test(String(x))) throw new Error('entier illisible : ' + x);
    return v;
  }
  function dixieme(x) { return Math.round(x * 10) / 10; }
  var LIVRE = 0.45359237;
  function deux(n) { return (n < 10 ? '0' : '') + n; }

  // ── Le texte partagé ────────────────────────────────────────────────────
  var RE_DATE = /^le\s+[\p{L}\p{N}_]+,\s+([a-z]+)\.?\s+(\d{1,2}),\s+(\d{4})\s+a\s+(\d{1,2}):(\d{2})\s*(am|pm)$/u;
  var RE_SERIE = /^s[eé]rie\s+\d+\s*:\s*(.+)$/i;
  var RE_LIEN = /^https?:\/\/hevy\.com\/workout\/([A-Za-z0-9]+)/;
  // [Échauffement] → échauffement ; [Abandon] → DÉGRESSIVE (relevé 5 fois sur
  // 5 : une série plus légère juste après la dernière ; l'import du 19 au 25/09
  // les a rangées ainsi) ; [Échec] → échec ; tout autre crochet → travail.
  var TYPES_TEXTE = {
    echauffement: 'echauffement', abandon: 'degressive', degressive: 'degressive',
    drop: 'degressive', 'drop set': 'degressive', echec: 'echec'
  };

  function moisDe(mot) {
    if (!Object.prototype.hasOwnProperty.call(MOIS, mot)) throw new Error('mois illisible : ' + mot);
    return MOIS[mot];
  }
  // L'heure sur 24 h : « 5:54 pm » → 17 ; « 12:10 am » → 0 ; sans am/pm, telle quelle.
  function heure24(h, ap) {
    var n = Number(h);
    if (ap === 'pm' && n < 12) n += 12;
    if (ap === 'am' && n === 12) n = 0;
    return n;
  }

  // « Le mardi, sept. 22, 2026 à 5:12pm » → « 2026-09-22T17:12 » ; null sinon.
  function dateTexte(ligne) {
    var m = RE_DATE.exec(norme(ligne));
    if (!m) return null;
    var h = Number(m[4]);
    if (m[6] === 'pm' && h < 12) h += 12;
    if (m[6] === 'am' && h === 12) h = 0;
    return m[3] + '-' + deux(moisDe(m[1])) + '-' + deux(Number(m[2])) + 'T' + deux(h) + ':' + m[5];
  }

  // « 30s », « 5min 0s », « 5h 25min 5s » → secondes ; 0 → null.
  function duree(s) {
    var t = 0, re = /(\d+)\s*(h|min|s)\b/g, m;
    var unite = { h: 3600, min: 60, s: 1 };
    while ((m = re.exec(s)) !== null) t += Number(m[1]) * unite[m[2]];
    return t || null;
  }

  function serieTexte(brut) {
    var d = brut;
    var s = { type_serie: 'travail', charge_kg: null, reps: null, duree_s: null, distance_m: null, rpe: null };
    var m = /\[([^\]]+)\]/.exec(d);
    if (m) {
      var t = norme(m[1]);
      s.type_serie = Object.prototype.hasOwnProperty.call(TYPES_TEXTE, t) ? TYPES_TEXTE[t] : 'travail';
      d = d.slice(0, m.index) + d.slice(m.index + m[0].length);
    }
    m = /@\s*([\d.,]+)\s*rpe/i.exec(d);
    if (m) {
      s.rpe = nombre(m[1]);
      d = d.slice(0, m.index) + d.slice(m.index + m[0].length);
    }
    d = d.trim();
    m = /^([\d.,]+)\s*km\s*-\s*(.+)$/.exec(d);
    if (m) {
      s.distance_m = nombre(nombreLu(m[1]) * 1000);
      s.duree_s = duree(m[2]);
      return s;
    }
    // ⚠️ 118 (audit du 16/10, 03 #4) — UN SIGNE DEVANT LA CHARGE se lit tel qu'il est écrit : « +10 kg x 8 » (un
    // lest) vaut 10 kg, « -20 kg x 8 » (une aide) vaut −20 kg — l'aide est rangée en NÉGATIF en base (MOTEUR
    // §9.17). Sans signe, rien ne change. Le signe ne se DEVINE jamais (le type d'exercice ne le pose pas) : il est lu.
    // Avant, un seul signe faisait refuser tout le texte collé.
    m = /^([+-]?)\s*([\d.,]+)\s*(kg|lbs)\s*[x×]\s*(\d+)$/i.exec(d);
    if (m) {
      var kg = nombreLu(m[2]);
      if (m[3].toLowerCase() === 'lbs') kg = dixieme(kg * LIVRE);
      if (m[1] === '-') kg = -kg;
      s.charge_kg = nombre(kg);
      s.reps = Number(m[4]);
      return s;
    }
    m = /^(\d+)\s*r[eé]p[eé]titions?$/i.exec(d);
    if (m) { s.reps = Number(m[1]); return s; }
    if (/^(\d+\s*(h|min|s)\s*)+$/.test(d)) { s.duree_s = duree(d); return s; }
    throw new Error('série illisible : ' + d);
  }

  // ⚠️ UNE LIGNE ILLISIBLE EST UNE ERREUR, JAMAIS UNE SÉANCE À MOITIÉ LUE.
  // Une série qu'on sauterait en silence fausserait le volume et les records
  // de la séance, et la personne ne le verrait pas.
  function lireTexte(texte) {
    var seances = [], cur = null, exo = null, attendDate = false;
    var note = null;   // une note d'exercice ouverte par un guillemet, pas encore refermée
    String(texte || '').split('\n').forEach(function (brut) {
      var l = brut.trim();
      if (note !== null) {
        // La note continue jusqu'au guillemet fermant. Une série ou la fin de la séance avant lui : le texte est abîmé.
        if (RE_SERIE.test(l) || RE_LIEN.test(l)) throw new Error('note jamais refermée : ' + note);
        note += '\n' + l;
        if (/"$/.test(l)) { exo.note = note.slice(1, -1).trim(); note = null; }
        return;
      }
      if (!l) return;
      if (l.toLowerCase() === '@hevyapp') return;
      var m = RE_LIEN.exec(l);
      if (m) {
        if (cur) cur.ref = 'hevy:' + m[1];
        cur = null; exo = null;
        return;
      }
      if (cur === null) {
        cur = { titre: l, debut_local: null, fin_local: null, note: null, ref: null, exercices: [] };
        seances.push(cur); exo = null; attendDate = true;
        return;
      }
      if (attendDate) {
        cur.debut_local = dateTexte(l);
        // 118 — un texte partagé depuis un Hevy en ANGLAIS (« Thursday, Oct 2, 2026 at 5:54pm », « Set 1: … ») n'est
        // pas lu : ses mots de série (échauffement, dégressive…) n'ont jamais été relevés, et les deviner rangerait
        // une chauffe en série de travail. L'erreur le dit (`enAnglais`), l'écran demande un Hevy en français.
        if (!cur.debut_local) throw erreurDate(l);
        attendDate = false;
        return;
      }
      m = RE_SERIE.exec(l);
      if (m) {
        if (!exo) throw new Error('série sans exercice : ' + l);
        exo.series.push(serieTexte(m[1]));
        return;
      }
      if (l.length > 1 && l.charAt(0) === '"' && l.charAt(l.length - 1) === '"' && exo !== null && !exo.series.length) {
        exo.note = l.slice(1, -1);
        return;
      }
      if (l.charAt(0) === '"' && exo !== null && !exo.series.length && exo.note === null) { note = l; return; }
      exo = { nom: l, note: null, groupe_superset: null, series: [] };
      cur.exercices.push(exo);
    });
    if (note !== null) throw new Error('note jamais refermée : ' + note);
    return seances;
  }

  // ── Le fichier CSV ──────────────────────────────────────────────────────
  var TYPES_CSV = { normal: 'travail', warmup: 'echauffement', dropset: 'degressive', failure: 'echec' };
  // Les colonnes d'un export de séances Hevy (§2.4 quater). La charge vient de
  // `weight_kg`, ou de `weight_lbs` sur un compte en livres.
  var COLONNES_CSV = ['title', 'start_time', 'end_time', 'description', 'exercise_title', 'superset_id',
                      'exercise_notes', 'set_index', 'set_type', 'reps', 'duration_seconds', 'rpe'];
  // La charge et la distance suivent l'unité réglée dans Hevy : une colonne ou l'autre (un compte américain a les deux
  // secondes). Aucune des deux : ce n'est pas un export.
  var MILE_EN_METRES = 1609.344;
  var COLONNES_PAR_UNITE = [['weight_kg', 'weight_lbs'], ['distance_km', 'distance_miles']];

  // Le découpage d'un CSV (RFC 4180, comme le module `csv` de Python) :
  // guillemets doublés, virgules et sauts de ligne dans un champ entre
  // guillemets ; une ligne entièrement vide est sautée.
  // 269 — `sep` : « , » (Hevy, ancien Strong) ou « ; » (nouveau Strong).
  function lignesCsv(texte, sep) {
    sep = sep || ',';
    var lignes = [], ligne = [], champ = '', dans = false, i = 0, n = texte.length;
    var finChamp = function () { ligne.push(champ); champ = ''; };
    var finLigne = function () {
      finChamp();
      if (!(ligne.length === 1 && ligne[0] === '')) lignes.push(ligne);
      ligne = [];
    };
    while (i < n) {
      var c = texte[i];
      if (dans) {
        if (c === '"') {
          if (texte[i + 1] === '"') { champ += '"'; i += 2; continue; }
          dans = false; i++; continue;
        }
        champ += c; i++; continue;
      }
      if (c === '"' && champ === '') { dans = true; i++; continue; }
      if (c === sep) { finChamp(); i++; continue; }
      if (c === '\r') { finLigne(); i += texte[i + 1] === '\n' ? 2 : 1; continue; }
      if (c === '\n') { finLigne(); i++; continue; }
      champ += c; i++;
    }
    if (champ !== '' || ligne.length) finLigne();
    return lignes;
  }

  // « 16 juin 2026, 10:24 » → « 2026-06-16T10:24 ». 118 (audit du 16/10, 03 #12) — et l'export d'un Hevy en
  // anglais : « 16 Jun 2026, 10:24 » (la forme relevée par l'audit) ou « Oct 2, 2026, 5:54 PM ». Une date que rien
  // ne lit, ou un mois inconnu, est une erreur — `enAnglais` si elle porte un mot anglais.
  var RE_CSV_JMA = /^(\d{1,2})\s+([^\s]+?)\.?\s+(\d{4}),\s+(\d{1,2}):(\d{2})\s*(am|pm)?$/;
  var RE_CSV_MJA = /^([a-z]+)\.?\s+(\d{1,2}),\s+(\d{4}),\s+(\d{1,2}):(\d{2})\s*(am|pm)?$/;
  function dateCsv(s) {
    var t = norme(s), m = RE_CSV_JMA.exec(t), j, mo, a, h, mi, ap;
    if (m) { j = m[1]; mo = m[2]; a = m[3]; h = m[4]; mi = m[5]; ap = m[6]; }
    else if ((m = RE_CSV_MJA.exec(t))) { mo = m[1]; j = m[2]; a = m[3]; h = m[4]; mi = m[5]; ap = m[6]; }
    else throw erreurDate(s);
    if (!Object.prototype.hasOwnProperty.call(MOIS, mo)) throw erreurDate(s);
    return a + '-' + deux(MOIS[mo]) + '-' + deux(Number(j)) + 'T' + deux(heure24(h, ap)) + ':' + mi;
  }

  function vide(x) {
    return x === null || x === undefined || String(x).trim() === '' ? null : String(x).trim();
  }

  // ⚠️ LE MESSAGE DE L'ÉCRAN DÉPEND DE L'ERREUR : un fichier qui n'est pas un
  // export de séances (`pasUnExport`) ne se dit pas comme un texte illisible.
  function erreurExport(message) {
    var e = new Error(message);
    e.pasUnExport = true;
    return e;
  }

  function lireCsv(texte) {
    var brutes = lignesCsv(String(texte || '').replace(/^﻿/, ''));
    if (!brutes.length) throw erreurExport('fichier vide');
    var entete = brutes[0];
    var manquantes = COLONNES_CSV.filter(function (c) { return entete.indexOf(c) < 0; });
    COLONNES_PAR_UNITE.forEach(function (u) {
      if (!u.some(function (c) { return entete.indexOf(c) >= 0; })) manquantes.push(u.join(' ou '));
    });
    if (manquantes.length) {
      throw erreurExport('colonnes absentes : ' + manquantes.join(', '));
    }
    var seances = [], index = {};
    brutes.slice(1).forEach(function (valeurs) {
      // Une ligne plus courte que l'en-tête laisse ses dernières colonnes
      // vides (le `restval` de Python) ; une plus longue garde ses colonnes nommées.
      var x = {};
      entete.forEach(function (c, k) { x[c] = k < valeurs.length ? valeurs[k] : null; });
      var cle = JSON.stringify([x.title, x.start_time]);
      if (!Object.prototype.hasOwnProperty.call(index, cle)) {
        var s0 = {
          titre: String(x.title === null ? '' : x.title).trim(),
          debut_local: dateCsv(x.start_time),
          fin_local: vide(x.end_time) ? dateCsv(x.end_time) : null,
          note: vide(x.description), ref: null, exercices: []
        };
        s0.ref = 'hevy:' + s0.debut_local + ':00';
        index[cle] = s0; seances.push(s0);
      }
      var s = index[cle];
      var ss = vide(x.superset_id);
      var exo = s.exercices.length ? s.exercices[s.exercices.length - 1] : null;
      if (exo === null || exo.nom !== x.exercise_title || x.set_index === '0') {
        exo = { nom: x.exercise_title, note: vide(x.exercise_notes),
                groupe_superset: ss !== null ? entier(ss) : null, series: [] };
        s.exercices.push(exo);
      }
      var kg = vide(x.weight_kg);
      if (kg === null && vide(x.weight_lbs)) kg = dixieme(nombreLu(x.weight_lbs) * LIVRE);
      var km = vide(x.distance_km), miles = vide(x.distance_miles), dur = vide(x.duration_seconds);
      var metres = km !== null ? nombreLu(km) * 1000 : miles !== null ? Math.round(nombreLu(miles) * MILE_EN_METRES) : null;
      if (!Object.prototype.hasOwnProperty.call(TYPES_CSV, x.set_type)) {
        throw erreurExport('type de série inconnu : ' + x.set_type);
      }
      exo.series.push({
        type_serie: TYPES_CSV[x.set_type],
        charge_kg: nombre(kg),
        reps: vide(x.reps) ? entier(x.reps) : null,
        // Une distance ou une durée à 0 est VIDE (§2.4 quater).
        duree_s: dur && nombreLu(dur) > 0 ? Math.trunc(nombreLu(dur)) : null,
        distance_m: metres > 0 ? nombre(metres) : null,
        rpe: nombre(vide(x.rpe))
      });
    });
    // Un superset d'un seul exercice n'en est pas un (ECRAN-SAISIE §5.9 ;
    // `v2_041`, « supersets orphelins »).
    seances.forEach(function (s) {
      var noms = {};
      s.exercices.forEach(function (e) {
        if (e.groupe_superset === null) return;
        (noms[e.groupe_superset] = noms[e.groupe_superset] || {})[e.nom] = true;
      });
      s.exercices.forEach(function (e) {
        if (e.groupe_superset !== null && Object.keys(noms[e.groupe_superset]).length < 2) e.groupe_superset = null;
      });
    });
    return seances;
  }

  // ══ 269 — STRONG, SECOND LECTEUR (à côté de Hevy) ══════════════════════════════════════════════════════════════
  //
  // Deux exports CSV, relevés le 07/11/2026 sur des exports publics :
  //   · ANCIEN : virgule ; `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,
  //     Workout Notes,RPE` (Notes, Workout Notes, RPE parfois absents) ; « 2022-09-21 10:26:28 » ; Duration « 38min »,
  //     « 2h 38m », « 35m » ; le poids n'a PAS d'unité : l'écran la DEMANDE (`opts.unite`), une fois.
  //   · NOUVEAU : point-virgule, guillemets ; `Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;
  //     Weight (kg);Reps;RPE;Distance (meters);Seconds;Notes;Workout Notes` ; l'unité est dans l'en-tête (kg ou lbs).
  // Même forme de séance que Hevy (même aperçu, même anti-doublon, même table de noms : `indexDesNoms`, rien de copié).
  //
  // ⚠️ CE QUI N'EST JAMAIS DEVINÉ :
  //   · un « Set Order » qui n'est ni un numéro, ni une valeur de `TYPES_STRONG`, ni une ligne sans série
  //     (`MINUTEUR_STRONG`, `NOTE_STRONG`) : type inconnu, comme un `set_type` inconnu chez Hevy → le fichier est refusé EN ENTIER,
  //     avec la valeur nommée (`typeInconnu`) ;
  //   · l'unité du poids de l'ancien format : demandée (`uniteRequise`), sauf si la ligne la porte (`Weight Unit`) ;
  //   · la distance de l'ancien format : lue si la ligne porte son unité (`Distance Unit` : km, mi, m) ; sinon non importée, la série l'est ;
  //   · un nom d'exercice : à rattacher, comme Hevy.
  var COLONNES_STRONG = ['Date', 'Workout Name', 'Exercise Name', 'Set Order'];
  // 27/12/2026 (delta `2026-12-27-import-strong-et-trou.md`) — la lettre remplace le numéro de la série.
  var METRES_STRONG = { km: 1000, mi: MILE_EN_METRES, m: 1 };
  var TYPES_STRONG = { W: 'echauffement', F: 'echec', D: 'degressive' };
  // Deux lignes ne sont pas des séries : le minuteur, laissé de côté, et une note posée sur l'exercice, gardée comme la sienne.
  var MINUTEUR_STRONG = 'Rest Timer', NOTE_STRONG = 'Note';
  var RE_DATE_STRONG = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::\d{2})?$/;

  function enteteStrong(texte) {
    var brut = String(texte || '').replace(/^﻿/, '');
    var fin = brut.search(/\r|\n/);
    var l = fin < 0 ? brut : brut.slice(0, fin);
    var sep = l.indexOf(';') >= 0 ? ';' : ',';
    var cols = lignesCsv(l, sep)[0] || [];
    return { sep: sep, cols: cols.map(function (c) { return String(c).trim(); }) };
  }

  // Quel export est-ce ? { format: 'hevy' | 'strong-ancien' | 'strong-nouveau' | null, unite: 'kg' | 'lbs' | null }.
  // `unite` n'est connue que du nouveau format (l'en-tête la porte). Rien n'est lu au-delà de la première ligne.
  function formatDuCsv(texte) {
    var e = enteteStrong(texte), c = e.cols;
    var a = function (n) { return c.indexOf(n) >= 0; };
    if (a('start_time') && a('exercise_title')) return { format: 'hevy', unite: null };
    var colPoids = null;
    c.forEach(function (n) { if (/^weight\s*\(/i.test(n)) colPoids = n; });
    if (colPoids && a('Workout #') && COLONNES_STRONG.every(a)) {
      var u = /\(\s*(kg|lbs?)\s*\)/i.exec(colPoids);
      return { format: 'strong-nouveau', unite: u ? (u[1].toLowerCase() === 'kg' ? 'kg' : 'lbs') : null };
    }
    if (a('Weight') && a('Reps') && COLONNES_STRONG.every(a)) return { format: 'strong-ancien', unite: null };
    return { format: null, unite: null };
  }

  // « 38min », « 2h 38m », « 35m », « 2h » → secondes ; illisible ou 0 → null (une durée n'est jamais devinée).
  function dureeStrongAncien(s) {
    var m = /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*(?:min|m))?$/i.exec(String(s || '').trim());
    if (!m) return null;
    var t = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60;
    return t || null;
  }

  // « 2026-11-07T10:20 » + n secondes → idem (heure locale du mur, comme Hevy).
  function ajouterSecondes(local, sec) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + Math.round(sec / 60) * 60000);
    return d.getUTCFullYear() + '-' + deux(d.getUTCMonth() + 1) + '-' + deux(d.getUTCDate()) + 'T' +
      deux(d.getUTCHours()) + ':' + deux(d.getUTCMinutes());
  }

  function lireStrong(texte, opts) {
    var f = formatDuCsv(texte);
    if (f.format !== 'strong-ancien' && f.format !== 'strong-nouveau') throw erreurExport('pas un export Strong');
    var nouveau = f.format === 'strong-nouveau';
    var unite = nouveau ? f.unite : (opts && opts.unite) || null;
    // L'unité se demande APRÈS que le fichier a été lu en entier : un fichier refusé (type de série inconnu) l'est
    // avant toute question. Sans unité, la lecture se fait en kilos « pour voir » et son résultat n'est jamais rendu.
    var uniteAbsente = unite !== 'kg' && unite !== 'lbs';
    var uniteAdemander = false;   // une charge dont ni la ligne ni la personne n'a dit l'unité
    if (uniteAbsente) unite = 'kg';
    var en = enteteStrong(texte), cols = en.cols;
    var brutes = lignesCsv(String(texte || '').replace(/^﻿/, ''), en.sep);
    var colPoids = nouveau ? cols.filter(function (n) { return /^weight\s*\(/i.test(n); })[0] : 'Weight';
    ['Reps', colPoids].forEach(function (n) { if (cols.indexOf(n) < 0) throw erreurExport('colonne absente : ' + n); });
    var seances = [], index = {};
    brutes.slice(1).forEach(function (valeurs) {
      var x = {};
      cols.forEach(function (c, k) { x[c] = k < valeurs.length ? valeurs[k] : null; });
      var ordre = vide(x['Set Order']), lettre = ordre !== null && Object.prototype.hasOwnProperty.call(TYPES_STRONG, ordre);
      if (ordre === MINUTEUR_STRONG) return;
      var uneNote = ordre === NOTE_STRONG;
      if (ordre === null || (!lettre && !uneNote && !/^\d+$/.test(ordre))) {
        var e1 = erreurExport('type de série inconnu : ' + ordre);
        e1.typeInconnu = ordre === null ? '' : ordre;
        throw e1;
      }
      var d = RE_DATE_STRONG.exec(String(x.Date || '').trim());
      if (!d) throw erreurExport('date illisible : ' + x.Date);
      var local = d[1] + '-' + d[2] + '-' + d[3] + 'T' + deux(Number(d[4])) + ':' + d[5];
      var cleS = JSON.stringify([nouveau ? x['Workout #'] : null, local, x['Workout Name']]);
      if (!Object.prototype.hasOwnProperty.call(index, cleS)) {
        var sec = nouveau ? vide(x['Duration (sec)']) : null;
        var dureeS = nouveau ? (sec && nombreLu(sec) > 0 ? Math.trunc(nombreLu(sec)) : null) : dureeStrongAncien(x.Duration || x['Workout Duration']);
        var s0 = {
          titre: String(x['Workout Name'] === null ? '' : x['Workout Name']).trim(),
          debut_local: local,
          fin_local: dureeS ? ajouterSecondes(local, dureeS) : null,
          note: vide(x['Workout Notes']), ref: 'strong:' + local + ':00', exercices: []
        };
        index[cleS] = s0; seances.push(s0);
      }
      var s = index[cleS];
      var exo = s.exercices.length ? s.exercices[s.exercices.length - 1] : null;
      // Une lettre ne porte pas de numéro : seule une série numérotée peut dire que le même exercice recommence. Les
      // échauffements notés juste avant ce « 1 » sont les siens.
      var rang = lettre || uneNote ? null : Number(ordre), recommence = exo !== null && exo.nom === x['Exercise Name'] && rang !== null && rang <= exo.dernierRang;
      if (exo === null || exo.nom !== x['Exercise Name'] || recommence) {
        var chauffes = [];
        while (recommence && exo.series.length && exo.series[exo.series.length - 1].type_serie === 'echauffement') chauffes.unshift(exo.series.pop());
        exo = { nom: x['Exercise Name'], note: null, groupe_superset: null, series: chauffes, dernierRang: 0 };
        s.exercices.push(exo);
      }
      if (rang !== null) exo.dernierRang = rang;
      var note = vide(x.Notes);
      if (uneNote) {
        if (note !== null) exo.note = exo.note === null ? note : exo.note + '\n' + note;
        return;
      }
      if (note !== null && exo.note === null) exo.note = note;
      var kg = vide(x[colPoids]);
      kg = kg === null ? null : nombreLu(kg);
      var dite = /^(kg|lbs?)$/i.exec(vide(x['Weight Unit']) || ''), uniteDeLaLigne = dite ? (/^kg$/i.test(dite[1]) ? 'kg' : 'lbs') : unite;
      if (uniteAbsente && !dite && kg) uniteAdemander = true;
      if (kg !== null && uniteDeLaLigne === 'lbs') kg = dixieme(kg * LIVRE);
      var reps = vide(x.Reps);
      reps = reps === null ? null : nombreLu(reps);
      if (reps !== null && Math.floor(reps) !== reps) throw erreurExport('répétitions illisibles : ' + x.Reps);
      // Ancien format : la distance porte son unité sur la ligne (`Distance Unit`) ; sans elle, ou une autre, elle n'est jamais devinée.
      var dist = vide(nouveau ? x['Distance (meters)'] : x.Distance), metresParUnite = nouveau ? 1 : METRES_STRONG[String(vide(x['Distance Unit']) || '').toLowerCase()];
      var metres = dist !== null && metresParUnite ? nombreLu(dist) * metresParUnite : 0;
      var dur = vide(x.Seconds), rpe = vide(x.RPE);
      exo.series.push({
        type_serie: lettre ? TYPES_STRONG[ordre] : 'travail',
        charge_kg: kg ? nombre(kg) : null,   // 0 = sans charge, comme un poids vide chez Hevy
        reps: reps ? reps : null,
        duree_s: dur && nombreLu(dur) > 0 ? Math.trunc(nombreLu(dur)) : null,
        distance_m: metres > 0 ? (nouveau ? nombre(dist) : Math.round(metres)) : null,
        rpe: rpe && nombreLu(rpe) > 0 ? nombre(rpe) : null
      });
    });
    if (uniteAdemander) {
      var e0 = erreurExport('unité du poids à demander');
      e0.uniteRequise = true;
      throw e0;
    }
    // Une note peut ouvrir un exercice qui n'a finalement aucune série : il n'y a rien à importer.
    seances.forEach(function (s) {
      s.exercices = s.exercices.filter(function (e) { return e.series.length > 0; });
      s.exercices.forEach(function (e) { delete e.dernierRang; });
    });
    return seances.filter(function (s) { return s.exercices.length > 0; });
  }

  // ── L'heure ─────────────────────────────────────────────────────────────
  //
  // Hevy écrit l'heure LOCALE, sans fuseau. Elle se lit dans le fuseau du
  // téléphone et part en base en heure UNIVERSELLE. (L'import CSV d'août
  // l'avait écrite telle quelle : 1 221 séances décalées de 1 à 2 h, corrigées
  // par `v2_075`.)
  var formats = {};
  function formatDe(fuseau) {
    if (!formats[fuseau]) {
      formats[fuseau] = new Intl.DateTimeFormat('en-US', {
        timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    }
    return formats[fuseau];
  }
  // Le décalage du fuseau à l'instant `t` (ms), en ms : heure locale − heure universelle.
  function decalage(t, fuseau) {
    var p = {};
    formatDe(fuseau).formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value; });
    var h = Number(p.hour) % 24;
    var local = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), h, Number(p.minute), Number(p.second));
    return local - Math.floor(t / 1000) * 1000;
  }

  function fuseauDuTelephone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; }
    catch (e) { return 'UTC'; }
  }

  // « 2026-09-22T17:12 » (heure locale de `fuseau`) → « 2026-09-22T15:12:00Z ».
  //
  // ⚠️ LES DEUX CHANGEMENTS D'HEURE, comme `zoneinfo` (`fold=0`) :
  //   · l'heure qui revient (octobre, 2 h 30 vécue deux fois) : la PREMIÈRE ;
  //   · l'heure qui manque (mars, 2 h 30 n'existe pas) : lue avec le décalage
  //     d'AVANT le saut.
  // Une séance n'y commence pratiquement jamais ; la règle est écrite pour que
  // la même heure donne toujours le même instant — l'anti-doublon en dépend.
  function versUTC(local, fuseau) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(local || ''));
    if (!m) throw new Error('heure illisible : ' + local);
    var naif = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0));
    var f = fuseau || fuseauDuTelephone();
    var avant = decalage(naif - 86400000, f), apres = decalage(naif + 86400000, f);
    var c1 = naif - avant, c2 = naif - apres;
    var t = c1;
    if (avant !== apres && decalage(c1, f) !== avant && decalage(c2, f) === apres) t = c2;
    return new Date(t).toISOString().replace(/\.000Z$/, 'Z');
  }

  // ── Les noms ────────────────────────────────────────────────────────────
  //
  // Un nom se cherche, sans accents ni casse, dans le catalogue
  // (`exercises.nom`), puis dans les rattachements de la personne
  // (`alias_exercice`), puis dans les noms communs (`exercise_alias`). Le
  // premier trouvé fait foi. 137 (audit du 16/10, 03 #13) : ce que la personne
  // a rattachée elle-même passe avant un nom commun — un nom commun ne défait
  // jamais un choix de la personne.
  //   `sources` : { catalogue: [{ slug, nom }], communs: [{ alias, slug }],
  //                 miens: [{ alias, exercise_slug }] }
  //
  // 141 — LA PONCTUATION NE COMPTE PLUS. Chaque niveau garde deux tables : le nom
  // à la lettre de la base (`norme`, comme avant) et le nom REPLIÉ (`cle` :
  // « Developpe couche - barre » = « Développé Couché (Barre) »). Par niveau,
  // l'exact passe avant le replié ; entre niveaux, l'ordre du 137 tient (un
  // « mien » l'emporte sur un commun, même replié). Deux exercices DIFFÉRENTS du
  // même niveau sur la même clé : clé ambiguë, le nom reste « à rattacher »
  // (un nom inconnu n'est jamais deviné) — et un niveau plus bas ne tranche pas.
  var AMBIGU = { ambigu: true };
  // La clé repliée : celle de la recherche du catalogue (`Routines.replier`),
  // atteinte, jamais recopiée.
  function cle(s) { return racine.THRoutines.replier(s); }

  function indexDesNoms(sources) {
    var s = sources || {};
    var niveaux = [{ exact: {}, replie: {} }, { exact: {}, replie: {} }, { exact: {}, replie: {} }];
    var a = Object.prototype.hasOwnProperty;
    var poser = function (n, nom, slug) {
      var k = norme(nom), c = cle(nom);
      if (!k || !slug) return;
      var niv = niveaux[n];
      if (!a.call(niv.exact, k)) niv.exact[k] = slug;
      if (c) {
        if (!a.call(niv.replie, c)) niv.replie[c] = slug;
        else if (niv.replie[c] !== slug) niv.replie[c] = AMBIGU;
      }
    };
    (s.catalogue || []).forEach(function (e) { if (e) poser(0, e.nom, e.slug); });
    (s.miens || []).forEach(function (m) { if (m) poser(1, m.alias, m.exercise_slug); });
    (s.communs || []).forEach(function (m) { if (m) poser(2, m.alias, m.slug); });
    return { niveaux: niveaux };
  }

  function slugDuNom(index, nom) {
    var niveaux = (index && index.niveaux) || [];
    var a = Object.prototype.hasOwnProperty;
    var k = norme(nom), c = cle(nom);
    for (var i = 0; i < niveaux.length; i++) {
      if (a.call(niveaux[i].exact, k)) return niveaux[i].exact[k];
      if (c && a.call(niveaux[i].replie, c)) {
        var v = niveaux[i].replie[c];
        return v === AMBIGU ? null : v;
      }
    }
    return null;
  }

  // La séance lue, avec son heure universelle et ses exercices résolus
  // (`exercise_slug` null : à rattacher).
  function preparer(lue, index, fuseau) {
    return Object.assign({}, lue, {
      debut: versUTC(lue.debut_local, fuseau),
      fin: lue.fin_local ? versUTC(lue.fin_local, fuseau) : null,
      exercices: lue.exercices.map(function (e) {
        return Object.assign({}, e, { exercise_slug: slugDuNom(index, e.nom) });
      })
    });
  }

  // ── L'anti-doublon ──────────────────────────────────────────────────────
  //
  // Contre TOUTES les séances de la personne (`base` : `{ source_ref, debut,
  // fin, slugs }`) :
  //   · `deja_la` : même référence d'import, OU même minute de début, quelle
  //     que soit l'origine — grisée, jamais écrite ;
  //   · `meme_seance` : elle CHEVAUCHE une séance de la personne — chacune
  //     commence avant que l'autre finisse ; fin inconnue, d'un côté ou de
  //     l'autre : 3 h au plus, MOTEUR §12.2 bis — ET partage au moins un
  //     exercice avec elle — décochée. (81, 12/10/2026 : « commence pendant »
  //     laissait passer la séance démarrée dans Hevy avant l'app.) ;
  //     Ou, sans se chevaucher : le même jour, avec au moins 8 séries sur 10 pareilles (`memesSeries`), notée après
  //     coup dans l'une des deux apps (27/12/2026) ;
  //   · `nouvelle` sinon. Deux activités qui se suivent ne se chevauchent pas.
  // La fin d'une séance sans heure de fin : LA borne du moteur (`Moteur.FIN_SANS_HEURE_MAX`, 3 h, MOTEUR §12.2 bis), jamais une copie.
  function troisHeures() { return racine.THMoteur.FIN_SANS_HEURE_MAX; }
  function minute(iso) { var t = Date.parse(iso); return isNaN(t) ? null : Math.floor(t / 60000); }

  // LES MÊMES SÉRIES, LE MÊME JOUR (27/12/2026, delta `2026-12-27-import-strong-et-trou.md`) : une séance retapée le soir
  // dans l'autre app ne chevauche rien. Exercice, reps, durée, distance ; jamais la charge (un haltère ou la paire, kilos
  // ou livres). Rapporté à la plus courte des deux : l'une peut n'avoir que le début. Sous 3 séries, on ne dit rien
  // (deux footings de 30 min le même jour).
  var PART_DES_MEMES_SERIES = 0.8, SERIES_POUR_COMPARER = 3;
  function comptesDesSeries(series) {
    var out = { total: 0, par: {} };
    (series || []).forEach(function (x) {
      if (!x || !x.exercise_slug || Mo().typeDe(x) === 'echauffement') return;
      var k = [x.exercise_slug, x.reps || 0, x.duree_s || 0, x.distance_m || 0].join('|');
      out.par[k] = (out.par[k] || 0) + 1;
      out.total++;
    });
    return out;
  }
  function memesSeries(a, b) {
    var petite = Math.min(a.total, b.total);
    if (petite < SERIES_POUR_COMPARER) return false;
    var communes = Object.keys(a.par).reduce(function (n, k) { return n + Math.min(a.par[k], b.par[k] || 0); }, 0);
    return communes >= petite * PART_DES_MEMES_SERIES;
  }

  // Rend `{ verdict, avec }` : `avec`, la séance de la personne qui l'a décidé.
  function verdictDetaille(seance, base) {
    var d = minute(seance.debut);
    var slugs = {};
    (seance.exercices || []).forEach(function (e) { if (e.exercise_slug) slugs[e.exercise_slug] = true; });
    var liste = base || [];
    for (var i = 0; i < liste.length; i++) {
      var b = liste[i];
      if (!b) continue;
      if ((b.source_ref && b.source_ref === seance.ref) || (d !== null && minute(b.debut) === d)) {
        return { verdict: 'deja_la', avec: b };
      }
    }
    var t = d === null ? null : d * 60000;
    var fi = seance.fin ? Date.parse(seance.fin) : NaN;
    if (t !== null && isNaN(fi)) fi = t + troisHeures();
    for (var j = 0; j < liste.length; j++) {
      var x = liste[j];
      if (!x || t === null) continue;
      var db = Date.parse(x.debut);
      var fb = x.fin ? Date.parse(x.fin) : db + troisHeures();
      if (isNaN(db) || !(t < fb && db < fi)) continue;
      if ((x.slugs || []).some(function (s) { return !!s && slugs[s]; })) return { verdict: 'meme_seance', avec: x };
    }
    // Le jour de la personne : le décalage est celui de la séance lue (heure du mur − heure universelle).
    var mur = seance.debut_local ? Date.parse(seance.debut_local + ':00Z') : NaN;
    if (t !== null && !isNaN(mur)) {
      var jourDe = function (ms) { return Math.floor((ms + mur - t) / 86400000); };
      var lue = comptesDesSeries((seance.exercices || []).reduce(function (l, e) {
        return l.concat(e.series.map(function (q) { return Object.assign({}, q, { exercise_slug: e.exercise_slug }); }));
      }, []));
      for (var m = 0; m < liste.length; m++) {
        var y = liste[m], dy = y ? Date.parse(y.debut) : NaN;
        if (isNaN(dy) || jourDe(dy) !== jourDe(t)) continue;
        if (memesSeries(lue, comptesDesSeries(y.series))) return { verdict: 'meme_seance', avec: y };
      }
    }
    return { verdict: 'nouvelle', avec: null };
  }

  function verdict(seance, base) { return verdictDetaille(seance, base).verdict; }

  // ── L'aperçu ────────────────────────────────────────────────────────────
  //
  // Les séances lues, préparées, avec leur verdict ; la case : cochée pour une
  // nouvelle, décochée pour « sans doute la même », absente pour « déjà là ».
  //
  // ══ 147 (23/10/2026, décision d'Aurélien) — UNE SÉANCE DE PLUS DE 5 H EST SIGNALÉE ════════════════════
  // `fin_local - debut_local` > 5 h (strict) ET au moins un exercice qui n'est pas une sortie
  // (`THModele.estExerciceSortie`) : « Dure 9 h 42 ». Une randonnée de 7 h seule : aucun signal. Un nom pas encore
  // rattaché compte comme exercice de musculation (on ne devine rien : il peut être rattaché plus tard, et
  // `recalculer` refait le signal). Deux choix par séance, `sans_fin` : VRAI par défaut (« Sans heure de fin » : la
  // séance et ses séries entrent, `fin` vide — le fichier ne donne pas l'heure de chaque série, rien n'est deviné) ;
  // FAUX = « Garder 9 h 42 ». Le signal ne change ni le verdict ni la case.
  function seuilLongue() { return Mo().SEANCE_LONGUE_MS; }   // la borne est celle de `Modele` (5 h), jamais une copie
  function dureeLongue(s, catalogue) {
    var d = s && s.debut ? Date.parse(s.debut) : NaN, f = s && s.fin ? Date.parse(s.fin) : NaN;
    if (isNaN(d) || isNaN(f) || f - d <= seuilLongue()) return null;
    var index = Mo().indexerExercices(catalogue || []);
    var muscu = (s.exercices || []).some(function (e) {
      return e.series.length && !(e.exercise_slug && Mo().estExerciceSortie(index[e.exercise_slug]));
    });
    if (!muscu) return null;
    return Mo().dureeEnMinutes(Mo().dureeDeSeanceMin(s.debut, s.fin));
  }
  // Le signal d'une ligne, et son choix : `sans_fin` garde la valeur déjà choisie.
  function signalDeDuree(ligne, catalogue, avant) {
    var t = dureeLongue(ligne.seance, catalogue);
    return Object.assign({}, ligne, { duree_longue: t, sans_fin: t ? (avant === undefined ? true : !!avant) : false });
  }

  function apercu(lues, contexte) {
    var c = contexte || {};
    var index = indexDesNoms(c.sources), refs = {};
    return lues.map(function (lue) {
      var s = preparer(lue, index, c.fuseau);
      // La même référence une seconde fois (un texte collé deux fois) : une seule séance, l'autre reste de côté.
      var doublon = !!s.ref && refs[s.ref] === true;
      if (s.ref) refs[s.ref] = true;
      var v = doublon ? { verdict: 'doublon', avec: null } : verdictDetaille(s, c.base);
      return signalDeDuree({
        seance: s, verdict: v.verdict, avec: v.avec,
        coche: v.verdict === 'nouvelle',
        exercices: s.exercices.length,
        series: s.exercices.reduce(function (n, e) { return n + e.series.length; }, 0),
        ecartees: s.exercices.reduce(function (n, e) {
          return n + e.series.reduce(function (k, x) { return k + valeursRefusees(x).length; }, 0);
        }, 0)
      }, c.sources && c.sources.catalogue);
    });
  }

  // ⚠️ 118 (audit du 16/10, 03 #2) — L'APERÇU SE RECALCULE APRÈS CHAQUE RATTACHEMENT. Un nom pas encore rattaché
  // n'a pas d'exercice : la séance faite dans l'app ET dans Hevy ne partageait donc aucun exercice avec celle de
  // l'app, ressortait « nouvelle », cochée — et, une fois le nom rattaché, partait en double. Ici, chaque ligne
  // reprend ses exercices avec l'index d'aujourd'hui et son verdict contre `base`. Un verdict qui CHANGE prend la
  // case de son nouveau verdict (« sans doute la même » : décochée) ; un verdict qui ne change pas garde la case
  // telle que la personne l'a laissée. Rien n'est muté.
  function recalculer(lignes, contexte) {
    var c = contexte || {};
    var index = indexDesNoms(c.sources);
    return (lignes || []).map(function (l) {
      var s = Object.assign({}, l.seance, {
        exercices: l.seance.exercices.map(function (e) {
          return Object.assign({}, e, { exercise_slug: slugDuNom(index, e.nom) });
        })
      });
      var v = l.verdict === 'doublon' ? { verdict: 'doublon', avec: null } : verdictDetaille(s, c.base);
      return signalDeDuree(Object.assign({}, l, {
        seance: s, verdict: v.verdict, avec: v.avec,
        coche: v.verdict === l.verdict ? l.coche : v.verdict === 'nouvelle'
      }), c.sources && c.sources.catalogue, l.duree_longue ? l.sans_fin : undefined);
    });
  }

  // Les noms à rattacher dans les séances COCHÉES, dans l'ordre où ils
  // apparaissent : `{ nom, series, seances }`. Un nom déjà rattaché (index) ou
  // laissé de côté n'y est plus ; `ignores` : `{ nom: true }`.
  function nomsARattacher(lignes, index, ignores) {
    var par = {}, ordre = [];
    (lignes || []).forEach(function (l) {
      if (!l.coche || intouchable(l)) return;
      var vus = {};
      l.seance.exercices.forEach(function (e) {
        if (slugDuNom(index, e.nom)) return;
        if (!par[e.nom]) { par[e.nom] = { nom: e.nom, series: 0, seances: 0, ignore: !!(ignores && ignores[e.nom]) }; ordre.push(e.nom); }
        par[e.nom].series += e.series.length;
        if (!vus[e.nom]) { par[e.nom].seances++; vus[e.nom] = true; }
      });
    });
    return ordre.map(function (n) { return par[n]; });
  }

  // « Importer » attend que chaque nom soit rattaché ou laissé de côté.
  function pretAImporter(lignes, index, ignores) {
    var n = (lignes || []).filter(function (l) { return l.coche && !intouchable(l); }).length;
    return n > 0 && nomsARattacher(lignes, index, ignores).every(function (x) { return x.ignore; });
  }

  // ══ LES HALTÈRES D'UN IMPORT : UN SEUL, OU LES DEUX ENSEMBLE ? (26/12/2026, delta `2026-12-26-import-halteres.md`) ════════════════
  //
  // Dans l'app, la charge notée aux haltères est la PAIRE (`Modele.chargeEstLaPaire`, MOTEUR §10.1). Ailleurs, beaucoup notent un seul haltère, et aucun
  // export ne le dit : copiés tels quels, leurs kilos font croire à un cran deux fois trop gros, à des tonnes à moitié, puis à un doublement le jour où
  // la personne note les deux. On le DEMANDE donc, une fois, avec une de ses séries ; rien n'est converti sans sa réponse.
  //   · `constatDesHalteres` lit le fichier : quels exercices, à quelle date une charge double, et si la paire est nette (la question se tait) ;
  //   · `planDesHalteres` dit, pour une réponse, ce que devient chaque exercice et jusqu'à quel jour ;
  //   · `facteurDesHalteres` est ce que `seanceAEcrire` applique : 1 ou 2, jamais autre chose.
  // ⚠️ LES SEUILS SONT MESURÉS SUR CINQ HISTORIQUES IMPORTÉS (deux vrais changements : de × 1,96 à × 2,8 ; les plus fortes hausses qui n'en sont pas :
  // × 1,71 ; couché haltères / couché barre en paire : 0,72 à 1,0). Assez pour choisir ce qu'on montre, jamais pour décider à la place de la personne.
  var SAUT_DES_HALTERES = 1.8, DOUBLE_PROBABLE = 1.4, SEANCES_COMPAREES = 3, SEANCES_AUTOUR = 6;
  var SAUT_JOURS_MAX = 180, CHANGEMENT_JOURS = 21;                       // au-delà de 180 jours sans l'exercice, un écart ne date rien
  var PAIRE_NETTE = 0.7, REPERE_JOURS = 120;
  var COUCHE_HALTERES = 'developpe_couche_haltere', COUCHE_BARRE = 'developpe_couche_barre';   // le seul rapport que nous ayons mesuré

  function jourDuFichier(seance) { return String((seance && seance.debut_local) || '').slice(0, 10); }
  function numero(jour) { return Mo().numeroDuJourDe(racine.THPoids.depuisJour(jour)); }                                   // un jour compté, pour les écarts
  function aDesKilos(x) { return typeof x.charge_kg === 'number' && x.charge_kg > 0; }
  // La meilleure série d'un exercice ce jour-là, à reps comparables ; un portage n'a pas de reps : ses kilos.
  function meilleurDesSeries(series) {
    var m = null;
    (series || []).forEach(function (x) {
      if (!aDesKilos(x)) return;
      var v = x.reps > 0 ? racine.THMoteur.unRMEpley(x.charge_kg, x.reps) : x.charge_kg;
      if (!m || v > m.valeur) m = { valeur: v, charge: x.charge_kg, reps: x.reps > 0 ? x.reps : null };
    });
    return m;
  }
  function medianeDesPoints(points) { return Mo().mediane(points.map(function (p) { return p.valeur; })); }

  // La charge d'après un jour contre celle d'avant : la médiane des trois séances de chaque côté. `null` : rien d'un des deux côtés.
  function rapportAutour(points, jour) {
    var avant = points.filter(function (p) { return p.jour < jour; }), apres = points.filter(function (p) { return p.jour >= jour; });
    return avant.length && apres.length ? medianeDesPoints(apres.slice(0, SEANCES_COMPAREES)) / medianeDesPoints(avant.slice(-SEANCES_COMPAREES)) : null;
  }
  // Les jours où la charge d'un exercice change d'un coup, et pour de bon : la médiane des six séances d'après contre celle des six d'avant, ET un niveau
  // jamais vu avant (le retour d'une semaine allégée ou d'une coupure double aussi la charge, mais il retrouve un niveau déjà connu). Autour d'un vrai
  // changement, les frontières voisines passent aussi le seuil : on garde celle où la marche d'une séance à l'autre est la plus haute. `long` : cette
  // marche a demandé plus de 180 jours, elle ne date rien, mais elle laisse un doute (`paireNette`).
  function sautsDe(points) {
    var sauts = [], enCours = null;
    var marcheVers = function (sens, i, avant, apres) {
      var m = medianeDesPoints(apres) / medianeDesPoints(avant);
      if ((sens > 0 ? m : 1 / m) < SAUT_DES_HALTERES) return 0;
      var connus = points.slice(0, i).map(function (p) { return p.valeur; }).sort(function (a, b) { return sens * (b - a); });
      var connu = connus[Math.floor(connus.length / 10)];                 // le plus haut niveau connu, une séance sur dix écartée (une pointe, une faute de frappe)
      if (Math.pow(medianeDesPoints(apres) / connu, sens) < DOUBLE_PROBABLE) return 0;
      return Math.pow(points[i].valeur / points[i - 1].valeur, sens);
    };
    for (var i = 2; i < points.length - 1; i++) {                        // deux séances au moins de chaque côté
      var avant = points.slice(Math.max(0, i - SEANCES_AUTOUR), i), apres = points.slice(i, i + SEANCES_AUTOUR);
      var haut = marcheVers(1, i, avant, apres), bas = haut ? 0 : marcheVers(-1, i, avant, apres);
      if (!haut && !bas) { enCours = null; continue; }
      var sens = haut ? 1 : -1, marche = haut || bas;
      if (!enCours || enCours.sens !== sens) { enCours = { sens: sens, marche: 0 }; sauts.push(enCours); }
      if (marche > enCours.marche) Object.assign(enCours, { marche: marche, jour: points[i].jour, numero: points[i].numero, long: points[i].numero - points[i - 1].numero > SAUT_JOURS_MAX });
    }
    return sauts.filter(function (s) { return s.marche >= DOUBLE_PROBABLE; });
  }

  // Un CHANGEMENT DE FAÇON DE NOTER : au moins deux exercices qui sautent dans le même sens en moins de trois semaines (un seul peut progresser vite).
  // Le plus partagé, le plus récent à égalité.
  function changementGroupe(exos, sens) {
    var tous = [], mieux = null;
    exos.forEach(function (e) { e.sauts.forEach(function (s) { if (s.sens === sens && !s.long) tous.push({ slug: e.slug, jour: s.jour, numero: s.numero }); }); });
    tous.forEach(function (a) {
      var vus = {};
      tous.forEach(function (b) { var d = b.numero - a.numero; if (d >= 0 && d <= CHANGEMENT_JOURS) vus[b.slug] = true; });
      var n = Object.keys(vus).length;
      if (n > 1 && (!mieux || n > mieux.exercices || (n === mieux.exercices && a.jour > mieux.jour))) mieux = { jour: a.jour, exercices: n };
    });
    return mieux;
  }

  // 30/12/2026 — le jour où des exercices se mettent à doubler, pour qui dit « j'ai changé en route » (`THUnCote`) : la même lecture que pour les haltères d'un import.
  // `exos` : [{ slug, seances: [{ jour, series }] }]. `null` : aucun saut, la personne donne sa date.
  function dateDuDoublement(exos) {
    var lus = exos.map(function (e) {
      var points = [];
      e.seances.slice().sort(function (a, b) { return a.jour < b.jour ? -1 : 1; }).forEach(function (s) {
        var m = meilleurDesSeries(s.series);
        if (m) points.push({ jour: s.jour, numero: numero(s.jour), valeur: m.valeur });
      });
      return { slug: e.slug, sauts: sautsDe(points) };
    });
    return dateProposee({ changement: changementGroupe(lus, 1), exos: lus });
  }

  // La paire est NETTE : aucun exercice ne double, et le couché aux haltères tient au moins 70 % du couché à la barre, au début comme à la fin. Une séance
  // sans barre proche se juge contre la plus proche qui en a une : une vieille période « un seul », sans barre, se voit là.
  function paireNette(exos, barre) {
    var couche = exos.filter(function (e) { return e.slug === COUCHE_HALTERES; })[0];
    if (!couche || changementGroupe(exos, -1) || exos.some(function (e) { return e.sauts.some(function (s) { return s.sens > 0; }); })) return false;
    var avec = [], sans = [];
    couche.points.forEach(function (p) {
      var proches = barre.filter(function (b) { return Math.abs(b.numero - p.numero) <= REPERE_JOURS; });
      if (proches.length) avec.push({ point: p, valeur: p.valeur / medianeDesPoints(proches) }); else sans.push(p);
    });
    if (avec.length < SEANCES_COMPAREES) return false;
    var face = sans.map(function (p) {
      var loin = function (x) { return Math.abs(x.point.numero - p.numero); };
      return { valeur: p.valeur / avec.reduce(function (a, b) { return loin(b) < loin(a) ? b : a; }).point.valeur };
    });
    var moitie = Math.ceil(avec.length / 2);
    return [avec.slice(0, moitie), avec.slice(-moitie), face].every(function (l) { return !l.length || medianeDesPoints(l) >= PAIRE_NETTE; });
  }

  // Ce que le fichier dit des haltères. `outils` : `exo(slug)` (la fiche du catalogue), `reglage(slug)` (ce que la personne a DIT de l'exercice : un seul
  // haltère, il n'est plus concerné). Les séances déjà là éclairent la lecture ; seules celles qui ENTRENT (cochées) seront converties. `null` : aucun
  // exercice à deux haltères n'entre, il n'y a rien à demander.
  function constatDesHalteres(lignes, index, outils) {
    var par = {}, barre = [], slugs = {};
    var slugDe = function (nom) { if (!Object.prototype.hasOwnProperty.call(slugs, nom)) slugs[nom] = slugDuNom(index, nom); return slugs[nom]; };
    (lignes || []).filter(function (l) { return l.verdict !== 'doublon' && jourDuFichier(l.seance); })
      .sort(function (a, b) { return a.seance.debut_local < b.seance.debut_local ? -1 : a.seance.debut_local > b.seance.debut_local ? 1 : 0; })
      .forEach(function (l) {
        var entre = !!l.coche && !intouchable(l), jour = jourDuFichier(l.seance), duJour = {};
        l.seance.exercices.forEach(function (e) {
          var slug = slugDe(e.nom);
          if (!slug || (slug !== COUCHE_BARRE && !Mo().chargeEstLaPaire(outils.exo(slug), outils.reglage(slug)))) return;
          duJour[slug] = (duJour[slug] || []).concat(e.series.filter(aDesKilos));
        });
        Object.keys(duJour).forEach(function (slug) {
          var m = meilleurDesSeries(duJour[slug]);
          if (!m) return;
          var point = { jour: jour, numero: numero(jour), valeur: m.valeur, charge: m.charge, reps: m.reps, entre: entre, series: duJour[slug].length };
          if (slug === COUCHE_BARRE) { barre.push(point); return; }
          if (!par[slug]) par[slug] = { slug: slug, nom: (outils.exo(slug) || {}).nom || slug, points: [], series: 0 };
          par[slug].points.push(point);
          if (entre) par[slug].series += point.series;
        });
      });
    var tous = Object.keys(par).map(function (s) {
      par[s].sauts = sautsDe(par[s].points);
      par[s].base = par[Mo().baseDeVariante(outils.exo(s))] || null;           // l'exercice dont celui-ci est une variante, s'il est dans le fichier
      return par[s];
    });
    var exos = tous.filter(function (e) { return e.series > 0; }).sort(function (a, b) {
      return (b.slug === COUCHE_HALTERES) - (a.slug === COUCHE_HALTERES) || b.series - a.series || (a.nom < b.nom ? -1 : 1);
    });
    if (!exos.length) return null;
    return { exos: exos, changement: changementGroupe(tous, 1), nette: paireNette(tous, barre) };
  }

  // Depuis un jour, deux exercices (ou le seul qu'il y a) dépassent de 40 % tout ce qu'ils montraient avant : la façon de noter a peut-être changé. Une seule
  // séance suffit : il ne s'agit que de redemander, jamais de convertir.
  function monteDepuis(constat, le) {
    var n = constat.exos.filter(function (e) {
      var haut = function (points) { return Math.max.apply(null, points.map(function (p) { return p.valeur; })); };
      var avant = e.points.filter(function (p) { return p.jour <= le; }), apres = e.points.filter(function (p) { return p.jour > le; });
      return avant.length > 0 && apres.length > 0 && haut(apres) >= DOUBLE_PROBABLE * haut(avant);
    }).length;
    return n > 1 || (n === 1 && constat.exos.length === 1);
  }

  function dernierQuiEntre(points) { return points.filter(function (p) { return p.entre; }).pop() || null; }
  // La date à proposer : celle du changement groupé ; sinon le dernier exercice qui double (la personne vient de dire qu'elle a changé). `null` : on demande.
  function dateProposee(constat) {
    if (constat.changement) return constat.changement.jour;
    var jours = [];
    constat.exos.forEach(function (e) { e.sauts.forEach(function (s) { if (s.sens > 0 && !s.long) jours.push(s.jour); }); });
    return jours.sort().pop() || null;
  }

  // Une VARIANTE qui était déjà notée en paire quand le reste ne l'était pas : avant `jusqua` (`null` : partout), elle vaut près du double de son exercice de
  // base fait dans les mêmes mois. La doubler écrirait des kilos jamais soulevés (un décliné à 44 kg deviendrait 88), et un record. Seulement dans ce sens : une
  // variante légère (les élévations en Y) ne dit rien de sa base.
  function dejaEnPaire(e, jusqua) {
    if (!e.base) return false;
    var retenus = function (points) { return points.filter(function (p) { return !jusqua || p.jour < jusqua; }); };
    var base = retenus(e.base.points), rapports = [];
    retenus(e.points).forEach(function (p) {
      var proches = base.filter(function (b) { return Math.abs(b.numero - p.numero) <= REPERE_JOURS; });
      if (proches.length) rapports.push(p.valeur / Math.max.apply(null, proches.map(function (b) { return b.valeur; })));
    });
    return rapports.length > 0 && Mo().mediane(rapports) >= SAUT_DES_HALTERES;
  }

  // Ce que devient chaque exercice pour une réponse : `{ slug, nom, charge, double, jusqua, aPart, telQuel }`. `jusqua` : le premier jour NON doublé
  // (`null` : tout l'est). `etat` : `{ r: 'deux' | 'un' | 'periode', avant: la date choisie, exos: { slug: vrai | faux } (décoché, recoché) }`.
  function planDesHalteres(constat, etat) {
    var vide = { jour: null, exos: [] };
    if (!constat || !etat || (etat.r !== 'un' && etat.r !== 'periode')) return vide;
    var dit = function (e, defaut) { var x = etat.exos && etat.exos[e.slug]; return typeof x === 'boolean' ? x : defaut; };
    if (etat.r === 'un') {
      var tous = constat.exos.map(function (e) {
        var charge = dernierQuiEntre(e.points).charge, deja = dejaEnPaire(e, null);
        return { slug: e.slug, nom: e.nom, charge: charge, double: dit(e, !deja), jusqua: null, aPart: false, telQuel: deja ? { avant: charge, apres: null, base: e.base.nom } : null };
      });
      return { jour: null, exos: tous.sort(function (a, b) { return !!b.telQuel - !!a.telQuel; }) };
    }
    var proposee = dateProposee(constat), jour = etat.avant || proposee;
    if (!jour) return vide;
    // Une date corrigée de quelques jours reste celle du même changement ; loin de lui, c'est une autre date, et les sauts se jugent contre elle.
    var repere = numero(proposee && Math.abs(numero(jour) - numero(proposee)) <= CHANGEMENT_JOURS ? proposee : jour), exos = [];
    constat.exos.forEach(function (e) {
      var loin = function (s) { return Math.abs(s.numero - repere); };
      var saut = e.sauts.filter(function (s) { return s.sens > 0 && !s.long; }).sort(function (a, b) { return loin(a) - loin(b); })[0] || null;
      var separe = !!saut && e.points.some(function (p) { return (p.numero >= repere) !== (p.numero >= saut.numero); });
      var avantRepere = e.points.some(function (p) { return p.numero < repere; });
      // « À part » : il a changé lui aussi, à SA date, et la date commune rangerait mal les séances entre les deux. Dans les trois semaines : c'est le même
      // changement. Plus tard : seulement s'il existait avant la date et n'y a pas bougé (sinon, ce saut-là est un progrès). Plus tôt : un progrès.
      var aPart = separe && (loin(saut) <= CHANGEMENT_JOURS || (saut.numero > repere && avantRepere && rapportAutour(e.points, jour) < DOUBLE_PROBABLE));
      var jusqua = aPart ? saut.jour : jour;
      var avant = e.points.filter(function (p) { return p.jour < jusqua; }), apres = e.points.filter(function (p) { return p.jour >= jusqua; });
      var dernier = dernierQuiEntre(avant);
      if (!dernier) return;                                              // rien n'entre avant la date : rien à doubler
      var defaut = aPart || (!!saut && loin(saut) <= CHANGEMENT_JOURS) || (apres.length ? rapportAutour(e.points, jusqua) >= DOUBLE_PROBABLE : !dejaEnPaire(e, jusqua));
      exos.push({ slug: e.slug, nom: e.nom, charge: dernier.charge, double: dit(e, defaut), jusqua: jusqua, aPart: aPart,
                  telQuel: defaut ? null : apres.length ? { avant: dernier.charge, apres: apres.slice(0, SEANCES_COMPAREES).pop().charge } : { avant: dernier.charge, apres: null, base: e.base.nom } });
    });
    exos.sort(function (a, b) { return (b.aPart || !!b.telQuel) - (a.aPart || !!a.telQuel); });
    return { jour: jour, exos: exos };
  }

  // Ce par quoi une charge est multipliée en entrant : `facteur(slug, 'AAAA-MM-JJ')` rend 1 ou 2.
  function facteurDesHalteres(plan) {
    var par = {};
    plan.exos.forEach(function (e) { if (e.double) par[e.slug] = e; });
    return function (slug, jour) {
      var e = Object.prototype.hasOwnProperty.call(par, slug) ? par[slug] : null;
      return e && (!e.jusqua || jour < e.jusqua) ? 2 : 1;
    };
  }

  // Une date qu'on peut prendre : un vrai jour, entre la première et la dernière séance aux haltères du fichier (au clavier, un champ de date passe par l'an 0002).
  function bornesDesHalteres(constat) {
    var jours = [];
    constat.exos.forEach(function (e) { e.points.forEach(function (p) { jours.push(p.jour); }); });
    jours.sort();
    return { min: jours[0], max: jours[jours.length - 1] };
  }
  function jourVrai(jour) { return /^\d{4}-\d{2}-\d{2}$/.test(jour) && !!racine.THPoids.depuisJour(jour); }
  function dateDesHalteres(constat, jour) {
    var b = bornesDesHalteres(constat);
    return jourVrai(jour) && jour >= b.min && jour <= b.max;
  }

  // Où en est la question. `choisi` : ce que la personne vient de toucher (`null` : rien encore). `garde` : sa réponse d'un import d'avant
  // (`profiles.cartes_semaine.halteres_import`). Rend `null` quand il n'y a rien à demander.
  //   · la paire est nette : rien, sauf si la réponse gardée doublerait quand même quelque chose (les deux se contredisent, on redemande) ;
  //   · une réponse gardée vaut pour les imports suivants, repliée, avec « Changer » ; elle ne vaut plus si les kilos ont bondi DEPUIS elle.
  function etatDesHalteres(constat, choisi, garde) {
    if (!constat) return null;
    if (choisi) return choisi;
    var g = garde && ['deux', 'un', 'periode'].indexOf(garde.r) >= 0 ? { r: garde.r, avant: jourVrai(garde.avant) ? garde.avant : null, exos: garde.exos || {}, replie: true } : null;
    var double = !!g && planDesHalteres(constat, g).exos.some(function (e) { return e.double; });
    if (constat.nette) return double ? { r: null, avant: null, exos: {} } : null;
    if (!g || (g.r === 'periode' && !g.avant) || (g.r === 'un' && monteDepuis(constat, String(garde.le || '')))) return { r: null, avant: null, exos: {} };
    return g;
  }
  // La réponse suffit pour importer : « ça dépend » attend sa date.
  function halteresRepondus(constat, etat) {
    return !etat || etat.r === 'deux' || etat.r === 'un' || (etat.r === 'periode' && !!planDesHalteres(constat, etat).jour);
  }
  // Ce qui se garde au profil : la réponse, son jour, et ce que la personne a corrigé elle-même.
  function reponseDesHalteres(constat, etat, aujourdhui) {
    if (!etat || !etat.r) return null;
    var r = { r: etat.r, le: aujourdhui };
    if (etat.r === 'periode') r.avant = planDesHalteres(constat, etat).jour;
    if (etat.r !== 'deux' && Object.keys(etat.exos || {}).length) r.exos = Object.assign({}, etat.exos);
    return r;
  }

  // Les mots de la question (la maquette du 26/12). La question et l'aide sont au « tu » (le coach parle) ; la rubrique et les réponses au « je / mon »
  // (la personne répond) : règle du 26/12. `etat.tout` : la liste entière est ouverte ; `etat.changeDate` : le champ de date l'est.
  var HALTERES_VISIBLES = 4;
  function kilos(v) { return Mo().kgTexte(v); }
  function jourLong(jour) { return Mo().jourDit(jour, { mois: 'long', annee: true }); }
  function vueDesHalteres(constat, etat) {
    if (!constat || !etat) return null;
    var plan = planDesHalteres(constat, etat);
    var ex = constat.exos.filter(function (e) { return dernierQuiEntre(e.points).reps; })[0] || constat.exos[0], serie = dernierQuiEntre(ex.points);
    var v = { titre: 'Mes haltères', repondu: halteresRepondus(constat, etat), replie: null };
    if (etat.replie) {
      var double = plan.exos.filter(function (e) { return e.double; })[0];
      v.replie = (etat.r === 'deux' ? 'Les deux ensemble' : etat.r === 'un' ? 'Un seul haltère' : 'Un seul haltère avant le ' + jourLong(plan.jour) + ', les deux après') +
        ', comme la dernière fois. ' + (double ? double.nom + ' : ' + kilos(double.charge) + ' devient ' + kilos(2 * double.charge) + '.' : 'Rien à changer.');
      return v;
    }
    var doublent = constat.changement ? ' kilos doublent sur ' + constat.changement.exercices + ' exercices autour du ' + jourLong(constat.changement.jour) + '.' : null;
    v.question = ex.nom + ', ' + kilos(serie.charge) + (serie.reps ? ' × ' + serie.reps : '') + '. Tu tenais combien dans chaque main ?';
    v.options = [
      { cle: 'deux', libelle: kilos(serie.charge / 2), sous: 'Je notais les deux ensemble.' },
      { cle: 'un', libelle: kilos(serie.charge), sous: 'Je notais un seul haltère.' },
      { cle: 'periode', libelle: 'Ça dépend de la période', sous: 'J’ai changé de façon de noter.' + (doublent ? ' Les' + doublent : '') }
    ].map(function (o) { return Object.assign(o, { choisie: etat.r === o.cle }); });
    if (!etat.r) return v;
    v.alerte = doublent && etat.r !== 'periode' ? 'Attention : tes' + doublent + ' Si tu as changé de façon de noter, choisis « Ça dépend de la période ».' : null;
    if (etat.r === 'deux') { v.aide = 'C’est aussi ce que l’app note. Rien à changer.'; return v; }
    if (etat.r === 'un') v.aide = 'L’app note les deux ensemble : tes kilos sont doublés. Décoche un exercice où tu notais déjà les deux.';
    else if (!plan.jour) v.aide = 'Quand as-tu commencé à noter les deux ensemble ?';
    else {
      if (!etat.avant) v.aide = 'Voilà ce que tes séances montrent :';
      v.dates = [['Avant le ' + jourLong(plan.jour), 'un seul haltère'], ['Après', 'les deux ensemble']];
    }
    if (etat.r === 'periode') {
      v.date = { jour: plan.jour, min: bornesDesHalteres(constat).min, max: bornesDesHalteres(constat).max, ouverte: !plan.jour || !!etat.changeDate, libelle: 'Date du changement' };
      if (plan.jour && !plan.exos.length) v.aucun = 'Aucune séance aux haltères avant cette date : rien à changer.';
    }
    v.lignes = plan.exos.map(function (e) {
      var deviendra = kilos(e.charge) + ' devient ' + kilos(2 * e.charge), sous = null;
      var deja = e.telQuel && e.telQuel.base && !e.double ? kilos(e.telQuel.avant) + ', bien plus que ' + e.telQuel.base + ' : gardé tel quel' : null;
      if (etat.r === 'periode') {
        var date = e.aPart ? 'le ' + jourLong(e.jusqua) : 'cette date';
        sous = e.double ? (e.aPart ? 'Change plus ' + (e.jusqua > plan.jour ? 'tard' : 'tôt') + '. ' : '') + deviendra + ' avant ' + date
          : deja ? deja
          : e.telQuel ? (e.telQuel.avant === e.telQuel.apres ? kilos(e.telQuel.avant) + ' avant comme après' : kilos(e.telQuel.avant) + ' avant, ' + kilos(e.telQuel.apres) + ' après') + ' : gardé tel quel'
          : 'Gardé tel quel';
      } else sous = deja;
      return { slug: e.slug, nom: e.nom, coche: e.double, sous: sous, de: Mo().nombreTexte(e.charge), vers: kilos(2 * e.charge), tel: kilos(e.charge) };
    });
    var n = v.lignes.length, part = plan.exos.filter(function (e) { return e.aPart || e.telQuel; }).length;
    if (etat.r === 'periode') {
      v.repli = n ? (n > 1 ? 'Voir les ' + n + ' exercices' : 'Voir l’exercice') + (part ? ', dont ' + part + ' à part' : '') : null;
    } else if (n > HALTERES_VISIBLES + 1 && !etat.tout) {
      v.lignes = v.lignes.slice(0, HALTERES_VISIBLES);
      v.plus = 'Voir les ' + (n - HALTERES_VISIBLES) + ' autres';
    }
    return v;
  }
  // La phrase de la fin, quand des kilos ont été doublés : comment noter la suite.
  function finDesHalteres(plan) {
    var doubles = plan.exos.filter(function (x) { return x.double; });
    var e = doubles.filter(function (x) { return !x.aPart; })[0] || doubles[0];
    if (!e) return null;
    return { titre: 'Haltères : les deux ensemble.',
             texte: kilos(e.charge) + ' dans chaque main, c’est ' + kilos(2 * e.charge) + '. Note-les comme ça en séance aussi.' };
  }

  // ── Ce qui s'écrit ──────────────────────────────────────────────────────
  //
  // La séance sous la forme du modèle de l'app, prête pour
  // `THSeance.ligneSession` et `THSeance.lignes` — les deux seules portes vers
  // les colonnes (`verifierColonnes`). Les séries d'un exercice laissé de côté
  // (ou encore sans nom) ne partent pas ; les autres sont numérotées dans
  // l'ordre de lecture (`rang`, 1…n).
  //   `ids` : `{ seance, serie(rang) }` — les identifiants tirés du nom
  //   (`THMoteur.idDImport`), calculés par l'appelant.
  //   `index` : les noms résolus au moment d'écrire.
  //   `facteur` : ce que la réponse aux haltères multiplie (`facteurDesHalteres`) ; absent, les kilos partent tels quels.
  // Rend null si aucune série ne part : une séance vide n'est pas importée.
  function valeursRefusees(x) {
    return ['duree_s', 'distance_m'].filter(function (c) { return Mo().refuseeParLaBase(c, x[c]); });
  }
  function seanceAEcrire(s, ids, index, userId, facteur) {
    var rang = 0;
    var exercices = [];
    var jour = jourDuFichier(s);
    s.exercices.forEach(function (e) {
      var slug = slugDuNom(index, e.nom);
      if (!slug || !e.series.length) return;
      var fois = facteur ? facteur(slug, jour) : 1;                     // aux haltères, un seul noté : la paire entre
      exercices.push({
        exercise_slug: slug, note: e.note, groupe_superset: e.groupe_superset,
        series: e.series.map(function (x) {
          rang++;
          // Prompt 131 — Hevy n'exporte ni D+ ni étages : toutes les colonnes de mesure partent à
          // `null` (la table des champs, `colonnesDeSerie`), puis celles que Hevy porte.
          var vides = {}, refusees = {};
          Mo().colonnesDeSerie().forEach(function (c) { vides[c] = null; });
          // Une valeur que la base refuserait ferait refuser TOUTES les séries de la séance : elle seule ne part pas.
          valeursRefusees(x).forEach(function (c) { refusees[c] = null; });
          return Object.assign(vides, {
            id: ids.serie(rang), source: 'hevy', type_serie: x.type_serie,
            charge_kg: fois > 1 && aDesKilos(x) ? x.charge_kg * fois : x.charge_kg, reps: x.reps, duree_s: x.duree_s, distance_m: x.distance_m,
            // `sets_rpe_ok` : 0 < rpe ≤ 10. Hors de là, la ligne serait refusée
            // (23514, définitif) et bloquerait la file : le RPE ne part pas.
            rpe: typeof x.rpe === 'number' && x.rpe > 0 && x.rpe <= 10 ? x.rpe : null,
            ressenti: null, note: null, validee_a: null, repos_s: null,
            rang_origine: rang
          }, refusees);
        })
      });
    });
    if (!rang) return null;
    return {
      // 147 — « Sans heure de fin » : la séance entre, `fin` vide (jamais devinée, jamais celle du fichier).
      id: ids.seance, user_id: userId, debut: s.debut, fin: s.sans_fin ? null : (s.fin || null),
      titre: s.titre || null, note: s.note || null, salle: null, routine_id: null,
      source: 'hevy', source_ref: s.ref, statut: 'terminee',
      exercices: exercices
    };
  }

  // ⚠️ LES RECORDS D'UN IMPORT : seulement pour une séance PLUS RÉCENTE QUE
  // LA DERNIÈRE SÉANCE DÉJÀ LÀ de la personne (`base`, relevée avant d'écrire),
  // dans l'ordre des dates. Plus ancienne, aucun : le journal ne se réécrit
  // pas, et un record inscrit après coup dans le passé serait faux pour tout ce
  // qui a suivi. Rend les séances retenues, de la plus ancienne à la plus récente.
  function avecRecords(seances, base) {
    var derniere = -Infinity;
    (base || []).forEach(function (b) {
      var t = b ? Date.parse(b.debut) : NaN;
      if (!isNaN(t) && t > derniere) derniere = t;
    });
    return (seances || []).filter(function (s) { return s && Date.parse(s.debut) > derniere; })
      .sort(function (a, b) { return Date.parse(a.debut) - Date.parse(b.debut); });
  }

  // Le nombre de séries qui partiront (pour la file et la progression).
  function seriesAEcrire(s, index) {
    return s.exercices.reduce(function (n, e) { return n + (slugDuNom(index, e.nom) ? e.series.length : 0); }, 0);
  }

  // ══ 246 — LES MESURES DE HEVY (le CSV des pesées) ══════════════════════════════════════════════════════════════
  //
  // En-tête attendu (source tierce, À CONFIRMER sur un vrai fichier) : `date`, `weight_kg`, puis `fat_percent` et des
  // `*_cm` IGNORÉS — seul le poids est importé (minimisation : `masse_grasse_pct` n'est jamais remplie par ce lot).
  // Même analyseur CSV (`lignesCsv`) et même lecteur de date (`dateCsv`, ses mois, son refus `enAnglais`) que les
  // séances. LE JOUR EST LE TEXTE DE LA DATE (« 23 oct. 2023 » → 2023-10-23), jamais repassé par un `Date` en UTC.
  // Un en-tête inconnu : rien n'est lu (un nom n'est jamais deviné) ; `weight_lbs` seul : refusé avec sa raison.
  // Rien n'est réexporté ; l'écran ne pose une cellule que par `textContent`.
  var MESURES_OCTETS_MAX = 2 * 1024 * 1024, MESURES_LIGNES_MAX = 5000;
  function jourDeLaPersonne(d) {
    var ref = d instanceof Date ? d : new Date();
    return ref.getFullYear() + '-' + deux(ref.getMonth() + 1) + '-' + deux(ref.getDate());
  }
  function enteteDeMesures(texte) {
    var premiere = String(texte || '').replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)[0];
    var brutes = lignesCsv(premiere);
    return brutes.length ? brutes[0].map(function (c) { return String(c).trim().toLowerCase(); }) : [];
  }
  // Un CSV de mesures : une colonne `date`, un poids (`weight_kg`, ou `weight_lbs` qui sera refusé avec sa raison) et
  // aucune colonne de séance. Tout autre fichier garde le chemin des séances, inchangé.
  function estUnCsvDeMesures(texte) {
    var e = enteteDeMesures(texte);
    return e.indexOf('date') >= 0 && (e.indexOf('weight_kg') >= 0 || e.indexOf('weight_lbs') >= 0) &&
      e.indexOf('exercise_title') < 0 && e.indexOf('start_time') < 0;
  }
  // 256 — LES MESURES SE LISENT EN FRANÇAIS SEULEMENT (prévu dès 246 : « Hevy en français »). `dateCsv` lit aussi l'anglais (118, pour les
  // SÉANCES : « 16 Jun 2026, 10:24 », « Oct 2, 2026, 5:54 PM ») ; une pesée datée ainsi aurait été importée sans que l'écran dise « Hevy en
  // français ». Un mois qui n'existe qu'en anglais, ou la forme « mois jour, année », est refusé avec `enAnglais`.
  var RE_MOIS_ANGLAIS_SEUL = /(^|[^a-z])(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|september|october|november|december)([^a-z]|$)/;
  function dateCsvFrancais(s) {
    var t = norme(s);
    if (RE_CSV_MJA.test(t) || RE_MOIS_ANGLAIS_SEUL.test(t)) {
      var e = new Error('date en anglais : ' + s);
      e.enAnglais = true;
      throw e;
    }
    return dateCsv(s);
  }
  function lireMesuresCsv(texte, aujourdhui) {
    var sortie = { pesees: [], ecartees: 0, raison: null };
    var brutes = lignesCsv(String(texte || '').replace(/^\uFEFF/, ''));
    if (brutes.length < 2) { sortie.raison = 'vide'; return sortie; }
    var entete = brutes[0].map(function (c) { return String(c).trim().toLowerCase(); });
    var iD = entete.indexOf('date'), iW = entete.indexOf('weight_kg');
    if (iW < 0) { sortie.raison = entete.indexOf('weight_lbs') >= 0 ? 'unite' : 'entete'; return sortie; }
    if (iD < 0) { sortie.raison = 'entete'; return sortie; }
    var lignes = brutes.slice(1);
    if (lignes.length > MESURES_LIGNES_MAX) { sortie.raison = 'longueur'; return sortie; }
    var P = racine.THPoids;
    var min = P ? P.POIDS_MIN : 20, max = P ? P.POIDS_MAX : 400;
    var auj = jourDeLaPersonne(aujourdhui);
    var parJour = {}, illisibles = 0, anglais = false;
    lignes.forEach(function (v) {
      var local, kg;
      try { local = dateCsvFrancais(v[iD]); }
      catch (e) { illisibles++; if (e && e.enAnglais) anglais = true; sortie.ecartees++; return; }
      var jour = local.slice(0, 10), heure = local.slice(11, 16);
      // Un jour qui n'existe pas au calendrier (2024-02-31) : aller-retour par `THPoids.depuisJour`.
      if (P && !P.depuisJour(jour)) { sortie.ecartees++; return; }
      try { kg = nombreLu(vide(v[iW])); } catch (e) { sortie.ecartees++; return; }
      if (!(kg > min && kg < max) || jour > auj || jour < racine.THPoids.MESURES_DEPUIS) { sortie.ecartees++; return; }
      var deja = parJour[jour];
      if (!deja || heure < deja.heure) parJour[jour] = { date: jour, poids_kg: kg, heure: heure };
    });
    if (illisibles === lignes.length) { sortie.raison = 'date'; if (anglais) sortie.enAnglais = true; return sortie; }
    sortie.pesees = Object.keys(parJour).sort().map(function (j) {
      return { date: parJour[j].date, poids_kg: parJour[j].poids_kg };
    });
    return sortie;
  }

  // L'aperçu des mesures : les jours DÉJÀ PESÉS dans TrainBase (`dejaPesees`, toutes sources) sont retirés AVANT
  // l'écriture — ils gardent leur valeur. `{ aImporter, dejaLa, ecartees, du, au, trouvees }`.
  function apercuDesMesures(lecture, dejaPesees) {
    var jours = {};
    (dejaPesees || []).forEach(function (l) { if (l && l.date) jours[String(l.date).slice(0, 10)] = true; });
    var toutes = (lecture && lecture.pesees) || [];
    var aImporter = toutes.filter(function (p) { return !jours[p.date]; });
    return {
      trouvees: toutes.length, aImporter: aImporter, dejaLa: toutes.length - aImporter.length,
      ecartees: (lecture && lecture.ecartees) || 0,
      du: toutes.length ? toutes[0].date : null, au: toutes.length ? toutes[toutes.length - 1].date : null
    };
  }
  function jourCourt(iso) {
    return Mo().jourDit(String(iso || ''), { annee: true });
  }
  // Les phrases de l'écran, au mot près de la maquette (écran C).
  function phrasesDesMesures(a) {
    var out = [];
    out.push(a.trouvees + (a.trouvees > 1 ? ' pesées trouvées' : ' pesée trouvée') +
      (a.du ? ' \u00b7 du ' + jourCourt(a.du) + ' au ' + jourCourt(a.au) : ''));
    if (a.dejaLa) {
      out.push(a.dejaLa + (a.dejaLa > 1 ? ' jours déjà pesés' : ' jour déjà pesé') + ' dans TrainBase : ' +
        (a.dejaLa > 1 ? 'tes pesées sont gardées telles quelles.' : 'ta pesée est gardée telle quelle.'));
    }
    if (a.ecartees) {
      out.push(a.ecartees + (a.ecartees > 1 ? ' lignes écartées : valeur hors des bornes, ou date illisible ou hors période.' : ' ligne écartée : valeur hors des bornes, ou date illisible ou hors période.'));
    }
    out.push('Seul le poids est importé.');
    return out;
  }
  function libelleDImporterPesees(n) {
    return n ? 'Importer ' + n + (n > 1 ? ' pesées' : ' pesée') : 'Importer';
  }

  // ── Les mots de l'écran (au mot près, K1 et la maquette) ─────────────────
  function lireLocal(local) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(local || ''));
    if (!m) return null;
    return { a: Number(m[1]), mo: Number(m[2]), j: Number(m[3]), h: Number(m[4]), mi: Number(m[5]),
             js: new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay() };
  }

  // « samedi 19 sept. · 19 h 31 » (l'année si elle n'est pas `anneeRef`).
  function jourEtHeure(local, anneeRef) {
    var d = lireLocal(local);
    if (!d) return '';
    return Mo().jourDit(d.a + '-' + deux(d.mo) + '-' + deux(d.j), { nom: true, annee: anneeRef }) + ' · ' + Mo().heureDite(d.h, d.mi);
  }

  // « Du samedi 19 au vendredi 25 septembre » ; une seule date : « Le samedi 19 septembre ».
  function periode(lignes, anneeRef) {
    var locs = (lignes || []).map(function (l) { return l.seance.debut_local; }).filter(Boolean).sort();
    if (!locs.length) return '';
    var a = lireLocal(locs[0]), b = lireLocal(locs[locs.length - 1]);
    var jour = function (d) { return Mo().JOURS[d.js] + ' ' + Mo().quantieme(d.j); };
    var annee = function (d) { return d.a !== anneeRef ? ' ' + d.a : ''; };
    if (locs[0].slice(0, 10) === locs[locs.length - 1].slice(0, 10)) {
      return 'Le ' + jour(a) + ' ' + Mo().MOIS_LONGS[a.mo - 1] + annee(a);
    }
    if (a.a === b.a && a.mo === b.mo) return 'Du ' + jour(a) + ' au ' + jour(b) + ' ' + Mo().MOIS_LONGS[b.mo - 1] + annee(b);
    if (a.a === b.a) return 'Du ' + jour(a) + ' ' + Mo().MOIS_LONGS[a.mo - 1] + ' au ' + jour(b) + ' ' + Mo().MOIS_LONGS[b.mo - 1] + annee(b);
    return 'Du ' + jour(a) + ' ' + Mo().MOIS_LONGS[a.mo - 1] + ' ' + a.a + ' au ' + jour(b) + ' ' + Mo().MOIS_LONGS[b.mo - 1] + ' ' + b.a;
  }

  function pluriel(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }

  // L'heure d'un instant dans le fuseau du téléphone : « 17 h 40 ».
  function heureDansFuseau(iso, fuseau) {
    var t = Date.parse(iso);
    if (isNaN(t)) return '';
    var p = {};
    formatDe(fuseau || fuseauDuTelephone()).formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value; });
    return Mo().heureDite(Number(p.hour) % 24, Number(p.minute));
  }

  // La sous-ligne d'une séance de l'aperçu : ses exercices, ou son verdict.
  // « sans doute la même » dit l'heure de la séance de la personne, dans le
  // fuseau du téléphone.
  // Une ligne qu'on ne peut pas cocher : déjà dans l'app, ou en double dans ce qui vient d'être lu.
  function intouchable(l) { return l.verdict === 'deja_la' || l.verdict === 'doublon'; }

  function sousLigne(l, fuseau) {
    if (l.verdict === 'doublon') return 'En double dans ce que tu importes : comptée une seule fois';
    if (l.verdict === 'deja_la') return 'Déjà dans l’app — laissée telle quelle';
    if (l.verdict === 'meme_seance') {
      return 'Une séance de l’app commence à ' + heureDansFuseau(l.avec.debut, fuseau) + ' ce jour-là : sans doute la même.';
    }
    return pluriel(l.exercices, 'exercice', 'exercices') + ' · ' + pluriel(l.series, 'série', 'séries') +
      (l.ecartees ? '. ' + pluriel(l.ecartees, 'durée ou distance impossible ne sera pas reprise',
        'durées ou distances impossibles ne seront pas reprises') + '.' : '');
  }

  // Ce que l'aperçu dit au-dessus du bouton, la liste étant repliée : ce qui est déjà dans l'app, et ce que l'app a décoché
  // elle-même parce que c'est sans doute la même séance. Rien à dire : liste vide.
  function constats(lignes) {
    var n = function (v) { return lignes.filter(function (l) { return l.verdict === v; }).length; };
    var la = n('deja_la'), meme = n('meme_seance'), out = [];
    if (la) {
      out.push(la + n('doublon') === lignes.length ? 'Déjà dans l’app : rien de nouveau à importer.'
        : 'Déjà dans l’app : ' + pluriel(la, 'séance, laissée telle quelle', 'séances, laissées telles quelles') + '.');
    }
    if (meme) {
      out.push(meme > 1 ? meme + ' séances sont sans doute déjà dans l’app : je les ai décochées, vérifie-les en dessous.'
        : 'Une séance est sans doute déjà dans l’app : je l’ai décochée, vérifie-la en dessous.');
    }
    return out;
  }

  // Les deux phrases de la fin. « 1 était déjà dans l'app, 1 laissée de côté. »
  function phrasesDeFin(r) {
    var n = r.importees, k = r.dejaLa, j = r.deCote;
    var morceaux = [];
    if (k) morceaux.push(k + (k > 1 ? ' étaient' : ' était') + ' déjà dans l’app');
    if (j) morceaux.push(j + (j > 1 ? ' laissées' : ' laissée') + ' de côté');
    return {
      titre: n + (n > 1 ? ' séances importées.' : ' séance importée.'),
      detail: morceaux.length ? morceaux.join(', ') + '.' : null,
      suite: n > 1 ? 'Elles comptent dès maintenant pour ton coach et ta progression.'
        : n === 1 ? 'Elle compte dès maintenant pour ton coach et ta progression.' : null
    };
  }

  var MESSAGES = {
    texte: 'Je ne reconnais pas ce texte. Copie-le depuis Hevy : une séance → Partager → Copier.',
    fichier: 'Ce fichier n’est pas un export de séances Hevy ou Strong.',
    recu: 'Reçu d’une autre app ou d’un site.',
    recuAttend: 'Je lis ton fichier dès que tes séances sont à jour.',
    recuGarde: function (empeche) { return empeche + ' Ton fichier est gardé : rouvre l’import pour le lire.'; },
    recuFenetre: 'L’app est ouverte dans une autre fenêtre. Ton fichier est gardé : touche « Utiliser ici » pour l’importer.',
    partageVide: 'Je n’ai pas reçu ton fichier. Partage-le de nouveau, ou choisis-le ici.',
    // 269 — Strong : un type de série que rien ne dit n'est jamais deviné ; l'unité de l'ancien format se demande.
    strongType: function (v) { return 'Ce fichier Strong contient des séries de type « ' + v + ' » que je ne sais pas lire : rien n’est importé.'; },
    strongUnite: 'Ce fichier ne dit pas l’unité du poids. Kilos ou livres ?',
    // 118 (audit du 16/10, 03 #12) — un Hevy réglé en anglais : ce n'est pas « pas un export ».
    fichierAnglais: 'Export en anglais : change la langue de Hevy en français et réexporte.',
    texteAnglais: 'Texte en anglais : change la langue de Hevy en français et copie-le de nouveau.',
    // 246 — le CSV des mesures (pesées) : refus dits, jamais devinés.
    mesuresEntete: 'Ce fichier n’est pas un export de mesures Hevy.',
    mesuresUnite: 'Les mesures en livres ne sont pas lues : exporte-les en kilos.',
    mesuresVide: 'Ce fichier ne contient aucune pesée.',
    mesuresDate: 'Je ne lis pas les dates de ce fichier.',
    mesuresLongueur: 'Fichier trop long.',
    mesuresRien: 'Aucune pesée à importer dans ce fichier.',
    connexion: 'L’import demande une connexion.',
    fenetre: 'L’app est ouverte dans une autre fenêtre : importe depuis celle-là.',
    // La fin d'un import arrêté par le réseau : le relancer ne double rien (la même référence, le même identifiant).
    arretReseau: function (reste) {
      if (!reste) return 'Le réseau a coupé : les dernières séances partiront à son retour.';
      return 'Le réseau a coupé : ' + pluriel(reste, 'séance reste', 'séances restent') + ' à importer. Relance le même import : ' +
        'ce qui est déjà là ne sera pas doublé.';
    },
    arretFenetre: function (reste) {
      return 'Une autre fenêtre a pris la main' + (reste ? ' : ' + pluriel(reste, 'séance reste', 'séances restent') + ' à importer' : '') +
        '. Relance le même import depuis elle : ce qui est déjà là ne sera pas doublé.';
    },
    refusees: function (n) {
      return n > 1 ? n + ' séances ont été refusées par le serveur. Elles restent sur ce téléphone.'
        : 'Une séance a été refusée par le serveur. Elle reste sur ce téléphone.';
    },
    attend: 'Le bouton attend que chaque exercice soit rattaché ou laissé de côté.',
    halteres: 'Réponds pour tes haltères',
    halteresDate: 'Choisis la date',
    souvenir: 'Je m’en souviendrai pour tes prochains imports.'
  };

  // Le titre de la feuille de rattachement : « « Good Morning (Barre) » chez Hevy, c'est… ». `strong` : le fichier vient de Strong.
  function titreRattacher(nom, strong) { return '« ' + nom + ' » chez ' + (strong ? 'Strong' : 'Hevy') + ', c’est…'; }
  // 126 (ECRAN-SAISIE §7 quindecies.11) — la recherche n'est plus pré-remplie avec le nom Hevy : le champ s'ouvre vide,
  // et « Les plus proches » (`Routines.plusProches`) disent pourquoi.

  var api = {
    norme: norme,
    lireTexte: lireTexte,
    lireCsv: lireCsv,
    lireStrong: lireStrong, formatDuCsv: formatDuCsv,
    lireMesuresCsv: lireMesuresCsv, estUnCsvDeMesures: estUnCsvDeMesures, apercuDesMesures: apercuDesMesures,
    phrasesDesMesures: phrasesDesMesures, libelleDImporterPesees: libelleDImporterPesees,
    MESURES_OCTETS_MAX: MESURES_OCTETS_MAX, MESURES_LIGNES_MAX: MESURES_LIGNES_MAX,
    lignesCsv: lignesCsv,
    versUTC: versUTC,
    fuseauDuTelephone: fuseauDuTelephone,
    indexDesNoms: indexDesNoms,
    slugDuNom: slugDuNom,
    preparer: preparer,
    verdict: verdict, constats: constats,
    verdictDetaille: verdictDetaille,
    apercu: apercu, dureeLongue: dureeLongue, get SEUIL_LONGUE_MS() { return seuilLongue(); },
    recalculer: recalculer, intouchable: intouchable,
    nomsARattacher: nomsARattacher,
    pretAImporter: pretAImporter,
    dateDuDoublement: dateDuDoublement,
    constatDesHalteres: constatDesHalteres, etatDesHalteres: etatDesHalteres, planDesHalteres: planDesHalteres, facteurDesHalteres: facteurDesHalteres,
    halteresRepondus: halteresRepondus, reponseDesHalteres: reponseDesHalteres, dateDesHalteres: dateDesHalteres, vueDesHalteres: vueDesHalteres, finDesHalteres: finDesHalteres,
    seanceAEcrire: seanceAEcrire,
    avecRecords: avecRecords,
    seriesAEcrire: seriesAEcrire,
    jourEtHeure: jourEtHeure,
    periode: periode,
    sousLigne: sousLigne,
    heureDansFuseau: heureDansFuseau,
    phrasesDeFin: phrasesDeFin,
    titreRattacher: titreRattacher,
    MESSAGES: MESSAGES
  };

  racine.THImportHevy = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
