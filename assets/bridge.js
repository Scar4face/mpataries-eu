/* Σύνδεση με τη συσκευή. Στο κινητό μιλάει με το Android, στο web με τον browser. Ίδιο για την οθόνη και για το παρασκήνιο. */
(function () {
'use strict';
var NV = window.Native, E = window.Engine, C = window.CONFIG || {}, A = window.APP = window.APP || { v: 0, h: '' }, wait = {}, seq = 0, B = window.Bridge = { web: !NV };
var NAMES = ['open', 'copy', 'busy', 'bars', 'isDark', 'askNotif', 'canNotif', 'schedule', 'info', 'appSettings', 'notify', 'reload'];
E.web = B.web;

if (NV) {
  /* ---------- κινητό ---------- */
  /* Η Java κάνει το αίτημα και μετά φωνάζει __net(id) */
  window.__net = function (id) {
    var w = wait[id]; if (!w) { try { NV.done(id); } catch (e) { } return; }
    delete wait[id]; clearTimeout(w.t);
    try {
      var m = JSON.parse(NV.meta(id));
      if (m.error) { NV.done(id); w.no(new Error(m.error)); return; }
      var t = NV.body(id); NV.done(id); w.ok({ status: m.status, url: m.url, headers: m.headers || {}, text: t });
    } catch (e) { w.no(e); }
  };
  var call = function (ms, go) { return new Promise(function (ok, no) { var id = ++seq; wait[id] = { ok: ok, no: no, t: setTimeout(function () { delete wait[id]; no(new Error('δεν απάντησε εγκαίρως')); }, ms) }; go(id); }); };
  B.http = function (q) { return call(q.slow ? 70000 : 40000, function (id) { NV.http(id, JSON.stringify({ m: q.method || 'GET', u: q.url, h: q.headers || {}, b: q.body === undefined ? null : q.body, j: q.jar || 'x', s: q.slow ? 1 : 0 })); }); };
  /* Στο παρασκήνιο το Android επιβραδύνει τα χρονόμετρα της σελίδας, οπότε τις παύσεις τις μετρά η Java */
  B.sleep = function (ms) { return new Promise(function (ok) { var id = ++seq; wait[id] = { ok: ok, no: ok, t: 0, z: 1 }; NV.sleep(id, ms); }); };
  window.__wake = function (id) { var w = wait[id]; if (w) { delete wait[id]; w.ok(); } };
  B.get = function (n) { return NV.load(n); }; B.put = function (t) { NV.save('state.json', t); };
  B.count = B.own = function () { };
  NAMES.forEach(function (n) { B[n] = function () { try { return NV[n === 'notify' ? 'notice' : n].apply(NV, arguments); } catch (e) { return null; } }; });
} else {
  /* ---------- web ---------- */
  var KEY = 'mpataries-eu', mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  B.http = async function (q) {
    var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, q.slow ? 70000 : 40000), h = {};
    for (var k in q.headers || {}) if (!/^(?:cookie|user-agent|cache-control)$/i.test(k)) h[k] = q.headers[k];
    try {
      var r = await fetch(q.url, { method: q.method || 'GET', headers: h, body: q.body === null ? undefined : q.body, credentials: 'omit', cache: q.fresh ? 'no-store' : 'default', referrerPolicy: 'no-referrer', signal: ac.signal }), hs = {};
      r.headers.forEach(function (v, n) { hs[n.toLowerCase()] = v; }); return { status: r.status, url: r.url, headers: hs, text: await r.text() };
    } catch (e) { throw new Error(ac.signal.aborted ? 'δεν απάντησε εγκαίρως' : navigator.onLine === false ? 'δίκτυο: χωρίς σύνδεση' : 'δίκτυο: δεν το αφήνει ο browser'); } finally { clearTimeout(t); }
  };
  B.get = function (n) { try { return localStorage.getItem(n === 'state.bak' ? KEY + '-bak' : KEY) || ''; } catch (e) { return ''; } };
  B.put = function (t) { try { localStorage.setItem(KEY, t); } catch (e) { } };
  /* Αν είναι ανοιχτό σε δύο καρτέλες, ό,τι παρακολουθείς ή αλλάζεις φαίνεται και στις δύο */
  window.addEventListener('storage', function (e) { if (e.key !== KEY || !e.newValue || !window.App) return; try { window.App.sync(JSON.parse(e.newValue)); } catch (x) { } });
  B.open = function (u) { window.open(u, '_blank', 'noopener,noreferrer'); };
  B.copy = function (t) { try { navigator.clipboard.writeText(t); } catch (e) { } };
  B.isDark = function () { return !!(mq && mq.matches); }; if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (window.App) window.App.sys(mq.matches); });
  B.bars = function (d) { var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', d ? '#18263D' : '#FFFFFF'); };
  B.canNotif = function () { return 'Notification' in window ? Notification.permission === 'granted' : null; };
  B.askNotif = function () { if (!('Notification' in window)) return; if (Notification.permission === 'denied') { window.App.notif(false); return; } Notification.requestPermission().then(function (p) { window.App.notif(p === 'granted'); }); };
  B.notify = function (t) {
    if (B.canNotif() !== true) return; var x = JSON.parse(t), o = { body: x.text, tag: String(x.n), icon: 'icon-192.png', data: { id: x.id } };
    function plain() { try { var n = new Notification(x.title, o); n.onclick = function () { window.focus(); if (x.id) window.App.open(x.id); n.close(); }; } catch (e) { } }
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(function (r) { return r.showNotification(x.title, o); }).catch(plain); else plain();
  };
  B.reload = function () { location.reload(); };
  /* Ανώνυμα στατιστικά, χωρίς cookies: άνοιγμα σελίδας, μπαταρίες που ανοίγουν, καταστήματα όπου πάνε. Με ?ego εξαιρείται η συσκευή. */
  B.own = function (v) { try { if (v === true) localStorage.setItem(KEY + '-own', '1'); return localStorage.getItem(KEY + '-own') === '1'; } catch (e) { return false; } };
  var sent = {}, from = document.referrer || (/[?&]fbclid=/.test(location.search) || /FBA[NV]/.test(navigator.userAgent) ? 'https://www.facebook.com/' : '');
  if (/[?&]ego(&|$)/.test(location.search)) { B.own(true); history.replaceState(null, '', location.pathname + location.hash); }
  B.count = function (p, t, ev) {
    if (!C.count || sent[p] || B.own() || navigator.globalPrivacyControl) return; sent[p] = 1;
    var q = { p: p, t: t, s: [screen.width, screen.height, window.devicePixelRatio || 1].join(), rnd: Math.random().toString(36).slice(2, 8) }; if (ev) q.e = 'true'; else if (from) q.r = from;
    try { fetch(C.count + '?' + new URLSearchParams(q), { mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(function () { }); } catch (e) { }
  };
  B.info = function () { return '{"version":"web"}'; };
  B.busy = B.schedule = B.appSettings = function () { };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); B.prompt = e; if (window.App) window.App.canInstall(); });
  B.install = function () { var p = B.prompt; if (!p) return false; B.prompt = null; p.prompt(); return true; };
  if (navigator.serviceWorker && /^https:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () { });
    navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.open && window.App) window.App.open(e.data.open); });
  }
}
E.transport = B.http;

