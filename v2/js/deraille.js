// v2/js/deraille.js — la semaine qui déraille (chantier 99, MOTEUR §9.24).
//
// Un programme à jours prévus (`routines.jours`, v2_084) ; une routine prévue un jour passé de la semaine n'a pas eu
// lieu. À l'ouverture de l'app, une carte, sans reproche, qui parle de ce qui reste à placer (« Il reste Jambes à placer cette semaine. ») et
// propose : décaler la suite, répartir ses séries dans la semaine, ou garder la séance du jour. En fin de semaine :
// ajouter un exercice à la séance du jour, ou non. Avec « Moins en ce moment » (`tempsReponse`), jamais d'ajout : décaler
// ou garder, et sans décalage possible, pas de carte.
// `tempsReponse` : `profil.temps_reponse`, lu par `Moteur.disaitMoinsDeTemps`.
//
// ⚠️ LA RÉFÉRENCE EST TOUJOURS LE PROGRAMME (décision du 15/10/2026, « un fil ») : les séries que prévoient ses
// routines, jamais l'historique. Le coach ne dit jamais « moins que d'habitude » et ne propose jamais plus que ce que
// prévoit la routine manquée. La « semaine » = les routines qui ont un jour.
//
// ⚠️ IL LIT CE QUI EXISTE : la structure d'une routine et ses muscles (`Moteur.structureDeRoutine`), la durée
// (`Moteur.dureeEstimee`), le volume pondéré (`Semaine.volumeParMuscle`) ; ce qui a été fait cette semaine vient de
// `faits.js` (`semaineDuProgramme`).
//
// L'entrée : `{ jour: 'AAAA-MM-JJ', debutant, dureeMax_s, routines: [{ id, nom, jours, exercices }], catalogue: {slug:
// exo}, seances: [{ jour, routine_id, slugs }], volume: { muscle: séries faites cette semaine }, etat }`, `etat` étant
// ce que la personne a décidé cette semaine (`{ lundi, questions: { cle: choix }, planning, ajouts }`) ou null.
// Pur : aucun DOM, aucun réseau, aucun stockage, aucune horloge.

