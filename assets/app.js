/* Οι οθόνες της εφαρμογής */
(function () {
'use strict';
var E = window.Engine, B = window.Bridge, boot = B.loadState(), st = boot.st, HOUR = 3600e3, DAY = 864e5;
var ui = { tab: 'list', id: null, cat: E.settings(st).cat, brand: '', prog: null, open: {}, again: false, news: null, one: {}, arch: {}, startAt: 0, ff: 'all', hot: {}, upd: null, updAt: 0, seenAt: E.now() };
var APP = window.APP || { v: 0, h: '' }, CH = window.CHANGES || [], mqW = window.matchMedia('(min-width:1000px)');
function wide() { return mqW.matches; }
function S() { return E.settings(st); }
function put(k, v) { st.settings[k] = v; save(); }

/* ================= μικρά εργαλεία ================= */
function add(n, c) { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(n, x); }); else n.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
function h(tag, a) {
  var n = document.createElement(tag);
  for (var k in a || {}) { var v = a[k]; if (v === null || v === undefined || v === false) continue; if (k === 'cls') n.className = v; else if (k === 'click') n.addEventListener('click', v); else if (k === 'on') { for (var e in v) n.addEventListener(e, v[e]); } else n.setAttribute(k, v === true ? '' : v); }
  for (var i = 2; i < arguments.length; i++) add(n, arguments[i]);
  return n;
}
function fill(n) { n.replaceChildren(); for (var i = 1; i < arguments.length; i++) add(n, arguments[i]); return n; }
var NS = 'http://www.w3.org/2000/svg';
function s(tag, a) { var n = document.createElementNS(NS, tag); for (var k in a || {}) if (a[k] !== null && a[k] !== undefined) n.setAttribute(k, a[k]); for (var i = 2; i < arguments.length; i++) add(n, arguments[i]); return n; }
var IC = {
  bat: 'M4 8h13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM22 11v2M6 11v2M9.5 11v2M13 11v2', bell: 'M6 9a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7ZM10 20h4', ticket: 'M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6ZM14 6v2M14 11v2M14 16v2',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1', pin: 'M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', refresh: 'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6',
  back: 'M15 5l-7 7 7 7', down: 'M6 9l6 6 6-6', truck: 'M2 6h12v10H2V6ZM14 10h4l4 3v3h-8v-6ZM6.5 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM17.5 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z', list: 'M4 6h16M4 12h16M4 18h10', chart: 'M4 4v16h16M7 15l4-5 3 3 5-7',
  up: 'M7 11v9H4v-9h3ZM7 11l4-8c1.7 0 2.7 1.2 2.4 2.8L12.8 9H18a2 2 0 0 1 2 2.4l-1.3 7A2 2 0 0 1 16.7 20H7', warn: 'M12 4 2.5 20h19L12 4ZM12 10v5M12 17.4v.2', card: 'M3 6h18v12H3V6ZM3 10h18M6.5 14.5h4', check: 'M5 12.5l4.5 4.5L19 7.5', out: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9', copy: 'M9 9h10v11H9V9ZM5 15V4h10', x: 'M6 6l12 12M18 6L6 18', feed: 'M3 12h4l3-8 4 16 3-8h4', dn: 'M12 4v15M6 13l6 6 6-6', ua: 'M12 20V5M6 11l6-6 6 6', win: 'M3 5h18v12H3V5ZM8 21h8M12 17v4', store: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5', plus: 'M12 5v14M5 12h14'
};
function ic(n, c) { return s('svg', { viewBox: '0 0 24 24', class: 'ic' + (c ? ' ' + c : ''), 'aria-hidden': 'true' }, s('path', { d: IC[n] })); }
function hm(ts) { var d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function ago(ts) {
  if (!ts) return 'ποτέ'; var m = Math.floor((E.now() - ts) / 60000), dd = E.day(E.now()) - E.day(ts);
  if (m < 1) return 'μόλις τώρα'; if (m < 60) return m === 1 ? 'πριν 1 λεπτό' : 'πριν ' + m + ' λεπτά'; if (dd === 0) { var hh = Math.floor(m / 60); return hh === 1 ? 'πριν 1 ώρα' : 'πριν ' + hh + ' ώρες'; }
  return (dd === 1 ? 'χθες' : E.fmtDay(E.day(ts), true)) + ' στις ' + hm(ts);
}
var saveT = 0;
function save(now) { clearTimeout(saveT); if (now) { B.saveState(st); return; } saveT = setTimeout(function () { B.saveState(st); }, 700); }
var toastT = 0, toastN = h('div', { cls: 'toast', role: 'status', 'aria-live': 'polite' });
function toast(t, ms) { toastN.textContent = t; toastN.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastN.classList.remove('on'); }, ms || 2600); }
function errText(e) {
  e = String(e || '');
  if (/έλεγχο του server/.test(e)) return 'Περιμένω τον επόμενο έλεγχο του server.'; if (/δεν το αφήνει ο browser/.test(e)) return 'Δεν απάντησε.';
  if (/HTTP (?:40[13]|429|430|503)/.test(e)) return 'Ζητά επιβεβαίωση ότι είσαι άνθρωπος. Θα ξαναδοκιμάσω στον επόμενο έλεγχο.';
  if (/εγκαίρως|time/i.test(e)) return 'Δεν απάντησε εγκαίρως.'; if (/resolve|host|δίκτυο|network|connect|unreachable/i.test(e)) return 'Δεν υπήρχε σύνδεση.';
  return 'Δεν διαβάστηκε. (' + e + ')';
}

