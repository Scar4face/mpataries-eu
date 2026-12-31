/* Η μηχανή της εφαρμογής: διαβάζει τα καταστήματα, ελέγχει την τελική τιμή στο καλάθι, κρατά ιστορικό.
   Δεν ξέρει τίποτα για οθόνες. Τρέχει ίδια όταν η εφαρμογή είναι ανοιχτή και στο παρασκήνιο. */
(function (root) {
'use strict';

var E = { VERSION: 11 };
var HOUR = 3600e3, DAY = 864e5;

/* ================= μικρά εργαλεία ================= */
function str(x) { return x === null || x === undefined ? '' : String(x); }
function arr(x) { return Array.isArray(x) ? x : []; }
function round2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
function sleep(ms) { return E.sleeper && ms > 5 ? E.sleeper(ms) : new Promise(function (r) { setTimeout(r, ms); }); }
function uniq(a) { var o = [], s = {}; a.forEach(function (x) { if (x !== undefined && x !== null && !s['k' + x]) { s['k' + x] = 1; o.push(x); } }); return o; }
E.round2 = round2;

E.now = function () { return Date.now(); };
/* Ημέρα ως αριθμός, στην τοπική ώρα του κινητού */
E.day = function (ts) { var d = new Date(ts); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
E.dayDate = function (day) { return new Date(day * DAY + 12 * HOUR); };

/* "1.699,00" / "1,699.00" / "€2.399,99 EUR" / 1699 -> αριθμός */
E.money = function (v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  var t = str(v).replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
  if (!t) return null;
  var c = t.lastIndexOf(','), d = t.lastIndexOf('.');
  if (c >= 0 && d >= 0) { t = c > d ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''); }
  else if (c >= 0 || d >= 0) {
    var sep = c >= 0 ? ',' : '.', parts = t.split(sep), last = parts[parts.length - 1];
    if (parts.length > 2) t = last.length === 3 ? parts.join('') : parts.slice(0, -1).join('') + '.' + last;
    else if (last.length === 3 && parts[0] !== '0') t = parts.join('');
    else t = parts[0] + '.' + last;
  }
  var n = parseFloat(t);
  return isFinite(n) ? n : null;
};

var ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€', ndash: '–', mdash: '—', deg: '°', times: '×', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', auml: 'ä', ouml: 'ö', uuml: 'ü', szlig: 'ß', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü' };
E.decode = function (t) {
  return str(t).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, function (m, e) {
    if (e[0] === '#') {
      var n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return n ? String.fromCodePoint(n) : ' '; } catch (x) { return ' '; }
    }
    return ENT[e] !== undefined ? ENT[e] : m;
  });
};
/* HTML -> καθαρό κείμενο, με αλλαγή γραμμής στα μπλοκ */
E.text = function (html) {
  var t = str(html).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<t([dh])\b[^>]*>((?:(?!<table\b)[\s\S])*?)<\/t\1>/gi, function (m, k, x) { return ' ' + x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') + ' | '; })
    .replace(/<\/(t[dh])>/gi, ' | ').replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d|section|dt|dd)>/gi, '\n').replace(/<[^>]+>/g, ' ');
  return E.decode(t).replace(/[ \t\u00a0\u200b]+/g, ' ').replace(/ *\n[\s|]*/g, '\n').trim();
};

/*@LIST*/
/* ================= αναγνώριση μπαταρίας ================= */
/* Ενιαία γραφή: μικρά, δεκαδική τελεία, χωρίς emoji και κινέζικα σημεία */
function norm(t) {
  return E.decode(str(t)).replace(/（/g, ' (').replace(/）/g, ') ').replace(/，/g, ', ').replace(/：/g, ': ').replace(/[‑‐–—]/g, '-')
    .replace(/(\d)\.(\d)\.\s*v/gi, '$1.$2v').replace(/(\d),(\d{1,2})(?=\s*(?:v|kwh|kw|ah|η)\b)/gi, '$1.$2')
    .replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F\u200d]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}
E.norm = norm;

var RE_LV = /(?:^|[^\d.])(?:48|51\.2|51|52)\s*-?\s*v(?![a-z])/;
var RE_OTHERV = /(?:^|[^\d.])(?:12|12\.8|24|25\.6|36|38\.4|72|76\.8)\s*-?\s*v(?![a-z])/;
var RE_HV = /high[- ]?volt|hochvolt|υψηλής τάσης|\bhv\b|(?:^|[^\d.])(?:1\d\d|[2-9]\d\d)(?:\.\d)?\s*v(?:dc)?(?![a-z\d])/;
var RE_LVMODEL = /\bse-?f\d+|se-?g5\.1|\brw-?f\d+|powerbrick|fidus|us5000|up5000|sr5000|pytes v\d+|\bdl5\.0|b-?lfp48|li-?pro|\bhope ?\d+|poweress|\bve(?:51|48)\d+|\bfl[abs]48\d+|lpba48\d+|univ-16|niedervolt|low voltage|χαμηλής τάσης|\b16s\b/;
var RE_INV = /inverter|wechselrichter|omvormer|μετατροπ|αντιστροφ|all[- ]?in[- ]?one|\bess\b.{0,30}\d+kw\b(?!h)|hybrid|balkon|balcony|μπαλκον|bank for ecoflow|expansion cable/;
var RE_INVOK = /(?:for|für|voor|για|compatible with|works with)\s[^,|+]{0,40}(?:inverter|wechselrichter|omvormer)/;
var RE_NOTBAT = /\b(?:cable|kabel|charger|ladegerät|busbar|breaker|bracket|connector|monitor|display|adapter|parallel kit|rack only|service|freight|shipment)\b|φορτιστή|καλώδιο|golf ?cart|forklift|gabelstapler|\butv\b|\batv\b|trolling|sodium|natrium|power station|κινητ|ohne bms|without bms|no bms|χωρίς bms|erweiterungsmodul|expansion module|plug-?in (?:home )?(?:battery|speicher)|zendure|ecoflow|marstek|anker/;
var RE_BAT = /batter|akku|accu|speicher|batterij|μπαταρ|lifepo|lfp\b|\bess\b|energy storage|powerwall/;
var RE_CELL = /3\.2\s*v|prismatic|\bcells?\b|κελι/;
var RE_READY = /pre-?assembled|fully assembled|\bassembled\b|plug[- ]?(?:and|&|n)[- ]?play|battery inside/;
var RE_KIT = /\bdiy\b|\bkits?\b|battery (?:box|case)|enclosure|gehäuse/;
var RE_EMPTY = /only (?:case|v\d case)|case only|no cells|without (?:battery )?cells|without batter|no battery|exclude|standard kit|battery kit only|full kit$|κενό|zonder/;
var RE_EUOK = /\beu\b|europe|poland|polen|germany|german|deutschland|spain|españa|czech|netherlands|\bde\b|\bpl\b|eustock/;
var RE_NOTEU = /china|\buk\b|\busa?\b|u\.s\.|canada|north america|other countr|\bjp\b|japan|\bca$|\biraq\b|\biq\b|ukrain|australia/;
var RE_PICKUP = /pick[- ]?up|self[- ]?collect|abhol|afhalen|παραλαβή από/;
var RE_PACKAGE = /πακέτο|αυτόνομο|σύστημα μπαταρίας|komplettset|pv[- ]set|solar panel system|φωτοβολταϊκό|φωτοβολταικό σ/;

function allNums(re, t) { var o = [], m; re.lastIndex = 0; while ((m = re.exec(t))) o.push(parseFloat(m[1])); return uniq(o); }
function ahIn(t) {
  t = t.replace(/(\d{2,4})\s*[-\/~]\s*(\d{2,4})\s*ah\b/g, '$1ah $2ah');
  return allNums(/(?:^|[^\d.])(\d{2,4}(?:\.\d)?)\s*-?\s*ah\b/g, t).filter(function (x) { return x >= 90 && x <= 1400; });
}
function kwhIn(t) { return allNums(/(?:^|[^\d.\-])(\d{1,3}(?:\.\d{1,3})?)\s*-?\s*kwh/g, t).filter(function (x) { return x >= 3 && x <= 70; }); }

/* Τίτλος χωρίς τάση: αν οι Ah και οι kWh βγάζουν γύρω στα 50 V, είναι μπαταρία 48V */
function fits48(t) { var a = ahIn(t), k = kwhIn(t); return a.some(function (x) { return k.some(function (y) { var v = y * 1000 / x; return v > 47.5 && v < 53; }); }); }
var EUHOST = /(?:^|\.)(?:eu|de|europe|europa)\.|\.(?:de|nl|eu|at|gr|es|it|fr|pl|be|cz|hu|bg|ro|sk|pt|ie|dk|se|fi|lt|lv|ee|si|hr|cy)$/;
/* Πόσα τεμάχια δίνει η επιλογή (π.χ. "2 Pack"). Τα "16 pcs EVE" είναι κελιά, όχι μπαταρίες. */
function qtyIn(t) {
  var m, re = /(?:^|[^\d.])(\d{1,2})\s*x?\s*-?\s*(packs?|pcs|pc|pieces?|units?|stk|stück|batteri(?:en|es|y|e)|batterijen|τεμ\S*)(?![a-z])/g;
  while ((m = re.exec(t))) {
    var n = parseInt(m[1], 10), after = t.slice(m.index + m[0].length, m.index + m[0].length + 26);
    if (n >= 8 && /^(?:pcs|pc|pieces?)/.test(m[2])) continue;
    if (/^\s*(?:grade|eve|catl|calb|envision|hithium|cornex|a\+|cell|lifepo)/.test(after)) continue;
    if (n >= 1) return n;
  }
  m = /[*×x]\s*(\d{1,2})(?!\d|\s*(?:ah|v|kw|mm|cm|eve|catl|calb|280|314))/.exec(t);
  if (m && +m[1] >= 2 && +m[1] <= 10) return +m[1];
  return 1;
}

/* Αποφασίζει αν μια επιλογή προϊόντος είναι μπαταρία που σε ενδιαφέρει.
   Επιστρέφει {ok:false, why} ή {ok:true, kwh, ah, qty, kit} */
E.classify = function (shop, p) {
  var T = norm(p.title), V = norm(p.variant === 'Default Title' ? '' : p.variant), A = (T + ' / ' + V), tags = norm(p.tags);
  function no(w) { return { ok: false, why: w }; }
  if (shop.cats && !shop.cats.test(str(p.cats))) return no('κατηγορία');
  if (RE_PICKUP.test(A)) return no('παραλαβή');
  if (RE_HV.test(T) && !RE_LV.test(T)) return no('υψηλή τάση');
  if (/high[- ]?volt|hochvolt|υψηλής τάσης/.test(A)) return no('υψηλή τάση');
  var lvV = RE_LV.test(V), otV = RE_OTHERV.test(V) && !lvV, lvT = RE_LV.test(T), otT = RE_OTHERV.test(T);
  if (otV) return no('άλλη τάση');
  if (!lvV && !lvT) { if (otT) return no('άλλη τάση'); if (!RE_LVMODEL.test(A) && !fits48(T)) return no('χωρίς τάση'); }
  if (!RE_BAT.test(T) && !RE_LVMODEL.test(T) && !/kwh/.test(T)) return no('όχι μπαταρία');
  if (RE_NOTBAT.test(T)) return no('εξάρτημα');
  if (RE_PACKAGE.test(T)) return no('πακέτο');
  if (RE_INV.test(T) && !RE_INVOK.test(T)) return no('με inverter');
  if (RE_INV.test(V) || /\+\s*(?:sm[a-z]|sgr|isolar|i?grid)[ -]?\d|smt|sgr|sms-|sme-|smw|mit montage|with (?:out )?montage/.test(V)) return no('με inverter');
  if (/^(?:4|8|12|16|20|24|32|48)\s*(?:pcs|pc|pieces)\b(?!.*(?:pack|box|kit|case))/.test(V)) return no('κελιά');
  var ready = RE_READY.test(V) || (RE_READY.test(T) && !RE_EMPTY.test(V));
  if (/3\.2\s*v/.test(T) && !/pack|diy kit/.test(T)) return no('κελιά');
  if (RE_CELL.test(T) && !ready && !RE_LV.test(T.replace(/diy 12v.*$/, ''))) return no('κελιά');
  if (RE_EMPTY.test(V) || (RE_EMPTY.test(T) && !ready)) return no('άδειο κουτί');

  var eu = shop.eu || 'all';
  if (RE_NOTEU.test(V) && !RE_EUOK.test(V)) return no('όχι Ευρώπη');
  if (/other countr|north america/.test(V) || (/\buk\b/.test(V) && !/\beu\b/.test(V))) return no('όχι Ευρώπη');
  if (eu !== 'all') {
    if (/china/.test(V) || (/china stock|usa stock|usa free|^us /.test(T) && !RE_EUOK.test(V))) return no('όχι Ευρώπη');
    if (eu === 'variant' && !RE_EUOK.test(V) && !(RE_EUOK.test(T) && !/china/.test(T))) return no('δεν γράφει Ευρώπη');
    if (/ (?:ca|jp)$/.test(T)) return no('όχι Ευρώπη');
    if (eu === 'say') {
      if (/12v\W*(?:\/|,)?\s*24v|24v\W*(?:\/|,)?\s*48v/.test(T)) return no('κελιά');
      if (RE_NOTEU.test(T) && !RE_EUOK.test(A)) return no('όχι Ευρώπη');
      if (!RE_EUOK.test(A) && !EUHOST.test(str(shop.host)) && arr(shop.pids).indexOf(p.pid) < 0) return no('δεν γράφει Ευρώπη');
    }
  }

  var qty = qtyIn(V) || 1; if (qty === 1) { var q2 = /\((\d)\s*pack\)/.exec(T); if (q2) qty = +q2[1]; }
  var ah = null, kwh = null, av = ahIn(V), at = ahIn(T), kv = kwhIn(V), kt = kwhIn(T);
  if (av.length === 1) ah = av[0];
  else if (av.length > 1) { var both = av.filter(function (x) { return at.indexOf(x) >= 0; }); if (both.length === 1) ah = both[0]; }
  else if (at.length === 1) ah = at[0];
  if (ah && !av.length && kv.length === 1 && Math.min(Math.abs(kv[0] / qty - 51.2 * ah / 1000), Math.abs(kv[0] - 51.2 * ah / 1000)) / (51.2 * ah / 1000) > 0.05) ah = null;
  if (ah) {
    kwh = 51.2 * ah / 1000;
    if (kv.length === 1 && Math.abs(kv[0] / qty - kwh) / kwh > 0.12 && Math.abs(kv[0] - kwh) / kwh > 0.12) { kwh = kv[0] / qty; ah = null; }
    else if (!kv.length && !av.length && kt.length === 1 && Math.abs(kt[0] - kwh) / kwh > 0.12) { kwh = kt[0]; ah = null; }
  } else if (kv.length === 1) kwh = kt.length === 1 && Math.abs(kt[0] - kv[0]) < 0.6 ? kv[0] : kv[0] / qty;
  else if (kv.length > 1) return no('ασαφής χωρητικότητα');
  else if (kt.length === 1) kwh = kt[0];
  if (!kwh) return no('χωρίς χωρητικότητα');
  if (kwh < 4.8) return no('μικρή');
  if (kwh > 40) return no('πολύ μεγάλη');

  var kit = !ready && (RE_KIT.test(T) || /\bdiy\b|\bbox\b|with (?:16|catl|eve|cornex|envision)|\+\s*16\s*pcs/.test(V));
  return { ok: true, kwh: round2(kwh), ah: ah, qty: qty, kit: !!kit };
};

E.CATS = [
  { id: '5', label: '5', min: 4.8, max: 7.6 },
  { id: '10', label: '10', min: 7.6, max: 13.6 },
  { id: '16', label: '16', min: 13.6, max: 20 },
  { id: '30', label: '20+', min: 20, max: 99 }
];
E.catOf = function (kwh) { for (var i = 0; i < E.CATS.length; i++) if (kwh >= E.CATS[i].min && kwh < E.CATS[i].max) return E.CATS[i].id; return null; };

/* ================= ονόματα ================= */
var BRANDS = ['Deye', 'Felicity', 'Pylontech', 'Dyness', 'Growatt', 'BSL', 'NKON', 'Seplos', 'Sunlight', 'V-TAC', 'Pytes', 'Vestwoods', 'GoodWe', 'EASYWAY', 'CYLAID', 'XD Battery', 'Fuji', 'Lithtech', 'OSAKA', 'EPEVER', 'ECOSUN', 'NORTHBATT', 'Voltdeer', 'JKESS', 'Aninerel', 'Anenji', 'BYD', 'Huawei', 'Victron', 'LVFU', 'Cooli'];
E.brandOf = function (title, shop) {
  var t = norm(title);
  for (var i = 0; i < BRANDS.length; i++) if (t.indexOf(BRANDS[i].toLowerCase()) >= 0) return BRANDS[i];
  if (shop.brand) return shop.brand;
  /* Μάρκα που δεν την ξέρουμε: η πρώτη λέξη του τίτλου που δεν είναι γενική */
  var w = E.decode(str(title)).replace(/[()\[\]|,\/]/g, ' ').split(/\s+/).filter(function (x) { return /^[A-ZΑ-Ω][A-Za-zΑ-Ωα-ωά-ώ&.-]{2,}$/.test(x) && !NOBRAND.test(norm(x)); })[0];
  return w ? w.replace(/[-.]+$/, '') : shop.name;
};
var NOBRAND = /^(?:battery|batterie|batteries|batteriespeicher|speicher|akku|accu|home|solar|lithium|lifepo\d?|energy|storage|system|wall|power|powerwall|rack|mounted|with|the|new|eu|stock|pack|phase|single|three|low|high|voltage|niedervolt|hochvolt|deep|cycle|smart|photovoltaik|photovoltaik-speicher|stromspeicher|thuisbatterij|free|shipping|model|series|germany|poland|warehouse|sale|μπαταρια|μπαταρία|μπαταρίες|λιθίου|λιθιου|επιτοίχια|φωτοβολταϊκών|φωτοβολταικών|φωτοβολταικων|συσσωρευτής|νέα|προσφορά)$/;
var GENERIC = /^(?:iec-?\d+|\d+-?years?|\d+\+?cycles|\d+watt|\d+s\d+p|catl\d*|calb\d*|jk-?v\d+|(?:jk-)?pb\d\w+|dc-dc|16s\d+a|lifepo4|lifepo|lfp|ip\d\d|\d+s|rs-?\d+|h\d+|can|eu|bms|pcs|\d+(?:[.,]\d+)?(?:kwh|kw|wh|ah|v|a|w|kg|mm|cm|pcs|pack|years?|cycles?|days?|η)|\d+u|\d+x|x\d+|51\.2v.*|48v.*|a\+|\d+-\d+(?:kwh|ah|v)?|un38\.?3|ce|mb-?\d+|lf\d+k?|eve\d+|bt|4g|5g|grade.*|.*(?:kwh|\dah|rs-?485|lifepo|51\.2|stock).*)$/i;
/* Σύντομο όνομα: μάρκα, μοντέλο, χωρητικότητα και ό,τι την ξεχωρίζει */
E.shortName = function (title, variant, shop, c) {
  var t = E.decode(str(title)).replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu, ' ').replace(/[（）()\[\]【】|,·]/g, ' ').replace(/[‑‐–—]/g, '-').replace(/SKU\s*:?\s*\S+/gi, ' ').replace(/\s+/g, ' ').trim();
  var n = norm(t + ' ' + (variant === 'Default Title' ? '' : variant)), brand = E.brandOf(t, shop), model = [], bl = brand.toLowerCase();
  t.split(' ').forEach(function (w, i, a) {
    w = w.replace(/^[-+\/.]+|[-+\/.]+$/g, ''); if (/^univ-\d/i.test(w)) w = 'UNIV'; if (w.toLowerCase().indexOf(bl + '-') === 0) w = w.slice(bl.length + 1); if (model.length > 2 || !w || w.toLowerCase() === bl) return;
    /* Το V16 ή V4 μετράει για μοντέλο μόνο δίπλα στη μάρκα */
    if (/^v\d{1,2}$/i.test(w)) { if (i > 0 && a[i - 1].toLowerCase() === bl) model.push(w.toUpperCase()); return; }
    var mixed = /\d/.test(w) && /[A-Za-z]{1,}/.test(w) && w.length >= 3 && !GENERIC.test(w) && !/[α-ω]/i.test(w);
    if (mixed) { if (model.join(' ').toLowerCase().indexOf(w.toLowerCase()) < 0) model.push(w); }
    else if (/^(?:pro|max(?:-h)?|eco|plus|lite|c|v2|v3|v4|haven|explore|hope|fidus|powerbrick|li-pro|styx|mason|poweress|univ|lynx|home|u)$/i.test(w) && (model.length || (i > 0 && a[i - 1].toLowerCase() === bl) || /^(?:haven|explore|hope|fidus|powerbrick|li-pro|poweress|univ|lynx)$/i.test(w)) && !(/^home$/i.test(w) && !/lynx/i.test(model.join(' ')))) { if (model.map(function (z) { return z.toLowerCase(); }).indexOf(w.toLowerCase()) < 0) model.push(w); }
  });
  var f = [], bm = /\b(paceex|jk|seplos|pace|daly)\b/.exec(n);
  if (/\brack\b/.test(n)) f.push('για rack'); else if (/stackable|stack mounted|στοιβαζ/.test(n)) f.push('στοιβαζόμενη'); else if (/wall|επιτοίχ|τοίχου|wand/.test(n)) f.push('τοίχου');
  if (/heating|heated|heizung|θέρμανσ/.test(n) && !/no heating/.test(n)) f.push('με θέρμανση'); if (/fire ext|πυρόσβ/.test(n)) f.push('με πυρόσβεση');
  if (!model.length && bm && bm[1].toUpperCase() !== brand.toUpperCase()) f.push('BMS ' + bm[1].toUpperCase());
  return (brand + (model.length ? ' ' + model.join(' ') : '') + ' ' + E.fmtKwh(c.kwh) + (c.kit ? ' κιτ' : '') + (f.length ? (c.kit ? ', ' : ' ') + f.slice(0, 2).join(', ') : '')).replace(/\s+/g, ' ');
};
E.fmtKwh = function (k) { return str(Math.round(k * 10) / 10).replace('.', ',') + ' kWh'; };

