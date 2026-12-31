/* Δοκιμή της εφαρμογής σαν χρήστης */
const ui=require('./ui.js');let ok=0,bad=0;const T=(n,c,x)=>{if(c)ok++;else{bad++;console.log('✗ '+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,300):''))}};
const ready=p=>p.waitForFunction(()=>window.App&&App.state().lastRefresh>0&&!window.__busy,null,{timeout:60000});
const over=p=>p.evaluate(()=>{const o=[];document.querySelectorAll('.scr:not([hidden]) *, .detail:not([hidden]) *, .sheet *').forEach(n=>{const r=n.getBoundingClientRect();if(r.width&&r.right>innerWidth+1&&getComputedStyle(n).position!=='absolute')o.push(n.className+':'+Math.round(r.right))});return o.slice(0,5)});
(async()=>{
  const files={};let u=await ui({delay:3,files,notif:false}),p=u.pg;await ready(p);await p.waitForTimeout(500);
  T('47 μπαταρίες στα 16 kWh',(await p.$$('.s-list .row, .s-list .hero')).length===47,(await p.$$('.s-list .row, .s-list .hero')).length);
  T('πρώτη η BasenGreen',/BasenGreen 16 kWh/.test(await p.textContent('.hero h2'))&&/1\.474,13/.test(await p.textContent('.hero .price')));
  T('ρωτά για ειδοποιήσεις',await p.isVisible('.ask'));await p.click('.ask .btn');await p.waitForTimeout(200);T('ζήτησε άδεια',(await p.evaluate(()=>__calls)).includes('ask'));
  for(const c of ['5','10','30','16']){await p.click('.cats [data-c="'+c+'"]');await p.waitForTimeout(150);T('χωράει οριζόντια '+c,(await over(p)).length===0,await over(p));}
  // μάρκα και σειρά
  await p.click('.pick >> nth=1');await p.click('.opt:has-text("Deye")');await p.waitForTimeout(200);T('φίλτρο μάρκας Deye',(await p.$$eval('.s-list .row h3',a=>a.every(x=>/Deye/.test(x.textContent)))),await p.$$eval('.s-list .row h3',a=>a.length));await p.click('.pick >> nth=1');await p.click('.opt >> nth=0');
  await p.click('.pick >> nth=0');await p.click('.opt:has-text("Μεγαλύτερη έκπτωση")');await p.waitForTimeout(200);T('σειρά με έκπτωση',/Datouboss/.test(await p.textContent('.hero h2')));await p.click('.pick >> nth=0');await p.click('.opt >> nth=0');await p.waitForTimeout(150);
  // κύλιση, άνοιγμα, πίσω: ίδια θέση
  await p.evaluate(()=>document.querySelector('.s-list').scrollTop=2400);await p.click('.row >> nth=14');await p.waitForTimeout(300);T('άνοιξε λεπτομέρειες',await p.isVisible('.detail'));T('πίσω από λεπτομέρειες',await p.evaluate(()=>App.back())==='ok'&&!(await p.isVisible('.detail')));T('ίδια θέση στη λίστα',Math.abs(await p.evaluate(()=>document.querySelector('.s-list').scrollTop)-2400)<200,await p.evaluate(()=>document.querySelector('.s-list').scrollTop));
  // κάθε μπαταρία ανοίγει χωρίς σφάλμα και κάθε κατηγορία έχει κείμενο
  const ids=await p.evaluate(()=>Object.keys(App.state().items));let empty=[],wide=[];
  for(const id of ids){await p.evaluate(i=>App.open(i),id);for(const k of ['ship','spec','hist','yes','no','code','pay','watch'])await p.evaluate(k=>document.querySelector('.sec[data-k='+k+'] .sh').click(),k);const r=await p.evaluate(()=>[...document.querySelectorAll('.sec')].filter(s=>s.querySelector('.sb').textContent.trim().length<12).map(s=>s.dataset.k));if(r.length)empty.push([id,r]);const w=await over(p);if(w.length)wide.push([id,w]);const tx=await p.evaluate(()=>document.querySelector('.detail').innerText);if(/undefined|NaN|null|\[object/.test(tx))empty.push([id,(/.{20}(undefined|NaN|null|\[object).{10}/.exec(tx)||[''])[0]]);}
  T('καμία κενή κατηγορία σε '+ids.length+' μπαταρίες',empty.length===0,empty);T('τίποτα δεν βγαίνει έξω από την οθόνη',wide.length===0,wide);
  // παρακολούθηση με στόχο
  await p.evaluate(()=>App.back());const dt=ids.find(i=>/^datouboss/.test(i));await p.evaluate(i=>App.open(i),dt);await p.click('.dtop .watch');await p.waitForTimeout(150);await p.click('.sec[data-k=watch] .sh');await p.fill('#tg','1.400');await p.click('.tg .btn');await p.waitForTimeout(150);T('στόχος αποθηκεύτηκε',(await p.evaluate(i=>App.state().watch[i],dt)).target===1400,await p.evaluate(i=>App.state().watch[i],dt));
  await p.click('.act .btn >> nth=-1');T('ανοίγει το σωστό κατάστημα',(await p.evaluate(()=>__calls)).some(c=>/open https:\/\/www\.datouboss\.com\/products\//.test(c)),await p.evaluate(()=>__calls));
  await p.evaluate(()=>App.back());await p.click('.nav [data-t=watch]');await p.waitForTimeout(150);T('φαίνεται στα παρακολουθώ',/Στόχος 1\.400/.test(await p.textContent('.s-watch')));
  // ρυθμίσεις
  await p.click('.nav [data-t=set]');await p.click('.seg >> text=Σκούρο');T('σκούρο θέμα',await p.evaluate(()=>document.documentElement.dataset.theme==='dark'&&window.__bars===true));
  await p.fill('.s-set #f-t','Αθήνα');await p.fill('.s-set #f-z','104 31');await p.click('.s-set .form .btn');await p.waitForTimeout(400);await ready(p);T('νέος τόπος',await p.evaluate(()=>App.state().settings.zip==='10431'&&Object.values(App.state().items).filter(i=>i.stock&&i.chk&&i.chk.loc==='GR|10431').length>80),await p.evaluate(()=>Object.values(App.state().items).filter(i=>i.stock&&i.chk&&i.chk.loc==='GR|10431').length));
  await p.fill('.s-set #f-z','123');await p.click('.s-set .form .btn');T('λάθος Τ.Κ. δεν περνά',await p.evaluate(()=>App.state().settings.zip==='10431'));
  await p.click('.st:has-text("Hakadi") .sw');T('κλείσιμο καταστήματος',await p.evaluate(()=>App.state().settings.off.hakadi===1));await p.click('.nav [data-t=list]');await p.waitForTimeout(200);T('χωρίς Hakadi στη λίστα',!/Hakadi/.test(await p.textContent('.s-list .rows')));
  await p.click('.nav [data-t=set]');await p.fill('#f-s','www.den-yparxei.gr');await p.click('.addf .btn');await p.waitForFunction(()=>/δεν δίνει τις τιμές/.test(document.querySelector('.toast').textContent),null,{timeout:20000}).then(()=>T('άγνωστο κατάστημα: ξεκάθαρο μήνυμα',true)).catch(async()=>T('άγνωστο κατάστημα: ξεκάθαρο μήνυμα',false,await p.textContent('.toast')));
  await p.click('.seg >> text=Μία τη μέρα');T('αλλάζει η συχνότητα',(await p.evaluate(()=>__calls)).includes('schedule 24'));
  // πτώση όσο είναι κλειστή: το παρασκήνιο στέλνει ειδοποίηση
  await p.evaluate(()=>App.pause());const saved=await p.evaluate(()=>Native.load('state.json'));T('σφάλματα οθόνης',u.errs.length===0,u.errs);await u.end();
  const st=JSON.parse(saved);Object.values(st.items).forEach(i=>{if(i.chk)i.chk.at-=6*3600e3});const b=await ui({page:'bg.html',files:{'state.json':JSON.stringify(st)},delay:2,notif:true});b.M.price[dt]=1500;await b.pg.waitForFunction(()=>window.__bg!==undefined,null,{timeout:90000});const calls=await b.pg.evaluate(()=>__calls);T('παρασκήνιο: ειδοποίηση στόχου',calls.some(c=>/notify/.test(c)&&/στόχο/.test(c)),calls);T('παρασκήνιο: σώζει',await b.pg.evaluate(()=>JSON.parse(Native.load('state.json')).lastBg>0));T('σφάλματα παρασκηνίου',b.errs.length===0,b.errs);await b.end();
  // χωρίς ίντερνετ
  const o=await ui({delay:1,offline:true});await o.pg.waitForFunction(()=>window.__busy===false,null,{timeout:90000});await o.pg.waitForTimeout(300);T('χωρίς σύνδεση το λέει',/Δεν υπάρχει σύνδεση/.test(await o.pg.textContent('.stat')),await o.pg.textContent('.stat'));T('δείχνει τις γνωστές τιμές',(await o.pg.$$('.s-list .row')).length>30);await o.shot('off');await o.end();
  // μικρή οθόνη
  const m=await ui({w:340,h:700,delay:1});await ready(m.pg);await m.pg.waitForTimeout(300);T('χωράει σε στενή οθόνη',(await over(m.pg)).length===0,await over(m.pg));await m.shot('small');await m.end();
  console.log('\n'+ok+' σωστά, '+bad+' λάθος');process.exit(bad?1:0);
})().catch(e=>{console.log('ΣΦΑΛΜΑ',e);process.exit(1)});
