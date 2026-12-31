/* Βάζει τα ψεύτικα καταστήματα στη θέση του δικτύου, για δοκιμή του ωριαίου ελέγχου: node -r ./test/fakenet.js cloud/run.js φάκελος */
const fs=require('fs'),path=require('path'),A=path.join(__dirname,'..','assets'),{SHOPS,CANDIDATES}=require(A+'/shops.js');globalThis.CANDIDATES=CANDIDATES;
const s=fs.readFileSync(A+'/seed.js','utf8'),SEED=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1)),M=require('./mock.js')(SEED,SHOPS);
if(process.env.FAKE){const f=JSON.parse(process.env.FAKE);Object.assign(M,f);}
globalThis.fetch=async(url,o)=>{o=o||{};const r=await M.handle({url:String(url),method:o.method,headers:o.headers,body:o.body,jar:(o.headers&&o.headers.Cookie||'').match(/zjar=(\w+)/)?RegExp.$1:undefined,_:1});const h=new Headers(r.headers);return {status:r.status,headers:h,text:async()=>r.text}};
/* Το ψεύτικο καλάθι ξεχωρίζει από το cookie, όπως στα αληθινά */
const H=M.handle;let n=0;M.handle=async q=>{const had=q.jar;if(!had)q.jar='j'+(++n);const r=await H(q);if(!had)r.headers=Object.assign({},r.headers,{'set-cookie':'zjar='+q.jar+'; path=/'});return r};