B.loadState = function () {
  var names = ['state.json', 'state.bak'], st = null;
  for (var i = 0; i < names.length && !st; i++) { try { var t = B.get(names[i]); if (t) { var x = JSON.parse(t); if (x && x.items) st = x; } } catch (e) { } }
  var fresh = !st; if (fresh) st = JSON.parse(JSON.stringify(window.SEED || E.newState()));
  var d = E.newState(); for (var k in d) if (st[k] === undefined) st[k] = d[k];
  E.adopt(st, fresh);
  return { st: st, fresh: fresh };
};
B.saveState = function (st) { try { B.put(JSON.stringify(st)); return true; } catch (e) { return false; } };

/* Ό,τι βρήκε ο ωριαίος έλεγχος που τρέχει στο ίντερνετ */
var lastPull = 0;
E.pull = async function (st, force) {
  if (!C.data || (!force && Date.now() - lastPull < 4 * 60000)) return false; lastPull = Date.now();
  var r = null; try { r = await B.http({ method: 'GET', url: C.data + '?t=' + Math.floor(Date.now() / 60000), headers: {}, jar: 'up', fresh: 1 }); } catch (e) { }
  /* Αν το GitHub δεν προλαβαίνει, υπάρχει αντίγραφο λίγων ωρών σε δημόσιο δίκτυο διανομής */
  if ((!r || r.status !== 200) && C.data2) r = await B.http({ method: 'GET', url: C.data2, headers: {}, jar: 'up' }); if (!r || r.status !== 200) return false;
  return E.mergeCloud(st, JSON.parse(r.text));
};
/* Υπάρχει νεότερη έκδοση; Στο κινητό την κατεβάζει, την ελέγχει και μπαίνει στο επόμενο άνοιγμα, χωρίς νέο APK. */
B.update = async function () {
  if (!C.site || !A.v) return { same: 1 };
  var r = await B.http({ method: 'GET', url: C.site + 'update.json?t=' + Date.now(), headers: {}, jar: 'up', fresh: 1 }); if (r.status !== 200) throw new Error('HTTP ' + r.status);
  var m = JSON.parse(r.text); if (!m || !m.files || !m.v) throw new Error('άκυρο αρχείο ενημέρωσης');
  if (!(m.v > A.v) || m.h === A.h) return { same: 1, m: m }; if (B.web) return { ready: 1, m: m };
  if (!NV.webUpdate || m.api > 2) return { apk: 1, m: m };
  try { await new Promise(function (ok, no) { var id = ++seq; wait[id] = { ok: ok, no: no, t: setTimeout(function () { delete wait[id]; no(new Error('δεν απάντησε εγκαίρως')); }, 120000) }; NV.webUpdate(id, r.text, C.site); }); } catch (e) { if (/δεν χρειάζεται/.test(e.message)) return { same: 1, m: m }; if (/θέλει νέο APK/.test(e.message)) return { apk: 1, m: m }; throw e; }
  return { ready: 1, m: m };
};
/* Λέει στο Android ότι η ενημέρωση άνοιξε σωστά. Αν δεν το πει, το Android γυρίζει μόνο του στην προηγούμενη. */
B.booted = function () { try { if (NV && NV.booted) NV.booted(String(A.v)); } catch (e) { } };
})();
