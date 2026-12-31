/* Ανοίγει την εφαρμογή σε Chrome με ψεύτικα καταστήματα: στο μέγεθος του S25 Ultra όπως στο κινητό, ή σαν σελίδα web με {web:1,w:1440} */
process.env.TZ='Europe/Athens';
const fs=require('fs'),path=require('path'),http=require('http');
const {chromium}=require(process.env.PW||'playwright');const {execFileSync}=require('child_process');
const A=path.join(__dirname,'..','assets');const {SHOPS,CANDIDATES}=require(A+'/shops.js');globalThis.CANDIDATES=CANDIDATES;
const src=fs.readFileSync(A+'/seed.js','utf8');const SEED=JSON.parse(src.slice(src.indexOf('{'),src.lastIndexOf('}')+1));
module.exports=async function(opt){
  opt=opt||{};const M=require('./mock.js')(SEED,SHOPS);M.delay=opt.delay===undefined?30:opt.delay;if(opt.offline)M.handle=async()=>{throw new Error('δίκτυο: δεν βρέθηκε το κατάστημα')};
  const types={js:'text/javascript',css:'text/css',html:'text/html; charset=utf-8',woff2:'font/woff2',txt:'text/plain',png:'image/png',webmanifest:'application/manifest+json',json:'application/json'};
  const D=path.join(require('os').tmpdir(),'site-'+process.pid);if(!fs.existsSync(D))execFileSync('node',[path.join(__dirname,'..','cloud','site.js'),D]);const over=opt.over||{};
  const srv=http.createServer((q,r)=>{const nm=path.basename(q.url.split('?')[0])||'index.html',f=path.join(D,nm);if(over[nm]===undefined&&!fs.existsSync(f)){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':types[nm.split('.').pop()]});r.end(over[nm]!==undefined?over[nm]:fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,r));const base='http://127.0.0.1:'+srv.address().port;
  const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
  const cx=await br.newContext({viewport:{width:opt.w||412,height:opt.h||891},deviceScaleFactor:opt.dpr||2,hasTouch:!opt.web||(opt.w||412)<1000,isMobile:!opt.web||(opt.w||412)<1000,colorScheme:opt.web&&opt.dark?'dark':'light',reducedMotion:opt.motion?'no-preference':'reduce',locale:'el-GR',timezoneId:'Europe/Athens'});const pg=await cx.newPage();
  const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errs.push(m.text())});
  if(!opt.web)await pg.exposeFunction('__mock',async q=>{try{return await M.handle(q)}catch(e){return {error:String(e.message||e)}}});
  const files=opt.files||{};
  if(opt.store)await pg.addInitScript(o=>{try{if(!localStorage.getItem('mpataries-eu'))localStorage.setItem('mpataries-eu',o)}catch(e){}},opt.store);
  if(!opt.web)await pg.addInitScript(o=>{const res={},store=o.files;window.__calls=[];window.Native={http(id,j){const q=JSON.parse(j);window.__mock({method:q.m,url:q.u,headers:q.h,body:q.b,jar:q.j}).then(r=>{res[id]=r;window.__net(id)})},meta(id){const r=res[id];return JSON.stringify(r.error?{error:r.error}:{status:r.status,url:'',headers:r.headers})},body(id){return res[id].text},done(id){delete res[id]},load(n){return store[n]||''},save(n,t){store[n]=t;window.__saved=(window.__saved||0)+1},
    isDark(){return !!o.dark},bars(d){window.__bars=d},canNotif(){return o.notif===undefined?true:o.notif},askNotif(){window.__calls.push('ask');setTimeout(()=>window.App.notif(true),50)},open(u){window.__calls.push('open '+u)},copy(t){window.__calls.push('copy '+t)},notice(t){window.__calls.push('notify '+t)},busy(b){window.__busy=b},sleep(id,ms){setTimeout(()=>window.__wake(id),ms)},schedule(h){window.__calls.push('schedule '+h)},info(){return '{"version":"1.1"}'},booted(v){window.__booted=v},reload(){window.__calls.push('reload')},webUpdate(id,m,b){window.__calls.push('update '+b);window.__upd=m;res[id]={status:200,headers:{},text:'ok'};setTimeout(()=>window.__net(id),20)},appSettings(){window.__calls.push('settings')},bgDone(n){window.__bg=n}}},{files,dark:opt.dark,notif:opt.notif});
  // φωτογραφίες: ένα απλό σχήμα στη θέση των αληθινών
  await pg.route(/^https:\/\//,async r=>{const u=r.request().url();
    if(opt.web&&r.request().resourceType()==='fetch'){const q=r.request(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});
      const host=new URL(u).host;if(/basengreen|nkon|easunpower|ecb\.europa|aelion|web\.archive/.test(host)){M.cors=(M.cors||[]).concat(host);return r.abort()}
      try{const x=await M.handle({method:q.method(),url:u,headers:q.headers(),body:q.postData()});return r.fulfill({status:x.status,headers:Object.assign({},H,x.headers),contentType:'application/json',body:x.text})}catch(e){return r.abort()}}
    let hsh=0;for(const c of u)hsh=(hsh*31+c.charCodeAt(0))|0;const l=70+Math.abs(hsh)%20;r.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#fff"/><rect x="${170+Math.abs(hsh)%40}" y="70" width="${220-Math.abs(hsh)%60}" height="450" rx="22" fill="hsl(${Math.abs(hsh)%360} 14% ${l}%)" stroke="#9aa5b5" stroke-width="4"/><rect x="230" y="110" width="120" height="60" rx="8" fill="#223047"/><circle cx="300" cy="420" r="16" fill="#4cc38a"/></svg>`})});
  await pg.goto(base+'/'+(opt.page||'index.html')+(opt.hash||''));
  return {M,pg,br,srv,errs,shot:(n)=>pg.screenshot({path:'/tmp/shots/'+n+'.png'}),end:async()=>{await br.close();srv.close()}};
};