(function (racine) {
  'use strict';

  function Moteur() { return racine.THMoteur; }
  function Semaine() { return racine.THSemaine; }
  function Modele() { return racine.THModele; }
  // Les séries pondérées d'un muscle dans une séance : UNE constante, celle du générateur (`THGenerateur.PAR_SEANCE`,
  // ~11, Remmert, Pelland et al. 2025), lue ici à l'appel (audit du 16/10/2026, 01 #4 : « sous 10 » ici et « au plus
  // 11 » là-bas étaient deux plafonds pour le même concept).
  function parSeance() { return racine.THGenerateur.PAR_SEANCE; }

  // Les jours, du lundi au dimanche : écrits une fois, dans `THModele` (124, audit du 16/10/2026, 06 #15).
  function noms() { return Modele().JOURS_DEPUIS_LUNDI; }
  // Récupération (décision 3) : en jours du calendrier, sans l'heure. J+2 ; débutant (questionnaire) : J+3.
  var ECART = 2, ECART_DEBUTANT = 3;
  // Répartir dans une séance qui travaille déjà le muscle : il reste au plus à `parSeance()` séries pondérées dans la
  // séance, ajouts compris (15/10/2026, plafond unifié le 16/10/2026).
  function prefixe() {
    return new RegExp('^(' + noms().map(function (j) { return j.charAt(0).toUpperCase() + j.slice(1); }).join('|') + ') — ');
  }

  // ── Les jours ────────────────────────────────────────────────────────────
  // Le numéro d'un jour civil et son inverse : l'arithmétique du moteur, écrite une fois (124, audit du 16/10/2026, 01 #14).
  function numero(j) { return Moteur().numeroDuJour(j); }
  function jourDeSemaine(n) { return racine.THModele.rangDuNumero(n) + 1; }   // 1 = lundi
  function civil(n) { return Moteur().jourDuNumero(n); }
  function lundiDe(j) { return racine.THModele.lundiDuJour(j); }   // 13/12/2026 : le lundi du jour civil, UNE fonction

  // Le jour d'une routine écrite par le générateur : le préfixe exact « <Jour> — » (la règle de v2_084).
  function jourDuNom(nom) {
    var m = prefixe().exec(String(nom || ''));
    return m ? [noms().indexOf(m[1].toLowerCase()) + 1] : null;
  }
  // Le nom montré : sans le préfixe du jour (« Lundi — Jambes » → « Jambes »).
  function nomCourt(nom) { return String(nom || '').replace(prefixe(), '') || String(nom || ''); }
  function joursValides(j) {
    if (!Array.isArray(j) || !j.length) return null;
    var ok = j.map(Number).filter(function (x) { return x >= 1 && x <= 7 && Math.floor(x) === x; });
    return ok.length === j.length ? ok.sort() : null;
  }

  // ── Le programme ─────────────────────────────────────────────────────────
  function structure(r, cat) { return Moteur().structureDeRoutine(r.exercices || [], cat || {}); }
  function primaires(st) {
    var m = {};
    st.forEach(function (e) { if (e.tr > 0) e.prim.forEach(function (x) { m[x] = true; }); });
    return Object.keys(m);
  }
  function fatigues(st) {
    var m = {};
    st.forEach(function (e) { if (e.tr > 0) e.prim.concat(e.stab).forEach(function (x) { m[x] = true; }); });
    return m;
  }
  function seriesDe(st) { return st.reduce(function (t, e) { return t + (e.tr || 0); }, 0); }
  // Le volume prévu, par la règle du volume (1, ½, ¼) : une série de travail par ligne prévue.
  function volumePrevu(placements, parId, cat) {
    var series = [];
    placements.forEach(function (p) {
      (parId[p.routine].exercices || []).forEach(function (e) {
        (e.series || []).forEach(function (s) {
          if (Modele().estTravailPrevuAvecReculs(s)) series.push({ exercise_slug: e.exercise_slug, type_serie: 'travail' });
        });
      });
    });
    var liste = Object.keys(cat || {}).map(function (k) { return Object.assign({ slug: k }, cat[k]); });
    var v = {};
    Semaine().volumeParMuscle(series, liste).forEach(function (x) { v[x.muscle] = x.series; });
    return v;
  }

  // Le volume d'une structure de séance, par la règle du volume (1, ½, ¼ par série de travail).
  function volumeDeStructure(stc, cat) {
    var series = [];
    stc.forEach(function (e) { for (var t = 0; t < (e.tr || 0); t++) series.push({ exercise_slug: e.slug, type_serie: 'travail' }); });
    var liste = Object.keys(cat || {}).map(function (k) { return Object.assign({ slug: k }, cat[k]); });
    var v = {};
    Semaine().volumeParMuscle(series, liste).forEach(function (y) { v[y.muscle] = y.series; });
    return v;
  }

  // Les placements de la semaine : la routine et son jour, ou le planning décidé (« la suite se décale »).
  function placementsDe(routines, etat) {
    var base = [];
    routines.forEach(function (r) { (r.jours || []).forEach(function (j) { base.push({ routine: r.id, jour: j }); }); });
    var ids = {};
    routines.forEach(function (r) { ids[r.id] = true; });
    var p = etat && Array.isArray(etat.planning) ? etat.planning.filter(function (x) { return ids[x.routine]; }) : base;
    return p.slice().sort(function (a, b) { return a.jour - b.jour; })
      .map(function (x, i) { return { id: i, routine: x.routine, jour: x.jour }; });
  }

  function seriesTexte(n) { return Modele().nombre(n) + ' série' + (n >= 2 ? 's' : ''); }

  // ── La règle de récupération ─────────────────────────────────────────────
  // `a`, `b` : `{ n, prim }`. Un conflit : un muscle principal en commun à moins de `ecart` jours.
  function conflit(a, b, ecart) {
    if (Math.abs(a.n - b.n) >= ecart) return false;
    return a.prim.some(function (m) { return b.prim.indexOf(m) >= 0; });
  }

  // ── La carte ─────────────────────────────────────────────────────────────
  function semaineQuiDeraille(e) {
    var x = e || {};
    var auj = numero(x.jour);
    if (auj === null) return null;
    var cat = x.catalogue || {};
    var routines = (x.routines || []).filter(function (r) { return r && r.id && joursValides(r.jours); })
      .map(function (r) { return Object.assign({}, r, { jours: joursValides(r.jours) }); });
    // Décision 1 : seulement avec un programme à jours prévus.
    if (!routines.length) return null;
    var lundi = auj - jourDeSemaine(auj) + 1;
    var etat = x.etat && x.etat.lundi === civil(lundi) ? x.etat : null;
    var questions = (etat && etat.questions) || {};
    var parId = {}, st = {};
    routines.forEach(function (r) { parId[r.id] = r; st[r.id] = structure(r, cat); });
    var ecart = x.debutant ? ECART_DEBUTANT : ECART;
    var jAuj = jourDeSemaine(auj);
    var placements = placementsDe(routines, etat);

    // Les séances faites : de la semaine (pour « a eu lieu ») et des jours d'avant (pour la récupération).
    var faites = (x.seances || []).map(function (s) {
      var n = numero(s.jour);
      var prim = {};
      (s.slugs || []).forEach(function (sl) { ((cat[sl] || {}).muscles_primaires || []).forEach(function (m) { prim[m] = true; }); });
      return { n: n, routine: s.routine_id || null, prim: Object.keys(prim) };
    }).filter(function (s) { return s.n !== null && s.n <= auj; });
    var semaine = faites.filter(function (s) { return s.n >= lundi; });

    // Les séances manquées : un placement d'un jour passé de la semaine, sans séance de sa routine cette semaine.
    var faitesParRoutine = {};
    semaine.forEach(function (s) { if (s.routine) faitesParRoutine[s.routine] = (faitesParRoutine[s.routine] || 0) + 1; });
    var manquees = [];
    placements.forEach(function (p) {
      if (p.jour >= jAuj) return;
      if (faitesParRoutine[p.routine] > 0) { faitesParRoutine[p.routine]--; return; }
      manquees.push(p);
    });
    var cle = function (p) { return p.routine + '@' + p.jour; };
    // Décision 7 : une seule fois par séance manquée.
    var ouvertes = manquees.filter(function (p) { return !questions[cle(p)]; });
    if (!ouvertes.length) return null;

    // Le retard par muscle : ce que prévoit le programme cette semaine, moins ce qui est fait.
    var prevu = volumePrevu(placementsDe(routines, null), parId, cat);
    var fait = x.volume || {};
    var retard = function (m) { return (prevu[m] || 0) - (fait[m] || 0); };
    var retardDe = function (prims) { return prims.reduce(function (r, m) { return Math.max(r, retard(m)); }, -Infinity); };
    // Deux séances manquées : une seule question, sur le muscle le plus en retard.
    var M = ouvertes.slice().sort(function (a, b) {
      return retardDe(primaires(st[b.routine])) - retardDe(primaires(st[a.routine])) || b.jour - a.jour;
    })[0];
    var rM = parId[M.routine];
    var stM = st[M.routine];
    var total = seriesDe(stM);
    var duJour = placements.filter(function (p) { return p.jour === jAuj; })[0] || null;
    var apres = placements.filter(function (p) { return p.jour > jAuj; });
    var evenement = function (p, n) { return { n: n, prim: primaires(st[p.routine]) }; };
    var base = {
      duJour: duJour ? duJour.routine : null,
      cles: ouvertes.map(cle), manquee: { routine: rM.id, nom: nomCourt(rM.nom), jour: M.jour, jourNom: noms()[M.jour - 1] },
      titre: 'Il reste ' + nomCourt(rM.nom) + ' à placer cette semaine.'
    };

    // Décision 4 : un exercice de la routine manquée pour une séance — il ne recharge pas ce que la séance fatigue
    // déjà (principaux et stabilisateurs), respecte la récupération et tient dans la durée habituelle.
    var autresEvenements = function (sauf) {
      var ev = faites.map(function (f) { return { n: f.n, prim: f.prim }; });
      placements.forEach(function (p) {
        if (p.jour < jAuj || p === sauf) return;
        ev.push(evenement(p, lundi + p.jour - 1));
      });
      return ev;
    };
    // Règle corrigée du 15/10/2026 : dans une séance qui travaille DÉJÀ le muscle (un muscle principal en commun),
    // des séries de la routine manquée tant que ce muscle reste au plus à `parSeance()` séries dans la séance (séries
    // pondérées comme le relevé), sans dupliquer un mouvement déjà présent (même exercice, ou même `mouvement` au catalogue) ; dans
    // une séance d'un autre groupe, aucun exercice dont les principaux ou stabilisateurs chargent ce que la séance
    // fatigue déjà. Toujours : la récupération en jours, la durée habituelle. Plusieurs exercices par séance ; un
    // exercice peut n'y mettre qu'une partie de ses séries. Rend la liste des ajouts de la séance `p`.
    var choisirPour = function (p, pris, ajouts) {
      var stP = st[p.routine];
      var charge = fatigues(stP);
      var primP = {};
      primaires(stP).forEach(function (m) { primP[m] = true; });
      var n = lundi + p.jour - 1;
      var ev = autresEvenements(p).concat(ajouts.map(function (a) { return { n: lundi + a.jour - 1, prim: a.prim }; }));
      var dans = stP.slice();                       // la séance, avec ce qui y est déjà ajouté
      // Un mouvement déjà présent : le même exercice, ou un de ses frères (`Modele.freresDe`, même `mouvement`).
      var presents = function (slug) {
        var freres = Modele().freresDe(cat, slug);
        return dans.some(function (e) { return e.tr > 0 && (e.slug === slug || freres.indexOf(e.slug) >= 0); });
      };
      var sortie = [];
      for (;;) {
        // Le plafond de séries se compte sur la séance AVEC ce qui y est déjà ajouté (audit du 16/10/2026, 01 #2 :
        // lu sur la séance d'origine, Presse, Hack et Extension passaient l'un après l'autre dans un Pull — 15 séries
        // de quadriceps) : un muscle principal que la séance OU un ajout travaille déjà reste au plus à `parSeance()`.
        // « Même groupe » et « ce que la séance fatigue » restent ceux de la séance prévue : un ajout ne lève pas la
        // garde des lombaires (le leg curl dans un Pull n'ouvre pas la porte au soulevé roumain après le rowing).
        var primDans = {};
        primaires(dans).forEach(function (m) { primDans[m] = true; });
        var cands = [];
        stM.forEach(function (ex, i) {
          if (!(ex.tr > 0) || pris[i] || !ex.prim.length || presents(ex.slug)) return;
          var memeGroupe = ex.prim.some(function (m) { return primP[m]; });
          if (!memeGroupe && ex.prim.concat(ex.stab).some(function (m) { return charge[m]; })) return;
          if (ev.some(function (o) { return conflit({ n: n, prim: ex.prim }, o, ecart); })) return;
          // Le plus de séries qui tiennent (jamais plus que la routine manquée n'en prévoit).
          for (var k = ex.tr; k >= 1; k--) {
            var essai = dans.concat([Object.assign({}, ex, { tr: k, ch: 0, deg: 0 })]);
            if (x.dureeMax_s > 0 && Moteur().dureeEstimee(essai) > x.dureeMax_s) continue;
            if (ex.prim.some(function (m) { return primDans[m]; })) {
              var v = volumeDeStructure(essai, cat);
              if (ex.prim.some(function (m) { return primDans[m] && (v[m] || 0) > parSeance() + 1e-9; })) continue;
            }
            cands.push({ ex: ex, i: i, k: k });
            return;
          }
        });
        if (!cands.length) break;
        cands.sort(function (a, b) { return retardDe(b.ex.prim) - retardDe(a.ex.prim) || a.i - b.i; });
        var c = cands[0];
        pris[c.i] = true;
        dans.push(Object.assign({}, c.ex, { tr: c.k, ch: 0, deg: 0 }));
        var ligne = (rM.exercices || [])[c.i];
        sortie.push({ routine: p.routine, nomRoutine: nomCourt(parId[p.routine].nom), jour: p.jour, jourNom: noms()[p.jour - 1],
                      slug: c.ex.slug, i: c.i, series: c.k, prim: c.ex.prim,
                      nom: (cat[c.ex.slug] || {}).nom || c.ex.slug, depuis: noms()[M.jour - 1], de: nomCourt(rM.nom),
                      exercice: travailSeulement(ligne, c.k) });
      }
      return sortie;
    };

    // Décision 5 : fin de semaine, plus la place de décaler — la séance du jour seulement. UNE carte, que la vraie
    // fin de semaine et le repli (ni décalage ni répartition) lisent toutes deux : la phrase dit les deux chiffres
    // (§9.24 ; audit du 16/10/2026, 01 #10 : le repli les omettait).
    // 27/11 (décision 77, amélioration 5) — « Moins en ce moment » : la carte n'ajoute rien (ni « Répartir », ni « Ajouter »),
    // elle ne propose que de décaler ; sans décalage possible, il n'y a pas de carte. La même déclaration que MOTEUR §9.18 lit.
    var moins = Moteur().disaitMoinsDeTemps(x.tempsReponse);
    var carteFin = function () {
      if (moins) return null;
      if (!duJour) return null;
      var a1 = choisirPour(duJour, {}, [])[0];   // décision 5 : un exercice
      if (!a1) return null;
      var mF = a1.prim.slice().sort(function (p, q) { return retard(q) - retard(p); })[0];
      var phrase = Semaine().libelleMuscle(mF) + ' : ' + seriesTexte(fait[mF] || 0) +
        ' cette semaine ; ton programme en prévoit ' + Modele().nombre(prevu[mF] || 0) + '. Ajouter ' +
        a1.series + ' série' + (a1.series > 1 ? 's' : '') + ' de ' + a1.nom + ' à la fin de ' + a1.nomRoutine + ' ?';
      return Object.assign(base, { sorte: 'fin', phrase: phrase, ajout: a1,
        choix: [{ cle: 'ajouter', libelle: 'Ajouter' }, { cle: 'non', libelle: 'Non merci' }] });
    };
    if (!apres.length) return carteFin();

    var choix = [];
    // Décision 2-3 : « {M} aujourd'hui · la suite se décale ». Chaque séance glisse au jour libre suivant ; rien ne
    // passe la fin de la semaine ; aucun déplacement ne remet les mêmes muscles principaux trop tôt.
    var suite = [{ routine: M.routine, jour: jAuj, de: null }].concat(
      placements.filter(function (p) { return p.jour >= jAuj; })
        .map(function (p) { return { routine: p.routine, jour: p.jour, de: p.jour }; }));
    var libre = jAuj, nouveau = [], deborde = false;
    suite.forEach(function (s) {
      var j = Math.max(s.de === null ? jAuj : s.de, libre);
      if (j > 7) deborde = true;
      libre = j + 1;
      nouveau.push({ routine: s.routine, jour: j, bouge: s.de !== j });
    });
    var decalageOk = !deborde && nouveau.every(function (s) {
      if (!s.bouge) return true;
      var moi = { n: lundi + s.jour - 1, prim: primaires(st[s.routine]) };
      var autres = faites.concat(nouveau.filter(function (o) { return o !== s; }).map(function (o) {
        return { n: lundi + o.jour - 1, prim: primaires(st[o.routine]) };
      }));
      return !autres.some(function (o) { return conflit(moi, o, ecart); });
    });
    if (decalageOk) {
      // La séance manquée quitte son jour (« — » dans la bande) ; les autres jours passés restent.
      var avant = placements.filter(function (p) { return p.jour < jAuj && p.id !== M.id; })
        .map(function (p) { return { routine: p.routine, jour: p.jour }; });
      choix.push({ cle: 'decaler', libelle: nomCourt(rM.nom) + ' aujourd\'hui · la suite se décale', garde: total,
        planning: avant.concat(nouveau.map(function (s) { return { routine: s.routine, jour: s.jour }; }))
          .sort(function (a, b) { return a.jour - b.jour; }) });
    }
    // Décision 4 : « Répartir ses séries dans la semaine ».
    var pris = {}, ajouts = [];
    placements.filter(function (p) { return p.jour >= jAuj; }).forEach(function (p) {
      ajouts = ajouts.concat(choisirPour(p, pris, ajouts));
    });
    if (ajouts.length && !moins) {
      choix.push({ cle: 'repartir', libelle: 'Répartir ses séries dans la semaine', ajouts: ajouts,
        garde: ajouts.reduce(function (t, a) { return t + a.series; }, 0) });
    }
    // Ni décalage ni répartition : la séance du jour seulement, comme en fin de semaine — la même carte. (Avec les
    // règles d'aujourd'hui, elle ne trouve rien : la répartition essaie déjà la séance du jour en premier, avec les
    // mêmes entrées. Elle reste câblée sur la même fonction, pour qu'une règle de répartition future ne la fasse
    // pas parler autrement.)
    if (!choix.length) return carteFin();
    choix.push({ cle: 'garder', garde: 0,
      libelle: duJour ? 'Garder ' + nomCourt(parId[duJour.routine].nom) + ', comme prévu' : 'Garder la semaine, comme prévue' });
    // Le coach met en avant celui qui garde le plus de séries de la routine manquée (à égalité, le décalage).
    var avantChoix = choix.filter(function (c) { return c.cle !== 'garder'; })
      .sort(function (a, b) { return b.garde - a.garde; })[0];
    avantChoix.avant = true;
    var pourquoi = avantChoix.garde >= total
      ? 'Mis en avant : il garde les ' + total + ' séries de ' + nomCourt(rM.nom) + '.'
      : 'Mis en avant : il garde ' + avantChoix.garde + ' des ' + total + ' séries de ' + nomCourt(rM.nom) + '.';
    return Object.assign(base, { sorte: 'choix', choix: choix, pourquoi: pourquoi });
  }

  // Une ligne de routine, réduite à ses séries de travail : la répartition reprend les séries que la routine prévoit,
  // jamais plus.
  function travailSeulement(ligne, k) {
    if (!ligne) return null;
    return { exercise_slug: ligne.exercise_slug, repos_cible_s: ligne.repos_cible_s === undefined ? null : ligne.repos_cible_s,
             groupe_superset: null, note: null,
             series: (ligne.series || []).filter(function (s) { return Modele().estTravailPrevuAvecReculs(s); })
               .slice(0, k === undefined ? undefined : k).map(function (s) { return Object.assign({}, s); }) };
  }

  function ajoutGarde(a) {
    return { routine: a.routine, jour: a.jour, slug: a.slug, series: a.series, depuis: a.depuis, de: a.de, exercice: a.exercice };
  }

  // ── Le choix en base (`semaine_choix`, v2_085) ────────────────────────────
  // Une ligne par séance manquée de la carte : `{ user_id, semaine (lundi), routine_id, choix, detail, cree_le }`.
  // La séance de la question porte le détail (le planning décalé, les exercices ajoutés) ; les autres, seulement leur
  // jour (la question n'est posée qu'une fois). `maintenant` : l'instant ISO, passé.
  function lignesDuChoix(carte, cleChoix, jour, userId, maintenant) {
    var lundi = lundiDe(jour);
    var c = (carte.choix || []).filter(function (x) { return x.cle === cleChoix; })[0];
    return (carte.cles || []).map(function (k) {
      var i = k.lastIndexOf('@'), rid = k.slice(0, i), j = Number(k.slice(i + 1));
      var d = { jour: j };
      if (rid === carte.manquee.routine && j === carte.manquee.jour) {
        if (cleChoix === 'decaler' && c) d.planning = c.planning;
        if (cleChoix === 'repartir' && c) d.ajouts = c.ajouts.map(ajoutGarde);
        if (cleChoix === 'ajouter' && carte.ajout) d.ajouts = [ajoutGarde(carte.ajout)];
      }
      return { user_id: userId, semaine: lundi, routine_id: rid, choix: cleChoix, detail: d, cree_le: maintenant };
    });
  }
  // L'état de la semaine de `jour`, relu de ces lignes (dans l'ordre où elles ont été faites), ou null.
  function etatDepuisLignes(lignes, jour) {
    var lundi = lundiDe(jour);
    var ls = (lignes || []).filter(function (l) { return l && String(l.semaine || '').slice(0, 10) === lundi; })
      .sort(function (a, b) { return String(a.cree_le || '').localeCompare(String(b.cree_le || '')); });
    if (!ls.length) return null;
    var e = { lundi: lundi, questions: {}, planning: null, ajouts: [] };
    // 266 — une ligne `annule` STRICTEMENT plus récente sur la même clé (routine, jour de la séance manquée) efface le choix d'avant : ni question
    // marquée, ni planning, ni ajouts — la question revient. (En base la ligne annule REMPLACE l'ancienne : même clé d'upsert.)
    var annulees = {};
    ls.forEach(function (l) { if (l.choix === 'annule') annulees[l.routine_id + '@' + ((l.detail || {}).jour)] = String(l.cree_le || ''); });
    ls.forEach(function (l) {
      if (l.choix === 'annule') return;
      var d = l.detail || {};
      var cleA = l.routine_id + '@' + d.jour;
      if (Object.prototype.hasOwnProperty.call(annulees, cleA) && annulees[cleA] > String(l.cree_le || '')) return;
      e.questions[l.routine_id + '@' + d.jour] = l.choix;
      if (Array.isArray(d.planning)) e.planning = d.planning;
      if (Array.isArray(d.ajouts)) e.ajouts = e.ajouts.concat(d.ajouts);
    });
    return e;
  }

  // ── 266 (MOTEUR §9.24) — ANNULER UN CHOIX DE LA SEMAINE ────────────────────────────────────────────────────────────
  // Annuler écrit, par la file, une ligne `choix = 'annule'` par clé du choix (même semaine, même routine, `detail.avant` = le choix d'avant) :
  // la plus récente gagne partout, la question revient. Pas de DELETE (`choixAReposer`, 178, renverrait la ligne effacée d'un autre appareil).
  function lignesDAnnulation(groupe, maintenant) {
    return (groupe || []).map(function (l) {
      return { user_id: l.user_id, semaine: l.semaine, routine_id: l.routine_id, choix: 'annule',
               detail: { jour: (l.detail || {}).jour, avant: l.choix }, cree_le: maintenant };
    });
  }

  // Les choix de la semaine de `jour`, lisibles sous la bande : `e = { lignes, jour, routines, catalogue, seances: [{ debut, routine_id }],
  // enCours: routine_id de la séance en cours ou null }`. Pure. Un geste écrit une ligne par clé : groupées par (cree_le, choix).
  // `annulable` : aucune séance commencée après le choix sur une routine qu'il touche (pour « Garder » et « Non merci », n'importe laquelle).
  function choixDeLaSemaine(e) {
    var lundi = lundiDe(e.jour);
    var ls = (e.lignes || []).filter(function (l) { return l && String(l.semaine || '').slice(0, 10) === lundi; });
    var annulees = {};
    ls.forEach(function (l) { if (l.choix === 'annule') annulees[l.routine_id + '@' + ((l.detail || {}).jour)] = String(l.cree_le || ''); });
    var vivantes = ls.filter(function (l) {
      if (l.choix === 'annule') return false;
      var cleA = l.routine_id + '@' + ((l.detail || {}).jour);
      return !(Object.prototype.hasOwnProperty.call(annulees, cleA) && annulees[cleA] > String(l.cree_le || ''));
    }).sort(function (a, b) { return String(a.cree_le || '').localeCompare(String(b.cree_le || '')); });
    var groupes = [], parCle = {};
    vivantes.forEach(function (l) {
      var cle = l.cree_le + '|' + l.choix;
      if (!parCle[cle]) { parCle[cle] = { cle: cle, choix: l.choix, cree_le: l.cree_le, lignes: [] }; groupes.push(parCle[cle]); }
      parCle[cle].lignes.push(l);
    });
    var nomDe = {};
    (e.routines || []).forEach(function (r) { if (r) nomDe[r.id] = nomCourt(r.nom); });
    var M = Modele();
    return groupes.map(function (g) {
      var porteur = g.lignes.filter(function (l) { var d = l.detail || {}; return Array.isArray(d.planning) || (Array.isArray(d.ajouts) && d.ajouts.length); })[0] || g.lignes[0];
      var d = porteur.detail || {};
      var manquee = nomDe[porteur.routine_id] || porteur.routine_id;
      var ajouts = (Array.isArray(d.ajouts) ? d.ajouts : []).map(function (a) {
        return { jourNom: noms()[a.jour - 1] || '', nom: M.nomCourt(M.nommer(e.catalogue || {}, a.slug)), affiche: M.nommer(e.catalogue || {}, a.slug),
                 series: a.series, routine: a.routine, jour: a.jour };
      });
      var portees = null;     // null : n'importe quelle routine (« Garder », « Non merci »)
      var phrase;
      if (g.choix === 'repartir') {
        portees = (Array.isArray(d.ajouts) ? d.ajouts : []).map(function (a) { return a.routine; });
        var jours = [];
        ajouts.forEach(function (a) { if (a.jourNom && jours.indexOf(a.jourNom) < 0) jours.push(a.jourNom); });
        phrase = manquee + ' réparti\u00a0: ' + M.enumerer(jours) + '.';
      } else if (g.choix === 'ajouter') {
        portees = (Array.isArray(d.ajouts) ? d.ajouts : []).map(function (a) { return a.routine; });
        var a0 = ajouts[0] || { nom: '', jourNom: '' };
        phrase = manquee + '\u00a0: ' + a0.nom + ' ajouté ' + a0.jourNom + '.';
      } else if (g.choix === 'decaler') {
        // La place qui a bougé : celle de la routine APRÈS le jour de la séance manquée (`d.jour`) ; les places d'avant, déjà passées, restent au planning.
        var pl = (Array.isArray(d.planning) ? d.planning : []).filter(function (x) { return x.routine === porteur.routine_id && (!(d.jour > 0) || x.jour > d.jour); })[0]
          || (Array.isArray(d.planning) ? d.planning : []).filter(function (x) { return x.routine === porteur.routine_id; })[0];
        portees = g.lignes.map(function (l) { return l.routine_id; }).concat((Array.isArray(d.planning) ? d.planning : []).map(function (x) { return x.routine; }));
        phrase = manquee + ' passée à ' + (pl ? noms()[pl.jour - 1] : '') + ' ; la suite se décale.';
      } else if (g.choix === 'garder') {
        phrase = manquee + '\u00a0: semaine gardée comme prévue.';
      } else {
        phrase = manquee + '\u00a0: rien d\u2019ajouté.';
      }
      var t0 = Date.parse(g.cree_le);
      var commencee = (e.seances || []).some(function (s) {
        if (!s || (portees !== null && portees.indexOf(s.routine_id) < 0)) return false;
        var t = Date.parse(s.debut);
        return !isNaN(t0) && !isNaN(t) ? t >= t0 : false;
      });
      var enCours = e.enCours ? (portees === null || portees.indexOf(e.enCours) >= 0) : false;
      return { cle: g.cle, choix: g.choix, phrase: phrase, ajouts: ajouts.map(function (a) { return { jourNom: a.jourNom, nom: a.affiche, series: a.series }; }),
               annulable: !commencee && !enCours, lignes: g.lignes };
    });
  }

  // Les exercices ajoutés à une routine pour aujourd'hui (la séance qui démarre), avec leur mention.
  function ajoutsDuJour(etat, routineId, jour) {
    if (!etat || etat.lundi !== lundiDe(jour)) return [];
    var j = jourDeSemaine(numero(jour));
    return (etat.ajouts || []).filter(function (a) { return a.routine === routineId && a.jour === j && a.exercice; })
      .map(function (a) { return { exercice: a.exercice, mention: a.de ? 'vient de ' + a.de : 'vient d\u2019une autre séance' }; });
  }

  // La semaine telle qu'elle se montre (la bande de la carte) : un jour, sa routine.
  function bandeDeLaSemaine(routines, etat, jour) {
    var lundi = lundiDe(jour);
    var rs = (routines || []).filter(function (r) { return r && joursValides(r.jours); })
      .map(function (r) { return Object.assign({}, r, { jours: joursValides(r.jours) }); });
    var p = placementsDe(rs, etat && etat.lundi === lundi ? etat : null);
    var nom = {};
    rs.forEach(function (r) { nom[r.id] = nomCourt(r.nom); });
    return noms().map(function (n, i) {
      var ici = p.filter(function (x) { return x.jour === i + 1; }).map(function (x) { return nom[x.routine]; });
      return { jour: n.slice(0, 3), routine: ici.join(' · ') || null };
    });
  }

  // 27/11/2026 (§9.24, « la séance d'aujourd'hui ») — la routine que le PLANNING DÉCALÉ place aujourd'hui, ou null. `etat` : l'état de la
  // semaine (`etatDepuisLignes`, annulations comprises) ; `routines` : les routines vivantes ; `seances` : `[{ debut }]`. Une séance déjà
  // commencée aujourd'hui rend la main (null) : l'accueil retombe sur la routine qui suit la dernière faite. Pure.
  function routineDuJour(etat, routines, seances, jour) {
    var n = numero(jour);
    if (n === null || !etat || etat.lundi !== lundiDe(jour) || !Array.isArray(etat.planning)) return null;
    var j = jourDeSemaine(n);
    var place = etat.planning.filter(function (x) { return x && x.jour === j; })[0];
    if (!place) return null;
    var r = (routines || []).filter(function (x) { return x && x.id === place.routine && !x.archivee_a; })[0];
    if (!r) return null;
    return seanceFaiteLe(seances, jour) ? null : r.id;
  }
  // M57 (24/12/2026) — LA ROUTINE QUE LA QUESTION OUVERTE MET EN AVANT AUJOURD'HUI : la manquée si « la suite se décale », sinon celle
  // prévue ce jour-là. L'accueil et « Prochaine séance » la lisent, pour proposer la même que la carte. `null` : la rotation.
  function routineProposee(carte) {
    if (!carte) return null;
    var avant = (carte.choix || []).filter(function (c) { return c.avant; })[0];
    return avant && avant.cle === 'decaler' ? carte.manquee.routine : carte.duJour;
  }
  // `seances` : celles d'entraînement (`faits.seancesDEntrainement`), un sport ou un cours noté ne prend pas la place de la séance du jour.
  // Une séance a-t-elle commencé ce jour civil ? UNE lecture : le planning décalé (ci-dessus) et le mot de la carte de l'accueil
  // (« AUJOURD'HUI » ou « PROCHAINE SÉANCE », 23/12/2026).
  function seanceFaiteLe(seances, jour) {
    return (seances || []).some(function (s) {
      var t = s && s.debut ? new Date(s.debut) : null;
      return !!t && !isNaN(t.getTime()) && Moteur().jourCivil(t) === jour;
    });
  }

  // 178 — À la fusion avec le serveur, les lignes que l'appareil a (dans la fenêtre lue, pour ce compte) et que ni le
  // serveur ni la file ne portent : elles repartent dans la file (upsert idempotent sur user_id, semaine, routine_id).
  function choixAReposer(locales, serveur, protegees, depuis, uid) {
    var cle = function (l) { return String(l.semaine).slice(0, 10) + '|' + l.routine_id; };
    var chez = {};
    (serveur || []).forEach(function (l) { if (l && l.routine_id && l.semaine) chez[cle(l)] = true; });
    return (locales || []).filter(function (l) {
      return l && l.routine_id && l.semaine && String(l.semaine).slice(0, 10) >= depuis &&
        (!uid || l.user_id === uid) && !chez[cle(l)] && !(protegees || {})[cle(l)];
    });
  }

  // ── « COPIER LA SÉANCE » (24/12/2026, SOCIAL-V1 delta) : à la place de la prochaine séance, ou en plus ? ──
  //
  // `x = { copie: [exercices], suivante: { id, nom, exercices }, ensuite: { nom } | null, volume: { muscle: séries faites cette semaine }, catalogue: { slug: exo } }`.
  // Rend `null` quand aucun muscle ne se croise : rien à demander. Sinon la phrase, les deux réponses, et celle que le coach conseille : « à la place » quand la
  // moitié au moins des séries de la prochaine séance travaille des muscles que la copie travaille aussi ; en dessous, la remplacer laisserait la plus grande part de
  // la séance de côté : « en plus ». La moitié est une convention à nous. Les muscles : ceux qui comptent pour 1 (`Semaine.musclesDeComptage`).
  function musclesPleins(exo) {
    return Semaine().musclesDeComptage(exo).filter(function (m) { return m.poids === 1; }).map(function (m) { return m.muscle; });
  }
  function questionDeLaCopie(x) {
    var cat = x.catalogue || {}, S = Semaine(), M = Modele();
    var de = structure({ exercices: x.copie }, cat), vers = structure(x.suivante, cat);
    var enCopie = {}, communs = {}, total = 0, croisees = 0;
    de.forEach(function (e) { if (e.tr > 0) musclesPleins(cat[e.slug]).forEach(function (m) { enCopie[m] = true; }); });
    vers.forEach(function (e) {
      var ici = musclesPleins(cat[e.slug]).filter(function (m) { return enCopie[m]; });
      total += e.tr;
      if (!(e.tr > 0) || !ici.length) return;
      croisees += e.tr;
      ici.forEach(function (m) { communs[m] = true; });
    });
    if (!croisees) return null;
    var zones = S.ZONES.filter(function (z) { return z.muscles.some(function (m) { return communs[m]; }); })
      .map(function (z) { return (z.cle === 'dos' ? 'le ' : 'les ') + z.libelle.toLowerCase(); });
    // Le muscle commun que la copie charge le plus : ce qu'elle ajoute à la semaine.
    var ajoute = volumeDeStructure(de, cat);
    var m0 = Object.keys(communs).sort(function (a, b) { return (ajoute[b] || 0) - (ajoute[a] || 0) || (a < b ? -1 : 1); })[0];
    var n = ajoute[m0] || 0, faites = (x.volume || {})[m0] || 0;
    var dit = function (v) { return M.nombre(v, 1) + ' ' + M.pluriel(v, 'série'); };
    var nom = nomCourt(x.suivante.nom);
    return { routine: x.suivante.id, nom: nom, zones: M.enumerer(zones), conseil: croisees * 2 >= total ? 'place' : 'plus',
      texte: 'Ta prochaine séance, ' + nom + ', travaille aussi ' + M.enumerer(zones) + '. ' + S.libelleMuscle(m0) + ' : ' +
        (faites > 0 ? dit(faites) + ' cette semaine, celle-ci en ajoute ' + M.nombre(n, 1) + '.' : 'celle-ci ajoute ' + dit(n) + ' à ta semaine.'),
      place: { libelle: 'À la place de ' + nom, sous: x.ensuite ? 'Ensuite : ' + nomCourt(x.ensuite.nom) + '.' : '' },
      plus: { libelle: 'En plus', sous: nom + ' reste ta prochaine séance.' } };
  }

  var api = {
    questionDeLaCopie: questionDeLaCopie, musclesPleins: musclesPleins,
    choixAReposer: choixAReposer,
    routineDuJour: routineDuJour, routineProposee: routineProposee, seanceFaiteLe: seanceFaiteLe, joursValides: joursValides,
    ECART: ECART, ECART_DEBUTANT: ECART_DEBUTANT,
    jourDuNom: jourDuNom, nomCourt: nomCourt, lundiDe: lundiDe,
    semaineQuiDeraille: semaineQuiDeraille, ajoutsDuJour: ajoutsDuJour,
    lignesDuChoix: lignesDuChoix, etatDepuisLignes: etatDepuisLignes,
    bandeDeLaSemaine: bandeDeLaSemaine, choixDeLaSemaine: choixDeLaSemaine, lignesDAnnulation: lignesDAnnulation
  };
  racine.THDeraille = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
