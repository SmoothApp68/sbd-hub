// v2/js/faits.js — le module des faits (58-1, « un seul fil »).
//
// Les FAITS que les écrans lisent — et que le jeu lira — assemblés à UN
// endroit : les séances avec leurs séries, celles d'un exercice, les records
// d'une séance, d'un mois, de la séance en cours, le dernier record, la
// semaine affichée, les exercices faits et leur date — et, depuis 60-2a, ce que
// les séances savent de la personne (`ceQueJeSais`), que le questionnaire du coach
// MONTRE au lieu de le demander ; depuis 60-3, les faits du programme déduit
// (`programmeDeduit`) ; depuis 60-4, l'historique du programme construit
// (`historiqueDesExercices`) ; depuis 64A, les faits du jeu (`faitsDuJeu`) ; depuis 66A, le fait des
// barres du bilan (`barresDuBilan`), que « Le coach relit ta semaine » lit ; depuis 66C, les habitudes (`habitudes`),
// que le générateur v2 complète ; depuis 75, « Ton parcours » (`entreeDuParcours`, `parcoursDe`),
// que Progression lit ; depuis 95, les bilans de période (`entreeDuBilan`, `bilanDePeriode`, `faitsDuJeuDeLaPeriode`),
// que « Ton année » lit ; depuis 126, les faits de la recherche d'exercice (`seancesParExercice`,
// `exercicesDeLaRoutine`, `exercicesRecents`), que le catalogue lit. Ils vivaient dans
// `app.js`, au milieu de l'état de l'écran : le jeu n'aurait pu les lire qu'en
// les recopiant.
//
// ⚠️ UN DÉPLACEMENT, PAS UNE RÉÉCRITURE. Chaque fonction garde le corps
// qu'elle avait dans `app.js` ; ce qu'elle lisait de l'état de l'écran arrive
// en argument, et c'est tout ce qui a changé :
//
//   · `c` — LE CORPUS : `{ seances, series, exercices, seriesDe(id),
//     catalogue(), journal }` — ce que `app.js` appelait `local.seances`,
//     `local.series`, `local.exercices`, `seriesDe` et `catalogueIndexe` ;
//     `journal` (58-2) : les lignes du journal des records (`local.records`) ;
//   · `seance` — la séance EN COURS (ou `null`), là où une fonction la lisait ;
//   · `lundi` — la semaine affichée, pour la semaine.
//
// Les règles, elles, ne sont pas ici : la série de travail, les records, la
// semaine, le volume, le bilan d'un mois vivent dans `modele.js`,
// `semaine.js`, `bilan.js` — ce module les APPELLE, il ne les recopie pas.
//
// ⚠️ LES MÉMOS VIVENT ICI, avec leur clé d'état explicite — la même qu'avant :
// le nombre de séances et de séries du corpus (et, pour l'historique d'un
// exercice en séance, la séance en cours). Les dates des exercices faits
// gardent leur oubli explicite (`oublierDates`), appelé là où `app.js`
// remettait `datesExercices` à `null`. Un mémo par instance (`creer()`) :
// l'app en crée une ; un test, la sienne.
//
// Pur : aucun accès au DOM, au réseau, au stockage.

