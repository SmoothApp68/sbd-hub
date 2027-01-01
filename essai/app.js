(function () {
  if (window.top !== window) return; if (localStorage.getItem('essai-refuse')) { Object.defineProperty(Notification, 'permission', { get: function () { return 'denied'; } }); ServiceWorkerRegistration.prototype.showNotification = function () { return Promise.reject(new TypeError('refus')); }; }
  var dire = function (q) { fetch('/dit', { method: 'POST', body: Date.now() + ' APP ' + q }).catch(function () {}); };
  window.addEventListener('error', function (e) { dire('ERREUR ' + e.message); }); window.addEventListener('unhandledrejection', function (e) { dire('ERREUR ' + (e.reason && e.reason.message)); });
  if (!localStorage.getItem('essai-sans-compte')) localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: window.__U, email: 'essai@test' } }));
  var montrer = ServiceWorkerRegistration.prototype.showNotification; ServiceWorkerRegistration.prototype.showNotification = function (t, o) { dire('PAR LE SITE ' + t + ' | ' + (o && o.tag)); return montrer.call(this, t, o); };
  document.addEventListener('visibilitychange', function () { dire('page ' + document.visibilityState); }); dire('CHARGEE');
  var lire = function (s) { var n = document.querySelector(s); return n && n.getBoundingClientRect().height ? n.innerText.replace(/\s+/g, ' ').slice(0, 140) : '-'; };
  var bouton = function () { return Array.from(document.querySelectorAll('button')).filter(function (b) { return /^démarrer$/i.test(b.textContent.trim()) && b.getBoundingClientRect().height; })[0]; };
  window.addEventListener('message', function (e) { dire('PONT source=' + e.source + ' ports=' + e.ports.length + ' origine=' + e.origin + ' ' + String(e.data).slice(0, 200)); });
  window.addEventListener('message', function (e) { if (e.ports && e.ports[0] && !e.source) { var n = window.__ports = (window.__ports || 0) + 1; e.ports[0].addEventListener('message', function (x) { dire('PONT fil ' + n + ' : ' + String(x.data).slice(0, 26)); }); } });
  // Émulateur lent : le verrou d'écriture (2 s) expire pendant le chargement. On prend la main, comme la personne.
  setInterval(function () { var u = parTexte('Utiliser ici'); if (u) { dire('UTILISER ICI'); u.click(); } }, 1500);
  var dernier = '';
  setInterval(function () {
    var b = document.querySelector('.bandeau-montre'), l = document.querySelector('#pouls-seance');
    var t = (b && !b.hidden ? b.getAttribute('data-etat') + ' [' + b.textContent + ']' : 'rien') + ' ' + (l && !l.hidden ? l.innerText.replace(/\s+/g, ' ') : '');
    if (t !== dernier) { dernier = t; dire('MONTRE ' + t); }
  }, 100);
  function points(ok) { var r = indexedDB.open('trainhub-pouls-' + window.__U); r.onupgradeneeded = function () { r.transaction.abort(); }; r.onerror = function () { ok([]); };
    r.onsuccess = function () { var q = r.result.transaction('pouls').objectStore('pouls').getAll(); q.onsuccess = function () { r.result.close(); ok(q.result); }; }; }
  function ligneNotifs() { return Array.from(document.querySelectorAll('#app *, body *')).filter(function (n) { return /^Notifications sur cet appareil/.test(n.textContent.trim()) && n.getBoundingClientRect().height && n.querySelector('button,input,[role=switch]'); }).pop() || Array.from(document.querySelectorAll('button')).filter(function (n) { return n.textContent.indexOf('Notifications sur cet appareil') >= 0; })[0]; }
  function direNotifs() {
    var l = ligneNotifs();
    Promise.resolve(navigator.serviceWorker.getRegistration()).then(function (r) { return r && r.pushManager.getSubscription(); }).catch(function () { return null; }).then(function (s) {
      dire('NOTIFS ' + location.pathname + ' marque=' + !!window.__marque + ' web=' + !!s + ' [' + (l ? l.innerText.replace(/\s+/g, ' ').slice(0, 160) : 'ligne absente') + ']' + (/Envoyée\.|Rien ne s/.test(document.body.innerText) ? ' essai=' + document.body.innerText.match(/(Envoyée\.|Rien ne s)[^\n]{0,40}/)[0] : ''));
    });
  }
  function clic(q, f) { var n = typeof q === 'string' ? document.querySelector(q) : q; if (n) n.click(); else dire('ABSENT ' + (f || q)); return !!n; }
  function parTexte(t) { return Array.from(document.querySelectorAll('button')).filter(function (b) { return b.textContent.trim().indexOf(t) === 0 && b.getBoundingClientRect().height; })[0]; }
  var ORDRES = {
    // Les notifications sans Chrome (1.4.0).
    reglages: function () { location.href = '/profil/reglages'; },
    compte: function () { clic(parTexte('Mon compte'), 'Mon compte'); setTimeout(direNotifs, 2500); },
    notifs: function () { direNotifs(); },
    basculer: function () { var l = ligneNotifs(); clic(l && (l.querySelector('button,input,[role=switch]') || l), 'interrupteur'); setTimeout(direNotifs, 12000); },
    essayer: function () { clic(parTexte('Tester les notifications'), 'tester'); setTimeout(direNotifs, 6000); },
    marquer: function () { window.__marque = 1; dire('MARQUEE'); },
    web: function () { navigator.serviceWorker.ready.then(function (r) { return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: THPush.cleEnOctets(THConfig.PUSH_VAPID_PUBLIQUE) }); }).then(function (s) {
      var j = s.toJSON(); return fetch('/rest/v1/rpc/push_abonnement_poser', { method: 'POST', body: JSON.stringify({ p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }) }); }).then(function () { dire('WEB ABONNE'); }, function (e) { dire('WEB RATE ' + e.message); }); },
    quitter: function () { THCache.ecrireMeta('proprietaire', null).then(function () { localStorage.setItem('essai-sans-compte', '1'); localStorage.removeItem('th-v2-auth'); dire('QUITTE DEPUIS CHROME'); }); },
    finie: function () { localStorage.setItem('essai-sans-compte', '1'); localStorage.removeItem('th-v2-auth'); dire('SESSION FINIE SEULE'); },
    revenir: function () { localStorage.removeItem('essai-sans-compte'); location.href = '/profil/reglages'; },
    connecter: function () { clic('.bandeau-menu'); },
    connecter2: function () { clic('.menu-montre'); },
    choisir: function () { clic('#pouls-seance button'); },
    points: function () { document.dispatchEvent(new Event('visibilitychange')); setTimeout(function () { points(function (l) { var x = l[l.length - 1], p = x ? x.points : [], trou = 0; p.forEach(function (m, i) { if (i) trou = Math.max(trou, m.t - p[i - 1].t); });
      dire('POINTS seances=' + l.length + ' mesures=' + p.length + ' de=' + (p[0] && p[0].t) + ' a=' + (p.length && p[p.length - 1].t) + ' maintenant=' + (x && Math.round((Date.now() - x.debut) / 1000)) + ' plusGrandTrou=' + trou); }); }, 1500); },
    terminer: function () { clic('#btn-terminer-bas'); setTimeout(function () { clic(parTexte('Enregistrer la séance'), 'enregistrer'); var n = 0, i = setInterval(function () { var t = document.querySelector('#toast-recap'); if ((t && !t.hidden) || n++ > 40) { clearInterval(i); points(function (l) { var p = l.length ? l[l.length - 1].points : []; dire('TERMINEE seances=' + l.length + ' mesures=' + p.length); }); } }, 250); }, 1200); },
    recap: function () { clic('#toast-recap button'); setTimeout(function () { var f = document.querySelector('.pouls-fin'); dire('RECAP ' + (f ? f.innerText.replace(/\s+/g, ' ').slice(0, 300) + ' traces=' + document.querySelectorAll('.pouls-trace').length : 'absent')); }, 2500); },
    accueil: function () { location.href = '/saisie'; }
  };
  var vu = Number(localStorage.getItem('essai-vu') || 0), prete = false, importVu = '';
  setInterval(function () {
    if (!prete && (bouton() || document.querySelector('#vue-seance .ligne-serie') || parTexte('Reprendre'))) { prete = true; dire('prete ' + location.pathname + ' enveloppe=' + sessionStorage.getItem('th-v2-enveloppe') + ' permission=' + Notification.permission); }
    var i = lire('#import-hevy'); if (i !== '-' && i !== importVu) { importVu = i; dire('IMPORT ' + i); }
    fetch('/ordre').then(function (r) { return r.json(); }).then(function (o) {
      if (!o.n || o.n <= vu) return; vu = o.n; localStorage.setItem('essai-vu', String(vu));
      if (ORDRES[o.quoi]) ORDRES[o.quoi]();
      if (o.quoi === 'demarrer') { bouton().click(); setTimeout(function () { dire('seance ' + document.querySelectorAll('#vue-seance .ligne-serie').length + ' lignes'); }, 2500); }
      if (o.quoi === 'vrai') {   // un VRAI toucher lance la série : Chrome traite autrement une page que personne n'a touchée
        var d = document.createElement('div'); d.textContent = 'TOUCHER'; d.style.cssText = 'position:fixed;left:0;right:0;top:40%;height:120px;z-index:99999;background:#fff;color:#000;font:700 48px sans-serif;text-align:center';
        d.onclick = function () { d.remove(); valider(o); }; document.body.appendChild(d);
      }
      if (o.quoi === 'valider') valider(o);
      if (o.quoi === 'taperSeul') { var ls = document.querySelectorAll('#vue-seance .ligne-serie')[o.s].querySelectorAll('input')[0]; ls.focus(); ls.value = '97,5'; ls.dispatchEvent(new Event('input', { bubbles: true })); dire('tape sans sortir de la case'); }
      if (o.quoi === 'lignes') dire('LIGNES ' + location.pathname + ' ' + Array.from(document.querySelectorAll('#vue-seance .ligne-serie')).slice(0, 4).map(function (l) { return Array.from(l.querySelectorAll('input')).map(function (i) { return i.value || '(' + i.placeholder + ')'; }).join('x') + (/faite|validee|valide/.test(l.className) || (l.querySelector('.ok-serie') || { getAttribute: function () {} }).getAttribute('aria-pressed') === 'true' ? ' FAITE' : ''); }).join(' ; ') + ' ; classes ' + Array.from(document.querySelectorAll('#vue-seance .ligne-serie')).slice(0, 2).map(function (l) { return l.className; }).join('/') + ' ; repos ' + lire('#repos') + ' ; défilé ' + Math.round(scrollY));
      if (o.quoi === 'ecran') dire('ECRAN ' + location.pathname + ' ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 260));
      if (o.quoi === 'taper') { var lt = document.querySelectorAll('#vue-seance .ligne-serie')[o.s].querySelectorAll('input'); [[lt[0], '102,5'], [lt[lt.length - 1], '12']].forEach(function (x) { x[0].value = x[1]; x[0].dispatchEvent(new Event('input', { bubbles: true })); x[0].dispatchEvent(new Event('change', { bubbles: true })); }); dire('tape'); }
      function valider(o) {
        var l = document.querySelectorAll('#vue-seance .ligne-serie')[o.s]; if (!l) { dire('LIGNE ABSENTE ' + location.pathname); return; } var c = l.querySelectorAll('input');
        [[c[0], '80'], [c[c.length - 1], '8']].forEach(function (x) { x[0].value = x[1]; x[0].dispatchEvent(new Event('input', { bubbles: true })); x[0].dispatchEvent(new Event('change', { bubbles: true })); });
        l.querySelector('.ok-serie').click(); setTimeout(function () { dire('barre du repos : ' + lire('#repos')); }, 1500);
      }
      if (o.quoi === 'devalider') document.querySelectorAll('#vue-seance .ligne-serie')[o.s].querySelector('.ok-serie').click();
      if (o.quoi === 'lire') dire('barre du repos : ' + lire('#repos') + ' ; pourquoi : ' + lire('#repos-seance'));
      if (o.quoi === 'seance') { var l = document.querySelector('#vue-seance .ligne-serie'); if (!l || !l.getBoundingClientRect().height) { var b = parTexte('Reprendre'); dire(b ? 'reprise' : 'reprise par adresse'); if (b) b.click(); else location.href = '/en-cours'; } else dire('seance deja la'); }
      if (o.quoi === 'recharger') location.reload();
      if (o.quoi === 'refuser') { localStorage.setItem('essai-refuse', '1'); dire('site refuse'); }
      if (o.quoi === 'permettre') { localStorage.removeItem('essai-refuse'); dire('site permis'); }
    }).catch(function () {});
  }, 700);
})();
