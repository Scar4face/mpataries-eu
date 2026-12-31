/* Το δίκτυο του ωριαίου ελέγχου: ίδια συμπεριφορά με το κινητό, κάθε έλεγχος έχει δικά του cookies και άρα δικό του άδειο καλάθι */
const UA = 'Mozilla/5.0 (compatible; MpatariesEU/1.1; +https://github.com/' + (process.env.REPO || 'Scar4face/mpataries-eu') + ')';
const base = h => h.toLowerCase().replace(/^www\./, '');
module.exports = function () {
  const jars = new Map(), M = { n: 0, by: {} }, next = {}, nap = ms => new Promise(ok => setTimeout(ok, ms)), GAP = process.env.FAST ? 0 : 350;
  M.call = async function (q) {
    let url = q.url, method = q.method || 'GET', body = q.body === null ? undefined : q.body, key = q.jar || 'x'; if (!jars.has(key)) { jars.set(key, new Map()); if (jars.size > 400) jars.delete(jars.keys().next().value); } const jar = jars.get(key);
    let wait = 0; for (let hop = 0; hop < 6; hop++) {
      const u = new URL(url), h = base(u.host), H = { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9,el;q=0.8' }, ck = {}; if (u.protocol !== 'https:') throw new Error('μόνο https');
      for (const k in q.headers || {}) { if (/^cookie$/i.test(k)) q.headers[k].split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) ck[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }); else H[k] = q.headers[k]; }
      jar.forEach((v, k) => { const i = k.lastIndexOf('@'), d = k.slice(i + 1); if (h === d || h.endsWith('.' + d)) ck[k.slice(0, i)] = v; });
      const c = Object.keys(ck).map(k => k + '=' + ck[k]).join('; '); if (c) H.Cookie = c;
      /* Ένα ένα και με μικρή ανάσα σε κάθε κατάστημα */
      const t = Date.now(), at = Math.max(t, next[h] || 0); next[h] = at + GAP; if (at > t) await nap(at - t);
      M.n++; M.by[h] = (M.by[h] || 0) + 1; let r;
      try { r = await fetch(url, { method, headers: H, body: method === 'GET' ? undefined : body, redirect: 'manual', signal: AbortSignal.timeout(q.slow ? 60000 : 35000) }); } catch (e) { throw new Error(e.name === 'TimeoutError' ? 'δεν απάντησε εγκαίρως' : 'δίκτυο: ' + (e.cause && e.cause.code || e.message)); }
      /* «Πολλά αιτήματα»: περιμένουμε όσο ζητά το κατάστημα και ξαναδοκιμάζουμε έως δύο φορές */
      if (r.status === 429 && wait < 2) { wait++; hop--; const s = Math.min(45, Math.max(1, +r.headers.get('retry-after') || 12 * wait)); next[h] = Date.now() + s * (process.env.FAST ? 1 : 1000); await r.text(); continue; }
      (r.headers.getSetCookie ? r.headers.getSetCookie() : []).forEach(l => { const p = l.split(';'), i = p[0].indexOf('='); if (i <= 0) return; const n = p[0].slice(0, i).trim(), v = p[0].slice(i + 1).trim(); let d = h, kill = !v; p.slice(1).forEach(x => { x = x.trim().toLowerCase(); if (x.startsWith('domain=')) { const z = base(x.slice(7).replace(/^\./, '')); if (h === z || h.endsWith('.' + z)) d = z; } if (x === 'max-age=0' || x.startsWith('max-age=-')) kill = true; }); if (kill) jar.delete(n + '@' + d); else jar.set(n + '@' + d, v); });
      const loc = r.headers.get('location'); if (r.status >= 300 && r.status < 400 && loc) { url = new URL(loc, url).toString(); if (r.status !== 307 && r.status !== 308 && method !== 'GET') { method = 'GET'; body = undefined; } continue; }
      const hs = {}; r.headers.forEach((v, k) => { if (k !== 'set-cookie') hs[k] = v; }); return { status: r.status, url, headers: hs, text: await r.text() };
    }
    throw new Error('πολλές ανακατευθύνσεις');
  };
  return M;
};
