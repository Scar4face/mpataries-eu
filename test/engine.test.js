process.env.TZ='Europe/Athens';
const {SHOPS,CANDIDATES}=require('../assets/shops.js');globalThis.SHOPS=SHOPS;globalThis.CANDIDATES=CANDIDATES;globalThis.window=undefined;
const E=require('../assets/engine.js');const seedState=fresh=>{const s=JSON.parse(JSON.stringify(SEED0));E.adopt(s,!!fresh);return s};
const src=require('fs').readFileSync(__dirname+'/../assets/seed.js','utf8');const SEED0=JSON.parse(src.slice(src.indexOf('{'),src.lastIndexOf('}')+1));
const mk=require('./mock.js');E.fast=true;let ok=0,bad=0;
const T=(n,c,x)=>{if(c)ok++;else{bad++;console.log('✗ '+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,400):''))}};
const near=(a,b,d)=>Math.abs(a-b)<=(d||0.02);
let now=Date.parse('2026-12-31T09:00:00+02:00');E.now=()=>now;
const find=(st,shop,name)=>Object.values(st.items).find(i=>i.shop===shop&&i.name.includes(name));
const V=(st,it)=>E.view(st,it,E.shopById(st,it.shop));
(async()=>{
  // 1. Πρώτο άνοιγμα: ίδιες τιμές, τίποτα δεν πρέπει να αλλάξει ή να βγει «νέο»
  let M=mk(SEED0,SHOPS);E.transport=M.handle;let st=seedState();const before={};Object.values(st.items).forEach(i=>before[i.id]=V(st,i).total);
  let ev=[];let r=await E.refresh(st,{mode:'open',on:e=>ev.push(e.t)});
  T('όλα τα καταστήματα απάντησαν',r.ok===SHOPS.length,Object.entries(st.shops).filter(([k,s])=>s.ok===false).map(([k,s])=>k+':'+s.err));
  const diff=Object.values(st.items).filter(i=>i.stock&&!near(V(st,i).total,before[i.id],0.6)).map(i=>[i.id,i.name,before[i.id],V(st,i).total,V(st,i).state]);
  T('ίδια τελικά σύνολα μετά τον έλεγχο',diff.length===0,diff);
  T('δεν βγήκαν ψεύτικα νέα',r.added.length===0,r.added);T('δεν χάθηκε καμία',Object.values(st.items).filter(i=>i.gone).length===0,Object.values(st.items).filter(i=>i.gone).map(i=>i.id));
  T('95 μπαταρίες',Object.keys(st.items).length===95,Object.keys(st.items).filter(i=>!SEED0.items[i]));
  const nReq=M.log.length;T('λογικός αριθμός αιτημάτων στο άνοιγμα',nReq<420,nReq);console.log('αιτήματα στο πρώτο άνοιγμα:',nReq,' NKON:',M.log.filter(x=>/nkon/.test(x)).length);
  // 2. Δεύτερο άνοιγμα λίγα λεπτά μετά: ένα δείγμα ανά κατάστημα
  M.log.length=0;now+=20*60e3;r=await E.refresh(st,{mode:'open'});console.log('αιτήματα στο δεύτερο άνοιγμα:',M.log.length);T('δεύτερο άνοιγμα ελαφρύ',M.log.length<170,M.log.length);
  // 3. Πτώση τιμής + παρακολούθηση
  const dt=find(st,'datouboss','Datouboss');st.watch[dt.id]={on:1,from:V(st,dt).total,target:1400};
  M.price[dt.id]=1500;now+=3600e3*5;r=await E.refresh(st,{mode:'bg'});let v=V(st,dt);
  T('νέα τιμή με κουπόνι',near(v.total,1500*(1-203.88/1699),0.05),v);T('βρέθηκε πτώση',r.drops.some(d=>d.id===dt.id),r.drops);
  let al=E.alerts(st,r);T('ειδοποίηση στόχου',al.some(a=>a.id===dt.id&&a.k==='target'),al);
  T('δεν ξαναστέλνει την ίδια ειδοποίηση',!E.alerts(st,{added:[],joined:[]}).some(a=>a.id===dt.id));
  // 4. Λήγει το κουπόνι
  M.noauto.datouboss=1;now+=3600e3*8;r=await E.refresh(st,{mode:'open'});v=V(st,dt);T('χωρίς κουπόνι όταν λήξει',near(v.total,1500)&&v.off===0,v);T('κουπόνι σημειώθηκε ληγμένο',st.shops.datouboss.codes.CG12.st==='no',st.shops.datouboss.codes);
  // 5. Νέος κωδικός στη σελίδα
  M.html={datouboss:'New Year sale! Use code: NY2027 to get 15% off'};M.codes.datouboss={NY2027:0.15};now+=3600e3*4;r=await E.refresh(st,{mode:'open'});v=V(st,dt);T('βρήκε νέο κωδικό μόνο του',near(v.total,1275)&&v.code==='NY2027',[v.total,v.code,st.shops.datouboss.codes]);
  // 6. Νέα μπαταρία και νέα μάρκα σε υπάρχον κατάστημα
  M.extra.nkon=[{id:'nkon:9001-16',pid:9001,vid:null,shop:'nkon',name:'Volthaus',brand:'Volthaus',kwh:16,ah:null,price:1499,stock:true,url:'https://www.nkon.nl/en/volthaus.html',img:'https://x/y.jpg',sku:'VH16',cur:'EUR'}];
  now+=3600e3*3;r=await E.refresh(st,{mode:'bg'});T('νέα μπαταρία μπήκε μόνη της',r.added.length===1&&st.items['nkon:9001-16'],r.added);
  const nb=st.items['nkon:9001-16'];v=V(st,nb);T('με μεταφορικά',v.state==='cart'&&near(v.total,1649),v);al=E.alerts(st,r);T('ειδοποίηση για νέα μάρκα',al.some(a=>a.k==='new'&&/Volthaus/.test(a.title)&&/Volthaus/.test(a.text)),al);T('σήμανση νέας',nb.first===now||nb.first>0);
  // 7. Νέο κατάστημα αρχίζει να στέλνει
  M.extra.litime=[{id:'litime:77-16',pid:77,vid:771,shop:'litime',name:'LiTime',brand:'LiTime',kwh:16.08,ah:314,price:1400,stock:true,url:'https://www.litime.de/products/p-77',img:'https://x/z.jpg',cur:'EUR'}];
  now+=864e5*8;r=await E.refresh(st,{mode:'bg'});T('μπήκε νέο κατάστημα',r.joined.indexOf('litime')>=0,[r.joined,st.shops.litime]);al=E.alerts(st,r);T('ειδοποίηση για κατάστημα',al.some(a=>a.k==='shop'),al);T('μπαίνει στη λίστα',E.visible(st,'16').some(x=>x.shop.id==='litime'));
  // 8. Κατάστημα πέφτει / ζητά επιβεβαίωση ανθρώπου
  M.down.basengreen=true;now+=3600e3*3;const bg=find(st,'basengreen','16 kWh');const tb=V(st,bg).total;r=await E.refresh(st,{mode:'open'});T('κρατά την τελευταία γνωστή',V(st,bg).total===tb&&st.shops.basengreen.ok===false,st.shops.basengreen);M.down={};
  // 9. Εξαντλείται
  M.soldout[bg.id]=1;now+=3600e3*3;r=await E.refresh(st,{mode:'open'});T('εξαντλημένη φεύγει από τη λίστα',!bg.stock&&!E.visible(st,'16').some(x=>x.it.id===bg.id));T('φαίνεται αν ζητηθούν εξαντλημένες',E.visible(st,'16',{sold:1}).some(x=>x.it.id===bg.id));delete M.soldout[bg.id];
  // 10. Ισοτιμία
  const hk=find(st,'hakadi','16 kWh έτοιμη, BMS PACEEX');const h0=V(st,hk).total;M.fx=1.2;now+=3600e3*7;st.shops.hakadi.scan=now;r=await E.refresh(st,{mode:'open'});T('το δολάριο αλλάζει το ποσό σε ευρώ',near(V(st,hk).total,1662.5/1.2,0.6),[h0,V(st,hk).total]);M.fx=1.0597;
  // 11. Αλλαγή τοποθεσίας
  st.settings.country='DE';st.settings.zip='10115';st.settings.city='Berlin';now+=3600e3*7;const bo=find(st,'blackoutsolar','Felicity FLB');T('πριν τον έλεγχο λέει τιμή σελίδας',V(st,bo).state==='page');r=await E.refresh(st,{mode:'manual'});v=V(st,bo);T('ΦΠΑ νέας χώρας 19%',v.state==='cart'&&near(v.vat,(1540+229)*0.19,0.05),v);st.settings={zip:'61100',unv:true,inv:12,invb:'EASUN'};
  // 12. Πρόσθεσε κατάστημα
  let e1;try{await E.probeShop(st,'www.nkon.nl')}catch(e){e1=e.message}T('δεν βάζει διπλό κατάστημα',/υπάρχει ήδη/.test(e1||''),e1);
  let e2;try{await E.probeShop(st,'example.com')}catch(e){e2=e.message}T('λέει όταν δεν διαβάζεται',/δεν δίνει τις τιμές/.test(e2||''),e2);
  // 13. Αρχείο
  M.archive[bo.url.split('?')[0]]=[['20260501120000','1650.00'],['20260801120000','1590.00'],['20260901120000','1790','USD']];const ar=await E.archive(st,bo,{});T('παλιές τιμές μόνο στο ίδιο νόμισμα',ar.points.length===2&&st.hist[bo.id].filter(p=>p[3]).length===2,ar);
  // 14. Γνώμη
  st=seedState();const o=E.opinion(st,find(st,'basengreen','16 kWh'));T('γνώμη έχει ναι και προσοχή',o.yes.length>=3&&o.no.length>=2,o);console.log('\nBasenGreen ΝΑΙ:\n - '+o.yes.join('\n - ')+'\nΠΡΟΣΟΧΗ:\n - '+o.no.join('\n - '));
  // 15. Διπλά
  const ez=E.visible(st,'16').filter(x=>x.shop.id==='easun');T('μία EASUN 15 kWh, όχι δύο ίδιες',ez.length===1,ez.map(x=>x.it.name));
  // 16. refreshOne, εξαντλημένο στο καλάθι
  const wc=find(st,'wattcycle','5 kWh τοίχου');const k=await E.refreshOne(st,wc.id);T('έλεγχος μίας',near(k.total,855),k);M.soldout[wc.id]=1;let e3;try{await E.refreshOne(st,wc.id)}catch(e){e3=e.message}T('καταλαβαίνει ότι εξαντλήθηκε',!wc.stock,e3);
  // πίνακας EASUN χωρίς τη στήλη του μοντέλου
  const tb1='<table><tr><td><p>Model</p></td><td><p>51.2V100Ah</p></td><td><p>51.2V200Ah</p></td></tr><tr><td><p>Continuous Discharge Current</p></td><td><p>100A</p></td><td><p>100A</p></td></tr><tr><td>Weight</td><td>42KG</td><td>79KG</td></tr></table>';
  const s1=E.spec(E.text(tb1),'Easun 51.2V 300Ah',{ah:300,kwh:15.36}),s2=E.spec(E.text(tb1),'Easun 51.2V 100Ah',{ah:100,kwh:5.12});T('δεν δανείζεται ρεύμα άλλου μοντέλου',!s1.dis&&!s1.kg,s1);T('διαβάζει τη δική του στήλη',s2.dis===100&&s2.kg===42,s2);

  // 17. Επίσημη πύλη του Shopify: ίδιες τιμές με το καλάθι των καταστημάτων
  now=Date.parse('2026-12-31T09:00:00+02:00');M=mk(SEED0,SHOPS);E.transport=M.handle;st=seedState();E.web=true;const b17={};Object.values(st.items).forEach(i=>b17[i.id]=V(st,i).total);
  Object.values(st.items).forEach(i=>{const s=E.shopById(st,i.shop);if(s.type==='shopify'&&!s.klip&&i.chk&&i.shop!=='blackoutsolar')i.chk.at=0;});M.log.length=0;r=await E.refresh(st,{mode:'manual',noFind:1});
  const d17=Object.values(st.items).filter(i=>i.stock&&!near(V(st,i).total,b17[i.id],1)).map(i=>[i.id,b17[i.id],V(st,i).total,V(st,i).state,i.chkErr]);T('web: ίδια σύνολα μέσω Shopify',d17.length===0,d17);
  T('web: δεν αγγίζει ό,τι δεν διαβάζει ο browser',!M.log.some(x=>/basengreen|nkon|easunpower|cart/.test(x)),M.log.filter(x=>/basengreen|nkon|easunpower|cart/.test(x)).slice(0,5));
  T('web: δεν ελέγχει καλάθι που δεν μπορεί',(await E.refreshOne(st,find(st,'basengreen','16 kWh').id))===null);
  E.web=false;
  // 18. Το καλάθι του καταστήματος δεν απαντά: ρωτά την πύλη
  st=seedState();const d18=find(st,'datouboss','Datouboss');const h18=M.handle;E.transport=q=>/datouboss\.com\/cart/.test(q.url)?Promise.reject(new Error('timeout')):h18(q);const k18=await E.refreshOne(st,d18.id);T('εφεδρικός έλεγχος μέσω Shopify',near(k18.total,1495.12,0.5),k18);E.transport=M.handle;
  // 19. Νέα brands από τον κατάλογο
  st=seedState();await E.refresh(st,{mode:'open',noFind:1});
  M.newShops=[{host:'www.voltara-energy.de',name:'Voltara Energy',cur:'EUR',items:[{pid:5001,vid:50011,name:'Voltara',kwh:16,ah:314,price:1550,shipP:90},{pid:5002,vid:50021,name:'Voltara',kwh:5.12,ah:100,price:700,shipP:40}]},
    {host:'cheapscam.shop',name:'Cheap Scam',cur:'EUR',items:[{pid:5003,vid:50031,name:'x',kwh:16,ah:314,price:500,shipP:0}]},{host:'expensive.example.com',name:'Expensive',cur:'EUR',items:[{pid:5004,vid:50041,name:'x',kwh:16,ah:314,price:5200,shipP:0}]},
    {host:'noship.eu',name:'NoShip',cur:'EUR',items:[{pid:5005,vid:50051,name:'x',kwh:16,ah:314,price:1500,chk:{noship:1}}]},{host:'zero.shop',name:'Zero',cur:'EUR',items:[{pid:5006,vid:50061,name:'x',kwh:16,ah:314,price:0.01,shipP:0}]}];
  M.born['voltara-energy.de']='2018-04-02T00:00:00Z';now+=864e5;r=await E.refresh(st,{mode:'bg'});
  const nv=(st.custom||[]).map(s=>s.host);T('βρήκε μόνο το λογικό κατάστημα',nv.length===1&&nv[0]==='www.voltara-energy.de',[nv,st.findErr]);const ns=st.custom[0]||{};T('ξέρει από πότε υπάρχει',ns.born===Date.parse('2018-04-02T00:00:00Z'),ns);
  const vis=E.visible(st,'16');T('το νέο μπαίνει τελευταίο, σε δική του ομάδα',vis[vis.length-1].shop.unv===1&&vis.filter(x=>x.shop.unv).length===1,vis.map(x=>x.shop.name));const nvIt=vis[vis.length-1];T('με αληθινή τελική τιμή',nvIt.v.state==='cart'&&near(nvIt.v.total,1640,1),nvIt.v);
  T('δεν βγαίνει ποτέ φθηνότερη πριν ελεγχθεί',(M.price[nvIt.it.id]=1,E.cheapest(st,'16').id!==nvIt.it.id));delete M.price[nvIt.it.id];
  al=E.alerts(st,r);T('μία ειδοποίηση για το νέο κατάστημα',al.filter(a=>a.k==='found').length===1&&/Voltara/.test(al.find(a=>a.k==='found').text),al);T('δεν την ξαναστέλνει',!E.alerts(st,r).some(a=>a.k==='found'));
  T('γράφτηκε στη ροή',st.log.some(x=>x.k==='found'),st.log.slice(0,3));const o19=E.opinion(st,nvIt.it);T('προειδοποιεί ότι είναι μη ελεγμένο',/δεν το έχουμε ελέγξει/.test(o19.no.join()),o19.no);
  const c19=E.exportCloud(st);T('το αρχείο για το web δεν έχει τίποτα προσωπικό',!JSON.stringify(c19).match(/"watch"|"settings"|"theme"|"custom"/)&&c19.found.length===1,Object.keys(c19));
  E.trust(st,ns.id,true);T('το εμπιστεύεται',!E.shopById(st,ns.id).unv&&E.visible(st,'16').some(x=>x.shop.id===ns.id&&!x.shop.unv));
  E.trust(st,ns.id,false);T('το κρύβει',!E.shopById(st,ns.id)&&!Object.values(st.items).some(i=>i.shop===ns.id));now+=864e5*2;r=await E.refresh(st,{mode:'bg'});T('δεν ξαναμπαίνει αν το έκρυψες',!(st.custom||[]).length,st.custom);
  // 20. Ροή αλλαγών
  st=seedState();M=mk(SEED0,SHOPS);E.transport=M.handle;now=Date.parse('2026-12-31T09:00:00+02:00');await E.refresh(st,{mode:'open',noFind:1});T('το πρώτο άνοιγμα δεν γεμίζει τη ροή',!(st.log||[]).length,st.log);
  const d20=find(st,'datouboss','Datouboss'),w20=find(st,'wattcycle','5 kWh τοίχου');M.price[d20.id]=1600;M.soldout[w20.id]=1;now+=5*3600e3;await E.refresh(st,{mode:'open',noFind:1});const ks=st.log.map(x=>x.k+':'+x.id);T('πτώση στη ροή',st.log.some(x=>x.k==='drop'&&x.id===d20.id&&x.b<x.a),ks);T('εξαντλημένη στη ροή',st.log.some(x=>x.k==='sold'&&x.id===w20.id),ks);
  delete M.soldout[w20.id];now+=5*3600e3;await E.refresh(st,{mode:'open',noFind:1});T('ξανά διαθέσιμη στη ροή',st.log[0].k==='back',st.log.slice(0,2));M.fx=1.2;now+=8*3600e3;const n20=st.log.length;st.shops.hakadi.scan=now;await E.refresh(st,{mode:'open',noFind:1});T('η ισοτιμία δεν γράφεται ως αλλαγή τιμής',!st.log.slice(0,st.log.length-n20).some(x=>x.k==='drop'||x.k==='rise'),st.log.slice(0,3));
  // 21. Ό,τι στέλνει ο ωριαίος έλεγχος
  const cl=seedState();E.cloud=true;M=mk(SEED0,SHOPS);E.transport=M.handle;now=Date.parse('2026-12-31T10:00:00+02:00');await E.refresh(cl,{mode:'bg',noFind:1});const bg21=find(cl,'basengreen','16 kWh');M.price[bg21.id]=1300;M.newShops=[{host:'www.voltara-energy.de',name:'Voltara Energy',cur:'EUR',items:[{pid:5001,vid:50011,name:'Voltara',kwh:16,ah:314,price:1550,shipP:90}]}];now+=5*3600e3;await E.refresh(cl,{mode:'bg'});E.cloud=false;const snap=JSON.parse(JSON.stringify(E.exportCloud(cl)));
  T('ο ωριαίος έλεγχος έπιασε την πτώση',snap.log.some(x=>x.k==='drop'&&x.id===bg21.id),snap.log);
  E.web=true;const wb=seedState();wb.lastRefresh=1;T('το web παίρνει την τιμή του BasenGreen',!!E.mergeCloud(wb,snap)&&near(V(wb,wb.items[bg21.id]).total,V(cl,bg21).total,0.02)&&V(cl,bg21).total<1300.01,V(wb,wb.items[bg21.id]).total);T('και τη ροή',wb.log.some(x=>x.k==='drop'&&x.id===bg21.id));T('και το νέο κατάστημα, ως μη ελεγμένο',(wb.custom||[]).length===1&&wb.custom[0].unv===1,wb.custom);T('δεν το ξαναδιαβάζει',E.mergeCloud(wb,snap)===false);E.web=false;
  const ph=seedState();ph.lastRefresh=1;Object.keys(ph.shops).forEach(k=>{ph.shops[k].at=now+1e3;ph.shops[k].ok=true});const p0=V(ph,ph.items[bg21.id]).total;E.mergeCloud(ph,snap);T('το κινητό κρατά τον δικό του πιο πρόσφατο έλεγχο',V(ph,ph.items[bg21.id]).total===p0);T('αλλά μαθαίνει το νέο κατάστημα',(ph.custom||[]).length===1);
  ph.shops.nkon.ok=false;ph.shops.nkon.at=1;const nk=Object.values(snap.items).find(i=>i.shop==='nkon');snap.items[nk.id].price=nk.chk.lp=1111;snap.at+=1;E.mergeCloud(ph,snap);T('παίρνει έτοιμο ό,τι δεν του απάντησε',ph.items[nk.id].price===1111,ph.items[nk.id].price);
  const evil=JSON.parse(JSON.stringify(snap));evil.at+=5;evil.found=[{id:'n_bad',type:'woo',host:'evil.com',cur:'EUR',name:'x1'},{id:'../x',type:'shopify',host:'evil.com',cur:'EUR',name:'x2'},{id:'n_bad2',type:'shopify',host:'evil.com/path?',cur:'EUR',name:'x3'}];const pe=seedState();E.mergeCloud(pe,evil);T('δεν δέχεται περίεργα καταστήματα από έξω',!(pe.custom||[]).length,pe.custom);

  // 22. Ζωντανός έλεγχος με ανοιχτή οθόνη
  for(const web of [false,true]){E.web=web;now=Date.parse('2026-12-31T12:00:00+02:00');st=seedState();st.lastRefresh=1;M=mk(SEED0,SHOPS);E.transport=M.handle;const w=web?'web: ':'κινητό: ';
    const a22=find(st,'datouboss','Datouboss'),b22=find(st,'wattcycle','5 kWh τοίχου'),tot0={};Object.values(st.items).forEach(i=>tot0[i.id]=V(st,i).total);
    let l22=await E.live(st);const same22=Object.values(st.items).filter(i=>i.stock&&!near(V(st,i).total,tot0[i.id],1)).map(i=>[i.id,tot0[i.id],V(st,i).total,V(st,i).state]);T(w+'χωρίς αλλαγή δεν αλλάζει τίποτα',!same22.length&&!(st.log||[]).length&&!l22.changed.length,[same22,st.log,l22]);
    T(w+'ελαφρύς',M.log.length<60&&!M.log.some(x=>/products\.json/.test(x)),M.log.length);M.price[a22.id]=1599;M.soldout[b22.id]=1;now+=5*60e3;l22=await E.live(st);
    T(w+'πιάνει την πτώση με το κουπόνι μέσα',near(V(st,a22).total,1599*(1-203.88/1699),0.5)&&V(st,a22).state==='cart',V(st,a22));T(w+'και την εξαντλημένη',!b22.stock);T(w+'τα γράφει στη ροή',st.log.some(x=>x.k==='drop'&&x.id===a22.id)&&st.log.some(x=>x.k==='sold'&&x.id===b22.id),st.log);T(w+'λέει τι άλλαξε',l22.changed.includes(a22.id)&&l22.changed.includes(b22.id),l22);
    const ez22=Object.values(st.items).find(i=>i.shop==='easun'&&i.stock);T(w+'δεν χάνει την έκπτωση της EASUN',V(st,ez22).off>=5,V(st,ez22));
    M.noauto.datouboss=1;now+=40*60e3;await E.live(st);T(w+'καταλαβαίνει ότι έληξε το κουπόνι',near(V(st,a22).total,1599,0.5)&&st.log.some(x=>x.k==='rise'&&x.id===a22.id),[V(st,a22).total,st.log.slice(0,3)]);
    M.down.mcp=1;let e22;try{await E.live(st)}catch(e){e22=e}T(w+'αν δεν απαντά, κρατά ό,τι ξέρει',!!e22&&near(V(st,a22).total,1599,0.5));}
  E.web=false;

  // 23. Όσα έδειξε ο πρώτος αληθινός έλεγχος από τον server (31/12/2026)
  now=Date.parse('2026-12-31T13:00:00+02:00');
  for(const cloud of [true,false]){const w=cloud?'server: ':'κινητό: ';E.cloud=cloud;st=seedState();st.lastRefresh=1;M=mk(SEED0,SHOPS);E.transport=M.handle;M.vatIn.blackoutsolar=1.24;if(cloud)M.geo.basengreen=2;const t0={};Object.values(st.items).forEach(i=>t0[i.id]=V(st,i).total);await E.refresh(st,{mode:'all',noFind:1});
    const d=Object.values(st.items).filter(i=>i.stock&&!near(V(st,i).total,t0[i.id],1)).map(i=>[i.id,t0[i.id],V(st,i).total,V(st,i).state]);T(w+'ο ΦΠΑ που ήταν ήδη μέσα δεν μπαίνει δεύτερη φορά',!d.length,d);T(w+'και δεν γράφεται ως αλλαγή τιμής',!(st.log||[]).some(x=>x.k==='rise'||x.k==='drop'),st.log);
    if(cloud){const b=find(st,'basengreen','16 kWh'),v=V(st,b);T('server: χωρίς φουσκωμένη έκπτωση όταν το κατάστημα δείχνει άλλη τιμή σε άλλη χώρα',v.off<10&&v.state==='cart',v);now+=3600e3;await E.refresh(st,{mode:'bg',noFind:1});T('server: ίδια και την επόμενη ώρα',near(V(st,b).total,t0[b.id],1)&&V(st,b).state==='cart',V(st,b));M.down.basengreen=1;now+=3600e3;await E.refresh(st,{mode:'bg',noFind:1});T('server: αν δεν απαντήσει, μένει η προηγούμενη',near(V(st,b).total,t0[b.id],1)&&V(st,b).state==='cart',V(st,b));}
    M.down={};M.price={};Object.values(SEED0.items).filter(i=>i.shop==='blackoutsolar').forEach(i=>M.price[i.id]=+(i.price*1.05).toFixed(2));now+=5*3600e3;await E.refresh(st,{mode:'all',noFind:1});const f=Object.values(st.items).find(i=>i.shop==='blackoutsolar'&&i.stock&&SEED0.items[i.id]);T(w+'μια αληθινή αύξηση 5% περνά κανονικά',near(f.price,SEED0.items[f.id].price*1.05,0.5),[f.price,SEED0.items[f.id].price]);}
  st=seedState();st.lastRefresh=1;M=mk(SEED0,SHOPS);E.transport=M.handle;{const k=find(st,'datouboss','Datouboss');k.chk.ship={n:'x',p:null,ask:1};M.ship.datouboss=120;await E.refresh(st,{mode:'all',noFind:1});T('όταν βρεθούν άγνωστα μεταφορικά δεν γράφει «ανέβηκε»',!(st.log||[]).some(x=>x.id===k.id&&x.k==='rise')&&V(st,k).ship===120,[st.log,V(st,k)]);}
  /* «Πολλά αιτήματα»: ο server περιμένει και ξαναδοκιμάζει, δεν τα παρατάει με την πρώτη */
  {const keepF=globalThis.fetch,H=o=>({get:k=>o[k]||null,getSetCookie:()=>[],forEach(){}});process.env.FAST='1';let n=0;globalThis.fetch=async()=>(++n<3?{status:429,headers:H({'retry-after':'5'}),text:async()=>''}:{status:200,headers:H({}),text:async()=>'ok'});const nt=require('../cloud/net.js')(),r1=await nt.call({url:'https://a.gr/x'});T('server: ξαναδοκιμάζει μετά από 429',r1.status===200&&n===3,[r1.status,n]);n=-9;const r2=await nt.call({url:'https://a.gr/y'});T('server: αλλά όχι για πάντα',r2.status===429&&n===-6,[r2.status,n]);globalThis.fetch=keepF;delete process.env.FAST;}
  // 24. Τόπος: ένας έλεγχος για όλη την Ελλάδα, η παλέτα του NKON μόνο για τον Τ.Κ. που ελέγχθηκε
  E.cloud=false;now=Date.parse('2026-12-31T15:00:00+02:00');st=seedState();T('όποιος είχε την εφαρμογή κρατά τόπο, inverter και ανέλεγκτα',st.settings.zip==='61100'&&E.place(E.settings(st))==='Κιλκίς 61100'&&st.settings.inv===12&&st.settings.invb==='EASUN'&&st.settings.unv===true,st.settings);
  {const g=seedState(true),q=E.settings(g);T('ο καινούργιος ξεκινά χωρίς τόπο και inverter',!q.zip&&!q.inv&&q.unv===false&&E.spot(q).zip==='10431',q);const b=find(g,'basengreen','16 kWh');T('αλλά βλέπει τελική τιμή για την Ελλάδα',V(g,b).state==='cart'&&V(g,b).ship===0,V(g,b));
    const o=E.opinion(g,b).yes.concat(E.opinion(g,b).no).join(' ');T('χωρίς λόγια για το inverter κάποιου άλλου',!/12 kW|EASUN/.test(o),o);const ez=find(g,'easun','15 kWh'),oz=E.opinion(g,ez).yes.join(' ');T('ούτε στην EASUN',!/Ίδια μάρκα/.test(oz),oz);g.settings.inv=8;g.settings.invb='Deye';const o8=E.opinion(g,b);T('με inverter 8 kW: αρκεί μία',/8 kW του inverter/.test(o8.yes.join())&&/με Deye/.test(o8.no.join()),o8);
    T('έλεγχοι Τ.Κ.',E.area('10431')==='Αθήνα'&&E.area('85100')==='Δωδεκάνησα'&&!E.area('99999')&&!E.area('1234'));}
  {const k=Object.values(st.items).find(i=>i.shop==='nkon'&&i.stock&&i.chk&&i.chk.shipAll),c=k.chk;c.shipAll=[{n:'Raben Freight παλέτα',p:88.09},{n:'DHL Express Economy',p:153.64}];c.ship={n:'Raben Freight παλέτα',p:88.09};T('ίδιος Τ.Κ.: η παλέτα που ελέγχθηκε',V(st,k).ship===88.09&&!V(st,k).less,V(st,k));st.settings.zip='85100';T('άλλος Τ.Κ.: ο courier με τη σταθερή τιμή',V(st,k).ship===153.64&&V(st,k).less===1&&V(st,k).shipAll.length===1,V(st,k));c.shipAll=[{n:'Raben Freight παλέτα',p:88.09}];T('μόνο παλέτα: το λέει',V(st,k).pal===1&&/παλέτα/.test(E.opinion(st,k).no[0]),V(st,k));}
  // 25. Ο server δεν μαζεύει τιμές του Shopify, μόνο τα κουπόνια που γράφουν οι σελίδες
  E.cloud=true;E.only=s=>s.type!=='shopify'||!!s.klip;st=seedState(true);st.settings={zip:'61100'};st.lastRefresh=1;M=mk(SEED0,SHOPS);M.html={datouboss:'Sale! Use code: NY2027 to get 15% off'};E.transport=M.handle;await E.refresh(st,{mode:'all'});
  T('server: κανένα αίτημα στην πύλη του Shopify',!M.log.some(x=>/mcp\.shop/.test(x)),M.log.filter(x=>/mcp/.test(x)).slice(0,3));const c25=JSON.parse(JSON.stringify(E.exportCloud(st))),sh25=[...new Set(Object.values(c25.items).map(i=>i.shop))].sort().join();T('server: δημοσιεύει μόνο όσα δεν διαβάζει ο browser',sh25==='aelion,basengreen,easun,electron,eshops,nkon,proportal'&&!c25.found.length&&!c25.lastFind,sh25);T('server: και τα κουπόνια των υπόλοιπων',!!(c25.codes.datouboss&&c25.codes.datouboss.codes.NY2027),c25.codes.datouboss);T('server: συνεχίζει από το ίδιο αρχείο',E.importCloud(JSON.parse(JSON.stringify(c25))).shops.datouboss.codes.NY2027.src==='site');
  E.cloud=false;E.only=null;E.web=true;{const g=seedState(true),n0=Object.values(g.items).filter(i=>i.stock).length;E.mergeCloud(g,c25);T('web: δεν χάνει μπαταρίες που δεν είναι στο αρχείο',Object.values(g.items).filter(i=>i.stock).length===n0,[n0,Object.values(g.items).filter(i=>i.stock).length]);T('web: μαθαίνει το νέο κουπόνι',!!g.shops.datouboss.codes.NY2027);
    T('web: παλιές τιμές δεν φαίνονται πριν διαβαστούν',!E.visible(g,'16',{}).some(x=>x.shop.id==='datouboss')&&E.visible(g,'16',{}).some(x=>x.shop.id==='nkon'));M.codes.datouboss={NY2027:0.15};M.log.length=0;let r25=await E.refresh(g,{mode:'open',cat:'16'});const d=find(g,'datouboss','Datouboss');T('web: και το δοκιμάζει στο καλάθι',near(V(g,d).total,1444.15,0.5)&&V(g,d).code==='NY2027',V(g,d));T('πρώτη φορά: χωρίς «έγινε φθηνότερη»',!r25.drops.length&&!r25.added.length);
    const n16=M.log.filter(x=>/mcp/.test(x)).length;T('web: ελέγχει μόνο την κατηγορία που κοιτάς',n16>5&&n16<60&&Object.values(g.items).filter(i=>{const s=E.shopById(g,i.shop);return i.stock&&s.type==='shopify'&&!s.klip&&E.catOf(i.kwh)==='5'&&i.chk&&i.chk.at===now}).length===0,n16);M.log.length=0;now+=60e3;await E.refresh(g,{mode:'open',cat:'5'});T('web: στην άλλη κατηγορία δεν ξαναδιαβάζει τους καταλόγους',!M.log.some(x=>/products\.json/.test(x))&&M.log.some(x=>/mcp/.test(x)),M.log.slice(0,4));T('web: δεν ψάχνει για νέα καταστήματα αν τα έχεις κρυμμένα',!g.lastFind,g.lastFind);}
  E.web=false;
  E.cloud=false;T('παλιό αρχείο του server δεν συνεχίζεται',E.importCloud({v:1,items:{a:1},shops:{}})===null);
  console.log('\n'+ok+' σωστά, '+bad+' λάθος');process.exit(bad?1:0);
})().catch(e=>{console.log('ΣΦΑΛΜΑ',e);process.exit(1)});
