// La cloche de fin de repos (235) et le moteur de son qui la joue (24/12/2026, F11 et L29 de la revue des écrans).
//
// Le son est SYNTHÉTISÉ : aucun fichier, rien à précharger. Trois « ding » à 0, 0,35 et 0,70 s ; chacun = une fondamentale à 1 320 Hz et deux
// partiels inharmoniques plus faibles, attaque 5 ms, décroissance ≈ 0,6 s. Les poids des partiels font 1, la crête d'un ding 0,9 : rien ne sature.
//
// ⚠️ UN MOTEUR DE SON NE SE CROIT PAS SUR PAROLE. Après un verrouillage, un appel ou Siri, l'iPhone laisse le moteur « interrompu », ou le dit
// « en marche » alors que son horloge ne bouge plus (WebKit 263627 et 276687, ouverts en décembre 2026). Donc : au retour dans l'app on REGARDE
// SON HORLOGE. Elle avance : on n'y touche pas (une pause pour rien rendrait muet un téléphone lent à repartir). Elle est arrêtée : pause puis
// relance, le remède cité dans ces deux fiches, et on la regarde encore. S'il reste muet, le toucher suivant en refait un neuf : un navigateur
// n'ouvre un moteur que sur un geste. `sonner` dit si la cloche a vraiment pu partir.
(function (racine) {
  'use strict';
  var DEPARTS = [0, 0.35, 0.70], FONDAMENTALE = 1320, CRETE = 0.9, DECROISSANCE = 0.6, ATTAQUE = 0.005;
  var PARTIELS = [[1, 0.6], [2.76, 0.28], [5.40, 0.12]];
  var HORLOGE_MS = 150;     // de quoi voir l'horloge du son avancer
  var RELANCE_MS = 500;     // une relance qui ne répond pas est une relance ratée : jamais une cloche en retard

  // `m` : { racine, muet() }. `racine` porte AudioContext et setTimeout.
  function creer(m) {
    var monde = m.racine, moteur = null, douteux = false, aRefaire = false, relance = null, horlogeArretee = 0;

    function attendre(ms) { return new Promise(function (ok) { monde.setTimeout(ok, ms); }); }
    function ouvrir() {
      if (moteur) return moteur;
      var C = monde.AudioContext || monde.webkitAudioContext;
      if (!C) return null;
      try { moteur = new C(); } catch (e) { return null; }
      var neuf = moteur;
      neuf.onstatechange = function () { if (neuf === moteur && neuf.state === 'interrupted') douteux = true; };
      return moteur;
    }
    function demander(a, geste) { try { return Promise.resolve(a[geste]()).catch(function () {}); } catch (e) { return Promise.resolve(); } }
    function avance(a) {
      var avant = a.currentTime;
      return attendre(HORLOGE_MS).then(function () { return a.state === 'running' && a.currentTime > avant; });
    }
    // L'horloge d'abord ; arrêtée, pause puis relance, et l'horloge pour preuve. Une seule à la fois.
    function relancer() {
      var a = ouvrir();
      if (!a) return Promise.resolve(false);
      if (relance) return relance;
      function ranimer(pause) {
        var essai = pause ? demander(a, 'suspend').then(function () { return demander(a, 'resume'); }) : demander(a, 'resume');
        return Promise.race([essai, attendre(RELANCE_MS)]).then(function () { return avance(a); });
      }
      // Arrêté, il se relance sans attendre : le navigateur ne l'accepte parfois que dans le geste.
      relance = (a.state === 'running' ? avance(a).then(function (vivant) { return vivant || ranimer(true); }) : ranimer(false)).then(function (vivant) {
        relance = null;
        if (a === moteur) { douteux = !vivant; aRefaire = !vivant; horlogeArretee = a.currentTime; }
        return vivant;
      });
      return relance;
    }

    // Dans un geste de la personne : le moteur naît ou repart, pour l'échéance qui vient.
    function reveiller() {
      if (m.muet()) return;
      var a = ouvrir();
      if (a && (douteux || a.state !== 'running')) relancer();
    }
    // La page revient au premier plan. Une cloche due pendant ce regard part tout de suite, et se vérifie elle-même.
    function auRetour() { if (moteur && !m.muet()) relancer(); }
    // Un toucher, n'importe où : le seul moment où un moteur resté muet peut être remplacé.
    function auToucher() {
      if (!moteur || m.muet() || relance || (!douteux && moteur.state === 'running')) return;
      // Reparti après le délai : lent, pas mort. On le garde.
      if (aRefaire && !(moteur.state === 'running' && moteur.currentTime > horlogeArretee)) { demander(moteur, 'close'); moteur = null; }
      aRefaire = false;
      relancer();
    }

    function programmer(a) {
      var dings = [], t0 = a.currentTime;
      DEPARTS.forEach(function (decalage) {
        var t = t0 + decalage, maitre = a.createGain();
        maitre.gain.setValueAtTime(0.0001, t);
        maitre.gain.exponentialRampToValueAtTime(CRETE, t + ATTAQUE);
        maitre.gain.exponentialRampToValueAtTime(0.0001, t + ATTAQUE + DECROISSANCE);
        maitre.connect(a.destination);
        PARTIELS.forEach(function (p) {
          var osc = a.createOscillator(), poids = a.createGain();
          osc.type = 'sine';
          osc.frequency.value = FONDAMENTALE * p[0];
          poids.gain.value = p[1];
          osc.connect(poids);
          poids.connect(maitre);
          osc.start(t);
          osc.stop(t + ATTAQUE + DECROISSANCE + 0.05);
        });
        dings.push(maitre);
      });
      return dings;
    }
    function jouer(a) { try { return programmer(a); } catch (e) { return null; } }   // le son est un confort, pas une garantie
    // Une cloche restée dans un moteur arrêté sonnerait au réveil suivant, des minutes trop tard : on la débranche.
    function taire(dings) { dings.forEach(function (d) { d.disconnect(); }); }

    // Sonne tout de suite si le moteur est sain. Rend une promesse : la cloche a-t-elle vraiment pu partir ?
    function sonner() {
      var a = ouvrir();
      if (!a) return Promise.resolve(false);
      if (a.state !== 'running' || douteux) {
        return relancer().then(function (vivant) { return vivant && a === moteur && !!jouer(a); });
      }
      var dings = jouer(a);
      if (!dings) return Promise.resolve(false);
      return avance(a).then(function (vivant) {
        return vivant || relancer().then(function (repris) { if (!repris) taire(dings); return repris; });
      });
    }
    return { reveiller: reveiller, auRetour: auRetour, auToucher: auToucher, sonner: sonner };
  }

  // « Tester l'alerte de repos » : ce que le téléphone a vraiment fait. `vibration` : true · false · null (il ne sait pas) ; `son` : 'coupe',
  // true, false. L'iPhone ne fait vibrer aucune app web et tait le son du web en mode silencieux : on le dit, on ne promet rien.
  function phraseDuTest(vibration, son, iphone) {
    var v = vibration === true ? 'Vibration envoyée : le téléphone l’a acceptée. Si tu ne sens rien, vérifie son réglage de vibration.'
      : vibration === false ? 'Le téléphone a refusé la vibration.'
      : iphone ? 'L’iPhone ne laisse pas l’app vibrer.' : 'Ce navigateur ne sait pas faire vibrer.';
    return v + (son === 'coupe' ? ' Son coupé.' : !son ? ' Le son n’a pas pu partir. Réessaie.'
      : iphone ? ' Son joué. Rien entendu ? Regarde le mode silencieux.' : ' Son joué.');
  }
  // Avant le test. Écran verrouillé, l'iPhone arrête la page : aucune cloche ne peut partir.
  function aideDuTest(iphone) {
    return iphone ? 'Sonne une fois, comme à la fin d’un repos. L’iPhone verrouillé arrête l’app : garde l’écran allumé pour l’entendre.'
      : 'Sonne et vibre une fois, comme à la fin d’un repos. Sur cet appareil.';
  }

  var api = { creer: creer, phraseDuTest: phraseDuTest, aideDuTest: aideDuTest, HORLOGE_MS: HORLOGE_MS, RELANCE_MS: RELANCE_MS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THCloche = api;
})(typeof window !== 'undefined' ? window : globalThis);
