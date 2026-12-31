/* Ο έλεγχος που γίνεται μόνος του όταν η εφαρμογή είναι κλειστή */
(function () {
'use strict';
var E = window.Engine, B = window.Bridge, x = B.loadState(), st = x.st, set = E.settings(st), done = false;
if (window.Native.sleep) E.sleeper = B.sleep;
function end(n) { if (done) return; done = true; try { window.Native.bgDone(n || 0); } catch (e) { } }
E.refresh(st, { mode: 'bg', on: function (ev) { if (ev.t === 'shop') B.saveState(st); } }).then(function (res) {
  var al = res.ok ? E.alerts(st, res) : [];
  B.saveState(st);
  if (set.notify) al.slice(0, 6).forEach(function (a, i) { B.notify(JSON.stringify({ n: a.id || a.k + i, id: a.id || '', title: a.title, text: a.text })); });
  /* Αν υπάρχει νεότερη έκδοση της εφαρμογής, κατεβαίνει τώρα για να είναι έτοιμη όταν την ανοίξεις */
  return B.update().catch(function () { }).then(function () { end(al.length); });
}).catch(function () { B.saveState(st); end(0); });
/* Δίχτυ ασφαλείας: ό,τι έχει μαζευτεί σώζεται πριν μας σταματήσει το Android */
setTimeout(function () { B.saveState(st); end(0); }, 8 * 60 * 1000);
})();
