/* Ετοιμάζει τα αρχεία που δημοσιεύονται (web και ενημερώσεις κινητού) και που μπαίνουν στο APK.
   node cloud/site.js <φάκελος εξόδου> [προηγούμενο update.json] */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const A = path.join(__dirname, '..', 'assets'), out = process.argv[2], prevF = process.argv[3];
const sha = d => crypto.createHash('sha256').update(d).digest('hex');
const names = fs.readdirSync(A).filter(n => /^[a-z0-9-]+\.(html|js|css|woff2|txt|png|webmanifest)$/.test(n) && n !== 'version.js' && n !== 'version.txt').sort();
const src = {}; names.forEach(n => { src[n] = fs.readFileSync(path.join(A, n)); });
/* Η σελίδα με τις επισκέψεις δεν είναι κομμάτι της εφαρμογής: δεν πάει στο κινητό και δεν μετρά ως νέα έκδοση */
const h = sha(names.filter(n => !/^stats\./.test(n)).map(n => n + ':' + sha(src[n])).join('\n')).slice(0, 16);
let prev = null; try { prev = JSON.parse(fs.readFileSync(prevF, 'utf8')); } catch (e) { }
/* Ίδιο περιεχόμενο = ίδια έκδοση, για να μην ενημερώνεται το κινητό χωρίς λόγο. Αριθμός έκδοσης: τα λεπτά από το 1970. */
const v = prev && prev.h === h ? prev.v : Math.max(Math.floor(Date.now() / 60000), prev ? prev.v + 1 : 0);
src['version.js'] = Buffer.from('window.APP = { v: ' + v + ', h: "' + h + '" };\n');
['index.html', 'bg.html', 'stats.html'].forEach(n => { src[n] = Buffer.from(src[n].toString('utf8').replace(/(src|href)="([a-z0-9-]+\.(?:js|css|png|webmanifest))"/g, (m, a, f) => { if (!src[f]) throw new Error('λείπει ' + f); return a + '="' + f + '?h=' + sha(src[f]).slice(0, 10) + '"'; })); });
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
Object.keys(src).forEach(n => fs.writeFileSync(path.join(out, n), src[n]));
const g = {}; new Function('window', src['config.js'].toString('utf8'))(g);
/* Το κινητό έχει ήδη εικονίδια και γραμματοσειρές μέσα στο APK */
const files = {}; Object.keys(src).filter(n => /\.(html|js|css)$/.test(n) && n !== 'sw.js' && !/^stats\./.test(n)).forEach(n => { files[n] = sha(src[n]); });
fs.writeFileSync(path.join(out, 'update.json'), JSON.stringify({ v, h, api: 2, at: v * 60000, files, notes: (g.CHANGES || []).slice(0, 12) }, null, 1));
fs.writeFileSync(path.join(out, 'version.txt'), String(v)); fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('έκδοση ' + v + ' (' + h + '), ' + Object.keys(src).length + ' αρχεία' + (prev && prev.h === h ? ', καμία αλλαγή' : ''));
