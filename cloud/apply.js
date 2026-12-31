/* Εφαρμόζει μικρές αλλαγές: updates/*.json = [{f: αρχείο, a: παλιό κομμάτι, b: νέο}] ή {f, all: ολόκληρο το αρχείο} ή {f, del: 1}. Κάθε παλιό κομμάτι πρέπει να υπάρχει ακριβώς μία φορά, αλλιώς δεν αλλάζει τίποτα. */
const fs = require('fs'), path = require('path'), D = 'updates', M = {}; let bad = 0;
const L = fs.existsSync(D) ? fs.readdirSync(D).filter(n => /\.json$/.test(n)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : [];
L.forEach(n => {
  let ops; try { ops = JSON.parse(fs.readFileSync(path.join(D, n), 'utf8')); } catch (e) { console.log('::error::' + n + ' δεν διαβάζεται: ' + e.message); bad = 1; return; }
  ops.forEach((o, i) => {
    if (!/^[\w.\/-]+$/.test(o.f) || /\.\.|^\/|^\.git|\.(?:p12|pass)$/.test(o.f)) { console.log('::error::' + n + ' #' + i + ' μη επιτρεπτό αρχείο ' + o.f); bad = 1; return; }
    if (o.del) { M[o.f] = null; return; } if (o.all !== undefined) { M[o.f] = o.all; return; } if (M[o.f] === undefined) M[o.f] = fs.existsSync(o.f) ? fs.readFileSync(o.f, 'utf8') : '';
    const k = M[o.f].split(o.a).length - 1; if (k !== 1) { console.log('::error::' + n + ' #' + i + ' στο ' + o.f + ' βρέθηκε ' + k + ' φορές: ' + o.a.slice(0, 80)); bad = 1; return; } M[o.f] = M[o.f].split(o.a).join(o.b);
  });
});
if (bad) process.exit(1); Object.keys(M).forEach(f => { if (M[f] === null) { fs.rmSync(f, { force: true }); return; } fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.new', M[f]); fs.renameSync(f + '.new', f); }); L.forEach(n => fs.unlinkSync(path.join(D, n))); if (L.length) console.log('Εφαρμόστηκαν: ' + L.join(', '));
