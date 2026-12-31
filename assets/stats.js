/* Η σελίδα με τα νούμερα: πόσοι ανοίγουν την εφαρμογή και προς ποια καταστήματα πάνε */
(function () {
'use strict';
var C = window.CONFIG, DAY = 864e5, box = document.getElementById('s'), MON = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'], dk = window.matchMedia('(prefers-color-scheme: dark)');
function theme() { document.documentElement.setAttribute('data-theme', dk.matches ? 'dark' : 'light'); } theme(); if (dk.addEventListener) dk.addEventListener('change', theme);
/* Όποια συσκευή ανοίγει αυτή τη σελίδα είναι δική μας και δεν μετριέται */
try { localStorage.setItem('mpataries-eu-own', '1'); } catch (e) { }
function h(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c !== null && c !== undefined) n.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }); return n; }
function day(d, y) { var p = d.split('-'); return +p[2] + ' ' + MON[p[1] - 1] + (y ? ' ' + p[0] : ''); }
function next(d, n) { return new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10); }
function vis(n) { return n === 1 ? '1 επισκέπτης' : n + ' επισκέπτες'; }
function show(files) {
  var by = {}, last = ''; files.forEach(function (f) { var m = /^\/c\/([a-z-]+)\.txt$/.exec(f.name || ''); if (!m) return; by[m[1]] = f.hits.dates; Object.keys(f.hits.dates).forEach(function (d) { if (d > last) last = d; }); });
  var top = h('header', '', h('h1', '', 'Επισκέψεις')), why = h('p', 'note', 'Κάθε συσκευή μετρά μία φορά την ημέρα. Αυτή εδώ δεν μετράει πια, για να μη μπαίνεις κι εσύ στα νούμερα. Τα νούμερα έρχονται με δύο ημέρες καθυστέρηση.');
  if (!last || last < C.since) { box.replaceChildren(top, h('div', 'card', h('h2', '', 'Δεν υπάρχουν νούμερα ακόμα'), h('p', '', 'Το μέτρημα ξεκίνησε στις ' + day(C.since, 1) + '. Η πρώτη ημέρα θα φανεί στις ' + day(next(C.since, 2), 1) + '.')), why); return; }
  var days = []; for (var d = C.since > next(last, -29) ? C.since : next(last, -29); d <= last; d = next(d, 1)) days.push(d);
  function of(k) { return days.map(function (d) { return (by[k] || {})[d] || 0; }); } function add(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  var v = of('day'), sum = add(v), first = add(of('new')), max = Math.max.apply(null, v.concat(1)), top1 = v.indexOf(max), names = {}; window.SHOPS.forEach(function (s) { names[s.id] = s.name; });
  var go = Object.keys(by).filter(function (k) { return /^to-/.test(k); }).map(function (k) { return { n: names[k.slice(3)] || 'Άλλα', c: add(of(k)) }; }).filter(function (x) { return x.c; }).sort(function (a, b) { return b.c - a.c; }), out = add(go.map(function (x) { return x.c; }));
  var say = h('p', 'say'); function tell(i) { say.replaceChildren(day(days[i], 1) + ': ', h('b', '', vis(v[i]))); } tell(days.length - 1);
  function num(n, t) { return h('div', '', h('b', '', n), h('span', '', t)); }
  box.replaceChildren(top, h('div', 'sum', num(sum, days.length === 1 ? 'επισκέπτες στις ' + day(days[0]) : 'επισκέψεις σε ' + days.length + ' ημέρες'), num(first, 'ήρθαν πρώτη φορά'), num(out, 'πάτησαν προς κατάστημα')),
    h('section', 'card', h('h2', '', 'Επισκέπτες ανά ημέρα'), say, h('div', 'bars', v.map(function (n, i) { var bar = h('i'), b = h('button', '', days.length <= 14 || i === top1 || i === v.length - 1 ? h('em', '', n) : null, bar); bar.style.height = Math.round(n / max * 156) + 'px'; b.setAttribute('aria-label', day(days[i], 1) + ', ' + vis(n)); ['click', 'mouseenter', 'focus'].forEach(function (e) { b.addEventListener(e, function () { tell(i); }); }); return b; })), h('div', 'axis', h('span', '', day(days[0])), days.length > 1 ? h('span', '', day(last)) : null)),
    h('section', 'card', h('h2', '', 'Προς ποια καταστήματα πάνε'), go.length ? h('div', 'go', [].concat.apply([], go.map(function (x) { var i = h('i'); i.style.width = Math.max(2, Math.round(x.c / go[0].c * 100)) + '%'; return [h('span', '', x.n), h('span', '', i), h('b', '', x.c)]; }))) : h('p', '', 'Κανείς δεν πάτησε προς κατάστημα ακόμα.')), table(), why);
  function table() {
    var a = of('new'), g = Object.keys(by).filter(function (k) { return /^to-/.test(k); }).map(of);
    return h('details', 'card tbl', h('summary', '', 'Όλες οι ημέρες σε πίνακα'), h('table', '', h('thead', '', h('tr', '', ['Ημέρα', 'Επισκέπτες', 'Πρώτη φορά', 'Προς κατάστημα'].map(function (t) { return h('th', '', t); }))),
      h('tbody', '', days.map(function (d, i) { return h('tr', '', h('td', '', day(d)), h('td', '', v[i]), h('td', '', a[i]), h('td', '', add(g.map(function (x) { return x[i]; })))); }).reverse())));
  }
}
box.replaceChildren(h('p', '', 'Φέρνω τα νούμερα…'));
fetch(C.stats, { cache: 'no-store', credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(show).catch(function () { box.replaceChildren(h('h1', '', 'Επισκέψεις'), h('p', 'note', 'Δεν απάντησε το jsDelivr, από όπου έρχονται τα νούμερα. Δοκίμασε ξανά σε λίγο.')); });
})();
