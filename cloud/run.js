/* Ο ωριαίος έλεγχος. Τρέχει την ίδια μηχανή με την εφαρμογή και γράφει ό,τι βρήκε στο state.json, από όπου το διαβάζουν το web και το κινητό.
   node cloud/run.js <φάκελος δεδομένων> */
process.env.TZ = 'Europe/Athens';
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '..', 'assets'), dir = process.argv[2] || 'data', F = path.join(dir, 'state.json');
Object.assign(globalThis, require(A + '/shops.js')); const E = require(A + '/engine.js'), net = require('./net.js')();
E.cloud = true; E.transport = net.call;
/* Από το Shopify ο server κρατά μόνο κουπόνια. Τιμές και απόθεμα τα διαβάζει ζωντανά η συσκευή του καθενός, όπως ζητούν οι κανόνες του. */
E.only = s => s.type !== 'shopify' || !!s.klip;
function seed() { const s = fs.readFileSync(A + '/seed.js', 'utf8'); return JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); }
(async () => {
  let st = null; try { st = E.importCloud(JSON.parse(fs.readFileSync(F, 'utf8'))); } catch (e) { }
  /* Το GitHub ξεκινά τις προγραμματισμένες εργασίες όποτε προλάβει. Ζητάμε τρεις την ώρα και κρατάμε μία. */
  if (st && process.env.WHY === 'schedule' && Date.now() - st.lastRefresh < 40 * 60000) { console.log('Έγινε έλεγχος πριν ' + Math.round((Date.now() - st.lastRefresh) / 60000) + ' λεπτά, δεν χρειάζεται ακόμα.'); return; }
  if (!st) { st = seed(); console.log('Πρώτη φορά: ξεκινώ από τις τιμές της έρευνας.'); }
  st.settings = { zip: '61100' };
  const n0 = (st.log || []).length, res = await E.refresh(st, { mode: process.env.WHY === 'schedule' ? 'bg' : 'all' }), out = [];
  E.shopList(st).forEach(s => { if (!E.only(s)) { const q = st.shops[s.id] || {}; out.push([q.ok ? '✅' : '⚠️', s.name + ' (κουπόνια)', Object.keys(q.codes || {}).length, '', q.ok ? '' : (q.err || '')]); return; } const r = st.shops[s.id] || {}, L = Object.values(st.items).filter(i => i.shop === s.id && i.stock), c = L.filter(i => E.view(st, i, s).state === 'cart').length; out.push([r.ok ? '✅' : '⚠️', s.name + (s.unv ? ' (νέο)' : ''), L.length, c, r.ok ? (r.cartErr || '') : (r.err || '')]); });
  const ev = (st.log || []).slice(0, Math.max(0, (st.log || []).length - n0)), sum = res.ok + ' από ' + res.n + ' καταστήματα, ' + Object.values(st.items).filter(i => i.stock).length + ' διαθέσιμες μπαταρίες, ' + ev.length + ' αλλαγές, ' + net.n + ' αιτήματα, ' + Math.round(res.ms / 1000) + ' δευτ.' + (st.findErr ? ' Αναζήτηση νέων: ' + st.findErr : '');
  console.log(sum); out.forEach(r => console.log(r.join(' | '))); ev.slice(0, 40).forEach(e => console.log(' ', e.k, e.id, e.x || '', e.a || '', e.b || ''));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### ' + sum + '\n\n| | Κατάστημα | Διαθέσιμες | Με τελική τιμή | |\n|-|-|-|-|-|\n' + out.map(r => '| ' + r.join(' | ') + ' |').join('\n') + '\n');
  /* Τα νούμερα των επισκέψεων δίπλα στα δεδομένα, για να μη χάνονται όταν περάσει ο μήνας */
  try { const r = await fetch('https://data.jsdelivr.com/v1/stats/packages/gh/' + (process.env.REPO || 'Scar4face/mpataries-eu') + '@main/files?period=year&limit=100', { signal: AbortSignal.timeout(20000) }), a = r.status === 200 ? JSON.parse(await r.text()) : []; const v = {}; a.forEach(f => { const m = /^\/c\/([a-z-]+)\.txt$/.exec(f.name), o = {}; if (!m) return; Object.keys(f.hits.dates).forEach(d => { if (f.hits.dates[d]) o[d] = f.hits.dates[d]; }); v[m[1]] = o; }); if (Object.keys(v).length) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'visits.json'), JSON.stringify(v)); } } catch (e) { }
  fs.rmSync(path.join(dir, 'zones.json'), { force: true });
  if (!res.ok) { console.log('Κανένα κατάστημα δεν απάντησε, κρατώ τα προηγούμενα.'); return; }
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(F, JSON.stringify(E.exportCloud(st)));
})().catch(e => { console.log('ΣΦΑΛΜΑ', e); process.exitCode = 1; });