/* ================= κομμάτια που επαναλαμβάνονται ================= */
function photo(it, w, cls) {
  var u = E.pic(it, w), box = h('div', { cls: 'ph ' + (cls || '') });
  function none() { box.classList.add('none'); box.replaceChildren(ic('bat')); }
  if (!u) { none(); return box; }
  box.appendChild(h('img', { src: u, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', on: { error: none } })); return box;
}
function sticker(v) { if (!v.off) return null; return h('span', { cls: 'sticker' }, h('b', null, '−' + v.off + '%'), v.code ? ' ' + v.code : null); }
function pays(shop, rec, all) {
  var q = rec && rec.pay && rec.pay.length ? rec.pay : shop.pay || [], p = E.PAYORDER.filter(function (x) { return q.indexOf(x) >= 0; }); if (!all) p = p.filter(function (x) { return x !== 'googlepay' && x !== 'applepay' && x !== 'shoppay'; }).slice(0, 4);
  return p.length ? h('p', { cls: 'pays' }, p.map(function (x) { return h('span', null, E.PAYLABEL[x] || x); })) : null;
}
function isNew(it) { return it.first && E.now() - it.first < 7 * DAY; }
function shipLine(v) {
  if (v.noship) return ['bad', 'Δεν στέλνει ' + (S().zip ? 'στον Τ.Κ. ' + S().zip : 'στην Ελλάδα')]; if (v.min) return ['warn', 'Πουλά από ' + v.min + ' τεμάχια και πάνω'];
  if (v.state === 'page') return ['warn', 'Χωρίς κουπόνι και μεταφορικά, δεν ελέγχθηκε ακόμα']; if (v.ask) return ['warn', 'Χωρίς τα μεταφορικά, δεν τα γράφει'];
  if (v.state === 'est') return ['warn', 'Μόλις άλλαξε η τιμή, την ξαναελέγχω'];
  return v.ship ? ['', 'Μαζί με ' + E.eur(v.ship) + ' μεταφορικά'] : ['good', 'Δωρεάν μεταφορικά'];
}
function stale(v) { return v.at && E.now() - v.at > 40 * HOUR ? 'Τιμή από ' + E.fmtDay(E.day(v.at)) : null; }
/* Όσα φέρνει ο server γράφουν την ώρα τους αν πέρασαν πάνω από τρεις ώρες */
function when(x) { var v = x.v; return stale(v) || (B.web && x.it.stock && !E.canCheck(x.shop) && v.at && E.now() - v.at > 3 * HOUR ? 'Έλεγχος ' + ago(v.at) : null); }
function gauge(n) {
  /* Μπαταρία που γεμίζει όσο πιο χαμηλή είναι η σημερινή τιμή */
  var g = s('svg', { viewBox: '0 0 74 28', class: 'gauge g' + n, 'aria-hidden': 'true' }, s('rect', { x: 1.5, y: 1.5, width: 65, height: 25, rx: 6, class: 'shell' }), s('rect', { x: 69, y: 9, width: 4, height: 10, rx: 1.6, class: 'cap' }));
  for (var i = 0; i < 5; i++) g.appendChild(s('rect', { x: 5.5 + i * 11.6, y: 5.5, width: 9.6, height: 17, rx: 2.4, class: i < n ? 'on' : 'off' })); return g;
}
var LV = ['', 'Σήμερα είναι ακριβή σε σχέση με παλιότερα', 'Έχει υπάρξει αρκετά φθηνότερη', 'Στη μέση όσων έχουμε βρει', 'Κοντά στη χαμηλότερη που έχουμε βρει', 'Στη χαμηλότερη τιμή που έχουμε βρει'];
function sw(on, label, fn) { return h('button', { cls: 'sw', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label, click: function (e) { e.stopPropagation(); var n = this.getAttribute('aria-checked') !== 'true'; this.setAttribute('aria-checked', n ? 'true' : 'false'); fn(n); } }); }

/* ================= σκελετός ================= */
var scr = {}, app = document.getElementById('app'), nav, side = h('aside', { cls: 'side', 'aria-label': 'Ροή αλλαγών' }), det = h('section', { cls: 'detail', 'aria-label': 'Λεπτομέρειες μπαταρίας', hidden: true }), sheet = h('div', { cls: 'sheetwrap', hidden: true });
var TABS = [['list', 'bat', 'Μπαταρίες'], ['feed', 'feed', 'Ροή'], ['watch', 'bell', 'Παρακολουθώ'], ['codes', 'ticket', 'Κουπόνια'], ['set', 'gear', 'Ρυθμίσεις']];
function shell() {
  TABS.forEach(function (t) { scr[t[0]] = h('main', { cls: 'scr s-' + t[0], hidden: t[0] !== 'list' }); app.appendChild(scr[t[0]]); });
  nav = h('nav', { cls: 'nav', 'aria-label': 'Κύριο μενού' }, TABS.map(function (t) { return h('button', { 'data-t': t[0], click: function () { tab(t[0]); } }, ic(t[1]), h('span', null, t[2])); }));
  app.appendChild(nav); app.appendChild(side); app.appendChild(det); app.appendChild(sheet); app.appendChild(toastN);
}
function tab(t) {
  if (t === 'feed' && wide()) t = 'list';
  if (ui.id && !wide()) closeDetail(); if (t === ui.tab && t === 'list') scr.list.scrollTo({ top: 0, behavior: 'smooth' });
  ui.tab = t; for (var k in scr) scr[k].hidden = k !== t; draw();
}
function marks() {
  nav.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-t') === ui.tab; if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}
function draw() { marks(); if (ui.tab === 'list') list(); else if (ui.tab === 'feed') feed(scr.feed); else if (ui.tab === 'watch') watch(); else if (ui.tab === 'codes') codes(); else sets(); if (wide() && !ui.id) feed(side); }
var drawT = 0, down = false;
/* Ανανεώνει ό,τι φαίνεται, αλλά ποτέ την ώρα που το δάχτυλο είναι στην οθόνη: αλλιώς χάνεται το πάτημα */
function soon(ms) { if (drawT) return; drawT = setTimeout(function () { drawT = 0; if (down) { soon(120); return; } if (ui.tab !== 'set') draw(); else { setsLive(); if (wide() && !ui.id) feed(side); } if (ui.id) detail(true); }, ms || 350); }
function calm() { drawT ? 0 : soon(10); }
document.addEventListener('pointerdown', function () { down = true; }, true);
['pointerup', 'pointercancel'].forEach(function (e) { document.addEventListener(e, function () { setTimeout(function () { down = false; }, 60); }, true); });

/* ================= λίστα ================= */
var L = null, rows = {};
var SORT = { total: 'Φθηνότερη τελική τιμή', kwh: 'Φθηνότερη ανά kWh', amps: 'Περισσότερα αμπέρ', off: 'Μεγαλύτερη έκπτωση' };
var BEST = { total: 'Η φθηνότερη στα # σήμερα', kwh: 'Η φθηνότερη ανά kWh στα # σήμερα', amps: 'Τα περισσότερα αμπέρ στα #', off: 'Η μεγαλύτερη έκπτωση στα # σήμερα' };
function catName(c) { return c === '30' ? '20 kWh και πάνω' : c + ' kWh'; }
function listShell() {
  L = {};
  L.loc = h('button', { cls: 'loc', click: locSheet }); L.ref = h('button', { cls: 'icb', 'aria-label': 'Έλεγχος τιμών τώρα', click: function () { refresh('manual'); } }, ic('refresh'));
  L.cats = h('div', { cls: 'cats', role: 'tablist', 'aria-label': 'Χωρητικότητα' }, E.CATS.map(function (c) { return h('button', { role: 'tab', 'data-c': c.id, click: function () { ui.cat = c.id; ui.brand = ''; scr.list.scrollTop = 0; list(); need(); } }, h('b', null, c.label), h('span', null, 'kWh')); }));
  L.bar = h('i', { cls: 'bar' }); L.stat = h('p', { cls: 'stat' }); L.news = h('div'); L.ask = h('div'); L.upd = h('div');
  L.sort = h('button', { cls: 'pick', click: sortSheet }); L.brand = h('button', { cls: 'pick', click: brandSheet });
  L.body = h('div', { cls: 'rows' }); L.foot = h('div', { cls: 'foot' });
  scr.list.replaceChildren(h('header', { cls: 'top' }, h('div', { cls: 'tr' }, h('h1', null, 'Μπαταρίες'), L.loc, L.ref), L.cats, h('div', { cls: 'track' }, L.bar)), L.stat, L.upd, L.ask, L.news, h('div', { cls: 'picks' }, L.sort, L.brand), L.body, L.foot);
}
function statText(n) {
  var set = S(), p = ui.prog, shops = E.shopList(st), okN = shops.filter(function (x) { return (st.shops[x.id] || {}).ok; }).length;
  if (p) return p.done < p.n ? 'Ελέγχω τιμές και κουπόνια, ' + p.done + ' από ' + p.n + ' καταστήματα' : 'Τελειώνω τον έλεγχο';
  if (ui.offline) return 'Δεν υπάρχει σύνδεση. Βλέπεις τις τιμές που ελέγχθηκαν ' + ago(st.lastRefresh || st.seed) + '.';
  if (!st.lastRefresh) return 'Τιμές από ' + ago(st.seed) + '. Δεν έχει γίνει ακόμα έλεγχος.';
  return (n === 1 ? '1 μπαταρία' : n + ' μπαταρίες') + ' από ' + okN + (okN === shops.length ? '' : ' στα ' + shops.length) + ' καταστήματα, έλεγχος ' + ago(Math.max(st.lastRefresh, st.lastLive || 0));
}
function sig(x, hero) { var v = x.v, r = st.shops[x.it.shop] || {}; return [hero, x.it.name, x.it.img, x.it.stock, v.total, v.page, v.off, v.code, v.state, v.ship, v.ask, v.noship, v.min, when(x), isNew(x.it), hot(x.it.id), x.shop.unv, S().sort, (r.pay || []).join(), st.watch[x.it.id] && st.watch[x.it.id].on, hero ? E.level(st, x.it, v) : ''].join('|'); }
function hot(id) { return ui.hot[id] && E.now() - ui.hot[id] < 9000 ? 1 : 0; }
function heat(ids) { ids.forEach(function (id) { ui.hot[id] = E.now(); }); if (ids.length) setTimeout(function () { soon(10); }, 9200); }
function price(v, cls) { return h('p', { cls: 'price ' + (cls || '') }, h('b', null, E.eur(v.total)), v.save >= 1 && v.state !== 'page' && !v.ship && !v.vat && !v.tax ? h('s', null, E.eur(v.page)) : null); }
function row(x, hero) {
  var it = x.it, v = x.v, sl = it.stock ? shipLine(v) : ['bad', 'Εξαντλημένη'], old = when(x), oc = stale(v) ? ' warn' : '', set = S(), a = E.amps(it), w = st.watch[it.id] && st.watch[it.id].on;
  var extra = set.sort === 'kwh' ? Math.round(v.perKwh) + ' € ανά kWh' : set.sort === 'amps' ? (a ? a + ' A' : 'Δεν γράφει αμπέρ') : null;
  if (hero) {
    var lv = E.level(st, it, v);
    return h('button', { cls: 'hero' + (hot(it.id) ? ' hot' : ''), 'data-id': it.id, click: function () { openDetail(it.id); } }, h('span', { cls: 'hp' }, photo(it, 800), sticker(v), isNew(it) ? h('span', { cls: 'nw' }, 'Νέα') : null),
      h('span', { cls: 'hb' }, h('h2', null, it.name), h('p', { cls: 'shop' }, x.shop.name, w ? ic('bell', 'mini') : null), price(v, 'big'), h('p', { cls: 'ship ' + sl[0] }, sl[1] + (extra ? ', ' + extra : '')), old ? h('p', { cls: 'ship' + oc }, old) : null,
        h('p', { cls: 'best' }, BEST[set.sort].replace('#', catName(ui.cat))), lv ? h('p', { cls: 'lv' }, gauge(lv), h('span', null, LV[lv])) : null, pays(x.shop, st.shops[x.shop.id])));
  }
  return h('button', { cls: 'row' + (it.stock && !v.noship ? '' : ' dim') + (hot(it.id) ? ' hot' : ''), 'data-id': it.id, click: function () { openDetail(it.id); } }, h('span', { cls: 'rp' }, photo(it, 300), sticker(v), isNew(it) ? h('span', { cls: 'nw' }, 'Νέα') : null),
    h('span', { cls: 'rb' }, h('h3', null, it.name), h('p', { cls: 'shop' }, x.shop.name, w ? ic('bell', 'mini') : null), price(v), h('p', { cls: 'ship ' + sl[0] }, sl[1]), extra ? h('p', { cls: 'ship' }, extra) : null, old ? h('p', { cls: 'ship' + oc }, old) : null, pays(x.shop, st.shops[x.shop.id])));
}
function heroOk(x) { return x && !x.shop.unv && x.it.stock && !x.v.noship && !x.v.min && !x.v.ask && x.v.state === 'cart'; }
function list() {
  if (!L) listShell(); var set = S(), p = ui.prog;
  L.loc.replaceChildren(ic('pin'), h('span', null, set.zip ? E.place(set) : 'Βάλε Τ.Κ.')); L.ref.classList.toggle('spin', !!p); L.ref.disabled = !!p;
  L.cats.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-c') === ui.cat ? 'true' : 'false'); });
  L.bar.style.width = p ? Math.max(4, Math.round(p.done / p.n * 100)) + '%' : '0'; L.bar.parentNode.classList.toggle('on', !!p);
  newsStrip(); askStrip(); updStrip();
  var all = E.visible(st, ui.cat, { sort: set.sort, sold: !set.stockOnly, old: ui.offline || navigator.onLine === false }), v = ui.brand ? all.filter(function (x) { return x.it.brand === ui.brand; }) : all, out = [], keep = {}, lab = {}, heroId = !ui.brand && heroOk(v[0]) ? v[0].it.id : null;
  L.stat.textContent = statText(v.length);
  L.sort.replaceChildren(h('span', null, SORT[set.sort]), ic('down')); L.brand.replaceChildren(h('span', null, ui.brand || 'Όλες οι μάρκες'), ic('down')); L.brand.classList.toggle('set', !!ui.brand);
  v.forEach(function (x) {
    var g = x.shop.unv ? 'Νέα καταστήματα που δεν έχουμε ελέγξει' : !x.it.stock ? 'Εξαντλημένες' : x.v.noship ? 'Δεν στέλνουν στον Τ.Κ. σου' : x.v.min ? 'Μόνο σε μεγαλύτερη ποσότητα' : null; if (g && !lab[g]) { lab[g] = 1; out.push(h('h4', { cls: 'grp' + (x.shop.unv ? ' unvg' : '') }, g)); }
    var hero = x.it.id === heroId, k = x.it.id, sg = sig(x, hero), r = rows[k]; if (!r || r.sg !== sg) r = { sg: sg, n: row(x, hero) }; keep[k] = r; if (k === ui.id) r.n.setAttribute('aria-current', 'true'); else r.n.removeAttribute('aria-current'); out.push(r.n);
  });
  rows = keep; if (!v.length) out.push(h('div', { cls: 'empty' }, ic('bat'), h('p', null, p ? 'Διαβάζω τα καταστήματα…' : ui.brand ? 'Η μάρκα ' + ui.brand + ' δεν έχει διαθέσιμη μπαταρία σε αυτή την κατηγορία.' : 'Δεν υπάρχει διαθέσιμη μπαταρία σε αυτή την κατηγορία τώρα.')));
  L.body.replaceChildren.apply(L.body, out);
  L.foot.replaceChildren(h('p', null, 'Οι τιμές βγαίνουν από το ίδιο το καλάθι κάθε καταστήματος, με το καλύτερο κουπόνι που πιάνει σήμερα.' + (B.web ? ' Η σελίδα δεν πουλάει τίποτα και δεν παίρνει προμήθεια. Πριν πληρώσεις, κοίτα την τελική τιμή στο καλάθι του καταστήματος.' : '')), h('button', { cls: 'link', click: function () { tab('set'); setTimeout(function () { var n = document.getElementById('shops'); if (n) n.scrollIntoView(); }, 60); } }, 'Δες ποια καταστήματα διαβάζω'));
}
function newsStrip() {
  var n = ui.news; if (!n || !(n.drops.length + n.added.length + n.joined.length)) { L.news.replaceChildren(); return; }
  var t = []; if (n.drops.length) t.push(n.drops.length === 1 ? '1 έγινε φθηνότερη' : n.drops.length + ' έγιναν φθηνότερες'); if (n.added.length) t.push(n.added.length === 1 ? '1 νέα' : n.added.length + ' νέες'); if (n.joined.length) t.push(n.joined.length === 1 ? '1 νέο κατάστημα' : n.joined.length + ' νέα καταστήματα');
  L.news.replaceChildren(h('button', { cls: 'news', click: newsSheet }, h('span', null, 'Από την τελευταία φορά: ' + t.join(', ')), h('em', null, 'Δες τες')));
}
/* Νέα έκδοση της εφαρμογής: έτοιμη να ανοίξει, ή μόλις άνοιξε */
function updStrip() {
  var u = ui.upd, b = null;
  if (u && u.ready) b = h('button', { cls: 'news upd', click: function () { save(true); B.reload(); } }, h('span', null, 'Κατέβηκε νέα έκδοση της εφαρμογής'), h('em', null, 'Άνοιξέ τη'));
  else if (ui.fresh && ui.fresh.length) b = h('button', { cls: 'news upd', click: function () { var f = ui.fresh; ui.fresh = null; list(); changesSheet(f); } }, h('span', null, 'Η εφαρμογή ενημερώθηκε'), h('em', null, 'Τι άλλαξε'));
  L.upd.replaceChildren.apply(L.upd, b ? [b] : []);
}
function changeList(a) { return h('ul', { cls: 'chg' }, a.map(function (c) { return h('li', null, c.t, h('small', null, E.fmtDay(Math.floor(Date.parse(c.d) / DAY)))); })); }
function changesSheet(a) { openSheet('Τι άλλαξε στην εφαρμογή', [changeList(a)]); }
function checkUpd(manual) {
  if (ui.updBusy) return; ui.updBusy = 1; ui.updAt = E.now(); if (manual) setsUpd();
  B.update().then(function (r) {
    ui.updBusy = 0; ui.updErr = null; if (!r.same) ui.upd = r; if (r.ready && B.web && (manual || document.hidden || !ui.id && sheet.hidden && ui.tab === 'list' && E.now() - ui.touch > 60000)) { save(true); B.reload(); return; }
    if (manual) toast(r.same ? 'Έχεις την τελευταία έκδοση.' : r.apk ? 'Αυτή η ενημέρωση θέλει νέο APK.' : 'Κατέβηκε. Πάτα «Άνοιξέ τη».', 3600); setsUpd(); calm();
  }).catch(function (e) { ui.updBusy = 0; ui.updErr = 1; if (manual) toast('Δεν βρήκα το αρχείο ενημερώσεων. Θα ξαναδοκιμάσω μόνο μου.', 3600); setsUpd(); });
}
/* Πρώτη φορά: τι είναι η σελίδα και πού θα έρθει η μπαταρία */
function hello() {
  var z = h('input', { id: 'hi-z', inputmode: 'numeric', autocomplete: 'postal-code', maxlength: 6, placeholder: 'Ο Τ.Κ. σου', 'aria-label': 'Ο Τ.Κ. σου' });
  return h('form', { cls: 'ask hi', on: { submit: function (e) { e.preventDefault(); if (setPlace('GR', z.value)) z.blur(); } } }, h('h2', null, 'Τελικές τιμές για μπαταρίες 48 V'), h('p', { cls: 'txt' }, 'Από ' + window.SHOPS.length + ' καταστήματα με αποθήκη στην Ευρώπη, με το κουπόνι και τα μεταφορικά μέσα.'),
    h('div', null, z, h('button', { cls: 'btn small', type: 'submit' }, 'Αποθήκευση')), h('p', { cls: 'fine' }, 'Τον στέλνω μόνο στα καταστήματα και στο Shopify, για τα μεταφορικά. ', h('button', { cls: 'link', type: 'button', click: locSheet }, 'Είμαι εκτός Ελλάδας')));
}
function askStrip() {
  if (!S().zip) { if (!L.ask.querySelector('.hi')) L.ask.replaceChildren(hello()); return; }
  if (boot.fresh || !S().notify || st.askedNotif || B.canNotif() !== false || !st.lastRefresh) { L.ask.replaceChildren(); return; }
  L.ask.replaceChildren(h('div', { cls: 'ask' }, h('p', null, 'Να σου στέλνω ειδοποίηση όταν πέφτει η τιμή ή βγαίνει νέα μπαταρία;'), h('div', null, h('button', { cls: 'btn small', click: function () { st.askedNotif = 1; save(); B.askNotif(); list(); } }, 'Ναι, στείλε μου'), h('button', { cls: 'btn small ghost', click: function () { st.askedNotif = 1; save(); list(); } }, 'Όχι τώρα'))));
}

/* ================= ροή ================= */
var FF = [['all', 'Όλα'], ['price', 'Τιμές'], ['new', 'Νέα'], ['code', 'Κουπόνια']], FG = { many: 'new', drop: 'price', rise: 'price', sold: 'new', back: 'new', new: 'new', shop: 'new', found: 'new', code: 'code', codeoff: 'code' };
function codeTitle(x) { return x === 'Έκπτωση στο καλάθι' ? x : /^[A-Za-z0-9_\-]{3,20}$/.test(x) ? 'Κουπόνι ' + x : 'Έκπτωση «' + x + '»'; }
function feedRow(e) {
  var it = st.items[e.id], sh = it ? E.shopById(st, it.shop) : E.shopById(st, e.id); if (!sh || S().off[sh.id] || (sh.unv && !S().unv)) return null; var t = it ? it.name : sh.name, d = '', am = null, c = '', i = 'bat', go = it ? function () { openDetail(it.id); } : function () { tab('list'); };
  if (e.k === 'drop') { d = 'Έπεσε από ' + E.eur(e.a) + ' σε ' + E.eur(e.b); am = '−' + E.eur(e.a - e.b, 0); c = 'good'; i = 'dn'; }
  else if (e.k === 'rise') { d = 'Ανέβηκε από ' + E.eur(e.a) + ' σε ' + E.eur(e.b); am = '+' + E.eur(e.b - e.a, 0); c = 'warn'; i = 'ua'; }
  else if (e.k === 'new') { d = e.x ? 'Νέα μάρκα: ' + e.x : 'Νέα μπαταρία'; am = E.eur(e.b, 0); i = 'plus'; }
  else if (e.k === 'sold') { d = 'Εξαντλήθηκε'; c = 'bad'; i = 'x'; }
  else if (e.k === 'back') { d = 'Ξανά διαθέσιμη'; am = E.eur(e.b, 0); c = 'good'; i = 'check'; }
  else if (e.k === 'code') { t = codeTitle(e.x); d = 'Πιάνει τώρα'; am = e.b ? '−' + String(e.b).replace('.', ',') + '%' : null; c = 'good'; i = 'ticket'; go = function () { tab('codes'); }; }
  else if (e.k === 'codeoff') { t = codeTitle(e.x); d = 'Δεν πιάνει πια'; c = 'warn'; i = 'ticket'; go = function () { tab('codes'); }; }
  else if (e.k === 'shop') { d = 'Νέο κατάστημα, στέλνει στον Τ.Κ. σου'; i = 'store'; c = 'good'; }
  else if (e.k === 'many') { t = e.b + ' νέα καταστήματα'; d = e.x; i = 'store'; go = function () { tab('list'); setTimeout(function () { var q = scr.list.querySelector('.grp.unvg'); if (q) q.scrollIntoView({ block: 'start' }); }, 60); }; }
  else if (e.k === 'found') { d = 'Βρέθηκε νέο κατάστημα, δεν το έχουμε ελέγξει ακόμα'; i = 'store'; }
  return h('button', { cls: 'fe' + (E.now() - e.t < 9000 ? ' hot' : ''), click: go }, h('time', null, hm(e.t)), h('span', { cls: 'fp' }, it ? photo(it, 160) : null, h('i', { cls: 'fi ' + c }, ic(i))), h('span', { cls: 'fb' }, h('b', null, t), h('small', null, it || e.k === 'code' || e.k === 'codeoff' ? sh.name : e.k === 'many' ? 'Δεν τα έχουμε ελέγξει ακόμα' : null), h('span', { cls: c }, d)), am ? h('strong', { cls: c }, am) : null);
}
function liveLine() {
  var p = ui.prog, last = Math.max(st.lastRefresh || 0, st.lastLive || 0); if (p) return 'Ελέγχω τώρα, ' + p.done + ' από ' + p.n + ' καταστήματα'; if (ui.offline || navigator.onLine === false) return 'Χωρίς σύνδεση. Τελευταίος έλεγχος ' + ago(last || st.seed) + '.';
  return last ? 'Ζωντανά, έλεγχος ' + ago(last) : 'Ξεκινά ο πρώτος έλεγχος';
}
function feed(box) {
  var y = box.scrollTop, out = [], day = null, n = 0, today = E.day(E.now()), had = box.rows || {}, keep = {};
  /* Πολλά νέα καταστήματα την ίδια ώρα γράφονται μαζί, σε μία γραμμή */
  var many = {}; (st.log || []).forEach(function (e) { if (e.k !== 'found' || !S().unv || !E.shopById(st, e.id)) return; var g = Math.floor(e.t / HOUR / 3); (many[g] = many[g] || []).push(e); });
  (st.log || []).forEach(function (e) {
    var g = e.k === 'found' && many[Math.floor(e.t / HOUR / 3)]; if (g && g.length > 2) { if (g[0] !== e) return; e = { k: 'many', t: e.t, id: e.id, x: g.map(function (q) { return E.shopById(st, q.id).name; }).join(', '), b: g.length }; }
    if (n >= 120 || (ui.ff !== 'all' && FG[e.k] !== ui.ff)) return; var i0 = st.items[e.id], key = [e.t, e.k, e.id, e.x].join('|'), sg = [i0 && i0.name, i0 && i0.img, e.a, e.b, E.now() - e.t < 9000, S().off[i0 ? i0.shop : e.id]].join('|'), c = had[key], r = c && c.sg === sg ? c.n : feedRow(e); if (!r) return; keep[key] = { sg: sg, n: r }; n++; var dd = E.day(e.t);
    if (dd !== day) { day = dd; out.push(h('h4', { cls: 'grp' }, dd === today ? 'Σήμερα' : dd === today - 1 ? 'Χθες' : E.fmtDay(dd))); } out.push(r);
  });
  box.rows = keep; fill(box, h('header', { cls: 'top plain' }, h('h1', null, 'Ροή'), h('p', { cls: 'live' + (ui.prog ? ' busy' : ui.offline ? ' off' : '') }, h('i'), liveLine()), h('div', { cls: 'seg' }, FF.map(function (f) { return h('button', { 'aria-pressed': ui.ff === f[0] ? 'true' : 'false', click: function () { ui.ff = f[0]; box.scrollTop = 0; feed(box); } }, f[1]); }))),
    out.length ? h('div', { cls: 'feed' }, out) : h('div', { cls: 'empty' }, ic('feed'), h('p', null, ui.ff === 'all' ? 'Μόλις αλλάξει κάτι, γράφεται εδώ με την ώρα του: πτώση τιμής, νέο κουπόνι, νέα μπαταρία, νέο κατάστημα.' : 'Τίποτα τέτοιο ακόμα.')));
  box.scrollTop = y;
}
/* Την πρώτη φορά η ροή ξεκινά με τα κουπόνια που ξέρουμε ότι τρέχουν */
function firstLog(all) {
  if (!all && st.log && st.log.length) return; Object.keys(st.shops).forEach(function (id) { var c = st.shops[id].codes || {}; Object.keys(c).forEach(function (k) { if (c[k].st === 'ok' || c[k].st === 'auto') E.note(st, { k: 'code', id: id, x: k, b: c[k].pct, t: c[k].first || c[k].at || st.seed }); }); });
  st.log = (st.log || []).sort(function (a, b) { return b.t - a.t; });
}

/* ================= φύλλα επιλογών ================= */
function openSheet(title, body) { sheet.replaceChildren(h('div', { cls: 'veil', click: closeSheet }), h('div', { cls: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('div', { cls: 'sht' }, h('h2', null, title), h('button', { cls: 'icb', 'aria-label': 'Κλείσιμο', click: closeSheet }, ic('x'))), h('div', { cls: 'shb' }, body))); sheet.hidden = false; }
function closeSheet() { sheet.hidden = true; sheet.replaceChildren(); }
function option(label, sub, on, fn) { return h('button', { cls: 'opt', 'aria-pressed': on ? 'true' : 'false', click: function () { closeSheet(); fn(); } }, h('span', null, h('b', null, label), sub ? h('small', null, sub) : null), on ? ic('check') : null); }
function sortSheet() { openSheet('Σειρά', Object.keys(SORT).map(function (k) { return option(SORT[k], { total: 'Με κουπόνι και μεταφορικά', kwh: 'Χρήσιμο όταν διαφέρει η χωρητικότητα', amps: S().inv ? 'Το inverter σου των ' + String(S().inv).replace('.', ',') + ' kW τραβά ως ' + E.need(S()) + ' A' : 'Όσα αντέχει να δίνει συνέχεια το BMS', off: 'Σε σχέση με την τιμή στη σελίδα' }[k], S().sort === k, function () { put('sort', k); scr.list.scrollTop = 0; list(); }); })); }
function brandSheet() {
  var c = {}; E.visible(st, ui.cat, { sold: !S().stockOnly }).forEach(function (x) { c[x.it.brand] = (c[x.it.brand] || 0) + 1; }); function go(b) { return function () { ui.brand = b; scr.list.scrollTop = 0; list(); }; }
  openSheet('Μάρκα', [option('Όλες οι μάρκες', null, !ui.brand, go(''))].concat(Object.keys(c).sort(function (a, b) { return a.localeCompare(b, 'el'); }).map(function (b) { return option(b, c[b] === 1 ? '1 μπαταρία' : c[b] + ' μπαταρίες', ui.brand === b, go(b)); })));
}
function newsSheet() {
  var n = ui.news, b = []; n.joined.forEach(function (id) { var sh = E.shopById(st, id); if (sh) b.push(h('p', { cls: 'txt' }, 'Νέο κατάστημα: ' + sh.name + '.')); });
  function one(id, t) { var it = st.items[id]; if (it) b.push(option(it.name, t(E.view(st, it, E.shopById(st, it.shop))), false, function () { openDetail(id); })); }
  n.drops.slice().sort(function (a, c) { return (c.from - c.to) - (a.from - a.to); }).forEach(function (d) { one(d.id, function () { return 'Από ' + E.eur(d.from) + ' σε ' + E.eur(d.to); }); }); n.added.forEach(function (id) { one(id, function (v) { return 'Νέα, ' + E.eur(v.total); }); });
  openSheet('Από την τελευταία φορά', b);
}
function setPlace(c, z) {
  z = String(z).replace(/\s/g, ''); if (!z) { toast('Γράψε τον Τ.Κ. σου.'); return false; } if (c === 'GR' && !E.area(z)) { toast(/^\d{5}$/.test(z) ? 'Δεν υπάρχει ελληνικός Τ.Κ. ' + z + '.' : 'Ο ελληνικός Τ.Κ. έχει 5 ψηφία.'); return false; }
  var a = E.locKey(S()); st.settings.country = c; st.settings.city = ''; st.settings.zip = z; save();
  if (E.locKey(S()) !== a) { toast('Ελέγχω ξανά όλα τα μεταφορικά για ' + E.place(S()) + '.'); refresh('manual', true); } else toast('Εντάξει, ' + E.place(S()) + '.'); draw(); return true;
}
function locForm(done) {
  var set = S(), c = h('select', { id: 'f-c' }, Object.keys(E.COUNTRY).map(function (k) { return h('option', { value: k, selected: k === set.country }, E.COUNTRY[k][1]); })), z = h('input', { id: 'f-z', value: set.zip, inputmode: 'numeric', autocomplete: 'postal-code', maxlength: 10, placeholder: 'π.χ. 10431' });
  return h('form', { cls: 'form', on: { submit: function (e) { e.preventDefault(); if (setPlace(c.value, z.value) && done) done(); } } }, h('label', { for: 'f-c' }, 'Χώρα'), c, h('label', { for: 'f-z' }, 'Ταχυδρομικός κώδικας'), z, h('button', { cls: 'btn', type: 'submit' }, 'Αποθήκευση'));
}
function invForm() {
  var set = S(), b = h('input', { id: 'f-ib', value: set.invb, autocomplete: 'off', maxlength: 24, placeholder: 'π.χ. Deye' }), k = h('input', { id: 'f-ik', value: set.inv ? String(set.inv).replace('.', ',') : '', inputmode: 'decimal', autocomplete: 'off', maxlength: 5, placeholder: 'π.χ. 8' });
  return h('form', { cls: 'form', on: { submit: function (e) { e.preventDefault(); var n = k.value.trim() ? parseFloat(k.value.replace(',', '.')) : 0; if (!(n >= 0 && n <= 100)) { toast('Γράψε την ισχύ σε kW, π.χ. 8.'); return; } st.settings.inv = Math.round(n * 10) / 10; st.settings.invb = b.value.trim(); save(); toast(n ? 'Εντάξει. Στα ' + String(st.settings.inv).replace('.', ',') + ' kW τραβά ως ' + E.need(S()) + ' A.' : 'Εντάξει.'); } } },
    h('label', { for: 'f-ib' }, 'Μάρκα'), b, h('label', { for: 'f-ik' }, 'Ισχύς σε kW'), k, h('button', { cls: 'btn', type: 'submit' }, 'Αποθήκευση'));
}
function locSheet() { openSheet('Πού θα έρθει η μπαταρία', [h('p', { cls: 'txt' }, 'Τα μεταφορικά και ο ΦΠΑ υπολογίζονται για αυτόν τον τόπο.'), locForm(closeSheet)]); }

/* ================= λεπτομέρειες ================= */
/* Στο web το «πίσω» του browser κλείνει τις λεπτομέρειες αντί να φεύγει από τη σελίδα */
function setUrl(id) { if (!B.web) return; try { if (history.state && history.state.d) history.replaceState({ d: id }, '', '#' + encodeURIComponent(id)); else history.pushState({ d: id }, '', '#' + encodeURIComponent(id)); } catch (e) { } }
function openDetail(id, pop) {
  if (!st.items[id]) return; if (!sheet.hidden) closeSheet(); if (!pop) setUrl(id); ui.id = id; ui.open = {}; ui.one = {}; det.hidden = false; det.replaceChildren(); detail(); det.querySelector('.dsc').scrollTop = 0; app.classList.add('indetail');
  var it = st.items[id], v = E.view(st, it, E.shopById(st, it.shop)); E.enrich(st, id).then(function (ok) { if (ok) { save(); soon(); } }).catch(function () { });
  if (it.stock && E.canCheck(E.shopById(st, it.shop)) && (v.state !== 'cart' || E.now() - v.at > 30 * 60000)) checkOne(id, true); if (wide() && ui.tab === 'list') list();
}
function closeDetail(pop) { if (B.web && pop !== true && history.state && history.state.d) { history.back(); return; } ui.id = null; det.hidden = true; det.replaceChildren(); app.classList.remove('indetail'); draw(); }
function checkOne(id, quiet) {
  if (ui.one.busy) return; var it = st.items[id], a = E.view(st, it, E.shopById(st, it.shop)).total; ui.one = { busy: 1 }; detail(true);
  E.refreshOne(st, id).then(function () { var b = E.view(st, it, E.shopById(st, it.shop)).total; ui.one = {}; if (!quiet || Math.abs(a - b) >= 1) toast(Math.abs(a - b) < 1 ? 'Η τιμή ισχύει: ' + E.eur(b) : 'Άλλαξε από ' + E.eur(a) + ' σε ' + E.eur(b), 3600); save(); calm(); }).catch(function (e) { ui.one = { err: String(e.message || e) }; if (!quiet) toast(it.stock ? errText(ui.one.err) : 'Εξαντλήθηκε.'); save(); calm(); });
}
function codeName(t) { return t === 'Έκπτωση στο καλάθι' ? 'Έκπτωση στο καλάθι' : 'Αυτόματη έκπτωση «' + t + '»'; }
function receipt(it, v, shop) {
  var set = S(), r = []; function ln(a, b, c) { r.push(h('div', { cls: 'ln ' + (c || '') }, h('span', null, a), h('b', null, b))); }
  ln('Τιμή στη σελίδα' + (v.vat || v.tax ? ' (χωρίς ΦΠΑ)' : ''), E.eur(v.page));
  v.ds.forEach(function (d) { ln(v.code === d.t ? 'Κουπόνι ' + d.t : codeName(d.t), '−' + E.eur(d.a), 'good'); });
  if (v.tax) ln('ΦΠΑ στο καλάθι', E.eur(v.tax)); if (v.fee) ln('Χρεώσεις καταστήματος', E.eur(v.fee));
  var pl = E.place(set); if (v.state === 'page') ln('Μεταφορικά για ' + pl, 'δεν ελέγχθηκαν', 'warn'); else if (v.noship) ln('Αποστολή για ' + pl, 'δεν στέλνει', 'bad'); else if (v.ask || v.min) ln('Μεταφορικά για ' + pl, 'δεν τα γράφει', 'warn'); else ln('Μεταφορικά για ' + pl, v.ship ? E.eur(v.ship) : 'δωρεάν', v.ship ? '' : 'good');
  if (v.vat) ln('ΦΠΑ ' + v.vatp + '%', E.eur(v.vat));
  r.push(h('div', { cls: 'ln sum' }, h('span', null, v.ask || v.min || v.state === 'page' ? 'Χωρίς τα μεταφορικά' : 'Πληρώνεις'), h('b', null, E.eur(v.total))));
  var c = v.cur, sym = { USD: '$', GBP: '£' }[c] || c;
  return h('div', { cls: 'receipt' }, r, c ? h('p', { cls: 'fine' }, 'Χρεώνει ' + E.eur(v.src).replace('€', sym) + '. Ισοτιμία: 1 € = ' + String((st.fx[c] || 0).toFixed(4)).replace('.', ',') + ' ' + sym + (st.fx.date ? ' (' + E.fmtDay(Math.floor(Date.parse(st.fx.date) / DAY), true) + ').' : '.')) : null);
}
function unvBox(shop) {
  if (!shop.unv) return null;
  return h('div', { cls: 'unv' }, h('b', null, 'Νέο κατάστημα, δεν το έχουμε ελέγξει'), h('p', null, 'Βρέθηκε αυτόματα' + (shop.found ? ' στις ' + E.fmtDay(E.day(shop.found), true) : '') + '. ' + (shop.born ? 'Η διεύθυνσή του υπάρχει από το ' + new Date(shop.born).getFullYear() + '. ' : 'Δεν βρήκα από πότε υπάρχει. ') + 'Αν αγοράσεις, πλήρωσε με κάρτα ή PayPal, ποτέ με κατάθεση.'),
    h('div', null, h('button', { cls: 'btn small', click: function () { E.trust(st, shop.id, true); save(true); toast('Το ' + shop.name + ' μπαίνει κανονικά στη σύγκριση.'); detail(true); if (wide()) list(); } }, 'Το εμπιστεύομαι'), h('button', { cls: 'btn small ghost', click: function () { E.trust(st, shop.id, false); save(true); toast('Το ' + shop.name + ' δεν θα ξαναεμφανιστεί.'); closeDetail(); } }, 'Κρύψε το')));
}
function sec(key, icon, title, sum, build) {
  var on = !!ui.open[key], body = h('div', { cls: 'sb', hidden: !on }); if (on) add(body, build());
  return h('section', { cls: 'sec' + (on ? ' on' : ''), 'data-k': key }, h('button', { cls: 'sh', 'aria-expanded': on ? 'true' : 'false', click: function () { ui.open[key] = !ui.open[key]; detail(true); if (ui.open[key] && key === 'hist') autoArchive(); } }, ic(icon), h('span', null, h('b', null, title), sum ? h('small', null, sum) : null), ic('down', 'chev')), body);
}
function ul(a, cls) { return h('ul', { cls: cls || '' }, a.map(function (t) { return h('li', null, t); })); }
function kv(k, val) { return val === null || val === undefined || val === '' ? null : h('div', { cls: 'kv' }, h('span', null, k), h('b', null, String(val))); }
function detail(keep) {
  var set = S(), it = st.items[ui.id]; if (!it) { closeDetail(); return; } if (keep && det.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return;
  var shop = E.shopById(st, it.shop) || { name: it.shop, pay: [] }, rec = st.shops[it.shop] || {}, v = E.view(st, it, shop), w = st.watch[it.id] || {}, sp = it.spec || {}, old = det.querySelector('.dsc'), top = keep && old ? old.scrollTop : 0, op = E.opinion(st, it), stt = E.stats(st, it, v), lv = E.level(st, it, v), a = E.amps(it), sl = shipLine(v), oldp = stale(v), cs = couponRows(shop, rec, v);
  var can = E.canCheck(shop), chk = !can ? h('div', { cls: 'chk' }, h('span', null, (it.stock ? 'Ελέγχθηκε στο καλάθι του καταστήματος ' + ago(v.at) + '. ' : 'Εξαντλημένη στο κατάστημα. ') + 'Αυτό το κατάστημα το ελέγχει ο server της εφαρμογής, όχι ο browser.' + (set.country === 'GR' && v.state !== 'page' && !v.ask && !v.noship && !v.pal ? ' Στη δοκιμή μας χρέωνε τα ίδια μεταφορικά σε όλη την Ελλάδα.' : '') + (shop.geo ? ' Στο δικό σου καλάθι μπορεί να διαφέρει ένα-δύο ευρώ.' : ''))) : ui.one.busy ? h('p', { cls: 'chk' }, ic('refresh', 'spin'), 'Βάζω την μπαταρία στο καλάθι και ελέγχω την τιμή…') : h('div', { cls: 'chk' }, h('span', null, !it.stock ? 'Εξαντλημένη στο κατάστημα.' : ui.one.err ? 'Δεν ελέγχθηκε τώρα. ' + errText(ui.one.err) : v.at ? 'Ελέγχθηκε στο καλάθι του καταστήματος ' + ago(v.at) + '.' : 'Δεν έχει ελεγχθεί ακόμα στο καλάθι.'), h('button', { cls: 'link', click: function () { checkOne(it.id); } }, 'Έλεγξέ την τώρα'));
  var same = E.sameModel(st, it);
  var body = h('div', { cls: 'dsc' },
    h('div', { cls: 'dph' }, photo(it, 900), sticker(v), isNew(it) ? h('span', { cls: 'nw' }, 'Νέα') : null),
    h('div', { cls: 'dh' }, h('h1', null, it.name), h('p', { cls: 'shop' }, shop.name + (shop.from ? ', στέλνει από ' + shop.from : '')), price(v, 'huge'), h('p', { cls: 'ship ' + (it.stock ? sl[0] : 'bad') }, it.stock ? sl[1] : 'Εξαντλημένη'), oldp ? h('p', { cls: 'ship warn' }, oldp) : null, lv ? h('p', { cls: 'lv' }, gauge(lv), h('span', null, LV[lv])) : null, pays(shop, rec)),
    unvBox(shop), receipt(it, v, shop), chk,
    same.length ? h('div', { cls: 'same' }, h('h2', null, 'Το ίδιο μοντέλο αλλού'), same.map(function (x) { return h('button', { click: function () { openDetail(x.it.id); } }, h('span', null, x.shop.name), h('b', null, E.eur(x.v.total) + (x.v.ask ? ' χωρίς μεταφορικά' : ''))); })) : null,
    h('div', { cls: 'secs' },
      sec('ship', 'truck', 'Μεταφορικά', v.noship ? 'Δεν στέλνει στον Τ.Κ. σου' : v.ask ? 'Δεν τα γράφει, ρώτα' : v.state === 'page' ? 'Δεν ελέγχθηκαν ακόμα' : v.ship ? E.eur(v.ship) : 'Δωρεάν', function () { return shipBody(it, v, shop); }),
      sec('spec', 'list', 'Χαρακτηριστικά', [E.fmtKwh(it.kwh), a ? a + ' A' : null, sp.kg ? sp.kg + ' κιλά' : null].filter(Boolean).join(', '), function () { return specBody(it, sp, shop, a); }),
      sec('hist', 'chart', 'Ιστορικό τιμής', stt && stt.good ? 'Χαμηλότερη ' + E.eur(stt.lo, 0) + ', ' + E.fmtDay(stt.loDay) : 'Ξεκινά ' + (stt ? E.fmtDay(stt.first) : 'σήμερα'), function () { return histBody(it, v, stt); }),
      sec('yes', 'up', 'Γιατί είναι καλή', op.yes.length ? op.yes.length + (op.yes.length === 1 ? ' λόγος' : ' λόγοι') : null, function () { return ul(op.yes, 'yes'); }),
      sec('no', 'warn', 'Γιατί όχι και τι να προσέξεις', op.no.length + (op.no.length === 1 ? ' σημείο' : ' σημεία'), function () { return ul(op.no, 'no'); }),
      sec('code', 'ticket', 'Κουπόνια', v.code ? 'Πιάνει το ' + v.code + ', −' + v.off + '%' : v.off ? 'Μπαίνει μόνη της έκπτωση ' + v.off + '%' : 'Κανένα δεν πιάνει σήμερα', function () { return [cs.length ? cs : h('p', { cls: 'txt' }, 'Δεν βρήκαμε κουπόνι σε αυτό το κατάστημα.'), shop.news ? h('p', { cls: 'txt' }, shop.news + ' Δεν το μετράμε στην τιμή.') : null]; }),
      sec('pay', 'card', 'Τρόποι πληρωμής', (rec.pay && rec.pay.length ? rec.pay : shop.pay || []).slice(0, 4).map(function (x) { return E.PAYLABEL[x]; }).join(', '), function () { return payBody(shop, rec); }),
      sec('watch', 'bell', 'Παρακολούθηση', w.on ? (w.target ? 'Στόχος ' + E.eur(w.target, 0) : 'Ενεργή, για κάθε πτώση') : 'Κλειστή', function () { return watchBody(it, v, w); })));
  var next = [h('header', { cls: 'dtop' }, h('button', { cls: 'icb', 'aria-label': 'Πίσω', click: closeDetail }, ic('back')), h('span', null, shop.name), h('button', { cls: 'icb watch' + (w.on ? ' on' : ''), 'aria-pressed': w.on ? 'true' : 'false', 'aria-label': 'Παρακολούθηση τιμής', click: function () { setWatch(it, v, !w.on); } }, ic('bell'))), body,
    h('div', { cls: 'act' }, v.code ? h('button', { cls: 'btn ghost', click: function () { B.copy(v.code); toast('Αντιγράφηκε το ' + v.code + '. Βάλ’ το στο ταμείο.'); } }, ic('copy'), v.code) : null, B.web ? h('a', { cls: 'btn', href: /^https:\/\//.test(it.url) ? it.url : 'https://' + shop.host + '/', target: '_blank', rel: 'noopener noreferrer', click: function () { B.count('to-' + (window.SHOPS.some(function (x) { return x.id === shop.id; }) ? shop.id : 'other')); } }, ic('out'), 'Άνοιγμα στο κατάστημα') : h('button', { cls: 'btn', click: function () { B.open(it.url); } }, ic('out'), 'Άνοιγμα στο κατάστημα'))];
  var html = next.map(function (n) { return n.outerHTML; }).join(''); if (keep && ui.html === html && det.firstChild) return;
  var od = keep && det.querySelector('.dph'), nd = next.map(function (x) { return x.querySelector && x.querySelector('.dph'); }).filter(Boolean)[0]; if (od && nd && od.outerHTML === nd.outerHTML) nd.replaceWith(od);
  ui.html = html; det.replaceChildren.apply(det, next); det.querySelector('.dsc').scrollTop = top;
}
function shipBody(it, v, shop) {
  var set = S(), o = [];
  if (v.noship) o.push(h('p', { cls: 'txt bad' }, 'Το καλάθι δεν δίνει αποστολή για ' + E.place(set) + '.')); else if (v.state === 'page') o.push(h('p', { cls: 'txt' }, 'Δεν έχουν ελεγχθεί ακόμα.'));
  else if (v.ask) o.push(h('p', { cls: 'txt warn' }, 'Το κατάστημα δεν γράφει πόσο κοστίζουν. Ζήτησε το ποσό πριν πληρώσεις.' + (v.shipName ? ' Στο καλάθι λέει: «' + v.shipName + '».' : '')));
  else o.push(kv(v.shipName || 'Αποστολή', v.ship ? E.eur(v.ship) : 'δωρεάν'));
  if (v.shipAll && v.shipAll.length > 1) v.shipAll.forEach(function (x) { if (x.n !== v.shipName) o.push(kv(x.n, E.eur(x.p))); });
  if (v.less) o.push(h('p', { cls: 'txt' }, 'Με παλέτα ίσως βγει φθηνότερα. Το ποσό αλλάζει με την περιοχή και φαίνεται στο καλάθι του καταστήματος.')); else if (v.pal) o.push(h('p', { cls: 'txt warn' }, 'Έρχεται με παλέτα και το ποσό αλλάζει με την περιοχή. Δες το δικό σου στο καλάθι του καταστήματος.'));
  if (shop.ship) o.push(h('p', { cls: 'txt' }, shop.ship)); o.push(kv('Στέλνει από', shop.from || 'δεν το γράφει'), kv('Επιστροφή', shop.returns ? shop.returns + ' ημέρες' : null)); return o;
}
function specBody(it, sp, shop, a) {
  var war = sp.war || shop.warranty, ports = [sp.can ? 'CAN' : null, sp.rs485 ? 'RS485' : null].filter(Boolean).join(', '), extra = [sp.bal ? 'ενεργός balancer' : null, sp.heat ? 'θέρμανση' : null, sp.fire ? 'πυροπροστασία' : null, sp.bt ? 'Bluetooth' : null, sp.wifi ? 'Wi-Fi' : null, sp.touch ? 'οθόνη αφής' : null, sp.wheels ? 'ρόδες' : null].filter(Boolean).join(', ');
  return [kv('Χωρητικότητα', E.fmtKwh(it.kwh) + (it.ah ? ' (' + it.ah + ' Ah)' : '')), kv('Τάση', '51,2 V'), kv('Ρεύμα εκφόρτισης', a ? a + ' A, περίπου ' + String(Math.round(a * 51.2 / 100) / 10).replace('.', ',') + ' kW' : null), kv('Ρεύμα φόρτισης', sp.chg ? sp.chg + ' A' : null), kv('BMS', [sp.bmsb, sp.bms ? sp.bms + ' A' : null].filter(Boolean).join(' ')), kv('Κελιά', sp.cells), kv('Κύκλοι ζωής', sp.cyc ? sp.cyc / 1000 + '.000' : null), kv('Βάρος', sp.kg ? sp.kg + ' κιλά' : it.gr ? 'περίπου ' + Math.round(it.gr / 1000) + ' κιλά' : null), kv('Διαστάσεις', sp.dim), kv('Προστασία', sp.ip), kv('Θύρες επικοινωνίας', ports), kv('Παράλληλα έως', sp.par ? sp.par + ' τεμάχια' : null), kv('Επιπλέον', extra), kv('Εγγύηση', war ? war + ' χρόνια' : null), it.variant ? kv('Επιλογή στο κατάστημα', it.variant) : null,
    it.alts && it.alts.length ? h('div', { cls: 'alts' }, h('p', { cls: 'txt' }, 'Άλλες επιλογές στην ίδια σελίδα (τιμή σελίδας):'), it.alts.map(function (x) { return kv(x.t, E.eur(x.p * E.rate(st, it.cur)) + (x.s ? '' : ', εξαντλημένη')); })) : null, it.packs && it.packs.length ? h('div', { cls: 'alts' }, h('p', { cls: 'txt' }, 'Σε πακέτο (τιμή σελίδας):'), it.packs.map(function (x) { return kv(x.q + ' τεμάχια', E.eur(x.p * E.rate(st, it.cur)) + ', η μία ' + E.eur(x.p * E.rate(st, it.cur) / x.q)); })) : null,
    h('p', { cls: 'fine' }, 'Τα στοιχεία διαβάζονται από την περιγραφή του καταστήματος. Ό,τι λείπει, δεν το γράφει.')];
}
var PAYT = { card: 'Μπορείς να ζητήσεις πίσω τα χρήματα από την τράπεζα αν δεν έρθει.', bank: 'Έμβασμα σε λογαριασμό. Δεν έχει προστασία αγοραστή, προτίμησε κάρτα ή PayPal αν δεν ξέρεις το κατάστημα.', klarna: 'Δόσεις ή πληρωμή αργότερα, αν σε εγκρίνει στο ταμείο.', paypal: 'Έχει προστασία αγοραστή.', cod: 'Πληρώνεις στον μεταφορέα.', googlepay: 'Με την κάρτα που έχεις στο κινητό.', applepay: 'Για συσκευές Apple.', shoppay: 'Αποθηκευμένη κάρτα του Shopify.' };
function payBody(shop, rec) { var p = rec.pay && rec.pay.length ? rec.pay : shop.pay || []; return [p.map(function (x) { return h('div', { cls: 'pm' }, h('b', null, E.PAYLABEL[x]), h('span', null, PAYT[x])); }), shop.payNote ? h('p', { cls: 'txt' }, shop.payNote) : null, h('p', { cls: 'fine' }, 'Ποιοι ισχύουν για Ελλάδα φαίνεται οριστικά στο ταμείο.')]; }
function setWatch(it, v, on) {
  if (on) { st.watch[it.id] = { on: 1, from: v.total, last: v.total, at: E.now() }; if (B.canNotif() === false) B.askNotif(); toast('Την παρακολουθώ. Θα σε ειδοποιήσω όταν πέσει.'); } else { delete st.watch[it.id]; toast('Σταμάτησα να την παρακολουθώ.'); } save(); detail(true);
}
function watchBody(it, v, w) {
  if (!w.on) return [h('p', { cls: 'txt' }, 'Θα την ελέγχω και με κλειστή την εφαρμογή και θα σου στέλνω ειδοποίηση όταν πέσει η τελική τιμή.'), h('button', { cls: 'btn', click: function () { setWatch(it, v, true); } }, 'Παρακολούθησέ την')];
  var base = Math.floor(v.total / 50) * 50, inp = h('input', { id: 'tg', inputmode: 'decimal', value: w.target ? String(w.target).replace('.', ',') : '', placeholder: 'π.χ. ' + base });
  function put2(x) { if (x === null || (x > 50 && x < 99999)) { if (x) w.target = x; else delete w.target; delete w.hit; st.watch[it.id] = w; save(); toast(x ? 'Στόχος: ' + E.eur(x, 0) : 'Χωρίς στόχο, σε ειδοποιώ για κάθε πτώση.'); inp.blur(); detail(true); } else toast('Γράψε ένα ποσό σε ευρώ.'); }
  return [h('p', { cls: 'txt' }, 'Ξεκίνησε ' + E.fmtDay(E.day(w.at || E.now())) + ' στα ' + E.eur(w.from) + '. Χωρίς στόχο σε ειδοποιώ για κάθε πτώση από ' + S().minDrop + ' € και πάνω.'), h('form', { cls: 'tg', on: { submit: function (e) { e.preventDefault(); put2(inp.value.trim() ? E.money(inp.value) : null); } } }, h('label', { for: 'tg' }, 'Ειδοποίηση όταν φτάσει'), h('div', null, inp, h('span', null, '€'), h('button', { cls: 'btn small', type: 'submit' }, 'Αποθήκευση'))),
    h('div', { cls: 'quick' }, [base, base - 50, base - 100].filter(function (x) { return x > 0 && x < v.total; }).map(function (x) { return h('button', { click: function () { put2(x); } }, E.eur(x, 0)); })), h('button', { cls: 'link', click: function () { setWatch(it, v, false); } }, 'Σταμάτα την παρακολούθηση')];
}

/* ================= ιστορικό ================= */
function autoArchive(force) {
  var id = ui.id, it = st.items[id], a = (st.arch || {})[id], shop = it && E.shopById(st, it.shop); if (!it || !shop || shop.type === 'magento' || ui.arch[id] && ui.arch[id].busy) return; if (!force && a && E.now() - a.at < 20 * DAY) return;
  ui.arch[id] = { busy: 1 }; detail(true); E.archive(st, it, { onStep: function (i, n) { ui.arch[id] = { busy: 1, i: i, n: n }; calm(); } }).then(function () { ui.arch[id] = {}; save(); calm(); }).catch(function () { ui.arch[id] = { err: 1 }; calm(); });
}
function histBody(it, v, stt) {
  var H = st.hist[it.id] || [], a = ui.arch[it.id] || {}, rec = (st.arch || {})[it.id], o = [], ar = H.filter(function (p) { return p[3]; }).length;
  if (stt && stt.good) o.push(h('p', { cls: 'txt' }, v.total <= stt.lo + 1 ? 'Σήμερα πληρώνεις λιγότερο από κάθε τιμή που βρήκαμε από ' + E.fmtDay(stt.first) + '.' : 'Η χαμηλότερη που βρήκαμε ήταν ' + E.eur(stt.lo) + ' στις ' + E.fmtDay(stt.loDay) + ', δηλαδή ' + E.eur(v.total - stt.lo) + ' κάτω από σήμερα.'));
  else if (stt && stt.arch) o.push(h('p', { cls: 'txt' }, 'Βρήκαμε λίγες παλιές τιμές. Κάθε έλεγχος προσθέτει τη σημερινή.'));
  else o.push(h('p', { cls: 'txt' }, 'Το ιστορικό αυτής της μπαταρίας μόλις ξεκίνησε. Κάθε έλεγχος προσθέτει τη σημερινή τιμή.'));
  if (it.cur === 'USD' && stt && stt.good && E.rate(st, 'USD') > E.rateAt(st, 'USD', stt.loDay) * 1.03) o.push(h('p', { cls: 'txt' }, 'Το κατάστημα χρεώνει σε δολάρια. Μέρος της διαφοράς είναι η ισοτιμία, γιατί από τότε το δολάριο ακρίβυνε.'));
  if (H.length) o.push(chart(it, H));
  if (it.note) o.push(h('p', { cls: 'txt' }, it.note));
  if ((E.shopById(st, it.shop) || {}).type === 'magento') o.push(h('p', { cls: 'fine' }, 'Για το NKON δεν υπάρχουν αξιόπιστες παλιές τιμές, γιατί το αρχείο του ίντερνετ κρατά και τιμές χωρίς ΦΠΑ. Το ιστορικό γράφεται από εδώ και πέρα.'));
  else if (a.busy) o.push(h('p', { cls: 'chk' }, ic('refresh', 'spin'), a.n ? 'Ψάχνω παλιές τιμές στο αρχείο του ίντερνετ, ' + a.i + ' από ' + a.n : 'Ψάχνω παλιές τιμές στο αρχείο του ίντερνετ…'));
  else { o.push(h('p', { cls: 'fine' }, ar ? 'Οι παλιές τιμές είναι από το Internet Archive: τιμές σελίδας, χωρίς κουπόνι. Όσες ήταν σε δολάρια έγιναν ευρώ με την ισοτιμία εκείνου του μήνα.' : a.err ? 'Το αρχείο του ίντερνετ δεν απάντησε. Δοκίμασε ξανά αργότερα.' : rec ? 'Δεν βρέθηκαν παλιές τιμές στο αρχείο του ίντερνετ για αυτή τη σελίδα.' : 'Δεν έχουμε ψάξει ακόμα για παλιές τιμές.')); o.push(h('button', { cls: 'link', click: function () { autoArchive(true); } }, 'Ψάξε για παλιότερες τιμές')); }
  if (H.length > 1) o.push(h('details', { cls: 'tbl' }, h('summary', null, 'Όλες οι τιμές σε πίνακα'), h('table', null, h('thead', null, h('tr', null, h('th', null, 'Ημέρα'), h('th', null, 'Στη σελίδα'), h('th', null, 'Τελική'))), h('tbody', null, H.slice().reverse().slice(0, 120).map(function (p) { return h('tr', null, h('td', null, E.fmtDay(p[0])), h('td', null, E.eur(p[1])), h('td', null, p[2] === null || p[2] === undefined ? 'από αρχείο' : E.eur(p[2]))); })))));
  return o;
}
function chart(it, H) {
  var W = Math.min(det.clientWidth || window.innerWidth, 620) - 40, Ht = 216, pl = 50, pr = 62, pt = 16, pb = 26, today = E.day(E.now());
  var pg = H.map(function (p) { return { d: p[0], y: p[1], a: !!p[3] }; }), fn = H.filter(function (p) { return p[2] !== null && p[2] !== undefined; }).map(function (p) { return { d: p[0], y: p[2] }; }), same = fn.length && fn.every(function (f) { var q = pg.filter(function (x) { return x.d === f.d; })[0]; return q && Math.abs(q.y - f.y) < 1; });
  var d0 = Math.min(H[0][0], today - 10), d1 = Math.max(H[H.length - 1][0], today), ys = pg.concat(fn).map(function (x) { return x.y; }), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys), pad = Math.max((hi - lo) * 0.14, hi * 0.02); lo -= pad; hi += pad;
  function X(d) { return pl + 8 + (d - d0) / Math.max(1, d1 - d0) * (W - pl - pr - 8); } function Y(y) { return pt + (hi - y) / (hi - lo) * (Ht - pt - pb); }
  var step = [10, 20, 25, 50, 100, 200, 250, 500, 1000].filter(function (x) { return (hi - lo) / x <= 4; })[0] || 2000, g = s('svg', { viewBox: '0 0 ' + W + ' ' + Ht, width: W, height: Ht, class: 'plot', role: 'img', 'aria-label': 'Γράφημα τιμής για ' + it.name + '. Οι τιμές υπάρχουν και σε πίνακα από κάτω.' });
  for (var t = Math.ceil(lo / step) * step; t <= hi; t += step) { g.appendChild(s('line', { x1: pl, x2: W - pr + 8, y1: Y(t), y2: Y(t), class: 'grid' })); g.appendChild(s('text', { x: pl - 7, y: Y(t) + 4, class: 'ax', 'text-anchor': 'end' }, E.eur(t, 0))); }
  var span = d1 - d0, nt = Math.max(2, Math.min(4, Math.floor((W - pr) / 88))); for (var i = 0; i < nt; i++) { var dd = Math.round(d0 + span * i / (nt - 1)); g.appendChild(s('text', { x: X(dd), y: Ht - 7, class: 'ax', 'text-anchor': i === 0 ? 'start' : i === nt - 1 ? 'end' : 'middle' }, span > 120 ? E.fmtDay(dd).replace(/^\d+ /, '') : E.fmtDay(dd, true))); }
  function line(a, c) { for (var k = 1; k < a.length; k++) g.appendChild(s('line', { x1: X(a[k - 1].d), y1: Y(a[k - 1].y), x2: X(a[k].d), y2: Y(a[k].y), class: 'ser ' + c + (a[k].a || a[k - 1].a ? ' gap' : '') })); }
  if (!same) { line(pg, 'c2'); } else line(pg.filter(function (x) { return x.a; }).concat(pg.filter(function (x) { return !x.a; }).slice(0, 1)), 'c2'); line(fn, 'c1');
  pg.forEach(function (x) { if (x.a || (!same && pg.length < 24)) g.appendChild(s('circle', { cx: X(x.d), cy: Y(x.y), r: 4.5, class: 'dot c2' })); }); fn.forEach(function (x, k) { if (fn.length < 24 || k === fn.length - 1) g.appendChild(s('circle', { cx: X(x.d), cy: Y(x.y), r: 4.5, class: 'dot c1' })); });
  var ef = fn[fn.length - 1], ep = pg[pg.length - 1]; if (ef) { var yf = Y(ef.y) + 4, yp = Y(ep.y) + 4, near = !same && Math.abs(yf - yp) < 15; if (near) { if (yf >= yp) { yf += (15 - (yf - yp)) / 2; yp = yf - 15; } else { yf -= (15 - (yp - yf)) / 2; yp = yf + 15; } } g.appendChild(s('text', { x: X(ef.d) + 9, y: yf, class: 'end' }, E.eur(ef.y, 0))); if (!same) g.appendChild(s('text', { x: X(ep.d) + 9, y: yp, class: 'end soft' }, E.eur(ep.y, 0))); }
  var cross = s('line', { y1: pt - 6, y2: Ht - pb + 2, class: 'cross', visibility: 'hidden' }), days = []; H.forEach(function (p) { days.push(p); }); g.appendChild(cross);
  var read = h('p', { cls: 'read', 'aria-live': 'polite' }), cur = days.length - 1;
  function say(k, on) { cur = k; var p = days[k]; fill(read, h('span', null, E.fmtDay(p[0])), p[2] !== null && p[2] !== undefined ? h('b', { cls: 'k1' }, E.eur(p[2])) : null, !same || p[3] ? h('b', { cls: 'k2' }, E.eur(p[1])) : null, p[3] ? h('span', null, 'από αρχείο') : null); if (on) { cross.setAttribute('x1', X(p[0])); cross.setAttribute('x2', X(p[0])); cross.setAttribute('visibility', 'visible'); } }
  function at(e) { var r = g.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, b = 0, bd = 1e9; days.forEach(function (p, k) { var q = Math.abs(X(p[0]) - x); if (q < bd) { bd = q; b = k; } }); say(b, true); } g.addEventListener('pointerdown', at); g.addEventListener('pointermove', at);
  say(cur, false); var box = h('div', { cls: 'chart', tabindex: 0, on: { keydown: function (e) { if (e.key === 'ArrowLeft' && cur > 0) say(cur - 1, true); else if (e.key === 'ArrowRight' && cur < days.length - 1) say(cur + 1, true); else return; e.preventDefault(); } } }, h('div', { cls: 'lgd' }, h('span', { cls: 'k1' }, 'Τελική, όσο πληρώνεις'), !same || pg.some(function (x) { return x.a; }) ? h('span', { cls: 'k2' }, 'Τιμή στη σελίδα') : null), read, g); return box;
}

/* ================= κουπόνια ================= */
function couponRows(shop, rec, v) {
  var c = rec.codes || {}; return Object.keys(c).filter(function (k) { return c[k].st || c[k].src === 'site'; }).sort(function (a, b) { var r = { ok: 0, auto: 1, no: 3 }; function q(x) { return r[c[x].st] === undefined ? 2 : r[c[x].st]; } return q(a) - q(b) || (c[b].pct || 0) - (c[a].pct || 0); }).slice(0, 8).map(function (k) {
    var x = c[k], isCode = x.src !== 'auto' && /^[A-Za-z0-9_\-]{3,20}$/.test(k), pct = x.pct ? String(x.pct).replace('.', ',') + '%' : null, on = x.st === 'ok' || x.st === 'auto';
    var t = x.st === 'ok' ? (v && v.code !== k ? 'Πιάνει, αλλά όχι σε αυτή την μπαταρία.' : 'Πιάνει. Το γράφεις στο ταμείο.') : x.st === 'auto' ? 'Μπαίνει μόνο του στο καλάθι.' : x.st === 'no' ? 'Δεν πιάνει, δοκιμάστηκε ' + ago(x.at) + '.' : 'Το είδαμε στη σελίδα, δεν δοκιμάστηκε ακόμα.';
    return h('div', { cls: 'cp' + (on ? ' on' : '') }, h('span', { cls: 'cpn' }, k), h('span', { cls: 'cpt' }, on && pct ? h('b', null, '−' + pct) : null, h('small', null, t)), on && isCode && x.st === 'ok' ? h('button', { cls: 'icb', 'aria-label': 'Αντιγραφή ' + k, click: function () { B.copy(k); toast('Αντιγράφηκε το ' + k + '.'); } }, ic('copy')) : null);
  });
}
function codes() {
  var set = S(), list = E.shopList(st).map(function (sh) { var r = st.shops[sh.id] || {}, c = r.codes || {}; return { sh: sh, r: r, on: Object.keys(c).filter(function (k) { return c[k].st === 'ok' || c[k].st === 'auto'; }).length, n: Object.keys(c).length }; }).filter(function (x) { return x.n || x.sh.news; }).sort(function (a, b) { return b.on - a.on || b.n - a.n; });
  fill(scr.codes, h('header', { cls: 'top plain' }, h('h1', null, 'Κουπόνια')), h('p', { cls: 'lead' }, 'Βάζω κάθε κωδικό που βρίσκω στο καλάθι κάθε μπαταρίας και κρατάω όποιον δίνει τη χαμηλότερη τιμή. Ό,τι βλέπεις εδώ ως ενεργό είναι ήδη μέσα στις τιμές.'),
    list.map(function (x) { return h('section', { cls: 'grpbox' }, h('h2', null, x.sh.name), couponRows(x.sh, x.r), x.sh.news ? h('p', { cls: 'txt' }, x.sh.news) : null); }), h('p', { cls: 'lead small' }, 'Στα υπόλοιπα καταστήματα δεν βρήκαμε κουπόνι.'));
}

/* ================= παρακολούθηση ================= */
function watch() {
  var ids = Object.keys(st.watch).filter(function (id) { return st.watch[id].on && st.items[id]; }), out = ids.map(function (id) {
    var it = st.items[id], sh = E.shopById(st, it.shop) || {}, v = E.view(st, it, sh), w = st.watch[id], d = w.from ? v.total - w.from : 0;
    return { d: d, n: h('button', { cls: 'row', click: function () { openDetail(id); } }, h('span', { cls: 'rp' }, photo(it, 300), sticker(v)), h('span', { cls: 'rb' }, h('h3', null, it.name), h('p', { cls: 'shop' }, sh.name), price(v), h('p', { cls: 'ship ' + (!it.stock ? 'bad' : d < -0.5 ? 'good' : d > 0.5 ? 'warn' : '') }, !it.stock ? 'Εξαντλημένη. Θα σου πω όταν ξαναβγεί.' : Math.abs(d) < 0.5 ? 'Ίδια τιμή από τότε που ξεκίνησες' : d < 0 ? 'Έπεσε ' + E.eur(-d) + ' από τότε που ξεκίνησες' : 'Ανέβηκε ' + E.eur(d) + ' από τότε που ξεκίνησες'), w.target ? h('p', { cls: 'ship' }, v.total <= w.target ? 'Έπιασε τον στόχο των ' + E.eur(w.target, 0) : 'Στόχος ' + E.eur(w.target, 0) + ', απέχει ' + E.eur(v.total - w.target)) : null)) };
  });
  fill(scr.watch, h('header', { cls: 'top plain' }, h('h1', null, 'Παρακολουθώ')), out.length ? h('div', { cls: 'rows' }, out.sort(function (a, b) { return a.d - b.d; }).map(function (x) { return x.n; })) : h('div', { cls: 'empty' }, ic('bell'), h('p', null, 'Άνοιξε μια μπαταρία και πάτα το καμπανάκι. Θα την ελέγχω κάθε μέρα και θα σε ειδοποιώ όταν πέσει η τιμή.'), h('button', { cls: 'btn', click: function () { tab('list'); } }, 'Δες τις μπαταρίες')));
}

/* ================= ρυθμίσεις ================= */
function seg(cur, opts, fn, label) { return h('div', { cls: 'seg', role: 'group', 'aria-label': label }, opts.map(function (o) { return h('button', { 'aria-pressed': o[0] === cur ? 'true' : 'false', click: function () { this.parentNode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); this.setAttribute('aria-pressed', 'true'); fn(o[0]); } }, o[1]); })); }
function line(t, sub, ctl) { return h('div', { cls: 'st' }, h('div', null, h('b', null, t), sub ? h('small', null, sub) : null), ctl); }
var shopBox = null;
function setsLive() { if (shopBox) shopBox.replaceChildren.apply(shopBox, shopRows()); }
function shopRows() {
  var set = S(), all = window.SHOPS.concat(window.CANDIDATES.filter(function (c) { return (st.shops[c.id] || {}).joined; }), (st.custom || []).filter(function (c) { return set.unv || !c.unv; }));
  return all.map(function (sh) {
    var r = st.shops[sh.id] || {}, n = Object.keys(st.items).filter(function (id) { var i = st.items[id]; return i.shop === sh.id && i.stock && !i.gone && (set.kits || !i.kit); }).length;
    var t = set.off[sh.id] ? 'Κλειστό από εσένα.' : (sh.unv ? 'Βρέθηκε αυτόματα, δεν το έχουμε ελέγξει. ' : '') + ( r.ok === false ? errText(r.err) + (r.at ? ' Τελευταία φορά ' + ago(r.at) + '.' : '') : (n === 1 ? '1 διαθέσιμη μπαταρία' : n + ' διαθέσιμες μπαταρίες') + (r.at ? ', διαβάστηκε ' + ago(r.at) + '.' : '.') + (r.cartErr ? ' Το καλάθι δεν απάντησε σε κάποιες.' : ''));
    return h('div', { cls: 'st' }, h('div', null, h('b', null, sh.name), h('small', { cls: r.ok === false && !set.off[sh.id] ? 'warn' : '' }, t), r.ok === false && !set.off[sh.id] ? h('button', { cls: 'link', click: function () { B.open('https://' + sh.host + '/'); } }, 'Άνοιξε το κατάστημα') : null, sh.user || sh.mine || sh.unv ? h('button', { cls: 'link', click: function () { Object.keys(st.items).forEach(function (id) { if (st.items[id].shop === sh.id) delete st.watch[id]; }); E.trust(st, sh.id, false); if (sh.user) delete st.hide[E.host2(sh.host)]; save(); setsLive(); } }, sh.unv ? 'Κρύψε το' : 'Αφαίρεση') : null, sh.unv ? h('button', { cls: 'link', click: function () { E.trust(st, sh.id, true); save(); setsLive(); } }, 'Το εμπιστεύομαι') : null), sw(!set.off[sh.id], sh.name, function (on) { var off = {}; for (var k in set.off) off[k] = set.off[k]; if (on) delete off[sh.id]; else off[sh.id] = 1; set.off = off; put('off', off); setsLive(); if (on) refresh('open'); }));
  });
}
var updBox = null;
function setsUpd() {
  if (!updBox) return; var u = ui.upd, d = APP.v ? new Date(APP.v * 60000) : null;
  fill(updBox, h('p', { cls: 'txt' }, (d ? 'Έκδοση από ' + E.fmtDay(E.day(+d)) + ', ' + hm(+d) + '. ' : '') + (ui.updBusy ? 'Ψάχνω για νεότερη…' : u && u.apk ? 'Υπάρχει μεγάλη ενημέρωση που θέλει νέο APK.' : u && u.ready ? 'Κατέβηκε νεότερη, ανοίγει στην επόμενη εκκίνηση.' : ui.updErr ? 'Δεν απάντησε η σελίδα των ενημερώσεων, θα ξαναδοκιμάσω μόνο μου.' : ui.updAt ? 'Είναι η τελευταία, έλεγχος ' + ago(ui.updAt) + '.' : 'Ελέγχεται σε κάθε άνοιγμα.')),
    h('button', { cls: 'link', click: function () { if (u && u.ready) { save(true); B.reload(); } else checkUpd(true); } }, u && u.ready ? 'Άνοιξέ τη τώρα' : 'Έλεγξε για ενημέρωση'), CH.length ? h('details', { cls: 'tbl' }, h('summary', null, 'Τι άλλαξε τελευταία'), changeList(CH.slice(0, 12))) : null);
}
function instBox() {
  if (!B.web) return null; var app = window.matchMedia('(display-mode: standalone)').matches; if (app) return null;
  var ph = !window.matchMedia('(hover:hover) and (pointer:fine)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return h('section', { cls: 'grpbox', id: 'inst' }, h('h2', null, ph ? 'Εικονίδιο στην οθόνη σου' : 'Εφαρμογή στα Windows'), h('p', { cls: 'txt' }, ph ? 'Ανοίγει σαν εφαρμογή, χωρίς εγκατάσταση από κατάστημα.' : 'Μπαίνει στην επιφάνεια εργασίας και ανοίγει σε δικό της παράθυρο, χωρίς browser γύρω της.'), B.prompt ? h('button', { cls: 'btn small', click: function () { B.install(); } }, ph ? 'Βάλ’ το' : 'Εγκατάσταση') : h('p', { cls: 'fine' }, ios ? 'Στο Safari: κουμπί κοινής χρήσης, «Προσθήκη στην οθόνη Αφετηρίας».' : ph ? 'Στον Chrome: μενού με τις τρεις τελείες, «Προσθήκη στην αρχική οθόνη».' : 'Σε Edge ή Chrome: μενού με τις τρεις τελείες, «Εφαρμογές» ή «Αποστολή και αποθήκευση», «Εγκατάσταση».'));
}
function sets() {
  var set = S(), inf = {}; try { inf = JSON.parse(B.info() || '{}'); } catch (e) { } shopBox = h('div', null, shopRows()); var y = scr.set.scrollTop;
  var addr = h('input', { id: 'f-s', placeholder: 'www.katastima.gr', autocapitalize: 'none', autocorrect: 'off', inputmode: 'url' }), addB = h('button', { cls: 'btn small', type: 'submit' }, 'Πρόσθεσε');
  var cand = window.CANDIDATES.filter(function (c) { return !(st.shops[c.id] || {}).joined; });
  fill(scr.set, h('header', { cls: 'top plain' }, h('h1', null, 'Ρυθμίσεις')),
    h('section', { cls: 'grpbox' }, h('h2', null, 'Εμφάνιση'), seg(set.theme, [['system', B.web ? 'Όπως η συσκευή' : 'Όπως το κινητό'], ['light', 'Φωτεινό'], ['dark', 'Σκούρο']], function (v) { put('theme', v); theme(); }, 'Θέμα')),
    h('section', { cls: 'grpbox' }, h('h2', null, 'Πού θα έρθει η μπαταρία'), locForm()),
    h('section', { cls: 'grpbox' }, h('h2', null, 'Το inverter σου'), h('p', { cls: 'txt' }, 'Για να σου λέω αν μια μπαταρία δίνει αρκετά αμπέρ. Αν δεν ξέρεις, άφησέ το κενό.'), invForm()),
    h('section', { cls: 'grpbox' }, h('h2', null, 'Τι σε ενδιαφέρει περισσότερο'), h('p', { cls: 'txt' }, 'Με αυτή την κατηγορία ανοίγει η εφαρμογή και αυτή ελέγχεται πρώτη.'), seg(set.cat, E.CATS.map(function (c) { return [c.id, c.label + ' kWh']; }), function (v) { put('cat', v); ui.cat = v; delete st.best; }, 'Κύρια κατηγορία'), line('Και εξαντλημένες', 'Να φαίνονται στο τέλος της λίστας', sw(!set.stockOnly, 'Και εξαντλημένες', function (v) { put('stockOnly', !v); })), line('Και κιτ για συναρμολόγηση', 'Κουτί και κελιά που τα δένεις μόνος σου', sw(set.kits, 'Και κιτ', function (v) { put('kits', v); if (v) refresh('open'); }))),
    h('section', { cls: 'grpbox' }, h('h2', null, 'Ειδοποιήσεις'), line('Ειδοποιήσεις', B.canNotif() === false ? (B.web ? 'Ο browser δεν τις έχει επιτρέψει ακόμα' : 'Το κινητό δεν τις έχει επιτρέψει ακόμα') : B.web ? 'Όσο η σελίδα είναι ανοιχτή, έστω και πίσω από άλλα' : 'Για όσες παρακολουθείς', sw(set.notify && B.canNotif() !== false, 'Ειδοποιήσεις', function (v) { put('notify', v); if (v && B.canNotif() === false) B.askNotif(); })), line('Νέα φθηνότερη', 'Όταν βγει φθηνότερη από όλες στην κατηγορία σου', sw(set.best, 'Νέα φθηνότερη', function (v) { put('best', v); })), line('Νέες μπαταρίες και καταστήματα', 'Μόνο στην κατηγορία σου', sw(set.fresh, 'Νέες μπαταρίες', function (v) { put('fresh', v); })), h('p', { cls: 'txt' }, 'Από πόση πτώση και πάνω:'), seg(String(set.minDrop), [['10', '10 €'], ['20', '20 €'], ['50', '50 €'], ['100', '100 €']], function (v) { put('minDrop', +v); }, 'Ελάχιστη πτώση'), h('button', { cls: 'link', click: function () { if (B.canNotif() === false) { B.askNotif(); return; } B.notify(JSON.stringify({ n: 'test', id: '', title: 'Δοκιμή', text: 'Έτσι θα έρχονται οι ειδοποιήσεις για τις μπαταρίες.' })); } }, 'Στείλε μου μια δοκιμαστική')),
    B.web ? null : h('section', { cls: 'grpbox' }, h('h2', null, 'Έλεγχος με κλειστή εφαρμογή'), seg(String(set.everyH), [['6', 'Κάθε 6 ώρες'], ['12', 'Κάθε 12 ώρες'], ['24', 'Μία τη μέρα']], function (v) { put('everyH', +v); B.schedule(+v); }, 'Συχνότητα'), h('p', { cls: 'txt' }, 'Κάθε φορά που ανοίγεις την εφαρμογή ελέγχει ούτως ή άλλως. Τελευταίος έλεγχος στο παρασκήνιο: ' + ago(st.lastBg) + '.'), h('p', { cls: 'txt' }, 'Στα Samsung βάλε την εφαρμογή στις «Εφαρμογές που δεν μπαίνουν ποτέ σε αναστολή» (Ρυθμίσεις, Μπαταρία, Όρια χρήσης στο παρασκήνιο), αλλιώς το κινητό σταματά τον έλεγχο.'), h('button', { cls: 'link', click: function () { B.appSettings(); } }, 'Άνοιξε τις ρυθμίσεις της εφαρμογής')),
    instBox(), h('section', { cls: 'grpbox' }, h('h2', null, 'Ενημερώσεις εφαρμογής'), updBox = h('div')),
    h('section', { cls: 'grpbox', id: 'shops' }, h('h2', null, 'Καταστήματα που διαβάζω'), h('p', { cls: 'txt' }, 'Διαβάζω όλο τον κατάλογό τους. Όποια νέα μπαταρία ή μάρκα βάλουν, μπαίνει μόνη της στη λίστα με σήμα «Νέα». ' + (set.unv ? 'Κάθε μέρα ψάχνω και για νέα καταστήματα που στέλνουν στην Ελλάδα' : 'Κάθε φορά που ανοίγεις τη σελίδα διαβάζω τις σημερινές τιμές') + (set.unv && (st.lastFind || st.cloudFind) ? ', τελευταία φορά ' + ago(Math.max(st.lastFind || 0, st.cloudFind || 0)) : '') + '.'), line('Και όσα δεν έχουμε ελέγξει', 'Νέα καταστήματα που βρίσκει μόνη της η εφαρμογή. Μπαίνουν στο τέλος, με προειδοποίηση.', sw(set.unv, 'Και όσα δεν έχουμε ελέγξει', function (v) { put('unv', v); setsLive(); if (v) refresh('open', 'open'); })), shopBox),
    B.web ? null : h('section', { cls: 'grpbox' }, h('h2', null, 'Πρόσθεσε κατάστημα'), h('p', { cls: 'txt' }, 'Βρήκες κάποιο που δεν υπάρχει εδώ; Γράψε τη διεύθυνσή του και θα δοκιμάσω να το διαβάσω.'), h('form', { cls: 'addf', on: { submit: function (e) { e.preventDefault(); if (addB.disabled) return; addB.disabled = true; addB.textContent = 'Ψάχνω…'; E.probeShop(st, addr.value).then(function (r) { toast('Μπήκε το ' + r.shop.name + ' με ' + r.n + (r.n === 1 ? ' μπαταρία.' : ' μπαταρίες.'), 4000); addr.value = ''; save(); setsLive(); refresh('open', true); }).catch(function (er) { toast(er.message, 5000); }).then(function () { addB.disabled = false; addB.textContent = 'Πρόσθεσε'; }); } } }, addr, addB)),
    h('section', { cls: 'grpbox' }, h('h2', null, 'Σε αναμονή'), h('p', { cls: 'txt' }, 'Αυτά δεν έχουν κάτι για εσένα τώρα. Τα ξαναελέγχω κάθε εβδομάδα και αν αρχίσουν να στέλνουν μπαίνουν μόνα τους: ' + cand.map(function (c) { return c.name; }).join(', ') + '.')),
    B.web ? h('section', { cls: 'grpbox' }, h('h2', null, 'Μέτρημα επισκέψεων'), line('Μέτρα και εμένα', 'Μετρά πόσοι ανοίγουν τη σελίδα και προς ποια καταστήματα πάνε, μέσω του jsDelivr. Χωρίς cookies και χωρίς στοιχεία σου.', sw(!B.own(), 'Μέτρα και εμένα', function (v) { B.own(!v); }))) : null,
    h('p', { cls: 'lead small' }, (B.web ? '' : 'APK ' + (inf.version || '') + '. ') + 'Η εφαρμογή δεν αγοράζει τίποτα και δεν στέλνει πουθενά στοιχεία σου. Στα καταστήματα και στο Shopify δίνει μόνο χώρα και Τ.Κ., για να υπολογίσουν τα μεταφορικά.'));
  setsUpd(); scr.set.scrollTop = y;
}

/* ================= ανανέωση ================= */
function refresh(mode, queue) {
  if (ui.prog) { if (queue) ui.again = ui.again === true ? true : queue; return; } ui.prog = { done: 0, n: E.shopList(st).length }; ui.startAt = E.now(); ui.offline = false; B.busy(true); list(); var lastS = 0, cat = ui.cat;
  E.refresh(st, { mode: mode, focus: ui.cat, cat: B.web ? ui.cat : null, on: function (ev) { if (ev.t === 'start') ui.prog.n = ev.n; if (ev.t === 'shop') { ui.prog.done = ev.done; if (E.now() - lastS > 4000) { lastS = E.now(); save(); } } soon(); } }).then(function (res) {
    ui.prog = null; B.busy(false); if (!res.ok) { ui.offline = true; draw(); again(); return; } if (boot.fresh) firstLog(true);
    if (res.drops.length || res.added.length || res.joined.length) ui.news = res; var al = E.alerts(st, res).filter(function (a) { return B.web && document.hidden || a.k === 'target' || a.k === 'drop'; }); save(true);
    heat(res.drops.map(function (d) { return d.id; }).concat(res.added)); if (B.web && document.hidden) tell(al);
    if (al.length) toast(al[0].title + ': ' + al[0].text, 5000); else if (mode === 'manual') toast(res.drops.length ? 'Ο έλεγχος τελείωσε. Έπεσαν ' + res.drops.length + '.' : 'Ο έλεγχος τελείωσε. Οι τιμές είναι σωστές.');
    calm(); again(); if (cat !== ui.cat) need();
  }).catch(function (e) { ui.prog = null; B.busy(false); toast('Ο έλεγχος σταμάτησε. ' + (e.message || '')); draw(); });
}
/* Στο web ελέγχεται μόνο η κατηγορία που κοιτάς, για να μη ζητά ο καθένας όλους τους καταλόγους */
function need() {
  if (!B.web || ui.offline) return; var t = E.now(); if (E.visible(st, ui.cat, {}).some(function (x) { return E.canCheck(x.shop) && (x.v.state !== 'cart' || t - x.v.at > 3 * HOUR); })) refresh('open', 'open');
}
function tell(al) { al.slice(0, 4).forEach(function (a, i) { B.notify(JSON.stringify({ n: a.id || a.k + i, id: a.id || '', title: a.title, text: a.text })); }); }
/* Όσο η οθόνη είναι ανοιχτή: κάθε 4 λεπτά ελαφρύς έλεγχος, κάθε 45 πλήρης, κάθε 10 αν υπάρχει νέα έκδοση */
function tick() {
  var now = E.now(), hid = document.hidden; if (!B.web && hid) return;
  if (!ui.prog && !ui.live && now - Math.max(ui.startAt, ui.liveAt || 0) > (hid ? 20 : 4) * 60000) {
    if (now - ui.startAt > 45 * 60000) refresh('open');
    else { ui.live = 1; ui.liveAt = now; Promise.resolve(E.pull ? E.pull(st) : null).catch(function () { }).then(function () { return E.live(st, B.web ? ui.cat : null); }).then(function (r) { ui.live = 0; ui.offline = false; heat(r.changed); var al = E.alerts(st, { added: [], joined: [] }).filter(function (a) { return hid || a.k === 'target' || a.k === 'drop'; }); if (al.length) { if (hid) tell(al); else toast(al[0].title + ': ' + al[0].text, 5000); } save(); soon(10); }).catch(function () { ui.live = 0; if (navigator.onLine === false) ui.offline = true; soon(10); }); }
  }
  if (now - ui.updAt > 10 * 60000) checkUpd(); if (!ui.prog && (ui.tab === 'list' || ui.tab === 'feed' || wide())) soon(10);
}
function again() { var m = ui.again; if (m) { ui.again = false; refresh(m === true ? 'manual' : m); } }
function theme(sys) { if (sys !== undefined) ui.sys = sys; var t = S().theme, dark = t === 'dark' || (t === 'system' && !!ui.sys); document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light'); B.bars(dark); }

/* Όσα καλεί το Android */
var lastRoot = 0;
window.App = {
  back: function () {
    if (!sheet.hidden) { closeSheet(); return 'ok'; } if (ui.id) { closeDetail(true); return 'ok'; } if (ui.tab !== 'list') { tab('list'); return 'ok'; }
    if (Date.now() - lastRoot < 2200) return 'exit'; lastRoot = Date.now(); toast('Πάτα ξανά πίσω για έξοδο', 2100); return 'ok';
  },
  open: function (id) { if (st.items[id]) { tab('list'); openDetail(id); } }, canInstall: function () { if (ui.tab === 'set') sets(); },
  sync: function (o) { if (!o || !o.items) return; st.settings = o.settings || {}; st.watch = o.watch || {}; st.hide = o.hide; st.custom = o.custom; theme(); if (ui.tab !== 'set') draw(); if (ui.id) detail(true); }, sys: function (d) { theme(!!d); },
  resume: function (changed) {
    /* Αν το κινητό πάγωσε την εφαρμογή στη μέση ενός ελέγχου, ξαναγίνεται */
    if (ui.upd && ui.upd.ready && !ui.id && ui.hid && E.now() - ui.hid > 60000) { save(true); B.reload(); return; }
    if (E.now() - ui.updAt > 10 * 60000) checkUpd(); if (ui.prog && ui.hid && E.now() - ui.hid > 20000 && !ui.again) ui.again = 'open'; if (changed && !ui.prog) { st = B.loadState().st; rows = {}; draw(); if (ui.id) detail(true); } if (!ui.prog && E.now() - Math.max(ui.startAt, 0) > 3 * 60000) refresh('open'); else if (ui.tab !== 'set' || !/INPUT|SELECT/.test((document.activeElement || {}).tagName)) draw(); },
  pause: function () { ui.hid = E.now(); save(true); }, notif: function (ok) { st.askedNotif = 1; if (ok) st.settings.notify = true; save(); toast(ok ? 'Εντάξει, θα σου στέλνω ειδοποιήσεις.' : 'Οι ειδοποιήσεις μένουν κλειστές. Τις ανοίγεις από τις ρυθμίσεις.'); draw(); }, state: function () { return st; }
};
var wasWide = wide(); ui.touch = E.now(); document.addEventListener('pointerdown', function () { ui.touch = E.now(); }, true);
window.addEventListener('resize', function () { if (wide() !== wasWide) { wasWide = wide(); if (ui.tab === 'feed') tab('list'); draw(); } if (ui.id && ui.open.hist) detail(true); });
document.addEventListener('keydown', function (e) { ui.touch = E.now(); if (e.key !== 'Escape') return; if (!sheet.hidden) closeSheet(); else if (ui.id) closeDetail(); });
if (B.web) {
  document.documentElement.classList.add('web');
  window.addEventListener('popstate', function (e) { if (!sheet.hidden) { closeSheet(); if (ui.id) setUrl(ui.id); return; } var d = e.state && e.state.d; if (d && st.items[d]) openDetail(d, true); else if (ui.id) closeDetail(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { ui.hid = E.now(); save(true); } else tick(); }); window.addEventListener('pagehide', function () { save(true); }); window.addEventListener('online', function () { ui.offline = false; tick(); });
}
/* Τι άλλαξε από την τελευταία φορά που άνοιξε */
(function () { var top = CH.length ? CH[0].d + CH[0].t : ''; if (!top || st.chg === top) return; if (!boot.fresh) { var i = CH.findIndex(function (c) { return c.d + c.t === st.chg; }); ui.fresh = CH.slice(0, i < 0 ? 6 : i); } st.chg = top; })();
/* Τη νύχτα της 31/12/2026 γράφτηκαν λάθος «ανέβηκε» όταν βρέθηκαν άγνωστα ως τότε μεταφορικά */
if (!st.fix1) { st.log = (st.log || []).filter(function (e) { return !((e.k === 'rise' || e.k === 'drop') && /^blackoutsolar:/.test(e.id) && e.t < 1798680000000); }); st.fix1 = 1; }
/* Πόσοι ανοίγουν τη σελίδα: μία φορά την ημέρα ο καθένας, και χωριστά όσοι έρχονται πρώτη φορά */
function tally(last) { if (document.hidden) { document.addEventListener('visibilitychange', function () { tally(last); }, { once: true }); return; } if (boot.fresh) B.count('new'); if (E.day(last) !== E.day(E.now())) B.count('day'); }
if (B.web) setTimeout(tally, 2500, Math.max(st.lastRefresh || 0, st.lastLive || 0));
if (!boot.fresh) firstLog(); shell(); theme(!!B.isDark()); draw(); if (boot.fresh) save(true); refresh('open'); B.booted();
if (B.web && location.hash.length > 1) { try { var hid = decodeURIComponent(location.hash.slice(1)); history.replaceState(null, '', location.pathname + location.search); openDetail(hid); } catch (e) { } }
setTimeout(checkUpd, 4000); setInterval(tick, 30000);
})();