(function (racine) {
  'use strict';

  function creer() {
    var Modele = racine.THModele, Semaine = racine.THSemaine, Bilan = racine.THBilan, Seance = racine.THSeance, Objectif = racine.THObjectif;
    var Periode = racine.THPeriode, Moteur = racine.THMoteur;

    // D4 (02/12/2026) — LA CLÉ DU CORPUS : la RÉFÉRENCE de `c.seances` et de `c.series` (un numéro par tableau,
    // donné une fois) et leur longueur. L'app ne modifie jamais ces tableaux en place : une Édition, une synchro,
    // un import les RÉASSIGNENT. Une correction à comptes égaux (une charge, un exercice remplacé) change donc la
    // clé ; sans correction, la clé ne bouge pas et le mémo sert. Même principe que le catalogue (par référence).
    var idsDeTableaux = new WeakMap(), prochainId = 0;
    function idDe(t) {
      if (!t || typeof t !== 'object') return 0;
      var n = idsDeTableaux.get(t);
      if (!n) { n = ++prochainId; idsDeTableaux.set(t, n); }
      return n;
    }
    function cleDuCorpus(c) {
      return idDe(c.seances) + ':' + (c.seances || []).length + '|' + idDe(c.series) + ':' + (c.series || []).length;
    }

    // 23/12/2026 (FAI-6) — avec le journal des records et le catalogue, les deux autres choses que le jeu lit : la clé de son état.
    function cleDuJeu(c) {
      return cleDuCorpus(c) + '|' + idDe(c.journal) + ':' + (c.journal || []).length + '|' + idDe(c.catalogue());
    }

    // ── Les séances et leurs séries (55-1, `app.js` `seancesAvecSeries`) ────
    //
    // Les séances avec leurs séries, une fois par état du cache : le bilan, ses
    // records et le dernier record les relisent.
    var memoSeancesBilan = { cle: null, liste: [] };
    function seancesAvecSeries(c) {
      var cle = cleDuCorpus(c);
      if (memoSeancesBilan.cle !== cle) {
        memoSeancesBilan = { cle: cle, liste: (c.seances || []).filter(Boolean).map(function (s) {
          return { id: s.id, debut: s.debut, fin: s.fin || null, series: Modele.trierParRang(c.seriesDe(s.id)) };
        }) };
      }
      return memoSeancesBilan.liste;
    }

    // 89 (SOCIAL-V1 « Étage 2 ») — MES SÉRIES COMPTÉES, la forme des fonctions sociales de la base (v2_079) :
    // `{ session_id, debut, exercise_slug, charge_kg, reps }`, séries `travail`, charge > 0, reps > 0 (la règle de
    // `Bilan.volumeDetail`). `de`, `a` : des jours civils `AAAA-MM-JJ` inclus, ou null ; `slug` : un exercice, ou null.
    // Le social compare mes chiffres à ceux d'un ami avec les MÊMES fonctions (`social.js`) : la règle est ici, une fois.
    function seriesComptees(c, de, a, slug) {
      var out = [];
      seancesAvecSeries(c).forEach(function (s) {
        var j = s.debut ? jourDeLaSeance(s.debut) : null;
        if (!j || (de && j < de) || (a && j > a)) return;
        s.series.forEach(function (x) {
          if (!x || (slug && x.exercise_slug !== slug) || !Modele.estTravail(x)) return;
          var ch = Number(x.charge_kg), r = Number(x.reps);
          if (!(ch > 0) || !(r > 0)) return;
          out.push({ session_id: s.id, debut: s.debut, exercise_slug: x.exercise_slug, charge_kg: ch, reps: r });
        });
      });
      return out;
    }

    // 23/12/2026 (« Sur ses traces ») — MON CARNET, LA FORME DE `social_series_communes` (v2_190) : mes séries de travail datées, des séances terminées.
    // Aucun écran ne rend une séance privée aujourd'hui (SOCIAL-V1 §4) : le jour où il existe, `visibilite` se lit d'abord dans `seance.js`. `{ seances: [[id, debut]], exercices: { slug: [[n°, charge, reps, durée, élastique, 1]] } }`.
    function carnetPartage(c) {
      var enCours = {}, out = { seances: [], exercices: {} };
      (c.seances || []).forEach(function (s) { if (s && s.statut && s.statut !== 'terminee') enCours[s.id] = true; });
      seancesAvecSeries(c).filter(function (s) { return s.debut && !enCours[s.id]; })
        .sort(function (a, b) { return Date.parse(a.debut) - Date.parse(b.debut); }).forEach(function (s) {
          var i = out.seances.push([s.id, s.debut]) - 1;
          s.series.forEach(function (x) {
            if (!x || !x.exercise_slug || !Modele.estTravail(x) || !(Number(x.reps) > 0 || Number(x.duree_s) > 0)) return;
            (out.exercices[x.exercise_slug] = out.exercices[x.exercise_slug] || []).push([i, x.charge_kg, x.reps, x.duree_s, x.elastique, 1]);
          });
        });
      return out;
    }

    // ── 12/12/2026 — LA MEILLEURE SÉRIE DE TRAVAIL SUR UNE FENÊTRE (Winter Arc, BILANS-V2 delta) ─────────────────────────────────
    //
    // UNE SEULE FONCTION, lue par le départ ET par l'arrivée du contrat Winter Arc : `de`, `a` : des jours civils `AAAA-MM-JJ` inclus (ou
    // null) ; `slug` : l'exercice. La série de travail (`Modele.estTravail`, au moins 1 rep) la plus LOURDE ; à charge égale, celle qui a
    // le plus de reps ; à égalité, la première en date. Un exercice sans charge (poids du corps) : le plus de reps. Rend
    // `{ charge, reps, jour }` (`charge` nulle au poids du corps), ou `null` : une fenêtre sans série ne s'invente pas. Un fait : rien
    // n'est formaté ni jugé ici. (`bilans.js` : `lourdeDe` ne choisit plus que la fenêtre, le choix est `Modele.serieLaPlusLourde`, le même.)
    function meilleureSerieDeTravail(c, slug, de, a) {
      var avecCharge = [], corps = null;
      seriesDeTravailDe(c, slug, de, a).forEach(function (x) {
        if (x.charge !== null) avecCharge.push(x);
        else if (!corps || x.reps > corps.reps || (x.reps === corps.reps && x.jour < corps.jour)) corps = x;
      });
      return Modele.serieLaPlusLourde(avecCharge) || corps;
    }
    // Les séries de travail d'un exercice dans une fenêtre : `[{ charge (null au poids du corps), reps, jour }]`.
    function seriesDeTravailDe(c, slug, de, a) {
      var out = [];
      seancesAvecSeries(c).forEach(function (s) {
        var j = s.debut ? jourDeLaSeance(s.debut) : null;
        if (!j || (de && j < de) || (a && j > a)) return;
        s.series.forEach(function (x) {
          if (!x || x.exercise_slug !== slug || !Modele.estTravail(x) || Modele.estAutreMachine(x)) return;
          var ch = nombreOuNul(x.charge_kg), r = nombreOuNul(x.reps);
          if (r !== null && r >= 1) out.push({ charge: ch !== null && ch > 0 ? ch : null, reps: r, jour: j });
        });
      });
      return out;
    }
    // LE DERNIER JOUR D'UN WINTER ARC (27/12/2026, décision d'Aurélien, specs/deltas/2026-12-27-winter-arc-jusqu-au-printemps.md) : le 20 mars qui suit son départ. UNE fonction, lue par
    // la carte, la clôture, le film et le bouton ; rien n'est écrit dans le contrat.
    var OUVERTURE_DE_L_HIVER = '-12-01', FIN_DE_L_HIVER = '-03-20';
    function finDeWinterArc(debut) {
      var d = String(debut), an = Number(d.slice(0, 4));
      return (d.slice(4) <= FIN_DE_L_HIVER ? an : an + 1) + FIN_DE_L_HIVER;
    }
    // L'ÉTAT DE LA CARTE (« Bilans ») : `actif` (un contrat, jusqu'à un mois après son dernier jour, pour lire le résultat), `proposer` (sans contrat de cet hiver, du 1er décembre
    // jusqu'à un mois avant la fin : assez de temps pour avancer), sinon `null` (rien ne s'affiche).
    // `jour` : `AAAA-MM-JJ`.
    function etatDeWinterArc(contrat, jour) {
      var J = Moteur.jourCivil(jour);
      if (!J) return null;
      if (contrat && contrat.debut && J <= Periode.moisApres(finDeWinterArc(contrat.debut), 1)) return 'actif';
      var fin = finDeWinterArc(J);
      return J >= (Number(fin.slice(0, 4)) - 1) + OUVERTURE_DE_L_HIVER && J <= Periode.moisAvant(fin, 1) ? 'proposer' : null;
    }
    // Un exercice qu'un contrat peut nommer : au catalogue, mesuré en reps (charge × reps ou reps seules), ni assisté ni à l'élastique
    // (la charge y est une aide : « plus lourd » y voudrait dire l'inverse).
    function winterArcPossible(exo) {
      return !!exo && exo.charge !== 'assistance' && exo.charge !== 'elastique' && Modele.seMesureEnReps(exo);
    }
    function mesureDeLaSerie(m, slug) { return m ? Modele.formatMesure({ charge_kg: m.charge, reps: m.reps }, slug) : null; }
    // LE DÉPART d'un contrat : pour chaque mouvement, la meilleure série de travail du MOIS CALENDAIRE QUI PRÉCÈDE `contrat.debut` ; sans série ce
    // mois-là, celle de la PREMIÈRE séance du mouvement depuis `debut` (`premiere`, 27/12/2026 : la personne qui arrive en janvier). Ni l'une ni l'autre : OMIS (jamais
    // inventé). `des` : le jour à partir duquel l'arrivée se cherche (le lendemain de cette première séance). Rend `{ debut, phrase, de, a, mouvements: [{ slug, nom, charge, reps, jour,
    // mesure, premiere, des }] }`. Rien n'est stocké : le départ se relit dans les séances.
    function departDeWinterArc(c, contrat) {
      if (!contrat || !contrat.debut) return null;
      var mois = Bilan.moisPrecedent(String(contrat.debut).slice(0, 7));
      var p = racine.THBilans.periodeDuMois(mois), catalogue = c.catalogue() || {};
      var lignes = [];
      (contrat.mouvements || []).forEach(function (slug) {
        var exo = catalogue[slug];
        if (!winterArcPossible(exo)) return;
        var m = meilleureSerieDeTravail(c, slug, p.debut, p.fin), premiere = !m, des = contrat.debut;
        if (premiere) {
          var jours = seriesDeTravailDe(c, slug, contrat.debut, finDeWinterArc(contrat.debut)).map(function (x) { return x.jour; }).sort();
          if (!jours.length) return;
          m = meilleureSerieDeTravail(c, slug, jours[0], jours[0]);
          des = Moteur.jourCivil(new Date(Date.parse(jours[0] + 'T12:00:00') + 86400000));
        }
        lignes.push({ slug: slug, nom: exo.nom, charge: m.charge, reps: m.reps, jour: m.jour, mesure: mesureDeLaSerie(m, slug), premiere: premiere, des: des });
      });
      return { debut: contrat.debut, phrase: contrat.phrase || '', de: p.debut, a: p.fin, mois: mois, mouvements: lignes };
    }
    // CE QUI A AVANCÉ (24/12/2026, specs/deltas/2026-12-24-film-du-winter-arc.md) : la meilleure série de travail de la fenêtre qui fait MIEUX que le départ, ou `null`. Mieux =
    // ni moins lourd, ni moins fort : la même charge pour plus de reps, ou plus lourd sans que la valeur de la série baisse (`Modele.valeurDeSerie`, 57,5 kg × 8 → 62,5 kg × 3
    // n'avance pas). Avec un lest, la part du corps compte, la même des deux côtés ; sans pesée, ou au-delà de 20 reps
    // (l'estimation n'en compte pas plus), il faut autant de reps. Au poids du corps, plus de reps, parmi les séries sans lest.
    function meilleurQueLeDepart(c, depart, de, a) {
      var exo = (c.catalogue() || {})[depart.slug], P = racine.THPoids, pesee = P ? P.poidsDeLaSeance(c.pesees || [], depart.jour) : null, porte = Modele.corpsPorte(exo, pesee ? pesee.poids : null);
      var vaut = function (x) { return porte === null ? x.charge : Modele.valeurDeSerie(x.charge, x.reps, porte); };
      var series = seriesDeTravailDe(c, depart.slug, de, a).filter(function (x) { return (x.charge === null) === (depart.charge === null); });
      if (depart.charge === null) return series.reduce(function (m, x) { return x.reps > (m || depart).reps ? x : m; }, null);
      return series.reduce(function (m, x) {
        if (x.charge < depart.charge) return m;
        var mieux = x.reps >= depart.reps ? x.charge > depart.charge || x.reps > depart.reps : porte !== null && Modele.repsQuiComptent(depart.reps) && vaut(x) > vaut(depart) + 1e-9;
        if (!mieux) return m;
        return !m || vaut(x) > vaut(m) + 1e-9 || (Math.abs(vaut(x) - vaut(m)) <= 1e-9 && (x.charge > m.charge || (x.charge === m.charge && x.reps > m.reps))) ? x : m;
      }, null);
    }
    // LA CLÔTURE d'un contrat : l'arrivée est ce qui a avancé (`meilleurQueLeDepart`) de `contrat.debut` à son dernier jour (depuis l'activation, jamais avant : une série du 3 décembre n'est pas le fruit d'un contrat
    // activé le 10). Rend `null` sans contrat ou si AUCUN mouvement n'a monté ; `an` (le bilan d'une année) : `null` aussi quand le contrat ne finit pas cette année-là ; sinon
    // `{ phrase, mois, debut, fin, mouvements: [{ slug, nom, depart: {…, mesure}, arrivee: {…, mesure} }] }` — les seuls mouvements qui ont monté. `jusqua` :
    // le jour d'aujourd'hui plafonne la fenêtre (rien de futur).
    function clotureDeWinterArc(c, contrat, an, jusqua) {
      var dep = departDeWinterArc(c, contrat);
      if (!dep) return null;
      var fin = finDeWinterArc(contrat.debut);
      if (an && fin.slice(0, 4) !== String(an)) return null;
      if (jusqua && jusqua < fin) fin = jusqua;
      var lignes = [];
      dep.mouvements.forEach(function (l) {
        var arr = meilleurQueLeDepart(c, l, l.des, fin);
        if (!arr) return;
        lignes.push({ slug: l.slug, nom: l.nom, depart: l, arrivee: Object.assign({ mesure: mesureDeLaSerie(arr, l.slug) }, arr) });
      });
      return lignes.length ? { phrase: dep.phrase, mois: dep.mois, debut: dep.debut, fin: fin, mouvements: lignes } : null;
    }
    // CE QUE LA PERSONNE A FAIT EN TOUT de `de` à `a`, pour la fin courte du Winter Arc : `{ kg }` (la charge effective, comme au récap) ou `{ reps }` (`auCorps`). `null` sous trois séances
    // (le chiffre dirait surtout qu'il y en a eu peu), ou quand une série ne peut pas se compter faute de pesée : un total faux ne s'écrit pas.
    function totalDeLaPeriode(c, de, a, auCorps) {
      var L = seancesAvecSeries(c).filter(function (s) { var j = s.debut ? jourDeLaSeance(s.debut) : null; return !!j && j >= de && j <= a && s.series.some(function (x) { return Modele.estTravail(x); }); });
      if (L.length < SEANCES_DU_TOTAL) return null;
      if (auCorps) return { reps: L.reduce(function (n, s) { return n + s.series.reduce(function (r, x) { return r + (Modele.estTravail(x) ? nombreOuNul(x.reps) || 0 : 0); }, 0); }, 0) };
      var vols = L.map(function (s) { return tonnageDeLaSeance(c, s.series, s.debut); }), kg = vols.reduce(function (n, v) { return n + v.kg; }, 0);
      return kg > 0 && !vols.some(function (v) { return v.nonComptees; }) ? { kg: kg } : null;
    }
    var SEANCES_DU_TOTAL = 3;
    // CE QUE LE FILM DU WINTER ARC MONTRE (`annee-film.js`) : la clôture, avec la salle de chaque mouvement. Rien n'a avancé, ou rien à comparer : `court`, une seule série de travail depuis le
    // départ : d'abord un mouvement TENU (la même série qu'au départ), sinon la plus lourde (au poids du corps, la plus longue). `court` dit si elle est
    // tenue, et le total de la période (26/12/2026, specs/deltas/2026-12-26-winter-arc-rien-n-a-monte.md). Aucune série après le départ : il n'y a pas d'arrivée, `null`, pas de film.
    function filmDeWinterArc(c, profil, contrat, jour) {
      if (!contrat || !contrat.debut) return null;
      var an = Number(String(contrat.debut).slice(0, 4)), dernier = finDeWinterArc(contrat.debut), fin = jour && jour < dernier ? jour : dernier, k = clotureDeWinterArc(c, contrat, null, jour), catalogue = c.catalogue() || {}, L = k && k.mouvements, court = null;
      if (!L) {
        var avant = {}; departDeWinterArc(c, contrat).mouvements.forEach(function (d) { avant[d.slug] = d; });
        var tenu = function (x) { var d = avant[x.slug]; return !d.premiere && d.charge === x.arrivee.charge && d.reps === x.arrivee.reps; };
        var une = Object.keys(avant).filter(function (s) { return seriesDeTravailDe(c, s, avant[s].des, fin).length; }).map(function (s) { return { slug: s, nom: catalogue[s].nom, depart: null, arrivee: meilleureSerieDeTravail(c, s, contrat.debut, fin) }; })
          .sort(function (x, y) { return tenu(y) - tenu(x) || (y.arrivee.charge || 0) - (x.arrivee.charge || 0) || y.arrivee.reps - x.arrivee.reps; })[0];
        if (!une) return null;
        court = { tenu: tenu(une), total: totalDeLaPeriode(c, contrat.debut, fin, une.arrivee.charge === null) };
        une.arrivee = Object.assign({ mesure: mesureDeLaSerie(une.arrivee, une.slug) }, une.arrivee); L = [une];
      }
      return { an: an, debut: contrat.debut, fin: fin, jour: jour, phrase: contrat.phrase || '', court: court, mouvements: L.map(function (m) {
        var e = catalogue[m.slug];
        return Object.assign({}, m, { equipement: e.equipement, place: Modele.placeDuGeste(e), salle: salleDeLaScene(c, profil, m.slug, [m.depart && m.depart.charge, m.arrivee.charge], jour),
          disques: racine.THProfil.disquesPresentsDuProfil(profil), barre: racine.THProfil.barreDe(profil) });
      }) };
    }
    // 17/12/2026 — « TON CORPS » (carnet corporel, étape 4) : ce que le carnet sait de l'année, en FAITS, pour l'écran facultatif de « Ton année ».
    // Le poids : la MOYENNE de chaque mois civil de l'année (au plus 12 points ; `jusqua` plafonne, rien de futur), dit seulement s'il y a au
    // moins deux mois. Les mensurations : par zone et par côté mesurés AU MOINS DEUX FOIS dans l'année, la première et la dernière valeur.
    // `{ poids: { mois: [{ mois, kg, nb }], depart, arrivee } | null, mensurations: [{ cle, zone, cote, depart, arrivee, ecart }] }`. Aucun jugement :
    // pas de sens (« gain », « perte »), pas de cible. Une seule fonction, lue par `Annee` ; l'écran n'en calcule rien.
    function corpsDeLAnnee(c, an, jusqua) {
      var debut = String(an) + '-01-01', fin = String(an) + '-12-31';
      if (jusqua && jusqua < fin) fin = jusqua;
      var dans = function (j) { j = String(j || '').slice(0, 10); return j >= debut && j <= fin; };
      var Pd = racine.THPoids, Co = racine.THCorps;
      var parMois = {};
      (Pd ? Pd.normaliser(c.pesees || []) : []).forEach(function (p) {
        var j = Moteur.jourCivil(p.date);
        if (!j || !dans(j)) return;
        (parMois[j.slice(0, 7)] = parMois[j.slice(0, 7)] || []).push(p.poids);
      });
      var mois = Object.keys(parMois).sort().map(function (m) {
        var v = parMois[m];
        return { mois: m, kg: Modele.arrondi(v.reduce(function (a, b) { return a + b; }, 0) / v.length, 1), nb: v.length };
      });
      var poids = mois.length >= 2 ? { mois: mois, depart: mois[0], arrivee: mois[mois.length - 1] } : null;
      var mens = [];
      (Co ? Co.champs() : []).forEach(function (ch) {
        var serie = Co.serieEnPesees(c.mensurations || [], ch.zone, ch.cote).filter(function (l) { return dans(l.date); })
          .sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : String(a.date) > String(b.date) ? 1 : 0; });
        if (serie.length < 2) return;
        var d = serie[0], a = serie[serie.length - 1];
        mens.push({ cle: ch.cle, zone: ch.zone, cote: ch.cote, depart: { valeur: d.poids_kg, date: String(d.date).slice(0, 10) },
          arrivee: { valeur: a.poids_kg, date: String(a.date).slice(0, 10) }, ecart: Modele.arrondi(a.poids_kg - d.poids_kg, 1) });
      });
      return { poids: poids, mensurations: mens };
    }
    // Le choix d'un contrat (Progression › Winter Arc › Activer) : les mouvements proposés, dans l'ordre — les priorités du profil qui sont
    // des exercices du catalogue d'abord, puis couché et soulevé quand ils y sont ; au plus 4 cochés d'office. Puis les exercices faits sur
    // 90 jours, les plus faits d'abord (au plus 12 en tout). Rend `{ propose: [{ slug, nom }], coches: [slug] }`. Aucune série n'est lue pour
    // juger : un mouvement sans série le mois d'avant est simplement omis du départ.
    function choixDeWinterArc(c, priorites, jour) {
      var catalogue = c.catalogue() || {};
      var ok = function (slug) { return winterArcPossible(catalogue[slug]); };
      var coches = [];
      var poser = function (slug) { if (ok(slug) && coches.indexOf(slug) < 0 && coches.length < 4) coches.push(slug); };
      (priorites || []).forEach(poser);
      [Modele.BARRES[1], Modele.BARRES[2]].forEach(poser);
      var J = Moteur.jourCivil(jour), plancher = J ? Moteur.jourCivil(new Date(Date.parse(J + 'T12:00:00') - 90 * 86400000)) : null;
      var frequents = exercicesFrequents(c, function (s) {
        if (!s.debut || s.statut === 'en_cours') return false;
        var j = Moteur.jourCivil(s.debut);
        return !!j && (!plancher || j >= plancher) && (!J || j <= J);
      }).filter(ok);
      var propose = coches.slice();
      frequents.forEach(function (slug) { if (propose.length < 12 && propose.indexOf(slug) < 0) propose.push(slug); });
      return { propose: propose.map(function (slug) { return { slug: slug, nom: catalogue[slug].nom }; }), coches: coches };
    }

    // ── 90 (SOCIAL-V1 « Guilde ») — LES NOMBRES DE MA GUILDE, calculés ici, publiés tels quels (`guilde_scores`) ──
    //
    // LE RECORD QUI COMPTE (décision du 14/10/2026) : une série médaillée par la règle (`recordsDeLaSeance`, 12/12/2026 : plus le journal ;
    // plus de médaille de volume de séance ; `TYPES_DE_LA_GUILDE` reste la liste des types du journal) — jamais `un_rm_estime`. Une
    // série « à fond » compte, c'est un fait. Sa série (celle qui porte la médaille de volume) :
    //   · sans pari de consigne relié par `set_observe` (séance importée, série sans proposition) : elle COMPTE —
    //     sans consigne, il n'y a rien à dépasser ;
    //   · avec un pari relié : le pari de la plus haute révision ; elle compte à la charge proposée ou en dessous
    //     (au centième) ; une proposition sans chiffre (« le cran au-dessus », `fondement.charge` nul) : elle compte
    //     (la règle « suivie » de MOTEUR §12 : toute charge au-dessus du palier) ; une série sans charge : elle compte.
    // Un record se compte par SÉRIE (une médaille par série, comme le fil). `paris` : les paris connus (`predictions`).
    var TYPES_DE_LA_GUILDE = ['charge_a_reps', 'reps_a_charge', 'charge_max', 'cap', 'volume_seance', 'duree_s', 'distance_m',
                              'allure', 'marche', 'denivele_m', 'etages'];
    function recordsSansDepasser(c, paris, de, a) {
      var series = {}, parSerie = {};
      seancesAvecSeries(c).forEach(function (s) { s.series.forEach(function (x) { if (x && x.id) series[x.id] = x; }); });
      (paris || []).forEach(function (p) {
        // 109 (MOTEUR §9.25) — un pari d'objectif n'est pas une proposition de charge : il ne compte pas ici.
        if (!p || !p.set_observe || !p.exercise_slug || p.module === Moteur.MODULE_ESCALIER ||
            p.module === Moteur.MODULE_OBJECTIF || !p.fondement) return;
        var d = parSerie[p.set_observe];
        if (!d || (Number(p.fondement.revision) || 0) > (Number(d.fondement.revision) || 0)) parSerie[p.set_observe] = p;
      });
      // 12/12/2026 — LES MÉDAILLES SE LISENT PAR LA RÈGLE (`recordsDeLaSeance` → `Modele.recordsBattus`), jamais au journal : « on ne modifie
      // jamais les données, on change leur lecture ». Une médaille par série médaillée, le jour de sa séance.
      var vus = {}, out = [];
      seancesAvecSeries(c).forEach(function (se) {
        var j = se.debut ? Moteur.jourDeParis(se.debut) : null;
        if (!j || (de && j < de) || (a && j > a)) return;
        recordsDeLaSeance(c, se).forEach(function (m) {
          var l = { set_id: m.serieId, session_id: se.id, exercise_slug: m.slug };
          if (!l.set_id || vus[l.set_id]) return;
        var pari = parSerie[l.set_id], serie = series[l.set_id];
        var propose = pari && pari.fondement.charge !== null && pari.fondement.charge !== undefined ? Number(pari.fondement.charge) : null;
        var faite = serie && serie.charge_kg !== null && serie.charge_kg !== undefined ? Number(serie.charge_kg) : null;
        if (pari && propose !== null && isFinite(propose) && faite !== null && isFinite(faite) &&
          Math.round(faite * 100) > Math.round(propose * 100)) return;
        vus[l.set_id] = true;
        out.push({ set_id: l.set_id, session_id: l.session_id, exercise_slug: l.exercise_slug, jour: j });
        });
      });
      return out;
    }

    // Mes nombres de la semaine et du mois en cours, la forme de `guilde_scores` (v2_080) :
    //   · `seances` : mes séances de la semaine (lundi → dimanche, heure locale) qui portent une série de musculation
    //     (121, suite du 119 : `Semaine.estSerieDeMusculation` — ni une randonnée, ni un tapis seul) ;
    //   · `prevues` : `profiles.seances_par_semaine` (`declarees`), sinon la médiane de l'historique — `habitudes`, la
    //     fonction du programme déduit, jamais recopiée ; 0 sans rien ;
    //   · `records_semaine` : mes séries médaillées sans dépasser la charge proposée, dans la semaine ;
    //   · `exercices` : les exercices faits dans au moins 2 séances du mois (séries de musculation, 121) ; `exercices_record` :
    //     ceux d'entre eux qui ont au moins un record sans dépasser la charge proposée dans le mois ;
    //   · 120 (D3, décision du 16/10/2026) — `series_semaine` : mes séries de MUSCULATION de la semaine
    //     (`Semaine.estSerieDeMusculation`, la règle du compte des séries de travail, 119 : ni le tapis, ni la
    //     randonnée) ; `series_moyenne` : leur moyenne sur les 4 semaines pleines d'AVANT (lundi → dimanche, heure
    //     locale), au centième. « CE QUI EXISTE » : seulement les semaines depuis celle de ma première série de
    //     musculation — une semaine sans séance après elle compte 0, une semaine d'avant mon premier pas ne compte pas
    //     (elle n'est pas un 0, je n'étais pas là) ; sans aucune semaine d'avant, 0 (je n'ajoute rien à l'objectif).
    //     La guilde additionne (`guilde_semaine`, v2_093) : sa cible est la somme de nos moyennes ;
    //   · 23/12/2026 — UNE SEMAINE ALLÉGÉE SORT DU DÉFI, d'un côté comme de l'autre (sinon la guilde pousse à sauter sa décharge) :
    //     celle en cours publie 0 série et 0 d'objectif, une d'avant n'entre pas dans la moyenne. `allegees` = les périodes que le
    //     moteur tient déjà (`periodesAllegees`, app.js) ; la semaine l'est quand elles en couvrent la plus grande part (4 jours sur
    //     7 : une décharge de 7 jours commencée un jeudi ne compte que pour une seule semaine).
    var SEMAINES_DU_DEFI = 4;
    function scoresDeGuilde(c, paris, declarees, maintenant, allegees) {
      // DAT-3 (23/12/2026) — la semaine et le mois sont ceux de la GUILDE, à l'heure de Paris comme en base ; midi : un jour, sans décalage.
      var m = new Date(Moteur.jourDeParis(maintenant || new Date()) + 'T12:00:00');
      var b = Semaine.bornesSemaine(m);
      var lundi = Moteur.jourCivil(b.lundi), dimanche = Moteur.jourCivil(b.dimanche);
      var premier = Moteur.jourCivil(new Date(m.getFullYear(), m.getMonth(), 1));
      var dernier = Moteur.jourCivil(new Date(m.getFullYear(), m.getMonth() + 1, 0));
      var index = (c.catalogue && c.catalogue()) || {};
      var lundiDe = function (j) { var x = Semaine.bornesSemaine(new Date(j + 'T12:00:00')); return x ? Moteur.jourCivil(x.lundi) : null; };
      var avant = [];
      for (var k = 1; k <= SEMAINES_DU_DEFI; k++) {
        avant.push(Moteur.jourCivil(new Date(b.lundi.getFullYear(), b.lundi.getMonth(), b.lundi.getDate() - 7 * k)));
      }
      var allegee = function (l) { return Moteur.semaineCouverte(allegees, l); };
      var seances = 0, parExo = {}, seriesParSemaine = {}, premierLundi = null;
      seancesAvecSeries(c).forEach(function (s) {
        var j = s.debut ? Moteur.jourDeParis(s.debut) : null;
        if (!j) return;
        // 121 (suite du 119, audit du 16/10/2026) — les séances et les exercices du mois sont ceux de la
        // MUSCULATION, comme les séries : une randonnée, un tapis seul ne font ni une séance de la guilde ni un
        // exercice de sa Progression (`Semaine.estSerieDeMusculation`, une seule règle).
        var muscu = s.series.filter(function (x) { return x && x.exercise_slug && Semaine.estSerieDeMusculation(x, index[x.exercise_slug]); });
        if (!muscu.length) return;
        var l = lundiDe(j);
        if (l && l <= lundi) {
          seriesParSemaine[l] = (seriesParSemaine[l] || 0) + muscu.length;
          if (premierLundi === null || l < premierLundi) premierLundi = l;
        }
        if (j >= lundi && j <= dimanche) seances++;
        if (j >= premier && j <= dernier) {
          muscu.forEach(function (x) { (parExo[x.exercise_slug] = parExo[x.exercise_slug] || {})[s.id] = true; });
        }
      });
      var d = Number(declarees);
      var prevues = Number.isInteger(d) && d >= 1 && d <= 14 ? d : null;
      if (prevues === null) { var h = habitudes(c); prevues = h && h.seances_par_semaine ? Math.min(14, Math.round(h.seances_par_semaine)) : 0; }
      var duMois = recordsSansDepasser(c, paris, premier, dernier);
      var avecRecord = {};
      duMois.forEach(function (r) { avecRecord[r.exercise_slug] = true; });
      var exercices = Object.keys(parExo).filter(function (k) { return Object.keys(parExo[k]).length >= 2; });
      var comptees = avant.filter(function (l) { return premierLundi !== null && l >= premierLundi && !allegee(l); });
      var enAllegee = allegee(lundi);
      var moyenne = comptees.length && !enAllegee
        ? Math.round(comptees.reduce(function (t, l) { return t + (seriesParSemaine[l] || 0); }, 0) / comptees.length * 100) / 100
        : 0;
      return {
        semaine: lundi, seances: seances, prevues: prevues,
        series_semaine: enAllegee ? 0 : (seriesParSemaine[lundi] || 0), series_moyenne: moyenne,
        records_semaine: duMois.filter(function (r) { return r.jour >= lundi && r.jour <= dimanche; }).length +
          (lundi < premier ? recordsSansDepasser(c, paris, lundi, Moteur.jourCivil(new Date(m.getFullYear(), m.getMonth(), 0))).length : 0),
        mois: premier, exercices: exercices.length,
        exercices_record: exercices.filter(function (k) { return avecRecord[k]; }).length
      };
    }

    // Toutes les séances qui portent un exercice (la séance en cours n'y est
    // pas : elle n'est dans le cache qu'une fois terminée).
    var memoParSlug = { cle: null, parSlug: {} };
    function seancesDuSlug(c, slug) {
      var cle = cleDuCorpus(c);
      if (memoParSlug.cle !== cle) memoParSlug = { cle: cle, parSlug: {} };
      if (!memoParSlug.parSlug[slug]) {
        memoParSlug.parSlug[slug] = seancesAvecSeries(c).map(function (s) {
          return { id: s.id, debut: s.debut, series: s.series.filter(function (x) { return x && x.exercise_slug === slug; }) };
        }).filter(function (g) { return g.series.length > 0; });
      }
      return memoParSlug.parSlug[slug];
    }

    // Les séances qui portent cet exercice, de la plus récente à la plus
    // ancienne : `c.seances` est déjà rangée ainsi (invariant de
    // `rangerSeances`, app.js), on ne retrie pas ce qui est trié. La forme que
    // lit le coach (`{ seance, series }`, `app.js` `seancesDeLExercice`).
    function seancesDeLExercice(c, slug) {
      return c.seances.map(function (s) {
        var siennes = c.seriesDe(s.id).filter(function (x) {
          return x && x.exercise_slug === slug;
        });
        return siennes.length ? { seance: s, series: siennes } : null;
      }).filter(Boolean);
    }

    // PR 5a-bis (MOTEUR §9.48 bis, I167) — LE GROUPE DU JOUR que `app.js suiteDe` donne au moteur : la séance en cours et ses séries faites. UNE fabrique, lue par
    // l'app ET par les campagnes (« la campagne appelle la même fabrique que l'app, elle ne la recopie pas »). Il porte le `routine_id` de la séance : la zone
    // d'une séance se lit par sa routine, sinon par la médiane de ses reps (`Moteur.zonesDeLaSeanceDePlan`) — sans lui, 5, 5, 5, 5 sous une routine en
    // Hypertrophie tombait dans Lourd et la suite redonnait la consigne d'HIER. Pas de `neutre` : « J'ai mal » se lit sur les séries (`sets.douleur`).
    function groupeDuJour(seance, series) {
      // 23/12/2026 — son identifiant et ses gestes aussi : sans l'identifiant, la séance du jour n'était jamais « sous consigne » pour la suite (l'annonce disait autre chose que la consigne d'après).
      return { seance: { id: seance.id, debut: seance.debut, routine_id: seance.routine_id || null, gestes: seance.gestes }, series: series };
    }

    // 266 (MOTEUR §9.22 ter) — LES SEMAINES DE SUITE d'un exercice : les semaines civiles (le lundi) où il a une série de travail ; la
    // série COURANTE remonte de la dernière semaine, un trou de 2 semaines au plus (trois semaines sans lui la coupent). Rend
    // `{ semaines, derniere }` (`derniere` : le lundi de la dernière semaine, jour civil) ou `null` : jamais fait, ou sa dernière
    // semaine est à plus de 3 semaines de `jour`. Un fait du calendrier, jamais l'assiduité : la carte « NOUVEAU BLOC » le dit comme un fait (« 8 semaines sur la poulie »), jamais comme un jugement sur la régularité.
    var SEMAINE_MS = 7 * 86400000;
    var TROU_MAX_SEMAINES = 2, ABSENCE_MAX_SEMAINES = 3;
    function semainesDeSuite(c, slug, jour) {
      var vues = {};
      seancesDuSlug(c, slug).forEach(function (g) {
        if (!g.debut || !(g.series || []).some(function (x) { return Modele.estTravail(x); })) return;
        var b = Semaine.bornesSemaine(g.debut);
        if (b) vues[b.lundi.getTime()] = b.lundi;
      });
      var lundis = Object.keys(vues).map(Number).sort(function (x, y) { return y - x; });   // la plus récente d'abord
      if (!lundis.length) return null;
      var bj = Semaine.bornesSemaine(new Date(jour + 'T12:00:00'));
      if (!bj) return null;
      var ecart = function (a, b) { return Math.round((a - b) / SEMAINE_MS); };
      if (ecart(bj.lundi.getTime(), lundis[0]) > ABSENCE_MAX_SEMAINES) return null;
      var premiere = lundis[0];
      for (var i = 1; i < lundis.length; i++) {
        if (ecart(premiere, lundis[i]) - 1 > TROU_MAX_SEMAINES) break;
        premiere = lundis[i];
      }
      return { semaines: ecart(lundis[0], premiere) + 1, derniere: Moteur.jourCivil(new Date(lundis[0])) };
    }

    // 266 (MOTEUR §9.22 ter) — LA DERNIÈRE HAUSSE du record d'un exercice : le jour civil le plus récent d'une ligne de SA table
    // des records (`Modele.recordsDeLExercice(...).table`, le périmètre de la médaille), ou `null`. Jamais un maximum estimé.
    // `jour` : un jour civil, COMPRIS (DAT-1, 23/12/2026) : la table se lit à la FIN de ce jour, sinon le record du soir même n'y est pas.
    function derniereHausseDuRecord(c, slug, jour) {
      var index = c.catalogue() || {};
      var table = Modele.recordsDeLExercice(seancesDuSlug(c, slug), Periode.finDeJournee(jour), Modele.optionsDeRecord(index[slug] || null)).table || [];
      var dernier = null;
      table.forEach(function (ligne) {
        var j = ligne && ligne.date ? jourDeLaSeance(ligne.date) : null;
        if (j && (dernier === null || j > dernier)) dernier = j;
      });
      return dernier;
    }

    // 272 (MOTEUR §2, « le niveau d'entraînement monte seul ») — LES FAITS DU NIVEAU : les débuts de TOUTES les séances terminées
    // (imports compris ; seule la séance `en_cours` ne compte pas) et LES GROS MOUVEMENTS DE LA PERSONNE. 23/12/2026 (Q62) :
    // plus les trois barres seules, mais tout polyarticulaire (`Moteur.estPolyarticulaire`, la définition du moteur), à la
    // barre, à la machine ou au poids du corps, fait dans la fenêtre du plateau (`THProfil.PLATEAU_JOURS`). Pour chacun : le nombre de
    // SÉANCES de la fenêtre où il a été travaillé et le jour de sa dernière hausse (`derniereHausseDuRecord` : la table des records,
    // câblée, jamais recopiée). Un exercice à l'élastique, sans aucun record (le cardio) ou qui n'en fait jamais (la mobilité) n'y est
    // pas : rien n'y dit s'il monte. Des faits ; la décision (`THProfil.niveauCalcule`) est au profil. Rien n'en sort pour l'écran.
    // `remonte` : la dernière séance de la fenêtre fait mieux que la première (plus de charge, ou plus de reps à la même). Après une pause, on retrouve ses
    // charges séance après séance sans battre un record d'avant : ce n'est pas un plateau.
    function seancesTerminees(c) { return (c.seances || []).filter(function (s) { return s && s.id && s.debut && s.statut !== 'en_cours'; }); }
    // 26/12/2026 (delta 2026-12-26-une-activite-n-est-pas-la-seance-du-jour.md) — LES SÉANCES D'ENTRAÎNEMENT : tout, sauf ce qu'on SAIT être autre chose, une séance libre
    // dont aucune série n'est de la force ni une figure (un sport, un cours, une marche, des étirements). Une séance du programme en est toujours une (elle tient sa
    // routine) ; une séance commencée ou dont les séries ne sont pas lues aussi. Lue par « la séance du jour est faite », la semaine du programme et ce qui
    // demande si la personne s'est déjà entraînée.
    function entraine(exo) { return ['force', 'figures'].indexOf(Modele.categorieDActivite(exo)) >= 0; }
    var memoEntrainement = { cle: null, liste: [] };
    function seancesDEntrainement(c) {
      var cat = (typeof c.catalogue === 'function' ? c.catalogue() : null) || {};
      var cle = cleDuCorpus(c) + '|' + idDe(cat);
      if (memoEntrainement.cle !== cle) {
        memoEntrainement = { cle: cle, liste: (c.seances || []).filter(function (s) {
          var series = s && !Modele.routineTenue(s) ? c.seriesDe(s.id) || [] : [];
          return !!s && (!series.length || series.some(function (x) { return !!x && entraine(cat[x.exercise_slug]); }));
        }) };
      }
      return memoEntrainement.liste;
    }
    // 30/12/2026 (delta 2026-12-30-prochaine-seance-le-tour.md) — LES SÉANCES QUI ONT PRIS LEUR PLACE DANS LE TOUR : celles d'entraînement, sauf une séance À PEINE COMMENCÉE :
    // aucun exercice prévu n'est fini, et moins de séries de travail que le premier n'en prévoyait. Elle reste la prochaine. `prevu` (écrit au départ) manque avant le
    // 23/12/2026, les séries peuvent ne pas être lues, « J'ai peu de temps » est un choix : dans le doute, la séance est faite.
    var memoTenues = { cle: null, de: null, liste: [] };
    function aPeineCommencee(c, s) {
      var prevu = Array.isArray(s.prevu) ? s.prevu.filter(function (p) { return p && p.n > 0; }) : [], series = c.seriesDe(s.id) || [];
      if (s.statut === 'en_cours' || !prevu.length || !series.length || (Array.isArray(s.gestes) ? s.gestes : []).some(function (g) { return g && g.geste === 'raccourci'; })) return false;
      var faites = {}, total = 0;
      series.filter(Modele.compteAuVolume).forEach(function (x) { faites[x.exercise_slug] = (faites[x.exercise_slug] || 0) + 1; total++; });
      return total < prevu[0].n && !prevu.some(function (p) { return faites[p.slug] >= p.n; });
    }
    function seancesTenues(c) {
      var de = seancesDEntrainement(c), cle = cleDuCorpus(c);
      if (memoTenues.cle !== cle || memoTenues.de !== de) memoTenues = { cle: cle, de: de, liste: de.filter(function (s) { return !aPeineCommencee(c, s); }) };
      return memoTenues.liste;
    }
    // Les débuts des séances DE MUSCULATION : au moins une série de travail d'un exercice de force ou d'une figure (`Modele.categorieDActivite`). Un an de vélo
    // ne referme pas une coupure (`Moteur.coupureDuRetour`, `Moteur.sansHistorique`).
    // Mémorisée par état du cache : la prudence de chaque consigne la lit (`Profil.prudenceDuProfil`, l'arrêt auquel répond un « Oui » à la reprise).
    var memoDebuts = { cle: null, liste: [] };
    function debutsDesSeances(c) {
      var cat = (typeof c.catalogue === 'function' ? c.catalogue() : null) || {};
      var cle = cleDuCorpus(c) + '|' + idDe(cat);
      if (memoDebuts.cle !== cle) {
        memoDebuts = { cle: cle, liste: seancesTerminees(c).filter(function (s) {
          return (c.seriesDe(s.id) || []).some(function (x) {
            return x && Modele.estTravail(x) && entraine(cat[x.exercise_slug]);
          });
        }).map(function (s) { return s.debut; }) };
      }
      return memoDebuts.liste;
    }
    // 23/12/2026 (delta « la reprise dès quatre semaines ») — LES EXERCICES OÙ LA PERSONNE A UNE CHARGE : au moins une série de travail faite avec des kilos qu'une dose de
    // reprise sait baisser (une charge ou un lest ; ni une aide, ni un élastique, ni le seul poids du corps : le moteur n'y applique aucune part).
    // 24/12/2026 (relecture, REP-2 et REP-4) — parmi ceux que la personne va REFAIRE : ceux de son programme (`slugs`) ; sans programme, ceux qu'elle pratiquait encore à
    // l'arrêt (faits dans les `Moteur.JOURS_DU_RETOUR` jours jusqu'à `avant`, le dernier jour d'avant la coupure). Tout l'historique faisait compter un exercice abandonné
    // depuis longtemps. Ce n'est que la liste des candidats : la carte « On repart en douceur ? » demande ensuite au coach lesquels il dosera (`app.js`, `chargesADoser`).
    function exercicesACharge(c, slugs, avant) {
      var cat = (typeof c.catalogue === 'function' ? c.catalogue() : null) || {}, voulus = {}, vus = {}, out = [];
      (slugs || []).forEach(function (s) { if (s) voulus[s] = true; });
      var libres = !Object.keys(voulus).length, fin = /^\d{4}-\d{2}-\d{2}$/.test(String(avant)) ? new Date(avant + 'T12:00:00') : null;
      seancesTerminees(c).forEach(function (s) {
        var jours = libres && fin ? Modele.joursEntre(new Date(s.debut), fin) : null;
        if (libres && (jours === null || isNaN(jours) || jours < 0 || jours > Moteur.JOURS_DU_RETOUR)) return;
        (c.seriesDe(s.id) || []).forEach(function (x) {
          var slug = x ? x.exercise_slug : null, exo = slug ? cat[slug] : null;
          if (!exo || vus[slug] || (!libres && !voulus[slug])) return;
          if (!(Modele.estTravail(x) && Number(x.charge_kg) > 0 && Modele.natureDeCharge(exo) !== 'aide' && !Modele.estALElastique(exo))) return;
          vus[slug] = true;
          out.push(slug);
        });
      });
      return out;
    }
    function faitsDuNiveau(c, jour) {
      var J = Moteur.jourCivil(jour);
      var seances = seancesTerminees(c).map(function (s) { return s.debut; });
      var cat = typeof c.catalogue === 'function' ? c.catalogue() : null;
      if (!J || !cat) return { seances: seances, mouvements: [] };
      var faitMieux = function (a, b) { return a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps); };
      var fenetre = racine.THProfil.PLATEAU_JOURS;
      var tJ = Date.parse(J + 'T12:00:00');
      var plancher = Moteur.jourCivil(new Date(tJ - fenetre * 86400000));
      var fois = {};
      (c.seances || []).forEach(function (s) {
        if (!s || !s.debut || s.statut === 'en_cours') return;
        var d = Date.parse(s.debut);
        // Un premier tri à l'instant, large de 2 jours (le jour civil se lit ensuite) : `jourDeLaSeance` coûte plus cher.
        if (isNaN(d) || d < tJ - (fenetre + 2) * 86400000 || d > tJ + 2 * 86400000) return;
        var jr = jourDeLaSeance(s.debut);
        if (!jr || jr < plancher || jr > J) return;
        var ici = {};   // la meilleure série de travail de la séance, par exercice : la charge, puis les reps à cette charge
        (c.seriesDe(s.id) || []).forEach(function (x) {
          if (!x || !x.exercise_slug || !Modele.estTravail(x) || Modele.estAutreMachine(x)) return;
          var e = { t: d, kg: Number(x.charge_kg) || 0, reps: Number(x.reps) || 0 };
          if (!ici[x.exercise_slug] || faitMieux(e, ici[x.exercise_slug])) ici[x.exercise_slug] = e;
        });
        Object.keys(ici).forEach(function (slug) {
          var m = fois[slug] || (fois[slug] = { seances: 0, premiere: ici[slug], derniere: ici[slug] });
          m.seances++;
          if (ici[slug].t < m.premiere.t) m.premiere = ici[slug];
          if (ici[slug].t > m.derniere.t) m.derniere = ici[slug];
        });
      });
      var mouvements = [];
      Object.keys(fois).forEach(function (slug) {
        var f = cat[slug];
        if (!f || Modele.estALElastique(f) || Modele.optionsDeRecord(f).sansRecord || !Moteur.estPolyarticulaire({ prim: f.muscles_primaires || [],
          sec: f.muscles_secondaires || [], stab: f.muscles_stabilisateurs || [] })) return;
        var h = derniereHausseDuRecord(c, slug, J);
        if (h) mouvements.push({ slug: slug, seances: fois[slug].seances, jourDuRecord: h, remonte: faitMieux(fois[slug].derniere, fois[slug].premiere) });
      });
      return { seances: seances, mouvements: mouvements };
    }

    // 23/12/2026 (MOTEUR §9.35) — 0 REP AU POIDS DU CORPS : la dernière séance de l'exercice (mesure en reps, sans aide) a toutes ses séries
    // (hors chauffes) à 0 rep. Rend `{ zeros: [jours] }` (les séances à 0), sinon `null`. Un fait : la décision (la marche d'en dessous) est
    // celle du plan. La séance en cours n'y est pas (le cache). Peu importe d'où la personne vient : un 0 rep suffit.
    function essaiAZero(c, slug, index) {
      var x = index && slug ? index[slug] : null;
      if (!x || x.mesure !== 'reps' || x.charge === 'assistance') return null;
      var g = seancesDeLExercice(c, slug).slice().sort(function (a, b) { return String(a.seance.debut).localeCompare(String(b.seance.debut)); });
      // « toutes ses séries à 0 rep » est UNE notion, `THModele.seanceAZero` (une rep vide n'est pas un zéro).
      var zero = function (s) { return Modele.seanceAZero(s.series) !== null; };
      if (!g.length || !zero(g[g.length - 1])) return null;
      // `encore` : les séances à 0 d'affilée jusqu'à la dernière ; `jamais` : pas une rep dans tout l'historique.
      var encore = 0;
      for (var i = g.length - 1; i >= 0 && zero(g[i]); i--) encore++;
      return { zeros: g.filter(zero).map(function (s) { return Moteur.jourCivil(s.seance.debut); }), encore: encore, jamais: encore === g.length };
    }
    // 23/12/2026 — LE DÉPART QUITTÉ POUR UNE VERSION PLUS FACILE : `slug` a pris, sur un « Oui » de fin de séance (`marche_routine`), la place d'un exercice qui est
    // toujours à 0 rep. Rend `{ depart, le }` (sa dernière séance) ou `null` : une rep passée depuis, ou un remplacement vers plus dur, ne dit rien.
    function departAZero(c, slug, index) {
      var g = null, quand = '';
      (c.seances || []).forEach(function (se) {
        (Array.isArray(se && se.gestes) ? se.gestes : []).forEach(function (x) {
          if (x && x.geste === 'marche_routine' && x.vers === slug && x.slug && String(se.debut) >= quand) { g = x.slug; quand = String(se.debut); }
        });
      });
      var z = g ? essaiAZero(c, g, index) : null;
      return z ? { depart: g, le: z.zeros.sort().pop() } : null;
    }

    // 29/12/2026 (la barre trop lourde) — LES GESTES DE LA BARRE, dans l'ordre des séances (`encore` : la séance en cours, pas encore dans l'historique).
    function gestesDeLaBarre(c, encore) {
      var liste = (c.seances || []).concat(encore ? [encore] : []).filter(function (se) { return se && se.debut; });
      if (encore) liste = liste.filter(function (se) { return se === encore || se.id !== encore.id; });
      return liste.reduce(function (l, se) {
        (Array.isArray(se.gestes) ? se.gestes : []).forEach(function (g) { if (g && g.vers && /^barre_/.test(g.geste)) l.push({ g: g, le: se.debut }); });
        return l;
      }, []).sort(function (a, b) { return String(a.le).localeCompare(String(b.le)); });
    }
    // La barre dont l'exercice `slug` (aux haltères) tient la place dans la routine : `{ barre, routines, refuseLe, avant }` ou `null`. `avant` : la plus lourde charge de `slug` faite avant la dernière séance à la barre.
    function barreEnAttente(c, slug) {
      var r = null;
      gestesDeLaBarre(c).forEach(function (x) {
        if (x.g.geste === 'barre_routine' && x.g.vers === slug) r = { barre: x.g.slug, routines: x.g.routines || [], refuseLe: null, avant: null };
        else if (r && x.g.geste === 'barre_aujourdhui' && x.g.vers === slug && x.g.slug === r.barre) r = null;
        else if (r && x.g.slug === slug && x.g.geste === 'barre_revenue') r = null;
        else if (r && x.g.slug === slug && x.g.geste === 'barre_refusee') r.refuseLe = x.le;
      });
      if (!r) return null;
      var date = function (g) { return String(g.seance.debut); };
      var derniere = seancesDeLExercice(c, r.barre).map(date).sort().pop() || '';
      seancesDeLExercice(c, slug).forEach(function (g) {
        if (!(date(g) < derniere)) return;
        (g.series || []).forEach(function (s) { var kg = Number(s && s.charge_kg); if (s && Modele.estTravail(s) && Number(s.reps) > 0 && kg > 0 && (r.avant === null || kg > r.avant)) r.avant = kg; });
      });
      return r;
    }
    // « Repasser à la barre » : elle n'a pas encore été refaite depuis. Ce qu'elle avait donné avant ne dit plus rien.
    function barreRevenue(c, slug, encore) {
      var le = gestesDeLaBarre(c, encore).filter(function (x) { return x.g.geste === 'barre_revenue' && x.g.vers === slug; }).map(function (x) { return String(x.le); }).pop();
      return !!le && !seancesDeLExercice(c, slug).some(function (g) { return String(g.seance.debut) >= le && !(encore && g.seance.id === encore.id); });
    }
    // Les barres que des haltères remplacent dans la routine : « Refaire mon programme » ne les ramène pas parce qu'elles ont été essayées.
    function sansLesBarresQuittees(c, exercices) {
      var vers = {}, garde = Object.assign({}, exercices);   // une copie : la liste reçue peut être gardée en mémoire
      gestesDeLaBarre(c).forEach(function (x) { if (x.g.geste === 'barre_routine') vers[x.g.vers] = true; });
      Object.keys(vers).forEach(function (s) { var b = barreEnAttente(c, s); if (b) delete garde[b.barre]; });
      return garde;
    }

    // 26/12/2026 — LA VERSION PLUS DURE GARDÉE : `slug` a pris dans une routine la place d'une version plus facile de la même échelle, ou de l'exercice sans lest.
    // Rend `{ depart, le, refuseLe }` (`refuseLe` : le dernier « Juste aujourd'hui » à la question du retour) ou `null`.
    function versionGardee(c, slug, index) {
      var g = null, refus = null;
      (c.seances || []).forEach(function (se) {
        (Array.isArray(se && se.gestes) ? se.gestes : []).forEach(function (x) {
          if (!x) return;
          if (x.geste === 'marche_routine' && x.vers === slug && (!g || String(se.debut) >= g.le)) g = { depart: x.slug, le: String(se.debut) };
          if (x.geste === 'marche_gardee' && x.slug === slug && (!refus || String(se.debut) >= refus)) refus = String(se.debut);
        });
      });
      if (!g || !Modele.versionPlusDure(index, g.depart, slug)) return null;
      return { depart: g.depart, le: g.le, refuseLe: refus };
    }

    // 206 — LES POINTS D'UN EXERCICE, pour sa courbe : un point par séance, du plus ancien au plus récent.
    //   · charge_reps → le MAX ESTIMÉ de la meilleure série de travail de la séance, jugée par `Modele.eligibilite1RM` — la MÊME
    //     éligibilité que la fiche (« Un seul max », MOTEUR §9.51, I170) : 3 à 10 reps = Epley (`projection`), 1 ou 2 reps = la
    //     charge nue (`plancher`, « au moins ») ; une série notée par nom, sans charge, au poids du corps, lestée ou assistée n'y est
    //     pas (un exercice lesté ou assisté n'a AUCUN point : il quitte aussi « Tes exercices » de Progression) ;
    //   · reps (poids du corps) → les meilleures reps ; temps / distance_temps → les meilleures secondes ;
    //   · `record` : la séance a battu un record de cet exercice (`recordsCalcules`, la médaille de la séance) ;
    //   · `charge`, `reps` : la meilleure série elle-même (la bulle la dit) ; `mode` : `plancher` | `projection` (charge seulement) ;
    //   · `gris` : le point est d'AVANT la fenêtre de la fiche (`Moteur.plancherDuMateriel(matériel, maintenant)`, ancrée sur
    //     AUJOURD'HUI, jamais sur la dernière séance) — un matériel de salle seulement ; une barre n'en a jamais. La courbe
    //     le montre creux, hors de sa tendance, de son dernier chiffre et de son écart (I175).
    // Rend `{ mesure: 'charge' | 'reps' | 'temps' | null, points, mesures, plancher }` : `plancher` est l'instant de la fenêtre
    // (`null` : tout l'historique) ; `mesures` : le max MESURÉ par une semaine de mesure encore valable (`o.mesures`, ce que le profil
    // a rangé), à part des points — jamais un point Epley (I177). Un fait : rien n'est lissé, formaté ni projeté ici.
    var memoPoints = { cle: null, parSlug: {} };
    function pointsDeLExercice(c, slug, maintenant, o) {
      var ref = maintenant instanceof Date && !isNaN(maintenant.getTime()) ? maintenant : new Date();
      var cle = cleDuCorpus(c) + '|' + Periode.jourISO(ref);
      if (memoPoints.cle !== cle) memoPoints = { cle: cle, parSlug: {} };
      var memo = memoPoints.parSlug[slug];
      if (!memo) {
        var exo = c.catalogue()[slug] || null;
        var m = exo ? exo.mesure : null;
        var genre = m === 'charge_reps' ? 'charge' : m === 'reps' ? 'reps' : (m === 'temps' || m === 'distance_temps') ? 'temps' : null;
        var plancher = genre === 'charge' ? Moteur.plancherDuMateriel(exo.equipement, ref) : null;
        var avecSeries = null;
        var points = [];
        if (genre) {
          seancesDeLExercice(c, slug).forEach(function (g) {
            var meilleur = null;
            g.series.forEach(function (x) {
              if (!x || !Modele.estTravail(x) || Modele.estAutreMachine(x)) return;
              var rp = Number(x.reps), du = Number(x.duree_s);
              var v = null, mode = null, ch = null;
              if (genre === 'charge') {
                var q = Modele.eligibilite1RM(x, exo);
                if (q.mode === null) return;
                v = q.valeur; mode = q.mode; ch = q.charge;
              } else {
                if (x.elastique) return;
                if (genre === 'reps') {
                  if (!(rp > 0)) return;
                  v = rp;
                } else {
                  if (!(du > 0)) return;
                  v = du;
                }
              }
              // À égalité, la projection l'emporte sur le plancher (le libellé d'avant, §9.51.3) ; entre deux séries égales, la première.
              if (meilleur === null || v > meilleur.valeur + 1e-6 ||
                  (Math.abs(v - meilleur.valeur) <= 1e-6 && meilleur.mode === 'plancher' && mode === 'projection')) {
                meilleur = { valeur: v, charge: genre === 'charge' ? ch : null, reps: rp > 0 ? rp : null, mode: mode };
              }
            });
            if (meilleur === null) return;
            if (avecSeries === null) {
              avecSeries = {};
              seancesAvecSeries(c).forEach(function (s) { avecSeries[s.id] = s; });
            }
            var se = avecSeries[g.seance.id];
            var tDebut = new Date(g.seance.debut).getTime();
            // 216 — `record` se lit À LA DEMANDE (le calcul d'une séance, une fois, mémoïsé sur le point) : l'onglet Progression
            // n'en lit qu'un par exercice (le dernier point), la page d'exercice les lit tous.
            var pt = { seance: g.seance.id, debut: g.seance.debut, valeur: meilleur.valeur, charge: meilleur.charge, reps: meilleur.reps };
            if (genre === 'charge') {
              pt.mode = meilleur.mode;
              pt.gris = plancher !== null && !isNaN(tDebut) && tDebut < plancher;
            }
            (function (pt, se) {
              Object.defineProperty(pt, 'record', { enumerable: true, configurable: true, get: function () {
                var r = !!se && recordsCalcules(c, se, slug).length > 0;
                Object.defineProperty(pt, 'record', { enumerable: true, configurable: true, writable: true, value: r });
                return r;
              } });
            })(pt, se);
            points.push(pt);
          });
          points.reverse();
        }
        memo = memoPoints.parSlug[slug] = { mesure: genre, points: points, mesures: [], plancher: plancher };
      }
      // 193-4 / §9.51.6.7 — le max mesuré encore valable (90 jours) : un point À PART, jamais dans `points`.
      if (memo.mesure === 'charge' && memo.points.length && o && Array.isArray(o.mesures) && o.mesures.length) {
        var mv = Moteur.testMesureValable(o.mesures, ref);
        if (mv) {
          return { mesure: memo.mesure, points: memo.points, plancher: memo.plancher,
                   mesures: [{ valeur: Number(mv.valeur), charge: Number(mv.charge), reps: Number(mv.reps), debut: mv.date, mesure: true }] };
        }
      }
      return memo;
    }

    // BILANS-V2 §1.1 — LE TRI DES EXERCICES FRÉQUENTS, extrait pour être partagé : les slugs des exercices qui ont au moins une série
    // de travail dans les séances que `dedans(séance)` retient, du plus fait (le nombre de séances qui les portent) au moins fait ; à
    // égalité, le plus récent (le rang de la séance dans le corpus). « Tes exercices » (Progression, fenêtre glissante) et l'ordre de
    // la période (`ordreDeLaPeriode`) le lisent TOUS DEUX : aucun changement de résultat pour Progression.
    function exercicesFrequents(c, dedans) {
      var compte = {};
      (c.seances || []).forEach(function (s, rang) {
        if (!s || !dedans(s)) return;
        var vus = {};
        c.seriesDe(s.id).forEach(function (x) {
          if (!x || !x.exercise_slug || !Modele.estTravail(x) || vus[x.exercise_slug]) return;
          vus[x.exercise_slug] = true;
          var k = compte[x.exercise_slug] || (compte[x.exercise_slug] = { slug: x.exercise_slug, n: 0, rang: rang });
          k.n++;
          if (rang < k.rang) k.rang = rang;
        });
      });
      return Object.keys(compte).map(function (k) { return compte[k]; })
        .sort(function (a, b) { return b.n - a.n || a.rang - b.rang; })
        .map(function (k) { return k.slug; });
    }

    // 206/220 — « TES EXERCICES » de Progression : au plus `combien` (4) exercices, des SLUGS, jamais un calcul d'écran.
    //   (a) seulement les exercices mesurés en charge × reps (le catalogue : `mesure === 'charge_reps'`) — jamais le cardio, le temps
    //       ni le poids du corps seul ; et qui ont au moins 2 points dans la fenêtre (`o.fenetre(points)`, les 6 mois de la courbe)
    //       — le filtre passe AVANT la coupe, pour que la liste se remplisse ;
    //   (b) d'abord les mouvements prioritaires du profil (`o.priorites`, les clés de `Profil.prioritesDe` qui sont des exercices),
    //       puis les exercices À LA BARRE les plus faits sur `semaines` semaines (le nombre de séances qui les portent ; à égalité,
    //       le plus récent), jusqu'à `combien - 1` lignes ;
    //   (c) la dernière ligne : « ce qui a le plus progressé » (`o.avance`, les slugs de `THBilans…avance`, du plus avancé au
    //       moins avancé) s'il n'est pas déjà dans la liste ; sinon (ou à défaut) le suivant des plus faits (barre d'abord, puis
    //       le reste en charge × reps) — quatre lignes dès que l'historique le permet.
    function exercicesDeProgression(c, maintenant, o) {
      o = o || {};
      var semaines = o.semaines || 8, combien = o.combien || 4;
      var t0 = new Date(maintenant.getTime() - semaines * 7 * 86400000).getTime();
      var catalogue = c.catalogue() || {};
      var frequentsDeLaFenetre = exercicesFrequents(c, function (s) {
        var t = s.debut ? new Date(s.debut).getTime() : NaN;
        return !(isNaN(t) || t < t0 || t > maintenant.getTime());
      });
      var admis = {};
      function admissible(slug) {
        if (admis[slug] !== undefined) return admis[slug];
        var exo = catalogue[slug];
        var ok = !!exo && exo.mesure === 'charge_reps';
        if (ok) {
          var pts = pointsDeLExercice(c, slug, maintenant).points;
          ok = (o.fenetre ? o.fenetre(pts) : pts).length >= 2;
        }
        return (admis[slug] = ok);
      }
      // Paresseux : `admissible` lit les points d'un exercice (un balayage des séances) ; on ne le demande que pour les
      // candidats qu'on est sur le point de poser, jamais pour les cent exercices d'une séance.
      var frequents = frequentsDeLaFenetre.filter(function (s) { return !!catalogue[s] && catalogue[s].mesure === 'charge_reps'; });
      var barres = frequents.filter(function (s) { return catalogue[s].equipement === 'barre'; });
      var autres = frequents.filter(function (s) { return catalogue[s].equipement !== 'barre'; });
      var sortie = [];
      function poser(slug, limite) {
        if (sortie.length >= (limite || combien) || sortie.indexOf(slug) >= 0 || !admissible(slug)) return false;
        sortie.push(slug);
        return true;
      }
      (o.priorites || []).forEach(function (s) { poser(s, combien - 1); });
      barres.forEach(function (s) { poser(s, combien - 1); });
      (o.avance || []).some(function (s) { return poser(s); });
      barres.concat(autres).forEach(function (s) { poser(s); });
      return sortie;
    }

    // 220 — « CE QUI A LE PLUS PROGRESSÉ » sur les `mois` derniers mois : la notion de « Ton année » (`THBilans…avance` : à reps
    // égales, la fenêtre d'avant contre celle d'après), lue sur une période glissante ; les slugs, du plus au moins avancé.
    var memoAvance = { cle: null, catalogue: null, slugs: [] };
    function ceQuiAProgresse(c, maintenant, mois, autres) {
      var periode = racine.THBilans.periodeDesDerniersMois(mois, Moteur.jourCivil(maintenant));
      if (!periode) return [];
      var memo = memoAvance;
      var cle = cleDuCorpus(c) + '|' + periode.cle;
      if (memo.cle !== cle || memo.catalogue !== c.catalogue()) {
        memoAvance = memo = { cle: cle, catalogue: c.catalogue(),
                              slugs: racine.THBilans.ceQuiAvance(entreeDuBilan(c, periode, maintenant, autres)) };
      }
      return memo.slugs;
    }

    // BILANS-V2 §1.1 — L'ORDRE DES EXERCICES D'UNE PÉRIODE (« Ton année », écrans `avance` et `charge`) : les slugs, SANS coupe, sur les
    // séances terminées de [`periode.debut`, `periode.fin`] (pas la fenêtre glissante de Progression, pas de seuil de points : le seuil de
    // séries est celui de chaque écran). Dans l'ordre : les priorités du profil (`priorites`, ce qui est au catalogue) → les exercices
    // à la barre les plus faits → les autres exercices en charge × reps les plus faits → les exercices mesurés en reps sans charge
    // ajoutée ni assistance (le poids du corps). Même tri que « Tes exercices » (`exercicesFrequents`). Un fait : rien n'est jugé ici.
    function ordreDeLaPeriode(c, periode, priorites) {
      var catalogue = c.catalogue() || {};
      var frequents = exercicesFrequents(c, function (s) {
        if (!s.debut || s.statut === 'en_cours') return false;
        var jour = Moteur.jourCivil(s.debut);
        return !!jour && jour >= periode.debut && jour <= periode.fin;
      }).filter(function (slug) { return !!catalogue[slug]; });
      var sortie = [];
      function poser(slug) { if (catalogue[slug] && sortie.indexOf(slug) < 0) sortie.push(slug); }
      (priorites || []).forEach(poser);
      var chargees = frequents.filter(function (slug) { return catalogue[slug].mesure === 'charge_reps'; });
      chargees.filter(function (slug) { return catalogue[slug].equipement === 'barre'; }).forEach(poser);
      chargees.filter(function (slug) { return catalogue[slug].equipement !== 'barre'; }).forEach(poser);
      frequents.filter(function (slug) {
        var exo = catalogue[slug];
        return exo.mesure === 'reps' && exo.charge !== 'ajoutee' && exo.charge !== 'assistance';
      }).forEach(poser);
      return sortie;
    }

    // 149 (MOTEUR §9.17 ter) — LES TENUES MAX D'UNE FIGURE : pour chaque séance faite qui porte l'exercice, sa meilleure
    // tenue de TRAVAIL (la plus longue `duree_s` d'une série de travail) — « le max de la dernière fois » du coach et la
    // matière de la carte « marche suivante » en secondes. Rend `[{ seance, debut, max }]`, de la plus ancienne à la plus
    // récente ; une séance sans tenue de travail chiffrée n'y est pas. La séance en cours n'y est pas (le cache ne la
    // porte qu'une fois terminée). Un fait : rien n'est formaté ni jugé ici.
    // 23/12/2026 (reprise d'une figure) — une séance de REPRISE (`Seance.repriseDeFigure` : la figure gardée sans max, ou la marche d'en dessous à sa place, plafonnée à
    // son seuil) n'est pas « la dernière fois » et ne compte pas pour la carte de la marche suivante : elle n'a pas cherché un max. Ses tenues restent des faits ailleurs.
    function tenueLaPlusLongue(g) {
      var max = null;
      g.series.forEach(function (x) {
        if (!x || !Modele.estTravail(x)) return;
        var d = Number(x.duree_s);
        if (x.duree_s !== null && x.duree_s !== undefined && isFinite(d) && d > 0 && (max === null || d > max)) max = d;
      });
      return max;
    }
    // 24/12/2026 (la tenue max espacée) — une séance SANS tenue max (`Seance.choixDeLaTenueMax`) n'est pas un max non plus, SAUF si la personne y a tenu plus longtemps que
    // son dernier max : c'est alors son max, un fait. La liste se lit donc de la plus ancienne à la plus récente.
    function tenuesDeLExercice(c, slug) {
      var out = [];
      seancesDeLExercice(c, slug).slice().reverse().forEach(function (g) {
        if (Seance.repriseDeFigure(g.seance, slug)) return;
        var max = tenueLaPlusLongue(g);
        if (max === null) return;
        if (Seance.choixDeLaTenueMax(g.seance, slug) === 'sans' && out.length && max <= out[out.length - 1].max) return;
        out.push({ seance: g.seance.id, debut: g.seance.debut, max: max });
      });
      return out;
    }
    // 26/12/2026 — LES TENUES D'UN EXERCICE EN SECONDES, série par série : `[{ debut, durees }]`, la séance la plus récente en dernier ; `sauf` : la séance à l'écran.
    function tenuesParSeance(c, slug, sauf) {
      return seancesDeLExercice(c, slug).filter(function (g) { return g.seance.id !== sauf; }).map(function (g) {
        return { debut: g.seance.debut, durees: g.series.filter(function (x) { return Modele.estTravail(x) && Number(x.duree_s) > 0; }).map(function (x) { return Number(x.duree_s); }) };
      }).filter(function (p) { return p.durees.length; }).sort(function (a, b) { return String(a.debut).localeCompare(String(b.debut)); });
    }
    // LES FAITS DE LA REPRISE D'UNE FIGURE, depuis le jour de la réponse à la carte (`depuis`, jour civil ; `Moteur.repriseDeLaFigure` les lit) :
    //   · `revenue` : la figure a été tenue depuis (sa séance de retour, ou la personne l'a reprise d'elle-même) ;
    //   · `places` : la tenue la plus longue de chaque séance où la marche d'en dessous a tenu sa place (`reprise_figure`, `de`), la plus récente en dernier.
    // `sauf` : l'identifiant de la séance à l'écran (une séance rouverte en Modification est déjà dans le corpus : elle ne se lit pas elle-même).
    function repriseDeLaFigure(c, slug, depuis, sauf) {
      var de = typeof depuis === 'string' ? depuis : null, revenue = false, places = [];
      if (de === null) return { revenue: false, places: [] };
      var depuisLe = function (g) { var j = Moteur.jourCivil(g.seance.debut); return g.seance.id !== sauf && !!j && j >= de; };
      seancesDeLExercice(c, slug).forEach(function (g) { if (depuisLe(g) && tenueLaPlusLongue(g) !== null) revenue = true; });
      c.seances.forEach(function (s) {
        Seance.figuresRemplaceesPourLaReprise(s).forEach(function (f) {
          if (f.de !== slug) return;
          var g = { seance: s, series: c.seriesDe(s.id).filter(function (q) { return q && q.exercise_slug === f.slug; }) };
          var max = depuisLe(g) ? tenueLaPlusLongue(g) : null;
          if (max !== null) places.push({ debut: s.debut, max: max });
        });
      });
      places.sort(function (a, b) { return String(a.debut).localeCompare(String(b.debut)); });
      return { revenue: revenue, places: places.map(function (p) { return p.max; }) };
    }
    // LES FIGURES QUE LA PERSONNE A À REPRENDRE : parmi `slugs` (les exercices de son programme), celles d'une échelle de figures qui se reprend (`Modele.figureQuiSeReprend` :
    // jamais la souplesse) et qu'elle a déjà tenues. `[{ slug, nom, dernier, dessous: { slug, nom, seuil } | null }]`, dans l'ordre de `slugs`. La carte de l'accueil les nomme.
    // `depuis` (jour civil : le dernier jour d'avant la coupure, `coupureDuRetour().avant`) : une figure DÉJÀ TENUE depuis n'est plus à reprendre (la personne a commencé
    // sa séance sans répondre à la carte : la carte ne lui propose pas « ta première séance » pour une figure qu'elle a déjà refaite).
    function figuresAReprendre(c, slugs, depuis) {
      var cat = (typeof c.catalogue === 'function' ? c.catalogue() : null) || {}, vus = {}, out = [];
      var de = typeof depuis === 'string' ? depuis : null;
      (slugs || []).forEach(function (slug) {
        if (!slug || vus[slug] || !cat[slug] || !Modele.figureQuiSeReprend(cat, slug)) return;
        vus[slug] = true;
        var tenues = tenuesDeLExercice(c, slug);
        if (!tenues.length) return;
        if (de !== null && seancesDeLExercice(c, slug).some(function (g) { var j = Moteur.jourCivil(g.seance.debut); return !!j && j > de && tenueLaPlusLongue(g) !== null; })) return;
        var d = Modele.marcheDEnDessous(cat, slug);
        out.push({ slug: slug, nom: Modele.nomParle(cat[slug].nom || slug), dernier: tenues[tenues.length - 1].max,
                   dessous: d ? { slug: d.slug, nom: Modele.nomParle(d.nom || d.slug), seuil: Modele.seuilDeLaMarche(d) } : null });
      });
      return out;
    }

    // ── 242 — LA NOTE DE LA DERNIÈRE FOIS (ECRAN-SAISIE, maquette-note-derniere-fois-v1) ──────────────────────────────────────────────
    //
    // Un fait, jamais une décision du coach : `planDeSeance` n'en tire rien. Les mots de la personne ne sont jamais réécrits (le texte rendu est
    // celui de la série, seulement rogné aux bords).
    //   · `noteDeLaDerniereFois(c, slug, consigne)` (`consigne` : un texte ou une liste de textes ; `sauf` : la séance ouverte, qui n'est jamais « la dernière fois ») : la dernière note écrite sur cet exercice lors de la dernière séance TERMINÉE où il a été
    //     fait (au moins une série de travail), Hevy compris. Une note sur une série, ou la note d'exercice (l'app la projette sur chaque série :
    //     `Seance.noteDeSerie`). Plusieurs notes dans la séance : la dernière (par rang). EXCLUE : une note identique, espaces normalisés, à la
    //     consigne de la routine de cet exercice (`routine_exercises.note`, projetée elle aussi sur les séries) — ce n'est pas ce que la
    //     personne a écrit. Rend `{ texte, serieId, jour }` ou `null`. Une séance sans note ne remonte pas plus loin : c'est la dernière FOIS.
    //   · `noteDeLExercice(fait, notes, slug)` : ce que l'écran montre, depuis ce fait et `profiles.notes_exercices` — la note épinglée (modifiée
    //     par la personne) prime, sans date ; sinon la note de la dernière fois, sauf si « Ne plus afficher » désigne la série qui la porte.
    //     Rend `{ mode: 'epinglee' | 'derniere', texte, jour, serieId }` ou `null`.
    function espacesNormalises(t) { return String(t === null || t === undefined ? '' : t).replace(/\s+/g, ' ').trim(); }
    // 250 — LA RÈGLE « UNE NOTE IDENTIQUE À LA CONSIGNE DE LA ROUTINE N'EST PAS UNE NOTE », UNE SEULE FOIS : la note de la dernière fois
    // (242) et la lecture des notes par l'IA (L9, `notes-ia.js`) la lisent toutes deux. `consigne` : un texte ou une liste de textes (les
    // consignes de la routine pour cet exercice). Un texte vide, ou égal (espaces normalisés) à une consigne, n'est pas une note.
    function estUneNote(texte, consigne) {
      var t = espacesNormalises(texte);
      if (t === '') return false;
      var consignes = (Array.isArray(consigne) ? consigne : [consigne]).map(espacesNormalises).filter(function (c) { return c !== ''; });
      return consignes.indexOf(t) < 0;
    }
    var memoNotes = { cle: null, parClef: {} };
    function noteDeLaDerniereFois(c, slug, consigne, sauf) {
      if (!slug) return null;
      var cle = cleDuCorpus(c);
      if (memoNotes.cle !== cle || memoNotes.seances !== c.seances || memoNotes.series !== c.series) memoNotes = { cle: cle, seances: c.seances, series: c.series, parClef: {} };
      var consignes = (Array.isArray(consigne) ? consigne : [consigne]).map(espacesNormalises).filter(function (t) { return t !== ''; });
      var clef = slug + '\u0001' + consignes.join('\u0002') + '\u0003' + (sauf || '');
      if (Object.prototype.hasOwnProperty.call(memoNotes.parClef, clef)) return memoNotes.parClef[clef];
      var sortie = null;
      for (var i = 0; i < (c.seances || []).length; i++) {
        var se = c.seances[i];
        if (!se || se.statut === 'en_cours' || (sauf && se.id === sauf)) continue;
        var siennes = (c.seriesDe(se.id) || []).filter(function (x) { return x && x.exercise_slug === slug; });
        if (!siennes.some(function (x) { return Modele.estTravail(x); })) continue;
        // La dernière séance où l'exercice a été fait : la note est dans celle-ci, ou nulle part.
        var notees = Modele.trierParRang(siennes).filter(function (x) { return estUneNote(x.note, consignes); });
        if (notees.length) {
          var d = notees[notees.length - 1];
          sortie = { texte: String(d.note).trim(), serieId: d.id === undefined ? null : d.id, jour: se.debut ? jourDeLaSeance(se.debut) : null };
        }
        break;
      }
      memoNotes.parClef[clef] = sortie;
      return sortie;
    }
    function noteDeLExercice(fait, notes, slug) {
      var n = notes && typeof notes === 'object' && !Array.isArray(notes) && slug ? notes[slug] : null;
      if (n && typeof n === 'object' && typeof n.texte === 'string' && n.texte.trim() !== '') {
        return { mode: 'epinglee', texte: n.texte.trim(), jour: null, serieId: null };
      }
      if (!fait) return null;
      if (n && typeof n === 'object' && n.masquee !== undefined && n.masquee !== null && n.masquee === fait.serieId) return null;
      return { mode: 'derniere', texte: fait.texte, jour: fait.jour, serieId: fait.serieId };
    }

    // ── Les records (MOTEUR §9.23, 55-1) ────────────────────────────────────
    //
    // Les séries médaillées d'une séance PASSÉE : chacune comparée aux séances
    // d'avant et aux séries d'avant dans la séance — la même règle qu'en séance.
    var memoRecordsSeance = { cle: null, parId: {} };
    function recordsDeLaSeance(c, se) {
      var cle = cleDuCorpus(c) + '|' + idDe(c.pesees);   // le poids du corps départage les séries lestées ou aidées
      if (memoRecordsSeance.cle !== cle) memoRecordsSeance = { cle: cle, parId: {} };
      if (memoRecordsSeance.parId[se.id]) return memoRecordsSeance.parId[se.id];
      var out = recordsCalcules(c, se, null);
      memoRecordsSeance.parId[se.id] = out;
      return out;
    }
    // 216 — le calcul, partagé : `slugSeul` ne garde que les séries de cet exercice (le drapeau `record` d'un point de
    // courbe n'a pas besoin des ~28 séries de la séance). Même règle, même fonction : un seul câblage.
    function recordsCalcules(c, se, slugSeul) {
      var index = c.catalogue(), out = [];
      var partage = {};   // 232 — ce que les séries d'une même séance ont en commun (les séances d'avant), lu une fois
      se.series.forEach(function (x, k) {
        if (!x || !Modele.estTravail(x)) return;
        if (slugSeul !== null && x.exercise_slug !== slugSeul) return;
        var r = Modele.recordsBattus(seancesDuSlug(c, x.exercise_slug), se, k, Object.assign({ partage: partage }, optionsDesRecords(c, x.exercise_slug, se.debut)));
        if (!r.records.length) return;
        var nom = Modele.nomParle(index[x.exercise_slug] ? index[x.exercise_slug].nom : x.exercise_slug);
        // 58-2 — `serieId` : le journal écrit une ligne par série et par type.
        out.push({ seanceId: se.id, serieId: x.id, debut: se.debut, slug: x.exercise_slug,
                   nom: nom, mesure: Modele.formatMesure(x), records: r.records, types: r.types, serie: x });
      });
      return out;
    }

    // LES RECORDS D'UNE FENÊTRE DE JOURS CIVILS (« AAAA-MM-JJ », bornes comprises), dans l'ordre des séances : la seule lecture des médailles
    // d'une période — le mois, les ors de l'année et de la saison, le bloc s'y appuient. Le jour d'une séance est son jour local.
    function recordsDeLaFenetre(c, debut, fin) {
      var out = [];
      seancesAvecSeries(c).filter(function (se) {
        var j = se.debut ? Moteur.jourCivil(se.debut) : null;
        return !!j && j >= debut && j <= fin;
      }).sort(function (a, b) {
        return String(a.debut).localeCompare(String(b.debut));
      }).forEach(function (se) { recordsDeLaSeance(c, se).forEach(function (r) { out.push(r); }); });
      return out;
    }

    // Les records d'un mois, dans l'ordre des séances.
    function recordsDuMois(c, mois) {
      var m = /^(\d{4})-(\d{2})$/.exec(String(mois || ''));
      return m ? recordsDeLaFenetre(c, mois + '-01', mois + '-31') : [];
    }

    // Le dernier record : la dernière série médaillée de la séance la plus
    // récente qui en a une (`c.seances` est rangée de la plus récente à la
    // plus ancienne).
    function dernierRecord(c) {
      var liste = seancesAvecSeries(c);
      for (var i = 0; i < liste.length; i++) {
        var r = recordsDeLaSeance(c, liste[i]);
        if (r.length) return r[r.length - 1];
      }
      return null;
    }

    // ── Les records de la séance EN COURS (la médaille, la feuille « Terminer ») ──
    //
    // Rien n'est écrit en base : la médaille se RECALCULE à chaque rendu, donc
    // dévalider la retire, et corriger une charge la refait.
    //
    // L'historique d'un exercice ne change pas pendant la séance : il se lit une
    // fois par exercice, et se relit quand la séance ou le cache changent.
    var memoRecords = { cle: null, parSlug: {} };
    function historiqueDesRecords(c, seance, slug) {
      var cle = (seance ? seance.id : '') + '|' + cleDuCorpus(c);
      if (memoRecords.cle !== cle) memoRecords = { cle: cle, parSlug: {} };
      if (!memoRecords.parSlug[slug]) {
        memoRecords.parSlug[slug] = (c.seances || []).filter(function (s) {
          return s && (!seance || s.id !== seance.id);
        }).map(function (s) {
          return { debut: s.debut, series: c.seriesDe(s.id).filter(function (x) { return x && x.exercise_slug === slug; }) };
        }).filter(function (g) { return g.series.length > 0; });
      }
      return memoRecords.parSlug[slug];
    }

    // La séance en cours telle que les records la lisent : ses séries VALIDÉES,
    // dans l'ordre de la séance, et la position de chacune.
    function seanceDesRecords(seance) {
      var series = [], positions = {};
      (seance ? seance.exercices : []).forEach(function (exo, i) {
        (exo.series || []).forEach(function (s, j) {
          if (!Seance.partEnBase(s)) return;
          positions[i + ':' + j] = series.length;
          series.push(Object.assign({}, s, { exercise_slug: exo.exercise_slug }, Seance.occurrenceAutreMachine(exo) ? { autre_machine: true } : {}));
        });
      });
      return { debut: seance ? seance.debut : null, series: series, positions: positions };
    }

    // 153 (B) — les options des records d'un exercice : son matériel, le poids du corps de la séance quand l'exercice est lesté ou aidé
    // (`contexteDeCharge` : le même pour toutes les séries comparées), et de quoi lire une MARCHE (le
    // catalogue, et — à la demande seulement — toutes les séances d'avant, tous exercices : une seule lecture par
    // corpus). `Modele.recordsBattus` filtre sur la date de la série.
    var memoToutes = { cle: null, liste: null };
    function toutesLesSeancesPourMarche(c) {
      var cle = cleDuCorpus(c);
      if (memoToutes.cle !== cle) {
        memoToutes = { cle: cle, liste: seancesAvecSeries(c).map(function (s) { return { id: s.id, debut: s.debut, series: s.series }; }) };
      }
      return memoToutes.liste;
    }
    function optionsDesRecords(c, slug, debut) {
      var index = c.catalogue(), exo = index[slug] || null;
      return Object.assign({}, Modele.optionsDeRecord(exo),
        { poids: Modele.natureDeCharge(exo) !== null ? contexteDeCharge(c, debut).poids : null, marche: { index: index, passees: function () { return toutesLesSeancesPourMarche(c); } } });
    }
    function nomCompletDuCatalogue(c) {
      var index = c.catalogue();
      return function (slug) { return index[slug] ? index[slug].nom : slug; };
    }

    // `{ records, mieux }` d'une série de la séance en cours : la médaille (le journal, les comptes), ou le progrès qui se dit d'une phrase.
    function recordsDeLaSerie(c, seance, iExo, iSerie, lue) {
      var x = serieFaceAuPasse(c, seance, iExo, iSerie, lue);
      return x ? Modele.recordsBattus(x.passe, x.seance, x.rang, x.options) : { records: [], mieux: [], types: [] };
    }
    // Ce que toute lecture des records d'une série demande : ses séances d'avant, sa place parmi les séries validées, les options de l'exercice. `null` : pas encore validée.
    function serieFaceAuPasse(c, seance, iExo, iSerie, lue) {
      var v = lue || seanceDesRecords(seance);
      var k = v.positions[iExo + ':' + iSerie];
      if (k === undefined) return null;
      var slug = v.series[k].exercise_slug;
      return { slug: slug, passe: historiqueDesRecords(c, seance, slug), seance: v, rang: k, options: optionsDesRecords(c, slug, seance ? seance.debut : null) };
    }

    // 31/12/2026 — ce qui se dit SOUS une série dès qu'elle est validée (`Modele.ligneDuRecord`) : la médaille, ou la phrase sans médaille. `null` sinon.
    function recordSousLaSerie(c, seance, iExo, iSerie) {
      var x = seance ? serieFaceAuPasse(c, seance, iExo, iSerie) : null;
      if (!x) return null;
      var lu = Modele.recordsDansLaSeance(x.passe, x.seance, x.rang, x.options), nomDe = nomCompletDuCatalogue(c);
      return Modele.avecNoms(Modele.nomsDuZero(x.slug), function () { return Modele.ligneDuRecord(lu, nomDe(x.slug), seance.debut, nomDe); });
    }

    // Les records du jour : une ligne par série médaillée, « Développé couché
    // 130 kg × 4 ». 71 — `options.avecPhrase` : la phrase de la médaille
    // (`Modele.phraseDeRecord` : `[gras, gris]`, le gris disant l'ancien record
    // et sa date), pour le récap de fin de séance. Sans l'option, la forme est
    // celle d'avant, octet pour octet.
    function recordsDuJour(c, seance, options) {
      if (!seance) return [];
      var avecPhrase = !!(options && options.avecPhrase), avecDetail = !!(options && options.avecDetail);
      var v = seanceDesRecords(seance), index = c.catalogue(), out = [];
      seance.exercices.forEach(function (exo, i) {
        (exo.series || []).forEach(function (s, j) {
          var lu = recordsDeLaSerie(c, seance, i, j, v), r = lu.records;
          if (!r.length) return;
          var complet = index[exo.exercise_slug] ? index[exo.exercise_slug].nom : exo.exercise_slug;
          var ligne = { nom: Modele.nomParle(complet), mesure: Modele.formatMesure(s, exo.exercise_slug), types: Modele.nomsDesTypes(lu.types) };
          if (avecPhrase) ligne.phrase = Modele.avecNoms(Modele.nomsDuZero(exo.exercise_slug), function () { return Modele.phraseDeRecord(r, Modele.nomCourt(complet), seance.debut, nomCompletDuCatalogue(c), lu.types); });
          if (options && options.bravo && options.bravo.cle === i + ':' + j) feliciterLaLigne(ligne, options.bravo);
          // social 2 — « Partager en image » : la série médaillée et ses records bruts (l'écart, la courbe), jamais recalculés ailleurs.
          if (avecDetail) { ligne.slug = exo.exercise_slug; ligne.serie = s; ligne.records = r; ligne.typesBattus = lu.types; }
          out.push(ligne);
        });
      });
      return out;
    }
    // CE QUI EST DIT SANS MÉDAILLE (`recordsBattus(...).mieux`) : une phrase par exercice, au récap seulement ; ni comptés, ni
    // journalisés, ni partagés.
    function mieuxDuJour(c, seance, bravo) {
      if (!seance) return [];
      var v = seanceDesRecords(seance), index = c.catalogue(), out = [];
      seance.exercices.forEach(function (exo, i) {
        (exo.series || []).forEach(function (s, j) {
          var m = recordsDeLaSerie(c, seance, i, j, v).mieux;
          if (!m.length) return;
          var complet = index[exo.exercise_slug] ? index[exo.exercise_slug].nom : exo.exercise_slug;
          var phrase = Modele.avecNoms(Modele.nomsDuZero(exo.exercise_slug), function () { return Modele.phraseDeRecord(m, Modele.nomCourt(complet), seance.debut, nomCompletDuCatalogue(c)); });
          var ligne = { nom: Modele.nomParle(complet), mesure: Modele.formatMesure(s, exo.exercise_slug), phrase: phrase };
          if (bravo && bravo.cle === i + ':' + j) feliciterLaLigne(ligne, bravo);
          out.push(ligne);
        });
      });
      return out;
    }
    // La phrase félicitée passe devant, le reste (ce qu'il y avait avant) la suit. Sans texte : la première fois, déjà dite par la médaille (« Première fois : Tractions. »), jamais répétée.
    function feliciterLaLigne(ligne, bravo) {
      ligne.bravo = bravo.texte || Modele.bravo(ligne.phrase[0]);
      if (!bravo.texte) ligne.phrase = [null, ligne.phrase[1]];
    }
    // LE « BRAVO » DU RÉCAP (`.claude/rules/bravo.md`) : `{ cle: 'exercice:série', texte }`, ou `null`. Une fois par séance au plus, l'objectif d'abord. Relu à chaque affichage : une
    // série corrigée ou annulée l'emporte avec elle. Jamais dans le partage, le groupe, le film ni les bilans : ils ne lisent pas ce champ.
    function bravoDeLaSeance(c, seance) {
      var v = seanceDesRecords(seance), index = c.catalogue(), cles = Object.keys(v.positions), trouve = null;
      (c.objectifs || []).forEach(function (o) {
        var slug = o && o.exercise_slug;
        var a = trouve || !slug ? null : Objectif.atteinte([{ id: seance.id, debut: seance.debut, series: v.series.filter(function (s) { return s.exercise_slug === slug; }) }], o);
        if (!a || !a.serie.validee_a || Objectif.atteinte(historiqueDesRecords(c, seance, slug).filter(function (h) { return h.debut < seance.debut; }), o)) return;
        var k = v.series.indexOf(a.serie);
        trouve = { cle: cles.filter(function (p) { return v.positions[p] === k; })[0], texte: Modele.bravo('Ton objectif est atteint.') };
      });
      if (trouve) return trouve;
      seance.exercices.forEach(function (exo, i) {
        (exo.series || []).forEach(function (s, j) {
          if (trouve || !s.validee_a || s.elastique || !recordsDeLaSerie(c, seance, i, j, v).records.some(function (r) { return r.type === 'marche'; })) return;
          if (Modele.premiereFoisQuiCompte(index, exo.exercise_slug, toutesLesSeancesPourMarche(c), seance.debut)) trouve = { cle: i + ':' + j, texte: null };
        });
      });
      return trouve;
    }

    // L'ANCIEN RECORD D'UN EXERCICE (la fiche) : la dernière fois que la charge la plus lourde a été battue — celle d'avant (`ancien`), celle qui
    // l'a battue (`valeur`) et le jour. `null` si elle n'a jamais été battue. La MÊME règle que la médaille (`recordsCalcules` → `Modele.recordsBattus`) : rien
    // ne se recalcule ailleurs, rien ne s'écrit.
    // 27/12/2026 — on part de la dernière séance et on s'arrête à la première trouvée : la fiche recalculait les records de toutes les séances pour n'en garder qu'une.
    // Le tri reste celui des récits (croissant), lu par la fin : deux séances au même début donnent la même réponse qu'en les lisant toutes.
    function ancienRecordDeLExercice(c, slug) {
      var ses = seancesDuSlug(c, slug).slice().sort(function (a, b) { return String(a.debut).localeCompare(String(b.debut)); });
      var dernier = null;
      for (var i = ses.length - 1; i >= 0 && !dernier; i--) {
        recordsCalcules(c, ses[i], slug).forEach(function (m) {
          m.records.forEach(function (r) {
            if (r.type === 'charge_max' && r.ancien !== null && r.ancien !== undefined) dernier = { ancien: r.ancien, valeur: r.valeur, debut: ses[i].debut };
          });
        });
      }
      return dernier;
    }

    // LES MÉDAILLES D'UNE LISTE DE SÉRIES MÉDAILLÉES (`recordsDuMois`, `recordsDeLaFenetre`) : le total, toutes (`liste`, dans l'ordre des
    // séances) et UNE ligne par exercice (`parExercice`) pour une liste courte : sa meilleure série médaillée, à la place de sa première.
    // La seule fonction du bilan (l'année, le mois, le bloc) : rien ne se recompte ailleurs.
    function medaillesDeLaListe(entrees) {
      var liste = entrees || [], out = { total: liste.length, liste: liste, parExercice: [] }, rang = {};
      liste.forEach(function (m) {
        if (!Object.prototype.hasOwnProperty.call(rang, m.slug)) { rang[m.slug] = out.parExercice.push(m) - 1; return; }
        if (serieMeilleureQue(m.serie, out.parExercice[rang[m.slug]].serie)) out.parExercice[rang[m.slug]] = m;
      });
      return out;
    }
    // OÙ TOMBENT LES MÉDAILLES D'UNE PÉRIODE (jours civils, bornes comprises) : LA source du bilan et des succès, `{ total, types, exercices,
    // groupes }`, chaque liste `{ cle, libelle, n }` de la plus à la moins nombreuse. Une médaille à deux types compte dans les deux : `types`
    // peut dépasser le total. `groupes` : la part de chaque groupe (`Semaine.repartitionParGroupe`, la série se partage entre ses muscles
    // principaux). ⚠️ Un groupe travaillé par plus d'exercices en gagne plus : ces listes décrivent les médailles, jamais un point fort ou faible.
    function repartitionDesMedailles(c, debut, fin) {
      var liste = recordsDeLaFenetre(c, debut, fin), types = {}, exercices = {};
      var compter = function (dans, cle, libelle) { (dans[cle] = dans[cle] || { cle: cle, libelle: libelle, n: 0 }).n += 1; };
      liste.forEach(function (m) {
        m.types.forEach(function (t) { compter(types, t.cle, Modele.nomsDesTypes([t])); });
        compter(exercices, m.slug, m.nom);
      });
      var ranger = function (o) {
        return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.n - a.n || (a.cle < b.cle ? -1 : 1); });
      };
      return { total: liste.length, types: ranger(types), exercices: ranger(exercices),
               groupes: Semaine.repartitionParGroupe(liste.map(function (m) { return m.serie; }), c.exercices)
                 .map(function (g) { return { cle: g.groupe, libelle: g.libelle, n: g.series }; }) };
    }
    // « TES MÉDAILLES », dans Progression (24/12/2026) : la répartition de l'année en cours, ou de la précédente tant que la nouvelle n'en a aucune ;
    // `null` sans médaille. Les listes courtes de l'écran : les types d'abord ; l'exercice et le groupe seulement quand il y a assez de médailles.
    // La part d'un groupe se lit en médailles entières.
    var LIGNES_DE_TYPES = 4, LIGNES_DE_LISTE = 3;
    function medaillesDuSommaire(c, maintenant) {
      var an = maintenant.getFullYear(), r = null;
      [an, an - 1].some(function (a) { an = a; r = repartitionDesMedailles(c, a + '-01-01', a + '-12-31'); return r.total > 0; });
      if (!r.total) return null;
      var assez = r.total >= Modele.MEDAILLES_POUR_UNE_PHRASE;
      var groupes = r.groupes.map(function (g) { return { cle: g.cle, libelle: g.libelle, n: Math.round(g.n) }; }).filter(function (g) { return g.n > 0; });
      return { an: an, total: r.total, domine: Modele.typeQuiDomine(r), types: r.types.slice(0, LIGNES_DE_TYPES),
               exercices: assez ? r.exercices.slice(0, LIGNES_DE_LISTE) : [], groupes: assez ? groupes.slice(0, LIGNES_DE_LISTE) : [] };
    }
    // Deux séries d'un même exercice : la plus lourde (une aide est négative), puis le plus de reps, puis la plus longue, puis la plus loin.
    function serieMeilleureQue(a, b) {
      var cles = ['charge_kg', 'reps', 'duree_s', 'distance_m'];
      for (var i = 0; i < cles.length; i++) {
        var x = nombreOuNul(a && a[cles[i]]) || 0, y = nombreOuNul(b && b[cles[i]]) || 0;
        if (x !== y) return x > y;
      }
      return false;
    }

    // ── social 2 — « PARTAGER EN IMAGE » : ce que l'image d'un record et d'une séance lit des faits ──────────
    // Rien de neuf n'est calculé : les records du jour (`recordsDuJour`), le journal des records (`recordsDuJournal`), les séries par muscle
    // (`Semaine.volumeParMuscle`). L'écran de l'image se construit ensuite dans `partage-image.js` (pur).
    var TYPE_DE_COURBE = { charge: 'charge_max', duree: 'duree_s', distance: 'distance_m' };
    function recordsAPartager(c, seance) { return recordsDuJour(c, seance, { avecPhrase: true, avecDetail: true }); }
    function nomsDesRecordsDeLaSeance(c, seance) { return recordsDuJour(c, seance).map(function (l) { return l.nom; }); }
    // Une séance de l'historique : ses médailles, lues par la règle (`recordsDeLaSeance`, une par série médaillée ; 12/12/2026).
    function nomsDesRecordsDuJournal(c, seanceId) {
      var se = seancesAvecSeries(c).filter(function (x) { return x.id === seanceId; })[0];
      return se ? recordsDeLaSeance(c, se).map(function (m) { return m.nom; }) : [];
    }
    // Ce que l'image dit d'un record : l'écart se lit sur un TYPE qui le dit (sa nature, sa valeur, l'ancien, sa date) ; sinon, les noms des types.
    var NATURE_DU_TYPE = { lourde: 'charge', reps: 'reps', corps: 'reps', temps: 'duree', distance: 'distance' };
    function recordDePartage(ligne) {
      var t = ligne.typesBattus.filter(function (x) { return NATURE_DU_TYPE[x.cle]; })[0], r = t && (t.ligne || t);
      return r ? { kind: NATURE_DU_TYPE[t.cle], valeur: r.valeur, ancien: r.ancien, ancien_le: r.ancien_le, types: ligne.types } : { kind: null, types: ligne.types };
    }
    // `ligne` : une ligne de `recordsAPartager`. Rend `{ record, courbe, corps }` : le record brut, les records de l'exercice depuis le
    // premier (le journal, sans cette séance, puis le nouveau), et le volume par muscle de cet exercice dans la séance.
    function donneesDuRecordAPartager(c, seance, ligne) {
      var rec = recordDePartage(ligne), courbe = [], type = TYPE_DE_COURBE[rec.kind];
      if (type) {
        courbe = recordsDuJournal(c, { slug: ligne.slug, type: type }).filter(function (l) { return l.session_id !== seance.id; })
          .map(function (l) { return { date: l.battu_le, valeur: l.valeur }; });
        var nouveau = (ligne.records || []).filter(function (x) { return x.type === type; })[0];
        if (nouveau) courbe.push({ date: seance.debut, valeur: nouveau.valeur });
      }
      var series = Seance.toutesLesSeries(seance).filter(function (p) { return Seance.partEnBase(p.serie) && p.exo.exercise_slug === ligne.slug; })
        .map(function (p) { return Object.assign({}, p.serie, { exercise_slug: p.exo.exercise_slug }); });
      var corps = { volume: {}, libelles: {} };
      Semaine.volumeParMuscle(series, c.exercices || []).forEach(function (m) { corps.volume[m.muscle] = m.series; corps.libelles[m.muscle] = m.libelle; });
      return { record: rec, courbe: courbe, corps: corps };
    }

    // ══ LE RÉCAP DE FIN DE SÉANCE (71, ECRAN-SAISIE §7 septies.4 bis) ════════
    //
    // ⚠️ IL CÂBLE, IL NE RECOPIE RIEN. Chaque chiffre vient de la fonction qui
    // le dit ailleurs : les séries de travail (`Seance.compter`, celle du
    // bandeau et de la feuille), le volume (`Bilan.volumeDetail`, celle du bilan du
    // mois), les séries par muscle (`Semaine.volumeParMuscle`, celle du bloc
    // Volume), les records (`recordsDuJour`, celle de la médaille), la comparaison (`Bilan.phraseComparaison`). Il n'écrit rien.
    //   `seance` : la séance terminée (le modèle de l'app).
    //   Les paris n'y sont plus (« Les paris en coulisse », 29/11/2026) : `parisDuCoach`, Profil › À propos de ton coach.
    // LE CONTEXTE DE LA CHARGE EFFECTIVE d'un jour (12/12/2026, `Modele.chargeEffective`) : la fiche d'un exercice (catalogue) et le poids du corps
    // de CETTE séance (`Poids.poidsDeLaSeance`, 23/12/2026 : sa pesée la plus proche, sans limite d'âge) — `null` sans pesée : la série au
    // poids du corps n'est pas comptée et le récap le dit. `loin` : la date de la pesée quand elle est loin de la séance.
    function contexteDeCharge(c, debut) {
      var index = (c.catalogue && c.catalogue()) || {};
      var P = racine.THPoids, jour = debut ? Moteur.jourCivil(debut) : null;
      var p = P && jour ? P.poidsDeLaSeance(c.pesees || [], jour) : null;
      return { fiche: function (slug) { return index[slug] || null; }, poids: p ? p.poids : null, loin: p ? p.loin : null };
    }
    // Le tonnage d'une séance et ce que l'écran en dit : ce qui n'est pas compté, et la pesée lue quand elle est loin de la séance.
    function tonnageDeLaSeance(c, series, debut) {
      var ctx = contexteDeCharge(c, debut), vol = Bilan.volumeDetail(series, ctx);
      return { kg: vol.kg, nonComptees: vol.nonComptees, peseeLoin: vol.corps ? ctx.loin : null };
    }
    var MUSCLES_DU_RECAP = 5;
    // X08 (18/12/2026) — CE QUE LA PERSONNE A DÉJÀ MIS À LA PLACE DE `ancien` : pour chaque remplaçant, combien de fois (« Remplacer » et
    // « Machine prise » : `sessions.gestes`, jamais une colonne de plus) et à quelle date la dernière fois. Un fait ; `Seance.exercicesProposes`
    // le lit pour ordonner la liste.
    function remplacementsDe(c, ancien) {
      var sortie = {};
      (c.seances || []).forEach(function (se) {
        (Array.isArray(se && se.gestes) ? se.gestes : []).forEach(function (g) {
          if (!g || (g.geste !== 'remplacement' && g.geste !== 'machine_prise') || g.slug !== ancien || !g.vers) return;
          var e = sortie[g.vers] || (sortie[g.vers] = { n: 0, dernier: null });
          e.n++;
          if (se.debut && (!e.dernier || se.debut > e.dernier)) e.dernier = se.debut;
        });
      });
      return sortie;
    }

    function recapDeLaSeance(c, seance, options) {
      if (!seance) return null;
      var exercices = c.exercices || [];
      var faites = Seance.toutesLesSeries(seance).filter(function (p) { return Seance.partEnBase(p.serie); })
        .map(function (p) { return Object.assign({}, p.serie, { exercise_slug: p.exo.exercise_slug }); });
      var parSlug = {}, ordre = [];
      faites.forEach(function (x) {
        if (!parSlug[x.exercise_slug]) { parSlug[x.exercise_slug] = []; ordre.push(x.exercise_slug); }
        parSlug[x.exercise_slug].push(x);
      });
      // 119 (F9) — la tuile « exercices » : les exercices de musculation (une définition par usage, au registre).
      var exosFaits = Semaine.exercicesDeMusculation(faites, exercices);
      var vol = tonnageDeLaSeance(c, faites, seance.debut), volume = vol.kg;
      var muscles = Semaine.volumeParMuscle(faites, exercices);
      var reste = muscles.slice(MUSCLES_DU_RECAP);
      var debut = Date.parse(seance.debut), fin = Date.parse(seance.fin);
      var index = c.catalogue();
      var nomDe = function (slug) {
        return Modele.nomParle(index[slug] ? index[slug].nom : slug);
      };
      // « Bravo » : sur la ligne de sa série, avec les records ou « Aussi aujourd'hui » ; `options.bravo` : les deux écrans où le coach parle (jamais le partage).
      var bravo = options && options.bravo ? bravoDeLaSeance(c, seance) : null;
      var records = recordsDuJour(c, seance, { avecPhrase: true, bravo: bravo }), dit = records.some(function (x) { return x.bravo; });
      var mieux = mieuxDuJour(c, seance, dit ? null : bravo);
      if (bravo && !dit && !mieux.some(function (x) { return x.bravo; })) {
        var place = bravo.cle.split(':'), exoB = seance.exercices[place[0]];
        mieux.push({ nom: nomDe(exoB.exercise_slug), mesure: Modele.formatMesure(exoB.series[place[1]], exoB.exercise_slug), phrase: [], bravo: bravo.texte });
      }
      return {
        id: seance.id,
        // La première séance du compte : aucune autre séance n'existe (un import compte). Un fait, lu par « Point de départ » (`app.js`, `pointDeDepartDeLaFin`).
        premiere: (c.seances || []).every(function (x) { return x.id === seance.id; }),
        titre: seance.titre || null,
        debut: seance.debut,
        fin: seance.fin || null,
        duree_min: Modele.dureeDeSeanceMin(debut, fin, seance.gestes),
        series: Seance.compter(seance, exercices).travail,
        volume_kg: volume,
        volume_texte: Modele.tonnesTexte(volume),
        non_comptees: vol.nonComptees,
        pesee_loin: vol.peseeLoin,
        exercices: exosFaits.length,
        phraseVolume: Bilan.phraseComparaison(volume, seance.id),
        muscles: {
          premiers: muscles.slice(0, MUSCLES_DU_RECAP).map(function (m) { return { libelle: m.libelle, series: m.series }; }),
          autres: reste.length ? { n: reste.length,
            series: Math.round(reste.reduce(function (t, m) { return t + m.series; }, 0) * 100) / 100 } : null
        },
        // 119 (E12) — le cardio et les sorties (des séries de travail qui ne sont pas de la musculation) : ce qui a été
        // fait, dans sa mesure (`faitDeLExercice` → `Modele.formatMesure`).
        cardio: ordre.filter(function (slug) {
          return exosFaits.indexOf(slug) < 0 && parSlug[slug].some(function (x) { return Modele.compteAuVolume(x); });
        }).map(function (slug) { return { slug: slug, nom: nomDe(slug), fait: faitDeLExercice(parSlug[slug]) }; }),
        records: records,
        mieux: mieux,
        note: seance.note || null
      };
    }

    // Carnet (11/12/2026, maquette « Détail d'une séance », écran 6) — CE QUE LE DÉTAIL D'UNE SÉANCE PASSÉE MONTRE EN TÊTE : la durée,
    // les séries de travail (`Semaine.compteSeriesTravail`, la règle unique), le volume (`Bilan.volumeDetail`), les exercices de musculation
    // (`Semaine.exercicesDeMusculation`, comme la tuile du récap) et SES RECORDS, lus par la règle (`recordsDeLaSeance`, 12/12/2026) :
    // une médaille par SÉRIE (`set_id`), comme partout. Rien n'est recalculé ni écrit. `series` : les séries de la séance.
    // Les chauffes FAITES d'une séance : leur nombre et leur volume (charge × reps, sans zéro), en tonnes écrites par le formateur unique.
    function chauffesDe(series) {
      var n = 0, kg = 0;
      series.forEach(function (x) {
        if (!x || x.type_serie !== 'echauffement') return;
        n++;
        var ch = Number(x.charge_kg), r = Number(x.reps);
        if (isFinite(ch) && ch > 0 && isFinite(r) && r > 0) kg += ch * r;
      });
      kg = Math.round(kg * 100) / 100;
      return { n: n, volume_kg: kg, volume_texte: kg > 0 ? Modele.tonnesTexte(kg) : null };
    }
    function detailDeLaSeance(c, ligne, series) {
      if (!ligne) return null;
      var exercices = c.exercices || [];
      var debut = Date.parse(ligne.debut), fin = Date.parse(ligne.fin);
      var vol = tonnageDeLaSeance(c, series || [], ligne.debut), volume = vol.kg;
      var medaillees = {};
      var seanceLue = seancesAvecSeries(c).filter(function (x) { return x.id === ligne.id; })[0];
      (seanceLue ? recordsDeLaSeance(c, seanceLue) : []).forEach(function (m) { if (m.serieId) medaillees[m.serieId] = Modele.nomsDesTypes(m.types); });
      return {
        debut: ligne.debut || null,
        fin: ligne.fin || null,
        duree_min: Modele.dureeDeSeanceMin(debut, fin, ligne.gestes),
        series: Semaine.compteSeriesTravail(series || [], exercices),
        volume_kg: volume,
        volume_texte: Modele.tonnesTexte(volume),
        non_comptees: vol.nonComptees,
        pesee_loin: vol.peseeLoin,
        // Passe visuelle (11/12/2026, décision d'Aurélien) — l'effort des CHAUFFES se voit, à côté, en petit ; le chiffre en gros reste le travail
        // (celui du coach, comparable d'une semaine à l'autre). Lu ici seulement (type `echauffement`).
        chauffes: chauffesDe(series || []),
        muscles: seriesParMuscle(series || [], exercices),
        // « 10,1 t soulevées : à peu près un tricératops » — la même fonction que le récap de fin de séance (`Bilan.phraseComparaison`).
        phraseVolume: Bilan.phraseComparaison(volume, ligne.id),
        exercices: Semaine.exercicesDeMusculation(series || [], exercices).length,
        records: Object.keys(medaillees).length,
        seriesRecord: medaillees
      };
    }

    // 211 — LES PREMIÈRES MINUTES. Deux faits, lus ici et nulle part ailleurs (les écrans ne calculent rien).
    //   · `estLaPremiereSeance(c, seance)` : aucune autre séance terminée (import compris) ne commence avant celle-ci ;
    //   · `premierPariDuCompte(c, paris)` : l'identifiant de la séance qui porte le premier pari de consigne du compte
    //     (la plus ancienne), ou `null` si le compte n'en a aucun. `paris` : `[{ seance }]`, déjà ceux de consigne.
    function estLaPremiereSeance(c, seance) {
      if (!seance || !seance.id || !seance.debut) return false;
      var t = Date.parse(seance.debut);
      return !(c.seances || []).some(function (s) {
        return s && s.id && s.id !== seance.id && s.debut && s.statut !== 'en_cours' && Date.parse(s.debut) <= t;
      });
    }
    // 25/11/2026 (lot 3, changement 3) — LA SALLE D'AVANT : celle de la dernière séance TERMINÉE qui en a déclaré une
    // (jamais devinée : une salle tapée un jour, reprise, écrite en clair, jamais écrite avant « Terminer »). `saufId` : la
    // séance en cours, jamais comptée. `null` si aucune séance n'en a déclaré.
    function derniereSalleDeclaree(c, saufId) {
      var meilleure = null;
      (c.seances || []).forEach(function (s) {
        if (!s || s.id === saufId || s.statut !== Seance.TERMINEE) return;
        var salle = typeof s.salle === 'string' ? s.salle.trim() : '';
        var t = Date.parse(s.debut);
        if (!salle || isNaN(t)) return;
        if (!meilleure || t > meilleure.t) meilleure = { t: t, salle: salle };
      });
      return meilleure ? meilleure.salle : null;
    }
    function premierPariDuCompte(c, paris) {
      var debutDe = {};
      (c.seances || []).forEach(function (s) { if (s && s.id) debutDe[s.id] = Date.parse(s.debut); });
      var meilleur = null;
      (paris || []).forEach(function (q) {
        if (!q || !q.seance || !Bilan.compteLe(q)) return;
        var d = debutDe[q.seance];
        if (d === undefined || isNaN(d)) d = Infinity;   // une séance pas encore connue du cache passe après les autres
        if (meilleur === null || d < meilleur.d) meilleur = { d: d, seance: q.seance };
      });
      return meilleur ? meilleur.seance : null;
    }

    // 29/11/2026 (« Les paris en coulisse ») — LE COMPTE DU COACH, depuis le début, en UN seul endroit : Profil › À propos › À propos de ton coach.
    // Aucun écran ne calcule : le compte passe par `Bilan.compterParis` (donc `Bilan.compteLe` : un pari de Décharge ou de jour sans n'est pas une
    // vérification), la phrase et la valeur par `Bilan.phraseParis` / `Bilan.valeurParis`. Les lignes sont celles du compte (une ligne par séance et
    // par exercice, la plus récente d'abord) : jamais plus de lignes que de paris comptés. Rien n'est écrit, `predictions` reste immuable.
    //   `paris` : `[{ date, seance, exercice, predite, observee, charge, allegee, jourSans }]` (`app.js` `parisDeConsigneConnus`).
    // Rend `null` sans pari vérifié, sinon `{ verifies, tenus, phrase, valeur, lignes: [{ nom, tenu, quand, prevu, fait, explication }] }`.
    // Un exercice « pas tenu » dit son écart au « j'avais prévu », jamais un « tu n'as pas réussi » ; « tenu » et « pas tenu » sans jugement.
    var LIGNES_DES_PARIS = 100;
    function parisDuCoach(c, paris, aujourdhui) {
      var siens = (paris || []).filter(function (q) {
        return q && q.exercice && q.observee !== null && q.observee !== undefined &&
          isFinite(Number(q.observee)) && isFinite(Number(q.predite)) && Bilan.compteLe(q);
      });
      var comptes = Bilan.compterParis(siens);
      if (!comptes.verifies) return null;
      var index = c && c.catalogue ? c.catalogue() : {};
      var nomDe = function (slug) {
        return Modele.nomParle(index[slug] ? index[slug].nom : slug);
      };
      var mesure = function (charge, reps, slug) {
        return Modele.formatMesure(charge === null || !isFinite(charge) ? { reps: reps } : { charge_kg: charge, reps: reps }, slug);
      };
      var parLigne = {}, ordre = [];
      siens.forEach(function (q) {
        var k = (q.seance || q.date) + '|' + q.exercice;
        if (!parLigne[k]) { parLigne[k] = { date: Date.parse(q.date), slug: q.exercice, paris: [] }; ordre.push(k); }
        parLigne[k].paris.push(q);
      });
      var an = (aujourdhui instanceof Date ? aujourdhui : new Date()).getFullYear();
      var lignes = ordre.map(function (k) { return parLigne[k]; })
        .sort(function (a, b) {
          var da = isNaN(a.date) ? 0 : a.date, db = isNaN(b.date) ? 0 : b.date;
          return db - da;
        })
        .slice(0, LIGNES_DES_PARIS)
        .map(function (l) {
          var rates = l.paris.filter(function (q) { return !Bilan.estTenu(q); });
          var q = rates.length ? rates[0] : l.paris[0];
          var charge = q.charge === null || q.charge === undefined ? null : Number(q.charge);
          var pe = Number(q.predite), ob = Number(q.observee);
          var prevu = mesure(charge, pe, l.slug), fait = mesure(charge, ob, l.slug);
          return {
            nom: nomDe(l.slug),
            tenu: !rates.length,
            quand: isNaN(l.date) ? '' : Modele.jourDit(Moteur.jourCivil(new Date(l.date)), { nom: true, annee: an }),
            prevu: prevu, fait: fait,
            explication: rates.length ? 'J\u2019avais pr\u00e9vu ' + Modele.repsTexte(pe) + (charge > 0 ? ' \u00e0 ' + Modele.kgTexte(charge) : '') +
              ' : tu en as fait ' + Modele.nombreTexte(ob, 0) + '.' : null
          };
        });
      return { verifies: comptes.verifies, tenus: comptes.tenus,
               phrase: Bilan.phraseParis(comptes.verifies, comptes.tenus),
               valeur: Bilan.valeurParis(comptes.verifies, comptes.tenus),
               lignes: lignes };
    }

    // 236 (MOTEUR §9.39) — LES PARIS RATÉS À LA SUITE. Par exercice : de combien de séances d'affilée (les plus récentes) le pari n'a pas tenu,
    // et le pari raté de la plus récente (sa charge, ses reps). Une séance « rate » quand plus de la moitié de ses paris de consigne observés
    // sur cet exercice sont tombés sous leur prédiction. `paris` : `[{ seance, date, exercice, predite, observee, charge }]` (les paris de
    // consigne observés, `app.js` `parisDeConsigneConnus`) ; `saufSeance` : la séance en cours, jamais comptée. Rend `{ [slug]: { n, charge, reps } }`,
    // seulement les exercices à `n` ≥ 1. La règle (à partir de 2) est au moteur (`reactionAuRate`, niveau `paris`) : ici, des faits.
    function parisRatesALaSuite(paris, saufSeance, seancesNeutres) {
      var neutres = Array.isArray(seancesNeutres) ? seancesNeutres : [];
      var parExo = {};
      (paris || []).forEach(function (q) {
        if (!q || !q.exercice || !q.seance || q.seance === saufSeance || !q.date || neutres.indexOf(q.seance) >= 0) return;
        var pe = Number(q.predite), ob = Number(q.observee);
        if (!isFinite(pe) || !isFinite(ob)) return;
        var seances = parExo[q.exercice] = parExo[q.exercice] || {};
        var s = seances[q.seance] = seances[q.seance] || { date: Date.parse(q.date), paris: [] };
        s.paris.push({ predite: pe, observee: ob, charge: q.charge === null || q.charge === undefined ? null : Number(q.charge) });
      });
      var sortie = {};
      Object.keys(parExo).forEach(function (slug) {
        var liste = Object.keys(parExo[slug]).map(function (id) { return parExo[slug][id]; })
          .filter(function (s) { return isFinite(s.date); }).sort(function (a, b) { return b.date - a.date; });
        var n = 0, raté = null;
        for (var i = 0; i < liste.length; i++) {
          var manques = liste[i].paris.filter(function (q) { return q.observee < q.predite; });
          if (manques.length * 2 <= liste[i].paris.length) break;
          n++;
          if (raté === null) {
            raté = manques.filter(function (q) { return q.charge !== null && isFinite(q.charge); })
              .sort(function (a, b) { return b.charge - a.charge; })[0] || null;
          }
        }
        if (n >= 1 && raté) sortie[slug] = { n: n, charge: raté.charge, reps: raté.predite };
      });
      return sortie;
    }

    // Ce qui a été fait sur un exercice, ses séries de travail dans l'ordre :
    // « 90 kg × 10, 10, 10 » ; une charge qui change, « 32 kg × 12 · 36 kg × 10 » ;
    // sans charge, les reps (« 9, 9, 8, 7 ») ; une durée ou une distance, la
    // mesure de chaque série (`Modele.formatMesure`).
    // 133 (audit 130 #10, décidé le 21/10/2026) — une charge de 0 kg EST une charge, le poids du corps :
    // « poids du corps × 12, 12 », écrit par le formateur unique, comme le journal et la médaille (elle se disait
    // « 12, 12 » ici, « 0 kg × 12 » au journal).
    function faitDeLExercice(series) {
      var travail = (series || []).filter(function (x) { return Modele.estTravail(x); });
      var paquets = [];
      travail.forEach(function (x) {
        var aCharge = x.charge_kg !== null && x.charge_kg !== undefined && x.charge_kg !== '' && isFinite(Number(x.charge_kg));
        var aReps = x.reps !== null && x.reps !== undefined;
        // 132 (ECRAN-SAISIE §3 ter.6) — une série notée par nom se groupe par son élastique : « Noir × 12, 12 · Rouge × 10 ».
        var nom = x.elastique !== null && x.elastique !== undefined ? x.elastique : null;
        var cle = nom !== null && aReps ? 'e' + nom : aCharge && aReps ? 'c' + Number(x.charge_kg) : aReps ? 'r' : null;
        var dernier = paquets[paquets.length - 1];
        if (cle && dernier && dernier.cle === cle) { dernier.reps.push(x.reps); return; }
        paquets.push({ cle: cle, serie: x, reps: aReps ? [x.reps] : [] });
      });
      return paquets.map(function (p) {
        if (p.cle === 'r') return p.reps.join(', ');
        if (p.cle && p.cle.charAt(0) === 'e') return Modele.affichageElastique({ elastique: p.serie.elastique, reps: p.reps.join(', ') });
        if (p.cle) return Modele.formatMesure({ charge_kg: p.serie.charge_kg, exercise_slug: p.serie.exercise_slug }) + ' \u00d7 ' + p.reps.join(', ');
        return Modele.formatMesure(p.serie);
      }).join(' \u00b7 ');
    }

    // ── Le journal des records (MOTEUR §9.23, 58-2) ─────────────────────────
    //
    // Chaque record battu s'écrit UNE fois dans la table `records` (v2_061,
    // v2_062) : une ligne par série et par type. ⚠️ LE JOURNAL NE CALCULE RIEN.
    // Une ligne est ce que `recordsBattus` a constaté, recopié aux colonnes de
    // la table : la valeur, l'ancien record et sa date, les reps d'une « charge
    // pour N reps », la charge d'un « reps à charge », l'unité d'un volume, la
    // fenêtre des 12 mois. Aucun champ n'est déduit ici d'autre chose que de ce
    // record-là, de sa série et de sa séance.
    //
    // Les trois champs propres à un type (`reps`, `charge`, `unite`) sont à
    // `null` ailleurs : un lot part en UNE requête, et PostgREST veut les mêmes
    // colonnes sur chaque ligne.
    function ligneDuJournal(r, serie, seance, userId) {
      var vide = function (v) { return v === undefined ? null : v; };
      return {
        user_id: userId || null,
        set_id: serie.id,
        session_id: seance.id,
        exercise_slug: serie.exercise_slug,
        type: r.type,
        valeur: r.valeur,
        reps: vide(r.reps),
        charge: vide(r.charge),
        unite: vide(r.unite),
        palier_m: vide(r.palier_m),
        ancien: vide(r.ancien),
        ancien_le: vide(r.ancien_le),
        sur_douze_mois: false,   // 23/12/2026 : une médaille se lit sur toute la vie
        battu_le: seance.debut
      };
    }

    // Les lignes de la séance qu'on TERMINE — ou qu'on corrige en Édition : les
    // records de chaque série par `recordsDeLaSerie`, la fonction de la médaille
    // et de la feuille « Terminer ». Aucun recalcul à part : la feuille affiche
    // ce que le journal garde.
    function journalDuJour(c, seance, userId) {
      if (!seance) return [];
      var v = seanceDesRecords(seance), out = [];
      seance.exercices.forEach(function (exo, i) {
        (exo.series || []).forEach(function (s, j) {
          recordsDeLaSerie(c, seance, i, j, v).records.forEach(function (r) {
            out.push(ligneDuJournal(r, { id: s.id, exercise_slug: exo.exercise_slug }, seance, userId));
          });
        });
      });
      return out;
    }

    // Les lignes d'une séance PASSÉE (le remplissage de l'historique, une fois) :
    // `recordsDeLaSeance`, la fonction du bilan du mois et du dernier record.
    function journalDeLaSeance(c, se, userId) {
      var out = [];
      recordsDeLaSeance(c, se).forEach(function (m) {
        m.records.forEach(function (r) {
          out.push(ligneDuJournal(r, { id: m.serieId, exercise_slug: m.slug }, se, userId));
        });
      });
      return out;
    }

    // ⚠️ LA LECTURE DU JOURNAL — la seule. Le jeu (et plus tard le social) lit
    // le journal ICI, jamais un recalcul ; il ne s'écrit que par la file
    // d'envoi (`app.js`, `poserJournal`). `c.journal` : les lignes du magasin
    // local `records`. `filtre` : `{ slug, seance, type, depuis, jusqua }`,
    // tous facultatifs (`depuis`/`jusqua` bornent `battu_le`, comparés comme
    // des instants). Rend des copies, de la plus ancienne à la plus récente ;
    // à date égale, dans l'ordre de la phrase de la médaille (§9.23).
    //
    // 120 (D1, audit du 16/10/2026) — « La force estimée reste, comme progression […] ; elle sort des records, des
    // médailles, du fil et de l'XP ; les records sont les vraies barres. » Les lignes `un_rm_estime` écrites avant
    // restent en base, immuables (`records_immuable`) : ELLES SONT IGNORÉES ICI, à la lecture — la seule, donc le jeu,
    // le récap de fin de séance et tout lecteur à venir ne les voient plus. `medaillesDuSocial` (le fil) aussi.
    var ORDRE_DES_TYPES = ['charge_a_reps', 'reps_a_charge', 'charge_max', 'cap',
                           'volume_seance', 'duree_s', 'distance_m', 'allure', 'denivele_m', 'etages', 'marche'];
    var TYPES_HORS_RECORDS = ['un_rm_estime'];
    function estUnRecord(l) { return !!l && TYPES_HORS_RECORDS.indexOf(l.type) < 0; }
    // LA BASCULE DES MÉDAILLES : une ligne `volume_seance` écrite à la date de bascule ou après (un vieux client PWA) n'est plus lue —
    // ni par le jeu, ni par la guilde, ni par le récap, ni par les bilans ; avant, elle reste (le passé garde l'acquis).
    function estLueDuJournal(l) {
      return estUnRecord(l) && !(l.type === 'volume_seance' && !Modele.avantLaBasculeDuJeu(l.battu_le));
    }
    // 31/12/2026 — LES SÉRIES FAITES SUR UNE AUTRE MACHINE, lues une fois par état du cache : `ids` (chaque série) et `exos` (`séance|exercice`).
    var memoAilleurs = { liste: null, n: -1, val: null };
    function seriesAilleurs(c) {
      var l = c.series || [];
      if (memoAilleurs.liste !== l || memoAilleurs.n !== l.length) {
        var v = { ids: {}, exos: {} };
        l.forEach(function (x) { if (Modele.estAutreMachine(x)) { v.ids[x.id] = true; v.exos[x.session_id + '|' + x.exercise_slug] = true; } });
        memoAilleurs = { liste: l, n: l.length, val: v };
      }
      return memoAilleurs.val;
    }
    function recordsDuJournal(c, filtre) {
      var f = filtre || {};
      var instant = function (x) { var t = Date.parse(x); return isNaN(t) ? null : t; };
      var depuis = f.depuis ? instant(f.depuis) : null, jusqua = f.jusqua ? instant(f.jusqua) : null;
      // La ligne d'une série qui ne porte plus
      // la médaille de son exercice et de sa séance n'est pas lue (`Modele.medaillesDuJournal`).
      // 31/12/2026 — ni celle d'une série dite « autre machine » APRÈS coup : la ligne reste au journal, elle ne se lit plus.
      var ailleurs = seriesAilleurs(c);
      var lues = (c.journal || []).filter(function (l) { return estLueDuJournal(l) && !(l.set_id && ailleurs.ids[l.set_id]); }), gagnantes = {};
      Modele.medaillesDuJournal(lues).forEach(function (m) { gagnantes[m.id] = true; });
      return lues.filter(function (l) {
        if (l.set_id && !gagnantes[l.set_id]) return false;
        if (f.slug && l.exercise_slug !== f.slug) return false;
        if (f.seance && l.session_id !== f.seance) return false;
        if (f.type && l.type !== f.type) return false;
        var t = instant(l.battu_le);
        if (depuis !== null && (t === null || t < depuis)) return false;
        if (jusqua !== null && (t === null || t > jusqua)) return false;
        return true;
      }).map(function (l) { return Object.assign({}, l); }).sort(function (a, b) {
        var ta = instant(a.battu_le) || 0, tb = instant(b.battu_le) || 0;
        if (ta !== tb) return ta - tb;
        return ORDRE_DES_TYPES.indexOf(a.type) - ORDRE_DES_TYPES.indexOf(b.type);
      });
    }

    // ── Les médailles d'une séance d'une AUTRE personne (87, SOCIAL-V1) ─────
    //
    // `lignes` : ce que rend `social_records_seance` (le journal des records de
    // cette séance, colonnes autorisées : `set_id`, `battu_le`, `exercise_slug`,
    // `type`, `valeur`, `charge`, `reps`, `unite`). LA RÈGLE DE LA MÉDAILLE, ICI
    // AUSSI : une médaille par EXERCICE (`Modele.medaillesDuJournal`), quel
    // que soit le nombre de ses records ; ses types dans l'ordre de la phrase
    // (`ORDRE_DES_TYPES`). Rien n'est recalculé : la mesure se relit sur la ligne
    // qui la porte (« 80 kg × 5 »), le nom sur le catalogue.
    function avecSaCharge(mesure, l) { if (Number(l.charge) > 0) mesure.charge_kg = l.charge; return mesure; }   // une charge portée se dit avec sa charge
    function mesureDuRecord(ls) {
      var de = function (t) { return ls.filter(function (l) { return l.type === t; })[0] || null; };
      var l;
      if ((l = de('charge_a_reps'))) return { charge_kg: l.valeur, reps: l.reps };
      if ((l = de('reps_a_charge'))) return { charge_kg: l.charge, reps: l.valeur };
      if ((l = de('duree_s'))) return avecSaCharge({ duree_s: l.valeur }, l);
      if ((l = de('distance_m'))) return avecSaCharge({ distance_m: l.valeur }, l);
      if ((l = de('denivele_m'))) return { denivele_m: l.valeur };
      if ((l = de('etages'))) return { etages: l.valeur };
      if ((l = de('charge_max')) || (l = de('cap'))) return { charge_kg: l.valeur };
      return null;
    }
    function medaillesDuSocial(c, lignes) {
      var index = (c && c.catalogue && c.catalogue()) || {};
      var instant = function (x) { var t = Date.parse(x); return isNaN(t) ? 0 : t; };
      // 120 (D1) — une ligne `un_rm_estime` n'est pas un record : une série médaillée par elle seule n'a pas de
      // médaille (audit 05 #2 : « 1 record » dans le fil).
      return Modele.medaillesDuJournal((lignes || []).filter(estLueDuJournal)).map(function (m, rang) {
        var ls = m.lignes.slice().sort(function (a, b) {
          return ORDRE_DES_TYPES.indexOf(a.type) - ORDRE_DES_TYPES.indexOf(b.type);
        });
        var slug = ls[0].exercise_slug;
        var nom = Modele.nomParle(index[slug] ? index[slug].nom : slug);
        var serie = mesureDuRecord(ls);
        return { serieId: m.id, slug: slug, battu_le: ls[0].battu_le || null, rang: rang,
                 nom: nom,
                 mesure: serie ? Modele.formatMesure(serie, slug) : null,
                 types: Modele.nomsDesTypes(Modele.typesDesLignes(ls)) };
      }).sort(function (a, b) { return instant(a.battu_le) - instant(b.battu_le) || a.rang - b.rang; });
    }

    // ── La semaine affichée (`app.js` `semaineCourante`) ────────────────────
    //
    // Tout ce que les deux onglets lisent de la semaine affichée. Une seule
    // source : passer de Séances à Progression conserve la semaine. `lundi` :
    // la semaine affichée (l'écran la retient, `lundiAffiche`).
    // 222 — UN SEUL CALCUL du volume d'un ensemble de séances (séries, bilan, zones) : la semaine affichée et les fenêtres du
    // radar de Volume le partagent ; ni l'un ni l'autre ne le refait sur `local.*`.
    function volumeDe(c, seances) {
      var series = seances.reduce(function (acc, s) { return acc.concat(c.seriesDe(s.id)); }, []);
      return {
        seances: seances, series: series,
        bilan: Semaine.bilanSemaine(seances, series, c.exercices),
        zones: Semaine.volumeParZone(series, c.exercices)
      };
    }
    // `{ muscle: séries }` (poids 1, ½, ¼ aux seuls abdominaux affichés de `Semaine.volumeParMuscle`, la somme unique 217) : lu par le bonhomme de la semaine (220) ET par
    // celui d'une séance (passe visuelle, 11/12/2026). Une seule fonction, jamais une seconde boucle.
    function seriesParMuscle(series, exercices) {
      var m = {};
      Semaine.volumeParMuscle(series, exercices, { affichage: true }).forEach(function (x) { m[x.muscle] = x.series; });
      return m;
    }
    function semaineDe(c, lundi) {
      var bornes = Semaine.bornesSemaine(lundi);
      var jours = Semaine.repartirParJour(c.seances, bornes.lundi);
      var seances = jours.reduce(function (acc, j) { return acc.concat(j.seances); }, []);
      var v = volumeDe(c, seances);
      return {
        bornes: bornes, jours: jours, seances: seances, series: v.series,
        bilan: v.bilan,
        zones: v.zones,
        // 220 — le bonhomme des muscles lit la MÊME semaine que le relevé par zones : `{ muscle: séries }` (poids 1, ½, ¼ de
        // `Semaine.volumeParMuscle`, la somme unique 217), pour la semaine affichée, semaines précédentes comprises.
        muscles: seriesParMuscle(v.series, c.exercices)
      };
    }
    // Passe visuelle « Ta semaine » (13/12/2026) — ce que la carte résumé de Séances et les cartes de séance disent EN PLUS de `semaineDe` :
    // le volume de travail, la durée et les records de la semaine, et la durée et les records de chaque séance. Aucun calcul propre : la somme
    // des `detailDeLaSeance` (la même fonction que l'écran de détail), une séance en cours n'y est pas. Lu à part de `semaineDe` (les records
    // coûtent un passage sur l'historique, et Progression lit `semaineDe` sans en avoir besoin).
    // `{ volume_kg, volume_texte, duree_min | null, records, nonComptees, parSeance: { id: { duree_min | null, records } } }`
    function resumeDeLaSemaine(c, seances) {
      var out = { volume_kg: 0, volume_texte: '', duree_min: null, records: 0, nonComptees: 0, parSeance: {} };
      (seances || []).forEach(function (s) {
        if (!s || !s.id || s.statut === 'en_cours') return;
        var d = detailDeLaSeance(c, s, c.seriesDe(s.id));
        if (!d) return;
        out.volume_kg += Number(d.volume_kg) || 0;
        if (typeof d.duree_min === 'number') out.duree_min = (out.duree_min || 0) + d.duree_min;
        out.records += d.records || 0;
        out.nonComptees += Number(d.non_comptees) || 0;
        out.parSeance[s.id] = { duree_min: typeof d.duree_min === 'number' ? d.duree_min : null, records: d.records || 0 };
      });
      out.volume_texte = Modele.tonnesTexte(out.volume_kg);
      return out;
    }
    // Navigation PR 2 (20/12/2026) — « Mes chiffres » : la durée et le volume de CHAQUE semaine, les `n` dernières (la semaine de
    // `aujourdhui` comprise, la plus ancienne d'abord), pour le graphique du Profil. Aucun calcul propre : la durée d'une séance est
    // `Modele.dureeDeSeanceMin`, son volume `Bilan.volumeDetail` (la charge effective, une seule), les mêmes que `detailDeLaSeance` ; les
    // records, eux, ne sont pas lus (le graphique ne les montre pas). Une séance en cours n'y est pas ; une semaine sans séance vaut 0.
    // `[{ lundi: Date, duree_min, volume_kg, seances }]`.
    function chiffresParSemaine(c, aujourdhui, n) {
      var lundi = Semaine.bornesSemaine(aujourdhui || new Date());
      if (!lundi) return [];
      var out = [], courant = lundi.lundi;
      for (var k = 0; k < n; k++) {
        var b = Semaine.bornesSemaine(courant);
        var jours = Semaine.repartirParJour(c.seances, b.lundi);
        var duree = 0, volume = 0, nb = 0;
        jours.forEach(function (j) {
          j.seances.forEach(function (s) {
            if (!s || !s.id || s.statut === 'en_cours') return;
            nb++;
            var d = Modele.dureeDeSeanceMin(s.debut, s.fin, s.gestes);
            if (typeof d === 'number') duree += d;
            volume += Number(Bilan.volumeDetail(c.seriesDe(s.id) || [], contexteDeCharge(c, s.debut)).kg) || 0;
          });
        });
        out.unshift({ lundi: b.lundi, duree_min: duree, volume_kg: Math.round(volume * 100) / 100, seances: nb });
        courant = Semaine.decalerSemaine(b.lundi, -1).lundi;
      }
      return out;
    }
    // 222 — le volume d'une FENÊTRE de jours (le radar de Volume : 7/30/90 jours contre les précédents) : `{ seances, series,
    // bilan, zones }`, par le même calcul que la semaine.
    function fenetreDe(c, fenetre) {
      var seances = (c.seances || []).filter(function (s) { return s && s.debut && Periode.dans(s.debut, fenetre); });
      return volumeDe(c, seances);
    }

    // ── 145 (ECRAN-SAISIE §7 quater.7) — « Tes échelles cette semaine » ──────
    //
    // Les exercices D'ÉCHELLE (le catalogue : `Modele.echelleDe`) travaillés pendant la semaine qui commence à `lundi`
    // (lundi → dimanche, heure locale — comme `semaineDe`), leurs séries de travail (`Modele.estTravail`) de cette
    // semaine et de la semaine d'avant, et la MARCHE FRANCHIE : la première série de travail de la vie sur un rang plus
    // haut que tout ce qui précédait la semaine. Rend, l'échelle travaillée le plus récemment d'abord :
    //   `[{ echelle, derniere, exercices: { slug: { semaine: [séries], avant: [séries] } },
    //       nouvelle: { slug, ancienne: { slug, series } | null } | null }]`
    // `exercices` ne porte que les exercices travaillés cette semaine ; `nouvelle.ancienne.series` : les séries de
    // travail de la dernière séance de l'ancienne marche avant la semaine. Rien de la semaine sans exercice d'échelle :
    // `[]`. Une séance en cours n'y est pas. Le fait ne formate rien et ne juge rien : l'app écrit les meilleures séries
    // par le formateur unique, `Modele.vueEchellesDeLaSemaine` compose la carte.
    function echellesDeLaSemaine(c, lundi) {
      var b = Semaine.bornesSemaine(lundi);
      if (!b) return [];
      var avant = Semaine.decalerSemaine(b.lundi, -1);
      var index = Modele.indexerExercices(c.exercices || []);
      var enCours = {};
      (c.seances || []).forEach(function (s) { if (s && s.id && s.statut === 'en_cours') enCours[s.id] = true; });
      var datees = seancesDatees(c).filter(function (s) { return !enCours[s.id]; }).slice().sort(function (x, y) {
        return new Date(x.debut) - new Date(y.debut);
      });
      var parEchelle = {}, ordre = [];
      datees.forEach(function (s) {
        var d = new Date(s.debut);
        if (d > b.dimanche) return;
        var zone = d >= b.lundi ? 'semaine' : d >= avant.lundi ? 'avant' : 'ancien';
        var duJour = {};
        (s.series || []).forEach(function (x) {
          var exo = x && x.exercise_slug ? index[x.exercise_slug] : null;
          var E = exo ? Modele.echelleDe(exo) : null;
          if (E === null || !Modele.estTravail(x)) return;
          var r = parEchelle[E];
          if (!r) { r = parEchelle[E] = { echelle: E, derniere: null, exercices: {}, avantLaSemaine: {} }; ordre.push(E); }
          var slug = x.exercise_slug;
          if (zone === 'semaine') {
            var e = r.exercices[slug] || (r.exercices[slug] = { semaine: [], avant: [], derniere: null });
            e.semaine.push(x);
            e.derniere = s.debut;
            if (r.derniere === null || new Date(s.debut) > new Date(r.derniere)) r.derniere = s.debut;
          } else {
            (duJour[E + '|' + slug] = duJour[E + '|' + slug] || { E: E, slug: slug, debut: s.debut, series: [] }).series.push(x);
            if (zone === 'avant') {
              var e2 = r.exercices[slug] || (r.exercices[slug] = { semaine: [], avant: [], derniere: null });
              e2.avant.push(x);
            }
          }
        });
        // La dernière séance de chaque exercice AVANT la semaine (la séance d'avant remplace la précédente).
        Object.keys(duJour).forEach(function (k) { parEchelle[duJour[k].E].avantLaSemaine[duJour[k].slug] = duJour[k]; });
      });
      var out = [];
      ordre.forEach(function (E) {
        var r = parEchelle[E];
        if (r.derniere === null) return;
        var travailles = Object.keys(r.exercices).filter(function (s) { return r.exercices[s].semaine.length > 0; });
        var exercices = {};
        travailles.forEach(function (s) { exercices[s] = { semaine: r.exercices[s].semaine, avant: r.exercices[s].avant }; });
        // La marche franchie : un rang plus haut que tout ce qui précédait la semaine (et il y avait un « avant »).
        // À 0 rep, une marche n'est pas franchie (`Modele.travailPasse`).
        var pre = Object.keys(r.avantLaSemaine).filter(function (s) { return r.avantLaSemaine[s].series.some(Modele.travailPasse); });
        var passes = travailles.filter(function (s) { return r.exercices[s].semaine.some(Modele.travailPasse); });
        var nouvelle = null;
        if (pre.length && passes.length) {
          var ancien = Modele.marcheLaPlusHaute(index, pre, function (s) { return r.avantLaSemaine[s].debut; });
          var nouveau = Modele.marcheLaPlusHaute(index, passes, function (s) { return r.exercices[s].derniere; });
          if (Modele.estPlusHaute(index, nouveau, ancien)) {
            nouvelle = { slug: nouveau, ancienne: { slug: ancien, series: r.avantLaSemaine[ancien].series } };
          }
        }
        out.push({ echelle: E, derniere: r.derniere, exercices: exercices, nouvelle: nouvelle });
      });
      return out.sort(function (x, y) { return new Date(y.derniere) - new Date(x.derniere); });
    }

    // ── Ce que les séances savent de la personne (60-2a) ────────────────────
    //
    // QUESTIONNAIRE-COACH-V2 §1 : « rien de ce que les séries savent n'est
    // DEMANDÉ : c'est MONTRÉ ». L'écran « Ce que je sais » et l'écran « Temps et
    // matériel » (la durée habituelle) lisent ce fait-ci, une fois : aucun écran
    // ne recompte ses séances.
    //
    //   · `seances`, `depuis` : toutes les séances terminées (une randonnée est
    //     une séance) et la date de la première ;
    //   · `rythme` : les séances des 84 derniers jours ÷ 12 semaines, arrondi au
    //     plus proche — `null` sous 1 par semaine ;
    //   · `dureeMin` : la MÉDIANE des durées (fin − début) des séances DE
    //     MUSCULATION (122, la règle du 119) des 84 derniers jours qui ONT une
    //     heure de fin, arrondie à 5 min — `null`
    //     sans durée. Les séances importées n'en ont pas toujours : on ne leur
    //     en invente pas (`Moteur.finEffective` est une borne de zone, pas une
    //     durée) ;
    //   · `maximums` : la charge la plus lourde de chacune des barres demandées
    //     (`barres` : des slugs, dans l'ordre voulu), par la fonction des records
    //     (MOTEUR §9.23) — celle de la page d'exercice ; seulement les barres
    //     faites ;
    //   · `autres` : les noms (catalogue, en minuscules) des SORTIES — le cardio
    //     (`Modele.estExerciceSortie`, 133 : jamais un étirement), hors ce qui
    //     porte un muscle — faites dans ces 84 jours, trois au plus, les plus
    //     fréquentes d'abord.
    //
    // `aujourdhui` : le jour de l'ouverture, passé (jamais l'horloge).
    var JOURS_DU_RYTHME = 84, PAS_DE_DUREE = 5, AUTRES_MAX = 3;
    var MS_PAR_MINUTE = 60000;
    function ceQueJeSais(c, aujourdhui, barres) {
      var index = c.catalogue();
      var seances = (c.seances || []).filter(function (s) {
        return s && s.debut && !isNaN(new Date(s.debut).getTime());
      });
      var premiere = null;
      seances.forEach(function (s) {
        var d = new Date(s.debut);
        if (!premiere || d < premiere) premiere = d;
      });

      var fenetre = Periode.fenetres(JOURS_DU_RYTHME, aujourdhui).courante;
      var recentes = seances.filter(function (s) { return Periode.dans(s.debut, fenetre); });
      // LE RYTHME est `habitudes(c).seances_par_semaine` (câblage P6, 12/12/2026) : la médiane des semaines où la personne s'est entraînée,
      // jamais une seconde définition (séances des 84 jours ÷ 12 : les semaines d'arrêt et les activités hors musculation la tiraient vers le bas).
      var habituelles = habitudes(c);
      var parSemaine = habituelles && habituelles.seances_par_semaine ? habituelles.seances_par_semaine : 0;

      var durees = [];
      recentes.forEach(function (s) {
        if (!s.fin) return;
        // 122 (suite du 119, audit du 16/10/2026) — LA DURÉE HABITUELLE EST CELLE DES SÉANCES DE MUSCULATION
        // (`Semaine.estSeanceDeMusculation`, la règle de « à la salle ») : une randonnée de 2 h ou une séance
        // d'escalade ne la tirent plus. Le nombre de séances et le rythme, eux, comptent toujours les sorties.
        if (!Semaine.estSeanceDeMusculation(c.seriesDe ? c.seriesDe(s.id) : [], index)) return;
        var minutes = Modele.dureeDeSeanceMs(s.debut, s.fin, s.gestes) / MS_PAR_MINUTE;
        if (isFinite(minutes) && minutes > 0) durees.push(minutes);
      });
      var mediane = Modele.mediane(durees);
      var arrondie = mediane === null ? null : Math.round(mediane / PAS_DE_DUREE) * PAS_DE_DUREE;

      var maximums = [];
      (barres || []).forEach(function (slug) {
        var pour = seancesDuSlug(c, slug);
        if (!pour.length) return;
        var lourde = Modele.recordsDeLExercice(pour, aujourdhui, Modele.optionsDeRecord(index[slug] || null)).lourde;
        if (lourde && lourde.charge > 0) maximums.push({ slug: slug, charge: lourde.charge });
      });

      var comptes = {};
      recentes.forEach(function (s) {
        var deja = {};
        c.seriesDe(s.id).forEach(function (x) {
          if (!x || !Modele.estTravail(x) || deja[x.exercise_slug]) return;
          var exo = index[x.exercise_slug];
          if (!Modele.estExerciceSortie(exo) || Semaine.porteDuVolume(exo)) return;
          deja[x.exercise_slug] = true;
          comptes[x.exercise_slug] = (comptes[x.exercise_slug] || 0) + 1;
        });
      });
      var autres = Object.keys(comptes).map(function (slug) {
        return { nom: Modele.nomCourt(Modele.nommer(index, slug)), fois: comptes[slug] };
      }).sort(function (a, b) {
        return b.fois - a.fois || a.nom.localeCompare(b.nom, 'fr');
      }).slice(0, AUTRES_MAX).map(function (a) { return a.nom; });

      return {
        seances: seances.length,
        depuis: premiere,
        rythme: parSemaine >= 1 ? parSemaine : null,
        dureeMin: arrondie !== null && arrondie >= PAS_DE_DUREE ? arrondie : null,
        maximums: maximums,
        autres: autres
      };
    }

    // ── Le programme déduit (60-3, QUESTIONNAIRE-COACH-V2 §5) ────────────────
    //
    // Les séances qui reviennent : la RÈGLE vit dans `routines.js`
    // (`seancesQuiReviennent`) ; ce module lui assemble ses faits — les séances
    // avec leurs séries (`seancesAvecSeries`, le même groupement que le bilan,
    // AVEC SON MÉMO : une correction qui garde le nombre de séances et de séries
    // n'y entre qu'au prochain chargement, comme pour le bilan), leur titre (lu
    // à chaque appel), et la mesure du catalogue de chaque exercice. La règle
    // elle-même n'a pas de mémo : la feuille la lit une fois, à l'ouverture.
    function programmeDeduit(c, gardeSesReculs) {
      var index = c.catalogue() || {}, mesures = {}, titres = {};
      Object.keys(index).forEach(function (slug) { mesures[slug] = index[slug] ? index[slug].mesure || null : null; });
      (c.seances || []).forEach(function (s) { if (s && s.id) titres[s.id] = s.titre === undefined ? null : s.titre; });
      var seances = seancesAvecSeries(c).map(function (s) {
        return { id: s.id, debut: s.debut, titre: titres[s.id] === undefined ? null : titres[s.id], series: s.series };
      });
      return racine.THRoutines.seancesQuiReviennent(seances, mesures, index, gardeSesReculs);
    }

    // ── La dernière séance de la personne (66D, QUESTIONNAIRE-COACH-V2 §5 quater.5) ──
    //
    // Le début de sa séance datée la plus récente (`seancesAvecSeries`, avec son mémo) : là où finit SA
    // fenêtre (`Routines.fenetreDeLaPersonne`), celle de l'historique des exercices et des habitudes — et, pour
    // « Construis-le-moi », la semaine jusqu'à laquelle le fait du coach se lit. `null` sans séance datée.
    function seancesDatees(c) {
      return seancesAvecSeries(c).filter(function (s) { return s && s.debut && !isNaN(new Date(s.debut).getTime()); });
    }
    // Ce qu'elle a fait, séance par séance, dans sa fenêtre : `[{ debut, signature }]` (`Routines.signatureDeSeance`), de la plus ancienne à la plus récente. Une séance sans signature n'y est pas.
    function signaturesDesSeances(c) {
      var index = c.catalogue() || {}, mesures = {}, Routines = racine.THRoutines, datees = seancesDatees(c);
      if (!datees.length) return [];
      Object.keys(index).forEach(function (slug) { mesures[slug] = index[slug] ? index[slug].mesure || null : null; });
      var fenetre = Routines.fenetreDeLaPersonne(derniereSeance(c));
      return datees.filter(function (s) { return Periode.dans(s.debut, fenetre); })
        .map(function (s) { return { debut: s.debut, signature: Routines.signatureDeSeance(s, mesures) }; })
        .filter(function (s) { return s.signature !== null; })
        .sort(function (a, b) { return new Date(a.debut) - new Date(b.debut); });
    }
    function derniereSeance(c) {
      var datees = seancesDatees(c);
      if (!datees.length) return null;
      return datees.reduce(function (m, s) { return new Date(s.debut) > new Date(m) ? s.debut : m; }, datees[0].debut);
    }

    // PR 6 des mots — LES DATES de la fenêtre de la personne (« du 19 juil. au 10 oct. ») : la fenêtre de `Routines.fenetreDeLaPersonne`, les
    // 84 jours qui finissent à SA dernière séance, rendue en jours « AAAA-MM-JJ » ; `null` sans séance datée. Un fait : l'écran la nomme.
    function datesDeLaFenetre(c) {
      var derniere = derniereSeance(c);
      if (!derniere) return null;
      var f = racine.THRoutines.fenetreDeLaPersonne(derniere), P = racine.THPeriode;
      return { debut: P.jourISO(f.debut), fin: P.jourISO(f.fin) };
    }

    // Q47 (02/12/2026, MOTEUR §9.37 bis) — L'ANCIENNETÉ DES EXERCICES : `{ slug: true }` de ceux qui ont une série de travail dans les
    // 4 DERNIÈRES SEMAINES (28 jours qui finissent à SA dernière séance, comme `historiqueDesExercices`). Le générateur les passe AVANT
    // le reste de l'historique ; il ne retire rien (60-1 : un exercice déjà fait n'est jamais rétrogradé). `{}` sans séance datée.
    var SEMAINES_RECENTES = 4;
    function recentsDesExercices(c) {
      var datees = seancesDatees(c);
      if (!datees.length) return {};
      var fin = racine.THRoutines.fenetreDeLaPersonne(derniereSeance(c)).fin;
      var fenetre = racine.THPeriode.fenetres(SEMAINES_RECENTES * 7, fin).courante;
      var recents = {};
      datees.forEach(function (s) {
        if (!Periode.dans(s.debut, fenetre)) return;
        (s.series || []).forEach(function (x) {
          if (x && x.exercise_slug && Modele.estTravail(x)) recents[x.exercise_slug] = true;
        });
      });
      return recents;
    }

    // ── L'historique du programme construit (60-4, QUESTIONNAIRE-COACH-V2 §5 bis) ──
    //
    // Par exercice, le nombre de SÉANCES où il a au moins une série de travail, sur la fenêtre de la personne : les
    // 84 jours qui finissent à SA dernière séance (`Routines.fenetreDeLaPersonne`, la même que le programme déduit —
    // jamais « aujourd'hui »). Le générateur (`Generateur.generer`) en tire l'ordre de ses candidats : le plus fait
    // d'abord, et un exercice déjà fait n'est jamais rétrogradé par le matériel. Les séances sont celles du bilan
    // (`seancesAvecSeries`, avec son mémo) ; la série de travail, la définition unique (`Modele.estTravail`).
    function historiqueDesExercices(c) {
      var datees = seancesDatees(c);
      if (!datees.length) return {};
      var fenetre = racine.THRoutines.fenetreDeLaPersonne(derniereSeance(c));
      var compte = {};
      datees.forEach(function (s) {
        if (!Periode.dans(s.debut, fenetre)) return;
        var vus = {};
        (s.series || []).forEach(function (x) {
          if (!x || !x.exercise_slug || vus[x.exercise_slug] || !Modele.estTravail(x)) return;
          vus[x.exercise_slug] = true;
          compte[x.exercise_slug] = (compte[x.exercise_slug] || 0) + 1;
        });
      });
      return compte;
    }

    // 16/11/2026 (« Essayer la marche », MOTEUR §9.17 bis delta) — LES MARCHES TENUES : pour chaque exercice, le nombre de séances
    // (sur la fenêtre de `historiqueDesExercices`) où il a été TENU au sens de `Moteur.marcheTenue` (au moins 2 séries de travail,
    // chacune à au moins max(3, min(5, bas)) reps ; le bas de zone d'une séance passée n'est pas connu : 5). Le générateur ne
    // compte une marche comme acquise que tenue : un essai raté ne fait pas monter le programme.
    function marchesTenues(c) {
      var datees = seancesDatees(c);
      if (!datees.length) return {};
      var fenetre = racine.THRoutines.fenetreDeLaPersonne(derniereSeance(c));
      var compte = {};
      datees.forEach(function (s) {
        if (!Periode.dans(s.debut, fenetre)) return;
        var parSlug = {};
        (s.series || []).forEach(function (x) {
          if (!x || !x.exercise_slug) return;
          (parSlug[x.exercise_slug] = parSlug[x.exercise_slug] || []).push(x);
        });
        Object.keys(parSlug).forEach(function (slug) {
          if (Moteur.marcheTenue({ series: parSlug[slug], bas: null })) compte[slug] = (compte[slug] || 0) + 1;
        });
      });
      return compte;
    }

    // 23/12/2026 — CE QUE LES SÉANCES DISENT DE CHAQUE MARCHE, sur TOUT l'historique (« tes dips du 2 juin » restent un fait) : par exercice d'une échelle,
    // `{ date, reps, duree, tenue, meilleure: { charge, reps, date } }` — la date de la séance la plus récente, la plus longue série en reps et en secondes, si
    // une séance l'a TENU (`Moteur.marcheTenue`), et sa série la plus lourde. Seulement des séries de travail. Lu par `Modele.ouEnEstPourFigure`, pour le
    // chat et pour le programme : les deux lisent les mêmes faits.
    function faitsDesMarches(c) {
      var index = Modele.indexerExercices(c.exercices || []), out = {};
      seancesDatees(c).forEach(function (s) {
        var parSlug = {};
        (s.series || []).forEach(function (x) {
          if (x && x.exercise_slug && Modele.echelleDe(index[x.exercise_slug]) !== null && Modele.estTravail(x)) (parSlug[x.exercise_slug] = parSlug[x.exercise_slug] || []).push(x);
        });
        Object.keys(parSlug).forEach(function (slug) {
          var f = out[slug] || (out[slug] = { date: null, reps: null, duree: null, tenue: false, meilleure: null });
          if (f.date === null || new Date(s.debut) > new Date(f.date)) f.date = s.debut;
          parSlug[slug].forEach(function (x) {
            if (typeof x.reps === 'number') f.reps = Math.max(f.reps || 0, x.reps);
            if (typeof x.duree_s === 'number') f.duree = Math.max(f.duree || 0, x.duree_s);
          });
          var lourde = Modele.serieLaPlusLourde(parSlug[slug].map(function (x) { return { charge: x.charge_kg, reps: x.reps, jour: s.debut }; })
            .concat(f.meilleure ? [{ charge: f.meilleure.charge, reps: f.meilleure.reps, jour: f.meilleure.date }] : []));
          if (lourde) f.meilleure = { charge: lourde.charge, reps: lourde.reps, date: lourde.jour };
          if (!f.tenue && Moteur.marcheTenue({ series: parSlug[slug], bas: null })) f.tenue = true;
        });
      });
      return out;
    }

    // 188-2 (MOTEUR §9.27 bis) — LES CHUTES DE REPS d'un exercice : pour chacune de ses `n` dernières séances qui ont au moins trois
    // séries de travail à la MÊME charge pour la 1re et la 3e (sinon la baisse n'est pas celle de la fatigue), la part de reps
    // perdue de la série 1 à la série 3, `(reps1 − reps3) / reps1`. Les plus récentes d'abord. Une série « ne compte pas » est
    // écartée. Un fait : la règle du repos (`Moteur.reposAConseiller`) le lit, elle ne le recalcule pas.
    // 229 — LE JOUR CIVIL d'un début de séance, lu une fois : les faits du jour (douleurs, échecs, mobilité…) parcourent tout
    // l'historique à chaque geste, et le jour civil (calendrier local) coûte cher ×627. Même entrée, même jour : rien ne change.
    var memoJours = {}, nJours = 0;
    function jourDeLaSeance(debut) {
      if (Object.prototype.hasOwnProperty.call(memoJours, debut)) return memoJours[debut];
      if (nJours > 20000) { memoJours = {}; nJours = 0; }
      nJours++;
      return (memoJours[debut] = Moteur.jourCivil(new Date(debut)));
    }
    var memoOrdre = { liste: null, n: -1, triees: [] };
    function seancesDuPlusRecent(seances) {
      var l = seances || [];
      if (memoOrdre.liste === l && memoOrdre.n === l.length) return memoOrdre.triees;
      var triees = l.map(function (s) { return { s: s, t: s && s.debut ? Date.parse(s.debut) : NaN }; })
        .filter(function (o) { return !isNaN(o.t); }).sort(function (a, b) { return b.t - a.t; }).map(function (o) { return o.s; });
      memoOrdre = { liste: l, n: l.length, triees: triees };
      return triees;
    }
    function chutesDeReps(c, slug, n) {
      // Lu SANS le mémo des séances (`seancesAvecSeries`, clé = nombre de séances et de séries) : une série corrigée après coup
      // (mêmes comptes) doit changer la chute. On lit les séances de la plus récente à la plus ancienne, et on s'arrête à `n`.
      // 229 — l'ORDRE des séances (le plus récent d'abord) se garde tant que la liste des séances est la même (même tableau, même
      // longueur) : il ne dépend d'aucune série, la règle ci-dessus tient. Avant, chaque exercice de chaque geste retriait tout
      // l'historique (627 séances : plusieurs secondes par série validée sur un téléphone).
      var datees = seancesDuPlusRecent(c.seances);
      var sortie = [];
      for (var i = 0; i < datees.length && sortie.length < n; i++) {
        var travail = Modele.trierParRang((c.seriesDe(datees[i].id) || []).filter(function (x) {
          return x && x.exercise_slug === slug && Modele.estTravail(x) && !Modele.estHorsCalcul(x) && Number(x.reps) > 0;
        }));
        if (travail.length < 3) continue;
        travail = travail.map(function (x, k) { return { x: x, k: k }; }).sort(function (a, b) {
          var ra = typeof a.x.rang === 'number' ? a.x.rang : a.k, rb = typeof b.x.rang === 'number' ? b.x.rang : b.k;
          return ra - rb;
        }).map(function (o) { return o.x; });
        var s1 = travail[0], s3 = travail[2];
        if (Math.abs((Number(s3.charge_kg) || 0) - (Number(s1.charge_kg) || 0)) > 1e-9) continue;
        sortie.push(Math.round((Number(s1.reps) - Number(s3.reps)) / Number(s1.reps) * 10000) / 10000);
      }
      return sortie;
    }

    // 233 (MOTEUR §9.27 ter) — LE REPOS RÉEL d'un exercice : pour ses `n` dernières séances qui ont au moins deux séries de travail
    // VALIDÉES (`validee_a`), le temps qui sépare deux séries du MÊME exercice (la médiane de la séance), puis l'habituel (la médiane
    // de ces séances). Pas la valeur du minuteur : dans un superset, 90 s de minuteur peuvent faire ~3 min réelles. Une seule
    // fonction (`Moteur.reposReel`, l'arithmétique) ; ce fait ne fait que ranger les séries par séance. Rend
    // `{ parSeance, habituel }` (`habituel` nul sans mesure : une série importée n'a pas de `validee_a`, on ne devine pas).
    function reposReelsDe(c, slug, n) {
      var datees = seancesDuPlusRecent(c.seances);
      var parSeance = [];
      for (var i = 0; i < datees.length && parSeance.length < n; i++) {
        var lignes = (c.seriesDe(datees[i].id) || []).filter(function (x) { return x && x.exercise_slug === slug; });
        if (lignes.filter(function (x) { return !!x.validee_a; }).length < 2) continue;
        parSeance.push(Modele.trierParRang(lignes));
      }
      return Moteur.reposReelHabituel(parSeance);
    }

    // 23/12/2026 (MOTEUR §9.18, delta « la vraie durée ») — LE TEMPS PAR SÉRIE des dernières séances : `Moteur.tempsParSerie` fait le calcul, ce fait range les
    // écarts. Comptent : les séances terminées d'une routine qui existe encore, depuis `MESURE_PAR_SERIE.jours`, hors périodes allégées et hors « J'ai peu de
    // temps » ; dans chacune, deux séries validées qui se suivent d'un exercice de la routine, ni en superset (validées en rafale), ni au temps. Le repos prévu
    // est celui de la routine (`Moteur.structureDeRoutine`, la même que la durée). `o` : `{ routines, allegees, maintenant }`. Rend des secondes, ou `null`.
    function tempsParSerie(c, o) {
      var M = Moteur.MESURE_PAR_SERIE, repos = {}, fin = new Date(o.maintenant).getTime(), parSeance = [];
      (o.routines || []).forEach(function (r) {
        if (!r || !r.id) return;
        repos[r.id] = {};
        Moteur.structureDeRoutine(r.exercices, c.catalogue).forEach(function (e) {
          if (e.groupe === null && !Moteur.enDuree(e)) repos[r.id][e.slug] = e.repos;
        });
      });
      var datees = seancesDuPlusRecent(c.seances);
      for (var i = 0; i < datees.length && parSeance.length < M.seances; i++) {
        var s = datees[i], prevu = repos[s.routine_id];
        if (fin - Date.parse(s.debut) > M.jours * 86400000) break;
        if (!s.fin || !prevu || Moteur.dansPeriodes(o.allegees, Moteur.jourCivil(s.debut)) ||
            (Array.isArray(s.gestes) && s.gestes.some(function (g) { return g && g.geste === 'raccourci'; }))) continue;
        var ecarts = ecartsDeLaSeance(c.seriesDe(s.id) || [], prevu);
        if (ecarts.length) parSeance.push(ecarts);
      }
      return Moteur.tempsParSerie(parSeance);
    }
    function ecartsDeLaSeance(series, prevu) {
      var par = {}, sortie = [];
      series.forEach(function (x) {
        if (!x || !x.validee_a || !Modele.estTravail(x) || x.groupe_superset || prevu[x.exercise_slug] === undefined) return;
        (par[x.exercise_slug] = par[x.exercise_slug] || []).push(Date.parse(x.validee_a));
      });
      Object.keys(par).forEach(function (slug) {
        par[slug].sort(function (a, b) { return a - b; }).forEach(function (t, i, l) {
          if (i) sortie.push({ ecart: Math.round((t - l[i - 1]) / 1000), repos: prevu[slug] });
        });
      });
      return sortie;
    }

    // ── Les habitudes (66C, QUESTIONNAIRE-COACH-V2 §5 quater.2) ──
    //
    // Sur la fenêtre du programme déduit (`Routines.fenetreDeLaPersonne` : les 84 jours qui finissent à la DERNIÈRE
    // séance, jamais « aujourd'hui »). Une séance COMPTE si elle a la signature du programme déduit
    // (`Routines.signatureDeSeance`, lue au même endroit, jamais recopiée). Les séries comptées ensuite : la série de
    // travail (`Modele.estTravail`) ; jamais une série qui ne porte pas de volume (`Semaine.porteDuVolume` : le cardio,
    // un étirement — 133b).
    //   · `seances_par_semaine` : la médiane, sur les semaines (lundi → dimanche, heure locale) qui ont au moins une
    //     séance comptée, du nombre de séances comptées ;
    //   · `taille_de_seance` : la médiane du nombre de séries de travail par séance comptée ;
    //   · `reps[slug]` : la médiane des reps (plus de 0) de ses séries de travail ;
    //   · `series[slug]` : la médiane, sur les séances comptées où il a une série de travail, de leur nombre.
    // La médiane : `Modele.mediane`, arrondie comme le programme déduit (`Routines.arrondiDeduit`, .5 vers le haut).
    // `null` sans séance comptée. Convention de l'app (K) : aucune donnée publiée ne définit « habituel ».
    function habitudes(c) {
      var Routines = racine.THRoutines;
      var index = c.catalogue() || {}, mesures = {};
      Object.keys(index).forEach(function (slug) { mesures[slug] = index[slug] ? index[slug].mesure || null : null; });
      var datees = seancesDatees(c);
      if (!datees.length) return null;
      var fenetre = Routines.fenetreDeLaPersonne(derniereSeance(c));
      var comptees = datees.filter(function (s) {
        return Periode.dans(s.debut, fenetre) && Routines.signatureDeSeance(s, mesures) !== null;
      });
      if (!comptees.length) return null;
      var mediane = function (v) { return Routines.arrondiDeduit(Modele.mediane(v)); };
      var parSemaine = {}, tailles = [], reps = {}, series = {};
      comptees.forEach(function (s) {
        var lundi = Semaine.bornesSemaine(s.debut).lundi.getTime();
        parSemaine[lundi] = (parSemaine[lundi] || 0) + 1;
        var n = 0, parExo = {};
        (s.series || []).forEach(function (x) {
          if (!x || !x.exercise_slug || !Modele.estTravail(x)) return;
          var f = index[x.exercise_slug];
          // 133b (22/10/2026) — une série qui ne porte pas de volume (le cardio, un étirement) n'est pas une habitude
          // de musculation : la règle du volume, pas celle de la sortie (un étirement n'est plus une sortie).
          if (f && !Semaine.porteDuVolume(f)) return;
          n++;
          parExo[x.exercise_slug] = (parExo[x.exercise_slug] || 0) + 1;
          var r = x.reps === null || x.reps === undefined || x.reps === '' ? NaN : Number(x.reps);
          if (isFinite(r) && r > 0) (reps[x.exercise_slug] || (reps[x.exercise_slug] = [])).push(r);
        });
        tailles.push(n);
        Object.keys(parExo).forEach(function (slug) { (series[slug] || (series[slug] = [])).push(parExo[slug]); });
      });
      var medianes = function (o) {
        var sortie = {};
        Object.keys(o).sort().forEach(function (slug) { sortie[slug] = mediane(o[slug]); });
        return sortie;
      };
      return {
        seances_par_semaine: mediane(Object.keys(parSemaine).map(function (k) { return parSemaine[k]; })),
        seances: comptees.length,
        taille_de_seance: mediane(tailles),
        reps: medianes(reps),
        series: medianes(series)
      };
    }

    // ── 60-4 — Les séances faites depuis les routines d'un dossier (la carte « Passer en cycles », MOTEUR §9.22) ──
    //
    // Le nombre de séances TERMINÉES, commencées à partir de `depuis` (la date de création du programme), qui portent
    // l'une des routines de `idsRoutines` (`routine_id`) et au moins une série de travail. Le dossier n'est pas dans la
    // séance : l'appartenance se lit sur les routines d'AUJOURD'HUI (supprimer une routine fait perdre le lien à ses
    // séances, `ON DELETE SET NULL`). Sans date lisible ou sans routine, zéro.
    function seancesDesRoutines(c, idsRoutines, depuis) {
      var ids = {};
      (idsRoutines || []).forEach(function (id) { if (id) ids[id] = true; });
      // `new Date(null)` est le 1ᵉʳ janvier 1970 : une date absente ne veut pas dire « depuis toujours ».
      var t0 = depuis === null || depuis === undefined || depuis === '' ? NaN : new Date(depuis).getTime();
      if (isNaN(t0)) return 0;
      return (c.seances || []).filter(function (s) {
        if (!s || !s.routine_id || !ids[s.routine_id] || !s.debut) return false;
        if (new Date(s.debut).getTime() < t0) return false;
        return (c.seriesDe(s.id) || []).some(function (x) { return Modele.estTravail(x); });
      }).length;
    }

    // 24/12/2026 (la même carte, dès la création) — CE QU'ON SAIT DÉJÀ DE CES EXERCICES : par `slug`, ses séances terminées avec au moins une série de
    // travail dans les `jours` derniers jours avant `aujourdhui`, et l'étendue en jours entre la première et la dernière. Un fait ; les seuils sont au
    // générateur (`Generateur.carteCycles`).
    function seancesRecentesDe(c, slugs, jours, aujourdhui) {
      var vus = {};
      (slugs || []).forEach(function (s) { vus[s] = []; });
      seancesTerminees(c).forEach(function (s) {
        var n = racine.THProfil.joursDepuis(s.debut, aujourdhui);
        if (n === null || n < 0 || n > jours) return;
        var ici = {};
        (c.seriesDe(s.id) || []).forEach(function (x) {
          if (x && Array.isArray(vus[x.exercise_slug]) && !ici[x.exercise_slug] && Modele.estTravail(x)) { ici[x.exercise_slug] = true; vus[x.exercise_slug].push(n); }
        });
      });
      return Object.keys(vus).map(function (slug) {
        var l = vus[slug];
        return { slug: slug, seances: l.length, jours: l.length ? Math.max.apply(null, l) - Math.min.apply(null, l) : 0 };
      });
    }

    // ── 99 (MOTEUR §9.24) — LA SEMAINE DU PROGRAMME : ce qui a été fait ─────
    //
    // La semaine qui déraille lit ici ce qui a été FAIT : les séances des 14 derniers jours (le jour civil, la
    // routine, les exercices de leurs séries de travail — la récupération et « a eu lieu ») et le volume de la
    // semaine par muscle (la règle du volume, `Semaine.volumeParMuscle`). `enCours` : la séance en cours, si elle
    // existe (elle a lieu). `jour` : 'AAAA-MM-JJ', passé (jamais l'horloge).
    var JOURS_DE_RECUPERATION = 14;
    function semaineDuProgramme(c, jour, enCours) {
      var cc = enCours ? corpusAvecLaSeance(c, enCours) : c;
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(jour || ''));
      if (!m) return { seances: [], volume: {} };
      var j0 = new Date(+m[1], +m[2] - 1, +m[3]);
      var depuis = Moteur.jourCivil(new Date(j0.getFullYear(), j0.getMonth(), j0.getDate() - JOURS_DE_RECUPERATION));
      var lundi = Moteur.jourCivil(Semaine.bornesSemaine(j0).lundi);
      var seances = [], series = [];
      seancesDEntrainement(cc).forEach(function (s) {
        if (!s.debut) return;
        var js = jourDeLaSeance(s.debut);
        if (!js || js < depuis || js > jour) return;
        var travail = (cc.seriesDe(s.id) || []).filter(function (x) { return x && Modele.estTravail(x); });
        if (js >= lundi) series = series.concat(travail);
        var slugs = {};
        travail.forEach(function (x) { slugs[x.exercise_slug] = true; });
        seances.push({ jour: js, debut: s.debut, routine_id: Modele.routineTenue(s), slugs: Object.keys(slugs) });   // 266 : `debut` (l'annulation d'un choix lit l'instant)
      });
      var volume = {};
      Semaine.volumeParMuscle(series, cc.exercices).forEach(function (v) { volume[v.muscle] = v.series; });
      return { seances: seances, volume: volume };
    }

    // ── Les exercices faits et leur date (`app.js` `calculerDatesExercices`) ──
    //
    // Le tri se fait sur la DERNIÈRE séance où l'exercice apparaît. Un balayage
    // des 28 000 séries, fait UNE FOIS à l'ouverture de l'écran et gardé : le
    // refaire à chaque frappe de la recherche rendrait le champ poussif.
    //
    // ⚠️ L'OUBLI RESTE EXPLICITE, comme avant : `oublierDates()` là où l'écran
    // remettait `datesExercices` à `null` (le corpus a changé, le compte part).
    var datesExercices = null;
    function datesDesExercices(c) {
      var parSeance = {};
      (c.seances || []).forEach(function (s) {
        if (s && s.id && s.debut) parSeance[s.id] = s.debut;
      });
      // PR 6 — un exercice « fait » a au moins une SÉRIE DE TRAVAIL (cardio
      // compris), pas une ligne de n'importe quel type : la définition unique
      // (`Modele.exercicesFaits`), celle de Progression. Sa date est la plus
      // récente de ces séances-là.
      var dates = Modele.exercicesFaits(c.series, parSeance);
      datesExercices = dates;
      return dates;
    }
    function compterExercices(c) {
      var dates = datesExercices || datesDesExercices(c);
      return { total: (c.exercices || []).length, faits: Object.keys(dates).length };
    }
    // 257 (D-C2) — il oublie aussi les séances-avec-séries (`memoSeancesBilan`, clé « nombre de séances | nombre de séries ») : une
    // correction qui garde ces deux nombres (150 → 105 kg) laissait `seriesComptees` sur l'ancienne charge, donc le score de force publié.
    function oublierDates() { datesExercices = null; memoSeancesBilan = { cle: null, liste: [] }; }

    // ── 126 (ECRAN-SAISIE §7 quindecies.11) — les faits de la recherche d'exercice ──
    //
    // « Déjà fait, le plus fait d'abord » demande un NOMBRE DE SÉANCES, pas une date. La même définition de « fait »
    // que partout (`Modele.exercicesFaits` : au moins une série de travail, cardio compris), appliquée séance par
    // séance, sur les séances qui ont un début (celles que `datesDesExercices` compte : un exercice a un nombre si et
    // seulement s'il a une date). Chaque séance : `{ id, debut, routine_id, slugs }`, ses exercices faits dans l'ordre
    // des séries. Un balayage, gardé par la clé « séances | séries » (la même que `seancesAvecSeries`).
    var memoFaitesParSeance = { cle: null, liste: [] };
    function exercicesFaitsParSeance(c) {
      var cle = cleDuCorpus(c);
      if (memoFaitesParSeance.cle !== cle) {
        var liste = [], routineDe = {};
        (c.seances || []).forEach(function (x) { if (x && x.id) routineDe[x.id] = x.routine_id || null; });
        seancesAvecSeries(c).forEach(function (s) {
          if (!s.id || !s.debut) return;
          liste.push({ id: s.id, debut: s.debut, routine_id: routineDe[s.id] || null,
                       slugs: Object.keys(Modele.exercicesFaits(s.series)) });
        });
        memoFaitesParSeance = { cle: cle, liste: liste };
      }
      return memoFaitesParSeance.liste;
    }

    // `{ slug: nombre de séances où il est fait }`, toute l'histoire.
    var memoSeancesParExercice = { cle: null, compte: {} };
    function seancesParExercice(c) {
      var cle = cleDuCorpus(c);
      if (memoSeancesParExercice.cle !== cle) {
        var compte = {};
        exercicesFaitsParSeance(c).forEach(function (s) {
          s.slugs.forEach(function (x) { compte[x] = (compte[x] || 0) + 1; });
        });
        memoSeancesParExercice = { cle: cle, compte: compte };
      }
      return memoSeancesParExercice.compte;
    }

    // Les exercices faits dans les séances passées d'UNE routine (`sessions.routine_id`), le plus fréquent d'abord ;
    // à égalité, le plus récent, puis le slug. `sauf` : l'identifiant de la séance en cours (jamais comptée).
    function exercicesDeLaRoutine(c, routineId, sauf) {
      if (!routineId) return [];
      var compte = {}, dernier = {};
      exercicesFaitsParSeance(c).forEach(function (s) {
        if (s.routine_id !== routineId || (sauf && s.id === sauf)) return;
        s.slugs.forEach(function (x) {
          compte[x] = (compte[x] || 0) + 1;
          if (!dernier[x] || s.debut > dernier[x]) dernier[x] = s.debut;
        });
      });
      return Object.keys(compte).sort(function (a, b) {
        return compte[b] - compte[a] || (dernier[a] < dernier[b] ? 1 : dernier[a] > dernier[b] ? -1 : 0) ||
          (a < b ? -1 : a > b ? 1 : 0);
      });
    }

    // La séance libre : `recents`, les derniers exercices faits, le plus récent d'abord (dans une même séance, le
    // dernier fait d'abord) ; `plusFaits`, les plus faits sur les 3 derniers mois (le nombre de séances), à égalité le
    // plus récent, puis le slug. Les listes entières : l'écran retire ce qui est déjà là, puis en garde 5.
    var MOIS_DES_PLUS_FAITS = 3;
    function exercicesRecents(c, maintenant, sauf) {
      var m = new Date(maintenant || Date.now());
      var depuis = Periode.instantMoisAvant(m, MOIS_DES_PLUS_FAITS);   // MOTEUR §9.51 ter : une date calendaire
      var seances = exercicesFaitsParSeance(c).filter(function (s) { return !(sauf && s.id === sauf); })
        .slice().sort(function (a, b) { return a.debut < b.debut ? 1 : a.debut > b.debut ? -1 : 0; });
      var recents = [], vu = {}, compte = {}, dernier = {};
      seances.forEach(function (s) {
        s.slugs.slice().reverse().forEach(function (x) { if (!vu[x]) { vu[x] = true; recents.push(x); } });
        var t = new Date(s.debut).getTime();
        if (isNaN(t) || t < depuis.getTime() || t > m.getTime()) return;
        s.slugs.forEach(function (x) {
          compte[x] = (compte[x] || 0) + 1;
          if (!dernier[x] || s.debut > dernier[x]) dernier[x] = s.debut;
        });
      });
      var plusFaits = Object.keys(compte).sort(function (a, b) {
        return compte[b] - compte[a] || (dernier[a] < dernier[b] ? 1 : dernier[a] > dernier[b] ? -1 : 0) ||
          (a < b ? -1 : a > b ? 1 : 0);
      });
      return { recents: recents, plusFaits: plusFaits };
    }

    // ── Les faits du jeu (64A, JEU-V1 §8) ───────────────────────────────────
    //
    // L'entrée de `THJeu.etatDuJeu`, assemblée avec ce que ce module sait déjà :
    // les séances terminées (`{ id, debut }`), leurs séries — SEULEMENT celles
    // des séances de `c.seances` (le cache peut porter les séries d'une séance
    // en cours ou orpheline ; `seriesDe` et les exercices faits filtrent déjà
    // ainsi) —, le catalogue, le journal des records, les maximums des barres
    // (`ceQueJeSais`) et le compte des exercices faits.
    //
    // ⚠️ UN SEUL FIL : les faits nourrissent le jeu, ils ne le lisent pas — ce
    // module n'appelle pas le jeu. Les barres des caps ronds sont nommées ICI,
    // une fois (JEU-V1 §5) ; le jeu traite les maximums qu'il reçoit.
    //
    // ── LA SÉANCE EN COURS (64B, JEU-V1 §8, la feuille « Terminer ») ──
    // `enCours = { seance, ligne, lignes }` : le brouillon, sa ligne de séance
    // terminée et ses séries AU FORMAT DES LIGNES ÉCRITES (`Seance.ligneSession`,
    // `Seance.lignes`, calculés par l'écran — aucun convertisseur ici). L'entrée
    // est alors celle qu'on aurait si la séance était terminée : la séance
    // remplace sa copie éventuelle du cache, ses séries remplacent celles que le
    // cache porterait déjà (jamais deux fois), le journal reçoit ses records
    // (`journalDuJour`, ceux que la feuille affiche). Les maximums et les
    // exercices faits se calculent sur un corpus qui l'INCLUT, par une INSTANCE À
    // PART (`creer()`) : les mémos de celle-ci (clé « séances | séries »,
    // `datesExercices` à oubli explicite) ne voient jamais ce corpus-là. Rien
    // n'est écrit. Sans `enCours`, rien ne change.
    // Les barres de « Ce que je sais » (le couché d'abord), écrites une fois dans `THModele` (124).
    var BARRES_DU_JEU = Modele.BARRES_DE_CE_QUE_JE_SAIS;
    function corpusAvecLaSeance(c, enCours) {
      var id = enCours.seance.id;
      return {
        seances: [enCours.ligne].concat((c.seances || []).filter(function (s) { return s && s.id !== id; })),
        series: (c.series || []).filter(function (x) { return x && x.session_id !== id; }).concat(enCours.lignes),
        exercices: c.exercices,
        seriesDe: function (sid) { return sid === id ? enCours.lignes : c.seriesDe(sid); },
        catalogue: c.catalogue,
        journal: c.journal
      };
    }
    // 182 — `sans` (facultatif) : l'identifiant d'une séance que le cache porte déjà (relue après un rechargement en
    // pleine séance) et que l'état « avant » ne doit PAS compter : sinon « avant » la contient, et l'apport de la séance
    // (`Jeu.apport(avant, apres).xp`) vaut 0. Une INSTANCE À PART, sur un corpus sans la séance, ses séries ni ses records.
    function corpusSansLaSeance(c, id) {
      return {
        seances: (c.seances || []).filter(function (s) { return s && s.id !== id; }),
        series: (c.series || []).filter(function (x) { return x && x.session_id !== id; }),
        exercices: c.exercices,
        seriesDe: function (sid) { return sid === id ? [] : c.seriesDe(sid); },
        catalogue: c.catalogue,
        journal: (c.journal || []).filter(function (l) { return !l || l.session_id !== id; })
      };
    }
    // 273 — LES MAXIMUMS DU JEU (les caps ronds, le carnet de jalons) : UNE ENTRÉE PAR EXERCICE CHARGÉ PRATIQUÉ — la
    // mesure `charge_reps`, une charge qu'on soulève (ni une aide, ni un élastique) —, par la plus lourde série de travail
    // (chauffes et reculs exclus, dès 1 rep), sans fenêtre de 12 mois : un cap franchi le reste. `paliers` : la plus lourde
    // série à CHAQUE fois qu'elle a été dépassée, de la plus ancienne à la plus récente (`{ charge, reps, date }`, la date
    // de la séance) ; la première série à atteindre un cap donne sa date. Les barres du questionnaire d'abord, les autres
    // par slug. Les haltères : la charge de la paire (c'est ce qui s'écrit).
    function maximumsDuJeu(seances, series, index, ordre) {
      var debutDe = {};
      seances.forEach(function (s) { debutDe[s.id] = s.debut; });
      var parSlug = {};
      series.forEach(function (x) {
        if (!x || !x.exercise_slug || !Modele.estTravailHorsRecul(x) || Modele.estAutreMachine(x)) return;
        var exo = index[x.exercise_slug];
        if (!exo || exo.mesure !== 'charge_reps' || Modele.natureDeCharge(exo) === 'aide' || exo.equipement === 'elastique') return;
        var charge = Number(x.charge_kg), reps = Number(x.reps);
        if (x.charge_kg === null || x.charge_kg === '' || !(charge > 0) || !(reps >= 1)) return;
        var d = debutDe[x.session_id], t = Date.parse(d);
        (parSlug[x.exercise_slug] = parSlug[x.exercise_slug] || []).push(
          { charge: charge, reps: reps, date: d, t: isNaN(t) ? Infinity : t, v: String(x.validee_a || '') });
      });
      var slugs = Object.keys(parSlug).sort(function (a, b) {
        var ia = ordre.indexOf(a), ib = ordre.indexOf(b);
        if (ia >= 0 || ib >= 0) return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
        return a < b ? -1 : a > b ? 1 : 0;
      });
      return slugs.map(function (slug) {
        var faites = parSlug[slug].sort(function (a, b) { return a.t - b.t || (a.v < b.v ? -1 : a.v > b.v ? 1 : 0); });
        var paliers = [];
        faites.forEach(function (f) {
          if (!paliers.length || f.charge > paliers[paliers.length - 1].charge + 1e-9) {
            paliers.push({ charge: f.charge, reps: f.reps, date: f.date });
          }
        });
        return { slug: slug, charge: paliers[paliers.length - 1].charge, paliers: paliers };
      });
    }

    function faitsDuJeu(c, aujourdhui, enCours, sans) {
      if (sans && !(enCours && enCours.seance)) {
        var dedans = (c.seances || []).some(function (s) { return s && s.id === sans; }) ||
          (c.series || []).some(function (x) { return x && x.session_id === sans; });
        if (dedans) return creer().faitsDuJeu(corpusSansLaSeance(c, sans), aujourdhui);
      }
      var ici = enCours && enCours.seance ? enCours : null;
      var idIci = ici ? ici.seance.id : null;
      var seances = (c.seances || []).filter(function (s) { return s && (!ici || s.id !== idIci); })
        .map(function (s) { return { id: s.id, debut: s.debut }; });
      if (ici) seances.push({ id: idIci, debut: ici.seance.debut });
      var ids = {};
      seances.forEach(function (s) { ids[s.id] = true; });
      var series = (c.series || []).filter(function (x) {
        return x && (!ici || x.session_id !== idIci) && Object.prototype.hasOwnProperty.call(ids, x.session_id);
      });
      var journal = recordsDuJournal(c);
      var avec = null;
      if (ici) {
        series = series.concat(ici.lignes || []);
        journal = journal.concat(journalDuJour(c, ici.seance, null));
        var corpus = corpusAvecLaSeance(c, ici), aPart = creer();
        avec = { exercicesFaits: aPart.compterExercices(corpus).faits };
      }
      return {
        aujourdhui: aujourdhui,
        seances: seances,
        series: series,
        catalogue: c.catalogue(),
        journal: journal,
        // 153 (D) — la plus grande distance d'une série de travail, par sport (course, nage, velo) : le jeu ne lit pas les séries.
        distances: Modele.distancesMaxParSport(series),
        maximums: maximumsDuJeu(seances, series, c.catalogue(), BARRES_DU_JEU),
        exercicesFaits: avec ? avec.exercicesFaits : compterExercices(c).faits
      };
    }

    // ── Le fait des barres du bilan (66A, QUESTIONNAIRE-COACH-V2 §5 ter.2) ──
    //
    // Ce que « Le coach relit ta semaine » montre de chacune des quatre barres,
    // dans l'ordre de la spec. Une barre n'y est que si elle a au moins une
    // série de travail (`Modele.estTravail`) :
    //
    //   · `record` : `{ charge, date }` — `Modele.recordsDeLExercice(...).lourde`,
    //     comme « Ce que je sais » et la page de l'exercice (jamais un estimé) ;
    //     `date` : le jour local `AAAA-MM-JJ` de sa séance ;
    //   · `recent` : la meilleure série de travail des 28 derniers jours (la plus
    //     lourde, puis le plus de reps, puis la plus récente ; au moins 1 rep),
    //     `{ charge, reps, date }`, ou `null` ;
    //   · `semaines` : les semaines (lundi → dimanche, heure locale) des 26
    //     dernières semaines qui ont une série de travail de la barre — de 0 à 26 ;
    //   · `lourdes` : ses séries de travail de 5 reps ou moins sur ces 26 semaines (`Modele.estSerieLourde`, la table unique des
    //     coupures de reps — avant la PR D de « zones de reps », 6 ; mesuré : 6 reps = 12 à 36 % des séries à la barre selon le compte) ;
    //   · `variantes` : les séries de travail, sur ces 26 semaines, des variantes
    //     À LA BARRE — même `mouvement`, `equipement = 'barre'`, autre exercice :
    //     ses frères (`Modele.freresDe`) à la barre.
    //
    // « Les 28 derniers jours » : `Periode.fenetres(28, aujourdhui).courante`, du
    // minuit d'il y a 27 jours à la fin d'aujourd'hui (aujourd'hui compris).
    // « Les 26 dernières semaines » (66A bis, décidé le 10/10/2026) : du lundi
    // d'il y a 25 semaines (`Semaine.decalerSemaine` du lundi de la semaine
    // d'aujourd'hui) à la même fin — 26 semaines du calendrier, jamais 27 : une
    // fenêtre de 182 jours en touchait 27, sauf un dimanche. `semaines`,
    // `lourdes` et `variantes` la lisent toutes les trois.
    // `aujourdhui` : passé (jamais l'horloge).
    var BARRES_DU_BILAN = Modele.BARRES;   // les quatre barres, dans l'ordre de la spec (`THModele`, 124)
    var JOURS_RECENTS = 28, SEMAINES_DU_BILAN = 26;
    function barresDuBilan(c, aujourdhui) {
      var index = c.catalogue() || {};
      var recente = Periode.fenetres(JOURS_RECENTS, aujourdhui).courante;
      var bilan = { debut: Semaine.decalerSemaine(Semaine.bornesSemaine(aujourdhui).lundi, 1 - SEMAINES_DU_BILAN).lundi,
                    fin: recente.fin };
      // Les séries de travail d'un exercice, chacune avec le début de sa séance.
      var travailDe = function (slug) {
        var out = [];
        seancesDuSlug(c, slug).forEach(function (s) {
          s.series.forEach(function (x) { if (Modele.estTravail(x)) out.push({ serie: x, debut: s.debut }); });
        });
        return out;
      };
      var nombre = function (x, champ) {
        var v = x[champ];
        return v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : Number(v);
      };
      var sortie = {};
      BARRES_DU_BILAN.forEach(function (slug) {
        var siennes = travailDe(slug);
        if (!siennes.length) return;

        var lourde = Modele.recordsDeLExercice(seancesDuSlug(c, slug), aujourdhui, Modele.optionsDeRecord(index[slug] || null)).lourde;
        var record = lourde && lourde.charge !== null && lourde.charge > 0
          ? { charge: lourde.charge, date: Moteur.jourCivil(lourde.date) } : null;

        var recent = null;
        siennes.forEach(function (t) {
          if (!Periode.dans(t.debut, recente)) return;
          var charge = nombre(t.serie, 'charge_kg'), reps = nombre(t.serie, 'reps');
          if (charge === null || reps === null || reps < 1) return;
          if (!recent || charge > recent.charge || (charge === recent.charge && (reps > recent.reps ||
              (reps === recent.reps && new Date(t.debut) > new Date(recent.debut))))) {
            recent = { charge: charge, reps: reps, debut: t.debut };
          }
        });

        var semaines = {}, lourdes = 0;
        siennes.forEach(function (t) {
          if (!Periode.dans(t.debut, bilan)) return;
          semaines[Semaine.bornesSemaine(t.debut).lundi.getTime()] = true;
          var reps = nombre(t.serie, 'reps');
          if (Modele.estSerieLourde(reps)) lourdes++;   // la table unique des coupures (MOTEUR §9.51 quinquies) : 5 reps ou moins
        });

        // Les variantes à la barre : ses frères (`Modele.freresDe`, la seule lecture de `mouvement`) à la barre.
        var variantes = 0;
        Modele.freresDe(index, slug).forEach(function (autre) {
          if (!index[autre] || index[autre].equipement !== 'barre') return;
          travailDe(autre).forEach(function (t) { if (Periode.dans(t.debut, bilan)) variantes++; });
        });

        sortie[slug] = {
          record: record,
          recent: recent ? { charge: recent.charge, reps: recent.reps, date: Moteur.jourCivil(recent.debut) } : null,
          semaines: Object.keys(semaines).length,
          lourdes: lourdes,
          variantes: variantes
        };
      });
      return sortie;
    }

    // ── 75 — « Ton parcours » (ECRAN-SAISIE §7 bis.14 ter) ──────────────────
    //
    // L'entrée de `THParcours.parcours`, assemblée ici, et le parcours calculé, mémorisé : les séries DE TRAVAIL
    // (`Modele.estTravail`) des séances terminées, chacune avec le jour de sa séance ; le catalogue ; les priorités
    // (`Profil.prioritesDe`) et le sexe du profil ; aujourd'hui. Le JOUR est le jour civil local (`Moteur.jourCivil`),
    // celui de toute l'app (le mois écoulé, les records, la relecture) — l'appareil vit à Paris.
    //
    // ⚠️ SA MÉMOIRE : le nombre de séances et de séries du corpus, le jour, les priorités, le sexe — et le catalogue,
    // comparé par référence. Ouvrir Progression ne recalcule rien tant que rien de cela ne bouge. Rien n'est écrit.
    var memoParcours = { cle: null, catalogue: null, parcours: null };
    function entreeDuParcours(c, aujourdhui, profil) {
      var Profil = racine.THProfil;
      var index = c.catalogue() || {};
      var series = [];
      (c.seances || []).forEach(function (s) {
        if (!s || !s.id || !s.debut || s.statut === 'en_cours') return;
        var jour = Moteur.jourCivil(s.debut);
        if (!jour) return;
        (c.seriesDe(s.id) || []).forEach(function (x) {
          if (!x || !x.exercise_slug || !Modele.estTravail(x)) return;
          series.push({ debut: jour, seance: s.id, slug: x.exercise_slug,
                        reps: x.reps === undefined ? null : x.reps, charge: x.charge_kg === undefined || Modele.estAutreMachine(x) ? null : x.charge_kg });
        });
      });
      return {
        aujourdhui: Moteur.jourCivil(aujourdhui),
        sexe: profil && typeof profil.sexe === 'string' ? profil.sexe : null,
        priorites: Profil ? Profil.prioritesDe(profil) : [],
        catalogue: Object.keys(index).map(function (slug) { return index[slug]; }),
        series: series
      };
    }
    function parcoursDe(c, aujourdhui, profil) {
      var Profil = racine.THProfil, catalogue = c.catalogue();
      var cle = cleDuCorpus(c) + '|' + Moteur.jourCivil(aujourdhui) + '|' +
        (Profil ? Profil.prioritesDe(profil) : []).join(',') + '|' + (profil && profil.sexe);
      if (memoParcours.cle !== cle || memoParcours.catalogue !== catalogue) {
        memoParcours = { cle: cle, catalogue: catalogue,
                         parcours: racine.THParcours.parcours(entreeDuParcours(c, aujourdhui, profil)) };
      }
      return memoParcours.parcours;
    }

    // ── 95 — LES BILANS DE PÉRIODE (BILANS-V1, « Ton année ») ─────────────────
    //
    // L'entrée de `THBilans.bilanDeLaPeriode`, assemblée ici, et le bilan calculé, mémorisé : les séances TERMINÉES
    // jusqu'à la fin de la période (l'avant compte : « la plus lourde de ta vie », la comparaison), chacune avec son
    // jour civil, son titre et ses séries (brutes : le moteur les filtre par `Modele.estTravail`) ; le catalogue ; les
    // pesées au jour civil (`Poids.normaliser`) ; les paris de consigne observés (l'écran les passe :
    // `{ date, predite, observee }`, la date est le début de la séance du pari).
    //
    // ⚠️ SA MÉMOIRE : le nombre de séances et de séries, la période, le jour, le nombre de pesées et de paris, le
    // catalogue (par référence). Rien n'est écrit.
    function entreeDuBilan(c, periode, aujourdhui, autres) {
      var o = autres || {};
      var Poids = racine.THPoids;
      var seances = [];
      (c.seances || []).forEach(function (s) {
        if (!s || !s.id || !s.debut || s.statut === 'en_cours') return;
        var jour = Moteur.jourCivil(s.debut);
        if (!jour || jour > periode.fin) return;
        seances.push({ id: s.id, jour: jour, titre: s.titre || null, series: Modele.trierParRang(c.seriesDe(s.id) || []) });
      });
      seances.sort(function (a, b) { return a.jour < b.jour ? -1 : (a.jour > b.jour ? 1 : 0); });
      var index = c.catalogue() || {};
      var auj = Moteur.jourCivil(aujourdhui);
      var ordre = o.avecOrdre ? ordreDeLaPeriode(c, periode, o.priorites) : [];
      return {
        periode: periode,
        aujourdhui: auj,
        compte: o.compte || '',   // le tirage stable de l'objet des tonnes (par compte et par période)
        // BILANS-V2 §1.1 : l'ordre des exercices de la période (les priorités du profil d'abord), lu par `avance` et `charge`.
        ordre: ordre,
        // la barre de l'année (`bilan.charge`) : une priorité d'abord, puis un gros mouvement, jamais un curl
        priorites: o.priorites || [], grosMouvements: ordre.filter(function (slug) {
          var x = index[slug]; return !Moteur.estIsolation({ prim: x.muscles_primaires, sec: x.muscles_secondaires, stab: x.muscles_stabilisateurs });
        }),
        // BILANS-V2 delta §3 — le nombre de records du mois (`recordsDuMois`, la seule fonction) : l'un des écrans de contenu du plancher.
        nRecords: o.avecOrdre && periode.type === 'mois' ? recordsDuMois(c, periode.cle).length : 0,
        seances: seances,
        salle: tempsALaSalle(c, periode.debut, auj && auj < periode.fin ? auj : periode.fin),
        exercices: Object.keys(index).map(function (slug) { return index[slug]; }),
        pesees: (Poids ? Poids.normaliser(o.pesees || []) : []).map(function (p) {
          return { jour: Moteur.jourCivil(p.date), poids: p.poids };
        })
      };
    }
    // 97 — LES HEURES ET LES JOURS À LA SALLE d'une période (BILANS-V1, décision du 15/10/2026) : un FAIT, jamais
    // comparé à une autre période. `de`, `a` : des jours civils `AAAA-MM-JJ` inclus (heure de l'appareil, Paris).
    // Les jours : les jours civils distincts qui ont une séance terminée (deux séances le même jour : un jour). Les
    // heures : la somme des durées des séances terminées qui ont une fin après leur début ; une séance de plus de 5 h
    // (une séance oubliée ouverte) n'entre pas dans les heures, mais son jour compte. Rend `{ jours, minutes }`.
    // 119 (audit du 16/10/2026, décision du 15/10 complétée le 16/10) — SEULES LES SÉANCES DE MUSCULATION
    // (`Semaine.estSeanceDeMusculation` : au moins une série de travail d'un exercice qui porte du volume) : une
    // randonnée, un vélo ou un tapis seul ne comptent ni en heures ni en jours ; une séance mixte compte en entier.
    function tempsALaSalle(c, de, a) {
      var jours = {}, ms = 0;
      heuresParSeance(c, de, a).forEach(function (s) { jours[s.jour] = true; ms += s.ms; });
      return { jours: Object.keys(jours).length, minutes: Math.round(ms / 60000) };
    }
    // 24/12/2026 — LES HEURES, SÉANCE PAR SÉANCE, la règle ci-dessus : `[{ id, jour, debut, ms }]`, de la plus ancienne à la plus récente. Lue par `tempsALaSalle` et par
    // le compteur des succès insolites. Un chrono oublié (plus de 5 h) ou une fin illisible y reste avec `ms: 0` : son jour compte.
    function heuresParSeance(c, de, a) {
      var index = (c.catalogue && c.catalogue()) || {}, out = [];
      (c.seances || []).forEach(function (s) {
        if (!s || !s.id || !s.debut || s.statut === 'en_cours') return;
        var jour = Moteur.jourCivil(s.debut);
        if (!jour || (de && jour < de) || (a && jour > a)) return;
        if (!Semaine.estSeanceDeMusculation(c.seriesDe ? c.seriesDe(s.id) : [], index)) return;
        var t0 = Date.parse(s.debut), ms = s.fin ? Modele.dureeDeSeanceMs(s.debut, s.fin, s.gestes) : 0;
        out.push({ id: s.id, jour: jour, debut: t0, ms: ms > 0 && ms <= Modele.SEANCE_LONGUE_MS ? ms : 0 });
      });
      return out.sort(function (x, y) { return x.debut - y.debut; });
    }

    // Une mémoire PAR PÉRIODE : le sommaire lit l'année écoulée, puis (hors production) l'année en cours.
    var memoBilans = {};
    function bilanDePeriode(c, periode, aujourdhui, autres) {
      var o = autres || {}, catalogue = c.catalogue();
      // BILANS-V2 §1.1 : les priorités du profil (celles du catalogue) et le compte entrent dans la clé : changer une priorité change l'ordre.
      var priorites = (o.priorites || []).filter(function (k) { return !!(catalogue && catalogue[k]); });
      var cle = cleDuCorpus(c) + '|' +
        Moteur.jourCivil(aujourdhui) + '|' + JSON.stringify(o.pesees || []) + '|' + priorites.join(',') + '|' + (o.compte || '') + '|' + (o.categoriesPrincipales || []).join(',');
      var ici = periode.type + ':' + periode.cle, m = memoBilans[ici];
      if (!m || m.cle !== cle || m.catalogue !== catalogue) {
        m = memoBilans[ici] = { cle: cle, catalogue: catalogue,
                                bilan: racine.THBilans.bilanDeLaPeriode(entreeDuBilan(c, periode, aujourdhui,
                                  Object.assign({}, o, { priorites: priorites, avecOrdre: true }))) };
      }
      return m.bilan;
    }

    // ── BILANS-V2 §8 — LES MÉDAILLES DE L'ANNÉE (écran `medailles`) ──────────────────────────────────────────────────────
    //
    // AUCUN SECOND CALCUL DE MÉDAILLE. La règle est celle de la séance (`recordsDeLaSeance`) ; `medaillesDeLaListe` compte. Ici, UN SEUL CHOIX : les
    // trois du premier plan — les plus gros écarts RELATIFS `(valeur − ancien) ÷ ancien`, hors cardio (sans ancien, 0), à égalité la plus
    // récente, un par exercice ; hors l'exercice de `charge` et celui d'`avance` du bilan (qu'un autre écran a déjà montrés).
    // Mémorisée AVEC le bilan (même clé, même moment). Rend
    //   `{ total, exercices, medailles: [{ slug, exercice, charge, reps, duree, distance, jour, ancien, type, ecart }] }`.
    // Un fait : rien n'est jugé.
    var MEDAILLES_DEVANT = 3;
    function medaillesDeLAnnee(c, periode, aujourdhui, autres) {
      var bilan = bilanDePeriode(c, periode, aujourdhui, autres);
      var m = memoBilans[periode.type + ':' + periode.cle];
      if (m && m.bilan === bilan && m.medailles) return m.medailles;
      var auj = Moteur.jourCivil(aujourdhui), fin = auj && auj < periode.fin ? auj : periode.fin;
      var index = c.catalogue() || {};
      var exclus = {};
      if (bilan.charge) exclus[bilan.charge.slug] = true;
      if (bilan.avance && bilan.avance.choisi) exclus[bilan.avance.choisi.slug] = true;
      var principales = (autres && autres.categoriesPrincipales) || Modele.categoriesPrincipalesDe(null);
      var entrees = [], serieDe = {}, encours = {};
      (c.seances || []).forEach(function (s) { if (s && s.statut === 'en_cours') encours[s.id] = true; });
      seancesAvecSeries(c).forEach(function (se) {
        if (!se || encours[se.id]) return;
        var jour = se.debut ? Moteur.jourCivil(se.debut) : null;
        if (!jour || jour < periode.debut || jour > fin) return;
        se.series.forEach(function (x) { if (x && x.id) serieDe[x.id] = x; });
        recordsDeLaSeance(c, se).forEach(function (r) { entrees.push({ entree: r, jour: jour }); });
      });
      var par = medaillesDeLaListe(entrees.map(function (x) { return x.entree; }));
      var choix = {};
      entrees.forEach(function (x) {
        var r = x.entree;
        if (exclus[r.slug]) return;
        // Une catégorie HORS OBJECTIF (sorties, sports, figures, mobilité quand elles ne sont pas le programme) compte au total mais n'a pas
        // de place au premier plan. Décision d'Aurélien, 17/12/2026.
        if (index[r.slug] && principales.indexOf(Modele.categorieDActivite(index[r.slug])) < 0) return;
        // Le gain se lit sur le premier type nommé de la médaille (celui que sa phrase dit), sinon sur sa ligne (une durée, une distance).
        var rec = r.types.filter(function (y) { return y.valeur !== undefined; })[0] || r.records[0];
        // Le gain est RELATIF (valeur − ancien) ÷ ancien : kilos, reps et machines à pile se comparent (un brut donnait la presse une jambe).
        var ecart = rec && rec.ancien !== null && rec.ancien !== undefined && Number(rec.ancien) > 0 ? (Number(rec.valeur) - Number(rec.ancien)) / Number(rec.ancien) : 0;
        var s = serieDe[r.serieId], reps = nombreOuNul(s && s.reps), charge = nombreOuNul(s && s.charge_kg);   // vide = null : une tenue n'a pas « 0 rep »
        var med = { slug: r.slug, exercice: index[r.slug] ? index[r.slug].nom : r.slug,
                    charge: charge, reps: reps, duree: s && Number(s.duree_s) > 0 ? Number(s.duree_s) : null,
                    distance: s && Number(s.distance_m) > 0 ? Number(s.distance_m) : null, jour: x.jour,
                    ancien: rec && rec.ancien !== undefined ? rec.ancien : null, types: r.types, ecart: ecart };
        var cur = choix[r.slug];
        if (cur && (cur.ecart > ecart || (cur.ecart === ecart && cur.jour >= x.jour))) return;
        choix[r.slug] = med;
      });
      var premier = Object.keys(choix).map(function (k) { return choix[k]; }).sort(function (a, b) {
        return b.ecart - a.ecart || (a.jour < b.jour ? 1 : a.jour > b.jour ? -1 : 0) || (a.slug < b.slug ? -1 : 1);
      }).slice(0, MEDAILLES_DEVANT);
      var out = { total: par.total, exercices: par.parExercice.length, medailles: premier };
      if (m && m.bilan === bilan) m.medailles = out;
      return out;
    }

    // ── BILANS-V2 §8 — LA SALLE DES SCÈNES (écrans `avance` et `charge`) ────────────────────────────────────────────────────
    //
    // Le pas d'une pile de plaques est celui du coach, UNE seule lecture (`Moteur.cranDeLExercice` : le pas exact de la charge la plus lourde de chaque séance,
    // sinon le repli du matériel) : la scène ne déduit plus son propre pas des chauffes (banc `recherche/cran-d-une-pile/banc-cran.js`).
    // Le type de scène d'un exercice : le lest (charge ajoutée : des disques à la ceinture), les haltères (un rack de paires), la barre (la
    // barre chargée de disques), la machine ou la poulie (une pile de plaques) ; `null` : aucune scène (aide, Smith, kettlebell, élastique…).
    function sceneDe(exo) {
      if (!exo || exo.charge === 'assistance' || exo.charge === 'elastique') return null;
      if (exo.charge === 'ajoutee') return 'lest';
      if (exo.equipement === 'haltere') return 'halteres';
      if (exo.equipement === 'barre') return 'barre';
      if (exo.equipement === 'machine' || exo.equipement === 'poulie') return 'machine';
      return null;
    }
    // Les crans d'un rack d'haltères, EN CHARGE NOTÉE (aux haltères la charge notée est la PAIRE, MOTEUR §10.1 : le rack numérote la paire ;
    // un exercice à un bras note l'haltère tenu) : les tranches déclarées dans `ma_salle.halteres` (par haltère : × 2 pour la paire), sinon le
    // repli du matériel (la paire : +2 jusqu'à 20 kg, +4 au-delà ; à un bras : +1 jusqu'à 10 kg, +2 au-delà), jusqu'à `max` ; les charges
    // notées (`notees`) s'y ajoutent toujours : le rack montre ce qui a été soulevé.
    function cransDHalteres(profil, exo, max, notees, reglage) {
      var Profil = racine.THProfil, paire = !Modele.unSeulHaltere(exo, reglage);
      // 23/12/2026 — les haltères déclarés (`ma_salle.halteres`) : UNE lecture, celle du coach (`Profil.chargesDHalteres`).
      var liste = Profil.chargesDHalteres(profil, exo, reglage).slice();
      if (!liste.length) {
        var r = Moteur.REPLI_MATERIEL[paire ? 'haltere' : 'haltere_seul'], v = 0;
        while (v < max - 1e-9 && liste.length < 400) {
          v = Math.round((v + (v >= r.bascule - 1e-9 ? r.pasLourd : r.pas)) * 100) / 100;
          liste.push(v);
        }
      }
      liste = liste.filter(function (v) { return v <= max + 1e-9; });
      (notees || []).forEach(function (v) { if (liste.indexOf(v) < 0) liste.push(v); });
      return liste.sort(function (a, b) { return a - b; });
    }
    // LA SALLE D'UNE SCÈNE, assemblée une fois, d'après le profil et l'historique : `charges` (les charges que la scène montre, par ex. `[a, b]`).
    //   { kind, barre, disques, pas, nb, crans, paire }  — seuls les champs du `kind` sont posés :
    //   barre : `barre` (`Profil.barreDe`) et `disques` PRÉSENTS de la salle (`Profil.disquesPresentsDuProfil`, du plus lourd au plus léger) ;
    //   lest  : `disques` ; machine : `pas` (`Moteur.cranDeLExercice`) et `nb` de plaques pour atteindre la plus grande charge ;
    //   halteres : `crans` (en charge notée) et `paire`.
    // `null` sans exercice au catalogue ; `kind: null` quand l'exercice n'a pas de scène.
    function salleDeLaScene(c, profil, slug, charges, aujourdhui) {
      var exo = (c.catalogue() || {})[slug];
      if (!exo) return null;
      var Profil = racine.THProfil, kind = sceneDe(exo);
      var vues = (charges || []).map(Number).filter(function (v) { return isFinite(v) && v > 0; });
      var max = vues.length ? Math.max.apply(null, vues) : 0, out = { kind: kind };
      if (kind === 'barre') { out.barre = Profil.barreDe(profil); out.disques = Profil.disquesPresentsDuProfil(profil); out.place = Modele.placeDuGeste(exo).barre; }
      if (kind === 'lest') out.disques = Profil.disquesPresentsDuProfil(profil);
      if (kind === 'machine') {
        var cran = Moteur.cranDeLExercice(seancesDuSlug(c, slug).map(function (g) { return { debut: g.debut, votantes: g.series.filter(function (x) { return !Modele.estAutreMachine(x); }) }; }), aujourdhui, exo.equipement);
        out.pas = cran !== null ? cran.pas : Moteur.REPLI_MATERIEL[exo.equipement].pas;
        out.nb = max > 0 ? Math.ceil(max / out.pas - 1e-9) : 0;
      }
      if (kind === 'halteres') { var reglage = Profil.reglageDeLExercice(profil, slug); out.paire = !Modele.unSeulHaltere(exo, reglage); out.crans = cransDHalteres(profil, exo, max, vues, reglage); }
      return out;
    }

    // Les faits du jeu au début et à la fin d'une période (l'écran du jeu du bilan) : `faitsDuJeu` sur le corpus
    // réduit aux séances d'avant le premier jour, puis à celles jusqu'au dernier (aujourd'hui s'il vient avant), par
    // des INSTANCES À PART (`creer()`) — les mémos de celle-ci ne voient jamais un corpus réduit. Le journal des
    // records suit la même borne. Rien n'est écrit ; l'écran passe ces faits à `Jeu.etatDuJeu`.
    function corpusJusquA(c, jour) {
      var ids = {};
      var seances = (c.seances || []).filter(function (s) {
        var j = s && s.debut ? Moteur.jourCivil(s.debut) : null;
        var garde = !!j && j <= jour;
        if (garde) ids[s.id] = true;
        return garde;
      });
      return {
        seances: seances,
        series: (c.series || []).filter(function (x) { return x && Object.prototype.hasOwnProperty.call(ids, x.session_id); }),
        exercices: c.exercices,
        seriesDe: function (sid) { return Object.prototype.hasOwnProperty.call(ids, sid) ? c.seriesDe(sid) : []; },
        catalogue: c.catalogue,
        journal: (c.journal || []).filter(function (l) {
          var j = l && l.battu_le ? Moteur.jourCivil(l.battu_le) : null;
          return !j || j <= jour;
        })
      };
    }
    function faitsDuJeuDeLaPeriode(c, periode, aujourdhui) {
      var auj = Moteur.jourCivil(aujourdhui);
      var fin = auj && auj < periode.fin ? auj : periode.fin;
      var veille = function (j) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(j);
        var d = new Date(+m[1], +m[2] - 1, +m[3] - 1);
        return Moteur.jourCivil(d);
      };
      var aMinuit = function (j) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(j);
        return new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59);
      };
      var avant = veille(periode.debut);
      return {
        debut: creer().faitsDuJeu(corpusJusquA(c, avant), aMinuit(avant)),
        fin: creer().faitsDuJeu(corpusJusquA(c, fin), aMinuit(fin))
      };
    }

    // ── 131 (ECRAN-SAISIE §3 ter.5, écran 5) — « CE QUI MANQUE À TES SÉANCES » ──────────────────────────────
    //
    // Ce qui est devenu possible à noter : les séries de travail des séances terminées dont un champ en plus du
    // catalogue est vide (le D+ d'une randonnée, les étages d'un escalier : `Modele.champsDeSerie`, au-delà des champs
    // de la mesure), et les séries de Vélo d'Appartement, Spinning et Rameur sans distance (passés en
    // `distance_temps` par v2_101). Groupé par (exercice, colonne) — la clé « slug:colonne » de
    // `profiles.completer_refus` : un groupe refusé (« Je ne sais plus ») n'y est plus, pour de bon. Dans chaque
    // groupe, de la plus récente à la plus ancienne ; les groupes, par leur série la plus récente. ⚠️ SANS MÉMO : une
    // correction change la VALEUR d'une série sans changer le nombre de séries, la clé des autres mémos ; un balayage
    // du corpus coûte moins qu'une carte qui garderait une ligne déjà complétée.
    // 26/12/2026 — `enMinutes` : la personne compte son cardio en minutes (la fiche du but, « Ma semaine ») ; la distance d'un appareil n'est jamais réclamée.
    var A_DISTANCE = ['velo_machine', 'spinning', 'rameur'];
    function ceQuiManque(c, refus, enMinutes) {
      var refuses = {};
      (Array.isArray(refus) ? refus : []).forEach(function (r) { if (typeof r === 'string') refuses[r] = true; });
      var index = c.catalogue() || {};
      var parCle = {}, liste = [];
      var vide = function (v) { return v === null || v === undefined || v === ''; };
      (c.seances || []).forEach(function (s) {
        if (!s || !s.id || !s.debut || s.statut === 'en_cours') return;
        c.seriesDe(s.id).forEach(function (x) {
          if (!x || !Modele.estTravail(x)) return;
          var exo = index[x.exercise_slug];
          if (!exo) return;
          var g = Modele.gabaritDe(exo);
          var noms = Modele.champsDeSerie(exo).slice(g.champs.length);
          if (!enMinutes && A_DISTANCE.indexOf(x.exercise_slug) >= 0 && g.mesure === 'distance_temps') noms = noms.concat(['distance_km']);
          noms.forEach(function (nom) {
            var champ = Modele.champDeMesure(nom);
            if (!champ || champ.sansRelance || !vide(x[champ.cle])) return;   // 268 : la pente n'est jamais réclamée après coup
            var k = x.exercise_slug + ':' + champ.cle;
            if (refuses[k]) return;
            if (!parCle[k]) {
              parCle[k] = { cle: k, slug: x.exercise_slug, colonne: champ.cle, champ: nom, nom: exo.nom || x.exercise_slug,
                            lignes: [] };
              liste.push(parCle[k]);
            }
            parCle[k].lignes.push({ serieId: x.id, seanceId: s.id, debut: s.debut, rang: x.rang || 0, serie: x });
          });
        });
      });
      var recent = function (a, b) {
        return String(b.debut).localeCompare(String(a.debut)) || (a.rang - b.rang);
      };
      liste.forEach(function (gr) {
        gr.lignes.sort(recent);
        var seances = {};
        gr.lignes.forEach(function (l) { seances[l.seanceId] = true; });
        gr.seances = Object.keys(seances).length;
      });
      liste.sort(function (a, b) { return recent(a.lignes[0], b.lignes[0]); });
      return liste;
    }

    // ── 185 — LA VRAISEMBLANCE D'UNE SÉRIE (décision d'Aurélien du 29/10/2026) ───────────────────────────────────────
    //
    // « Une saisie n'est pas forcément vraie. » AVANT qu'une série s'écrive, une fonction PURE regarde ce qui vient d'être
    // tapé contre ce que l'exercice a toujours été (son historique), la consigne du jour et la série d'avant, et rend
    // `null` (rien à dire) ou UNE question : `{ genre, texte, boutons }`. Elle ne bloque jamais : chaque bouton dit
    // ce que l'écran écrit ensuite (`action`) — l'écran exécute, il ne décide rien. Les seuils sont ceux de la maquette
    // validée (maquette-saisie-vraisemblance-v1.html) ; ils sont des constantes nommées, une fois.
    //
    //   saisie    { charge, reps, type, equipement }   — ce qui est tapé (ou grisé par le coach), type = `type_serie`
    //   contexte  { historique : [{ series }]          — les séances d'AVANT de l'exercice (`seancesDeLExercice`)
    //               seance     : [serie]               — les séries déjà VALIDÉES de l'exercice dans la séance du jour
    //               cible      : reps visées | null    — la consigne du jour (reps)
    //               chargeVisee: kg | null             — la consigne du jour (charge)
    //               confirmations : { genre : n }      — les « Oui » déjà donnés sur CET exercice (apprentissage)
    //             }
    var SEUIL_SEANCES_VRAISEMBLANCE = 3;     // avant 3 séances de l'exercice : seulement l'absurde
    // 23/12/2026 — L'ABSURDE D'UNE CHARGE, avant ses habitudes : plus de trois fois la plus lourde déjà faite (160 tapé pour 16), ou moins du
    // tiers de la consigne ou de la série d'avant. Sous ce facteur, rien : une première recherche de charge fait des sauts francs (20 → 60 kg).
    // Convention, vérifiée sur les vraies premières séances (delta `2026-12-23-faute-de-frappe-des-premieres-seances.md`).
    var FACTEUR_ABSURDE = 3;
    var HAUSSE_RELATIVE = 0.15, HAUSSE_ABSOLUE_KG = 10, HAUSSE_ABSOLUE_HALTERE_KG = 4, HAUSSE_ABSOLUE_UN_HALTERE_KG = 2;   // 16/11/2026 : à un bras, l'haltère tenu = la moitié de la paire   // 245 : 4 kg sur la PAIRE (réglé sur les vraies saisies, qui sont des paires)
    var BAISSE_RELATIVE = 0.35, BAISSE_ABSOLUE_KG = 10;
    var REPS_PLAFOND_CIBLE = 2.5, REPS_MOITIE = 0.5;
    var RECORD_ECART_RELATIF = 0.20;          // la question du record : plus de 20 % au-dessus du meilleur
    var CONFIRMATIONS_POUR_APPRENDRE = 2;     // deux « Oui » au même genre sur le même exercice : on ne le demande plus
    var EPSILON = 1e-9;                       // 100 × 1,15 vaut 114,99999… : une borne PILE n'est pas dépassée
    var GENRES_DE_QUESTION = ['hausse', 'baisse', 'zero', 'reps_haut', 'reps_bas', 'un_cote'];

    function nombreOuNul(v) { return Modele.nombreFini(v); }
    function bouton(texte, action, principal, valeur) {
      var b = { texte: texte, action: action, principal: principal === true };
      if (valeur !== undefined) b.valeur = valeur;
      return b;
    }
    // Les séries d'un exercice qui font une référence : du travail, une charge, hors des séries « Non, ne compte pas »
    // (`estTravail` les écarte).
    function seriesDeReference(liste) {
      return (liste || []).filter(function (x) {
        var kg = x ? nombreOuNul(x.charge_kg) : null;
        return !!x && Modele.estTravail(x) && kg !== null && kg > 0;
      });
    }
    // Le meilleur de l'exercice : la plus lourde charge de travail de l'historique ET des séries déjà validées du jour
    // (une charge confirmée plus tôt dans la séance n'est plus une surprise).
    // 245 (D-Q1) — `recordLourd` : la charge la plus lourde du PÉRIMÈTRE DE LA MÉDAILLE (`Modele.recordsDeLExercice(...).lourde` : douze
    // mois pour un matériel de salle, hors barres comprises), quand l'appelant la donne ; la question « hausse » et celle du record
    // parlent alors du même meilleur que la médaille, plus d'un meilleur « de toute la vie » que la médaille ne montre pas.
    function meilleurDeLExercice(historique, deLaSeance, recordLourd) {
      var meilleur = null;
      // `null` (périmètre de la médaille vide : rien de récent, ou que des barres hors périmètre) : on revient au meilleur de
      // toute la vie, pour ne pas taire une saisie démesurée faute de médaille (245, D-Q1).
      if (recordLourd !== undefined && recordLourd !== null && recordLourd > 0) {
        meilleur = Number(recordLourd);
      } else {
        (historique || []).forEach(function (g) {
          seriesDeReference(g && g.series).forEach(function (x) {
            var kg = Number(x.charge_kg);
            if (meilleur === null || kg > meilleur) meilleur = kg;
          });
        });
      }
      seriesDeReference(deLaSeance).forEach(function (x) {
        var kg = Number(x.charge_kg);
        if (meilleur === null || kg > meilleur) meilleur = kg;
      });
      return meilleur;
    }
    // 16/11/2026 — le seuil absolu AUX HALTÈRES, selon la charge notée : la paire (4 kg) ou, à un bras, l'haltère tenu (2 kg) ; `null` ailleurs.
    function seuilAbsoluDesHalteres(equipement) {
      return equipement === 'haltere' ? HAUSSE_ABSOLUE_HALTERE_KG : (equipement === Moteur.EQUIPEMENT_HALTERE_SEUL ? HAUSSE_ABSOLUE_UN_HALTERE_KG : null);
    }
    function seancesFaites(historique) {
      return (historique || []).filter(function (g) { return seriesDeReference(g && g.series).length > 0; }).length;
    }
    // Une correction plausible pour des reps démesurées : le dernier chiffre en trop (100 -> 10, 30 -> 3), tant qu'elle
    // reste dans la fourchette crédible. Sinon, rien : seuls « Oui » et « Corriger » restent.
    function repsPlausible(reps, plafond) {
      var c = Math.floor(reps / 10);
      return reps >= 20 && c >= 1 && c <= plafond ? c : null;
    }

    // 23/12/2026 (REN1-1, REN1-5) — CE QUI N'EST PAS UNE VALEUR POSSIBLE : refusé sur place, dans sa case (`champ`), sans question ni bouton.
    // `texte` : ce qui est tapé, quand on le sait (« 82,,5 » n'est ni 82,5 ni une case vide, le gris du coach ne la remplace pas), quelle que soit la case : charge, reps, distance, dénivelé. Une charge
    // négative n'existe que pour une aide (`charge: 'assistance'`, qui se tape en positif) ; `fiche` absente : on ne la juge pas.
    function refusDeSaisie(champ, valeur, texte, fiche) {
      var n = Modele.lireNombre(valeur), tape = String(texte === null || texte === undefined ? '' : texte).trim(), dit = null;
      if (n === null) dit = tape !== '' && Modele.lireNombre(tape) === null ? '« ' + tape + ' » n\u2019est pas un nombre.' : null;
      else if (champ === 'reps') dit = n < 0 ? 'Les reps ne peuvent pas être négatives.' : (Math.floor(n) !== n ? 'Les reps sont un nombre entier.' : null);
      else if (champ === 'charge_kg') dit = n < 0 && fiche && fiche.charge !== 'assistance' ? 'La charge ne peut pas être négative.' : null;
      else if (n < 0) dit = 'Pas de valeur négative ici.';
      if (dit === null) return null;
      return { genre: champ === 'reps' && n !== null ? 'reps_invalides' : (n === null ? 'illisible' : (champ === 'charge_kg' ? 'charge_negative' : 'valeur_negative')), champ: champ, refus: true, texte: dit, boutons: [] };
    }

    // 23/12/2026 — UNE DISTANCE DE 0 N'EXISTE PAS (`BORNES_DES_COLONNES`) : tue, elle laissait la case vide et le ✓ prenait le chiffre gris.
    // Jugée à la sortie de la case, jamais pendant la frappe (« 0 » commence « 0,5 »). Les champs en plus se taisent : 0 étage, c'est aucun.
    function refusDeBorne(champ, valeur) {
      var c = Modele.champDeMesure(champ), n = Modele.lireNombre(valeur);
      if (!c || c.saisie !== 'nombre' || c.facultatif || n === null || n < 0) return null;
      if (Modele.borneDeColonne(c.cle, Math.round(n * c.facteur)) !== null) return null;
      return { genre: 'hors_borne', champ: champ, refus: true, texte: 'Pas de 0 ici.', boutons: [] };
    }

    function vraisemblanceDeLaSerie(saisie, contexte) {
      var s = saisie || {}, c = contexte || {};
      var reps = nombreOuNul(s.reps), charge = nombreOuNul(s.charge);
      var type = s.type || 'travail';

      // Des reps négatives ou décimales : refusées sur place, sans question, à tout moment.
      var refusDesReps = refusDeSaisie('reps', reps, null, null);
      if (refusDesReps) return refusDesReps;

      var historique = c.historique || [];
      var aSesHabitudes = seancesFaites(historique) >= SEUIL_SEANCES_VRAISEMBLANCE;
      var confirmations = c.confirmations || {};
      var question = function (genre, texte, boutons) {
        if ((nombreOuNul(confirmations[genre]) || 0) >= CONFIRMATIONS_POUR_APPRENDRE) return null;
        return { genre: genre, texte: texte, boutons: boutons };
      };
      var cible = nombreOuNul(c.cible);

      // L'absurde, pour tous : des reps au-delà de 2,5 fois la cible (la cible d'une série de travail). `sansQuestionSous` (« Ta priorité », « 1 rep ou plus ») : en faire
      // plus est ce que le coach demande, la question ne se pose qu'à partir de ce nombre.
      var travaille = Modele.estTravail({ type_serie: type, reps: reps });   // la lecture UNE : un échec à 1 rep ou plus est du travail
      // `plafondDuDepart` (31/12/2026) : à la première fois au poids du corps, la cible est un départ et pas ce que la personne sait faire ; l'absurde commence après ce plafond.
      var auPlus = cible === null ? null : Math.max(REPS_PLAFOND_CIBLE * cible, c.plafondDuDepart || 0);
      if (reps !== null && travaille && cible !== null && cible > 0 && reps > auPlus && !(reps < c.sansQuestionSous)) {
        var corrige = repsPlausible(reps, Math.floor(auPlus));
        var bs = [bouton('Oui, ' + Modele.nombreTexte(reps), 'garder', corrige === null)];
        if (corrige !== null) bs.push(bouton(Modele.nombreTexte(corrige), 'reps', true, corrige));
        bs.push(bouton('Corriger', 'corriger'));
        return question('reps_haut', Modele.nombreTexte(reps) + ' reps ? La cible : ' + Modele.nombreTexte(cible) + '.', bs);
      }
      // Carnet (11/12/2026, vérification de #840 sur le compte test) — CORRIGER UNE SÉANCE PASSÉE : l'Édition n'a pas de coach, donc pas de
      // cible, et « 89 » à la place de « 9 » passait sans un mot. Sans cible, la correction se compare aux reps qu'elle remplace (`repsAvant`),
      // à la même borne (2,5 fois) : « 89 reps ? Avant : 9. »
      var avantC = nombreOuNul(c.repsAvant);
      if (reps !== null && travaille && cible === null && avantC !== null && avantC > 0 && reps > REPS_PLAFOND_CIBLE * avantC) {
        var corrigeA = repsPlausible(reps, Math.floor(REPS_PLAFOND_CIBLE * avantC));
        var bsA = [bouton('Oui, ' + Modele.nombreTexte(reps), 'garder', corrigeA === null)];
        if (corrigeA !== null) bsA.push(bouton(Modele.nombreTexte(corrigeA), 'reps', true, corrigeA));
        bsA.push(bouton('Corriger', 'corriger'));
        return question('reps_haut', Modele.nombreTexte(reps) + ' reps ? Avant : ' + Modele.nombreTexte(avantC) + '.', bsA);
      }
      // Les écarts d'une charge : ceux de ses habitudes, ou, avant elles, l'absurde seulement.
      var hausseMax = aSesHabitudes ? 1 + HAUSSE_RELATIVE : FACTEUR_ABSURDE;
      var baisseMax = aSesHabitudes ? 1 - BAISSE_RELATIVE : 1 / FACTEUR_ABSURDE;

      var seuilHaltere = seuilAbsoluDesHalteres(s.equipement);
      var meilleur = meilleurDeLExercice(historique, c.seance, c.recordLourd);

      // 30/12/2026 — UN SEUL CÔTÉ TAPÉ, sur un exercice qui se note pour les deux (`THUnCote.oubli`) : avant la question de la baisse, qui dirait la même chose sans donner la réponse.
      var refCote = nombreOuNul(c.chargeVisee), dejaCote = seriesDeReference(c.seance);
      var oubli = c.cote ? racine.THUnCote.oubli({ cote: c.cote, charge: charge, reps: reps, type: type, demandee: refCote, repsDemandees: cible, pas: Moteur.pasMaxDuMateriel(s.equipement),
        dejaNotee: dejaCote.some(function (x) { return Math.abs(Number(x.charge_kg) - charge) < 0.005; }) }) : null;
      var qCote = oubli ? question('un_cote', Modele.charge(charge) + ', c’est pour un' + (c.cote === 'jambe' ? 'e seule jambe' : ' seul bras') + '\u00a0?', [
        bouton('Oui, noter ' + Modele.nombreTexte(oubli.double), 'charge', true, oubli.double), bouton('Non, garder ' + Modele.nombreTexte(charge), 'garder')]) : null;
      if (qCote) return Object.assign(qCote, { detail: (nombreOuNul(c.derniereCharge) === refCote ? 'La dernière fois, tu avais noté ' : 'Je te demande ') + Modele.nombreTexte(refCote) + ' pour les deux.' });

      if (charge !== null && charge > 0) {
        // 245 — AUX HALTÈRES, LA CHARGE EST LA PAIRE (les deux ensemble) : c'est ce que tout le monde tape. Plus de question « par
        // haltère ou les deux ? » (elle poussait vers l'autre unité) ; la hausse ci-dessous, et la baisse d'un poids d'UN haltère, suffisent.
        // Une charge très au-dessus du meilleur : plus de 15 % ET plus de 10 kg (4 kg sur la paire pour les haltères).
        if (meilleur !== null && type !== 'echauffement' && type !== 'test') {   // 186 — un test déclaré se sait au-dessus du meilleur
          var seuilAbsolu = seuilHaltere !== null ? seuilHaltere : HAUSSE_ABSOLUE_KG;
          if (charge > meilleur * hausseMax + EPSILON && charge - meilleur > seuilAbsolu + EPSILON) {
            return question('hausse', Modele.charge(charge) + ' ? Ton meilleur ici : ' + Modele.charge(meilleur) + '.', [
              bouton('Oui, ' + Modele.nombreTexte(charge), 'garder', true),
              bouton('Corriger', 'corriger')
            ]);
          }
        }
        // Une baisse : plus de 35 % ET plus de 10 kg (aux haltères : plus de 4 kg, la MÊME constante que la hausse — la paire ; borne stricte)
        // sous la consigne du jour (à défaut, la série d'avant) ; jamais pour
        // une chauffe ni une dégressive, qui descendent exprès.
        if (type !== 'echauffement' && type !== 'degressive') {
          var ref = nombreOuNul(c.chargeVisee), origine = 'consigne';
          if (ref === null || ref <= 0) {
            var avant = seriesDeReference(c.seance), derniere = avant.length ? avant[avant.length - 1] : null;
            ref = derniere ? Number(derniere.charge_kg) : null;
            origine = 'avant';
          }
          if (ref !== null && ref > 0 && charge < ref * baisseMax - EPSILON && ref - charge > (seuilHaltere !== null ? seuilHaltere : BAISSE_ABSOLUE_KG) + EPSILON) {
            return question('baisse', Modele.charge(charge) + ' ? ' + (origine === 'consigne' ? 'Ta consigne : ' : 'Ta série d’avant : ') +
              Modele.charge(ref) + '.', [bouton('Oui, ' + Modele.nombreTexte(charge), 'garder', true), bouton('Corriger', 'corriger')]);
          }
        }
      }

      if (aSesHabitudes && reps !== null) {
        // 0 rep : une tentative manquée, jamais « ton niveau est 0 ».
        if (reps === 0 && Modele.estTravailOuEssai({ type_serie: type, reps: 0 })) {   // un 0 déjà tagué « échec » est déjà une tentative manquée
          return question('zero', '0 rep : tu l’as manquée ?', [
            bouton('Oui, manquée', 'manquee', true), bouton('Corriger', 'corriger')]);
        }
        // Moins de la moitié de la série d'avant du même exercice, à la même charge.
        if (reps > 0 && travaille && charge !== null) {
          var memes = seriesDeReference(c.seance).filter(function (x) {
            return Math.abs(Number(x.charge_kg) - charge) < 0.005 && nombreOuNul(x.reps) !== null && Number(x.reps) > 0;
          });
          var prec = memes.length ? memes[memes.length - 1] : null;
          if (prec && reps < REPS_MOITIE * Number(prec.reps)) {
            return question('reps_bas', Modele.nombreTexte(reps) + ' reps ? Ta série d’avant : ' + Modele.nombreTexte(Number(prec.reps)) + '.',
              [bouton('Oui, ' + Modele.nombreTexte(reps), 'garder', true), bouton('Corriger', 'corriger')]);
          }
        }
      }
      return null;
    }

    // Le cas 5 de la maquette : une hausse CONFIRMÉE qui dépasse le meilleur de plus de 20 % ne s'inscrit pas au journal
    // des records (immuable) sans un mot de plus. Rend `null` ou `{ genre: 'record', texte, boutons, ecart }`. Le meilleur
    // est celui d'AVANT cette série (l'historique et les séries validées du jour qui la précèdent).
    function questionDuRecord(serie, contexte) {
      var s = serie || {}, c = contexte || {};
      var charge = nombreOuNul(s.charge), reps = nombreOuNul(s.reps);
      if (charge === null || charge <= 0 || reps === null || reps < 1) return null;
      if (!Modele.estTravail({ type_serie: s.type, reps: reps })) return null;
      var historique = c.historique || [];
      if (seancesFaites(historique) < SEUIL_SEANCES_VRAISEMBLANCE) return null;
      var meilleur = meilleurDeLExercice(historique, c.seance, c.recordLourd);
      if (meilleur === null) return null;
      var seuilHaltere = seuilAbsoluDesHalteres(s.equipement);
      if (!(charge > meilleur * (1 + RECORD_ECART_RELATIF) + EPSILON && charge - meilleur > (seuilHaltere !== null ? seuilHaltere : HAUSSE_ABSOLUE_KG) + EPSILON)) return null;
      var ecart = Math.round((charge - meilleur) * 100) / 100;
      return { genre: 'record', ecart: ecart,
               texte: 'Record à ' + Modele.charge(charge) + ' × ' + Modele.nombreTexte(reps) + ', ' + Modele.charge(ecart) + ' de plus que ton meilleur. Je l’inscris ?',
               boutons: [bouton('Oui, c’est un record', 'garder', true), bouton('Non, ne compte pas', 'hors_calcul')] };
    }

    // ── 189 (MOTEUR §14.11) — LA MATIÈRE DE « TES SÉRIES BAISSENT » ──────────────────────────────────────────────────
    //
    // L'entrée de `Moteur.baisseGenerale` : les séances (leur début), et, par exercice, sa fiche et ses séances du dernier an avec
    // leurs séries, les jours où sa zone a changé et ceux où un bloc a posé la sienne (les lignes de zone en vigueur, `o.zones`).
    // `poidsLe(jour)` : le poids de corps de ce jour (`Poids.poidsALaDate` : une pesée d'au plus 14 jours, `null` sinon), lu seulement pour les
    // séances de la fenêtre où le corps compte. Un fait : rien n'est jugé ici, la règle est au moteur.
    // `o` : `{ jour, nom(slug), zones: lignes de zones_exercice, periodesAllegees }`.
    var JOURS_DE_LA_FATIGUE = 366;
    function entreeFatigue(c, o) {
      var opt = o || {};
      var J = Moteur.jourCivil(opt.jour);
      var debuts = (c.seances || []).filter(function (s) { return s && s.debut; }).map(function (s) { return s.debut; });
      var sortie = { jour: J, seances: debuts, periodesAllegees: opt.periodesAllegees || [], exercices: [] };
      if (!J) return sortie;
      var pesesLe = {};
      sortie.poidsLe = function (jour) {
        if (!Object.prototype.hasOwnProperty.call(pesesLe, jour)) {
          var p = racine.THPoids ? racine.THPoids.poidsALaDate(c.pesees || [], jour) : null;
          pesesLe[jour] = p ? p.poids : null;
        }
        return pesesLe[jour];
      };
      var fiche = contexteDeCharge(c, null).fiche;
      var plancher = Moteur.jourCivil(new Date(Date.parse(J + 'T12:00:00') - JOURS_DE_LA_FATIGUE * 86400000));
      var parSlug = {};
      (c.seances || []).forEach(function (s) {
        var jr = s && s.debut ? jourDeLaSeance(s.debut) : null;
        if (!jr || jr < plancher || jr > J) return;
        var vues = {};
        (c.seriesDe(s.id) || []).forEach(function (x) {
          if (!x || !x.exercise_slug || Modele.estAutreMachine(x)) return;
          var e = parSlug[x.exercise_slug] || (parSlug[x.exercise_slug] = { slug: x.exercise_slug, seances: [] });
          var g = vues[x.exercise_slug];
          if (!g) { g = vues[x.exercise_slug] = { jour: jr, series: [] }; e.seances.push(g); }
          g.series.push({ charge_kg: x.charge_kg, reps: x.reps, rpe: x.rpe, ressenti: x.ressenti, type_serie: x.type_serie,
                          hors_calcul: x.hors_calcul === true });
        });
      });
      // Les jours de changement de zone, par exercice : une ligne dont la zone diffère de la précédente (la première compte).
      var lignes = (opt.zones || []).filter(function (l) { return l && l.exercise_slug && l.corrigee_a; })
        .sort(function (a, b) { return Date.parse(a.corrigee_a) - Date.parse(b.corrigee_a); });
      var derniere = {};
      lignes.forEach(function (l) {
        var e = parSlug[l.exercise_slug];
        var z = l.zone || null, avant = Object.prototype.hasOwnProperty.call(derniere, l.exercise_slug) ? derniere[l.exercise_slug] : undefined;
        derniere[l.exercise_slug] = z;
        if (!e || z === avant) return;
        var jr = Moteur.jourCivil(new Date(l.corrigee_a));
        var cle = l.origine === 'bloc' ? 'blocs' : 'zones';
        (e[cle] = e[cle] || []).push(jr);
      });
      // « Au max » disparaît (20/11/2026, I251) : I87 (l'arrivée ou le retrait de la marque comptait comme un changement de bloc) est retiré avec l'objet.
      Object.keys(parSlug).forEach(function (slug) {
        var e = parSlug[slug];
        e.fiche = fiche(slug);
        e.nom = typeof opt.nom === 'function' ? opt.nom(slug) : slug;
        e.zones = e.zones || [];
        e.blocs = e.blocs || [];
        sortie.exercices.push(e);
      });
      return sortie;
    }

    // 194-1 (MOTEUR §9.31) — LES MINUTES DE MOBILITÉ DE LA SEMAINE, par zone raide : les séries de travail des exercices de la table
    // du moteur (`Moteur.zoneDeMobilite`), de la semaine de `jour` (lundi au jour compris), tenues de chaque côté comptées deux fois.
    // Un fait ; la règle (10 minutes par zone) est au moteur.
    function minutesDeMobiliteParZone(c, jour) {
      var J = Moteur.jourCivil(jour), sortie = {};
      if (!J) return sortie;
      var b = Semaine.bornesSemaine(new Date(J + 'T12:00:00'));
      var lundi = b ? Moteur.jourCivil(b.lundi) : null;
      if (!lundi) return sortie;
      (c.seances || []).forEach(function (s) {
        var jr = s && s.debut ? jourDeLaSeance(s.debut) : null;
        if (!jr || jr < lundi || jr > J) return;
        (c.seriesDe(s.id) || []).forEach(function (x) {
          if (!x || !x.exercise_slug || !Modele.estTravail(x) || Modele.estHorsCalcul(x)) return;
          var z = Moteur.zoneDeMobilite(x.exercise_slug), d = Number(x.duree_s);
          if (!z || !(d > 0)) return;
          sortie[z] = (sortie[z] || 0) + d * Moteur.coteDeMobilite(x.exercise_slug) / 60;
        });
      });
      return sortie;
    }

    // 193-4 (MOTEUR §9.32) — LE MAX ESTIMÉ D'AVANT LA SEMAINE DE TEST, par exercice : la force estimée (`Modele.recordsDeLExercice(...).unRM`,
    // Epley) sur les séances STRICTEMENT avant le jour du début de la semaine — figée, elle ne bouge pas pendant les essais. `null` : aucune
    // série de travail estimable. `debut` : le jour civil `AAAA-MM-JJ`.
    function unRMAvantLeTest(c, slug, debut) {
      var avant = new Date(String(debut) + 'T00:00:00');
      var u = isNaN(avant.getTime()) ? null
        : Modele.recordsDeLExercice(seancesDuSlug(c, slug), avant, optionsDesRecords(c, slug)).unRM;
      return u && u.valeur > 0 ? u : null;
    }
    function maxEstimesAvantLeTest(c, slugs, debut) {
      var sortie = {};
      (slugs || []).forEach(function (slug) {
        var u = unRMAvantLeTest(c, slug, debut);
        sortie[slug] = u ? Math.round(u.valeur * 10) / 10 : null;
      });
      return sortie;
    }
    // 23/12/2026 (T02 Q42 C) — LA CHARGE LA PLUS LOURDE déjà faite sur un mouvement avant l'instant `avant` : le record de la médaille
    // (`Modele.recordsDeLExercice(...).lourde`) de chacun de ses `slugs`, le plus haut ; `null` : jamais fait.
    function chargeLaPlusLourde(c, slugs, avant) { return serieLaPlusLourde(c, slugs, avant).charge; }
    // … et la série qui la porte (`{ charge, reps }`, nuls sans historique) : « Je tente mon max » la rappelle.
    function serieLaPlusLourde(c, slugs, avant) {
      var index = c.catalogue() || {}, max = { charge: null, reps: null };
      (slugs || []).forEach(function (slug) {
        var v = Modele.recordsDeLExercice(seancesDuSlug(c, slug), avant, Modele.optionsDeRecord(index[slug] || null)).lourde;
        if (v.charge !== null && (max.charge === null || v.charge > max.charge)) max = { charge: v.charge, reps: v.reps };
      });
      return max;
    }
    // 26/12/2026 — CE QUI RÈGLE LA SEMAINE DE MESURE : la force du moment (`Moteur.forceDuMoment`), figée au premier jour. `maxEstimesAvantLeTest`
    // (le meilleur de toute la vie) ne sert plus qu'aux chauffes.
    function forceDuMomentAvantLeTest(c, slug, debut) {
      var avant = new Date(String(debut) + 'T00:00:00');
      return isNaN(avant.getTime()) ? null : Moteur.forceDuMoment(seancesDuSlug(c, slug), avant, c.catalogue()[slug] || null);
    }
    function maxDuMomentAvantLeTest(c, slugs, debut) {
      var sortie = {};
      (slugs || []).forEach(function (slug) {
        var u = forceDuMomentAvantLeTest(c, slug, debut);
        sortie[slug] = u ? Math.round(u.valeur * 10) / 10 : null;
      });
      return sortie;
    }
    // 202 (MOTEUR §9.32) — D'OÙ VIENT CE MAX : la série (charge, reps, jour) dont `maxDuMomentAvantLeTest` tire son nombre. Au-delà de 5 reps, le calcul
    // est moins fiable et le défaut de la semaine de mesure devient « Série au max ». `null` : aucun max. `reps` 0 : le max est borné par une charge ratée.
    function seriesDuMaxDuMoment(c, slugs, debut) {
      var sortie = {};
      (slugs || []).forEach(function (slug) {
        var u = forceDuMomentAvantLeTest(c, slug, debut);
        sortie[slug] = u ? { charge: u.serie.charge, reps: u.serie.reps, date: Moteur.jourCivil(new Date(u.serie.date)) } : null;
      });
      return sortie;
    }
    // 19/11/2026 (MOTEUR §9.32, « Pas d'essai sur un vieux max ») — LA REPRISE DE CHAQUE BARRE au premier jour de la semaine de mesure : un FAIT, lu par
    // la notion existante (`Moteur.repriseDe` : les séances de la barre STRICTEMENT avant le jour, l'écart habituel, la coupure ; aucune fenêtre de
    // plus). Même gel que `unRMAvantLeTest` (minuit local du jour de début). `aucune` · `courte` · `longue` ; `Moteur.testBarreTestable` décide.
    // 01/12/2026 (Q3, I290) — `plus65` : 65 ans et plus (`true` seulement, âge connu), GELÉ à ce même jour de début par l'appelant : la reprise longue à 65 ans et plus
    // (`Moteur.repriseDe`, `o.plus65`) ne se lit pas à l'âge d'un autre jour.
    function reprisesAvantLeTest(c, slugs, debut, plus65) {
      var avant = new Date(String(debut) + 'T00:00:00'), sortie = {};
      (slugs || []).forEach(function (slug) {
        sortie[slug] = isNaN(avant.getTime()) ? null : Moteur.repriseDe(seancesDuSlug(c, slug), avant, { plus65: plus65 === true });
      });
      return sortie;
    }

    // 26/12/2026 (MOTEUR §9.41, règle 6 ; delta « chauffes et habitudes ») — CE QUE CHAQUE SÉANCE A DIT DES CHAUFFES D'UN EXERCICE : `{ [slug]: { premier: [marques],
    // deja: [marques] } }`, de la plus ancienne à la plus récente, avant `debut`. Un FAIT, lu sur les gestes (`Seance.marqueDesChauffes`) : une marque au plus par séance,
    // à la place écrite ce jour-là ; un jour neutre et une ligne de sa routine n'en font pas partie ; une chauffe posée d'office ne compte ('=') que si elle a été faite.
    // La règle (« 4 d'affilée ») est au moteur (`habitudeDesGestes`). `oublis` (`Retenu.oublisDe`) : ce que la personne a effacé au Profil ne compte plus.
    function marquesDesChauffes(c, slugs, debut, oublis) {
      var sortie = {}, limite = Date.parse(debut), gestesDe = {};
      (c.seances || []).forEach(function (s) { if (s && s.id) gestesDe[s.id] = s.gestes; });
      (slugs || []).forEach(function (slug) {
        var m = { premier: [], deja: [] }, anciens = 0, oubli = ((oublis || {}).chauffes || {})[slug] || {};
        var efface = function (g, place) { return Date.parse(g.debut) <= Date.parse(oubli[place]); };
        seancesDuSlug(c, slug).filter(function (g) {
          var d = Date.parse(g.debut);
          return !isNaN(d) && (isNaN(limite) || d < limite);
        }).sort(function (a, b) { return Date.parse(a.debut) - Date.parse(b.debut); }).forEach(function (g) {
          var q = Seance.marqueDesChauffes(gestesDe[g.id], slug);
          var faite = g.series.some(function (x) { return Modele.typeDe(x) === 'echauffement'; });
          // Avant le 26/12/2026, deux ajouts d'affilée suffisaient : qui l'avait la garde ('acquis'), sauf si une séance d'alors l'a déjà rompue.
          anciens = q && q.ancien && q.sens === '+' && !efface(g, 'premier') ? anciens + 1 : 0;
          if (!q && !faite && m.premier[m.premier.length - 1] === 'acquis') m.premier.push('0');
          if (!q || q.neutre || q.routine) return;
          if (q.sens === '=' && !faite || efface(g, q.place)) return;
          m[q.place].push(anciens >= Moteur.CHAUFFE_ACQUIS ? 'acquis' : q.sens);
        });
        sortie[slug] = m;
      });
      return sortie;
    }

    // Les exercices dont une séance a dit quelque chose des chauffes (« Ce que le coach a retenu »).
    function exercicesAuxChauffesDites(c) {
      var vus = {};
      (c.seances || []).forEach(function (s) {
        (Array.isArray(s && s.gestes) ? s.gestes : []).forEach(function (g) { if (g && g.slug && !vus[g.slug] && Seance.marqueDesChauffes(s.gestes, g.slug)) vus[g.slug] = true; });
      });
      return Object.keys(vus);
    }

    // 26/12/2026 — les mêmes marques pour la mobilité (`Seance.marqueDeLaMobilite`), de la plus ancienne à la plus récente.
    function marquesDeLaMobilite(c, debut, oublis) {
      var limite = Date.parse(debut), oubli = Date.parse((oublis || {}).mobilite);
      return (c.seances || []).map(function (s) {
        return { quand: Date.parse(s && s.debut), marque: s && s.statut !== 'en_cours' ? Seance.marqueDeLaMobilite(s.gestes) : null };
      }).filter(function (x) {
        return x.marque && !x.marque.neutre && !isNaN(x.quand) && !(x.quand >= limite) && !(x.quand <= oubli);
      }).sort(function (a, b) { return a.quand - b.quand; }).map(function (x) { return x.marque.sens; });
    }

    // 197 (MOTEUR §9.36) — LA SEMAINE « FORME ET SANTÉ » (lundi au jour compris) : un FAIT, jamais un reproche.
    //   · le renforcement : les jours de la semaine qui ont une séance de musculation (`Semaine.estSeanceDeMusculation`) ;
    //   · le cardio : les minutes des séries de travail des exercices de nature `cardio` (durée), l'intense comptant double. L'intensité est
    //     lue sur ce qui existe : le RPE de la série (8 ou plus = intense, convention) ; sans RPE, tout est modéré.
    // Rend `{ renforcement: { faites, cible }, cardio: { minutes, equivalent, cible, reste, intenses } }` ; `minutes` est la durée réelle,
    // `equivalent` les minutes de cardio modéré (l'intense x2), `reste` ce qui manque à la cible (jamais négatif).
    function semaineDeForme(c, jour) {
      var J = Moteur.jourCivil(jour), sortie = { renforcement: { faites: 0, cible: Moteur.FORME_RENFORCEMENT_CIBLE },
        cardio: { minutes: 0, equivalent: 0, cible: Moteur.FORME_CARDIO_CIBLE_MIN, reste: Moteur.FORME_CARDIO_CIBLE_MIN, intenses: 0 } };
      if (!J) return sortie;
      var b = Semaine.bornesSemaine(new Date(J + 'T12:00:00'));
      var lundi = b ? Moteur.jourCivil(b.lundi) : null;
      if (!lundi) return sortie;
      var index = (c.catalogue && c.catalogue()) || {}, jours = {}, min = 0, eq = 0, intenses = 0;
      (c.seances || []).forEach(function (s) {
        var jr = s && s.debut && s.statut !== 'en_cours' ? jourDeLaSeance(s.debut) : null;
        if (!jr || jr < lundi || jr > J) return;
        var series = c.seriesDe(s.id) || [];
        if (Semaine.estSeanceDeMusculation(series, index)) jours[jr] = true;
        series.forEach(function (x) {
          var d = Semaine.secondesDeCardio(x, x && index[x.exercise_slug]);
          if (!d) return;
          var intense = Number(x.rpe) >= Moteur.CARDIO_RPE_INTENSE;
          min += d / 60; eq += d / 60 * (intense ? Moteur.FORME_INTENSE_FACTEUR : 1);
          if (intense) intenses += d / 60;
        });
      });
      sortie.renforcement.faites = Object.keys(jours).length;
      sortie.cardio = { minutes: Math.round(min), equivalent: Math.round(eq), cible: Moteur.FORME_CARDIO_CIBLE_MIN,
        reste: Math.max(0, Moteur.FORME_CARDIO_CIBLE_MIN - Math.round(eq)), intenses: Math.round(intenses) };
      return sortie;
    }

    // 199 (MOTEUR §9.37) — LES JOURS DE CARDIO RÉGULIERS : un FAIT lu dans les séances, rien n'est demandé. Un jour de la semaine (lundi = 0)
    // est régulier quand, sur les QUATRE semaines pleines (lundi au dimanche) qui précèdent la semaine de `jour`, il porte un jour de cardio
    // au moins 3 fois. Un jour de cardio : les séries de travail des exercices de nature `cardio` de ce jour civil durent plus de 30 min en tout,
    // ou l'une est intense (RPE de 8 ou plus, `Moteur.CARDIO_RPE_INTENSE`). Rend `{ jours: [lundi = 0…], semaines: { jour: n sur 4 } }`.
    var CARDIO_LONG_S = 30 * 60, CARDIO_SEMAINES = 4, CARDIO_REGULIER_MIN = 3;
    // Le cardio noté du jour `debut` (compris) au jour `fin` (exclu), par jour civil : `{ jour: { s, intense } }`. `garde(series, index)` : les séances lues, toutes sans elle.
    function cardioParJour(c, debut, fin, garde) {
      var index = (c.catalogue && c.catalogue()) || {}, parJour = {};
      (c.seances || []).forEach(function (s) {
        var jr = s && s.debut && s.statut !== 'en_cours' ? jourDeLaSeance(s.debut) : null;
        if (!jr || jr < debut || jr >= fin) return;
        var series = c.seriesDe(s.id) || [];
        if (garde && !garde(series, index)) return;
        series.forEach(function (x) {
          var d = Semaine.secondesDeCardio(x, x && index[x.exercise_slug]);
          if (!d) return;
          var o = parJour[jr] || (parJour[jr] = { s: 0, intense: false });
          o.s += d;
          if (Number(x.rpe) >= Moteur.CARDIO_RPE_INTENSE) o.intense = true;
        });
      });
      return parJour;
    }
    // 26/12/2026 — combien de minutes de cardio par semaine la personne note À CÔTÉ de ses séances de musculation, en moyenne sur les quatre semaines qui finissent
    // la veille de `jour`. Le vélo de fin de séance n'y est pas : refaire son programme ne doit pas enlever celui qu'on fait déjà.
    function cardioACote(c, jour) {
      var J = Moteur.jourCivil(jour);
      if (!J) return 0;
      var debut = new Date(J + 'T12:00:00');
      debut.setDate(debut.getDate() - 7 * CARDIO_SEMAINES);
      var parJour = cardioParJour(c, Moteur.jourCivil(debut), J, function (series, index) { return !Semaine.estSeanceDeMusculation(series, index); });
      return Math.round(Object.keys(parJour).reduce(function (t, jr) { return t + parJour[jr].s; }, 0) / 60 / CARDIO_SEMAINES);
    }
    function joursDeCardioReguliers(c, jour) {
      var vide = { jours: [], semaines: {} }, J = Moteur.jourCivil(jour);
      if (!J) return vide;
      var b = Semaine.bornesSemaine(new Date(J + 'T12:00:00'));
      var lundi = b ? b.lundi : null;
      if (!lundi) return vide;
      var parJour = cardioParJour(c, Moteur.jourCivil(Semaine.decalerSemaine(lundi, -CARDIO_SEMAINES).lundi), Moteur.jourCivil(lundi));
      var semaines = {};
      Object.keys(parJour).forEach(function (jr) {
        var o = parJour[jr];
        if (!(o.s > CARDIO_LONG_S || o.intense)) return;
        var d = new Date(jr + 'T12:00:00'), wd = Modele.rangDansLaSemaine(d);
        semaines[wd] = (semaines[wd] || 0) + 1;
      });
      var jours = Object.keys(semaines).map(Number).filter(function (wd) { return semaines[wd] >= CARDIO_REGULIER_MIN; }).sort(function (a, b2) { return a - b2; });
      var reguliers = {};
      jours.forEach(function (wd) { reguliers[wd] = semaines[wd]; });
      return { jours: jours, semaines: reguliers };
    }

    // 225 (MOTEUR §9.40) — L'ACTIVITÉ NOTÉE DE LA VEILLE : un FAIT lu dans les séances (jamais une habitude déclarée). La veille civile de
    // `jour` porte une séance qui est une activité (`Semaine.estActivite`), intense (`Moteur.intensiteDActivite`) et dont le sport charge
    // les jambes (`Moteur.activiteChargeLesJambes`) ? Rend `{ seanceId, slug, nom, jour }`, sinon `null`. La plus récente des séances de
    // la veille ; une séance en cours n'en est pas une.
    function activiteDeLaVeille(c, jour) {
      var J = Moteur.jourCivil(jour);
      if (!J) return null;
      var veille = Moteur.jourCivil(new Date(new Date(J + 'T12:00:00').getTime() - 24 * 3600 * 1000));
      var index = (c.catalogue && c.catalogue()) || {}, trouvee = null;
      (c.seances || []).forEach(function (s) {
        if (!s || !s.debut || s.statut === 'en_cours' || jourDeLaSeance(s.debut) !== veille) return;
        var series = (c.seriesDe ? c.seriesDe(s.id) : []) || [];
        if (!Semaine.estActivite(series, index) || Moteur.intensiteDActivite(series.filter(Modele.estTravail)) !== 'intense') return;
        var slug = null;
        series.forEach(function (x) { if (!slug && Moteur.activiteChargeLesJambes(x.exercise_slug)) slug = x.exercise_slug; });
        if (!slug || (trouvee && String(trouvee.debut) > String(s.debut))) return;
        trouvee = { seanceId: s.id, slug: slug, nom: (index[slug] && index[slug].nom) || null, jour: veille, debut: s.debut };
      });
      if (!trouvee) return null;
      delete trouvee.debut;
      return trouvee;
    }

    // ── 24/12/2026 — CE QU'UNE SÉANCE A DE PARTICULIER, pour les succès insolites (`insolites.js`, qui dit la forme d'une séance lue et d'une série lue) ──
    //
    // Chaque champ vient de sa source unique ; rien n'est jugé ici. Le coach ne lit rien de ceci (garde d'architecture). `o` : `{ profil, salles }` (`salles` : les textes
    // rattachés à une salle, `THSalles.identite`). Rend `{ seance(id, heureRattrapee), avant(id), toutes(), permises(slugs) }`.
    //
    // Chargées sur un bout de la barre, ou barre d'un autre poids : les disques « de chaque côté » ne se déduisent pas de la charge.
    var AUTRES_BARRES = ['landmine', 'meadows', 'bar', 'ez', 'hex'], PETIT_DISQUE_KG = 1.25;
    // Une lecture par exercice et par catalogue. Un exercice inconnu n'est ni « sans matériel » ni « jambes ». Le bas du dos travaille avec le haut comme avec le bas : il ne
    // range l'exercice ni en haut ni en bas, comme les abdos (une séance jambes finie par des hyperextensions reste une séance jambes).
    var exercicesLus = new WeakMap();
    function exerciceLu(slug, index) {
      var lus = exercicesLus.get(index), f = index[slug] || null, etages = {}, mots;
      if (!lus) { lus = {}; exercicesLus.set(index, lus); }
      if (lus[slug]) return lus[slug];
      if (!f) return (lus[slug] = { slug: slug, mots: [], equipement: null, famille: null, barre: null, barreDroite: false, bas: false, haut: true, pectoraux: false, mollets: false, muscu: true, dehors: false });
      var muscles = f.muscles_primaires || [];
      muscles.forEach(function (m) { var z = Semaine.zoneDuMuscle(m); if (z && z.etage && m !== 'bas_du_dos') etages[z.etage] = true; });
      mots = racine.THRoutines.replier(f.nom).split(' ');
      return (lus[slug] = { slug: slug, mots: mots, equipement: f.equipement || null, famille: Modele.mouvementDeLaFiche(f), barre: racine.THGenerateur.familleDeBarre(slug, index),
        barreDroite: f.equipement === 'barre' && f.barre_charge_fixe !== true && !mots.some(function (m) { return AUTRES_BARRES.indexOf(m) >= 0; }),
        bas: etages.bas === true, haut: etages.haut === true, pectoraux: muscles.indexOf('pectoraux') >= 0, mollets: muscles.indexOf('mollets') >= 0,
        muscu: muscles.length > 0, dehors: f.hors_salle === true });
    }
    // « MM-JJ », ou null. Un 1er janvier n'est pas un anniversaire connu : l'ancien questionnaire ne demandait que l'année et rangeait « AAAA-01-01 » (décision 144).
    function jourDeNaissance(profil) {
      var j = profil && typeof profil.date_naissance === 'string' ? profil.date_naissance.slice(5, 10) : '';
      return /^\d{2}-\d{2}$/.test(j) && j !== '01-01' ? j : null;
    }
    function lectureDesInsolites(c, o) {
      var Profil = racine.THProfil, index = (c.catalogue && c.catalogue()) || {}, profil = o.profil;
      var barre = Profil.barreDe(profil), disques = Profil.disquesPresentsDuProfil(profil), naissance = jourDeNaissance(profil), rangees = null;
      // La charge demande-t-elle un disque de 1,25 kg de chaque côté, avec la barre et les disques de « Ma salle » ?
      function demandeLesPetitsDisques(e, charge) {
        if (!e.barreDroite) return false;
        var d = Moteur.decomposerCharge(charge, barre, disques);
        return d.ok === true && d.parCote.indexOf(PETIT_DISQUE_KG) >= 0;
      }
      function lire(se, heureRattrapee) {
        var lignes = Modele.trierParRang(c.seriesDe(se.id) || []), debut = new Date(se.debut), exo = 0, precedent = null, series = [];
        lignes.forEach(function (x) {
          if (precedent !== null && precedent !== x.exercise_slug) exo++;
          precedent = x.exercise_slug;
          if (!Modele.compteAuVolume(x)) return;   // du travail fait : ni échauffement, ni dégressive, ni série à 0 rep
          var e = exerciceLu(x.exercise_slug, index), charge = nombreOuNul(x.charge_kg);
          series.push(Object.assign({}, e, { exo: exo, charge: charge, reps: nombreOuNul(x.reps), duree: nombreOuNul(x.duree_s), distance: nombreOuNul(x.distance_m), elastique: !!x.elastique,
            heure: (x.validee_a ? new Date(x.validee_a) : debut).getHours(), petitsDisques: demandeLesPetitsDisques(e, charge) }));
        });
        var minutes = Modele.dureeDeSeanceMin(se.debut, se.fin, se.gestes);   // plus de 5 h : un chrono oublié, la durée ne se connaît pas
        return { id: se.id, jour: Moteur.jourCivil(se.debut), semaine: debut.getDay() || 7, heure: debut.getHours(),
          minutes: minutes === null || minutes * 60000 > Modele.SEANCE_LONGUE_MS ? null : minutes, salle: racine.THSalles.identite(se.salle, o.salles),
          activite: Semaine.estActivite(lignes, index), muscu: Semaine.estSeanceDeMusculation(lignes, index),
          machinePrise: (se.gestes || []).some(function (g) { return !!g && g.geste === 'machine_prise'; }),
          heureRattrapee: heureRattrapee === true, anniversaire: naissance, series: series };
      }
      // Les séances terminées, de la plus ancienne à la plus récente.
      function terminees() {
        return rangees = rangees || (c.seances || []).filter(function (s) { return s && s.id && s.debut && s.statut !== 'en_cours' && Moteur.jourCivil(s.debut); })
          .sort(function (x, y) { return Date.parse(x.debut) - Date.parse(y.debut); });
      }
      function trouver(id) { return terminees().filter(function (s) { return s.id === id; })[0] || null; }
      return {
        seance: function (id, heureRattrapee) { var se = trouver(id); return se ? lire(se, heureRattrapee) : null; },
        avant: function (id) {
          var se = trouver(id), t = se ? Date.parse(se.debut) : 0;
          return terminees().filter(function (s) { return s.id !== id && Date.parse(s.debut) < t; }).map(function (s) { return lire(s); });
        },
        toutes: function () { return terminees().map(function (s) { return lire(s); }); },
        // Des exercices lus comme des séries faites, chiffres au large : ce que ce matériel permet (`Insolites.possibles`).
        permises: function (slugs) {
          var petits = disques.indexOf(PETIT_DISQUE_KG) >= 0;
          return slugs.map(function (k) {
            var e = exerciceLu(k, index);
            return Object.assign({}, e, { exo: 0, charge: 60, reps: 999, duree: 9999, distance: 99999, elastique: false, heure: 20, petitsDisques: e.barreDroite && petits });
          });
        }
      };
    }

    return {
      activiteDeLaVeille: activiteDeLaVeille, seriesAilleurs: seriesAilleurs,
      marquesDesChauffes: marquesDesChauffes, exercicesAuxChauffesDites: exercicesAuxChauffesDites, marquesDeLaMobilite: marquesDeLaMobilite,
      semaineDeForme: semaineDeForme,
      joursDeCardioReguliers: joursDeCardioReguliers,
      cardioACote: cardioACote,
      minutesDeMobiliteParZone: minutesDeMobiliteParZone,
      maxEstimesAvantLeTest: maxEstimesAvantLeTest,
      chargeLaPlusLourde: chargeLaPlusLourde,
      serieLaPlusLourde: serieLaPlusLourde,
      reprisesAvantLeTest: reprisesAvantLeTest,
      maxDuMomentAvantLeTest: maxDuMomentAvantLeTest,
      seriesDuMaxDuMoment: seriesDuMaxDuMoment,
      entreeFatigue: entreeFatigue,
      entreeDuBilan: entreeDuBilan,
      ordreDeLaPeriode: ordreDeLaPeriode,
      tempsALaSalle: tempsALaSalle, heuresParSeance: heuresParSeance,
      lectureDesInsolites: lectureDesInsolites,
      bilanDePeriode: bilanDePeriode,
      medaillesDeLAnnee: medaillesDeLAnnee,
      salleDeLaScene: salleDeLaScene,
      faitsDuJeuDeLaPeriode: faitsDuJeuDeLaPeriode,
      entreeDuParcours: entreeDuParcours,
      parcoursDe: parcoursDe,
      seancesAvecSeries: seancesAvecSeries,
      seriesComptees: seriesComptees, carnetPartage: carnetPartage,
      recordsSansDepasser: recordsSansDepasser,
      scoresDeGuilde: scoresDeGuilde,
      TYPES_DE_LA_GUILDE: TYPES_DE_LA_GUILDE,
      cleDuCorpus: cleDuCorpus,
      cleDuJeu: cleDuJeu,
      seancesDuSlug: seancesDuSlug,
      seancesDeLExercice: seancesDeLExercice,
      groupeDuJour: groupeDuJour,
      tenuesDeLExercice: tenuesDeLExercice, tenuesParSeance: tenuesParSeance, repriseDeLaFigure: repriseDeLaFigure, figuresAReprendre: figuresAReprendre,
      noteDeLaDerniereFois: noteDeLaDerniereFois,
      estUneNote: estUneNote,
      noteDeLExercice: noteDeLExercice,
      pointsDeLExercice: pointsDeLExercice,
      departAZero: departAZero, barreEnAttente: barreEnAttente, barreRevenue: barreRevenue, sansLesBarresQuittees: sansLesBarresQuittees,
      essaiAZero: essaiAZero,
      semainesDeSuite: semainesDeSuite,
      derniereHausseDuRecord: derniereHausseDuRecord,
      faitsDuNiveau: faitsDuNiveau, debutsDesSeances: debutsDesSeances, seancesDEntrainement: seancesDEntrainement, seancesTenues: seancesTenues, exercicesACharge: exercicesACharge, seancesRecentesDe: seancesRecentesDe,
      exercicesDeProgression: exercicesDeProgression,
      ceQuiAProgresse: ceQuiAProgresse,
      recordsDeLaSeance: recordsDeLaSeance,
      detailDeLaSeance: detailDeLaSeance,
      contexteDeCharge: contexteDeCharge,
      recordsDuMois: recordsDuMois,
      meilleureSerieDeTravail: meilleureSerieDeTravail,
      departDeWinterArc: departDeWinterArc,
      etatDeWinterArc: etatDeWinterArc,
      finDeWinterArc: finDeWinterArc,
      clotureDeWinterArc: clotureDeWinterArc,
      filmDeWinterArc: filmDeWinterArc,
      corpsDeLAnnee: corpsDeLAnnee,
      choixDeWinterArc: choixDeWinterArc,
      recordsDeLaFenetre: recordsDeLaFenetre,
      dernierRecord: dernierRecord,
      historiqueDesRecords: historiqueDesRecords,
      seanceDesRecords: seanceDesRecords,
      recordsDeLaSerie: recordsDeLaSerie, recordSousLaSerie: recordSousLaSerie,
      medaillesDeLaListe: medaillesDeLaListe,
      repartitionDesMedailles: repartitionDesMedailles,
      medaillesDuSommaire: medaillesDuSommaire,
      ancienRecordDeLExercice: ancienRecordDeLExercice,
      recordsDuJour: recordsDuJour,
      recapDeLaSeance: recapDeLaSeance,
      remplacementsDe: remplacementsDe,
      estLaPremiereSeance: estLaPremiereSeance,
      derniereSalleDeclaree: derniereSalleDeclaree,
      premierPariDuCompte: premierPariDuCompte,
      parisRatesALaSuite: parisRatesALaSuite,
      parisDuCoach: parisDuCoach,
      faitDeLExercice: faitDeLExercice,
      ceQuiManque: ceQuiManque,
      journalDuJour: journalDuJour,
      journalDeLaSeance: journalDeLaSeance,
      recordsDuJournal: recordsDuJournal,
      recordsAPartager: recordsAPartager,
      nomsDesRecordsDeLaSeance: nomsDesRecordsDeLaSeance,
      nomsDesRecordsDuJournal: nomsDesRecordsDuJournal,
      donneesDuRecordAPartager: donneesDuRecordAPartager,
      vraisemblanceDeLaSerie: vraisemblanceDeLaSerie, refusDeSaisie: refusDeSaisie, refusDeBorne: refusDeBorne,
      questionDuRecord: questionDuRecord,
      GENRES_DE_QUESTION: GENRES_DE_QUESTION,
      CONFIRMATIONS_POUR_APPRENDRE: CONFIRMATIONS_POUR_APPRENDRE,
      medaillesDuSocial: medaillesDuSocial,
      semaineDe: semaineDe,
      resumeDeLaSemaine: resumeDeLaSemaine,
      chiffresParSemaine: chiffresParSemaine,
      fenetreDe: fenetreDe,
      echellesDeLaSemaine: echellesDeLaSemaine,
      datesDesExercices: datesDesExercices,
      exercicesFaitsParSeance: exercicesFaitsParSeance,
      seancesParExercice: seancesParExercice,
      exercicesDeLaRoutine: exercicesDeLaRoutine,
      exercicesRecents: exercicesRecents,
      compterExercices: compterExercices,
      ceQueJeSais: ceQueJeSais,
      programmeDeduit: programmeDeduit,
      historiqueDesExercices: historiqueDesExercices,
      recentsDesExercices: recentsDesExercices,
      marchesTenues: marchesTenues, versionGardee: versionGardee,
      faitsDesMarches: faitsDesMarches,
      chutesDeReps: chutesDeReps,
      reposReelsDe: reposReelsDe,
      tempsParSerie: tempsParSerie,
      habitudes: habitudes,
      derniereSeance: derniereSeance,
      signaturesDesSeances: signaturesDesSeances,
      datesDeLaFenetre: datesDeLaFenetre,
      seancesDesRoutines: seancesDesRoutines,
      semaineDuProgramme: semaineDuProgramme,
      oublierDates: oublierDates,
      faitsDuJeu: faitsDuJeu,
      BARRES_DU_JEU: BARRES_DU_JEU,
      barresDuBilan: barresDuBilan,
      BARRES_DU_BILAN: BARRES_DU_BILAN
    };
  }

  var api = { creer: creer };
  racine.THFaits = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
