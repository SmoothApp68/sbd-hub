// v2/js/annee.js — l'écran « Ton année » (chantier 95, BILANS-V1, maquette `maquette-ton-annee-v11.html`).
//
// ⚠️ L'ÉCRAN LIT LE BILAN, IL NE LE REFAIT PAS : `faits.bilanDePeriode` (le module des faits, qui assemble l'entrée de
// `THBilans`) rend les chiffres ; ce module les MET EN MOTS et en scène — défilement seul (les durées de la maquette,
// déjà × 1,4), pause au doigt, `ajuste()` qui réduit les grands chiffres à la largeur disponible moins les marges,
// « Partager » sur chaque écran (une image dessinée sur l'appareil, sans serveur), la plaque finale sans le coach.
// L'état du jeu arrive calculé (`Jeu.etatDuJeu`, par l'écran de l'app) ; rien n'est écrit.
//
// `ouvrir(hote, vue)` — `vue = { bilan, qui, jeu: { debut, fin } | null, surDetail(), surFermer() }`.
// `ecrans(vue)` (pur) : la liste des écrans, chacun `{ cle, d, ... }` — ce que montrent l'écran ET l'image.

(function (racine) {
  'use strict';

  var doc = racine.document;
  function M() { return racine.THModele; }

  // ── Les mots ──────────────────────────────────────────────────────────────
  function milliers(n) { return M().nombreGroupe(Math.round(Number(n) || 0)); }
  // Les nombres de l'année s'écrivent par le formateur unique (`Modele`, MOTEUR §9.51 quater) : une charge au plus à 2 décimales
  // (0,25 kg se lit 0,25 kg), un volume en tonnes au dixième. Ici, seulement la valeur d'un compteur qui défile.
  function kg(n) { return M().kgTexte(n); }
  function tonnes(kgs) { return { v: M().tonnesValeur(kgs), dec: 1 }; }
  function texteTonnes(kgs) { return M().tonnesTexte(kgs); }
  // PR 6 des mots — LE NOM DE LA PÉRIODE DE LA STORY, une fois : « ce mois-ci » / « en septembre » (un mois), « cette année » / « en 2025 » (une année). `vue.aujourdhui` : le jour J ; sans lui, jamais « ce / cette », toujours le nom.
  function nommee(vue) {
    var p = vue.bilan.periode, J = vue.aujourdhui || null;
    if (p.type === 'mois') return M().libelleDePeriode({ genre: 'mois', cle: p.cle }, J);
    return M().libelleDePeriode({ genre: 'annee', cle: p.cle }, J);
  }
  function moisNom(cle) { return M().MOIS_LONGS[Number(String(cle).slice(5, 7)) - 1]; }
  function jourTexte(j) {
    return M().jourDit(String(j || ''), { mois: 'long' });
  }
  function sansParentheses(nom) { return String(nom || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim(); }
  // Les quatre bandes du profil (MOTEUR §9.51 sexies) : un mot, LIBELLÉ de la fourchette de reps (jamais un verdict : « muscle » ne vaut que
  // 9 à 12, « longues séries » ne dit rien de la charge) + la fourchette, fabriquée depuis la table (`Modele.libelleDeBande`).
  var MOT_DE_BANDE = { lourdes: 'force', moyennes: 'mix', hautes: 'muscle', longues: 'longues séries' };
  var PASTILLE_DE_BANDE = { lourdes: 'rouge', moyennes: 'or', hautes: 'bleu', longues: 'vert' };
  function fourchetteDeBande(cle) {
    var t = M().libelleDeBande(cle);
    return cle === 'lourdes' ? t : cle === 'longues' ? t.replace(' et plus', ' reps et plus') : t + ' reps';
  }
  // Le nom court d'une barre : `Modele.nomDeBarre` (une seule table), jamais recopié ici.
  // Un texte : des morceaux, `[texte, gras]`.
  function g(t) { return [t, true]; }

  // « 116 médailles, sur 41 exercices. » : le fait, jamais un bravo. `md` : `faits.medaillesDeLAnnee`, lu tel quel.
  function phraseDesMedailles(md) {
    if (!md || !md.total) return null;
    return [g(md.total + (md.total > 1 ? ' médailles' : ' médaille')), ', sur ', g(md.exercices + (md.exercices > 1 ? ' exercices' : ' exercice')), '.'];
  }

  // ── Les écrans (pur) ─────────────────────────────────────────────────────
  // Les durées : celles de la maquette (déjà × 1,4). 0 : le dernier, qui ne défile plus.
  // LE FAIT DE TÊTE (`bilan.tete`, `bilans.js` : les reps enchaînées ou le tonnage, jamais à zéro, `null` sans rien) : sa case sur la plaque et
  // son écran. UNE écriture pour le mois, l'année 2D et l'année 3D.
  function caseDeTete(tete) {
    if (!tete) return [];
    return [tete.mode === 'reps' ? { k: 'Enchaîné', g: M().repsTexte(tete.reps) }
      : { k: 'Soulevé', g: texteTonnes(tete.kg), q: tete.objet ? tete.objet.phrase : null }];
  }
  // Les séries au poids du corps hors du tonnage, faute de poids connu : dites à l'écran, jamais sur l'image partagée (`note`).
  function noteDeTete(tete) { return tete && tete.nonComptees > 0 ? M().phraseNonComptees(tete.nonComptees) : undefined; }
  // Les mots suivent le but et ce que la personne a fait : une seule source, `Modele.suiteDeLAnnee`.
  function suiteDeLAnnee(vue) { return M().suiteDeLAnnee(vue.objectif, vue.bilan.aLaBarre); }
  function titreDeLAnnee(vue) { return 'Ton année' + suiteDeLAnnee(vue) + '.'; }
  function ecranSalle(vue) {
    var b = vue.bilan;
    if (!b.salle || !b.salle.jours) return null;
    var sa = b.salle, js = milliers(sa.jours) + ' jour' + (sa.jours > 1 ? 's' : '');
    return sa.heures ? { cle: 'salle', d: 7000, lab: 'À la salle', chiffre: { v: sa.heures, unite: 'h' },
               txt: ['sur ', g(js), '.' + (sa.joursEntiers ? ' ≈ ' + milliers(sa.joursEntiers) + ' jour' +
                 (sa.joursEntiers > 1 ? 's' : '') + ' entier' + (sa.joursEntiers > 1 ? 's' : '') + suiteDeLAnnee(vue) + '.' : '')] }
      : { cle: 'salle', d: 7000, lab: 'À la salle', chiffre: { v: sa.jours, unite: 'jour' + (sa.jours > 1 ? 's' : ''), espace: true } };
  }
  function ecranAvance(b) {
    if (!b.avance || !b.avance.tete) return null;
    var av = b.avance, at = av.tete;
    var partout = at.partout === 'toutes' ? ' Plus lourd ' + av.qu + ' à toutes les reps.'
      : (at.partout === 'presque' ? ' Plus lourd ' + av.qu + ' à presque toutes les reps.' : '');
    return { cle: 'avance', d: 9800, lab: 'Ce qui a le plus avancé', titre: at.nom, courbe: at.courbe,
             txt: ['À ' + M().repsTexte(at.reps) + ', tu es passé de ',
                   g(M().nombreTexte(at.de) + ' à ' + kg(at.a)), '.' + partout],
             lignes: av.suivants.map(function (x) {
               return { n: x.nom + ', à ' + M().repsTexte(x.reps),
                        v: M().nombreTexte(x.de) + ' → ', em: kg(x.a) };
             }) };
  }

  // Le titre d'une période, tel que la plaque, l'image et le partage le disent : « Ton année 2026 », « Octobre 2026 ».
  function titreDe(vue) {
    var p = vue.bilan.periode;
    if (p.type === 'mois') return M().majuscule(p.libelle);
    return 'Ton année ' + p.libelle;
  }

  // ── 98 — LE MOIS (la saison a été retirée le 12/12/2026 ; maquette `maquette-saison-mois-v1.html`, décisions du 14-15/10/2026) ──────
  // Le même lecteur, les mêmes règles, la même plaque ; d'autres écrans : les records, la charge, les tonnes, la plaque
  // (les paris du coach n'y sont plus : Profil › À propos › À propos de ton coach). Le mois reprend tout l'ancien bilan du mois de Progression : ses records (`vue.records`, ceux de
  // `faits.recordsDuMois`, tous au toucher).
  // BILANS-V2 delta §3 — « L'article » d'une phrase du mois : « Au squat », « Aux tractions », « À la presse », « À l’élévation ». Le genre ne
  // se devine pas d'un nom : un pluriel (s final) dit « Aux », une voyelle ou un h « À l’ », une tête féminine connue « À la », le reste « Au ».
  var TETES_FEMININES = ['presse', 'extension', 'élévation', 'elevation', 'flexion', 'fente', 'rotation', 'poussée', 'traction'];
  function auNom(nom) {
    var n = M().nomCourt(nom), mot = n.split(/[\s-]+/)[0] || '';
    if (/[sx]$/.test(mot) && mot.length > 3) return 'Aux ' + n;
    if (/^[aeiouyéèêàh]/i.test(n)) return 'À l’' + n;
    if (TETES_FEMININES.indexOf(mot) >= 0) return 'À la ' + n;
    return 'Au ' + n;
  }
  // LES MOTS D'UNE CHARGE (M56, 23/12/2026), les mêmes au mois, à l'année et sur les plaques : c'est la plus lourde de CET exercice, pas de la
  // période (une presse à 200 kg peut être juste dessous) ; l'exercice est donc toujours le titre. `ou` : le titre d'un écran ; `quoi` : ce que
  // dit le chiffre ; `court` : le même, sous une case.
  function motsDeLaCharge(c) {
    var corps = c.variante === 'corps', court = corps ? 'ton meilleur enchaînement' : 'ta charge la plus lourde';
    return { ou: auNom(c.nom) + (c.variante === 'machine' ? ' (machine)' : ''), court: court, quoi: corps ? court : court + ', sur une série de travail' };
  }
  function caseDeLaCharge(c, texte) { return { k: sansParentheses(c.nom), g: texte, p: motsDeLaCharge(c).court }; }
  // LE MOIS (BILANS-V2 delta §3, 12/12/2026) : trois écrans de contenu au plus — `records` (en tête), `charge` (2D), `tonnes` (ou `reps`, la variante
  // du poids du corps) — puis la plaque. Retirés : à la salle, semaine par semaine, muscle, exercice, avance. AUCUN nombre d'assiduité (jours,
  // heures, séances, séries) et AUCUNE comparaison à un autre mois. Un mois sous le plancher (`bilan.sousPlancher`) n'a pas de story.
  function ecransDuMois(vue) {
    var b = vue.bilan, p = b.periode, out = [], titre = titreDe(vue);
    if (b.vide || b.sousPlancher) {
      out.push({ cle: 'vide', d: 0, lab: titre, titre: 'Aucune série de travail ' + nommee(vue) + '.' });
      return out;
    }
    var recs = vue.records || [], nRec = recs.length, tete = b.tete;
    // Les records (`vue.medailles`, `faits.medaillesDeLaListe` — rien n'est recompté ici).
    // UNE liste, lue par l'écran et par la plaque : une ligne par exercice (sans médailles, les records tels quels).
    var md = vue.medailles || null, rangees = md ? md.parExercice : recs;
    if (nRec) {
      var reste = nRec - 3;
      out.push({ cle: 'records', d: 8400, lab: 'Tes records ' + (/^[aeiouéè]/i.test(p.nom) ? 'd’' : 'de ') + p.nom,
                 lignes: rangees.slice(0, 3).map(function (r) { return { n: r.nom + ' · ' + M().nomsDesTypes(r.types), v: r.mesure }; }),
                 txt: md ? [g(md.total + (md.total > 1 ? ' médailles' : ' médaille')), '.']
                         : reste > 0 ? ['Et ', g(reste + (reste > 1 ? ' autres' : ' autre')), '.'] : null,
                 bouton: { action: 'records', texte: 'Tous les records du mois' } });
    }
    // La charge : l'exercice en titre, son chiffre, ce que c'est ; aucune comparaison, aucune mention dorée.
    var cm = b.chargeMois, corps = !!cm && cm.variante === 'corps';
    if (cm) {
      var lest = cm.variante === 'lest';
      out.push({ cle: 'charge', d: 7699, lab: motsDeLaCharge(cm).ou + ', ' + nommee(vue),
                 chiffre: corps ? { v: cm.reps, unite: M().uniteReps(cm.reps), moyen: true, espace: true }
                   : { v: cm.kg, dec: cm.kg % 1 === 0 ? 0 : 2, avant: lest ? '+' : undefined, unite: 'kg', moyen: true, espace: true },
                 txt: [motsDeLaCharge(cm).quoi] });
    }
    // Les tonnes (et leur objet, §1.2), ou, au poids du corps, les reps : une seule phrase, sans note d'écart.
    if (tete && tete.mode === 'reps') {
      out.push({ cle: 'reps', d: 6300, lab: titre, chiffre: { v: tete.reps }, txt: [M().uniteReps(tete.reps) + ' enchaînées ' + nommee(vue) + '.'] });
    } else if (tete) {
      var t = tonnes(tete.kg);
      out.push({ cle: 'tonnes', d: 7699, lab: titre, chiffre: { v: t.v, dec: t.dec, unite: 't' }, pile: true,
                 txt: ['soulevées ' + nommee(vue)].concat(tete.objet ? [' · ', g(tete.objet.phrase)] : [], ['.']), note: noteDeTete(tete) });
    }
    // La plaque : tonnes + objet (ou reps), la charge, le nombre de records ; sous la grille, les 3 premiers records.
    var cases = caseDeTete(tete);
    if (cm) cases.push(caseDeLaCharge(cm, corps ? M().repsTexte(cm.reps) : kg(cm.kg)));
    if (nRec) cases.push({ k: 'Records', g: String(nRec) });
    if (b.cardio) cases.push({ k: 'Cardio', g: M().dureeEnMinutes(b.cardio) });
    var lignes = { titre: null, l: null };
    if (nRec) lignes = { titre: 'Tes records', l: rangees.slice(0, 3).map(function (r) { return { n: sansParentheses(r.nom), v: r.mesure }; }) };
    else if ((b.exercices || []).length) lignes = { titre: 'Tes exercices du mois', l: b.exercices.slice(0, 3).map(function (x) { return { n: sansParentheses(x.nom), v: M().repsTexte(x.reps) }; }) };
    // 268 (F) — le dessin du mois : les mêmes séries que `bilan.muscles` (la somme unique `Semaine.sommeDesSeries`), sans chiffre.
    var dessin = null;
    if (b.muscles.length) {
      dessin = { volume: {}, libelles: {}, sexe: vue.sexe || null };
      b.muscles.forEach(function (m) { dessin.volume[m.muscle] = m.series; dessin.libelles[m.muscle] = m.libelle; });
    }
    out.push({ cle: 'plaque', d: 0, plaque: { an: titre, qui: vue.qui || '', cases: cases.slice(0, 6), pied: titre, heros: true, corps: dessin,
                                              titreLignes: lignes.titre, lignes: lignes.l, bouton: 'Partager mon mois' } });
    return out;
  }

  // ── 12/12/2026 — L'ÉCRAN « WINTER ARC » (BILANS-V2 delta § Winter Arc) : le contrat de la personne, clos par UN écran de « Ton année » ──
  // `vue.winterArc` (`faits.clotureDeWinterArc`, posé par l'app seulement si un contrat existe ET qu'un mouvement a monté) : les seuls
  // mouvements qui ont monté, « départ → arrivée », et la phrase que la personne a écrite. Un fait par ligne (« 137,5 kg × 3 »), aucun
  // mot sur les autres, aucune baisse, aucun « bravo ». Rien ne se calcule ici : `Modele.formatMesure` écrit les séries. Sans
  // `vue.winterArc`, aucun écran. Le lecteur 3D le rend par un document-écran sans WebGL (`bilan-texte.js`) ; le lecteur 2D, par ce même objet.
  function departDuMois(w) { return w.mouvements.some(function (m) { return !m.depart.premiere; }); }
  function lignesDeWinter(w) {
    var duMois = departDuMois(w);
    return w.mouvements.map(function (m) { return { n: M().majuscule(M().nomParle(m.nom)) + (duMois && m.depart.premiere ? ', première séance du défi' : ''), v: m.depart.mesure + ' → ' + m.arrivee.mesure }; });
  }
  function ecranWinter(vue) {
    var w = vue.winterArc;
    if (!w || !w.mouvements || !w.mouvements.length) return null;
    var phrase = w.phrase ? '« ' + w.phrase + ' »' : '';
    var sous = (departDuMois(w) ? 'De ta plus lourde série de ' + moisNom(w.mois) : 'De ta première séance du défi') + ' à ta meilleure ' + M().depuisOuPlage(w.debut, w.fin, vue.aujourdhui);
    if (!/\.$/.test(sous)) sous += '.';
    return { cle: 'winter', d: 7699, lab: 'Winter Arc', titre: 'Ton contrat', lignes: lignesDeWinter(w), txt: [sous], sous: sous,
             total: phrase ? [phrase] : null, phrase: phrase };
  }


  // ── 17/12/2026 — L'ÉCRAN « TON CORPS » (carnet corporel, étape 4 ; maquettes validées par Aurélien le 17/12) : facultatif, choisi par la personne
  // dans son carnet (`profiles.bilan_corps`, rien par défaut). `vue.corps` (`faits.corpsDeLAnnee`) et `vue.bilanCorps` (`Profil.bilanCorpsDe`).
  // Deux écrans possibles, jamais un jugement : le POIDS (la courbe des moyennes mensuelles, un point par mois) et les MENSURATIONS (la silhouette,
  // un ruban par zone mesurée au moins deux fois). Pas de couleur de gain ou de perte, aucune cible, aucune photo. Rien ne se calcule dans un
  // écran : les mots et les nombres arrivent tout faits d'ici. Les zones et leur côté viennent de `THCorps`, jamais recopiés.
  function ecransDuCorps(vue) {
    var out = [], c = vue.corps, choix = vue.bilanCorps;
    if (!c || !choix) return out;
    var an = String(vue.bilan.periode.libelle), lab = 'Ton corps en ' + an;
    if (choix.poids && c.poids) {
      var po = c.poids, d = po.depart, a = po.arrivee;
      var bas = M().kgTexte(d.kg) + ' en ' + moisNom(d.mois) + ', ' + M().kgTexte(a.kg) + ' en ' + moisNom(a.mois) + '.';
      out.push({ cle: 'poids', d: 7699, lab: lab, titre: 'Poids moyen · ' + moisNom(a.mois), chiffre: { v: a.kg, dec: a.kg % 1 === 0 ? 0 : 1, unite: 'kg' },
        sous: 'Chaque point est la moyenne d’un mois.', txt: [bas],
        donnees: { lab: lab, nom: 'Poids moyen · ' + moisNom(a.mois), valeur: M().nombreTexte(a.kg), unite: 'kg', bas: bas,
          sous: 'Chaque point est la moyenne d’un mois.', points: po.mois.map(function (m) { return { i: Number(m.mois.slice(5, 7)) - 1, kg: m.kg }; }) } });
    }
    if (choix.mensurations && c.mensurations && c.mensurations.length) {
      var Co = racine.THCorps, libelles = {};
      (Co ? Co.champs() : []).forEach(function (ch) { libelles[ch.cle] = ch.libelle; });
      var zones = c.mensurations.map(function (z) {
        var e = z.ecart, signe = e > 0 ? '+' : (e < 0 ? '−' : '');
        return { cle: z.cle, zone: z.zone, cote: z.cote, nom: libelles[z.cle] || z.zone, valeur: M().nombreTexte(z.arrivee.valeur), unite: 'cm',
                 ecart: e === 0 ? 'Comme en ' + moisNom(z.depart.date) : signe + M().nombreTexte(Math.abs(e)) + ' cm depuis ' + moisNom(z.depart.date),
                 ecartCourt: e === 0 ? 'inchangé' : signe + M().nombreTexte(Math.abs(e)) + ' cm' };   // une colonne pleine sur un petit écran
      });
      out.push({ cle: 'mensurations', d: 7699, lab: lab, titre: 'Tes mesures',
        sous: 'Seulement les zones que tu as mesurées au moins deux fois.',
        lignes: zones.map(function (z) { return { n: M().majuscule(z.nom), v: z.valeur + ' cm · ' + z.ecart }; }),
        donnees: { lab: lab, titre: 'Tes mesures', sous: 'Seulement les zones que tu as mesurées au moins deux fois.', zones: zones, sexe: vue.sexe || null } });
    }
    return out;
  }

  // Les reps de travail et leurs séries : « 6 840 » reps de travail, sur 912 séries.
  function repsDeTravail(r) {
    return [M().uniteReps(r.reps) + ' de travail, sur ', g(milliers(r.series) + ' série' + (r.series > 1 ? 's' : '')), '.'];
  }
  function ecranDesReps(tete) { return { cle: 'reps', d: 6300, lab: 'Tu as enchaîné', chiffre: { v: tete.reps }, txt: repsDeTravail(tete) }; }
  function ecrans(vue) {
    if (vue.bilan.periode.type === 'mois') return ecransDuMois(vue);
    var b = vue.bilan, p = b.periode, out = [];
    var cmp = b.versus;
    out.push({ cle: 'ouverture', d: 4480, lab: 'TrainBase', chiffre: { v: p.libelle, craie: true },
               titre: titreDeLAnnee(vue), note: 'Ça défile seul. Garde le doigt posé pour lire.' });
    if (b.vide) {
      out.push({ cle: 'vide', d: 0, lab: 'Ton année ' + p.libelle, titre: 'Aucune série de travail ' + nommee(vue) + '.' });
      return out;
    }
    // Les tonnes (au poids du corps, le fait de tête est l'écran des reps, plus bas, dans les mots de `ecranDesReps`).
    var tete = b.tete, enTonnes = !!tete && tete.mode === 'tonnes';
    if (enTonnes) {
      var t = tonnes(tete.kg);
      out.push({ cle: 'tonnes', d: 7699, lab: 'Tu as soulevé', chiffre: { v: t.v, dec: t.dec, unite: 't' }, pile: true,
                 txt: tete.objet ? [g(tete.objet.phrase), '.'] : null, note: noteDeTete(tete) });
    } else if (tete) out.push(ecranDesReps(tete));
    // Les heures et les jours à la salle (97) : un fait, jamais comparé — ni écart, ni flèche, ni « comme en ».
    var sal = ecranSalle(vue);
    if (sal) out.push(sal);
    // Mois par mois.
    if (enTonnes && b.mois.plusLourd) {
      out.push({ cle: 'mois', d: 7699, lab: 'Mois par mois', mois: b.mois,
                 txt: ['Le plus lourd : ', g(moisNom(b.mois.plusLourd.mois) + ', ' + texteTonnes(b.mois.plusLourd.kg)), '.'],
                 note: b.mois.enCours ? M().majuscule(moisNom(b.mois.enCours)) + ' est en cours.' : null });
    }
    // Reps et séries (déjà dites en tête, au poids du corps).
    if (enTonnes && b.reps.reps > 0) out.push({ cle: 'reps', d: 6300, lab: 'En', chiffre: { v: b.reps.reps }, txt: repsDeTravail(b.reps) });
    // Le profil.
    if (b.profil) {
      var pr = b.profil, bandes = M().BANDES_DE_REPS;
      out.push({ cle: 'profil', d: 9100, lab: 'Ton profil de l’année',
                 titre: pr.premier ? 'Surtout ' + MOT_DE_BANDE[pr.premier] + ', ' + fourchetteDeBande(pr.premier) + '.'
                   : 'À égalité : ' + M().enumerer(pr.egalite.map(fourchetteDeBande)) + '.',
                 barre4: bandes.map(function (c) { return pr[c]; }),
                 lignes: bandes.map(function (c) {
                   return { pastille: PASTILLE_DE_BANDE[c], v: M().pourcentTexte(pr[c]) + ' · ' + M().majuscule(MOT_DE_BANDE[c]) + ' · ' + fourchetteDeBande(c) };
                 }) });
    }
    // Le muscle de l'année.
    if (b.muscles.length) {
      var mu = b.muscles;
      out.push({ cle: 'muscle', d: 7699, lab: 'Ton muscle de l’année', titre: mu[0].libelle,
                 chiffre: { v: Math.round(mu[0].series), unite: 'séries', moyen: true, espace: true },
                 lignes: mu.slice(1).map(function (x, i) {
                   return { n: i === 0 ? 'Puis' : null, v: x.libelle + ' · ' + milliers(x.series) + ' séries' };
                 }).concat(b.cardio ? [{ n: 'Cardio', v: M().dureeEnMinutes(b.cardio) }] : []) });
    }
    // L'exercice de l'année.
    if (b.exercices.length) {
      var ex = b.exercices;
      var seances = function (n) { return n + ' séance' + (n > 1 ? 's' : ''); };
      out.push({ cle: 'exercice', d: 8400, lab: 'Ton exercice de l’année', titre: ex[0].nom,
                 txt: [g(seances(ex[0].seances)), ' · ', g(M().repsTexte(ex[0].reps))],
                 lignes: ex.slice(1).map(function (x) { return { n: x.nom, v: seances(x.seances) + ' · ' + M().repsTexte(x.reps) }; }) });
    }
    // La séance la plus lourde.
    if (b.seance) {
      var ts = tonnes(b.seance.kg);
      out.push({ cle: 'seance', d: 7000, lab: 'Ta séance la plus lourde', chiffre: { v: ts.v, dec: ts.dec, unite: 't' },
                 txt: ['Le ', g(jourTexte(b.seance.jour)), b.seance.titre ? ', « ' + b.seance.titre + ' ».' : '.'] });
    }
    // Les barres.
    if (b.barres) {
      var br = b.barres, laBarre = br.tete;
      var autres = br.lignes.filter(function (l) { return l !== laBarre; });
      var ligneBarre = function (l) {
        if (l.avant === null || l.avant === undefined) return { n: l.nom, v: kg(l.charge) };
        if (l.charge > l.avant) return { n: l.nom, v: M().nombreTexte(l.avant) + ' → ', em: kg(l.charge) };
        if (l.charge === l.avant) return { n: l.nom, v: kg(l.charge) + ', ' + cmp.comme };
        return { n: l.nom, v: kg(l.charge) + ' · ' + kg(l.avant) + ' ' + (cmp.mode === 'precedente' ? 'en ' + cmp.libelle : cmp.libelle) };
      };
      var total = null;
      if (br.total) {
        var e = br.total.ecart;
        total = ['Squat, couché et soulevé ensemble : ', g(kg(br.total.charge)),
                 e === null ? '.' : (e > 0 ? ', ' + M().nombreTexte(e, 1) + ' de plus ' + cmp.qu + '.'
                   : (e < 0 ? ', ' + M().nombreTexte(-e, 1) + ' de moins ' + cmp.qu + '.' : ', ' + cmp.comme + '.'))];
      }
      var pdc = br.lignes.filter(function (l) { return l.pdc; }).sort(function (a, c) { return c.pdc.pct - a.pdc.pct; });
      out.push({ cle: 'barres', d: 10500, lab: motsDeLaCharge(laBarre).ou, chiffre: { v: laBarre.charge, dec: laBarre.charge % 1 !== 0 ? 2 : 0, unite: 'kg' },
                 txt: [motsDeLaCharge(laBarre).quoi + '.' + (laBarre.vie ? ' La plus lourde de ta vie.' : '')],
                 lignes: autres.map(ligneBarre), total: total,
                 pdc: pdc.length ? pdc.map(function (l) {
                   return { v: (l.pdc.approx ? '≈ ' : '') + M().pourcentTexte(l.pdc.pct), n: M().nomDeBarre(l.slug, 'court', true) || l.nom };
                 }) : null });
    }
    // Les médailles de l'année (`faits.medaillesDeLAnnee`).
    var medA = phraseDesMedailles(vue.medaillesAnnee);
    if (medA) out.push({ cle: 'medailles', d: 7000, lab: 'Tes médailles', txt: medA });
    // Ce qui a le plus avancé.
    var ava = ecranAvance(b);
    if (ava) out.push(ava);
    // Le jeu (l'état calculé par le jeu, au début et à la fin de la période).
    if (vue.jeu && vue.jeu.fin) {
      var nf = vue.jeu.fin.niveau.niveau, nd = vue.jeu.debut ? vue.jeu.debut.niveau.niveau : 0;
      var gagnes = vue.jeu.fin.succes.nombre - (vue.jeu.debut ? vue.jeu.debut.succes.nombre : 0);
      out.push({ cle: 'jeu', d: 7699, lab: 'Et le jeu', chiffre: { v: nf, avant: 'Niveau ', moyen: true },
                 txt: nd !== nf ? ['Tu as commencé l’année au ', g('niveau ' + nd), '.'] : null,
                 lignes: gagnes > 0 ? [{ v: gagnes + ' succès gagné' + (gagnes > 1 ? 's' : '') + ' ' + nommee(vue) }] : [] });
    }
    // Winter Arc : un écran de plus, avant la plaque, seulement si un contrat existe et qu'un mouvement a monté (`vue.winterArc`).
    var wa = ecranWinter(vue);
    if (wa) out.push(wa);
    // « Ton corps » : seulement si la personne l'a choisi dans son carnet (`vue.bilanCorps`) et qu'il y a de quoi dire.
    ecransDuCorps(vue).forEach(function (x) { out.push(x); });
    // La plaque finale, sans le coach.
    var cases = caseDeTete(tete).map(function (c) { return { k: c.k, g: c.g }; });
    if (b.barres) cases.push(caseDeLaCharge(b.barres.tete, kg(b.barres.tete.charge)));
    if (b.avance) cases.push({ k: 'Exercices qui progressent', g: b.avance.progressent + ' / ' + b.avance.compares });
    if (b.barres && b.barres.total) {
      var ec = b.barres.total.ecart;
      cases.push({ k: 'Squat, couché, soulevé', g: kg(b.barres.total.charge),
                   p: ec === null ? null : (ec !== 0 ? M().kgTexte(ec, { plus: true }) + ' sur ' + (cmp.mode === 'precedente' ? cmp.libelle : 'le début')
                     : M().majuscule(cmp.comme)) });
    }
    if (b.avance && b.avance.tete) {
      // 226 — le gain en clair : « Squat +5 kg », le détail dessous.
      var gain = b.avance.tete.a - b.avance.tete.de;
      cases.push({ k: 'Plus gros progrès', m: sansParentheses(b.avance.tete.nom) + (gain > 0 ? ' +' + kg(gain) : ''),
                   p: M().nombreTexte(b.avance.tete.de) + ' → ' + kg(b.avance.tete.a) + ' à ' + M().repsTexte(b.avance.tete.reps) });
    }
    if (b.muscles.length) cases.push({ k: 'Muscle de l’année', m: b.muscles[0].libelle, p: M().nombreTexte(b.muscles[0].series, 0) + (b.muscles[0].series > 1 ? ' séries' : ' série') });
    out.push({ cle: 'plaque', d: 0, plaque: { an: p.libelle, qui: vue.qui || '', cases: cases.slice(0, 6) } });
    return out;
  }

  // ── BILANS-V2 §8 — LA SÉQUENCE 3D DE L'ANNÉE (« Ton année » en 3D) ────────────────────────────────────────────────────────
  //
  // `ecrans3D(vue)` (pur) : la liste des écrans de la séquence, dans l'ordre validé — ouverture · tonnes · muscle · avance · médailles · charge ·
  // plaque — chacun `{ cle, donnees, image }` : `donnees` (`ecran.donnees`) est ce que le document-écran lit, TOUT FAIT (aucun chiffre ni mot
  // n'est calculé dans un écran 3D) ; `image` est l'écran de la photo (`dessiner`, 1080 × 1920). Un écran sans donnée suffisante n'apparaît pas ;
  // moins de 3 écrans de contenu : la plaque seule. Les sources : `vue.bilan` (`faits.bilanDePeriode`), `vue.medaillesAnnee`
  // (`faits.medaillesDeLAnnee`, la règle de la séance), `vue.salleAvance` et `vue.salleCharge` (`faits.salleDeLaScene`).
  // La légende dit la règle, la même pour tous.
  var LEGENDE_DES_MEDAILLES = 'Une médaille : tu n’avais jamais fait ça sur l’exercice.';
  // Le type écrit sous une médaille est celui de la série affichée ; un type battu ce jour-là par une autre série ne se dit que faute de mieux.
  function typeDevant(x) {
    var siens = x.types.filter(function (t) {
      return t.reps !== undefined && Number(t.charge) === Number(x.charge) && Number(t.reps) === Number(x.reps);
    });
    return siens[0] || x.types[0];
  }
  // « Développé couché (barre) » → « DC », « Soulevé de terre » → « SDT » : l'écusson d'une médaille (les initiales, trois au plus).
  function codeDeLExercice(nom) {
    var mots = sansParentheses(nom).split(/[\s’'-]+/).filter(function (m) { return !!m; });
    return mots.slice(0, 3).map(function (m) { return m.charAt(0).toUpperCase(); }).join('') || '?';
  }
  function pastilleDuJour(vue) {
    var p = vue.bilan.periode, J = vue.aujourdhui || '';
    return J && J < p.fin ? 'Au ' + M().jourDit(J, { annee: true }) : '';
  }
  function ecrans3D(vue) {
    var b = vue.bilan, p = b.periode, an = String(p.libelle), pastille = pastilleDuJour(vue), qui = vue.qui ? '@' + vue.qui : '';
    var commun = { an: an, pastille: pastille, pseudo: qui, sans3d: '3D indisponible sur cet appareil' };
    var de = function (cle, donnees, image) {
      image = Object.assign({ cle: cle, fichier: 'trainbase-annee-' + an + '-' + cle + '.png' }, image || {});
      return { cle: cle, donnees: Object.assign({}, commun, donnees), image: image };
    };
    var out = { contenu: [], ouverture: null, corps: [], winter: null, plaque: null, sousPlancher: false };
    if (b.vide) return out;
    out.ouverture = de('ouverture', { phrase: titreDeLAnnee(vue) }, { lab: 'TrainBase', chiffre: { v: an, craie: true }, titre: titreDeLAnnee(vue) });

    // Le fait de tête. tonnes : l'objet de l'échelle (BILANS-V2 §1.2) ; sous 2 t, pas d'objet, pas d'écran. Au poids du corps : les reps enchaînées
    // (§2.1), un écran de texte.
    var tete = b.tete, ob = tete && tete.objet;
    if (tete && tete.mode === 'reps') {
      var er = ecranDesReps(tete);
      out.contenu.push(de('reps', { lab: er.lab, chiffre: valeurAffichee(er.chiffre), def: texteDe(er.txt) }, { lab: er.lab, chiffre: er.chiffre, txt: er.txt }));
    } else if (ob) {
      var t = tonnes(tete.kg);
      out.contenu.push(de('tonnes', { tonnes: t.v, objet: ob, phrase: ob.phrase, note: noteDeTete(tete) || '' },
        { lab: 'Tu as soulevé', chiffre: { v: t.v, dec: t.dec, unite: 't' }, txt: [g(ob.phrase), '.', ' ', ob.legende] }));
    }
    // muscle : la part des séries de travail par famille, de la plus à la moins travaillée (`bilan.zones`, somme 100).
    var zs = b.zones || [];
    if (zs.length) {
      var suite = zs.slice(1, 3).map(function (z) { return z.libelle.toLowerCase() + ' ' + M().pourcentTexte(z.pct); });
      var suiteTxt = suite.length ? 'puis ' + suite.join(', ') : '';
      // Q56 B — le cardio de l'année, en une phrase à part : les parts restent celles des séries de travail.
      var cardioTxt = b.cardio ? 'Et ' + M().dureeEnMinutes(b.cardio) + ' de cardio.' : '';
      out.contenu.push(de('muscle', { zones: zs, titre: zs[0].libelle, pct: zs[0].pct, suite: suiteTxt + (cardioTxt ? (suiteTxt ? '. ' : '') + cardioTxt : ''), lab: 'Ton muscle de l’année',
        def: 'de tes séries de travail' },
        { lab: 'Ton muscle de l’année', titre: zs[0].libelle, chiffre: { v: zs[0].pct, unite: '%', moyen: true, espace: true },
          txt: ['de tes séries de travail' + (suiteTxt ? ', ' + suiteTxt : '') + '.' + (cardioTxt ? ' ' + cardioTxt : '')] }));
    }
    // avance : le gain choisi (`avance.choisi`, premier dans l'ordre de la période) ; la salle dit le type de scène (barre, haltères, machine, lest).
    var ch = b.avance && b.avance.choisi;
    if (ch) {
      var sl = vue.salleAvance || null, kind = sl && sl.kind ? sl.kind : null;
      var donnees = { exo: sansParentheses(ch.nom), kind: kind, a: ch.de, b: ch.a, reps: ch.reps, lab: 'Ce qui a le plus avancé',
        av: M().nombreTexte(ch.de) + ' →', unite: M().kgTexte(0).replace(/^0/, ''), repsTxt: '× ' + M().nombreTexte(ch.reps),
        pill: M().kgTexte(ch.a - ch.de, { plus: true }),
        dates: ch.jourDe && ch.jourA ? M().jourDit(ch.jourDe, { annee: Number(String(ch.jourA).slice(0, 4)) }) + ' → ' + M().jourDit(ch.jourA) : '',
        egal: 'à ' + M().repsTexte(ch.reps) + ', les deux fois' };
      if (kind === 'barre') { donnees.barre = sl.barre; donnees.disques = sl.disques; donnees.place = sl.place; }
      if (kind === 'lest') donnees.disques = sl.disques;
      if (kind === 'machine') { donnees.pas = sl.pas; donnees.nb = sl.nb; }
      if (kind === 'halteres') {
        donnees.paire = sl.paire;   // un exercice à un bras se montre avec un seul haltère
        // Le rack numérote la paire notée, de cran en cran : un pas régulier d'ici à là, sinon pas de scène (le texte seul).
        var crans = (sl.crans || []).filter(function (c) { return c >= ch.de - 1e-9 && c <= ch.a + 1e-9; });
        var pas = crans.length > 1 ? Math.round((crans[1] - crans[0]) * 100) / 100 : 0;
        var regulier = pas > 0 && crans.every(function (c, i) { return i === 0 || Math.abs((c - crans[i - 1]) - pas) < 1e-6; }) &&
          Math.abs(crans[0] - ch.de) < 1e-6 && Math.abs(crans[crans.length - 1] - ch.a) < 1e-6;
        if (regulier) donnees.pas = pas; else donnees.kind = null;
      }
      out.contenu.push(de('avance', donnees,
        { lab: 'Ce qui a le plus avancé', titre: sansParentheses(ch.nom),
          txt: ['À ' + M().repsTexte(ch.reps) + ', tu es passé de ', g(M().nombreTexte(ch.de) + ' à ' + kg(ch.a)), '.'] }));
    }
    // médailles : le total, les trois du premier plan, la légende de la règle, le nombre d'exercices.
    var md = vue.medaillesAnnee || null;
    if (md && md.total > 0) {
      var phr = phraseDesMedailles(md);
      var premier = (md.medailles || []).map(function (x) {
        var n = M().nomParle(x.exercice);
        return { code: codeDeLExercice(x.exercice), type: M().nomsDesTypes([typeDevant(x)]), nom: M().majuscule(n.toLowerCase()),
                 mesure: M().formatMesure({ charge_kg: x.charge, reps: x.reps, duree_s: x.duree, distance_m: x.distance }, x.slug), jour: M().jourDit(x.jour) };
      });
      // Le plus gros gain au centre, les deux autres de chaque côté.
      if (premier.length === 3) premier = [premier[1], premier[0], premier[2]];
      out.contenu.push(de('medailles', { total: md.total, premier: premier, legende: LEGENDE_DES_MEDAILLES,
        fait: texteDe(phr), lab: 'Tes médailles de ' + an },
        { lab: 'Tes médailles de ' + an, chiffre: { v: md.total },
          lignes: premier.map(function (x) { return { n: x.nom + ' · ' + x.type, v: x.mesure + ', ' + x.jour }; }),
          txt: phr }));
    }
    // charge : `bilan.charge` choisit l'exercice (une priorité, la barre qui a le plus progressé, sinon le premier qui a progressé).
    var cg = b.charge;
    if (cg) {
      var corps = cg.variante === 'corps', salle = vue.salleCharge || null;
      var d = { variante: cg.variante, kg0: cg.avant, kg1: cg.kg, r0: cg.avant, r1: cg.reps, vieVraie: !!cg.vie,
        titre: motsDeLaCharge(cg).ou,
        unite: corps ? '\u00a0' + M().uniteReps(cg.reps) : M().kgTexte(0).replace(/^0/, ''),
        def: motsDeLaCharge(cg).quoi,
        // `cg.avant` est le record de TOUT ce qui précède l'année ; pour une machine dont la fenêtre de 12 mois cache mieux (`fenetre`), c'est celui de
        // l'année d'avant, et la phrase le dit.
        avant: (cg.fenetre ? 'En ' + (Number(an) - 1) : 'Avant ' + an) + ' : ' + (corps ? M().repsTexte(cg.avant) : M().kgTexte(cg.avant)),
        quand: cg.fenetre ? 'en ' + (Number(an) - 1) : 'avant ' + an,   // le film : la même date, sans le chiffre
        rangAvant: 'Avant ' + an, rangIci: an,
        vie: corps ? 'Le plus long de ta vie.' : 'La plus lourde de ta vie.',
        final: corps ? String(cg.reps) : M().nombreTexte(cg.kg) };
      if (!corps && salle) { d.salle = { barre: salle.barre, disques: salle.disques, place: salle.place }; d.pas = salle.pas; d.nb = salle.nb; }
      out.contenu.push(de('charge', d,
        { lab: d.titre, chiffre: { v: corps ? cg.reps : cg.kg, dec: corps || cg.kg % 1 === 0 ? 0 : 2, unite: corps ? M().uniteReps(cg.reps) : 'kg', moyen: true, espace: true },
          txt: [d.def + '. ' + d.avant + '.' + (cg.vie ? ' ' + d.vie : '')] }));
    }

    // Winter Arc (12/12/2026) : l'écran du contrat, avant la plaque. Il ne compte PAS pour le plancher (il n'existe que pour qui a un contrat).
    var wa = ecranWinter(vue);
    if (wa) {
      out.winter = de('winter', { lab: wa.lab, titre: wa.titre, sous: wa.sous, lignes: wa.lignes, phrase: wa.phrase },
        { lab: wa.lab, titre: wa.titre, lignes: wa.lignes, txt: wa.txt, total: wa.total });
    }
    // « Ton corps » (17/12/2026) : un ou deux écrans choisis par la personne, après le contrat. Ils ne comptent PAS pour le plancher.
    ecransDuCorps(vue).forEach(function (x) { out.corps.push(de(x.cle, x.donnees, { lab: x.lab, titre: x.titre, chiffre: x.chiffre, lignes: x.lignes, txt: x.txt })); });
    // Moins de 3 écrans de contenu : la plaque seule (un seul écran, toujours partageable).
    out.sousPlancher = out.contenu.length < 3;
    // plaque : trois faits (le fait de tête : tonnes et leur objet, ou reps enchaînées ; la charge, l'enchaînement ou le muscle ; les médailles), le pseudo.
    var f = { a: '', b: '', c: '', d: '', e: '' };
    var casesPlaque = caseDeTete(tete);
    if (casesPlaque.length) { f.a = casesPlaque[0].g; f.b = casesPlaque[0].q || (tete.mode === 'reps' ? 'enchaînées' : ''); }
    if (cg && !corps_(cg)) { f.c = sansParentheses(M().nomParle(cg.nom)); f.d = M().kgTexte(cg.kg); }
    else if (cg) { f.c = M().nomParle(cg.nom) + ' d’affilée'; f.d = M().repsTexte(cg.reps); }
    else if (zs.length) { f.c = 'Muscle de l’année'; f.d = zs[0].libelle; }
    if (md && md.total > 0) f.e = md.total + (md.total > 1 ? ' médailles' : ' médaille');
    if (f.c) casesPlaque.push({ k: f.c, g: f.d });
    if (f.e) casesPlaque.push({ k: 'Médailles', g: String(md.total) });
    out.plaque = de('plaque', { faits: f }, { plaque: { an: 'Ton année ' + an, qui: vue.qui || '', cases: casesPlaque, pied: 'Ton année ' + an, heros: true,
      bouton: 'Partager mon année' } });
    return out;
  }
  function corps_(cg) { return cg && cg.variante === 'corps'; }
  // La liste jouée : l'ouverture, les écrans de contenu, la plaque ; sous le plancher, la plaque seule.
  function sequence3D(vue) {
    var s = ecrans3D(vue);
    if (!s.plaque) return [];
    var winter = (s.winter ? [s.winter] : []).concat(s.corps);
    return s.sousPlancher ? winter.concat([s.plaque]) : [s.ouverture].concat(s.contenu, winter, [s.plaque]);
  }

  // ── Le DOM ───────────────────────────────────────────────────────────────
  function el(balise, classe, texte) {
    var n = doc.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = String(texte);
    return n;
  }
  function morceaux(parent, liste) {
    (liste || []).forEach(function (x) {
      if (Array.isArray(x)) parent.appendChild(el('b', null, x[0]));
      else parent.appendChild(doc.createTextNode(x));
    });
    return parent;
  }
  function texteDe(liste) { return (liste || []).map(function (x) { return Array.isArray(x) ? x[0] : x; }).join(''); }
  var COULEUR = { rouge: 'var(--rouge)', or: 'var(--or)', bleu: 'var(--bleu)', vert: 'var(--vert)' };
  var NS = 'http://www.w3.org/2000/svg';

  function chiffreDe(c) {
    var p = el('p', 'a chiffre' + (c.moyen ? ' moyen' : ''));
    if (c.craie) p.style.color = 'var(--craie)';
    if (c.avant) p.appendChild(doc.createTextNode(c.avant));
    if (typeof c.v === 'number') {
      var cpt = el('span', 'cpt', '0');
      cpt.dataset.v = String(c.v);
      if (c.dec) cpt.dataset.dec = String(c.dec === true ? 1 : c.dec);
      p.appendChild(cpt);
    } else p.appendChild(doc.createTextNode(String(c.v)));
    if (c.unite) p.appendChild(el('small', null, (c.espace ? ' ' : '') + c.unite));
    return p;
  }
  // 268 (F) — la silhouette du mois, de face et de dos : `THSilhouettes.lire` (tracés et teinte), une seule teinte de 0 au maximum du
  // mois, aucun seuil. Décorative (`aria-hidden`) : « Muscle du mois » et le détail par muscle disent la même chose.
  function lectureDuCorps(c) {
    var S = racine.THSilhouettes;
    if (!S || !c) return null;
    var sexe = S.sexeValide(c.sexe);
    return { S: S, sexe: sexe, lecture: S.lire(c.volume, c.libelles) };
  }
  function corpsDuMois(c) {
    var l = lectureDuCorps(c);
    if (!l || !l.lecture.max) return null;
    var NS = 'http://www.w3.org/2000/svg';
    var bloc = el('div', 'corps');
    bloc.setAttribute('data-corps', l.sexe);
    var vues = el('div', 'bh-vues');
    vues.setAttribute('aria-hidden', 'true');
    ['avant', 'arriere'].forEach(function (cote) {
      var v = l.S.VUES[l.sexe + '_' + cote];
      var fig = el('figure', 'bh-fig');
      var dessin = doc.createElementNS(NS, 'svg');
      dessin.setAttribute('class', 'bh');
      dessin.setAttribute('viewBox', v.vb);
      dessin.setAttribute('focusable', 'false');
      var o = doc.createElementNS(NS, 'path'); o.setAttribute('class', 'bh-o'); o.setAttribute('d', v.o); dessin.appendChild(o);
      var n = doc.createElementNS(NS, 'path'); n.setAttribute('class', 'bh-n'); n.setAttribute('d', v.n); dessin.appendChild(n);
      l.lecture.parties.forEach(function (p) {
        if (!v.r[p.cle]) return;
        var m = doc.createElementNS(NS, 'path');
        m.setAttribute('class', 'bh-m'); m.setAttribute('d', v.r[p.cle]); m.setAttribute('fill', p.teinte); m.setAttribute('data-p', p.cle);
        dessin.appendChild(m);
      });
      fig.appendChild(dessin);
      vues.appendChild(fig);
    });
    bloc.appendChild(vues);
    var leg = el('div', 'bh-legende');
    leg.appendChild(el('span', null, '0'));
    leg.appendChild(el('i'));
    leg.appendChild(el('span', null, M().nombreTexte(l.lecture.max, 1) + (l.lecture.max >= 2 ? ' séries' : ' série')));
    bloc.appendChild(leg);
    return bloc;
  }
  function section(e) {
    var s = el('section', 's' + (e.plaque ? ' finale' : ''));
    s.dataset.d = String(e.d);
    s.dataset.cle = e.cle;
    if (e.plaque) {
      var pl = el('div', 'a plaque');
      var tete = el('div', 'tete');
      tete.appendChild(el('span', 'an' + (String(e.plaque.an).length > 6 ? ' long' : ''), e.plaque.an));
      tete.appendChild(el('span', 'qui', e.plaque.qui));
      pl.appendChild(tete);
      var gr = el('div', 'grille');
      e.plaque.cases.forEach(function (c, i) {
        var d = el('div', e.plaque.heros && i === 0 ? 'heros' : null);
        d.appendChild(el('div', 'k', c.k));
        if (c.g) d.appendChild(el('div', 'g', c.g));
        if (c.m) d.appendChild(el('div', 'm', c.m));
        if (c.p) d.appendChild(el('div', 'p', c.p));
        if (c.q) d.appendChild(el('div', 'q', c.q));
        gr.appendChild(d);
      });
      pl.appendChild(gr);
      if (e.plaque.corps) { var cp = corpsDuMois(e.plaque.corps); if (cp) pl.appendChild(cp); }
      if (e.plaque.lignes && e.plaque.lignes.length) {
        var lg = el('div', 'lignes');
        if (e.plaque.titreLignes) lg.appendChild(el('div', 'k', e.plaque.titreLignes));
        e.plaque.lignes.forEach(function (l) {
          var r = el('div', 'ligne');
          r.appendChild(el('span', 'rang', String(lg.childNodes.length - (e.plaque.titreLignes ? 1 : 0) + 1)));
          r.appendChild(el('span', 'n', l.n));
          r.appendChild(el('span', 'v', l.v));
          lg.appendChild(r);
        });
        pl.appendChild(lg);
      }
      var pied = el('div', 'pied');
      pied.appendChild(el('span', null, 'TrainBase'));
      pied.appendChild(el('span', null, e.plaque.pied || 'Ton année ' + e.plaque.an));
      pl.appendChild(pied);
      s.appendChild(pl);
      var bp = el('button', 'a btn', e.plaque.bouton || 'Partager mon année');
      bp.type = 'button';
      bp.dataset.action = 'partager';
      s.appendChild(bp);
      var bd = el('button', 'a btn sec', 'Voir le détail par muscle');
      bd.type = 'button';
      bd.dataset.action = 'detail';
      s.appendChild(bd);
      return s;
    }
    if (e.lab) s.appendChild(el('p', 'a lab', e.lab));
    if (e.cle === 'ouverture' && e.chiffre) s.appendChild(chiffreDe(e.chiffre));
    if (e.titre && e.cle !== 'ouverture') s.appendChild(el('p', 'a titre', e.titre));
    if (e.chiffre && e.cle !== 'ouverture') s.appendChild(chiffreDe(e.chiffre));
    if (e.cle === 'ouverture') s.appendChild(el('p', 'a titre', e.titre));
    if (e.pile) s.appendChild(pile());
    if (e.mois) s.appendChild(barresDesMois(e.mois));
    if (e.barre4) {
      var b3 = el('div', 'a barre4');
      ['rouge', 'or', 'bleu', 'vert'].forEach(function (c, i) {
        var b = el('b');
        b.dataset.w = String(e.barre4[i]);
        b.style.background = COULEUR[c];
        b3.appendChild(b);
      });
      s.appendChild(b3);
    }
    if (e.courbe && e.courbe.length > 1) s.appendChild(courbe(e.courbe));
    if (e.jauge !== undefined) {
      var j = el('div', 'a jauge'), jb = el('b');
      jb.dataset.w = String(e.jauge);
      j.appendChild(jb);
      s.appendChild(j);
    }
    if (e.txt) s.appendChild(morceaux(el('p', 'a txt'), e.txt));
    if (e.lignes && e.lignes.length) {
      var li = el('div', 'a liste');
      e.lignes.forEach(function (l) {
        var d = el('div', 'ligne');
        if (l.n) d.appendChild(el('div', 'n', l.n));
        var v = el(l.slug ? 'button' : 'div', 'v' + (l.slug ? ' lien' : ''));
        if (l.slug) { v.type = 'button'; v.dataset.action = 'exercice'; v.dataset.slug = l.slug; }
        if (l.pastille) {
          var pa = el('span', 'pastille');
          pa.style.background = COULEUR[l.pastille];
          v.appendChild(pa);
        }
        v.appendChild(doc.createTextNode(l.v));
        if (l.em) v.appendChild(el('em', null, l.em));
        d.appendChild(v);
        li.appendChild(d);
      });
      s.appendChild(li);
    }
    if (e.total) {
      var tt = morceaux(el('p', 'a txt'), e.total);
      tt.style.fontSize = '15px';
      s.appendChild(tt);
    }
    if (e.pdc) {
      var pdc = el('div', 'a pdc');
      pdc.appendChild(el('p', 'n', 'Rapporté à ton poids de corps ce jour-là'));
      var gr2 = el('div', 'pdcg');
      e.pdc.forEach(function (x) {
        var d = el('div');
        d.appendChild(el('b', null, x.v));
        d.appendChild(el('span', null, x.n));
        gr2.appendChild(d);
      });
      pdc.appendChild(gr2);
      pdc.appendChild(el('p', 'note', 'Ton poids est estimé avec tes pesées les plus proches de chaque perf.'));
      s.appendChild(pdc);
    }
    if (e.note) s.appendChild(el('p', 'a note', e.note));
    // 98 — l'exercice phare ouvre sa page ; tous les records du mois, au toucher.
    if (e.slug) {
      var bx = el('button', 'a btn sec', 'Voir l’exercice');
      bx.type = 'button'; bx.dataset.action = 'exercice'; bx.dataset.slug = e.slug;
      s.appendChild(bx);
    }
    if (e.bouton) {
      var bb = el('button', 'a btn sec', e.bouton.texte);
      bb.type = 'button'; bb.dataset.action = e.bouton.action;
      s.appendChild(bb);
    }
    return s;
  }
  // Les disques : 25 rouge, 20 bleu, 15 or, de part et d'autre du manchon.
  function pile() {
    var p = el('div', 'a pile');
    var D = [['var(--rouge)', 118], ['var(--rouge)', 118], ['var(--bleu)', 104], ['var(--bleu)', 104], ['var(--or)', 88]];
    D.slice().reverse().forEach(function (d, k) {
      var e = el('i'); e.style.background = d[0]; e.style.height = d[1] + 'px'; e.style.animationDelay = (1.1 - k * 0.12) + 's';
      p.appendChild(e);
    });
    p.appendChild(el('i', 'manche'));
    D.forEach(function (d, k) {
      var e = el('i'); e.style.background = d[0]; e.style.height = d[1] + 'px'; e.style.animationDelay = (0.6 + k * 0.12) + 's';
      p.appendChild(e);
    });
    return p;
  }
  function barresDesMois(m) {
    var box = el('div', 'a mois');
    var haut = m.plusLourd ? m.plusLourd.kg : 0;
    m.liste.forEach(function (x) {
      var d = el('div'), b = el('b');
      b.dataset.h = String(haut ? Math.round(x.kg / haut * 130) : 0);
      if (m.plusLourd && x.mois === m.plusLourd.mois) b.className = 'haut';
      d.appendChild(b);
      d.appendChild(doc.createTextNode(moisNom(x.mois).charAt(0).toUpperCase()));
      box.appendChild(d);
    });
    return box;
  }
  function courbe(points) {
    var svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'a courbe');
    svg.setAttribute('viewBox', '0 0 320 110');
    svg.setAttribute('aria-hidden', 'true');
    var vals = points.map(function (p) { return p[1]; });
    var bas = Math.min.apply(null, vals), haut = Math.max.apply(null, vals);
    var x = function (i) { return 8 + i * (282 / (points.length - 1)); };
    var y = function (v) { return haut === bas ? 55 : 96 - (v - bas) / (haut - bas) * 74; };
    var d = points.map(function (p, i) { return (i ? 'L' : 'M') + Math.round(x(i)) + ' ' + Math.round(y(p[1])); }).join(' ');
    var path = doc.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
    var c = doc.createElementNS(NS, 'circle');
    c.setAttribute('cx', String(Math.round(x(points.length - 1))));
    c.setAttribute('cy', String(Math.round(y(points[points.length - 1][1]))));
    c.setAttribute('r', '5');
    svg.appendChild(c);
    return svg;
  }

  // ── L'image partagée : l'écran redessiné sur un canevas, sur l'appareil ───
  var IMG_L = 1080, IMG_H = 1920;
  // 268 (F) — le dessin sur l'image : les mêmes tracés et la même teinte que l'écran (`Path2D`), de face et de dos, sa légende dessous.
  function dessinerLeCorps(ctx, lc, haut, X, L) {
    if (typeof racine.Path2D !== 'function') return;
    var H = 290, cx = X + L / 2;
    ['avant', 'arriere'].forEach(function (cote, i) {
      var v = lc.S.VUES[lc.sexe + '_' + cote], vb = v.vb.split(' ').map(Number);
      var k = H / vb[3], dx = cx + (i ? 20 : -20 - vb[2] * k) - vb[0] * k;
      ctx.save();
      ctx.translate(dx, haut - vb[1] * k); ctx.scale(k, k);
      ctx.fillStyle = '#2a323b'; ctx.fill(new racine.Path2D(v.o));
      lc.lecture.parties.forEach(function (p) { if (v.r[p.cle]) { ctx.fillStyle = p.teinte; ctx.fill(new racine.Path2D(v.r[p.cle])); } });
      ctx.restore();
    });
    ctx.font = police(500, 30); ctx.fillStyle = PALETTE.cendre; ctx.textAlign = 'center';
    ctx.fillText('0  →  ' + M().nombreTexte(lc.lecture.max, 1) + (lc.lecture.max >= 2 ? ' séries' : ' série'), cx, haut + H + 50);
    ctx.textAlign = 'left';
  }
  var PALETTE = { acier: '#161a1f', fonte: '#232931', craie: '#ece8df', cendre: '#9aa3ad', or: '#d9b45a',
                  rouge: '#b8574a', bleu: '#5f8fbf' };
  function police(poids, taille, large) {
    return (large ? 'normal ' : '') + poids + ' ' + taille + 'px Archivo, system-ui, sans-serif';
  }
  function lignesCoupees(ctx, texte, largeur) {
    var mots = String(texte).split(' '), out = [], cur = '';
    mots.forEach(function (m) {
      var essai = cur ? cur + ' ' + m : m;
      if (ctx.measureText(essai).width > largeur && cur) { out.push(cur); cur = m; } else cur = essai;
    });
    if (cur) out.push(cur);
    return out;
  }
  function valeurAffichee(c) {
    if (typeof c.v !== 'number') return (c.avant || '') + c.v;
    return (c.avant || '') + (c.dec ? M().nombreTexte(c.v, c.dec === true ? 1 : c.dec) : milliers(c.v));
  }
  // « Partager en image » (social 2) — un record et une séance, sur le MÊME fond, la MÊME palette et le même pied que l'année. L'écran `e`
  // vient de `partage-image.js` (pur) : ici, seulement le dessin. La silhouette est `dessinerLeCorps`, la même que « Muscle du mois ».
  function ajusterTexte(ctx, texte, largeur) {
    var t = String(texte);
    if (ctx.measureText(t).width <= largeur) return t;
    while (t.length > 1 && ctx.measureText(t + '…').width > largeur) t = t.slice(0, -1);
    return t.replace(/\s+$/, '') + '…';
  }
  function dessinerPartage(ctx, p, X, L) {
    var y = 330;
    ctx.font = police(500, 44); ctx.fillStyle = PALETTE.cendre; ctx.fillText(p.sur, X, y);
    if (p.type === 'record') {
      var ta = 200; ctx.font = police(900, ta);
      while (ctx.measureText(p.chiffre).width > L && ta > 70) { ta -= 6; ctx.font = police(900, ta); }
      y += ta + 20; ctx.fillStyle = PALETTE.or; ctx.fillText(p.chiffre, X, y);
      y += 80; ctx.font = police(700, 62); ctx.fillStyle = PALETTE.craie; ctx.fillText(ajusterTexte(ctx, p.nom || '', L), X, y);
      [[p.ecart, PALETTE.craie], [p.pari, PALETTE.or]].forEach(function (b) {
        if (!b[0]) return;
        ctx.font = police(500, 42); ctx.fillStyle = b[1];
        lignesCoupees(ctx, b[0], L).forEach(function (l) { y += 58; ctx.fillText(l, X, y); });
        y += 14;
      });
      if (p.courbe) {
        var H = 220, y0 = y + 50, pts = p.courbe.points, n = pts.length;
        var px = function (q) { return X + 20 + q.x * (L - 40); }, py = function (q) { return y0 + H - q.y * H; };
        ctx.strokeStyle = PALETTE.cendre; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.beginPath(); pts.slice(0, n - 1).forEach(function (q, k) { if (k === 0) ctx.moveTo(px(q), py(q)); else ctx.lineTo(px(q), py(q)); });
        ctx.stroke();
        ctx.strokeStyle = PALETTE.or; ctx.beginPath(); ctx.moveTo(px(pts[n - 2]), py(pts[n - 2])); ctx.lineTo(px(pts[n - 1]), py(pts[n - 1])); ctx.stroke();
        ctx.fillStyle = PALETTE.or; ctx.beginPath(); ctx.arc(px(pts[n - 1]), py(pts[n - 1]), 13, 0, Math.PI * 2); ctx.fill();
        y = y0 + H + 60;
        ctx.font = police(500, 32); ctx.fillStyle = PALETTE.cendre;
        ctx.fillText(p.courbe.gauche.date + ' · ' + p.courbe.gauche.valeur, X, y);
        ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.craie; ctx.font = police(700, 36);
        ctx.fillText(p.courbe.droite.valeur, X + L, y); ctx.textAlign = 'left';
        y += 30;
      }
      if (p.rapport) {
        y += 70; ctx.font = police(500, 36); ctx.fillStyle = PALETTE.cendre; ctx.fillText('Rapporté à ton poids ce jour-là', X, y);
        y += 56; ctx.font = police(800, 48); ctx.fillStyle = PALETTE.craie; ctx.fillText(p.rapport, X, y);
      }
      var lc = p.corps ? lectureDuCorps(p.corps) : null;
      if (lc && lc.lecture.max) {
        ctx.font = police(500, 34); ctx.fillStyle = PALETTE.cendre; ctx.fillText('Muscles', X, 1330);
        ctx.font = police(650, 40); ctx.fillStyle = PALETTE.craie; ctx.fillText(ajusterTexte(ctx, p.muscles, L), X, 1380);
        dessinerLeCorps(ctx, lc, 1420, X, L);
      }
    } else {
      y += 70; ctx.font = police(700, 54); ctx.fillStyle = PALETTE.craie; ctx.fillText(p.titre, X, y);
      var cols = p.colonnes, gap = 40, w = (L - gap * (cols - 1)) / cols, par = Math.ceil(p.lignes.length / cols);
      var pas = p.taille + (cols === 2 ? 30 : 36), top = y + 50, fin = top;
      p.lignes.forEach(function (l, k) {
        var c = Math.floor(k / par), r = k % par, lx = X + c * (w + gap), ly = top + (r + 1) * pas;
        ctx.fillStyle = '#353d47'; ctx.fillRect(lx, ly - p.taille - 12, w, 2);
        ctx.font = police(700, p.taille); var vw = ctx.measureText(l.v).width;
        ctx.font = police(500, p.taille); ctx.fillStyle = PALETTE.cendre; ctx.fillText(ajusterTexte(ctx, l.n, Math.max(60, w - vw - 24)), lx, ly);
        ctx.font = police(700, p.taille); ctx.fillStyle = PALETTE.craie; ctx.textAlign = 'right'; ctx.fillText(l.v, lx + w, ly); ctx.textAlign = 'left';
        if (ly > fin) fin = ly;
      });
      if (p.records) {
        y = fin + 90; ctx.font = police(600, 44); ctx.fillStyle = PALETTE.or;
        lignesCoupees(ctx, p.records, L).forEach(function (l) { ctx.fillText(l, X, y); y += 58; });
      }
    }
  }
  // La plus grande police (de `taille` à 30 px) où `texte` tient dans `largeur`.
  function policeAjustee(ctx, texte, poids, taille, largeur) {
    ctx.font = police(poids, taille);
    while (taille > 30 && ctx.measureText(String(texte)).width > largeur) { taille -= 2; ctx.font = police(poids, taille); }
  }
  function dessiner(ctx, e, an) {
    var X = 90, L = IMG_L - 2 * X, y = 300;
    var fond = ctx.createRadialGradient(IMG_L / 2, 0, 50, IMG_L / 2, 0, IMG_H * 0.9);
    fond.addColorStop(0, '#1d232a'); fond.addColorStop(1, PALETTE.acier);
    ctx.fillStyle = fond; ctx.fillRect(0, 0, IMG_L, IMG_H);
    ctx.textBaseline = 'alphabetic';
    var ecrire = function (t, poids, taille, couleur, interligne) {
      ctx.font = police(poids, taille); ctx.fillStyle = couleur;
      lignesCoupees(ctx, t, L).forEach(function (l) { y += taille * (interligne || 1.2); ctx.fillText(l, X, y); });
    };
    if (e.plaque) {
      var pl = e.plaque;
      // 226 — la hauteur suit le contenu (le chiffre fort, la grille, les lignes) : rien n'est coupé, rien ne flotte.
      var nGrille = pl.heros ? Math.max(pl.cases.length - 1, 0) : pl.cases.length, nLignes = (pl.lignes || []).length;
      var lc = pl.corps ? lectureDuCorps(pl.corps) : null;
      if (lc && !lc.lecture.max) lc = null;
      if (lc) nLignes = 0;   // 268 (F) — le dessin prend la place de la liste des records sur l'image (maquette) ; l'écran garde les deux
      var haut = pl.heros ? 120 + 425 + (pl.cases[0] && pl.cases[0].q ? 55 : 0) + 90 + Math.ceil(nGrille / 2) * 250 + (nLignes ? 70 + nLignes * 80 : 0) + (lc ? 330 : 0) - 30 : 1100;
      y = Math.min(y, IMG_H - 110 - 46 - 30 - haut);   // une carte haute (la case du cardio) monte : elle ne touche jamais la marque, en bas
      ctx.fillStyle = PALETTE.fonte; ctx.fillRect(X - 30, y, L + 60, haut);
      if (pl.heros) { ctx.fillStyle = PALETTE.or; ctx.fillRect(X - 30, y, L + 60, 14); }   // 226 : la bande de la marque
      y += 120; ctx.font = police(500, 38); var lq = pl.qui ? ctx.measureText(pl.qui).width + 30 : 0;
      var ta = 110; ctx.font = police(900, ta);
      while (ctx.measureText(pl.an).width > L - lq && ta > 60) { ta -= 4; ctx.font = police(900, ta); }   // 226 : le pseudo ne mord plus le titre
      ctx.fillStyle = PALETTE.craie; ctx.fillText(pl.an, X, y);
      ctx.font = police(500, 38); ctx.fillStyle = PALETTE.cendre; ctx.textAlign = 'right'; ctx.fillText(pl.qui, X + L, y);
      ctx.textAlign = 'left';
      var col = L / 2, grille = pl.cases, pas = 290;
      if (pl.heros && grille.length) {
        // 226 — le chiffre fort : la première case en grand, seule sur sa ligne.
        var h = grille[0], hy = y + 100;
        ctx.font = police(500, 36); ctx.fillStyle = PALETTE.cendre; ctx.fillText(ajusterTexte(ctx, h.k, L), X, hy);
        var th = 190; ctx.font = police(900, th);
        while (ctx.measureText(h.g).width > L && th > 80) { th -= 6; ctx.font = police(900, th); }
        ctx.fillStyle = PALETTE.or; ctx.fillText(h.g, X, hy + th);
        if (h.p) { ctx.font = police(500, 36); ctx.fillStyle = PALETTE.cendre; ctx.fillText(ajusterTexte(ctx, h.p, L), X, hy + th + 85); }   // 226 : la virgule du chiffre ne touche plus la ligne
        if (h.q) { ctx.font = police(700, 40); ctx.fillStyle = PALETTE.craie; ctx.fillText(ajusterTexte(ctx, h.q, L), X, hy + th + 140); }
        y = hy + th + (h.q ? 190 : 135); grille = grille.slice(1); pas = 250;
      }
      var lc_ = col - 24;   // la largeur utile d'une colonne
      grille.forEach(function (c, i) {
        var cx = X + (i % 2) * col, cy = y + 90 + Math.floor(i / 2) * pas;
        // Rien ne sort de sa colonne : un nom se coupe (« … »), un chiffre rapetisse (jamais un chiffre coupé).
        ctx.font = police(500, 34); ctx.fillStyle = PALETTE.cendre; ctx.fillText(ajusterTexte(ctx, c.k, lc_), cx, cy);
        if (c.g) { policeAjustee(ctx, c.g, 850, 80, lc_); ctx.fillStyle = PALETTE.or; ctx.fillText(c.g, cx, cy + 90); }
        if (c.m) { policeAjustee(ctx, c.m, 700, 56, lc_); ctx.fillStyle = PALETTE.craie; ctx.fillText(ajusterTexte(ctx, c.m, lc_), cx, cy + 80); }
        if (c.p) { ctx.font = police(500, 32); ctx.fillStyle = PALETTE.cendre; ctx.fillText(ajusterTexte(ctx, c.p, lc_), cx, cy + 140); }
      });
      var yl = y + 90 + Math.ceil(grille.length / 2) * pas;
      if (lc) dessinerLeCorps(ctx, lc, yl - 70, X, L);
      if (!lc && pl.titreLignes && (pl.lignes || []).length) { ctx.font = police(500, 34); ctx.fillStyle = PALETTE.cendre; ctx.fillText(pl.titreLignes, X, yl - 20); yl += 70; }
      (lc ? [] : (pl.lignes || [])).forEach(function (l, i) {
        var ly = yl + i * 80;
        ctx.fillStyle = '#353d47'; ctx.fillRect(X, ly - 50, L, 2);
        ctx.font = police(900, 44); ctx.fillStyle = PALETTE.or; ctx.fillText(String(i + 1), X, ly);   // 226 : le classement, comme un top 3
        ctx.font = police(700, 44); var lv = ctx.measureText(l.v).width;
        ctx.font = police(500, 38); ctx.fillStyle = PALETTE.cendre; ctx.fillText(ajusterTexte(ctx, l.n, L - 90 - lv), X + 60, ly);
        ctx.font = police(700, 44); ctx.fillStyle = PALETTE.craie; ctx.textAlign = 'right'; ctx.fillText(l.v, X + L, ly); ctx.textAlign = 'left';
      });
    } else if (e.partage) {
      dessinerPartage(ctx, e.partage, X, L);
    } else {
      if (e.lab) ecrire(e.lab, 500, 44, PALETTE.cendre);
      if (e.titre && e.cle !== 'ouverture') { y += 20; ecrire(e.titre, 700, 84, PALETTE.craie, 1.1); }
      if (e.chiffre) {
        var txt = valeurAffichee(e.chiffre) + (e.chiffre.unite ? ' ' + e.chiffre.unite : '');
        var taille = e.chiffre.moyen ? 150 : 230;
        ctx.font = police(900, taille);
        while (ctx.measureText(txt).width > L && taille > 60) { taille -= 6; ctx.font = police(900, taille); }
        y += taille + 30; ctx.fillStyle = e.chiffre.craie ? PALETTE.craie : PALETTE.or; ctx.fillText(txt, X, y);
      }
      if (e.titre && e.cle === 'ouverture') { y += 20; ecrire(e.titre, 700, 84, PALETTE.craie, 1.1); }
      if (e.txt) { y += 30; ecrire(texteDe(e.txt), 500, 50, PALETTE.craie, 1.35); }
      (e.lignes || []).forEach(function (l) {
        y += 40;
        ctx.fillStyle = '#353d47'; ctx.fillRect(X, y, L, 2);
        if (l.n) { y += 10; ecrire(l.n, 500, 38, PALETTE.cendre); }
        ecrire(l.v + (l.em || ''), 650, 50, PALETTE.craie);
      });
      if (e.total) { y += 40; ecrire(texteDe(e.total), 500, 44, PALETTE.craie, 1.35); }
      if (e.pdc) {
        y += 50; ecrire('Rapporté à ton poids de corps ce jour-là', 500, 38, PALETTE.cendre);
        ecrire(e.pdc.map(function (x) { return x.n + ' ' + x.v; }).join(' · '), 800, 50, PALETTE.craie, 1.4);
      }
    }
    // 226 — la marque se lit : TrainBase en clair, la période en gris.
    ctx.font = police(800, 46); ctx.fillStyle = PALETTE.craie;
    ctx.fillText('TrainBase', X, IMG_H - 110);
    ctx.font = police(600, 36); ctx.fillStyle = PALETTE.cendre;
    ctx.textAlign = 'right'; ctx.fillText(an, X + L, IMG_H - 110); ctx.textAlign = 'left';
  }
  // Rend une promesse du `Blob` PNG de l'écran.
  // `fond` (facultatif, la photo d'un écran 3D) : `{ png, w, h, x, y, cw, ch }` rendu par le document-écran ; sans image lisible, l'image 2D d'avant.
  function chargerImage(url) {
    if (!url || typeof racine.Image !== 'function') return Promise.resolve(null);
    return new Promise(function (ok) {
      var im = new racine.Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { ok(null); };
      im.src = url;
    });
  }
  // 17/12/2026 (retour d'Aurélien : « la photo, c'est l'image finale de l'écran ») : `fond.png` est le canevas 3D (fondu comme dans l'écran) et
  // `fond.texte` le texte de l'écran TEL QU'IL S'AFFICHE (rendu par l'écran lui-même, `THBilanEcran.texteEnImage`) ; les deux se posent sur le fond
  // de la photo, l'écran entier visible (jamais recadré). Sans `texte` lisible : le 3D seul, jamais un texte refait.
  function fondDeLaPhoto(fond) {
    if (!fond || !fond.png) return Promise.resolve(null);
    return Promise.all([chargerImage(fond.png), chargerImage(fond.texte)]).then(function (r) {
      return r[0] ? Object.assign({}, fond, { img: r[0], texteImg: r[1] }) : null;
    });
  }
  function image(e, an, fond) {
    var c = racine.document.createElement('canvas');
    c.width = IMG_L; c.height = IMG_H;
    var ctx = c.getContext('2d');
    var pret = racine.document.fonts && racine.document.fonts.load ? racine.document.fonts.load(police(900, 100)).catch(function () {}) : Promise.resolve();
    return Promise.all([pret, fondDeLaPhoto(fond)]).then(function (r) {
      if (r[1]) posterLeFond(ctx, IMG_L, IMG_H, { bmp: r[1].img, w: r[1].w, h: r[1].h, x: r[1].x, y: r[1].y, cw: r[1].cw, ch: r[1].ch }, r[1].texteImg);
      else dessiner(ctx, e, an);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); });
    });
  }
  // LA VIDÉO et LA PHOTO — le fond d'une image : le dégradé de la photo, puis l'écran ENTIER (jamais recadré : il tient dans la hauteur, les côtés
  // gardent le dégradé), en deux couches du même cadre : l'image 3D `cadre` (`{ bmp, w, h, x, y, cw, ch }`, fondue comme dans l'écran) et le texte
  // `texte` (une image ou un bitmap de la taille `cadre.w × cadre.h`, rendu par l'écran).
  function posterLeFond(ctx, largeur, hauteur, cadre, texte) {
    var k = largeur / IMG_L;
    ctx.save(); ctx.scale(k, k);
    var fond = ctx.createRadialGradient(IMG_L / 2, 0, 50, IMG_L / 2, 0, IMG_H * 0.9);
    fond.addColorStop(0, '#1d232a'); fond.addColorStop(1, PALETTE.acier);
    ctx.fillStyle = fond; ctx.fillRect(0, 0, IMG_L, IMG_H);
    if (cadre && cadre.w && cadre.h) {
      var k3 = Math.min(IMG_L / cadre.w, IMG_H / cadre.h), ox = (IMG_L - cadre.w * k3) / 2, oy = (IMG_H - cadre.h * k3) / 2;
      if (cadre.bmp) ctx.drawImage(cadre.bmp, ox + cadre.x * k3, oy + cadre.y * k3, cadre.cw * k3, cadre.ch * k3);
      if (texte) ctx.drawImage(texte, ox, oy, cadre.w * k3, cadre.h * k3);
    }
    ctx.restore();
  }
  // ── ENVOYER UN FICHIER (23/12/2026) : UNE fonction pour la photo et la vidéo, l'année, le mois, un record, une séance ─────────────────────
  // La feuille de partage de l'appareil si elle prend le fichier, sinon un téléchargement. Rend `{ issue, envoyer }` :
  //   'partage' · 'telechargement' · 'annule' (la personne a fermé la feuille : `AbortError`, et rien d'autre) ·
  //   'a_envoyer' : l'appareil a refusé d'ouvrir la feuille. Elle ne s'ouvre que dans les secondes qui suivent un toucher, et une vidéo se filme en
  //   temps réel : le fichier est GARDÉ, `envoyer()` rouvre la feuille dans le toucher suivant (`porteurDePartage`). Jamais un fichier perdu.
  // `geste` faux : on sait déjà que le toucher est loin (la vidéo), on ne tente pas.
  function telecharger(blob, nom) {
    var url = racine.URL.createObjectURL(blob);
    var a = el('a');
    a.href = url; a.download = nom;
    doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { racine.URL.revokeObjectURL(url); }, 4000);
    return { issue: 'telechargement' };
  }
  // 26/12/2026 — LE MOT QUI PART AVEC LE FICHIER (deltas/2026-12-26-partage-et-arrivee.md) : une phrase que la personne peut effacer, et le lien. `mot` : un
  // texte, ou une fonction qui le promet (l'invitation se demande à la base), appelée seulement si le téléphone sait partager un fichier. Un
  // téléphone qui refuse le mot reçoit le fichier seul.
  function envoyerLeFichier(blob, nom, titre, geste, mot) {
    if (!blob || !blob.size) return Promise.resolve({ issue: 'rien' });
    var nav = racine.navigator || {};
    var fichier = racine.File ? new racine.File([blob], nom, { type: blob.type }) : null;
    if (!(fichier && nav.share && nav.canShare && nav.canShare({ files: [fichier] }))) return Promise.resolve(telecharger(blob, nom));
    var donnees = { files: [fichier], title: titre };
    if (typeof mot === 'function') return Promise.resolve(mot()).then(function (m) { return envoyerLeFichier(blob, nom, titre, geste, m); });
    if (mot && nav.canShare(Object.assign({ text: mot }, donnees))) donnees.text = mot;
    var tenter = function (second) {
      var encore = function () { return tenter(true); };
      return new Promise(function (ok, ko) { nav.share(donnees).then(ok, ko); }).then(function () { return { issue: 'partage' }; }, function (x) {
        if (x && x.name === 'AbortError') return second ? { issue: 'annule', envoyer: encore } : { issue: 'annule' };
        return second ? telecharger(blob, nom) : { issue: 'a_envoyer', envoyer: encore };   // refusé DANS un toucher : le téléchargement
      });
    };
    return geste === false ? Promise.resolve({ issue: 'a_envoyer', envoyer: function () { return tenter(true); } }) : tenter(false);
  }
  // `liens` : { general, inviter(), partie(), copier() } (app.js). `pour` : 'ami' = une invitation, tout le reste = le lien général. Une invitation refusée
  // (hors ligne, déjà cinq en attente) n'empêche pas l'envoi : le lien général part, et `r.sansInvitation` le fait dire.
  function envoyerAvecLeLien(blob, nom, titre, phrase, liens, pour) {
    if (!liens) return envoyerLeFichier(blob, nom, titre);
    var invite = false, manque = false, seul = phrase + '\n' + liens.general;
    var mot = pour !== 'ami' ? seul : function () {
      return liens.inviter().then(function (l) { invite = true; return phrase + ' Je t’invite sur TrainBase :\n' + l; }, function () { manque = true; return seul; });
    };
    var suivre = function (r) {
      if (invite && r.issue === 'partage') liens.partie();
      if (manque) r.sansInvitation = true;
      if (r.envoyer) { var encore = r.envoyer; r.envoyer = function () { return encore().then(suivre); }; }
      return r;
    };
    return envoyerLeFichier(blob, nom, titre, undefined, mot).then(suivre);
  }
  // LE BOUTON qui conduit un partage, partout le même : « Image… », puis « Image prête », ou « Image prête : envoyer » tant que le fichier attend un
  // toucher. `lancer(faire, mots)` : le premier toucher (ou, s'il attend, l'envoi). `mots` = { encours, pret, enregistre, rien }.
  var MOTS_IMAGE = { encours: 'Image…', pret: 'Image prête', enregistre: 'Image enregistrée', rien: 'Image impossible' };
  var MOTS_VIDEO = { encours: 'Vidéo…', pret: 'Vidéo prête', enregistre: 'Vidéo enregistrée', rien: 'Vidéo impossible' };
  function porteurDePartage(b, libelle) {
    var attente = null, mots = MOTS_IMAGE, occupe = false, tour = 0;
    var dire = function (t, pret) { b.textContent = t; b.classList.toggle('pret', !!pret); };
    var recu = function (r) {
      occupe = false;
      r = r || { issue: 'rien' };
      attente = r.envoyer || null;
      if (attente) { dire(mots.pret + ' : envoyer', true); return r; }
      dire(r.issue === 'annule' ? libelle : r.issue === 'telechargement' ? mots.enregistre : r.issue === 'partage' ? mots.pret : mots.rien);
      var n = ++tour;
      setTimeout(function () { if (n === tour && !occupe && !attente) dire(libelle); }, 1600);
      return r;
    };
    return {
      lancer: function (faire, m) {
        if (occupe) return Promise.resolve({ issue: 'occupe' });
        var f = attente; attente = null; occupe = true; tour++;
        if (!f) { mots = m || MOTS_IMAGE; dire(mots.encours); }
        var p; try { p = Promise.resolve((f || faire)()); } catch (x) { p = Promise.resolve(null); }   // DANS le toucher : la feuille de partage l'exige
        return p.then(recu, function () { return recu(null); });
      },
      enAttente: function () { return !!attente; },
      oublier: function () { attente = null; tour++; if (!occupe) dire(libelle); }
    };
  }
  function partagerVideo(blob, an, cle, e, mot) {
    var nom = nomDuFichier(e, cle).replace(/\.png$/, blob && /mp4/.test(blob.type || '') ? '.mp4' : '.webm');
    return envoyerLeFichier(blob, nom, an, false, mot);
  }
  // `an` : le titre de la période (« Ton année 2026 ») ; `cle` : la clé de la période (le nom du fichier). Un record, une séance : leur nom est dans l'écran.
  function nomDuFichier(e, cle) { return e.fichier || 'trainbase-' + cle + '-' + e.cle + '.png'; }
  function partager(e, an, cle, fond, mot) {
    return image(e, an, fond).then(function (blob) { return envoyerLeFichier(blob, nomDuFichier(e, cle), an, undefined, mot); });
  }
  function ajuste(chiffre) {
    var c = chiffre.querySelectorAll('.cpt'), avant = [];
    c.forEach(function (x) { avant.push(x.textContent); x.textContent = valeurCpt(x, 1); });
    chiffre.style.fontSize = '';
    var t = parseFloat(racine.getComputedStyle(chiffre).fontSize);
    var cs = racine.getComputedStyle(chiffre.parentNode);
    var max = chiffre.parentNode.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    while (chiffre.scrollWidth > max && t > 30) { t -= 2; chiffre.style.fontSize = t + 'px'; }
    c.forEach(function (x, k) { x.textContent = avant[k]; });
  }
  // F17 — la plaque finale tient dans l'écran : on MESURE le contenu (une case de plus, un nom long comptent autant que la taille du téléphone), et on
  // serre un cran à la fois, seulement si ça déborde.
  function tenir(s) {
    var c = s.classList.contains('finale') ? s.querySelector('.plaque') : null;
    if (!c) return;
    s.classList.remove('serree', 'sans-dessin');
    ['serree', 'sans-dessin'].forEach(function (cran) { if (c.scrollHeight > c.clientHeight + 1) s.classList.add(cran); });
  }
  function valeurCpt(x, r) {
    var v = Number(x.dataset.v) * r;
    return x.dataset.dec ? M().nombreTexte(v, Number(x.dataset.dec)) : milliers(Math.round(v));
  }

  // ── Le lecteur ───────────────────────────────────────────────────────────
  function noterLePartage(etat, hote, e, r, video) {
    if (r && r.issue === 'occupe') return;
    etat.partages.push(video ? { cle: e.cle, issue: r.issue, video: true } : { cle: e.cle, issue: r.issue });
    hote.dataset.partages = String(etat.partages.length);
  }
  // Le bilan se ferme, par quelque chemin que ce soit : `surSortie` toujours (l'app y retire sa garde du retour d'Android), `surFermer` sauf quand on
  // part vers une autre page (`ailleurs`).
  function quitter(vue, ailleurs) {
    if (vue.surSortie) vue.surSortie();
    if (!ailleurs && vue.surFermer) vue.surFermer();
  }
  function ouvrir2D(hote, vue) {
    var liste = ecrans(vue), an = titreDe(vue), clePeriode = vue.bilan.periode.cle;
    while (hote.firstChild) hote.removeChild(hote.firstChild);
    hote.hidden = false;
    var tel = el('div', 'tel');
    var bar = el('div', 'bar');
    tel.appendChild(bar);
    var fermer = el('button', 'fermer', '×');
    fermer.type = 'button';
    fermer.setAttribute('aria-label', 'Fermer');
    tel.appendChild(fermer);
    var bPartage = el('button', 'partage', 'Partager');
    bPartage.type = 'button';
    bPartage.setAttribute('aria-label', 'Partager cet écran');
    tel.appendChild(bPartage);
    var porteur = porteurDePartage(bPartage, 'Partager');
    var S = liste.map(function (e) { var s = section(e); tel.appendChild(s); return s; });
    S.forEach(function () { var x = el('i'); x.appendChild(el('b')); bar.appendChild(x); });
    hote.appendChild(tel);

    var i = 0, ecoule = 0, t0 = 0, pause = false, appui = 0, fini = false, raf = null, lecture = false;
    var calme = racine.matchMedia ? racine.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
    var etat = { partages: [], fermer: null };
    function compte(x) {
      var d = calme ? 0 : 1300, s = racine.performance.now();
      (function f(n) {
        if (fini) return;
        var r = d ? Math.min(1, (n - s) / d) : 1, e = 1 - Math.pow(1 - r, 3);
        x.textContent = valeurCpt(x, e);
        if (r < 1) racine.requestAnimationFrame(f);
      })(s);
    }
    function voir() {
      porteur.oublier();   // un fichier en attente est celui de l'écran quitté
      S.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      [].forEach.call(bar.children, function (x, k) { x.firstChild.style.width = k < i ? '100%' : '0'; });
      var s = S[i];
      s.querySelectorAll('.chiffre').forEach(ajuste);
      tenir(s);
      s.querySelectorAll('.cpt').forEach(compte);
      s.querySelectorAll('.mois b').forEach(function (b, k) {
        b.style.height = '0';
        setTimeout(function () { b.style.height = b.dataset.h + 'px'; }, 80 + k * 60);
      });
      s.querySelectorAll('[data-w]').forEach(function (b) {
        b.style.width = '0';
        setTimeout(function () { b.style.width = b.dataset.w + '%'; }, 40);
      });
      if (i === S.length - 1 && racine.navigator && racine.navigator.vibrate) { try { racine.navigator.vibrate(25); } catch (e) { /* refusée */ } }
      ecoule = 0; t0 = racine.performance.now(); lecture = false;
      hote.dataset.ecran = liste[i].cle;
      hote.dataset.periode = clePeriode;
    }
    function tic(n) {
      if (fini) return;
      var d = Number(S[i].dataset.d);
      if (!pause && !lecture && d && !porteur.enAttente()) {
        ecoule += n - t0;
        bar.children[i].firstChild.style.width = Math.min(100, ecoule / d * 100) + '%';
        if (ecoule >= d && i < S.length - 1) { i++; voir(); }
      }
      t0 = n;
      raf = racine.requestAnimationFrame(tic);
    }
    function partagerIci(e) {
      return porteur.lancer(function () { return partager(e, an, clePeriode); }).then(function (r) { noterLePartage(etat, hote, e, r); if (e !== liste[i]) porteur.oublier(); return r; });
    }
    function fermerTout(ailleurs) {   // `ailleurs` : on part vers une autre page, sans `surFermer`
      if (fini) return;
      fini = true;
      if (raf) racine.cancelAnimationFrame(raf);
      doc.removeEventListener('keydown', clavier);
      racine.removeEventListener('resize', retenir);
      hote.hidden = true;
      while (hote.firstChild) hote.removeChild(hote.firstChild);
      quitter(vue, ailleurs);
    }
    function clavier(e) {
      if (e.key === 'ArrowRight') { i = Math.min(S.length - 1, i + 1); voir(); }
      if (e.key === 'ArrowLeft') { i = Math.max(0, i - 1); voir(); }
      if (e.key === ' ' && !(e.target && e.target.tagName === 'BUTTON')) { pause = !pause; hote.dataset.pause = pause ? '1' : '0'; }
      if (e.key === 'Escape') fermerTout();
    }
    tel.addEventListener('pointerdown', function (e) { pause = true; appui = e.timeStamp; hote.dataset.pause = '1'; });
    tel.addEventListener('pointercancel', function () { pause = false; hote.dataset.pause = '0'; });
    tel.addEventListener('pointerup', function () { pause = false; hote.dataset.pause = '0'; });
    // F18 (23/12/2026) — tout ce qui AGIT attend le « click », le dernier événement d'un toucher : agir au relâchement du doigt retirait le bilan (ou
    // changeait d'écran) avant le clic, qui tombait alors sur ce qui venait d'apparaître dessous. `pointerup` ne lève que la pause.
    tel.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (b) {
        if (b === fermer) fermerTout();
        else if (b === bPartage || b.dataset.action === 'partager') partagerIci(liste[i]);
        else if (b.dataset.action === 'detail') { fermerTout(); if (vue.surDetail) vue.surDetail(); }
        else if (b.dataset.action === 'records') { fermerTout(true); if (vue.surRecords) vue.surRecords(); }
        else if (b.dataset.action === 'exercice') { var sl = b.dataset.slug; fermerTout(true); if (vue.surExercice) vue.surExercice(sl); }
        return;
      }
      if (e.timeStamp - appui > 350) return;   // appui long = lecture, pas de saut
      var x = e.clientX - tel.getBoundingClientRect().left;
      i = x < tel.offsetWidth / 3 ? Math.max(0, i - 1) : Math.min(S.length - 1, i + 1);
      voir();
    });
    function retenir() { tenir(S[i]); }   // les barres du navigateur qui se replient, un téléphone tourné
    doc.addEventListener('keydown', clavier);
    racine.addEventListener('resize', retenir);
    voir();
    raf = racine.requestAnimationFrame(tic);
    etat.fermer = fermerTout;
    return etat;
  }

  // ── Ouvrir : la séquence 3D de l'année (BILANS-V2 §8), le lecteur 2D en repli ────────────────────────────────────────────
  // `vue.trois_d` (posé par l'app pour une année) : la séquence 3D, bâtie par `bilan3d.js`, chargé À LA DEMANDE (jamais dans la coquille du
  // service worker : un premier chargement manqué, hors ligne, retombe sur le lecteur 2D). Tout autre cas : le lecteur 2D, inchangé.
  // AUCUN `await` sans issue : le chargement a un délai, et son échec ouvre le 2D.
  function charger(src, delai) {
    return new Promise(function (ok, ko) {
      var s = doc.createElement('script'), fini = false;
      var fin = function (bon, e) { if (fini) return; fini = true; clearTimeout(minuteur); if (bon) ok(); else { if (s.parentNode) s.parentNode.removeChild(s); ko(e); } };
      var minuteur = setTimeout(function () { fin(false, new Error('délai ' + src)); }, delai || 8000);
      s.src = src; s.onload = function () { fin(true); }; s.onerror = function () { fin(false, new Error('script ' + src)); };
      doc.head.appendChild(s);
    });
  }
  function chargerLeFilm() { return racine.THAnneeFilm ? Promise.resolve() : charger('/js/annee-film.js'); }
  // Cette année a-t-elle un film ? Son fichier injoignable : non (l'app joue alors les écrans).
  function aUnFilm(vue) { return chargerLeFilm().then(function () { return !!racine.THAnneeFilm.faits(vue); }).catch(function () { return false; }); }
  function poserLAttente(hote, etat) {
    while (hote.firstChild) hote.removeChild(hote.firstChild);
    hote.hidden = false;
    var attente = el('div', 'tel attente'), x = el('button', 'fermer', '×');
    x.type = 'button'; x.setAttribute('aria-label', 'Fermer');
    x.addEventListener('click', function () { etat.fermer(); });
    attente.appendChild(x); attente.appendChild(el('div', 'repos', 'Chargement…'));
    hote.appendChild(attente);
  }
  // Le film du Winter Arc (24/12/2026) : le même hôte et le même partage que le film de l'année, sans écran de secours (sa carte dit déjà le résultat).
  // `o` : `{ faits: faits.filmDeWinterArc, essai, surSortie, surRepli }`.
  function ouvrirLeWinterArc(hote, o) {
    var etat = { partages: [], interne: null, fermer: null }, fini = false;
    var sortir = function () { if (fini) return; fini = true; hote.hidden = true; while (hote.firstChild) hote.removeChild(hote.firstChild); o.surSortie(); };
    etat.fermer = function (ailleurs) { if (etat.interne) etat.interne.fermer(ailleurs); else sortir(); };
    var rate = function (raison) { if (fini) return; etat.interne = null; hote.dataset.repli = raison; sortir(); o.surRepli(raison); };
    poserLAttente(hote, etat);
    chargerLeFilm().then(function () {
      if (fini) return;
      var F = racine.THAnneeFilm;
      etat.interne = F.ouvrir(hote, { faits: F.faitsDuWinterArc(o.faits), reglages: { essai: !!o.essai }, surFermer: sortir, surRepli: rate, surSilhouette: function () {},
        liens: o.liens,
        envoyer: function (blob, nom, pour) { return envoyerAvecLeLien(blob, nom, 'Mon Winter Arc', 'Mon Winter Arc' + (/^video/.test(blob.type) ? ' en film.' : '.'), o.liens, pour).then(function (r) { noterLePartage(etat, hote, { cle: 'winter' }, r, /^video/.test(blob.type)); return r; }); } });
    }).catch(function (e) { rate(String(e && e.message || e)); });
    return etat;
  }
  function ouvrir(hote, vue) {
    if (!(vue.trois_d && vue.bilan.periode.type === 'annee')) return ouvrir2D(hote, vue);
    var sequence = sequence3D(vue);
    if (!sequence.length) return ouvrir2D(hote, vue);
    var etat = { partages: [], fermer: null, ferme: false, interne: null, trois_d: true };
    // L'attente : un « × » qui ferme, et un mot si elle dure. Posée avant chaque chargement, jamais un écran noir sans sortie.
    var patienter = function () { poserLAttente(hote, etat); };
    patienter();
    etat.fermer = function (ailleurs) {
      if (etat.ferme) return;
      etat.ferme = true;
      if (etat.interne) { etat.interne.fermer(ailleurs); return; }
      hote.hidden = true;
      while (hote.firstChild) hote.removeChild(hote.firstChild);
      quitter(vue, ailleurs);
    };
    var an = titreDe(vue), cle = vue.bilan.periode.cle;
    var mot = vue.liens ? 'Mon année ' + vue.bilan.periode.libelle + '.\n' + vue.liens.general : null;   // les écrans d'avant n'ont qu'un bouton : le lien général
    var jouer3D = function (liste, depart) {
      if (etat.ferme) return;
      if (!racine.THBilan3D) throw new Error('bilan3d');
      etat.interne = racine.THBilan3D.ouvrir(hote, {
        sequence: liste, depart: depart, an: an, annee: String(vue.bilan.periode.libelle),
        partager: function (e, fond) {
          return partager(e, an, cle, fond, mot).then(function (r) { noterLePartage(etat, hote, e, r); return r; });
        },
        porteur: function (b, libelle) { return porteurDePartage(b, libelle); },
        motsVideo: MOTS_VIDEO,
        poserLeFond: posterLeFond,
        partagerVideo: function (e, blob) {
          return partagerVideo(blob, an, cle, e, mot).then(function (r) { noterLePartage(etat, hote, e, r, true); return r; });
        },
        surFermer: function (ailleurs) { etat.ferme = true; quitter(vue, ailleurs); }
      });
    };
    var en2D = function () {
      if (etat.ferme) return;
      var e2 = ouvrir2D(hote, vue);
      etat.interne = e2; etat.fermer = function (a) { etat.ferme = true; e2.fermer(a); };
      etat.partages = e2.partages;
    };
    var enEcrans = function (liste, depart) {
      (racine.THBilan3D ? Promise.resolve() : charger('/js/bilan3d.js')).then(function () { jouer3D(liste, depart); }).catch(en2D);
    };
    // 24/12/2026 — LE FILM (`annee-film.js`, specs/deltas/2026-12-24-film-de-l-annee.md) : quand l'app le permet (`vue.film`) et qu'il a toutes ses scènes.
    // Trop lent, sans 3D, un fichier qui manque : les écrans reprennent, là où le film en était.
    var enFilm = function () {
      if (etat.ferme) return true;
      var F = racine.THAnneeFilm, faits = F.faits(vue);
      if (!faits) return false;
      etat.interne = F.ouvrir(hote, {
        faits: faits, reglages: { essai: vue.film === 'essai' },
        liens: vue.liens,
        envoyer: function (blob, nom, pour) { return envoyerAvecLeLien(blob, nom, an, 'Mon année ' + faits.an + (/^video/.test(blob.type) ? ' en film.' : '.'), vue.liens, pour).then(function (r) { noterLePartage(etat, hote, { cle: 'film' }, r, /^video/.test(blob.type)); return r; }); },
        surRepli: function (raison, ou) {
          etat.interne = null; hote.dataset.repli = raison; patienter();
          enEcrans(sequence, Math.max(0, sequence.findIndex(function (e) { return e.cle === ou; })));
        },
        // la statue choisie avant le départ : gardée, et le film repart avec elle si ce n'est pas celle qui est chargée
        surSilhouette: function (sexe) { vue.surSilhouette(sexe); vue = Object.assign({}, vue, { surSilhouette: null, sexe: sexe }); if (sexe !== faits.sexe) { patienter(); enFilm(); } },
        surFermer: function (ailleurs) { etat.ferme = true; quitter(vue, ailleurs); }
      });
      return true;
    };
    if (!vue.film) enEcrans(sequence);
    else chargerLeFilm().then(enFilm).catch(function () { return false; }).then(function (joue) { if (!joue) enEcrans(sequence); });
    return etat;
  }

  var api = { ecrans: ecrans, ecrans3D: ecrans3D, sequence3D: sequence3D, codeDeLExercice: codeDeLExercice, titreDe: titreDe, ouvrir: ouvrir, ouvrirLeWinterArc: ouvrirLeWinterArc, aUnFilm: aUnFilm, image: image, partager: partager, envoyerLeFichier: envoyerLeFichier, envoyerAvecLeLien: envoyerAvecLeLien, porteurDePartage: porteurDePartage, ajuste: ajuste };
  racine.THAnnee = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