/* ================= χαρακτηριστικά από την περιγραφή ================= */
function ownColumn(text, ah) {
  var L = str(text).split('\n'), col = -1, n = 0;
  return L.map(function (l) {
    var c = l.split('|').map(function (x) { return x.trim(); }), a = c.map(function (x) { var m = /(\d{2,4})\s*ah\b/i.exec(x); return m ? +m[1] : 0; }), d = uniq(a.filter(function (x) { return x; }));
    if (d.length >= 2 && c.length >= 3) { var i = a.indexOf(ah); n = c.length; if (i > 0) { col = i; return c[0] + ' | ' + c[i]; } col = -2; return c[0]; }
    if (col === -2 && c.length >= 3) return c[0];
    if (col > 0 && c.length >= n - 1 && c.length > col) return c[0] + ' | ' + c[col];
    if (c.length < 2) col = -1;
    return l;
  }).join('\n');
}
E.spec = function (text, title, c) {
  c = c || {}; if (c.ah) text = ownColumn(text, c.ah);
  var raw = str(title) + '\n' + str(text), t = norm(raw.replace(/\n/g, ' ; ')), o = {}, m;
  function pick(re, lo, hi) { var x, best = null; re.lastIndex = 0; while ((x = re.exec(t))) { var n = parseFloat(x[1]); if (n >= lo && n <= hi) { best = best === null ? n : Math.max(best, n); } if (!re.global) break; } return best; }
  m = pick(/(\d{2,3})\s*a\s*(?:smart |jk |seplos |pace |built-in )?bms/g, 50, 400) || pick(/bms[^;.]{0,24}?(\d{2,3})\s*a(?![a-z])/g, 50, 400);
  if (m) o.bms = m;
  m = pick(/(?:max(?:imum)?\.?|peak)?\s*(?:continuous|cont\.?)[^;]{0,14}discharge[^;\d]{0,40}[;|: ]*\s*(\d{2,3})\s*a(?![a-z])/g, 50, 400)
    || pick(/discharge current[^;\d]{0,40}[;|: ]*\s*(\d{2,3})\s*a?(?![\dv])/g, 50, 400);
  if (m) o.dis = m;
  m = pick(/(?:max(?:imum)?\.?)?\s*(?:continuous|cont\.?)[^;]{0,14}charge[^;\d]{0,40}[;|: ]*\s*(\d{2,3})\s*a(?![a-z])/g, 40, 400);
  if (m) o.chg = m;
  m = pick(/(?:^|\D)(\d{1,2})[,. ]?000\s*\+?\s*(?:deep |life |charge )?(?:cycle|zykl|κύκλ|cycli|times)/g, 2, 10) || pick(/(?:cycle life|cycles|κύκλοι[^;\d]{0,12}|zyklen)[^;\d]{0,24}(\d{1,2})[,. ]?000/g, 2, 10);
  if (m) o.cyc = m * 1000;
  m = /(?:net weight|weight|gewicht|βάρος|peso)[^\d;]{0,22}[;|: ]*\s*(?:battery )?(\d{2,3}(?:\.\d+)?)\s*(?:±\s*\d+\s*)?kg/.exec(t);
  if (m && +m[1] >= 30 && +m[1] <= 400) o.kg = Math.round(+m[1]);
  m = /(\d{2,4}(?:\.\d+)?)\s*(?:mm)?\s*[x×*]\s*(\d{2,4}(?:\.\d+)?)\s*(?:mm)?\s*[x×*]\s*(\d{2,4}(?:\.\d+)?)\s*(mm|cm)?/.exec(t);
  if (m) { var f = m[4] === 'cm' || (+m[1] < 100 && +m[2] < 100) ? 10 : 1, dd = [m[1], m[2], m[3]].map(function (x) { return Math.round(parseFloat(x) * f); }); if (dd.every(function (x) { return x >= 90 && x <= 1600; })) o.dim = dd.join(' × ') + ' mm'; }
  m = /(\d{1,2})\s*\+\s*(\d{1,2})[- ]*(?:years?|year)[- ]*warranty/.exec(t);
  if (m) o.war = +m[1] + +m[2];
  else { m = /(\d{1,2})\s*-?\s*(?:years?|jahre|jaar|χρόνια|έτη)[^;]{0,16}(?:warranty|garanti|εγγύηση)/.exec(t) || /(?:warranty|garanti\S*|εγγύηση)[^;\d]{0,16}(\d{1,2})\s*(?:years?|jahre|jaar|χρόνια|έτη)/.exec(t) || /(ten)-year warranty/.exec(t); if (m) { var w = m[1] === 'ten' ? 10 : +m[1]; if (w >= 1 && w <= 20) o.war = w; } }
  m = /\bip\s?(2\d|3\d|4\d|5\d|6\d)\b/.exec(t); if (m) o.ip = 'IP' + m[1];
  m = /(?:parallel|παράλληλ)[^;\d]{0,40}(\d{1,2})(?!\d|\s*(?:kwh|v|a\b))/.exec(t) || /(\d{1,2})\s*(?:units|pcs|batter\S+)?\s*(?:in|im|σε)\s*(?:parallel|παράλληλ)/.exec(t);
  if (m && +m[1] >= 2 && +m[1] <= 64) o.par = +m[1];
  if (/\bcan\b|canbus|can bus/.test(t)) o.can = 1;
  if (/rs-?\s?485/.test(t)) o.rs485 = 1;
  if (/bluetooth/.test(t)) o.bt = 1;
  if (/wi-?fi|wlan/.test(t)) o.wifi = 1;
  if (/active balanc|aktiv\S* balanc|\d\s*a active|active cell balanc/.test(t)) o.bal = 1;
  if (/heating (?:pad|film|function|system|element)|self-?heat|heated|heizung|θέρμανση/.test(t)) o.heat = 1;
  if (/fire (?:exting|suppress|protection|safety)|aerosol|feuerlösch|πυρόσβεσ|πυροσβεσ/.test(t)) o.fire = 1;
  if (/touch ?screen|touchscreen/.test(t)) o.touch = 1;
  if (/\bwheels?\b|roller|ρόδες/.test(t)) o.wheels = 1;
  m = /\b(eve|catl|calb|cornex|hithium|envision|byd|rept|lishen|gotion|ganfeng)\b/.exec(t); if (m) o.cells = m[1].toUpperCase();
  m = /\b(jk|jkbms|jikong|seplos|paceex|pace|daly|energize)\b[^;]{0,18}bms|bms[^;]{0,18}\b(jk|jkbms|jikong|seplos|paceex|pace|daly|energize)\b/.exec(t); if (m) o.bmsb = (m[1] || m[2]).toUpperCase().replace('JKBMS', 'JK').replace('JIKONG', 'JK');
  if (c.kwh) {
    if (o.kg && (o.kg < 5.5 * c.kwh || o.kg > 13 * c.kwh)) delete o.kg;
    if (o.dis && o.dis > 22 * c.kwh) delete o.dis; if (o.chg && o.chg > 22 * c.kwh) delete o.chg; if (o.bms && o.bms > 32 * c.kwh) delete o.bms;
  }
  if (o.dis && o.bms && o.dis > o.bms) o.dis = o.bms;
  if (/deye/.test(t)) o.pDeye = 1; if (/voltronic|must\b|srne/.test(t)) o.pVolt = 1; if (/pylon/.test(t)) o.pPylon = 1; if (/growatt/.test(t)) o.pGrow = 1;
  return o;
};

/*@NET*/
/* ================= δίκτυο ================= */
/* Το ορίζει όποιος τρέχει τη μηχανή: E.transport(req) -> Promise<{status,url,headers,text}> */
E.transport = null;
E.http = async function (req) {
  var last = null;
  for (var i = 0; i < (req.tries || 2); i++) {
    try {
      var r = await E.transport(req);
      if (r.status === 429 || r.status === 503 || r.status === 502) { last = new Error('HTTP ' + r.status); last.status = r.status; await sleep((E.fast ? 1 : 2500) * (i + 1)); continue; }
      return r;
    } catch (e) { last = e; await sleep(E.fast ? 1 : 700); }
  }
  throw last || new Error('δίκτυο');
};
E.json = async function (req) {
  var r = await E.http(req), j = null;
  try { j = JSON.parse(r.text); } catch (e) { var er = new Error(r.status >= 400 ? 'HTTP ' + r.status : 'μη αναμενόμενη απάντηση'); er.status = r.status; throw er; }
  return { status: r.status, headers: r.headers || {}, data: j, url: r.url };
};

var COUNTRY = { GR: ['Greece', 'Ελλάδα', 0.24], CY: ['Cyprus', 'Κύπρος', 0.19], BG: ['Bulgaria', 'Βουλγαρία', 0.20], DE: ['Germany', 'Γερμανία', 0.19], AT: ['Austria', 'Αυστρία', 0.20], NL: ['Netherlands', 'Ολλανδία', 0.21], BE: ['Belgium', 'Βέλγιο', 0.21], PL: ['Poland', 'Πολωνία', 0.23], FR: ['France', 'Γαλλία', 0.20], SK: ['Slovakia', 'Σλοβακία', 0.23], HU: ['Hungary', 'Ουγγαρία', 0.27], CZ: ['Czech Republic', 'Τσεχία', 0.21] };
E.COUNTRY = COUNTRY;
/* Δοκιμή 31/12/2026 με 13 ελληνικούς Τ.Κ., μαζί και νησιά: κάθε κατάστημα έδωσε παντού τα ίδια μεταφορικά, εκτός από την παλέτα του NKON. Άρα ένας έλεγχος ισχύει για όλη την Ελλάδα. */
E.locKey = function (loc) { return loc.country === 'GR' ? 'GR' : loc.country + '|' + str(loc.zip).replace(/\s/g, ''); };
var AREA = {}; '10 11:Αθήνα,12 13 14 15 16 17 19:Αττική,18:Πειραιάς,20:Κορινθία,21:Αργολίδα,22:Αρκαδία,23:Λακωνία,24:Μεσσηνία,25 26:Αχαΐα,27:Ηλεία,28:Κεφαλονιά,29:Ζάκυνθος,30:Αιτωλοακαρνανία,31:Λευκάδα,32:Βοιωτία,33:Φωκίδα,34:Εύβοια,35:Φθιώτιδα,36:Ευρυτανία,37 38:Μαγνησία,40 41:Λάρισα,42:Τρίκαλα,43:Καρδίτσα,44 45:Ιωάννινα,46:Θεσπρωτία,47:Άρτα,48:Πρέβεζα,49:Κέρκυρα,50:Κοζάνη,51:Γρεβενά,52:Καστοριά,53:Φλώρινα,54 55 56 57:Θεσσαλονίκη,58:Πέλλα,59:Ημαθία,60:Πιερία,61:Κιλκίς,62:Σέρρες,63:Χαλκιδική,64 65:Καβάλα,66:Δράμα,67:Ξάνθη,68:Έβρος,69:Ροδόπη,70 71:Ηράκλειο,72:Λασίθι,73:Χανιά,74:Ρέθυμνο,80:Κύθηρα,81:Λέσβος,82:Χίος,83:Σάμος,84:Κυκλάδες,85:Δωδεκάνησα'.split(',').forEach(function (x) { var p = x.split(':'); p[0].split(' ').forEach(function (k) { AREA[k] = p[1]; }); });
/* Σε ποια περιοχή είναι ένας ελληνικός Τ.Κ., ή κενό αν δεν υπάρχει τέτοιος */
E.area = function (zip) { var z = str(zip).replace(/\s/g, ''); return /^\d{5}$/.test(z) && AREA[z.slice(0, 2)] || ''; };
/* Για ποιον τόπο ρωτάμε τα καταστήματα. Όποιος δεν έγραψε ακόμα Τ.Κ. βλέπει τιμές για την Ελλάδα. */
E.spot = function (set) { var z = str(set.zip).replace(/\s/g, ''), g = set.country === 'GR'; return { country: set.country, city: str(set.city) || (g && E.area(z)) || (g ? 'Αθήνα' : ''), zip: z || (g ? '10431' : '') }; };
E.place = function (set) { var z = str(set.zip).replace(/\s/g, ''), c = str(set.city) || (set.country === 'GR' ? E.area(z) : ''); return z ? (c ? c + ' ' : '') + z : COUNTRY[set.country][1]; };
/* Περιφέρεια όπως τη γράφει το WooCommerce */
function region(zip) { var p = +str(zip).slice(0, 2); return p < 20 || p === 80 ? 'I' : p < 25 ? 'J' : p === 28 || p === 29 || p === 31 || p === 49 ? 'F' : p < 28 || p === 30 ? 'G' : p < 37 ? 'H' : p < 44 ? 'E' : p < 49 ? 'D' : p < 54 ? 'C' : p < 64 ? 'B' : p < 70 ? 'A' : p < 80 ? 'M' : p < 84 ? 'K' : 'L'; }
/* Οι παλιοί έλεγχοι έγραφαν ολόκληρο τον Τ.Κ. */
function reloc(st) { var z = ''; Object.keys(st.items || {}).forEach(function (id) { var k = st.items[id].chk, m = k && /^GR\|(\d{5})$/.exec(str(k.loc)); if (!m) return; z = m[1]; k.loc = 'GR'; if (k.shipAll) k.z = z; }); return z; }
/* Όποιος είχε ήδη την εφαρμογή κρατά ό,τι έβλεπε. Οι καινούργιοι βάζουν δικό τους Τ.Κ. και inverter, και δεν βλέπουν ανέλεγκτα καταστήματα. */
E.adopt = function (st, fresh) { var z = reloc(st), q = st.settings = st.settings || {}; if (st.v2) return; st.v2 = 1; if (fresh) return; if (q.zip === undefined && z) q.zip = z; if (q.inv === undefined) { q.inv = 12; q.invb = 'EASUN'; } if (q.unv === undefined) q.unv = true; };

