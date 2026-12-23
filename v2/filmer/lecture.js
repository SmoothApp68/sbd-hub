// ONGLET « FILMER » À L'ESSAI — ce que l'app LIT d'une série filmée : des faits (rép, durée, trajet), jamais un jugement du geste.
// Module pur : il reçoit les points du corps d'une image (33 points, x et y en part de l'image, `visibility` de 0 à 1) et des secondes.
// Aucun point n'est inventé : sous les seuils, la réponse est « pas lu » et la comparaison se règle à la main.
(function (racine) {
  'use strict';
  var EPAULES = [11, 12], COUDES = [13, 14], POIGNETS = [15, 16], HANCHES = [23, 24], GENOUX = [25, 26], CHEVILLES = [27, 28];
  // `f` = largeur ÷ hauteur de l'image : sans lui, un centimètre en travers ne vaut pas un centimètre en hauteur.
  function pt(p, i, f) { return { x: p[i].x * f, y: p[i].y }; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function angle(a, b, c) {
    var d = Math.abs(Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x));
    return d > Math.PI ? 2 * Math.PI - d : d;
  }

  // Par type de lecture : les points qu'il faut voir, le point qu'on suit à l'écran, et une grandeur qui MONTE pendant la rép et
  // revient à la fin. `mini` : le plus petit aller qui compte (en longueurs de buste ; en radians pour un angle).
  var LECTURES = {
    pousser: { points: [EPAULES, POIGNETS], suivi: POIGNETS, mini: 0.35, unite: 'buste',
      valeur: function (p, c, f) { return pt(p, EPAULES[c], f).y - pt(p, POIGNETS[c], f).y; } },
    tirer_haut: { points: [EPAULES, POIGNETS], suivi: null, mini: 0.35, unite: 'buste',
      valeur: function (p, c, f) { return pt(p, POIGNETS[c], f).y - pt(p, EPAULES[c], f).y; } },
    tirer_vers_soi: { points: [EPAULES, POIGNETS], suivi: POIGNETS, mini: 0.3, unite: 'buste',
      valeur: function (p, c, f) { return -dist(pt(p, EPAULES[c], f), pt(p, POIGNETS[c], f)); } },
    soulever: { points: [EPAULES, HANCHES], suivi: POIGNETS, mini: 0.35, unite: 'buste',
      valeur: function (p, c, f) { return -pt(p, EPAULES[c], f).y; } },
    descendre: { points: [HANCHES, GENOUX], suivi: HANCHES, mini: 0.35, unite: 'buste',
      valeur: function (p, c, f) { return pt(p, HANCHES[c], f).y; } },
    lever_hanches: { points: [EPAULES, HANCHES, GENOUX], suivi: HANCHES, mini: 0.25, unite: 'buste',
      valeur: function (p, c, f) { return -pt(p, HANCHES[c], f).y; } },
    plier_genoux: { points: [HANCHES, GENOUX, CHEVILLES], suivi: CHEVILLES, mini: 0.6, unite: 'angle',
      valeur: function (p, c, f) { return -angle(pt(p, HANCHES[c], f), pt(p, GENOUX[c], f), pt(p, CHEVILLES[c], f)); } },
    tenir: { points: [EPAULES, HANCHES, CHEVILLES], suivi: HANCHES, tenue: true }
  };
  var VU = 0.5, PART_VUE = 0.8, REPS_MIN = 2, REP_MIN_S = 0.6, REP_MAX_S = 20;

  function centile(a, q) { var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; }
  function milieu(a) { return centile(a, 0.5); }
  function visible(p, i) { return p[i].visibility >= VU && p[i].x > -0.02 && p[i].x < 1.02 && p[i].y > -0.02 && p[i].y < 1.02; }

  // Les côtés du corps lus sur TOUTE la série, choisis une fois : changer de bras en cours de route ferait un faux mouvement.
  function cotes(images, l) {
    var notes = [0, 1].map(function (c) {
      return milieu(images.map(function (im) { return Math.min.apply(null, l.points.map(function (m) { return im.p[m[c]].visibility; })); }));
    });
    var mieux = notes[0] >= notes[1] ? 0 : 1;
    return notes[1 - mieux] > 0.8 && notes[mieux] - notes[1 - mieux] < 0.15 ? [0, 1] : [mieux];
  }

  // `images` : [{ t, p }] dans l'ordre du temps, `p` null quand personne n'est vu. Rend { lu, raison, reps, cotes, suivi }.
  function lire(cle, images, f) {
    var l = LECTURES[cle], pas = function (r) { return { lu: false, raison: r, reps: [], cotes: [0] }; };
    if (!l) return pas('exercice');
    var vues = images.filter(function (im) { return im.p; });
    if (vues.length < 15) return pas('personne');
    var cs = cotes(vues, l);
    var bonnes = vues.filter(function (im) { return cs.every(function (c) { return l.points.every(function (m) { return visible(im.p, m[c]); }); }); });
    var out = pas('cache');
    out.cotes = cs;
    if (bonnes.length < 15) return out;
    if (l.tenue) {
      if (bonnes.length < PART_VUE * images.length) return out;
      return { lu: true, tenue: true, reps: [], cotes: cs, debut: bonnes[0].t, fin: bonnes[bonnes.length - 1].t };
    }
    var buste = milieu(bonnes.map(function (im) { return dist(pt(im.p, EPAULES[cs[0]], f), pt(im.p, HANCHES[cs[0]], f)); }));
    var unite = l.unite === 'angle' ? 1 : buste;
    if (!(unite > 0.02)) return out;
    var brut = bonnes.map(function (im) { return cs.reduce(function (s, c) { return s + l.valeur(im.p, c, f); }, 0) / cs.length / unite; });
    // Le milieu de cinq images : un point qui saute une image ne fait pas une rép.
    var s = brut.map(function (_, i) { return milieu(brut.slice(Math.max(0, i - 2), i + 3)); });
    var t = bonnes.map(function (im) { return im.t; });
    var reps = trouver(s, t, l.mini);
    // Une rép où le corps a disparu trop longtemps n'est pas gardée : son début et sa fin seraient devinés.
    reps = reps.filter(function (r) {
      var dedans = images.filter(function (im) { return im.t >= r.debut && im.t <= r.fin; });
      var vus = bonnes.filter(function (im) { return im.t >= r.debut && im.t <= r.fin; });
      return vus.length >= PART_VUE * dedans.length;
    });
    out.reps = reps;
    out.raison = 'reps';
    if (reps.length < REPS_MIN) return out;
    return { lu: true, reps: reps, cotes: cs };
  }

  // Les allers et retours d'une courbe : un creux, un sommet, un creux. `mini` : le plus petit aller qui compte.
  function trouver(s, t, mini) {
    var seuil = Math.max(mini * 0.6, 0.35 * (centile(s, 0.95) - centile(s, 0.05)));
    var ext = [], sens = 0, iMax = 0, iMin = 0;
    s.forEach(function (v, i) {
      if (v > s[iMax]) iMax = i;
      if (v < s[iMin]) iMin = i;
      if (sens >= 0 && s[iMax] - v > seuil) { ext.push({ i: iMax, haut: true }); sens = -1; iMin = i; }
      else if (sens <= 0 && v - s[iMin] > seuil) { ext.push({ i: iMin, haut: false }); sens = 1; iMax = i; }
    });
    if (sens < 0) ext.push({ i: iMin, haut: false });
    var reps = [];
    ext.forEach(function (e, k) {
      var a = ext[k - 1], b = ext[k + 1];
      if (!e.haut || !a || !b) return;
      // Une vidéo coupée au milieu d'une rép : le bord n'est pas un vrai creux, la rép n'est pas entière.
      var ecart = 0.25 * (s[e.i] - Math.min(s[a.i], s[b.i]));
      if (b.i >= s.length - 3 && s[b.i] - s[a.i] > ecart || a.i <= 2 && s[a.i] - s[b.i] > ecart) return;
      var bas = Math.max(s[a.i], s[b.i]), aller = s[e.i] - bas, bord = bas + 0.12 * aller, d = e.i, g = e.i;
      while (d > a.i && s[d - 1] > bord) d--;
      while (g < b.i && s[g + 1] > bord) g++;
      var plein = s[e.i] - 0.08 * aller, h = e.i;
      while (h > d && s[h - 1] > plein) h--;
      reps.push({ debut: t[Math.max(a.i, d - 1)], sommet: t[e.i], fin: t[Math.min(b.i, g + 1)], aller: aller, montee: t[h] - t[Math.max(a.i, d - 1)] });
    });
    if (!reps.length) return reps;
    var typique = milieu(reps.map(function (r) { return r.aller; }));
    return reps.filter(function (r) {
      var duree = r.fin - r.debut;
      return r.aller >= mini && r.aller > 0.55 * typique && r.aller < 1.8 * typique && duree >= REP_MIN_S && duree <= REP_MAX_S;
    });
  }

  // LE CONTRÔLE AVANT LA SÉRIE : ce que l'image montre, une consigne à la fois, la plus gênante d'abord. `ok` : on peut partir.
  // `vue` vient de `placements.js` : `points` (ce qu'il faut voir), `biais` (barre chargée : pile de côté, le disque passe devant).
  function placement(p, f, vue) {
    if (!p) return { ok: false, cle: 'personne' };
    var l = LECTURES[vue.lecture] || { points: [EPAULES, HANCHES] }, buste = (dist(pt(p, EPAULES[0], f), pt(p, HANCHES[0], f)) + dist(pt(p, EPAULES[1], f), pt(p, HANCHES[1], f))) / 2;
    if (!(buste >= 0.07)) return { ok: false, cle: 'loin' };
    var c = l.points.reduce(function (s, m) { return s + p[m[0]].visibility - p[m[1]].visibility; }, 0) >= 0 ? 0 : 1;
    var dehors = null;
    l.points.concat(vue.pieds ? [CHEVILLES] : [], vue.mains ? [POIGNETS] : []).forEach(function (m) {
      var q = p[m[c]];
      if (q.y > 0.98) dehors = dehors || (m === CHEVILLES ? 'pieds' : 'bas');
      else if (q.y < 0.02) dehors = dehors || 'haut';
      else if (q.x < 0.02 || q.x > 0.98) dehors = dehors || 'bord';
    });
    if (dehors) return { ok: false, cle: dehors };
    if (l.points.some(function (m) { return p[m[c]].visibility < VU; })) return { ok: false, cle: 'cache' };
    // Bras au-dessus de la tête : la place se vérifie avant, sauf si les mains y sont déjà.
    var main = p[POIGNETS[c]], epaule = p[EPAULES[c]];
    if (vue.dessus && main.y > epaule.y - 0.8 * buste && epaule.y - vue.dessus * buste < 0.02) return { ok: false, cle: 'haut' };
    if (vue.biais && largeur(p, f, buste) < vue.biais) return { ok: false, cle: 'cote' };
    return { ok: true, cle: 'bon' };
  }
  // Largeur des épaules et des hanches à l'image, en longueurs de buste : petite de côté, grande de face ou de dos.
  function largeur(p, f, buste) {
    return Math.max(Math.abs(p[11].x - p[12].x), Math.abs(p[23].x - p[24].x) * 1.4) * f / buste;
  }

  // Le point suivi à l'écran (la barre se lit aux mains) : le milieu des deux côtés quand les deux sont vus.
  function point(cle, p, cs) {
    var m = p && (LECTURES[cle].suivi || EPAULES);
    if (!m) return null;
    var v = cs.filter(function (c) { return visible(p, m[c]); });
    if (!v.length) return null;
    return { x: v.reduce(function (s, c) { return s + p[m[c]].x; }, 0) / v.length, y: v.reduce(function (s, c) { return s + p[m[c]].y; }, 0) / v.length };
  }

  // LA SÉRIE EST-ELLE FINIE ? Lue pendant qu'on filme : des rép lues, puis plus rien pendant `calme` secondes ; pour une tenue, le
  // corps qui se relève. Rien de lu : on ne s'arrête jamais tout seul avant la limite, un arrêt en pleine série perdrait la vidéo.
  var CALME_S = 12, DEBOUT_S = 3;
  function finie(cle, images, f) {
    if (!images.length || !LECTURES[cle]) return false;
    var t = images[images.length - 1].t;
    if (LECTURES[cle].tenue) {
      var a = images.filter(function (im) { return im.p && im.t > t - DEBOUT_S; }), droit = function (im) { return Math.abs(im.p[11].x - im.p[23].x) * f < 0.6 * Math.abs(im.p[11].y - im.p[23].y); };
      var couche = images.filter(function (im) { return im.p && !droit(im); });
      return couche.length > 30 && a.length > 5 && a.every(droit);
    }
    var r = lire(cle, images, f).reps;
    return r.length > 0 && t - r[r.length - 1].fin > CALME_S;
  }

  var api = { LECTURES: LECTURES, lire: lire, finie: finie, trouver: trouver, placement: placement, largeur: largeur, point: point };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.THLecture = api;
})(typeof window !== 'undefined' ? window : globalThis);
