/* Katriel · conexión con Firebase (nube), descargas y modo sin Claude.
   La app funciona sola en este aparato; si se configura Firebase e inicia sesión con Google,
   los datos se sincronizan entre el celular y el computador. */
(function () {
  var LSCFG = 'katriel-firebase-config';
  var V = '10.12.5';
  function cfg() {
    if (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey) return window.FIREBASE_CONFIG;
    try { var c = JSON.parse(localStorage.getItem(LSCFG) || 'null'); if (c && c.apiKey && c.projectId) return c; } catch (e) {}
    return null;
  }
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var NUBE = { state: 'local', user: null, onChange: null, cfg: cfg,
    setCfg: function (c) { localStorage.setItem(LSCFG, JSON.stringify(c)); },
    clearCfg: function () { localStorage.removeItem(LSCFG); },
    login: function () {
      if (!window.firebase || !firebase.auth) return Promise.reject(new Error('sin conexión'));
      var p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
      return firebase.auth().signInWithPopup(p).catch(function (e) {
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return firebase.auth().signInWithRedirect(p);
        throw e;
      });
    },
    logout: function () { return window.firebase ? firebase.auth().signOut() : Promise.resolve(); }
  };
  window.NUBE = NUBE;

  function wrap(fs) {
    var clean = function (o) { return JSON.parse(JSON.stringify(o)); };
    return {
      doc: function (p) { return { set: function (o) { return fs.doc(p).set(clean(o)); }, delete: function () { return fs.doc(p).delete(); } }; },
      collection: function (c) { return { onSnapshot: function (cb, er) { return fs.collection(c).onSnapshot(function (s) { cb({ docs: s.docs, metadata: s.metadata }); }, er); } }; }
    };
  }
  var dbPromise = (async function () {
    var c = cfg(); if (!c) { NUBE.state = 'local'; return null; }
    try {
      await loadScript('https://www.gstatic.com/firebasejs/' + V + '/firebase-app-compat.js');
      await loadScript('https://www.gstatic.com/firebasejs/' + V + '/firebase-auth-compat.js');
      await loadScript('https://www.gstatic.com/firebasejs/' + V + '/firebase-firestore-compat.js');
    } catch (e) { NUBE.state = 'sinred'; return null; }
    try { firebase.initializeApp(c); } catch (e) { NUBE.state = 'error'; return null; }
    var fs = firebase.firestore();
    try { await fs.enablePersistence({ synchronizeTabs: true }); } catch (e) {}
    return new Promise(function (res) {
      var first = true;
      firebase.auth().onAuthStateChanged(function (u) {
        NUBE.user = u; NUBE.state = u ? 'nube' : 'login';
        if (NUBE.onChange) try { NUBE.onChange(); } catch (e) {}
        if (first) { first = false; res(u ? wrap(fs) : null); } else location.reload();
      });
    });
  })();

  function download(name, blob) {
    var u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  }
  window.claude = {
    use: function (n) {
      if (n === 'db') return dbPromise;
      if (n === 'downloads') return Promise.resolve({ save: function (o) { download(o.filename, o.data instanceof Blob ? o.data : new Blob([o.data])); return Promise.resolve(); } });
      return Promise.resolve(null);
    }
  };
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