/*@LIST2*/
/* ================= λίστες προϊόντων ================= */
function group(shop, pid, base, rows) {
  /* rows: [{vid,title,price,cmp,stock,grams,c}] της ίδιας σελίδας -> μία εγγραφή ανά χωρητικότητα */
  var byCap = {}, out = [];
  rows.forEach(function (r) { var k = Math.round(r.c.kwh) + (r.c.kit ? 'k' : ''); (byCap[k] = byCap[k] || []).push(r); });
  Object.keys(byCap).forEach(function (k) {
    var g = byCap[k], one = g.filter(function (r) { return r.c.qty === 1; }), packs = g.filter(function (r) { return r.c.qty > 1; });
    if (!one.length) return;
    one.sort(function (a, b) { return (b.stock ? 1 : 0) - (a.stock ? 1 : 0) || a.price - b.price; });
    var m = one[0], it = {};
    for (var x in base) it[x] = base[x];
    /* Σταθερός κωδικός ανά προϊόν και χωρητικότητα, για να μη σπάει το ιστορικό αν αλλάξει η φθηνότερη επιλογή */
    it.id = shop.id + ':' + pid + '-' + k; it.pid = pid; it.vid = m.vid || null; it.shop = shop.id;
    it.variant = m.title === 'Default Title' ? '' : E.decode(str(m.title)).replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
    it.kwh = m.c.kwh; it.ah = m.c.ah; it.kit = m.c.kit; it.price = m.price; it.cmp = m.cmp && m.cmp > m.price * 1.005 ? m.cmp : null; it.stock = !!m.stock;
    if (m.grams > 30000) it.gr = m.grams;
    it.name = E.shortName(base.title, it.variant, shop, m.c); it.brand = E.brandOf(base.title, shop);
    var alts = one.slice(1).filter(function (r) { return Math.abs(r.price - m.price) > 0.5; }).slice(0, 6).map(function (r) { return { t: str(r.title), p: r.price, s: r.stock ? 1 : 0, v: r.vid }; });
    if (alts.length) it.alts = alts;
    if (packs.length) it.packs = packs.slice(0, 6).map(function (r) { return { q: r.c.qty, p: r.price, s: r.stock ? 1 : 0 }; }).sort(function (a, b) { return a.q - b.q; });
    if (m.vid && shop.type === 'shopify' && m.title !== 'Default Title') it.url = base.url + '?variant=' + m.vid;
    out.push(it);
  });
  return out;
}
function firstImg(html) { var m = /<img[^>]+src=["'](https?:\/\/[^"']+\.(?:jpe?g|png|webp)[^"']*)/i.exec(str(html)); return m ? E.decode(m[1]) : ''; }
/* Εικόνα στο μέγεθος που χρειάζεται η οθόνη */
E.pic = function (it, w) {
  var u = str(w <= 400 && it.th ? it.th : it.img); if (!/^https:\/\//.test(u)) return '';
  if (/cdn\.shopify\.com|\/cdn\/shop\//.test(u)) u = u.replace(/([?&])width=\d+&?/, '$1').replace(/[?&]$/, '') + (u.indexOf('?') >= 0 ? '&' : '?') + 'width=' + w;
  try { return encodeURI(decodeURI(u)); } catch (e) { return u; }
};
/* Τιμή ανά kWh που δεν στέκει = άδειο κουτί ή λάθος καταχώριση */
function sane(price, kwh, rate) { var e = price * rate / kwh; return e >= 58 && e <= 700; }

function shopHeaders(shop, loc) {
  return { 'Accept': 'application/json, text/html;q=0.9, */*;q=0.8', 'Cookie': 'localization=' + loc.country + '; cart_currency=' + shop.cur };
}

E.listShopify = async function (shop, ctx) {
  var base = 'https://' + shop.host, path = shop.collection ? '/collections/' + shop.collection + '/products.json' : '/products.json', out = [], seen = 0;
  for (var pg = 1; pg <= 4; pg++) {
    var r = await E.json({ method: 'GET', url: base + path + '?limit=250&page=' + pg, headers: shopHeaders(shop, ctx.loc), jar: shop.id });
    var ps = arr(r.data.products);
    ps.forEach(function (p) {
      var rows = [];
      arr(p.variants).forEach(function (v) {
        var c = E.classify(shop, { title: p.title, variant: v.title, tags: arr(p.tags).join(' '), pid: p.id });
        var price = E.money(v.price);
        if (!c.ok || !price || !sane(price / c.qty, c.kwh, ctx.rate(shop.cur))) return;
        rows.push({ vid: v.id, title: v.title, price: price, cmp: E.money(v.compare_at_price), stock: v.available !== false, grams: v.grams || 0, c: c, img: v.featured_image && v.featured_image.src });
      });
      if (!rows.length) return;
      var img = arr(p.images)[0]; img = rows[0].img || (img && img.src) || firstImg(p.body_html);
      var b = { title: E.decode(p.title), url: base + '/products/' + p.handle, img: img, cur: shop.cur };
      var sp = E.spec(E.text(p.body_html), p.title, rows[0].c); if (Object.keys(sp).length) b.spec = sp;
      out = out.concat(group(shop, p.id, b, rows));
    });
    seen += ps.length;
    if (ps.length < 250) break;
  }
  return { items: out, seen: seen };
};

E.listWoo = async function (shop, ctx) {
  /* Πρώτα η λίστα χωρίς περιγραφές (ελαφριά), μετά οι περιγραφές μόνο για όσες μπαταρίες δεν ξέρουμε */
  var base = 'https://' + shop.host + '/wp-json/wc/store/v1/products?per_page=100', light = '&_fields=id,name,permalink,prices,images,is_in_stock,is_purchasable,categories&search=', H = { 'Accept': 'application/json' };
  var seen = {}, out = [], qs = shop.q || ['51.2V', 'kWh', '48V'], okOne = false, lastErr = null;
  for (var i = 0; i < qs.length; i++) for (var pg = 1; pg <= 3; pg++) {
    try {
      var r = await E.json({ method: 'GET', url: base + (pg > 1 ? '&page=' + pg : '') + light + encodeURIComponent(qs[i]), headers: H, jar: shop.id });
      if (!Array.isArray(r.data)) { lastErr = new Error(str(r.data && r.data.message).slice(0, 80) || 'HTTP ' + r.status); break; }
      okOne = true; r.data.forEach(function (p) { seen[p.id] = p; }); if (r.data.length < 100) break;
    } catch (e) { lastErr = e; break; }
  }
  if (!okOne) throw lastErr || new Error('δεν απάντησε');
  Object.keys(seen).forEach(function (k) {
    var p = seen[k], pr = p.prices || {}, mu = Math.pow(10, pr.currency_minor_unit === undefined ? 2 : pr.currency_minor_unit), price = parseInt(pr.price, 10) / mu;
    if (!price) return;
    var cats = arr(p.categories).map(function (c) { return E.decode(c.name); }).join(','), c = E.classify(shop, { title: p.name, variant: '', cats: cats });
    var cur = pr.currency_code || shop.cur;
    if (!c.ok || !sane(price, c.kwh, ctx.rate(cur))) return;
    var img = arr(p.images)[0], b = { title: E.decode(p.name), url: p.permalink, img: img ? img.src : '', cur: cur }; if (img && img.thumbnail) b.th = img.thumbnail;
    out = out.concat(group(shop, p.id, b, [{ vid: null, title: 'Default Title', price: price, cmp: parseInt(pr.regular_price, 10) / mu, stock: p.is_in_stock !== false && p.is_purchasable !== false, c: c }]));
  });
  var need = out.filter(function (x) { return !(ctx.have && ctx.have(x.id)); }).slice(0, 60);
  if (need.length) try {
    var q = await E.json({ method: 'GET', url: base + '&_fields=id,description,short_description,attributes&include=' + need.map(function (x) { return x.pid; }).join(','), headers: H, jar: shop.id }), byId = {};
    arr(q.data).forEach(function (p) { byId[p.id] = p; });
    need.forEach(function (x) {
      var p = byId[x.pid]; if (!p) return; var att = arr(p.attributes).map(function (a) { return a.name + ': ' + arr(a.terms).map(function (t) { return t.name; }).join(', '); }).join('\n');
      x.spec = E.spec(E.text(p.short_description) + '\n' + E.text(p.description) + '\n' + att, x.title, x); x.spAt = E.now(); if (!x.img) x.img = firstImg(p.description);
    });
  } catch (e) { }
  return { items: out, seen: Object.keys(seen).length };
};
E.gql = async function (shop, query, vars) {
  var r = await E.json({ method: 'POST', url: 'https://' + shop.host + '/graphql', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Store': shop.store || 'default' }, body: JSON.stringify({ query: query, variables: vars || {} }), jar: shop.id });
  if (!r.data || !r.data.data) throw new Error(str(r.data && r.data.errors && r.data.errors[0] && r.data.errors[0].message).slice(0, 90) || 'HTTP ' + r.status);
  return r.data.data;
};
E.listMagento = async function (shop, ctx) {
  var q = '{products(search:"51.2V",pageSize:100){total_count items{id name sku url_key stock_status small_image{url} price_range{minimum_price{regular_price{value} final_price{value currency}}}}}}';
  var d = await E.gql(shop, q), out = [];
  arr(d.products && d.products.items).forEach(function (p) {
    var c = E.classify(shop, { title: p.name, variant: '' }), mp = p.price_range.minimum_price, price = mp.final_price.value, cur = mp.final_price.currency || shop.cur;
    if (!c.ok || !price || !sane(price, c.kwh, ctx.rate(cur))) return;
    var b = { title: E.decode(p.name), url: 'https://' + shop.host + '/' + (shop.store ? shop.store + '/' : '') + p.url_key + '.html', img: p.small_image ? p.small_image.url : '', cur: cur, sku: p.sku };
    out = out.concat(group(shop, p.id, b, [{ vid: null, title: 'Default Title', price: price, cmp: mp.regular_price && mp.regular_price.value, stock: p.stock_status === 'IN_STOCK', c: c }]));
  });
  var need = out.filter(function (x) { return !(ctx.have && ctx.have(x.id)); }).slice(0, 50);
  if (need.length) try {
    var t = await E.gql(shop, 'query($s:[String]){products(filter:{sku:{in:$s}},pageSize:100){items{id description{html} short_description{html}}}}', { s: need.map(function (x) { return x.sku; }) }), byId = {};
    arr(t.products && t.products.items).forEach(function (p) { byId[p.id] = p; });
    need.forEach(function (x) { var p = byId[x.pid]; if (p) { x.spec = E.spec(E.text(p.short_description && p.short_description.html) + '\n' + E.text(p.description && p.description.html), x.title, x); x.spAt = E.now(); } });
  } catch (e) { }
  return { items: out, seen: d.products ? d.products.total_count : 0 };
};
E.list = async function (shop, ctx) { var l = await E.listOf(shop, ctx); if (shop.found) l.items = tidy(l.items); return l; };
/* Σε κατάστημα που δεν ξέρουμε κρατάμε λίγες και καθαρές: όχι κιτ, όχι την ίδια μπαταρία σε δέκα σελίδες, έως 3 ανά κατηγορία */
function tidy(items) {
  var seen = {}, n = {}; return items.filter(function (i) { return i.stock && !i.kit; }).sort(function (a, b) { return a.price - b.price || a.pid - b.pid; }).filter(function (i) { var k = Math.round(i.kwh * 2) + '|' + Math.round(i.price), c = E.catOf(i.kwh); if (seen[k] || (n[c] || 0) >= 3) return false; seen[k] = 1; n[c] = (n[c] || 0) + 1; return true; });
}
E.listOf = function (shop, ctx) { return shop.type === 'woo' ? E.listWoo(shop, ctx) : shop.type === 'magento' ? E.listMagento(shop, ctx) : E.listShopify(shop, ctx); };

/*@CHECK*/
/* ================= έλεγχος στο καλάθι ================= */
/* Μεταφορικά που το κατάστημα γράφει 0 αλλά τα πληρώνεις εσύ */
var RE_SHIPASK = /δεν περιλαμβάν|επικοινων|κατόπιν|συνεννόησ|επιβαρύνει τον|παραλήπτη|κατά την παραλαβή|χρέωση πελάτη|on request|quote|auf anfrage|not included|payable|collect/i;
var RE_SHIPPICK = /pick[- ]?up|abhol|afhalen|παραλαβή από|από το κατάστημα|local/i;
function pickRate(rates) {
  /* rates: [{n,p}] -> το φθηνότερο που φτάνει στην πόρτα σου */
  var r = rates.filter(function (x) { return !RE_SHIPPICK.test(x.n); });
  if (!r.length) return null;
  r.sort(function (a, b) { return a.p - b.p; });
  var ok = r.filter(function (x) { return !(x.p === 0 && RE_SHIPASK.test(x.n)); });
  if (!ok.length) return { n: r[0].n, p: null, ask: 1 };
  return { n: ok[0].n, p: ok[0].p };
}
E.pickRate = pickRate;

/* Το κουπόνι-τσεκάκι της σελίδας (εφαρμογή Klip) που μπαίνει μόνο του όταν προσθέτεις στο καλάθι */
E.klipFind = function (html) {
  var out = [], m = /const coupons\s*=\s*(\[)/.exec(str(html)); if (!m) return out;
  var i = m.index + m[0].length - 1, dep = 0, inS = false, esc = false, j = i;
  for (; j < html.length; j++) { var ch = html[j]; if (inS) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inS = false; } else if (ch === '"') inS = true; else if (ch === '[' || ch === '{') dep++; else if (ch === ']' || ch === '}') { dep--; if (!dep) break; } }
  try {
    JSON.parse(html.slice(i, j + 1)).forEach(function (c) {
      if (!c || !c.published || !c.discount || c.discount.type !== 'percentage') return;
      if (c.target && c.target.type !== 'allProducts') return;
      if (c.endDate && Date.parse(c.endDate) < E.now()) return;
      out.push({ id: c.id, t: c.title, v: c.discount.value, type: c.type, auto: !!c.autoClipped });
    });
  } catch (e) { }
  return out;
};
function klipProps(k, it) {
  var sid = 'A'; while (sid.length < 25) sid += Math.random().toString(36).slice(2);
  return { __klipC: JSON.stringify([{ dv: k.v + '%', dm: null, dc: { OR: [] }, t: k.t, l: null, li: null, tp: k.type, cid: k.id, vid: it.vid, pid: it.pid, isValid: true, exIds: '', exVariantIds: '' }]), __klipSessionId: sid.slice(0, 25) };
}

/* Τι κοστίζει πραγματικά η γραμμή μας στο καλάθι Shopify, μαζί με τις εκπτώσεις της */
E.cartLine = function (cart, vid) {
  var it = arr(cart.items).filter(function (x) { return x.variant_id === vid || x.id === vid; })[0]; if (!it) return null;
  var full = it.original_line_price !== undefined ? it.original_line_price : it.price * it.quantity, d = 0, ds = [];
  arr(it.discounts).forEach(function (x) { d += x.amount; ds.push({ t: str(x.title), a: round2(x.amount / 100) }); });
  var net = Math.min(full - d, it.final_line_price !== undefined ? it.final_line_price : full);
  if (!ds.length && net < full) ds.push({ t: 'Έκπτωση στο καλάθι', a: round2((full - net) / 100) });
  return { full: full / 100, net: net / 100, ds: ds, qty: it.quantity || 1 };
};

E.checkShopify = async function (shop, it, ctx) {
  var base = 'https://' + shop.host, jar = shop.id + '#' + Math.random().toString(36).slice(2), H = shopHeaders(shop, ctx.loc); H['Content-Type'] = 'application/json';
  function call(m, p, b) { return E.json({ method: m, url: base + p, headers: H, body: b ? JSON.stringify(b) : undefined, jar: jar }); }
  var line = { id: it.vid, quantity: 1 }; if (ctx.klip) line.properties = klipProps(ctx.klip, it);
  var a = await call('POST', '/cart/add.js', { items: [line] });
  if (a.status !== 200) { var er = new Error(str(a.data.description || a.data.message).slice(0, 120) || 'HTTP ' + a.status); er.cart = true; throw er; }
  await sleep(ctx.gap);
  var q = '/cart/shipping_rates.json?shipping_address%5Bzip%5D=' + encodeURIComponent(ctx.loc.zip) + '&shipping_address%5Bcountry%5D=' + encodeURIComponent(COUNTRY[ctx.loc.country][0]) + '&shipping_address%5Bprovince%5D=';
  var ship = null, shipErr = null;
  try { var s = await call('GET', q); if (s.status === 200 && Array.isArray(s.data.shipping_rates)) ship = s.data.shipping_rates.map(function (r) { return { n: str(r.presentment_name || r.name), p: E.money(r.price), d: str(r.description || '') }; }); else shipErr = 'HTTP ' + s.status; } catch (e) { shipErr = e.message; }
  await sleep(ctx.gap);
  var c = (await call('GET', '/cart.js')).data, l = E.cartLine(c, it.vid); if (!l) throw new Error('άδειο καλάθι');
  if (l.qty > 1) throw new Error('η μπαταρία μπήκε δύο φορές στο καλάθι'); /* χαμένη απάντηση και δεύτερη προσπάθεια: ποτέ διπλή τιμή */
  var o = { cur: c.currency || it.cur, page: l.full, net: l.net, ds: l.ds, codes: {}, code: null };
  var codes = uniq(ctx.codes || []).slice(0, 6);
  for (var i = 0; i < codes.length; i++) {
    await sleep(ctx.gap);
    try {
      var u = (await call('POST', '/cart/update.js', { discount: codes[i] })).data, ln = E.cartLine(u, it.vid);
      var ap = arr(u.discount_codes).some(function (x) { return str(x.code).toLowerCase() === codes[i].toLowerCase() && x.applicable; });
      /* Κωδικός που τρέχει ήδη αυτόματα εμφανίζεται ως έκπτωση με το ίδιο όνομα */
      var auto = l.ds.some(function (d) { return d.t.toLowerCase() === codes[i].toLowerCase(); });
      o.codes[codes[i]] = auto ? 'auto' : ap ? 'ok' : 'no';
      if (ap && ln && ln.net < o.net - 0.005) { o.net = ln.net; o.ds = ln.ds; o.code = codes[i]; }
    } catch (e) { o.codes[codes[i]] = '?'; }
  }
  if (ship) { if (!ship.length) o.noship = 1; else o.ship = pickRate(ship); } else o.shipErr = shipErr;
  if (o.ship && ship) { var dsc = ship.filter(function (r) { return r.n === o.ship.n && r.d; })[0]; if (dsc) o.ship.d = dsc.d.slice(0, 120); }
  return o;
};

E.checkWoo = async function (shop, it, ctx) {
  var base = 'https://' + shop.host + '/wp-json/wc/store/v1', jar = shop.id + '#' + Math.random().toString(36).slice(2), H = { 'Accept': 'application/json', 'Content-Type': 'application/json' };
  function keep(r) { var n = r.headers.nonce || r.headers['x-wc-store-api-nonce'], t = r.headers['cart-token']; if (n) H.Nonce = n; if (t) H['Cart-Token'] = t; return r; }
  function call(m, p, b) { return E.json({ method: m, url: base + p, headers: H, body: b ? JSON.stringify(b) : undefined, jar: jar }).then(keep); }
  function fail(r) { var er = new Error(E.decode(str(r.data && r.data.message)).slice(0, 170) || 'HTTP ' + r.status); er.cart = true; return er; }
  /* Πάντα άδειο καλάθι: μερικά καταστήματα αλλάζουν τιμή όταν έχει κι άλλα μέσα */
  var g = await call('GET', '/cart?_=' + Math.random().toString(36).slice(2)); if (arr(g.data && g.data.items).length) await call('DELETE', '/cart/items');
  await sleep(ctx.gap);
  var a = await call('POST', '/cart/add-item', { id: it.pid, quantity: 1 });
  if (a.status >= 300) { var mn = /(\d+)\s*τεμ/.exec(E.decode(str(a.data && a.data.message))); if (mn && /ελάχιστ|minimum/i.test(E.decode(a.data.message))) return { min: +mn[1], cur: it.cur, page: it.price, net: it.price, ds: [], codes: {} }; throw fail(a); }
  await sleep(ctx.gap);
  var ad = { country: ctx.loc.country, postcode: str(ctx.loc.zip), city: str(ctx.loc.city) || 'City', state: ctx.loc.country === 'GR' ? region(ctx.loc.zip) : '' };
  var u = await call('POST', '/cart/update-customer', { shipping_address: ad, billing_address: ad });
  if (u.status >= 300) { ad.state = ''; u = await call('POST', '/cart/update-customer', { shipping_address: ad, billing_address: ad }); }
  if (u.status >= 300) throw fail(u);
  var d = u.data, t = d.totals || {}, mu = Math.pow(10, t.currency_minor_unit === undefined ? 2 : t.currency_minor_unit);
  function v(x) { return (parseInt(x, 10) || 0) / mu; }
  var rates = []; arr(d.shipping_rates).forEach(function (p) { arr(p.shipping_rates).forEach(function (r) { if (r.method_id === 'local_pickup' || r.method_id === 'pickup_location') return; rates.push({ n: E.decode(r.name), p: round2(v(r.price) + v(r.taxes)) }); }); });
  var li = arr(d.items).filter(function (x) { return x.id === it.pid; })[0]; if (!li) throw new Error('άδειο καλάθι');
  if (li.quantity > 1) return { min: li.quantity, cur: it.cur, page: it.price, net: it.price, ds: [], codes: {} };
  if (arr(d.items).length > 1 && arr(d.items).some(function (x) { return x !== li && x.totals && v(x.totals.line_total) > 0; })) throw new Error('το καλάθι είχε κι άλλα προϊόντα');
  var full = v(t.total_items) + v(t.total_items_tax), disc = v(t.total_discount) + v(t.total_discount_tax), goods = full - disc, pageP = it.price;
  if (E.cloud && shop.geo) { var ip = li.prices ? (parseInt(li.prices.price, 10) || 0) / mu : 0; pageP = ip >= goods - 0.5 && ip < goods * 1.3 ? ip : round2(goods); it.cur = t.currency_code || it.cur; it.price = pageP; }
  /* ΦΠΑ που μπαίνει πάνω από την τιμή της σελίδας (καταστήματα που γράφουν τιμές χωρίς ΦΠΑ) */
  var extra = v(t.total_items_tax) > 0.5 && full > pageP + 0.5, base0 = extra ? v(t.total_items) : full;
  var o = { cur: t.currency_code || it.cur, page: pageP, net: round2(goods), ds: [], codes: {}, code: null, tax: extra ? round2(v(t.total_items_tax)) : 0, fee: round2(v(t.total_fees) + v(t.total_fees_tax)) };
  if (base0 < pageP - 0.5) o.ds.push({ t: 'Έκπτωση στο καλάθι', a: round2(pageP - base0) });
  if (disc > 0.5) o.ds.push({ t: 'Έκπτωση στο καλάθι', a: round2(disc) });
  o.ship = rates.length ? pickRate(rates) : null; if (!rates.length) o.noship = 1;
  o.pay = payFromIds(arr(d.payment_methods));
  var codes = uniq(ctx.codes || []).slice(0, 4);
  for (var i = 0; i < codes.length; i++) {
    await sleep(ctx.gap);
    try {
      var k = await call('POST', '/cart/apply-coupon', { code: codes[i] });
      if (k.status < 300) { var kt = k.data.totals, net = round2(v(kt.total_items) + v(kt.total_items_tax) - v(kt.total_discount) - v(kt.total_discount_tax)); o.codes[codes[i]] = net < goods - 0.005 ? 'ok' : 'no'; if (net < o.net - 0.005) { o.ds.push({ t: codes[i], a: round2(o.net - net) }); o.net = net; o.code = codes[i]; } }
      else o.codes[codes[i]] = 'no';
    } catch (e) { o.codes[codes[i]] = '?'; }
  }
  return o;
};

var MGCART = 'cart{shipping_addresses{available_shipping_methods{carrier_title method_title available amount{value currency} price_incl_tax{value}}} available_payment_methods{code title} prices{subtotal_including_tax{value currency}}}';
E.checkMagentoMany = async function (shop, items, ctx) {
  /* Ένα αίτημα για έως 3 μπαταρίες, για να μη φορτώνουμε το κατάστημα */
  var q = items.map(function (it, i) {
    var id = ''; while (id.length < 32) id += Math.random().toString(36).slice(2); id = id.slice(0, 32);
    return 'c' + i + ':createEmptyCart(input:{cart_id:"' + id + '"}) a' + i + ':addProductsToCart(cartId:"' + id + '",cartItems:[{sku:' + JSON.stringify(str(it.sku)) + ',quantity:1}]){user_errors{message}} s' + i + ':setShippingAddressesOnCart(input:{cart_id:"' + id + '",shipping_addresses:[{address:{firstname:"A",lastname:"B",street:["-"],city:' + JSON.stringify(str(ctx.loc.city) || 'City') + ',postcode:' + JSON.stringify(str(ctx.loc.zip)) + ',country_code:"' + ctx.loc.country + '",telephone:"0000000000",region:"",save_in_address_book:false}}]}){' + MGCART + '} ';
  }).join('');
  var d = await E.gql(shop, 'mutation{' + q + '}');
  return items.map(function (it, i) {
    var a = d['a' + i], s = d['s' + i], ue = arr(a && a.user_errors)[0], er;
    if (ue) { er = new Error(str(ue.message).slice(0, 120)); er.cart = true; return er; }
    if (!s || !s.cart) return new Error('δεν απάντησε το καλάθι');
    var c = s.cart, pr = c.prices.subtotal_including_tax, sm = arr(c.shipping_addresses[0] && c.shipping_addresses[0].available_shipping_methods).filter(function (m) { return m.available !== false; }).map(function (m) { return { n: str(m.carrier_title).replace(/\s*ADR Pallet/i, ' παλέτα').replace(/\s+/g, ' ').trim() + (/economy/i.test(m.method_title) ? ' Economy' : ''), p: m.price_incl_tax && m.price_incl_tax.value !== null ? m.price_incl_tax.value : m.amount.value }; });
    var o = { cur: pr.currency || it.cur, page: it.price, net: pr.value, ds: [], codes: {}, code: null };
    if (o.net < it.price - 0.5) o.ds.push({ t: 'Έκπτωση στο καλάθι', a: round2(it.price - o.net) });
    if (sm.length) { o.ship = pickRate(sm); o.shipAll = sm.sort(function (x, y) { return x.p - y.p; }).slice(0, 5); } else o.noship = 1;
    o.pay = payFromIds(arr(c.available_payment_methods).map(function (p) { return p.code + ' ' + p.title; }));
    return o;
  });
};
E.checkMagento = async function (shop, it, ctx) { var x = (await E.checkMagentoMany(shop, [it], ctx))[0]; if (x instanceof Error) throw x; return x; };
/* ---- Shop MCP: η επίσημη πύλη του Shopify για όλα τα καταστήματά του. Παίρνει τη χώρα ως στοιχείο, άρα δίνει σωστές τιμές από οπουδήποτε. ---- */
var MCPV = '2026-07-28', GID = 'gid://shopify/ProductVariant/';
E.mcp = async function (tool, args) {
  var r = await E.json({ method: 'POST', url: 'https://mcp.shop.com/', jar: 'mcp', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', 'MCP-Protocol-Version': MCPV, 'Mcp-Method': 'tools/call', 'Mcp-Name': tool }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args, _meta: { 'io.modelcontextprotocol/protocolVersion': MCPV, 'io.modelcontextprotocol/clientInfo': { name: 'MpatariesEU', version: '1.1' }, 'io.modelcontextprotocol/clientCapabilities': {} } } }) });
  var x = r.data || {}, q = x.result; if (x.error || !q) throw new Error('Shop: ' + str(x.error && x.error.message || 'HTTP ' + r.status).slice(0, 90));
  var c = q.structuredContent; if (!c) { try { c = JSON.parse(q.content[0].text); } catch (e) { throw new Error('Shop: ' + str(q.content && q.content[0] && q.content[0].text).slice(0, 90)); } }
  if (q.isError) { var er = new Error('Shop: ' + str(arr(c.messages)[0] && c.messages[0].content || 'σφάλμα').slice(0, 90)); er.cart = true; throw er; }
  return c;
};
function where(loc) { return { country: loc.country, postal_code: str(loc.zip) }; }
function around(loc, cur) { return { address_country: loc.country, postal_code: str(loc.zip), currency: cur || 'EUR' }; }
/* Μια εγγραφή του καταλόγου σε απλή μορφή */
function offer(v) {
  var m = arr(v.fulfillment && v.fulfillment.methods).filter(function (x) { return x.type === 'shipping'; })[0], r = arr(m && m.options).filter(function (o) { return o.total; }).map(function (o) { return { n: str(o.title), p: o.total.amount / 100 }; });
  return { vid: +str(v.id).split('/').pop(), pid: +str(v.seller_product_id).split('/').pop(), title: str(v.title), url: str(v.url).split('&')[0], cur: v.price.currency, price: v.price.amount / 100, stock: !(v.availability && v.availability.available === false), ship: r.length ? pickRate(r) : null, seller: v.seller || {}, src: v.source, opts: arr(v.options).map(function (o) { return str(o.label || o.value || o.name); }).join(' / ') };
}
/* Τιμή, διαθεσιμότητα και μεταφορικά για πολλές μπαταρίες μαζί */
E.lookup = async function (vids, loc) {
  var out = {}; for (var i = 0; i < vids.length; i += 10) { var c = await E.mcp('lookup_catalog', { catalog: { ids: vids.slice(i, i + 10).map(function (v) { return GID + v; }), context: around(loc), filters: { ships_to: where(loc) } } }); arr(c.products).forEach(function (p) { arr(p.variants).forEach(function (v) { var o = offer(v); out[o.vid] = o; }); }); }
  return out;
};
E.checkMcp = async function (shop, it, ctx) {
  /* Το κουτάκι έκπτωσης της EASUN δεν φαίνεται από εδώ. Χωρίς αυτό η τιμή θα έβγαινε ακριβότερη από την αληθινή. */
  if (shop.klip) throw new Error('θέλει το δικό του καλάθι');
  function cart(codes) { var c = { line_items: [{ item: { id: GID + it.vid }, quantity: 1 }], context: around(ctx.loc, shop.cur) }; if (codes) c.discounts = { codes: codes }; return E.mcp('create_cart', { shop: shop.host, cart: c }); }
  function read(c) { var g = {}; arr(c.totals).forEach(function (t) { g[t.type] = (g[t.type] || 0) + t.amount / 100; }); return { page: g.subtotal, net: g.total, ds: arr(c.discounts && c.discounts.applied).map(function (d) { return { t: str(d.title || d.code), a: round2(d.amount / 100), auto: d.automatic !== false && !d.code }; }), cur: c.currency }; }
  var a = read(await cart()); if (!a.page) { var er = new Error('εξαντλημένη ή δεν μπήκε στο καλάθι'); er.cart = true; throw er; }
  var vat = 1, o = { cur: a.cur, page: round2(a.page / vat), net: round2(a.net / vat), ds: a.ds.map(function (d) { return { t: d.t, a: round2(d.a / vat) }; }), codes: {}, code: null, via: 'shop' };
  var codes = uniq(ctx.codes || []).slice(0, 4);
  for (var i = 0; i < codes.length; i++) {
    var cd = codes[i]; if (a.ds.some(function (d) { return d.t.toLowerCase() === cd.toLowerCase(); })) { o.codes[cd] = 'auto'; continue; }
    try { var b = read(await cart([cd])), hit = b.ds.some(function (d) { return d.t.toLowerCase() === cd.toLowerCase(); }); o.codes[cd] = hit ? 'ok' : 'no'; if (hit && b.net / vat < o.net - 0.005) { o.net = round2(b.net / vat); o.ds = b.ds.map(function (d) { return { t: d.t, a: round2(d.a / vat) }; }); o.code = cd; } } catch (e) { o.codes[cd] = '?'; }
  }
  /* Τα μεταφορικά τα δίνει ο κατάλογος. Αν δεν τα γράφει, κρατάμε όσα ξέραμε από το καλάθι του καταστήματος. */
  var q = ctx.look && ctx.look[it.vid], k = it.chk; if (!q && ctx.look === undefined) try { q = (await E.lookup([it.vid], ctx.loc))[it.vid]; } catch (e) { }
  if (q && q.ship) o.ship = q.ship; else if (k && k.loc === E.locKey(ctx.loc) && k.ship) { var r = k.cur !== 'EUR' && k.rate ? k.rate : 1; o.ship = { n: k.ship.n, p: k.ship.p === null ? null : round2(k.ship.p / r), ask: k.ship.ask }; } else if (k && k.loc === E.locKey(ctx.loc) && k.noship) o.noship = 1; else o.ship = { n: 'δεν τα γράφει', p: null, ask: 1 };
  return o;
};
E.check = function (shop, it, ctx) { return E.checkRaw(shop, it, ctx).then(function (o) { return unvat(shop, it, o, ctx); }); };
E.checkRaw = async function (shop, it, ctx) {
  if (shop.type === 'shopify') {
    if (E.web) return E.checkMcp(shop, it, ctx);
    if (E.cloud && !shop.klip) return E.checkMcp(shop, it, ctx).then(function (o) { if (!o.ship || !o.ship.ask) return o; return E.checkShopify(shop, it, { loc: ctx.loc, gap: ctx.gap, codes: [] }).then(function (x) { if (x.ship) o.ship = x.ship; if (x.noship) { o.noship = 1; delete o.ship; } return o; }).catch(function () { return o; }); });
    /* Αν το καλάθι του καταστήματος δεν απαντά, ρωτάμε την πύλη του Shopify */
    return E.checkShopify(shop, it, ctx).catch(function (e) { if (e.cart || shop.klip) throw e; return E.checkMcp(shop, it, ctx).catch(function (x) { throw x.cart ? x : e; }); });
  }
  return E.checkOther(shop, it, ctx);
};
/* Κατάστημα που γράφει τιμές χωρίς ΦΠΑ: από άλλη χώρα η ίδια λίστα έρχεται με τον ΦΠΑ μέσα. Αν ανέβηκαν όλες μαζί περίπου όσο ο ΦΠΑ, δεν ακρίβυναν: τον αφαιρούμε. */
function bare(st, shop, items, ctx) {
  if (shop.vat !== 'extra') return; var f = 1 + COUNTRY[ctx.loc.country][2], r = []; items.forEach(function (i) { var o = st.items[i.id]; if (o && o.price > 0) r.push(i.price / o.price); });
  r.sort(function (a, b) { return a - b; }); if (r.length && r[Math.floor(r.length / 2)] > Math.sqrt(f)) items.forEach(function (i) { i.price = round2(i.price / f); if (i.cmp) i.cmp = round2(i.cmp / f); arr(i.alts).concat(arr(i.packs)).forEach(function (x) { x.p = round2(x.p / f); }); });
}
function unvat(shop, it, o, ctx) {
  if (shop.vat !== 'extra' || !o || !o.page) return o; var f = 1 + COUNTRY[ctx.loc.country][2]; if (o.page / it.price < Math.sqrt(f)) return o;
  o.page = round2(o.page / f); o.net = round2(o.net / f); arr(o.ds).forEach(function (d) { d.a = round2(d.a / f); }); return o;
}
E.checkOther = function (shop, it, ctx) { return shop.type === 'woo' ? E.checkWoo(shop, it, ctx) : shop.type === 'magento' ? E.checkMagento(shop, it, ctx) : E.checkShopify(shop, it, ctx); };

/* Από την απάντηση του καλαθιού στην τελική τιμή σε ευρώ */
E.settle = function (shop, it, o, ctx) {
  var r = ctx.rate(o.cur), k = { at: E.now(), loc: E.locKey(ctx.loc), cur: o.cur, page: round2(o.page * r), net: round2(o.net * r), ds: o.ds.map(function (d) { return { t: d.t, a: round2(d.a * r) }; }), codes: o.codes, code: o.code, lp: it.price };
  if (o.cur !== 'EUR') { k.src = round2(o.net); k.rate = r; }
  if (o.min) k.min = o.min;
  var vat = shop.vat === 'extra' ? COUNTRY[ctx.loc.country][2] : 0;
  if (o.tax) k.tax = round2(o.tax * r);
  if (o.fee) k.fee = round2(o.fee * r);
  if (o.noship) k.noship = 1;
  if (o.ship) {
    var ask = o.ship.ask || (shop.shipAsk && !o.ship.p) ? 1 : 0;
    k.ship = { n: o.ship.n, p: ask ? null : round2(o.ship.p * r) }; if (ask) k.ship.ask = 1; if (o.ship.d) k.ship.d = o.ship.d;
  }
  if (o.shipAll) { k.shipAll = o.shipAll.map(function (s) { return { n: s.n, p: round2(s.p * r) }; }); k.z = str(ctx.loc.zip); }
  var sp = k.ship && k.ship.p !== null ? k.ship.p : 0;
  if (vat) { k.vat = round2((k.net + sp) * vat); k.vatp = Math.round(vat * 100); }
  k.total = round2(k.net + (k.fee || 0) + sp + (k.vat || 0));
  return k;
};

/*@SCAN*/
/* ================= κουπόνια και πληρωμές ================= */
var NOTCODE = /^(?:EUR|USD|GBP|PDF|LED|BMS|CAN|LCD|APP|VAT|DDP|FREE|SALE|NEW|YOUR|THE|AND|FOR|WITH|HERE|NOW|SCAN|READER|DECODER|COPY|CODE|CODES|COUPON|COUPONS|SHOP|QR|HTTPS?|DISCOUNT|APPLY|CHECKOUT|CART|SIGN|LOGIN|WIFI|IP\d\d|RS\d+|LIFEPO4|ORDER|ORDERS|GET|OFF|USE|ENTER|WELCOME|SEARCH|TRACK|YOU|ALL|NOTE|ISO\d*|UN38|HTML|CSS|SVG)$/;
E.findCodes = function (text) {
  var out = [], m, t = str(text), res = [
    /(?:codes?|coupons?|gutschein(?:code)?|rabattcode|voucher|promo|κωδικ[όο]ς?|κουπόνι)\s*(?:is|ist)?\s*[:：\-–]?\s*["'“”]?([A-Z0-9][A-Z0-9_\-]{2,19})(?![A-Za-z0-9])/gi,
    /(?:^|[\s"'>])([A-Z][A-Z0-9_\-]{2,17})\s+(?:Copy|COPY|Copied|Kopieren)\b/g
  ];
  res.forEach(function (re, i) {
    while ((m = re.exec(t))) {
      var c = m[1]; if (c !== c.toUpperCase() || !/[A-Z]/.test(c) || NOTCODE.test(c)) continue;
      if (!/\d/.test(c) && (c.length < 5 || i === 1)) continue;
      if (/^\d+(?:V|AH|KWH|W|A|PCS)$/.test(c)) continue;
      var w = t.slice(Math.max(0, m.index - 80), m.index + 90), p = /(\d{1,2})\s*%/.exec(w);
      out.push({ code: c, pct: p ? +p[1] : null });
    }
  });
  var s = {}; return out.filter(function (x) { if (s[x.code]) return false; s[x.code] = 1; return true; }).slice(0, 8);
};
E.findNews = function (text) {
  var m = /(?:subscri|newsletter|sign up|abonnier|εγγραφ)[^.!?]{0,110}?(\d{1,2})\s*%/i.exec(str(text)) || /(\d{1,2})\s*%\s*(?:off|rabatt)[^.!?]{0,60}(?:first order|erste bestellung|newsletter|subscri)/i.exec(str(text));
  return m ? +m[1] : null;
};
var PAYLABEL = { card: 'Κάρτα', paypal: 'PayPal', klarna: 'Klarna', bank: 'Κατάθεση', applepay: 'Apple Pay', googlepay: 'Google Pay', shoppay: 'Shop Pay', cod: 'Αντικαταβολή' };
E.PAYLABEL = PAYLABEL;
E.PAYORDER = ['card', 'bank', 'klarna', 'paypal', 'cod', 'googlepay', 'applepay', 'shoppay'];
function payFromIds(ids) {
  var o = [];
  ids.forEach(function (x) {
    x = str(x).toLowerCase();
    if (/klarna/.test(x)) o.push('klarna');
    else if (/paypal/.test(x)) o.push('paypal');
    else if (/bacs|bank ?transfer|banktransfer|wire/.test(x)) o.push('bank');
    else if (/\bcod\b|αντικαταβολ/.test(x)) o.push('cod');
    else if (/card|stripe|airwallex_main|viva|piraeus|eurobank|alpha|nbg|cardlink|paynl_payment_creditcard/.test(x)) o.push('card');
  });
  return uniq(o);
}
E.payFromIds = payFromIds;
E.findPay = function (html, cfg) {
  var o = [], h = str(html), m, re = /(?:aria-labelledby="pi-|\/(?:pi-)?|payment[^"]{0,40}\/)(klarna|paypal|visa|master(?:card)?|american_express|amex|apple[_-]?pay|google[_-]?pay|shop(?:ify)?[_-]?pay|bank[_ -]?transfer|maestro)[a-z_0-9-]*(?:"|\.(?:svg|png|webp|jpg))/gi;
  while ((m = re.exec(h))) { var x = m[1].toLowerCase().replace(/[_ -]/g, ''); o.push(/visa|master|americanexpress|amex|maestro/.test(x) ? 'card' : /^shop/.test(x) ? 'shoppay' : /^bank/.test(x) ? 'bank' : x); }
  var p = cfg && cfg.paymentInstruments; if (p) { if (p.applePayConfig) o.push('applepay', 'card'); if (p.googlePayConfig) o.push('googlepay'); if (p.shopifyPayConfig) o.push('shoppay'); if (p.paypalConfig) o.push('paypal'); }
  o = uniq(o);
  return E.PAYORDER.filter(function (x) { return o.indexOf(x) >= 0; });
};

/*@REST*/
/* ================= παλιές τιμές από το Internet Archive ================= */
E.archivePrice = function (html, vid) {
  /* Επιστρέφει {p, cur} από μια παλιά σελίδα προϊόντος */
  var h = str(html), m, offers = [];
  var re = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  function walk(x) {
    if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(walk); return; }
    if (/Offer/.test(str(x['@type']))) { var ps = arr(x.priceSpecification)[0] || x.priceSpecification || {}, p = E.money(x.price !== undefined ? x.price : x.lowPrice !== undefined ? x.lowPrice : ps.price); if (p) offers.push({ p: p, cur: x.priceCurrency || ps.priceCurrency, k: str(x.url) + ' ' + str(x.sku) + ' ' + str(x.name) }); }
    Object.keys(x).forEach(function (k) { if (k !== 'review' && k !== 'aggregateRating') walk(x[k]); });
  }
  while ((m = re.exec(h))) { try { walk(JSON.parse(m[1])); } catch (e) { } }
  if (vid) { var f = offers.filter(function (o) { return o.k.indexOf(str(vid)) >= 0; })[0]; if (f) return { p: f.p, cur: f.cur }; }
  /* Πολλές επιλογές με διαφορετικές τιμές και καμία δεν είναι σίγουρα η δική μας: καλύτερα κενό παρά λάθος */
  var ps = uniq(offers.map(function (o) { return o.p; })); if (ps.length > 1) return null; if (ps.length === 1) return { p: ps[0], cur: offers[0].cur };
  var pa = /<meta[^>]+(?:og|product):price:amount["'][^>]*content=["']([^"']+)/i.exec(h) || /content=["']([^"']+)["'][^>]+(?:og|product):price:amount/i.exec(h), pc = /<meta[^>]+(?:og|product):price:currency["'][^>]*content=["']([A-Z]{3})/i.exec(h);
  if (pa) { var v = E.money(pa[1]); if (v) return { p: v, cur: (pc && pc[1]) || (offers[0] && offers[0].cur) || null }; }
  return null;
};
E.archive = async function (st, it, ctx) {
  var u = it.url.split('?')[0], out = [];
  var r = await E.http({ method: 'GET', url: 'https://web.archive.org/cdx/search/cdx?url=' + encodeURIComponent(u) + '&output=json&fl=timestamp&filter=statuscode:200&collapse=timestamp:6&from=20250101&limit=40', headers: {}, jar: 'archive', tries: 3, slow: 1 });
  var list; try { list = JSON.parse(r.text || '[]').slice(1).map(function (x) { return x[0]; }); } catch (e) { throw new Error('Το αρχείο δεν απάντησε'); }
  if (list.length > 8) { var st = (list.length - 1) / 7, pick = []; for (var i = 0; i < 8; i++) pick.push(list[Math.round(i * st)]); list = uniq(pick); }
  for (var j = 0; j < list.length; j++) {
    try {
      var h = await E.http({ method: 'GET', url: 'https://web.archive.org/web/' + list[j] + 'id_/' + u, headers: {}, jar: 'archive', tries: 2, slow: 1 });
      var p = h.status === 200 ? E.archivePrice(h.text, it.vid) : null;
      /* Μετρά μόνο αν είναι στο ίδιο νόμισμα με σήμερα. Αλλιώς είναι τιμή για άλλη χώρα και δεν συγκρίνεται. */
      if (p && p.p && (!p.cur || p.cur === it.cur)) { var ts = list[j], day = Math.floor(Date.UTC(+ts.slice(0, 4), +ts.slice(4, 6) - 1, +ts.slice(6, 8)) / DAY), rt = E.rateAt(st, it.cur, day); if (sane(p.p, it.kwh, rt)) out.push([day, round2(p.p * rt), null, 1]); }
    } catch (e) { }
    if (ctx.onStep) ctx.onStep(j + 1, list.length);
    await sleep(E.fast ? 1 : 1500);
  }
  E.mergeHistory(st, it.id, out); (st.arch = st.arch || {})[it.id] = { at: E.now(), found: list.length, n: out.length };
  return { found: list.length, points: out };
};

/* ================= κατάσταση και ιστορικό ================= */
E.newState = function () { return { v: 1, fx: { USD: 1.0597, date: '2026-12-30' }, shops: {}, items: {}, hist: {}, watch: {}, settings: {}, lastRefresh: 0 }; };
E.DEFAULTS = { theme: 'system', country: 'GR', city: '', zip: '', inv: 0, invb: '', unv: false, cat: '16', sort: 'total', stockOnly: true, kits: false, notify: true, minDrop: 20, best: true, fresh: true, everyH: 12, off: {} };
E.settings = function (st) { var o = {}; for (var k in E.DEFAULTS) o[k] = st.settings && st.settings[k] !== undefined ? st.settings[k] : E.DEFAULTS[k]; return o; };

/* Σημείο ιστορικού: [ημέρα, τιμή σελίδας €, τελική € ή null, 0=δική μας μέτρηση 1=αρχείο] */
E.addPoint = function (st, id, day, page, total) {
  var h = st.hist[id] || (st.hist[id] = []), l = h[h.length - 1], p = [day, round2(page), total === null || total === undefined ? null : round2(total), 0];
  if (l && l[0] === day && !l[3]) { if (p[2] === null) p[2] = l[2]; h[h.length - 1] = p; return; }
  h.push(p);
  /* Μέρες χωρίς αλλαγή ανάμεσα σε ίδιες τιμές δεν χρειάζονται */
  var n = h.length; if (n >= 3 && !h[n - 2][3] && !h[n - 3][3] && h[n - 2][1] === p[1] && h[n - 3][1] === p[1] && h[n - 2][2] === p[2] && h[n - 3][2] === p[2]) h.splice(n - 2, 1);
  if (h.length > 900) h.splice(0, h.length - 900);
};
E.mergeHistory = function (st, id, pts) {
  var h = st.hist[id] || [], days = {}; h.forEach(function (p) { days[p[0]] = 1; });
  pts.forEach(function (p) { if (!days[p[0]]) { h.push(p); days[p[0]] = 1; } });
  h.sort(function (a, b) { return a[0] - b[0]; }); st.hist[id] = h;
};
/* Συγκρίνουμε ό,τι θα πλήρωνες: οι δικές μας μετρήσεις είναι τελικές τιμές, στις παλιές τιμές σελίδας προσθέτουμε τα σημερινά μεταφορικά και ΦΠΑ */
E.stats = function (st, it, v) {
  var h = arr(st.hist[it.id]); if (!h.length) return null;
  var a = h.map(function (p) { var own = p[2] !== null && p[2] !== undefined; return { d: p[0], own: own, v: own ? p[2] : p[3] ? round2((p[1] + (v.ship || 0)) * (1 + (v.vatp || 0) / 100)) : null, page: p[1], arch: !!p[3] }; }).filter(function (x) { return x.v !== null; });
  if (!a.length) return null; var lo = a[0], hi = a[0], ap = a.filter(function (x) { return x.arch; });
  a.forEach(function (x) { if (x.v <= lo.v) lo = x; if (x.v > hi.v) hi = x; });
  var span = a[a.length - 1].d - a[0].d;
  return { n: a.length, lo: lo.v, loDay: lo.d, hi: hi.v, hiDay: hi.d, first: a[0].d, span: span, arch: ap.length, archHi: ap.length ? Math.max.apply(null, ap.map(function (x) { return x.page; })) : null, good: a.length >= 3 && span >= 20 };
};
/* Πόσο καλή είναι η σημερινή τιμή σε σχέση με όσες έχουμε δει: 1 (ψηλά) έως 5 (στο χαμηλότερο) */
E.level = function (st, it, v) {
  var s = E.stats(st, it, v); if (!s || !s.good || v.state === 'page' || s.hi < s.lo * 1.01) return null;
  var lo = Math.min(s.lo, v.total), hi = Math.max(s.hi, v.total); return Math.max(1, Math.min(5, 1 + Math.round((hi - v.total) / (hi - lo) * 4)));
};
/* Ίδιο μοντέλο σε άλλα καταστήματα */
E.modelKey = function (it) {
  var t = norm(it.name + ' ' + it.title), m = /\b(se-?f\d+)[ -]*(max|pro-?c|c)?\b/.exec(t) || /\b(se-?g5\.1)[ -]*(pro-?b)?\b/.exec(t) || /\b(fl[ab]s?48\d{3})()/.exec(t) || /\b(hope ?\d+)()/.exec(t) || /\b(seplos)\b.*?\b(v4|v3|3\.0)\b/.exec(t) || /\b(pytes v16)( lite)?/.exec(t);
  return m ? (m[1].replace(/[ -]/g, '') + (m[2] || '').replace(/[ -]/g, '')) + '|' + Math.round(it.kwh) : null;
};
E.sameModel = function (st, it) {
  var k = E.modelKey(it), set = E.settings(st); if (!k) return [];
  return Object.keys(st.items).map(function (id) { return st.items[id]; }).filter(function (x) { return x.id !== it.id && x.stock && !set.off[x.shop] && E.modelKey(x) === k; }).map(function (x) { var sh = E.shopById(st, x.shop); return { it: x, shop: sh, v: E.view(st, x, sh) }; }).filter(function (x) { return !x.v.noship; }).sort(function (a, b) { return a.v.total - b.v.total; }).slice(0, 5);
};

var RE_PAL = /παλέτα|pallet|freight/i;
/* Ίδια τιμή λίστας με εκείνη που είχε όταν ελέγξαμε το καλάθι; */
function samePrice(it, k) { return k.lp === undefined || Math.abs(k.lp - it.price) < Math.max(0.5, it.price * 0.001); }
E.view = function (st, it, shop) {
  /* Ό,τι χρειάζεται η οθόνη για μια μπαταρία. state: cart = από το καλάθι, est = άλλαξε η τιμή και δεν ελέγχθηκε ακόμα, page = μόνο τιμή σελίδας */
  shop = shop || {}; var set = E.settings(st), k = it.chk, ok = k && k.loc === E.locKey(set) && k.total !== undefined, o = { page: 0, net: 0, ds: [], ship: null, ask: false, noship: false, vat: 0, tax: 0, fee: 0, state: 'page' };
  if (ok) {
    var same = samePrice(it, k), q = same ? 1 : it.price / k.lp, adj = k.cur !== 'EUR' && k.rate ? E.rate(st, k.cur) / k.rate : 1, rec = st.shops[it.shop] || {};
    o.state = same ? 'cart' : 'est'; o.page = k.page * adj * q; o.net = k.net * adj * q; o.tax = (k.tax || 0) * adj * q; o.fee = (k.fee || 0) * adj;
    o.ds = arr(k.ds).map(function (d) { return { t: d.t, a: round2(d.a * adj * q) }; });
    if (k.ship) { o.shipName = k.ship.n; o.shipDesc = k.ship.d; if (k.ship.ask) o.ask = true; else o.ship = k.ship.p * adj; }
    if (k.shipAll) {
      o.shipAll = k.shipAll.map(function (s) { return { n: s.n, p: round2(s.p * adj) }; });
      /* Η παλέτα κοστίζει αλλιώς σε κάθε περιοχή. Για άλλον Τ.Κ. από αυτόν που ελέγχθηκε μετράμε τον courier, που έχει μία τιμή για όλη την Ελλάδα. */
      if (k.z !== E.spot(set).zip) { var cour = o.shipAll.filter(function (s) { return !RE_PAL.test(s.n); }); if (RE_PAL.test(o.shipName) && !o.ask) { if (cour.length) { o.ship = cour[0].p; o.shipName = cour[0].n; o.less = 1; } else o.pal = 1; } if (cour.length) o.shipAll = cour; }
    }
    if (k.noship) o.noship = true; if (k.min) o.min = k.min; o.code = k.code; o.at = Math.max(k.at, rec.same || 0); o.vatp = k.vatp || 0;
    if (k.cur !== 'EUR') { o.cur = k.cur; o.src = round2(k.src * q); }
  } else { o.page = o.net = it.price * E.rate(st, it.cur); if (shop.gr || shop.shipAsk) o.ask = true; o.vatp = shop.vat === 'extra' ? Math.round(COUNTRY[set.country][2] * 100) : 0; }
  if (o.vatp) o.vat = round2((o.net + (o.ship || 0)) * o.vatp / 100);
  o.total = round2(o.net + o.fee + (o.ship || 0) + o.vat);
  ['page', 'net', 'tax', 'fee'].forEach(function (x) { o[x] = round2(o[x]); }); if (o.ship !== null) o.ship = round2(o.ship);
  o.save = round2(o.page + o.tax - o.net); if (o.save < 0.5) o.save = 0;
  o.off = o.save ? Math.max(1, Math.round(o.save / o.page * 100)) : 0;
  o.perKwh = o.total / it.kwh;
  return o;
};
E.rate = function (st, cur) { if (!cur || cur === 'EUR') return 1; var x = st.fx && st.fx[cur]; return x ? 1 / x : cur === 'USD' ? 1 / 1.0597 : NaN; };
/* Μέση ισοτιμία ευρώ-δολαρίου ανά μήνα (ΕΚΤ), για παλιές τιμές σε δολάρια */
var FXM = { '2025-01': 1.0354, '2025-02': 1.0413, '2025-03': 1.0807, '2025-04': 1.1214, '2025-05': 1.1278, '2025-06': 1.1516, '2025-07': 1.1677, '2025-08': 1.1631, '2025-09': 1.1732, '2025-10': 1.1630, '2025-11': 1.1560, '2025-12': 1.1709, '2026-01': 1.1738, '2026-02': 1.1824, '2026-03': 1.1558, '2026-04': 1.1706, '2026-05': 1.1673, '2026-06': 1.1518, '2026-07': 1.1417, '2026-08': 1.1593, '2026-09': 1.1513, '2026-10': 1.1202, '2026-11': 1.1064, '2026-12': 1.0760 };
E.rateAt = function (st, cur, day) { if (cur === 'USD') { var k = E.dayDate(day).toISOString().slice(0, 7); if (FXM[k]) return 1 / FXM[k]; } return E.rate(st, cur); };

E.loadFx = async function (st) {
  if (st.fx && st.fx.at && E.now() - st.fx.at < 6 * HOUR) return;
  var o = null;
  if (!E.web) try {
    var r = await E.http({ method: 'GET', url: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', headers: {}, jar: 'ecb' }), m, re = /currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g, x = { at: E.now() }, d = /time=['"](\d{4}-\d\d-\d\d)['"]/.exec(r.text);
    if (d) x.date = d[1]; while ((m = re.exec(r.text))) x[m[1]] = parseFloat(m[2]); if (x.USD) o = x;
  } catch (e) { }
  if (!o) try {
    /* Δεύτερη πηγή με τις ίδιες ισοτιμίες της ΕΚΤ */
    var j = (await E.json({ method: 'GET', url: 'https://api.frankfurter.dev/v1/latest?base=EUR', headers: { 'Accept': 'application/json' }, jar: 'ecb' })).data;
    if (j && j.rates && j.rates.USD) { o = { at: E.now(), date: j.date }; for (var c in j.rates) o[c] = j.rates[c]; }
  } catch (e) { }
  if (o && o.USD > 0.7 && o.USD < 1.8) st.fx = o;
};

/* ================= ανανέωση ================= */
function pool(jobs, n) {
  var i = 0; function next() { if (i >= jobs.length) return Promise.resolve(); var j = jobs[i++]; return Promise.resolve().then(j).catch(function () { }).then(next); }
  var w = []; for (var k = 0; k < Math.min(n, jobs.length); k++) w.push(next()); return Promise.all(w);
}
E.pool = pool;
E.shopList = function (st) {
  var all = root.SHOPS.slice(), set = E.settings(st);
  root.CANDIDATES.forEach(function (c) { var s = st.shops[c.id]; if (s && s.joined) all.push(c); });
  arr(st.custom).forEach(function (c) { all.push(c); });
  return all.filter(function (s) { return !set.off[s.id] && (set.unv || !s.unv); });
};
E.shopById = function (st, id) { return root.SHOPS.concat(root.CANDIDATES, arr(st.custom)).filter(function (s) { return s.id === id; })[0]; };

E.mergeItems = function (st, shop, items, ts) {
  /* Ενώνει τη νέα λίστα με όσα ξέρουμε ήδη. Ό,τι χάθηκε από το κατάστημα σημειώνεται, δεν σβήνεται. */
  var ids = {}, added = [];
  items.forEach(function (n) {
    ids[n.id] = 1; var o = st.items[n.id];
    if (o) {
      var vid0 = o.vid;
      ['title', 'variant', 'url', 'img', 'th', 'price', 'cmp', 'cur', 'stock', 'alts', 'packs', 'kit', 'gr', 'sku', 'pid', 'vid', 'kwh', 'ah', 'brand'].forEach(function (k) { if (n[k] === undefined) delete o[k]; else o[k] = n[k]; });
      if (!o.nm) o.name = n.name;
      if (vid0 !== undefined && vid0 !== (n.vid || null)) delete o.chk;
      if (n.spec) { var s = {}; for (var a in o.spec || {}) s[a] = o.spec[a]; for (var b in n.spec) s[b] = n.spec[b]; o.spec = s; }
      if (n.spAt) o.spAt = n.spAt;
      if (o.fix) { o.spec = o.spec || {}; for (var f in o.fix) { if (o.fix[f] === null) delete o.spec[f]; else o.spec[f] = o.fix[f]; } }
      o.seen = ts; delete o.gone;
    } else { n.first = ts; n.seen = ts; st.items[n.id] = n; added.push(n.id); }
  });
  Object.keys(st.items).forEach(function (id) { var o = st.items[id]; if (o.shop === shop.id && !ids[id]) { if (!o.gone) o.gone = ts; o.stock = false; if (ts - o.gone > 45 * DAY && !(st.watch[id] && st.watch[id].on)) { delete st.items[id]; delete st.hist[id]; } } });
  return added;
};

/* Κουπόνια, τρόποι πληρωμής και τσεκάκι έκπτωσης ενός καταστήματος */
function ownText(tx) { var m = /(?:you may also like|related products|recently viewed|people also b|customers also|frequently bought|ähnliche produkte|das könnte|customer reviews|σχετικά προϊόντα|μπορεί να σας)/i.exec(tx.slice(1500)); return m ? tx.slice(0, m.index + 1500) : tx; }
function fillSpec(it, tx) { var sp = E.spec(ownText(tx), it.title, it); it.spec = it.spec || {}; for (var q in sp) if (it.spec[q] === undefined && !(it.fix && it.fix[q] === null)) it.spec[q] = sp[q]; }
E.scanShop = async function (st, shop, rec, items, ctx) {
  var html = '', base = 'https://' + shop.host, H = shopHeaders(shop, ctx.loc), found = [], pages = [];
  if (shop.type === 'shopify') { pages.push(base + '/'); if (shop.page && items.length) pages.push(items[0].url.split('?')[0]); if (shop.page && items.length > 1) pages.push(items[items.length - 1].url.split('?')[0]); }
  else if (shop.type === 'woo' && !shop.gr) { pages.push(base + '/'); }
  var klip = null;
  for (var i = 0; i < pages.length; i++) {
    try {
      var r = await E.http({ method: 'GET', url: pages[i], headers: H, jar: shop.id }); if (r.status !== 200) continue;
      html += r.text; var tx = E.text(r.text); found = found.concat(E.findCodes(tx)); if (!rec.news) { var nw = E.findNews(tx); if (nw) rec.news = nw; }
      if (shop.klip && !klip) { var ks = E.klipFind(r.text).filter(function (k) { return k.auto; }).sort(function (a, b) { return b.v - a.v; }); klip = ks[0] || null; }
      if (i > 0 && items.length) { var tgt = i === 1 ? items[0] : items[items.length - 1]; fillSpec(tgt, tx); tgt.rich = E.now(); }
    } catch (e) { }
    await sleep(ctx.gap);
  }
  var cfg = null; if (shop.type === 'shopify') { try { cfg = (await E.json({ method: 'GET', url: base + '/payments/config', headers: H, jar: shop.id })).data; } catch (e) { } }
  var pay = E.findPay(html, cfg); if (pay.length) rec.pay = E.PAYORDER.filter(function (x) { return pay.indexOf(x) >= 0 || arr(shop.pay).indexOf(x) >= 0; });
  if (html) { rec.klip = klip; rec.scan = E.now(); }
  var old = rec.codes || {}, now = E.now();
  arr(shop.codes).forEach(function (c) { if (!old[c]) old[c] = { src: 'known', seen: now }; });
  found.forEach(function (f) { old[f.code] = old[f.code] || { src: 'site', first: now }; old[f.code].seen = now; old[f.code].src = 'site'; if (f.pct) old[f.code].pct = f.pct; });
  Object.keys(old).forEach(function (c) { if (old[c].src !== 'known' && now - (old[c].seen || 0) > 40 * DAY) delete old[c]; });
  rec.codes = old;
};
/* Γράφει το αποτέλεσμα ενός καλαθιού στη μπαταρία, στα κουπόνια και στο ιστορικό */
E.accept = function (st, shop, rec, it, o, ctx, stamp) {
  var nk = E.settle(shop, it, o, ctx), now = E.now(); it.chk = nk; delete it.chkErr; rec.codes = rec.codes || {};
  if (o.pay && o.pay.length) rec.pay = E.PAYORDER.filter(function (x) { return o.pay.indexOf(x) >= 0; });
  Object.keys(o.codes).forEach(function (c) {
    var cr = rec.codes[c] = rec.codes[c] || { src: 'site', seen: now }, r = o.codes[c]; if (r === '?') return;
    /* Αν στον ίδιο γύρο έπιασε σε άλλη μπαταρία, μένει «τρέχει» */
    var still = r === 'no' && (cr.st === 'ok' || cr.st === 'auto') && (cr.tested === stamp || Object.keys(st.items).some(function (id) { var x = st.items[id]; return x.shop === shop.id && x.id !== it.id && x.stock && x.chk && x.chk.code === c; }));
    if (!still) cr.st = r; cr.tested = stamp; cr.at = now;
  });
  nk.ds.forEach(function (d) {
    if (!d.t || d.t === nk.code) return;
    var cr = rec.codes[d.t] = rec.codes[d.t] || { src: 'auto', first: now }; cr.st = 'auto'; cr.seen = cr.at = now; cr.tested = stamp; cr.pct = Math.round(d.a / nk.page * 1000) / 10 || cr.pct;
  });
  if (nk.code && rec.codes[nk.code]) rec.codes[nk.code].pct = Math.round((1 - nk.net / nk.page) * 1000) / 10;
  if (!nk.noship && !nk.min) E.addPoint(st, it.id, E.day(now), nk.page, nk.total);
  return nk;
};
/* Ξαναελέγχει τώρα μία μπαταρία στο καλάθι του καταστήματός της */
E.canCheck = function (shop) { return !!shop && !(E.web && (shop.type !== 'shopify' || shop.klip)); };
E.refreshOne = async function (st, id) {
  var it = st.items[id], shop = it && E.shopById(st, it.shop); if (!shop || !E.canCheck(shop)) return null; var set = E.settings(st), rec = st.shops[shop.id] || (st.shops[shop.id] = {}), ctx = { loc: E.spot(set), gap: E.fast ? 0 : 120, rate: function (c) { return E.rate(st, c); } };
  await E.loadFx(st);
  try {
    var o = await E.check(shop, it, { loc: ctx.loc, gap: ctx.gap, codes: E.codesToTry(rec), klip: rec.klip || null });
    if (o.cur === it.cur && Math.abs(o.page - it.price) > 0.5) it.price = o.page;
    it.stock = true; return E.accept(st, shop, rec, it, o, ctx, E.now());
  } catch (e) { it.chkErr = str(e.message).slice(0, 170); if (e.cart && /sold out|εξαντλ|out of stock|not enough|unavailable|not available|niet (?:op )?voorra/i.test(it.chkErr)) it.stock = false; throw e; }
};
/* Διαβάζει τη σελίδα του προϊόντος για όσα λείπουν (ρεύμα, βάρος, διαστάσεις, κουπόνια) */
E.enrich = async function (st, id) {
  var it = st.items[id], shop = it && E.shopById(st, it.shop); if (!shop || E.web || shop.type !== 'shopify' || (it.rich && E.now() - it.rich < 6 * DAY)) return false;
  var set = E.settings(st), r = await E.http({ method: 'GET', url: it.url, headers: shopHeaders(shop, set), jar: shop.id }); if (r.status !== 200) return false;
  var tx = E.text(r.text), rec = st.shops[shop.id] || (st.shops[shop.id] = {}); fillSpec(it, tx); it.rich = E.now(); rec.codes = rec.codes || {};
  E.findCodes(ownText(tx)).forEach(function (f) { var c = rec.codes[f.code] = rec.codes[f.code] || { src: 'site', first: E.now() }; c.seen = E.now(); if (f.pct && !c.pct) c.pct = f.pct; });
  return true;
};
/* Στο web δεν δείχνουμε παλιά τιμή σαν σημερινή: ό,τι διαβάζει ο browser φαίνεται για μία ημέρα, ό,τι φέρνει ο server για τρεις */
function aged(st, sh, it) { var r = st.shops[sh.id] || {}, own = E.canCheck(sh), t = own ? r.at || 0 : Math.max(r.ok === false ? 0 : r.at || 0, it.chk && it.chk.at || 0); return E.now() - t > (own ? 1 : 3) * DAY; }
/* Η λίστα μιας κατηγορίας όπως τη βλέπει η οθόνη, χωρίς διπλές καταχωρίσεις του ίδιου καταστήματος */
E.visible = function (st, cat, opt) {
  opt = opt || {}; var set = E.settings(st), all = [], seen = {};
  Object.keys(st.items).forEach(function (id) {
    var it = st.items[id], sh = E.shopById(st, it.shop); if (!sh || set.off[it.shop] || (sh.unv && !set.unv) || E.catOf(it.kwh) !== cat || (it.kit && !set.kits) || (!it.stock && (it.gone || !opt.sold)) || (E.web && !opt.old && aged(st, sh, it))) return;
    all.push({ it: it, shop: sh, v: E.view(st, it, sh) });
  });
  var by = opt.sort || set.sort;
  function low(x) { return (x.shop.unv ? 8 : 0) + (x.it.stock ? 0 : 4) + (x.v.noship ? 2 : 0) + (x.v.min ? 1 : 0); }
  all.sort(function (a, b) {
    var d = low(a) - low(b); if (d) return d;
    if (by === 'kwh') d = a.v.perKwh - b.v.perKwh;
    else if (by === 'off') d = b.v.off - a.v.off;
    else if (by === 'amps') d = (E.amps(b.it) || 0) - (E.amps(a.it) || 0);
    return d || a.v.total - b.v.total;
  });
  return all.filter(function (x) {
    var k = [x.it.shop, Math.round(x.it.kwh * 2), Math.round(x.v.total), x.it.kit ? 1 : 0, x.it.brand, (x.it.spec || {}).dim || ''].join('|'), w = st.watch[x.it.id] && st.watch[x.it.id].on;
    if (seen[k] && !w) return false; seen[k] = 1; return true;
  });
};
E.codesToTry = function (rec) {
  /* Οι αυτόματες εκπτώσεις δεν είναι κωδικοί, δεν έχει νόημα να τις γράψουμε στο ταμείο */
  var o = rec.codes || {}; return Object.keys(o).filter(function (c) { return o[c].src !== 'auto' && /^[A-Za-z0-9_\-]{3,20}$/.test(c); }).sort(function (a, b) { var r = { ok: 0, auto: 1 }; return (r[o[a].st] === undefined ? 2 : r[o[a].st]) - (r[o[b].st] === undefined ? 2 : r[o[b].st]) || (o[b].seen || 0) - (o[a].seen || 0); }).slice(0, 5);
};

/* Οι κανόνες του Shopify θέλουν οι τιμές του να διαβάζονται ζωντανά για αυτόν που αγοράζει, όχι να μαζεύονται και να δημοσιεύονται. Γι' αυτό ο server ελέγχει καλάθια μόνο όπου λέει το E.only, και από τα υπόλοιπα κρατά μόνο τα κουπόνια που γράφει η σελίδα τους. */
E.only = null;
function lite(shop) { return !!(E.cloud && E.only && !E.only(shop)); }
/* opts: {mode:'open'|'manual'|'bg', focus:'16', cat:'16' = έλεγξε μόνο αυτή την κατηγορία, on:function(ev)} */
E.refresh = async function (st, opts) {
  opts = opts || {}; var on = opts.on || function () { }, set = E.settings(st), loc = E.spot(set), t0 = E.now(), today = E.day(t0);
  /* Τα χαρακτηριστικά δεν αλλάζουν, οπότε τα ξαναδιαβάζουμε μία φορά την εβδομάδα */
  function have(id) { var it = st.items[id]; return !!it && !!it.spAt && E.now() - it.spAt < 7 * DAY; }
  var ctx = { loc: loc, gap: E.fast ? 0 : 160, have: have, rate: function (c) { return E.rate(st, c); } }, shops = E.shopList(st), added = [], drops = [], done = 0, okN = 0, first = !st.lastRefresh;
  var focus = opts.focus || set.cat, before = {}, joined = [], brands = [], known = {}; Object.keys(st.items).forEach(function (id) { known[str(st.items[id].brand).toLowerCase()] = 1; });
  Object.keys(st.items).forEach(function (id) { var it = st.items[id], sh = E.shopById(st, id.split(':')[0]), v = it.stock && E.view(st, it, sh); if (v && !v.ask) before[id] = v.total; });
  var was = E.snap(st);
  await E.loadFx(st);
  if (E.pull) { try { await E.pull(st); shops = E.shopList(st); } catch (e) { } }
  on({ t: 'start', n: shops.length });

  async function oneShop(shop) {
    var rec = st.shops[shop.id] || (st.shops[shop.id] = {}), items = [];
    try {
      /* Στο web όσα καταστήματα δεν διαβάζονται από browser έρχονται έτοιμα από τον ωριαίο έλεγχο */
      if (E.web && (shop.type !== 'shopify' || shop.klip)) { if (rec.ok === undefined) { rec.ok = false; rec.err = 'περιμένω τον έλεγχο του server'; } if (rec.ok) okN++; done++; on({ t: 'shop', shop: shop.id, ok: rec.ok, done: done, n: shops.length }); return; }
      if (lite(shop)) {
        if (!rec.scan || E.now() - rec.scan > 3 * HOUR) { var ls = []; if (shop.page) try { ls = (await E.list(shop, ctx)).items.filter(function (i) { return i.stock && !i.kit; }); } catch (e) { } await E.scanShop(st, shop, rec, ls, ctx); if (!rec.scan || E.now() - rec.scan > HOUR) throw new Error('δεν απάντησε'); }
        rec.at = E.now(); rec.ok = true; rec.lite = 1; delete rec.err; okN++; done++; on({ t: 'shop', shop: shop.id, ok: true, done: done, n: shops.length }); return;
      }
      /* Λίστα που διαβάστηκε πριν λίγο δεν ξαναδιαβάζεται όταν απλώς αλλάζεις κατηγορία */
      var l, ts = E.now(), near = opts.cat && opts.mode === 'open' && rec.ok && ts - (rec.at || 0) < 10 * 60000;
      if (near) items = Object.keys(st.items).map(function (id) { return st.items[id]; }).filter(function (i) { return i.shop === shop.id && !i.gone; }); else {
      l = await E.list(shop, ctx); ts = E.now(); if (!l.seen) throw new Error('άδεια λίστα');
      bare(st, shop, l.items, ctx); if (E.cloud && shop.geo) l.items.forEach(function (n) { var o = st.items[n.id]; if (o && o.chk && o.price) { n.price = o.price; n.cur = o.cur; n.cmp = null; } });
      var ad = E.mergeItems(st, shop, l.items, ts); if (rec.at) added = added.concat(ad); else ad.forEach(function (id) { st.items[id].first = 0; });
      rec.at = ts; rec.ok = true; rec.n = l.items.length; delete rec.err; okN++;
      ad.forEach(function (id) { var b = str(st.items[id].brand).toLowerCase(); if (b && !known[b]) { known[b] = 1; if (st.items[id].first) brands.push(st.items[id].brand); } });
      items = l.items.map(function (x) { return st.items[x.id]; }); items.forEach(function (it) { E.addPoint(st, it.id, today, round2(it.price * ctx.rate(it.cur)), null); });
      }
    } catch (e) { rec.ok = false; rec.err = str(e.message).slice(0, 90); rec.errAt = E.now(); }
    on({ t: 'list', shop: shop.id, ok: rec.ok });
    if (rec.ok) {
      var live = items.filter(function (i) { return i.stock && (set.kits || !i.kit) && (!opts.cat || E.catOf(i.kwh) === opts.cat || (st.watch[i.id] && st.watch[i.id].on)); });
      if (!rec.scan || E.now() - rec.scan > (opts.mode === 'open' ? 3 : 1) * HOUR || (shop.klip && rec.klip === undefined)) { if (E.web) { rec.codes = rec.codes || {}; arr(shop.codes).forEach(function (c) { if (!rec.codes[c]) rec.codes[c] = { src: 'known', seen: E.now() }; }); } else await E.scanShop(st, shop, rec, live, ctx); }
      await verify(shop, rec, live);
    }
    done++; on({ t: 'shop', shop: shop.id, ok: rec.ok, done: done, n: shops.length });
  }

  var lk = E.locKey(loc);
  /* Πόσες ώρες εμπιστευόμαστε έναν έλεγχο καλαθιού πριν τον ξανακάνουμε */
  function keep(shop, it) {
    if (opts.mode === 'all' || (E.cloud && shop.geo)) return 60000;
    var f = E.catOf(it.kwh) === focus || (st.watch[it.id] && st.watch[it.id].on);
    if (opts.mode === 'manual') return (shop.stable ? 4 : f ? 0.1 : 2) * HOUR;
    if (opts.mode === 'bg') return (shop.stable ? 20 : 3) * HOUR;
    return (shop.stable ? 20 : f ? 3 : 14) * HOUR;
  }
  function fresh(shop, it) { var k = it.chk; return !!k && k.loc === lk && k.total !== undefined && samePrice(it, k) && E.now() - k.at < keep(shop, it); }
  function failed(it, e) {
    it.chkErr = str(e.message).slice(0, 170);
    if (/sold out|εξαντλ|out of stock|not enough|unavailable|not available|niet (?:op )?voorra/i.test(it.chkErr)) it.stock = false;
  }
  async function verify(shop, rec, live) {
    live.sort(function (a, b) { var wa = st.watch[a.id] && st.watch[a.id].on ? 0 : 1, wb = st.watch[b.id] && st.watch[b.id].on ? 0 : 1, fa = E.catOf(a.kwh) === focus ? 0 : 1, fb = E.catOf(b.kwh) === focus ? 0 : 1; return wa - wb || fa - fb || a.price - b.price; });
    var tries = 0, i, o;
    if (shop.type === 'magento') {
      var todo = live.filter(function (it) { return !fresh(shop, it); }).slice(0, opts.mode === 'open' ? 15 : 90);
      for (i = 0; i < todo.length && tries < 2; i += 3) {
        var g = todo.slice(i, i + 3);
        try { (await E.checkMagentoMany(shop, g, { loc: loc })).forEach(function (x, n) { if (x instanceof Error) failed(g[n], x); else E.accept(st, shop, rec, g[n], x, ctx, t0); on({ t: 'item', id: g[n].id }); }); } catch (e) { tries++; rec.cartErr = str(e.message).slice(0, 90); }
        await sleep(ctx.gap * 5);
      }
      return;
    }
    var codes = E.codesToTry(rec), same = null, look;
    if ((E.web || (E.cloud && shop.type === 'shopify' && !shop.klip)) && live.length) { look = {}; try { look = await E.lookup(live.filter(function (x) { return !x.chk || x.chk.loc !== lk || !x.chk.ship || E.now() - x.chk.at > 2 * DAY; }).map(function (x) { return x.vid; }), loc); } catch (e) { } }
    for (i = 0; i < live.length && tries < 3; i++) {
      var it = live[i], k = it.chk, fr = fresh(shop, it);
      /* Ένα δείγμα ανά κατάστημα δείχνει αν ισχύουν ακόμα οι ίδιοι όροι. Αν άλλαξαν, ελέγχονται όλα ξανά. */
      if (fr && (same === true || (same === null && shop.stable))) continue;
      try {
        o = await E.check(shop, it, { loc: loc, gap: ctx.gap, codes: codes, klip: rec.klip || null, look: look });
        var nk = E.accept(st, shop, rec, it, o, ctx, t0); tries = 0; delete rec.cartErr;
        if (same === null) { same = !!k && k.total !== undefined && k.loc === lk && Math.abs((k.net / k.page) - (nk.net / nk.page)) < 0.002 && !!k.noship === !!nk.noship && Math.abs((k.ship ? k.ship.p || 0 : -1) - (nk.ship ? nk.ship.p || 0 : -1)) < 1; if (same) rec.same = E.now(); }
        on({ t: 'item', id: it.id });
      } catch (e) { failed(it, e); if (!e.cart) { tries++; rec.cartErr = str(e.message).slice(0, 90); } }
      await sleep(ctx.gap);
    }
    /* Αυτόματη έκπτωση που δεν υπάρχει πια σε κανένα καλάθι έχει λήξει */
    var liveDs = {}; Object.keys(st.items).forEach(function (id) { var x = st.items[id]; if (x.shop === shop.id && x.stock && x.chk) arr(x.chk.ds).forEach(function (d) { liveDs[d.t] = 1; }); });
    Object.keys(rec.codes || {}).forEach(function (c) { if (rec.codes[c].src === 'auto') rec.codes[c].st = liveDs[c] ? 'auto' : 'no'; });
  }

  await pool(shops.map(function (s) { return function () { return oneShop(s); }; }), 6);

  /* Κάθε εβδομάδα: άλλα καταστήματα που ίσως άρχισαν να στέλνουν */
  var guest = E.web && !set.unv;
  if (!guest && (opts.mode !== 'open' || E.now() - (st.lastScout || 0) > 7 * DAY)) { if (E.now() - (st.lastScout || 0) > 6 * DAY && okN) { try { var nj = await E.scout(st, ctx, focus); st.lastScout = E.now(); nj.forEach(function (x) { added = added.concat(x.items); joined.push(x.shop); on({ t: 'joined', shop: x.shop }); }); } catch (e) { } } }

  Object.keys(st.items).forEach(function (id) {
    var it = st.items[id], sh = E.shopById(st, it.shop); if (!it.stock || !before[id] || !sh) return; var v = E.view(st, it, sh);
    if (v.state === 'cart' && !v.noship && v.total < before[id] - 0.5) drops.push({ id: id, from: before[id], to: v.total });
  });
  if (okN) st.lastRefresh = E.now(); if (opts.mode === 'bg') st.lastBg = E.now();
  /* Νέοι πωλητές από τον επίσημο κατάλογο του Shopify, μία φορά τη μέρα */
  /* Αν το κάνει ήδη ο έλεγχος στο ίντερνετ, δεν ξοδεύουμε τα δεδομένα του κινητού */
  var byCloud = !E.cloud && E.now() - (st.cloudFind || 0) < 3 * DAY;
  if (okN && !opts.noFind && !guest && !(E.cloud && E.only) && !byCloud && E.now() - (st.lastFind || 0) > (opts.mode === 'manual' ? 6 : 22) * HOUR) { try { var fd = await E.discover(st, ctx); st.lastFind = E.now(); fd.forEach(function (sh) { added = added.concat(sh.items); on({ t: 'found', shop: sh.id }); }); } catch (e) { st.findErr = str(e.message).slice(0, 90); } }
  if (okN) E.track(st, was, { added: added, joined: joined, brands: brands, first: first });
  var res = { ok: okN, n: shops.length, added: first ? [] : added, joined: first ? [] : joined, brands: first ? [] : brands, drops: first ? [] : drops, ms: E.now() - t0 };
  st.lastResult = { at: E.now(), ok: okN, n: shops.length, added: res.added.length, drops: drops.length };
  on({ t: 'done', res: res }); return res;
};

/* Ελέγχει τα υποψήφια καταστήματα. Μπαίνει μόνο όποιο έχει μπαταρία σε απόθεμα και το καλάθι του στέλνει στον Τ.Κ. σου. */
/* ================= ροή αλλαγών ================= */
E.snap = function (st) {
  var o = { i: {}, c: {} }; Object.keys(st.items).forEach(function (id) { var it = st.items[id], v = E.view(st, it, E.shopById(st, it.shop)); o.i[id] = { s: !!it.stock, ok: v.state === 'cart' && !v.noship && !v.min && !v.ask && it.stock, e: v.total, r: v.src !== undefined && it.chk && it.chk.rate ? v.total / (E.rate(st, it.chk.cur) || 1) : v.total }; });
  Object.keys(st.shops).forEach(function (s) { var c = st.shops[s].codes || {}; Object.keys(c).forEach(function (k) { o.c[s + '|' + k] = c[k].st; }); }); return o;
};
function sameEvent(x, y) { return x.k === y.k && x.id === y.id && (x.x || '') === (y.x || '') && Math.abs(x.t - y.t) < 20 * HOUR && Math.abs((x.b || 0) - (y.b || 0)) < Math.max(1.5, (x.b || 0) * 0.002); }
E.note = function (st, e) { var l = st.log = arr(st.log); e.t = e.t || E.now(); if (l.some(function (x) { return sameEvent(x, e); })) return; l.unshift(e); if (l.length > 260) l.length = 260; };
E.track = function (st, was, r) {
  if (r.first) return; var isNew = {}; arr(r.added).forEach(function (id) { isNew[id] = 1; var it = st.items[id]; if (it && it.stock && !it.kit && !(E.shopById(st, it.shop) || {}).unv) E.note(st, { k: 'new', id: id, b: E.view(st, it, E.shopById(st, it.shop)).total, x: arr(r.brands).indexOf(it.brand) >= 0 ? it.brand : '' }); });
  arr(r.joined).forEach(function (s) { E.note(st, { k: 'shop', id: s }); });
  var now = E.snap(st);
  Object.keys(now.i).forEach(function (id) {
    var a = was.i[id], b = now.i[id], it = st.items[id]; if (!a || isNew[id] || it.kit || (E.shopById(st, it.shop) || {}).unv) return;
    if (a.s && !b.s) return E.note(st, { k: 'sold', id: id }); if (!a.s && b.s) return E.note(st, { k: 'back', id: id, b: b.e });
    /* Συγκρίνουμε στο νόμισμα του καταστήματος: η ισοτιμία από μόνη της δεν είναι είδηση */
    if (a.ok && b.ok && Math.abs(a.r - b.r) >= Math.max(1, a.r * 0.002)) E.note(st, { k: b.r < a.r ? 'drop' : 'rise', id: id, a: round2(b.e * a.r / b.r), b: b.e });
  });
  Object.keys(now.c).forEach(function (k) { var a = was.c[k], b = now.c[k], on = b === 'ok' || b === 'auto', wasOn = a === 'ok' || a === 'auto', i = k.indexOf('|'), s = k.slice(0, i), t = k.slice(i + 1); if (on && !wasOn) E.note(st, { k: 'code', id: s, x: t, b: (st.shops[s].codes[t] || {}).pct }); else if (!on && wasOn && b === 'no') E.note(st, { k: 'codeoff', id: s, x: t }); });
};

/* Συνεχίζει από το αρχείο της προηγούμενης ώρας */
E.importCloud = function (c) {
  if (!c || !(c.v >= 2) || !c.items || !c.shops || !Object.keys(c.items).length) return null; var st = E.newState(); reloc(c);
  st.items = c.items; st.shops = c.shops; st.hist = c.hist || {}; st.log = arr(c.log); st.custom = arr(c.found); st.fx = c.fx || st.fx; st.lastFind = c.lastFind || 0; st.lastScout = c.lastScout || 0; st.lastRefresh = c.at;
  Object.keys(c.codes || {}).forEach(function (id) { var r = c.codes[id], y = {}; if (st.shops[id]) return; Object.keys(r.codes || {}).forEach(function (k) { var x = r.codes[k]; y[k] = { src: 'site', first: x.first, seen: x.seen, pct: x.pct }; }); st.shops[id] = { at: r.at, ok: true, lite: 1, codes: y, pay: r.pay, news: r.news, scan: r.scan }; });
  return st;
};
/* Ελαφρύς έλεγχος όσο η οθόνη είναι ανοιχτή: ρωτά μόνο τιμή και απόθεμα για όσες ξέρουμε ήδη, χωρίς να ξαναδιαβάζει ολόκληρους καταλόγους */
E.live = async function (st, cat) {
  var set = E.settings(st), loc = E.spot(set), lk = E.locKey(loc), was = E.snap(st), changed = [], redo = {}, ids = [];
  var ctx = { loc: loc, gap: E.fast ? 0 : 160, rate: function (c) { return E.rate(st, c); } };
  Object.keys(st.items).forEach(function (id) { var it = st.items[id], sh = E.shopById(st, it.shop); if (!sh || sh.type !== 'shopify' || !it.vid || it.gone || set.off[it.shop] || (sh.unv && !set.unv) || (it.kit && !set.kits)) return; var w = st.watch[id] && st.watch[id].on; if (w || (it.stock && (!cat || E.catOf(it.kwh) === cat))) ids.push(it); });
  if (!ids.length) return { changed: [] }; await E.loadFx(st);
  var look = await E.lookup(ids.map(function (i) { return i.vid; }), loc), now = E.now();
  ids.forEach(function (it) {
    var o = look[it.vid], sh = E.shopById(st, it.shop); if (!o || o.cur !== it.cur) return; var p = sh.vat === 'extra' && o.price > it.price * Math.sqrt(1 + COUNTRY[loc.country][2]) ? round2(o.price / (1 + COUNTRY[loc.country][2])) : o.price, c = false;
    if (it.stock !== o.stock) { it.stock = o.stock; c = true; } if (o.stock && Math.abs(p - it.price) > Math.max(0.5, it.price * 0.001)) { it.price = p; c = true; }
    if (c) { changed.push(it.id); if (o.stock) redo[it.id] = 1; }
  });
  /* Όσες άλλαξαν ελέγχονται αμέσως στο καλάθι, μαζί με μία ανά κατάστημα, για να φανεί αν μπήκε ή έληξε κουπόνι */
  var seen = {}; ids.filter(function (i) { return i.stock && i.chk; }).sort(function (a, b) { return a.chk.at - b.chk.at; }).forEach(function (i) { if (!seen[i.shop]) { seen[i.shop] = 1; redo[i.id] = redo[i.id] || 2; } });
  await pool(Object.keys(redo).map(function (id) { return async function () {
    var it = st.items[id], sh = E.shopById(st, it.shop), rec = st.shops[it.shop] || (st.shops[it.shop] = {}), k = it.chk; if (!E.canCheck(sh) || (redo[id] === 2 && k && now - k.at < 10 * 60000)) return;
    try { var nk = E.accept(st, sh, rec, it, unvat(sh, it, await E.checkMcp(sh, it, { loc: loc, gap: ctx.gap, codes: E.codesToTry(rec), look: look }), ctx), ctx, now); rec.same = k && k.loc === lk && Math.abs(k.net / k.page - nk.net / nk.page) < 0.002 ? now : rec.same; if (!k || Math.abs((k.total || 0) - nk.total) >= 1) changed.push(id); } catch (e) { if (e.cart) { it.stock = false; changed.push(id); } }
  }; }), 4);
  st.lastLive = E.now(); E.track(st, was, { added: [], joined: [], brands: [] }); return { changed: uniq(changed) };
};

/* ================= νέα brands από τον κατάλογο του Shopify ================= */
E.QUERIES = ['51.2V 314Ah LiFePO4 battery 16kWh', '48V 314Ah home battery storage', '51.2V 100Ah LiFePO4 wall mounted battery 5kWh', '51.2V 200Ah LiFePO4 battery 10kWh', '16kWh LiFePO4 Batteriespeicher 51,2V', 'thuisbatterij 51.2V 16kWh', '51.2V 628Ah 32kWh battery', 'batterie LiFePO4 51,2V 16 kWh', 'batteria accumulo LiFePO4 51.2V 16kWh', '48V 100Ah server rack battery', 'Niedervolt Batteriespeicher 16 kWh Deye'];
/* Μεταπωλητές με φουσκωμένες ή ψεύτικες τιμές και πακέτα με inverter */
var SKIP = /(?:^|\.)(?:velmor-shop|ourlum|spot-solaire|solarics|jmbatteries|xdatou|sustainable|loomsolar|shagsunsolar|mercadossolar|lvyuan|homesteadhybrid|tumo-int|dumfume|sokbattery)\./;
function root2(h) { var p = str(h).toLowerCase().replace(/^www\./, '').split('.'); return p.length > 2 && !/^(?:co|com|net|org)$/.test(p[p.length - 2]) && p.slice(-2).join('.') !== 'myshopify.com' ? p.slice(-2).join('.') : p.join('.'); }
E.host2 = root2;
var EUR = ['PL', 'DE', 'NL', 'CZ', 'ES', 'IT', 'FR', 'GR', 'AT', 'BE', 'HU', 'BG', 'RO', 'SK', 'SI', 'HR', 'LT', 'LV', 'EE', 'PT', 'IE', 'DK', 'SE', 'FI', 'LU', 'CY'];
/* «EEL BATTERY Official Store» -> «EEL» */
function shortShop(n) { var t = str(n).replace(/[™®]/g, '').replace(/\.(?:com|eu|de|nl|net|shop|store)$/i, '').replace(/\s+/g, ' ').trim(), x = t; for (var i = 0; i < 5; i++) x = x.replace(/\s+(?:battery|batteries|lifepo4|official|store|shop|online|gmbh|b\.?v\.?|ltd|co|inc|sp\.? ?z ?o\.?o\.?)\.?$/i, ''); return (x.length > 1 ? x : t).slice(0, 26); }
E.shortShop = shortShop;
E.discover = async function (st, ctx) {
  var known = {}, old = {}, by = {}, out = [], hide = st.hide = st.hide || {}, okQ = 0, err = null; root.SHOPS.concat(root.CANDIDATES, arr(st.custom)).forEach(function (s) { known[root2(s.host)] = 1; known[root2(s.host).split('.')[0]] = 1; if (s.found) old[root2(s.host)] = s; });
  async function look(q, fromEu, pages) {
    var cur = null, f = { available: true, ships_to: where(ctx.loc) }; if (fromEu) f.ships_from = EUR.map(function (c) { return { country: c }; });
    for (var pg = 0; pg < pages; pg++) {
      try {
        var c = await E.mcp('search_catalog', { catalog: { query: q, filters: f, context: around(ctx.loc), pagination: cur ? { limit: 20, cursor: cur } : { limit: 20 } } }); okQ++;
        arr(c.products).forEach(function (p) { arr(p.variants).forEach(function (v) { try {
          var o = offer(v), h = str(o.seller.url).replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase(), d = root2(h); if (!h || !o.vid) return;
          if (old[d]) { if (fromEu && o.pid && arr(old[d].pids).indexOf(o.pid) < 0) old[d].pids = arr(old[d].pids).concat([o.pid]).slice(-80); return; }
          if (known[d] || known[d.split('.')[0]] || hide[d] || SKIP.test(h) || arr(root.BLOCK).indexOf(d) >= 0) return; var g = by[d] = by[d] || { host: h, name: str(o.seller.name), o: {}, pids: [] }; g.o[o.vid] = o; if (fromEu && o.pid && g.pids.indexOf(o.pid) < 0) g.pids.push(o.pid);
        } catch (e) { } }); });
        if (!c.pagination || !c.pagination.has_next_page) break; cur = c.pagination.cursor;
      } catch (e) { err = e; break; }
      await sleep(ctx.gap * 2);
    }
  }
  /* Πρώτα όσα δηλώνουν αποθήκη στην Ευρώπη. Από το κινητό αρκούν αυτά, για να μην τρώει δεδομένα. */
  for (var i = 0; i < E.QUERIES.length; i++) { await look(E.QUERIES[i], true, 2); if (E.cloud || (E.web && i < 5)) await look(E.QUERIES[i], false, 2); }
  if (!okQ) throw err || new Error('ο κατάλογος δεν απάντησε');
  /* Μέτρο σύγκρισης: τι κοστίζουν σήμερα οι γνωστές μπαταρίες ανά kWh σε κάθε κατηγορία */
  var ref = {}; E.CATS.forEach(function (c) { var a = E.visible(st, c.id, {}).filter(function (x) { return !x.shop.unv && x.v.state === 'cart' && !x.v.noship && !x.v.min; }).map(function (x) { return x.v.perKwh; }).sort(function (a, b) { return a - b; }); ref[c.id] = a.length ? { lo: a[0], mid: a[Math.floor(a.length / 2)] } : null; });
  Object.keys(by).forEach(function (d) {
    var g = by[d], best = null, n = 0, probe = { id: 'x', brand: shortShop(g.name), name: g.name, host: g.host, eu: 'say', pids: g.pids };
    Object.keys(g.o).forEach(function (k) {
      var o = g.o[k], c = E.classify(probe, { title: o.title, variant: o.opts, pid: o.pid }), r = ctx.rate(o.cur); if (!c.ok || c.kit || !o.stock || !(r > 0) || !sane(o.price / c.qty, c.kwh, r) || !o.ship || o.ship.ask || o.ship.p * r > 600) return;
      var tot = o.price * r + o.ship.p * r, per = tot / (c.kwh * c.qty), q = ref[E.catOf(c.kwh)]; n++; if (q && (per > q.mid * 1.2 || per < q.lo * 0.55)) return; var sc = q ? per / q.mid : 1; if (!best || sc < best.sc) best = { sc: sc, name: E.shortName(o.title, '', probe, c), kwh: c.kwh, total: round2(tot), cur: o.cur };
    });
    if (best) out.push({ d: d, host: g.host, name: g.name, best: best, n: n });
  });
  out.sort(function (a, b) { return a.best.sc - b.best.sc; }); var room = Math.max(0, 12 - arr(st.custom).filter(function (s) { return s.unv; }).length), add = [];
  await pool(out.slice(0, room).map(function (x) {
    return async function () {
      var s = { id: 'n_' + x.d.replace(/[^a-z0-9]/g, '_'), name: x.name.slice(0, 40), type: 'shopify', host: x.host, brand: shortShop(x.name), cur: x.best.cur, eu: 'say', pids: by[x.d].pids.slice(0, 80), from: '', pay: [], unv: 1, found: E.now() };
      var rec = st.shops[s.id] = {}, l = await E.list(s, ctx), live = l.items.filter(function (i) { return i.stock && !i.kit; }).sort(function (a, b) { return a.price - b.price; }); if (!live.length) { delete st.shops[s.id]; return; }
      if (!/myshopify\.com$/.test(x.d)) try { s.born = await E.born(x.d); } catch (e) { }
      st.custom = arr(st.custom).concat([s]); var ts = E.now(), ids = E.mergeItems(st, s, l.items, ts); rec.at = ts; rec.ok = true; rec.n = l.items.length; rec.codes = {};
      var look; if (E.web || E.cloud) { look = {}; try { look = await E.lookup(live.slice(0, 20).map(function (i) { return i.vid; }), ctx.loc); } catch (e) { } }
      for (var i = 0; i < Math.min(live.length, 8); i++) { var it = st.items[live[i].id]; try { E.accept(st, s, rec, it, await E.check(s, it, { loc: ctx.loc, gap: ctx.gap, codes: [], look: look }), ctx, ts); } catch (e) { it.chkErr = str(e.message).slice(0, 120); if (e.cart) it.stock = false; } await sleep(ctx.gap); }
      E.note(st, { k: 'found', id: s.id, x: s.name }); add.push({ id: s.id, items: ids });
    };
  }), 3);
  /* Όσα δεν έχουν πια τίποτα για δύο εβδομάδες φεύγουν μόνα τους */
  st.custom = arr(st.custom).filter(function (s) { if (!s.unv || E.now() - s.found < 14 * DAY) return true; var any = Object.keys(st.items).some(function (id) { var i = st.items[id]; return i.shop === s.id && i.stock; }); if (!any) E.dropShop(st, s.id); return any; });
  return add;
};
/* Από πότε υπάρχει η διεύθυνση του καταστήματος (δημόσιο μητρώο). Φρέσκια διεύθυνση = προσοχή. */
E.born = async function (d) { var r = (await E.json({ method: 'GET', url: 'https://rdap.org/domain/' + d, headers: { 'Accept': 'application/rdap+json, application/json' }, jar: 'rdap' })).data, e = arr(r.events).filter(function (x) { return x.eventAction === 'registration'; })[0]; return e ? Date.parse(e.eventDate) || null : null; };
E.dropShop = function (st, id) { Object.keys(st.items).forEach(function (k) { if (st.items[k].shop === id && !(st.watch[k] && st.watch[k].on)) { delete st.items[k]; delete st.hist[k]; } }); delete st.shops[id]; };
E.trust = function (st, id, yes) { var s = arr(st.custom).filter(function (x) { return x.id === id; })[0]; if (!s) return; if (yes) { delete s.unv; s.mine = 1; } else { (st.hide = st.hide || {})[root2(s.host)] = 1; st.custom = st.custom.filter(function (x) { return x.id !== id; }); E.dropShop(st, id); } };

/* ================= ό,τι έχει βρει ο ωριαίος έλεγχος στο ίντερνετ ================= */
E.mergeCloud = function (st, c) {
  if (!c || !c.items || !c.shops || !c.at || c.at <= (st.cloudAt || 0)) return false;
  reloc(c); var set = E.settings(st), here = E.locKey(set) === str(c.loc).replace(/^GR\|.*/, 'GR'), ts = E.now(), fresh = [];
  /* Νέα καταστήματα που βρήκε. Όσα έκρυψε ο χρήστης δεν ξαναμπαίνουν. */
  var mine = {}; root.SHOPS.concat(root.CANDIDATES, arr(st.custom)).forEach(function (s) { mine[root2(s.host)] = s; });
  arr(c.found).forEach(function (s) { var d = root2(s.host), o = mine[d]; if (!safeShop(s) || (st.hide || {})[d]) return; if (o) { if (o.found) ['name', 'brand', 'cur', 'eu', 'born'].concat(Array.isArray(s.pids) ? ['pids'] : []).forEach(function (k) { if (s[k] !== undefined) o[k] = s[k]; }); return; } var n = {}; ['id', 'name', 'type', 'host', 'brand', 'cur', 'eu', 'pids', 'from', 'born', 'found'].forEach(function (k) { if (s[k] !== undefined) n[k] = s[k]; }); n.pay = []; n.unv = 1; st.custom = arr(st.custom).concat([n]); mine[d] = n; fresh.push(n.id); });
  /* Μη ελεγμένα που δεν υπάρχουν πια στη λίστα του */
  var still = {}; arr(c.found).forEach(function (s) { still[root2(s.host)] = 1; });
  if (c.lastFind && ts - c.lastFind < 3 * DAY) { st.cloudFind = c.lastFind; st.custom = arr(st.custom).filter(function (s) { if (!s.unv || still[root2(s.host)]) return true; E.dropShop(st, s.id); return false; }); }
  /* Κουπόνια που είδε στις σελίδες των υπόλοιπων καταστημάτων. Αν πιάνουν, το βρίσκει η κάθε συσκευή στο δικό της καλάθι. */
  Object.keys(c.codes || {}).forEach(function (id) {
    var sh = E.shopById(st, id), r = c.codes[id]; if (!sh || !r) return; var m = st.shops[id] || (st.shops[id] = {}), y = m.codes = m.codes || {};
    Object.keys(r.codes || {}).forEach(function (k) { var x = r.codes[k]; if (!/^[A-Za-z0-9_\-]{3,20}$/.test(k) || !x) return; if (!y[k]) y[k] = { src: 'site', first: x.first || c.at, seen: x.seen || c.at }; else y[k].seen = Math.max(y[k].seen || 0, x.seen || 0); if (x.pct && !y[k].pct) y[k].pct = x.pct; });
    if (E.web && Array.isArray(r.pay) && r.pay.length) m.pay = r.pay.slice(); if (r.news && !m.news) m.news = str(r.news).slice(0, 200);
  });
  E.shopList(st).concat(root.CANDIDATES).forEach(function (sh) {
    var r = c.shops[sh.id], m = st.shops[sh.id] || (st.shops[sh.id] = {}); if (!r || !r.at) return;
    /* Κωδικοί που είδε εκεί: τους δοκιμάζει μετά και αυτή η συσκευή στο δικό της καλάθι */
    m.codes = m.codes || {}; Object.keys(r.codes || {}).forEach(function (k) { var x = r.codes[k], y = m.codes[k]; if (!y || (E.web && (x.at || 0) > (y.at || 0))) m.codes[k] = JSON.parse(JSON.stringify(x)); });
    if (E.web && r.pay && r.pay.length) m.pay = r.pay.slice(); if (E.web && r.news && !m.news) m.news = r.news;
    /* Το κινητό διαβάζει μόνο του τα καταστήματα. Παίρνει τα έτοιμα μόνο αν κάποιο δεν του απάντησε. */
    if (!(E.web || m.ok === false || !m.at) || r.ok === false && m.ok || r.at <= (m.at || 0)) return;
    Object.keys(st.items).forEach(function (id) { var i = st.items[id]; if (i.shop === sh.id && !c.items[id]) { i.stock = false; i.gone = i.gone || ts; } });
    Object.keys(c.items).forEach(function (id) {
      var n = c.items[id]; if (n.shop !== sh.id) return; var o = st.items[id], k = o && o.chk; o = st.items[id] = JSON.parse(JSON.stringify(n)); if (st.first0 && n.first) o.first = n.first;
      if (k && k.loc === E.locKey(set) && (!here || !n.chk || (k.at || 0) > (n.chk.at || 0)) && !(k.ship && k.ship.ask && n.chk && n.chk.ship && !n.chk.ship.ask)) o.chk = k; else if (!here) delete o.chk;
    });
    ['at', 'ok', 'err', 'n', 'joined', 'klip', 'same', 'cartErr'].forEach(function (k) { if (r[k] === undefined) delete m[k]; else m[k] = r[k]; }); m.cloud = 1;
  });
  if (here) {
    Object.keys(c.hist || {}).forEach(function (id) { if (st.items[id]) E.mergeHistory(st, id, c.hist[id]); });
    var log = arr(st.log).slice(); arr(c.log).forEach(function (x) { var about = x.k === 'shop' || x.k === 'code' || x.k === 'codeoff' || x.k === 'found' ? E.shopById(st, x.id) : st.items[x.id]; if (!about) return; for (var i = 0; i < log.length; i++) if (sameEvent(log[i], x)) { log[i].t = Math.min(log[i].t, x.t); return; } log.push(x); });
    st.log = log.sort(function (a, b) { return b.t - a.t; }).slice(0, 260);
  }
  st.cloudAt = c.at; return { found: fresh };
};
/* Μόνο ό,τι μοιάζει με κατάστημα Shopify μπαίνει από έξω, ποτέ κάτι άλλο */
function safeShop(s) { return s && /^n_[a-z0-9_]{3,60}$/.test(s.id) && s.type === 'shopify' && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(s.host) && /^[A-Z]{3}$/.test(s.cur) && str(s.name).length > 1 && str(s.name).length <= 60; }
/* Το αρχείο που δημοσιεύει ο ωριαίος έλεγχος: μόνο μπαταρίες και καταστήματα, καμία ρύθμιση ή παρακολούθηση */
E.exportCloud = function (st) {
  function pub(id) { var s = E.shopById(st, str(id).split(':')[0]); return !E.only || (!!s && !s.unv && E.only(s)); }
  var o = { v: 2, at: E.now(), loc: E.locKey(E.settings(st)), fx: st.fx, lastFind: E.only ? 0 : st.lastFind || 0, lastScout: st.lastScout || 0, items: {}, shops: {}, codes: {}, hist: {}, log: arr(st.log).filter(function (e) { return pub(e.id); }).slice(0, 200), found: E.only ? [] : arr(st.custom).filter(function (s) { return s.unv; }) };
  Object.keys(st.shops).forEach(function (id) { var r = st.shops[id], c = {}; if (pub(id)) { o.shops[id] = r; return; } if (!r.lite) return; Object.keys(r.codes || {}).forEach(function (k) { var x = r.codes[k]; if (x.src !== 'auto') c[k] = { first: x.first, seen: x.seen, pct: x.pct }; }); o.codes[id] = { at: r.at, codes: c, pay: r.pay, news: r.news, scan: r.scan }; });
  Object.keys(st.items).forEach(function (id) { var i = st.items[id]; if (!pub(i.shop) || i.gone && E.now() - i.gone > 10 * DAY) return; o.items[id] = i; if (st.hist[id]) o.hist[id] = st.hist[id]; }); return o;
};

E.scout = async function (st, ctx) {
  var out = [];
  await pool(root.CANDIDATES.filter(function (c) { return !(st.shops[c.id] && st.shops[c.id].joined) && !(E.web && c.type !== 'shopify') && !lite(c); }).map(function (shop) {
    return async function () {
      var rec = st.shops[shop.id] || (st.shops[shop.id] = {}); rec.scouted = E.now();
      var l; try { l = await E.list(shop, ctx); } catch (e) { rec.why = 'δεν απάντησε'; return; }
      var c = l.items.filter(function (i) { return i.stock && !i.kit; }).sort(function (a, b) { return a.price - b.price; })[0]; if (!c) { rec.why = 'καμία μπαταρία σε απόθεμα'; return; }
      try { var k = E.settle(shop, c, await E.check(shop, c, { loc: ctx.loc, gap: ctx.gap, codes: [] }), ctx); if (k.noship) { rec.why = 'δεν στέλνει στον Τ.Κ. σου'; return; } if (k.ship && k.ship.p > 700) { rec.why = 'πολύ ακριβά μεταφορικά'; return; } } catch (e) { rec.why = 'δεν απάντησε το καλάθι'; return; }
      rec.joined = E.now(); delete rec.why; rec.at = E.now(); rec.ok = true; rec.n = l.items.length; E.mergeItems(st, shop, l.items, E.now());
      out.push({ shop: shop.id, items: l.items.map(function (i) { return i.id; }) });
    };
  }), 3);
  return out;
};

/* Νέο κατάστημα από διεύθυνση που δίνει ο χρήστης */
E.probeShop = async function (st, address) {
  var h = str(address).trim().replace(/^https?:\/\//i, '').replace(/[\/?#].*$/, '').toLowerCase(); if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h)) throw new Error('Γράψε τη διεύθυνση του καταστήματος, π.χ. www.katastima.gr');
  if (root.SHOPS.concat(arr(st.custom)).some(function (s) { return s.host.replace(/^www\./, '') === h.replace(/^www\./, ''); })) throw new Error('Αυτό το κατάστημα υπάρχει ήδη.');
  var set = E.settings(st), ctx = { loc: E.spot(set), gap: E.fast ? 0 : 160, rate: function (c) { return E.rate(st, c); } }, nm = h.replace(/^www\./, ''), id = 'c_' + nm.replace(/[^a-z0-9]/g, '_'), err = null, types = ['shopify', 'woo', 'magento'];
  for (var i = 0; i < types.length; i++) {
    var s = { id: id, name: nm, type: types[i], host: h, brand: '', cur: 'EUR', eu: types[i] === 'shopify' ? 'default' : 'all', from: '', pay: [], user: 1 };
    try {
      if (types[i] === 'shopify') { var c = await E.json({ method: 'GET', url: 'https://' + h + '/cart.js', headers: shopHeaders(s, ctx.loc), jar: id }); if (!c.data.currency) throw new Error('όχι'); s.cur = c.data.currency; }
      var l = await E.list(s, ctx); if (!l.seen) throw new Error('όχι');
      if (!l.items.length) throw Object.assign(new Error('Το κατάστημα διαβάζεται, αλλά δεν έχει μπαταρία 48/51,2V από 5 kWh και πάνω.'), { final: 1 });
      st.custom = arr(st.custom).concat([s]); return { shop: s, n: l.items.length };
    } catch (e) { if (e.final) throw e; err = e; }
  }
  throw new Error('Αυτό το κατάστημα δεν δίνει τις τιμές του με τρόπο που να διαβάζονται αυτόματα.');
};

/* ================= γιατί ναι / προσοχή ================= */
E.eur = function (x, dec) { var n = dec === 0 ? Math.round(Math.abs(x)) : Math.round(Math.abs(x) * 100) / 100, w = Math.floor(n), c = Math.round((n - w) * 100); if (c === 100) { w++; c = 0; } var t = str(w).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (x < 0 ? '-' : '') + t + (dec === 0 ? '' : ',' + (c < 10 ? '0' + c : c)) + '\u00a0€'; };
E.amps = function (it) { var s = it.spec || {}; return s.dis || s.bms || null; };
/* Πόσα αμπέρ τραβά το inverter σου στο φουλ */
E.need = function (set) { return Math.ceil((+set.inv || 0) * 1000 / 51.2); };
E.opinion = function (st, it) {
  var shop = E.shopById(st, it.shop) || {}, s = it.spec || {}, v = E.view(st, it, shop), yes = [], no = [], set = E.settings(st), cat = E.catOf(it.kwh);
  var peers = Object.keys(st.items).map(function (k) { return st.items[k]; }).filter(function (x) { return x.stock && E.catOf(x.kwh) === cat && !x.kit && !(E.shopById(st, x.shop) || {}).unv; }).map(function (x) { return { id: x.id, v: E.view(st, x, E.shopById(st, x.shop)) }; }).filter(function (x) { return x.v.state === 'cart' && !x.v.noship && !x.v.ask && !x.v.min; }).sort(function (a, b) { return a.v.perKwh - b.v.perKwh; });
  var pos = peers.findIndex(function (x) { return x.id === it.id; }), per = E.eur(v.perKwh, 0) + '/kWh', stt = E.stats(st, it, v);
  if (pos === 0 && peers.length > 2) yes.push('Η φθηνότερη ανά kWh στην κατηγορία της σήμερα: ' + per + '.');
  else if (pos > 0 && pos < Math.max(3, peers.length * 0.25)) yes.push('Από τις φθηνότερες ανά kWh στην κατηγορία της: ' + per + '.');
  else if (pos >= 0 && pos >= peers.length * 0.7 && peers.length > 4) no.push('Ακριβή για την κατηγορία της: ' + per + ', ενώ η φθηνότερη δίνει ' + E.eur(peers[0].v.perKwh, 0) + '/kWh.');
  if (stt && stt.good && it.stock && v.state === 'cart') {
    if (v.total <= stt.lo + 1) yes.push('Σήμερα είναι στη χαμηλότερη τιμή που βρήκαμε από ' + E.fmtDay(stt.first) + '.');
    else if (v.total > stt.lo * 1.06) no.push('Έχει υπάρξει πιο φθηνή: ' + E.eur(stt.lo) + ' στις ' + E.fmtDay(stt.loDay) + '.');
    if (v.off >= 3 && stt.archHi && stt.archHi < v.page * 0.97) no.push('Η τιμή στη σελίδα ανέβηκε από ' + E.eur(stt.archHi, 0) + ' σε ' + E.eur(v.page, 0) + ' και μετά μπαίνει το κουπόνι. Η πραγματική έκπτωση είναι μικρότερη από το ' + v.off + '%.');
  }
  E.sameModel(st, it).slice(0, 1).forEach(function (x) { if (!x.v.ask && !v.ask && x.v.state === 'cart' && x.v.total < v.total - 20) no.push('Το ίδιο μοντέλο υπάρχει φθηνότερα στο ' + x.shop.name + ': ' + E.eur(x.v.total) + '.'); });

  /* Ρεύμα ως προς το inverter του καθενός: 12 kW = 12.000 W / 51,2 V ≈ 235 A */
  var a = E.amps(it), inv = +set.inv || 0, need = E.need(set), br = str(set.invb).trim(), invt = str(inv).replace('.', ',');
  if (a) {
    var kw = Math.round(a * 51.2 / 100) / 10, kwt = str(kw).replace('.', ',');
    if (!inv) no.push('Δίνει έως ' + a + ' A, δηλαδή περίπου ' + kwt + ' kW. Αν το inverter σου τραβά περισσότερα, θέλει δεύτερη παράλληλα.');
    else if (a >= need) yes.push('Δίνει ' + a + ' A, δηλαδή περίπου ' + kwt + ' kW. Σηκώνει μόνη της τα ' + invt + ' kW του inverter σου.');
    else no.push('Δίνει έως ' + a + ' A, δηλαδή περίπου ' + kwt + ' kW. Για συνεχόμενα ' + invt + ' kW από το inverter χρειάζεσαι ' + Math.ceil(need / a) + ' παράλληλα' + (a >= 150 ? '. Για κανονική οικιακή χρήση μία συνήθως αρκεί.' : '.'));
  } else no.push('Το κατάστημα δεν γράφει καθαρά το ρεύμα του BMS. Ζήτησέ το πριν αγοράσεις' + (inv ? ', το inverter σου μπορεί να τραβήξει ως ' + need + ' A.' : '.'));
  if (br && (norm(it.brand) === norm(br) || norm(it.title).indexOf(norm(br)) >= 0)) yes.push('Ίδια μάρκα με το inverter σου, οπότε η επικοινωνία BMS είναι πιο εύκολο να στηθεί.');
  else if (s.can || s.rs485) no.push('Έχει θύρα ' + (s.can && s.rs485 ? 'CAN και RS485' : s.can ? 'CAN' : 'RS485') + ', αλλά κανείς δεν εγγυάται ότι «μιλάει» με ' + (br || 'το inverter σου') + '. Ρώτα για πρωτόκολλο Pylontech. Αλλιώς δουλεύει με ρύθμιση τάσεων.');
  else no.push('Δεν βρήκαμε θύρα CAN ή RS485 στην περιγραφή. Ρώτα αν επικοινωνεί με ' + (br || 'το inverter σου') + '.');
  if (s.bal) yes.push('Έχει ενεργό balancer, που κρατά τα κελιά ισορροπημένα.');
  if (s.heat) yes.push('Έχει θέρμανση, άρα φορτίζει και σε παγωνιά. Χρήσιμο αν μπει σε κρύο χώρο.');
  else if (set.country === 'GR' && it.stock) no.push('Δεν βρήκαμε θέρμανση στην περιγραφή. Οι LiFePO4 δεν πρέπει να φορτίζουν κάτω από 0 °C, οπότε θέλει χώρο που δεν παγώνει.');
  if (s.fire) yes.push('Έχει ενσωματωμένη πυροπροστασία.');
  if (s.cyc >= 8000) yes.push('Ο κατασκευαστής δίνει ' + str(s.cyc / 1000) + '.000 κύκλους.');
  var w = s.war || shop.warranty; if (w >= 10) yes.push('Εγγύηση ' + w + ' χρόνια, όπως τη γράφει το κατάστημα.'); else if (w) no.push('Εγγύηση ' + w + ' χρόνια. Άλλες στην ίδια τιμή δίνουν 10.');
  else no.push('Δεν βρήκαμε καθαρή εγγύηση. Ζήτησέ τη γραπτά.');
  arr(shop.pros).forEach(function (x) { if (/inverter σου/.test(x) && !(br && norm(shop.brand) === norm(br))) return; yes.push(x); });
  if (shop.unv) { no.unshift('Το κατάστημα βρέθηκε αυτόματα και δεν το έχουμε ελέγξει. Αν αγοράσεις, πλήρωσε με κάρτα ή PayPal, ποτέ με κατάθεση.'); if (shop.born) { var mo = Math.round((E.now() - shop.born) / DAY / 30); if (mo < 12) no.unshift('Η διεύθυνση του καταστήματος υπάρχει μόλις ' + Math.max(1, mo) + (mo > 1 ? ' μήνες' : ' μήνα') + '. Θέλει μεγάλη προσοχή.'); else yes.push('Η διεύθυνση του καταστήματος υπάρχει από το ' + new Date(shop.born).getFullYear() + '.'); } }
  if (it.kit) no.unshift('Είναι κιτ: τα κελιά έρχονται χωριστά και τη συναρμολογείς εσύ.');
  if (v.noship) no.unshift('Το καλάθι του καταστήματος δεν δίνει αποστολή ' + (set.zip ? 'στον Τ.Κ. ' + set.zip : 'στην Ελλάδα') + '.');
  if (v.pal) no.unshift('Έρχεται με παλέτα και το κόστος της αλλάζει ανάλογα με την περιοχή. Δες το στο καλάθι του καταστήματος.');
  if (v.ask) no.unshift('Τα μεταφορικά δεν είναι μέσα στην τιμή που βλέπεις.');
  if (v.min) no.unshift('Το κατάστημα δεν πουλά λιγότερα από ' + v.min + ' τεμάχια.');
  if (it.cmp && it.cmp > it.price * 1.2) no.push('Το κατάστημα γράφει διαγραμμένη «αρχική» τιμή ' + E.eur(it.cmp * E.rate(st, it.cur), 0) + '. Είναι διαφημιστική, μην τη μετράς για έκπτωση.');
  if (it.cur !== 'EUR') no.push('Χρεώνει σε ' + (it.cur === 'USD' ? 'δολάρια' : it.cur) + '. Το ποσό σε ευρώ εξαρτάται από την ισοτιμία και η τράπεζα μπορεί να βάλει προμήθεια.');
  if (it.gr > 60000 || s.kg > 60 || it.kwh > 12) no.push('Ζυγίζει ' + (s.kg ? 'περίπου ' + s.kg + ' κιλά' : 'πάνω από 100 κιλά') + '. Θέλει δύο άτομα ή παλετοφόρο στην παράδοση.');
  arr(shop.cons).forEach(function (x) { no.push(x); });
  if (shop.cn) no.push('Κινεζική εταιρεία με αποθήκη στην Ευρώπη. Δεν βρήκαμε σέρβις στην Ελλάδα.');
  return { yes: uniq(yes), no: uniq(no) };
};
var MON = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'];
E.fmtDay = function (day, short) { var d = E.dayDate(day); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + (short ? '' : ' ' + d.getUTCFullYear()); };

/* ================= ειδοποιήσεις ================= */
E.alerts = function (st, res) {
  var set = E.settings(st), out = [], now = E.now(); if (!set.notify) return out;
  Object.keys(st.watch).forEach(function (id) {
    var w = st.watch[id], it = st.items[id]; if (!w || !w.on || !it) return; var v = E.view(st, it, E.shopById(st, it.shop));
    if (!it.stock) { if (!w.sold) { w.sold = 1; if (w.last) out.push({ id: id, k: 'sold', title: it.name, text: 'Εξαντλήθηκε.' }); } return; }
    if (w.sold) { delete w.sold; out.push({ id: id, k: 'back', title: it.name, text: 'Ξανά διαθέσιμη, ' + E.eur(v.total) + '.' }); w.last = v.total; return; }
    if (v.state !== 'cart' || v.noship) return;
    var ref = w.last || w.from || v.total;
    if (w.target && v.total <= w.target && !(w.hit && v.total >= w.hit)) { out.push({ id: id, k: 'target', title: it.name, text: 'Έπιασε τον στόχο σου: ' + E.eur(v.total) + '.' }); w.hit = v.total; w.last = v.total; }
    else if (v.total <= ref - Math.max(1, +set.minDrop || 0)) { out.push({ id: id, k: 'drop', title: it.name, text: 'Έπεσε ' + E.eur(ref - v.total) + ': τώρα ' + E.eur(v.total) + '.' }); w.last = v.total; }
    else if (v.total > ref) w.last = v.total;
    if (w.target && v.total > w.target) delete w.hit;
  });
  if (set.fresh && res) {
    var nw = arr(res.added).filter(function (id) { var it = st.items[id]; if (!it || (E.shopById(st, it.shop) || {}).unv || !it.stock || (it.kit && !set.kits) || E.catOf(it.kwh) !== set.cat) return false; var v = E.view(st, it, E.shopById(st, it.shop)); return !v.noship; });
    nw.slice(0, 3).forEach(function (id) { var it = st.items[id], sh = E.shopById(st, it.shop), v = E.view(st, it, sh); out.push({ id: id, k: 'new', title: arr(res.brands).indexOf(it.brand) >= 0 ? 'Νέα μάρκα: ' + it.brand : 'Νέα μπαταρία ' + E.fmtKwh(it.kwh), text: it.name + ' στο ' + sh.name + ', ' + E.eur(v.total) + (v.state === 'cart' && !v.ask ? '.' : ' χωρίς μεταφορικά.') }); });
    if (nw.length > 3) out.push({ id: null, k: 'more', title: 'Νέες μπαταρίες', text: 'Και άλλες ' + (nw.length - 3) + ' νέες στα ' + set.cat + ' kWh.' });
    var fn = arr(st.custom).filter(function (s) { return s.unv && !s.told; }); if (fn.length) { fn.forEach(function (s) { s.told = 1; }); out.push({ id: null, k: 'found', title: fn.length === 1 ? 'Βρέθηκε νέο κατάστημα' : 'Βρέθηκαν ' + fn.length + ' νέα καταστήματα', text: fn.slice(0, 4).map(function (s) { return s.name; }).join(', ') + '. Δες τα στο τέλος της λίστας.' }); }
    arr(res.joined).forEach(function (id) { var sh = E.shopById(st, id); if (sh) out.push({ id: null, k: 'shop', title: 'Νέο κατάστημα', text: sh.name + ': στέλνει πλέον στην περιοχή σου.' }); });
  }
  if (set.best) {
    var c = E.cheapest(st, set.cat), b = st.best && st.best.cat === set.cat ? st.best : null;
    if (c && b && c.total <= b.total - Math.max(1, +set.minDrop || 0) && !(st.watch[c.id] && st.watch[c.id].on)) out.push({ id: c.id, k: 'best', title: 'Νέα φθηνότερη στα ' + set.cat + ' kWh', text: st.items[c.id].name + ': ' + E.eur(c.total) + '.' });
    if (c) st.best = { cat: set.cat, id: c.id, total: c.total, at: now };
  }
  return out;
};
E.cheapest = function (st, cat) {
  var set = E.settings(st), b = null;
  Object.keys(st.items).forEach(function (id) { var it = st.items[id], sh = E.shopById(st, it.shop); if (!it.stock || !sh || sh.unv || set.off[it.shop] || E.catOf(it.kwh) !== cat || (it.kit && !set.kits)) return; var v = E.view(st, it, sh); if (v.state !== 'cart' || v.noship || v.ask || v.min) return; if (!b || v.total < b.total) b = { id: id, total: v.total }; });
  return b;
};

root.Engine = E;
if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
