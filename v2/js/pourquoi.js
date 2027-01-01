// « POURQUOI ? » (26/12/2026, v2-atelier/specs/deltas/2026-12-27-pourquoi-courbe.md) : la question que la décision fait naître, sa raison en deux phrases, la courbe, ce qui vient ensuite, un détail court.
//
// Module PUR : il choisit les mots, il ne décide rien. Tout vient de la consigne (jamais des chiffres de l'écran) et de `Moteur.lectureDuPourquoi`, qui rejoue le calcul : aucun nombre n'est promis
// sans lui. Un cas sans raison écrite ici garde le paragraphe du calcul (`Moteur.pourquoiConsigne`). `rendu.js` pose les nœuds, `app.js` passe les faits.
(function (racine) {
  'use strict';
  function M() { return racine.THMoteur; }
  function Mo() { return racine.THModele; }
  var ECRIS_LE = 'Écris-le dans ta série.', REPERE = 'C’est un repère de coach, pas une règle prouvée.';
  // Ce qu'une zone travaille d'abord, en mots de salle. Séries longues : aucun mot de plus, le nombre de reps le dit.
  var POUR = { lourd: 'pour la force', mix: 'entre la force et le muscle', hypertrophie: 'pour le muscle' };
  // Le poids suivant se mérite sous la charge de travail, dans ces états-là.
  var REPS_D_ABORD = ['progression', 'tenue_apres_chute'];

  function nombre(v) { var n = v === null || v === undefined || v === '' ? NaN : Number(v); return isFinite(n) ? n : null; }
  // Les espaces qui ne se coupent pas ; et un mois abrégé en fin de phrase (« 10 avr. ») n'a qu'un point.
  function insec(t) { return t.replace(/\.\./g, '.').replace(/ ([:?;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); }
  function kg(v, approchee) { return (approchee === true ? '≈\u00a0' : '') + Mo().charge(v); }
  function fois(l) { return Mo().chargeFois(l.charge, l.vise, undefined, undefined, l.approchee === true); }
  function reps(n) { return n + '\u00a0' + Mo().uniteReps(n); }
  function liste(l) { return Mo().enumerer(l); }
  function memeJour(a, b) { return !!a && !!b && M().jourCivil(a) === M().jourCivil(b); }
  // « 11 déc. », avec son année quand ce n'est pas celle de la séance.
  function jour(date, debut) { return Mo().jourDit(Mo().jourLocal(date), { annee: Mo().jourLocal(debut).getFullYear() }); }
  function maj(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function proche(a, b) { return Math.abs(a - b) < 0.01; }
  function ligneDe(l) { return l && nombre(l.charge) !== null ? { charge: nombre(l.charge), vise: nombre(Array.isArray(l.vises) && l.vises.length ? l.vises[0] : l.vise), approchee: l.approchee === true } : null; }

  // ── LA QUESTION ET SA RAISON ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // `e` : { consigne, lecture, debut }. Rend `{ question, raison, garder }` ou `null` (aucune raison écrite : le paragraphe du calcul). `garder` : la charge que la personne peut préférer garder.
  function raisonDe(e) {
    var k = e.consigne, lu = e.lecture, f = k.fondement || {}, z = M().zoneParCle(k.zone), L = ligneDe(k.ligne), H = ligneDe(k.haut), P = nombre(k.palier), t = f.test || null;
    var dit = function (question, raison, garder) { return { question: question, raison: raison, garder: garder === undefined ? null : garder }; };
    if (k.etat === 'silence') return f.rouvert ? raisonDeLaRecherche(f.rouvert, dit) : null;
    if (!lu || (L === null && H === null) || z === null || P === null) return null;
    if (k.allegee) return raisonDeLaDecharge(k.allegee, L || H, dit);
    if (k.repli || k.alleger || k.retourSeries || k.etat === 'montee') return null;

    // UNE DATE, JAMAIS « LA DERNIÈRE FOIS » QUAND CE N'EST PAS ELLE : la séance lue peut être plus ancienne (l'autre jour était dans une autre zone).
    var derniere = memeJour(f.date, lu.derniere) || !f.date;
    var le = function (d) { return Mo().quand(d, e.debut); };
    var quand = derniere ? 'La dernière fois' : maj(le(f.date));
    var faites = (f.reps || []).map(nombre).filter(function (r) { return r !== null; });
    var bas = Math.min.apply(null, faites), haut = Math.max.apply(null, faites), memes = bas === haut;
    var repsFaites = faites.length > 1 && !memes ? liste(faites) + ' reps' : reps(haut);
    var jeVise = 'je vise ' + z.bas + ' à ' + z.haut;
    var normale = 'Pourquoi ' + fois(L || H) + ' ?', encore = derniere ? 'Pourquoi encore ' + fois(L || H) + ' ?' : normale, baisse = L !== null && derniere ? 'Pourquoi ' + kg(L.charge, L.approchee) + ', moins lourd ?' : normale;
    var fin = H === null ? normale : 'Pourquoi ' + kg(H.charge, H.approchee) + ' à la fin ?';
    var essai = t ? nombre(Array.isArray(t.reps) ? t.reps[0] : t.reps) : null;
    if (t && essai === null) essai = nombre(t.niveau);
    var seuil = lu.seuil, partout = seuil && seuil.partout ? ' partout' : '', deuxFois = seuil && seuil.deux ? ', deux séances de suite' : '', enDernier = seuil && seuil.enDernier ? ' à la dernière série' : '';

    // Plus lourd que la demande, et raté : la demande n'a pas été essayée, elle reste.
    if (f.demandeIntacte && L !== null && H === null && k.etat !== 'tenue_apres_zero') return dit(normale, fois({ charge: f.demandeIntacte.charge, vise: f.demandeIntacte.reps }) + ', ce n’est pas encore passé. Je garde ' + kg(L.charge, L.approchee) + '.');

    // Un raté, un zéro, une pause : la charge baisse, ou elle est retenue.
    if (f.recul && L !== null) {
      var de = nombre(f.recul.depuis);
      if (de === null) return null;
      if (f.recul.jourSans) return dit(baisse, kg(de) + ' n’est pas passé ' + (derniere ? 'la dernière fois' : le(f.date)) + ', alors que tu le tenais avant. Je baisse une fois, puis on y revient.', de);
      if (!faites.length) return null;
      if (f.recul.seances > 1) return dit(baisse, haut >= z.bas ? 'À ' + kg(de) + ', ça ne bouge plus. Je baisse un peu pour que tu reprennes de l’élan.' : kg(de) + ' est encore un peu lourd pour ' + z.bas + ' à ' + z.haut + ' reps. Je baisse pour que tu y reviennes.', de);
      return dit(baisse, quand + ', ' + repsFaites + ' à ' + kg(de) + ', et ' + jeVise + ' : un peu trop lourd. ' + (derniere ? 'Je baisse' : 'Je pars plus bas') + ' pour que tu y sois.', de);
    }
    if (k.etat === 'zero_rep' && L !== null && f.zeroRep) return dit(baisse, kg(f.zeroRep.charge) + ' n’est pas passé. Je repars plus bas, et je remonte dès que ça passe.');
    if (k.etat === 'tenue_apres_zero' && L !== null && f.zeroRep) return dit(normale, kg(f.zeroRep.charge) + ', ce n’est pas encore passé. Je garde ' + kg(L.charge) + ' aujourd’hui.');
    if (k.etat === 'retour_jour_sans' && L !== null) return dit(normale, 'Je t’avais mis plus léger après un jour sans. On revient à ta charge.');
    if ((k.etat === 'reprise_longue' || k.etat === 'reprise_courte') && L !== null) {
      var ancienne = 'Ta dernière séance à ces reps date du ' + jour(f.date, e.debut);
      if (L.charge < P && !proche(L.charge, P)) {
        return dit(baisse, (derniere ? 'Ça fait un moment' : ancienne) + ' : je pars plus léger. ' + (f.retrouve && f.retrouve.remontee === 'marche' ? 'On remonte vers ' + kg(P) + ' selon ce que tu fais.' : 'On remonte ensuite selon ce que tu fais.'));
      }
      if (f.retour) return dit(normale, 'Plus léger, c’est passé. Tu reprends ta charge d’avant la pause, sans rep de plus.');
      return dit(encore, derniere ? 'Tu reviens après une pause : je reprends où tu en étais, sans rep de plus.' : ancienne + '. Je reprends où tu en étais.');
    }

    // Une charge nouvelle sur toutes les séries : ce qui la fait monter, puis ce qui se passe si elle ne tient pas.
    var m = M().monteeDe(k);
    if (m !== null) {
      var seule = (nombre(k.n) || 1) === 1, bien = f.effortVise && f.effortVise.effet === 'test' && nombre(f.effortVise.reserve) >= 3;
      var retour = seule ? '' : (m.ratees > 1 ? ' Si deux séries passent sous ' + z.bas + ' reps' : ' Si une série passe sous ' + z.bas + ' reps' + (m.aFond ? ' ou va à fond' : '')) + ', on finit à ' + kg(m.de) + '.';
      var jeMonte = ' je monte' + (seule ? '.' : ' à toutes tes séries.');
      if (m.cause === 'encore') return dit(encore, 'Ta première série est passée, pas les suivantes : on refait ce poids.' + retour);
      if (t !== null && essai !== null && nombre(t.charge) !== null) {
        if (m.cause === 'un_cran') return dit(normale, kg(t.charge) + ', c’était un peu trop lourd (' + reps(essai) + '). J’essaie juste en dessous.' + retour);
        if (m.cause === 'retest') return dit(normale, maj(le(t.date)) + ', ' + reps(essai) + ' à ' + kg(t.charge) + '. Depuis, tu es à ' + reps(k.niveau) + ' à ' + kg(P) + ' : on réessaie.' + retour);
        if (m.cause === 'tenue') return dit(normale, reps(essai) + ' à ' + kg(t.charge) + ' ' + (memeJour(t.date, lu.derniere) ? 'la dernière fois' : le(t.date)) + ' : c’est bon,' + jeMonte + retour);
      }
      if (f.effortVise && f.effortVise.sortie === true) return dit(normale, 'Deux séances de suite, ' + reps(f.effortVise.reps) + ' à ' + kg(f.effortVise.charge) + ', même si ça force :' + jeMonte + retour);
      if (bien) return dit(normale, 'À ' + kg(P) + ', il t’en restait encore 3 ou plus :' + jeMonte + retour);
      return faites.length ? dit(normale, (memes ? reps(haut) + (faites.length > 1 ? ' partout' : '') : liste(faites) + ' reps') + ' à ' + kg(P) + ' :' + jeMonte + retour) : null;
    }

    // Une charge plus lourde, essayée ou gagnée.
    if (k.etat === 'test_propose' && H !== null) {
      var filet = (nombre(k.n) || 1) > 1 && L !== null ? ' Si ça ne passe pas, les autres sont déjà faites.' : '';
      var jEssaie = 'j’essaie ' + kg(H.charge, H.approchee) + (L === null ? '' : nombre(k.haut.k) === 1 ? ' à la dernière série' : ' aux ' + k.haut.k + ' dernières') + '.';
      if (f.effortVise && f.effortVise.sortie === true) return dit(fin, 'Deux séances de suite, ' + reps(f.effortVise.reps) + ' à ' + kg(f.effortVise.charge) + ', même si ça force : ' + jEssaie + filet);
      if (f.effortVise && f.effortVise.effet !== 'garde' && nombre(f.effortVise.reserve) >= 3) return dit(fin, 'À ' + kg(P) + ', il t’en restait encore 3 ou plus : ' + jEssaie + filet);
      return faites.length ? dit(fin, (memes ? reps(haut) + (faites.length > 1 ? ' partout' : '') : liste(faites) + ' reps') + ' à ' + kg(P) + ' : ' + jEssaie + filet) : null;
    }
    if (t !== null && essai !== null && nombre(t.charge) !== null) {
      if (k.etat === 'retest') return dit(fin, maj(le(t.date)) + ', ' + reps(essai) + ' à ' + kg(t.charge) + '. Depuis, tu es à ' + reps(k.niveau) + ' à ' + kg(P) + ' : on réessaie.');
      if (k.etat === 'retest_un_cran') return dit(fin, kg(t.charge) + ', c’était un peu trop lourd (' + reps(essai) + '). J’essaie juste en dessous.');
      if (k.etat === 'etirement') return dit(normale, reps(essai) + ' à ' + kg(t.charge) + ' ' + le(t.date) + ' : trop tôt. ' + (seuil ? 'À ' + seuil.reps + partout + ' à ' + kg(P) + deuxFois + ', on réessaie.' : 'On gagne d’abord des reps à ' + kg(P) + '.'));
      if (k.etat === 'garde') return dit(fin, reps(essai) + ' à ' + kg(t.charge) + ' ' + (memeJour(t.date, lu.derniere) ? 'la dernière fois' : le(t.date)) + ' : c’est bon. On garde ça à la fin, et on y gagne des reps.');
    }
    if (H !== null && k.etat === 'etend') return dit(L === null ? 'Pourquoi ' + kg(H.charge) + ' partout ?' : 'Pourquoi ' + kg(H.charge) + ' aux ' + k.haut.k + ' dernières ?', kg(H.charge) + ' est passé : une série de plus à ce poids, en partant de la fin.');
    if (H !== null && k.etat === 'rejoint' && nombre(f.palierPrecedent) !== null) return dit('Pourquoi ' + kg(H.charge) + (L === null ? ' partout ?' : ' aux ' + k.haut.k + ' dernières ?'), kg(H.charge) + ' est passé. ' + (L === null ? 'Ta première série, restée à ' + kg(f.palierPrecedent) + ', y passe aussi.' : 'Une série restée à ' + kg(f.palierPrecedent) + ' y passe aussi.'));
    if (H !== null && L !== null && k.etat === 'attend' && nombre(f.seuil) !== null) return dit('Pourquoi ' + kg(L.charge) + ' au début ?', 'À ' + f.seuil + ' reps à ' + kg(H.charge) + ', tes autres séries y passeront aussi.');
    if (k.etat === 'nouvelle_zone') return dit(normale, 'Tu passes à ' + z.bas + ' à ' + z.haut + ' reps. ' + ((f.report || {}).origine === 'tenue' ? 'Je repars d’une charge que tu as déjà tenue, puis on remonte.' : 'J’estime ta charge d’après tes séances, et on ajuste.'));
    if (/^bord/.test(k.etat) && L !== null) {
      return L.charge < P && !proche(L.charge, P) ? dit(baisse, kg(P) + ' n’est pas passé comme prévu. Un peu plus léger, puis on remonte.') : dit(normale, 'À si peu de reps, une de plus, c’est énorme. Je ne t’en demande pas plus aujourd’hui.');
    }

    // Des reps à gagner à la charge de travail.
    if (L === null || REPS_D_ABORD.indexOf(k.etat) < 0) return null;
    if (f.rateDePeu) return dit(encore, 'Un peu moins de reps la dernière fois. Une séance comme ça ne change rien : je garde ta charge.');
    if (L.charge > P && !proche(L.charge, P)) return dit(normale, 'À ' + kg(P) + ', il te restait de la marge : je monte.');
    if (f.effortVise && f.effortVise.effet === 'garde') {
      return dit(encore, reps(f.effortVise.reps) + ' à ' + kg(f.effortVise.charge) + ', mais ' + (nombre(f.effortVise.reserve) === 0 ? 'tu n’aurais pas pu en faire une de plus' : 'il ne t’en restait que ' + f.effortVise.reserve) + '. On refait, un peu plus facile si possible, avant de monter.');
    }
    if (f.cranGros && nombre(f.cranGros.vers) !== null) return dit(normale, 'Le poids suivant est loin (' + (essai !== null && nombre(t.charge) !== null ? kg(t.charge) + ', ' + reps(essai) + ' ' + le(t.date) : kg(f.cranGros.vers)) + '). On gagne d’abord des reps ici.');
    if (!faites.length) return null;
    if (L.vise > haut) {
      var ou = derniere ? 'Tu es à ' + reps(haut) : quand + ', tu en as fait ' + haut + ' à ' + kg(P);
      if (haut < z.bas) return dit(normale, ou + ', et ' + jeVise + '. On y va une rep à la fois.');
      if (!seuil) return dit(normale, ou + '. On gagne d’abord des reps à ' + kg(P) + '.');
      if (seuil.reps > z.haut) return dit(normale, ou + '. Le poids suivant est loin (' + kg(seuil.vers, seuil.approchee) + ') : à ' + seuil.reps + partout + ', je l’essaie' + enDernier + '.');
      return dit(normale, ou + '. À ' + seuil.reps + partout + deuxFois + ', j’essaie ' + kg(seuil.vers, seuil.approchee) + enDernier + '.');
    }
    if (bas < L.vise) return dit(normale, quand + ' : ' + repsFaites + '. Je vise ' + L.vise + ' à chaque série avant d’en demander plus.');
    if (L.vise >= z.haut) return dit(normale, 'Tu y es presque. ' + (seuil && seuil.reps === L.vise ? seuil.reps + partout + deuxFois + ', et j’essaie ' + kg(seuil.vers, seuil.approchee) + enDernier + '.' : 'On confirme ' + L.vise + ' à chaque série.'));
    return dit(encore, quand + ' : ' + repsFaites + ' à ' + kg(P) + '. On les refait avant d’en demander plus.');
  }
  // 31/12/2026 — plus d'une rep gagnée d'un coup : l'effort noté qui l'explique, à la suite de la raison, quel que soit l'état qui attend un poids plus lourd.
  function avecLesRepsFaciles(k, r) {
    var facile = r === null ? null : M().repsFaciles(k), seuil = M().RESERVE_GRILLE_MAX;
    if (!facile) return r;
    return { question: r.question, garder: r.garder, raison: r.raison + ' À ' + kg(ligneDe(k.ligne).charge) + ', il t’en restait ' + facile.reserve + (facile.reserve >= seuil ? ' ou plus' : '') + ' : ' + Mo().enLettres(facile.plus) + ' reps de plus.' };
  }
  function raisonDuChangement(e, d) {
    var L = ligneDe(e.consigne.ligne) || ligneDe(e.consigne.haut), avant = d.nature === 'changee' && L !== null && L.vise !== null ? 'Au départ, je demandais ' + fois(L) + '.' : '';
    return { question: 'Pourquoi ' + fois(d) + ' ?', raison: [d.raison, avant].filter(Boolean).join(' ') || 'C’est ta prochaine série.', garder: null };
  }
  function raisonDeLaRecherche(r, dit) {
    var V = M().VERDICTS_DE_CHARGE, faite = Mo().chargeFois(r.charge, r.reps);
    if (nombre(r.charge) === null) return null;
    if (r.verdict === V.trop_legere) return dit('Pourquoi une charge à chercher ?', faite + ' : c’est encore trop léger pour toi. On monte jusqu’à ta vraie charge.');
    if (r.verdict === V.trop_lourde) return dit('Pourquoi une charge à chercher ?', faite + ' : c’était trop lourd. ' + (nombre(r.retour) !== null ? 'Je repars à ' + kg(r.retour) + ', et on remonte de là.' : 'On repart de plus bas.'));
    return dit('Pourquoi une charge à chercher ?', 'À ' + kg(r.charge) + ', je ne sais pas s’il t’en restait. Dis-le-moi, je règle la suite dessus.');
  }
  // La semaine de décharge : ce qui baisse vraiment, lu sur la consigne (une barre perd du poids et garde ses reps ; ailleurs, l'inverse).
  function raisonDeLaDecharge(a, jour, dit) {
    var avant = a.avant || {}, moins = [], pareil = [];
    var series = nombre(a.base) !== null && nombre(a.series) < nombre(a.base);
    if (series) moins.push('moins de séries');
    if (nombre(avant.charge) !== null) (jour.charge < nombre(avant.charge) ? moins : pareil).push(jour.charge < nombre(avant.charge) ? 'moins lourd' : 'la même charge');
    if (nombre(avant.vise) !== null) (jour.vise < nombre(avant.vise) ? moins : pareil).push(jour.vise < nombre(avant.vise) ? 'moins de reps' : 'les mêmes reps');
    return dit(series ? 'Pourquoi moins de séries ?' : 'Pourquoi ' + fois(jour) + ' ?', 'C’est ta décharge : ' + moins.concat(pareil).join(', ') + '. Elle ne compte pas dans ta progression.');
  }

  // ── LA SUITE : « Si tu fais… », lue dans le calcul rejoué ────────────────────────────────────────────────────────────────────────────────────────
  function ensuiteDe(e) {
    var a = e.consigne.allegee;
    if (a) return a.avant && nombre(a.avant.charge) !== null && nombre(a.avant.vise) !== null ? { charge: nombre(a.avant.charge), vise: nombre(a.avant.vise), approchee: false } : null;
    return e.fini || !e.lecture ? null : e.lecture.faite;
  }
  function suiteDe(e, garder) {
    var lu = e.lecture, k = e.consigne, apres = ensuiteDe(e), t = [];
    if (!lu || !lu.jour || !apres) return null;
    if (k.allegee) return 'La semaine d’après, tu repars de tes ' + fois(apres) + '.';
    var j = lu.jour, seule = j.k === 1;
    t.push('Si tu fais ' + (seule ? reps(j.vise) : 'tes reps') + ' : ' + M().annonceSiTesRepsSontFaites(j, apres) + '.');
    // « Sinon » : seulement quand manquer des reps change la charge, et que toutes les façons d'en manquer donnent la même.
    if (garder !== null && garder !== undefined) t.push('Tu préfères garder ' + kg(garder) + ' aujourd’hui ? ' + ECRIS_LE);
    else if (lu.ratee && !proche(lu.ratee.charge, apres.charge) && lu.ratee.charge <= j.charge) t.push('Sinon, je ' + (k.ligne && proche(lu.ratee.charge, nombre(k.ligne.charge)) ? 'reste à ' : proche(lu.ratee.charge, j.charge) ? 'garde ' : 'baisse à ') + kg(lu.ratee.charge, lu.ratee.approchee) + '.');
    return t.join(' ');
  }

  // ── LA COURBE ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // Plus lourd, plus haut ; à charge égale, plus de reps, plus haut. Ce n'est pas une mesure : un max estimé redescendrait à chaque charge ajoutée. `null` : la première fois, la phrase suffit.
  var LARGEUR = 300, MARCHE_CHARGE = 30, MARCHE_REP = 15, MARCHE_MAX = 45, AU_DESSUS = 34, AVEC_LES_KILOS = 54, PIED = 36;
  function jourDuPoint(date, debut) {
    var a = Mo().jourLocal(date), b = Mo().jourLocal(debut);
    if (a === null || b === null) return '';
    var dit = Mo().quand(date, debut);
    if (/^le /.test(dit)) dit = Mo().jourDit(a);
    return maj(dit);
  }
  function courbeDe(e) {
    var lu = e.lecture;
    if (!lu || !lu.jour || !lu.passe.length) return null;
    var pts = lu.passe.map(function (p) { return { charge: p.charge, reps: p.reps, jour: jourDuPoint(p.date, e.debut).replace(/^(\S{3})(?:di|edi|dredi|credi|anche)$/, '$1.').replace(/^Aujourd.*$/, 'Auj.'), entier: jourDuPoint(p.date, e.debut), quoi: 'passe', approchee: false }; });
    // 30/12/2026 — plusieurs séances le même jour : le jour s'écrit une fois, sous la première (trois « Aujourd'hui » se chevauchaient).
    pts.push({ charge: lu.jour.charge, reps: lu.jour.vise, jour: 'Auj.', quoi: 'jour', approchee: lu.jour.approchee });
    var apres = ensuiteDe(e);
    if (apres) pts.push({ charge: apres.charge, reps: apres.vise, jour: 'Ensuite', quoi: 'ensuite', approchee: apres.approchee });
    pts.map(function (p) { return p.jour; }).forEach(function (j, i, tous) { if (i > 0 && j === tous[i - 1]) pts[i].jour = ''; });
    var h = 0;
    pts.forEach(function (p, i) {
      var q = pts[i - 1];
      if (q) h += proche(p.charge, q.charge) ? Math.max(-MARCHE_MAX, Math.min(MARCHE_MAX, (p.reps - q.reps) * MARCHE_REP)) : p.charge > q.charge ? MARCHE_CHARGE : -MARCHE_CHARGE;
      p.h = h;
      p.dire = !q || !proche(p.charge, q.charge) || p.quoi === 'jour' ? kg(p.charge, p.approchee) : null;
      p.x = LARGEUR / pts.length * (i + 0.5);
      p.repsDites = '×\u00a0' + p.reps;
    });
    // La hauteur suit ce qui est écrit au-dessus du plus haut point : une ligne (les reps) ou deux (les kilos aussi).
    var haut = Math.max.apply(null, pts.map(function (p) { return p.h + (p.dire ? AVEC_LES_KILOS : AU_DESSUS); })), bas = Math.min.apply(null, pts.map(function (p) { return p.h; }));
    pts.forEach(function (p) { p.y = haut - p.h; });
    return { largeur: LARGEUR, hauteur: haut - bas + PIED, points: pts,
             dite: insec(pts.map(function (p) { return (p.quoi === 'jour' ? 'aujourd’hui' : p.quoi === 'ensuite' ? 'ensuite, si tu fais tes reps' : p.entier) + ' : ' + Mo().chargeFois(p.charge, p.reps, undefined, undefined, p.approchee); }).join(' ; ')) };
  }

  // ── LE DÉTAIL : au plus trois questions d'ordinaire, chacune seulement quand elle a un objet ─────────────────────────────────────────────────────
  function pourquoiCesReps(e) {
    var k = e.consigne, z = M().zoneParCle(k.zone), f = k.fondement || {}, p = e.pourquoi || {};
    if (z === null || k.etat === 'silence') return null;
    var q = 'Pourquoi ' + z.bas + ' à ' + z.haut + ' reps ?', nom = z.libelle + (POUR[z.cle] ? ', ' + POUR[z.cle] : '');
    if (M().corpsDe(k)) return null;
    if (f.grosseSerie === true) return { titre: z.bas + ' à ' + z.haut + ' reps', question: q, reponse: p.zone };
    var tete = e.plan && e.plan.zone === z.cle ? (e.plan.origine === 'aujourdhui' ? 'Tu as choisi ' + nom + ', pour aujourd’hui.' : 'Ta routine met cet exercice en ' + nom + '.')
      : f.correction ? 'Tu as mis cet exercice en ' + nom + '.' : 'C’est ce que tu fais d’ordinaire ici : ' + nom + '.';
    return { titre: z.bas + ' à ' + z.haut + ' reps', question: q, reponse: tete + ' Tu peux en changer en touchant « ' + z.bas + ' à ' + z.haut + ' reps », sur l’exercice.' };
  }
  function pourquoiCetteChauffe(e) {
    var x = e.exercice, p = e.pourquoi || {}, prop = x && x.proposition, t = [];
    if (prop && prop.dites.length) {
      var l = prop.dites;   // les mots de la carte de chauffe, mot pour mot
      var dose = l.length === 1 ? 'une série d’échauffement suffit, ' + l[0] : 'échauffe-toi avec ' + liste(l);
      t.push(prop.muscle ? 'C’est ton premier exercice de la séance sur ce muscle (' + prop.muscle + ') : ' + dose + '.'
        : prop.second ? 'Ce muscle a déjà travaillé : ' + dose + ', pour retrouver le geste.' : maj(dose) + '.');
      if (prop.dHabitude) t.push('Tu en ajoutes d’habitude : c’est fait.');
    } else if (p.chauffesPhrase) t.push(p.chauffesPhrase);
    if (p.chauffes) t.push(p.chauffes);
    if (!t.length) return p.chauffeJamais ? { titre: 'chauffe', cle: 'chauffe', question: 'Pourquoi pas de chauffe ?', reponse: p.chauffeJamais.texte, geste: p.chauffeJamais.geste } : null;
    if (p.chauffeGeste) t.push(p.chauffeGeste);
    if (prop || (x && x.chauffesPosees)) t.push(REPERE);
    return { titre: 'chauffe', cle: 'chauffe', question: 'Pourquoi cette chauffe ?', reponse: t.join(' ') };
  }
  function queChangeMonReglage(e) {
    var k = e.consigne, z = M().zoneParCle(k.zone), nom = M().libelleRythme(e.reglage), seuil = e.lecture && e.lecture.seuil, uneSerie = (nombre(k.n) || 1) === 1;
    if (z === null || !nom || k.allegee || k.etat === 'silence' || M().corpsDe(k)) return null;
    // Le réglage dit la règle d'ordinaire. Quand le calcul de cet exercice demande autre chose (un poids suivant trop loin), on le dit : deux nombres sans explication se contrediraient.
    var n = z.haut, combien = nombre(k.n) || 1, plus = !!seuil && (seuil.reps > n || (e.reglage === 'franc' && seuil.partout)), ordinaire = seuil && !plus ? '' : 'D’ordinaire, ';
    var t = e.reglage === 'franc' ? (uneSerie ? 'à ' + n + ' reps, j’essaie plus lourd dès la séance d’après.' : 'une seule série à ' + n + ' reps suffit pour que j’essaie plus lourd, si les suivantes ne chutent pas.')
      : e.reglage === 'prudent' ? 'j’attends ' + n + ' reps' + (uneSerie ? '' : ' à toutes tes séries') + ', deux séances de suite, avant d’essayer plus lourd.'
      : 'j’attends ' + n + ' reps' + (uneSerie ? '' : combien === 2 ? ' à tes deux séries' : ' à tes deux premières séries, les autres à une rep près,') + ' avant d’essayer plus lourd.';
    t = (ordinaire ? ordinaire + t : maj(t)) + (plus ? ' Ici, le poids suivant en demande plus.' : '');
    return { titre: 'réglage', cle: 'reglage', question: 'Que change « ' + nom + ' » ?', reponse: t + ' Ça se change dans Profil.' };
  }
  // Les séries n'ont une question que ce jour-là : un compte différent de la routine, un superset, des séries plus légères, une charge que le coach arrête à temps.
  function pourquoiCesSeries(e) {
    var p = e.pourquoi || {}, x = e.exercice, fait = x && x.series ? x.series.fait : null;
    var change = !!fait && (fait.deRoutine !== true || fait.seance !== fait.routine);
    var t = [p.superset, p.plancher, p.reculPhrase, p.recul].filter(Boolean);
    if (!change && !t.length) return null;
    return { titre: 'séries', question: 'Pourquoi ces séries ?', reponse: [p.series].concat(t).filter(Boolean).join(' ') };
  }
  function siCaNAvancePlus(e) {
    var p = e.pourquoi || {}, t = [p.compteur, p.frere, p.repos].filter(Boolean);
    return t.length ? { titre: 'depuis quand', question: 'Depuis quand ça n’avance plus ?', reponse: t.join(' ') } : null;
  }

  // `e` : { slug, consigne, lecture, plan, pourquoi (les paragraphes du plan), exercice (l'exercice du plan, ou `null` hors séance), reglage, debut, fini, premierPari }.
  function feuille(e) {
    var tenue = e && e.exercice && e.exercice.tenir;   // une tenue de force : sa durée et sa raison viennent de `THTenues`, aucune charge à dessiner
    if (tenue) return { question: insec('Pourquoi ' + tenue.titre + ' ?'), raison: insec(tenue.pourquoi), courbe: null, suite: null, notes: [], detail: null };
    if (!e || !e.consigne) return null;
    return Mo().avecNoms(Mo().nomsDuZero(e.slug), function () {
      // 29/12/2026 — une série faite a changé la suite (`x.demande`, le titre) : la question porte sur la série à faire, la demande du départ se dit une fois, au passé.
      var d = e.exercice && e.exercice.demande, change = d && (d.nature === 'changee' || d.nature === 'legere') ? d : null;
      var p = e.pourquoi || {}, r = change ? raisonDuChangement(e, change) : avecLesRepsFaciles(e.consigne, raisonDe(e)), jour = ligneDe(e.consigne.haut || e.consigne.ligne), notes = [];
      var donc = p.donc ? maj(p.donc.replace(/^Donc /, '')) : null, courbe = r === null || change || e.consigne.etat === 'silence' ? null : courbeDe(e);
      // 31/12/2026 — la raison du haut d'abord : une note qui la répète mot pour mot ne se dit pas (une information, une seule fois).
      var raison = r ? insec(r.raison) : p.etat || p.zone || null;
      var nu = function (t) { return String(t).replace(/\s/g, ' '); };
      var dire = function (cle, texte) { if (texte && nu(texte) !== nu(raison)) notes.push({ cle: cle, texte: texte }); };
      // Ce que le coach a changé aujourd'hui reste sous les yeux ; le reste se lit dans le détail.
      dire('veille', p.veille);
      dire('porte', p.porte);
      dire('nonLues', p.nonLues);
      (p.lignes || []).filter(function (l) { return l.raison; }).forEach(function (l) { dire('ligne', [l.texte, l.raison, l.faite].filter(Boolean).join(' · ')); });
      dire('approchee', p.approchee);
      // 31/12/2026 — la recherche de charge : la raison entière (l'écran n'en montre que le court) et pourquoi le coach demande ce qu'il restait.
      var mots = e.exercice && e.exercice.calage && e.exercice.calage.libelles;
      if (mots) {
        if (mots.pourquoi && mots.court !== null && mots.court !== mots.pourquoi) dire('recherche', mots.pourquoi);
        if (e.exercice.calage.explique) dire('reponse', mots.explication);
      }
      if (r === null) {   // aucune raison courte (poids du corps, aide, repli…) : la dernière séance et la charge de travail, comme avant
        if (p.seance) dire('seance', 'Ta dernière séance, ' + p.seance.date + ' : ' + Mo().enUneLigne(p.seance.lignes.filter(function (l) { return l.muet !== true; }).map(function (l) { return l.texte; })) + '.');
        dire('palier', p.palier);
      }
      dire('pari', e.premierPari);
      var questions = [pourquoiCesReps(e), pourquoiCetteChauffe(e), queChangeMonReglage(e), pourquoiCesSeries(e), siCaNAvancePlus(e)].filter(Boolean);
      return {
        question: insec(r ? r.question : donc || (jour ? 'Pourquoi ' + fois(jour) + ' ?' : 'Pourquoi ?')),
        raison: raison,
        courbe: courbe,
        suite: r === null || change ? null : (function (t) { return t === null ? null : insec(t); })(suiteDe(e, r.garder)),
        notes: notes,
        detail: questions.length || (p.sources && p.sources.length) ? {
          titre: questions.length ? questions.map(function (q) { return q.titre; }).join(', ') : 'Les études',
          questions: questions.map(function (q) { return { cle: q.cle || null, question: insec(q.question), reponse: insec(q.reponse), geste: q.geste || null }; }), sources: p.sources || []
        } : null
      };
    });
  }

  var api = { feuille: feuille };
  racine.THPourquoi = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
