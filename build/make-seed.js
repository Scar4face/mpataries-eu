/* Φτιάχνει το assets/seed.js από όσα διαβάστηκαν στα καταστήματα (seed-data.js) */
process.env.TZ='Europe/Athens';
const fs=require('fs'),path=require('path');
const A=path.join(__dirname,'..','assets');
const {SHOPS,CANDIDATES}=require(A+'/shops.js');globalThis.SHOPS=SHOPS;globalThis.CANDIDATES=CANDIDATES;
const E=require(A+'/engine.js'),D=require('./seed-data.js');
const TS=Date.parse('2026-12-30T23:58:00+02:00'),TODAY=E.day(TS);E.now=()=>TS;
const st=E.newState();st.fx={USD:1.0597,date:'2026-12-30',at:0};
const ctx={loc:{country:'GR',city:'Κιλκίς',zip:'61100'},rate:c=>E.rate(st,c)};
const shop=id=>SHOPS.find(s=>s.id===id);
const cap=x=>{const n=parseFloat(x);return n>=90?{ah:n,kwh:E.round2(51.2*n/1000)}:{ah:null,kwh:n}};
const spec=t=>{const o={};String(t||'').split(/,(?=[a-zA-Z0-9]+:)/).filter(Boolean).forEach(p=>{const i=p.indexOf(':'),k=p.slice(0,i),v=p.slice(i+1);o[k]=/^\d+$/.test(v)?+v:v});return o};
const byVid={};
function add(s,pid,vid,c,price,cmp,name,url,img,sp,variant,extra){
  const id=s.id+':'+pid+'-'+Math.round(c.kwh);
  if(st.items[id])throw new Error('διπλό '+id);
  const it={id,pid,vid:vid||null,shop:s.id,title:name,variant:variant||'',url,img,cur:s.cur,price,cmp:cmp||null,stock:true,kwh:c.kwh,ah:c.ah,kit:false,name,nm:1,brand:E.brandOf(name,s),spec:sp,first:0,seen:TS};
  Object.assign(it,extra||{});st.items[id]=it;byVid[s.id+':'+(vid||pid)]=id;return it;
}
function chk(it,s,net,ship,ds,code,opt){
  const o={cur:it.cur,page:it.price,net,ds:(ds||[]).map(d=>({t:d[0],a:d[1]})),codes:{},code:code||null};
  if(opt&&opt.tax)o.tax=opt.tax;if(opt&&opt.min){o.min=opt.min;o.net=it.price}
  if(ship==='no')o.noship=1;else if(ship)o.ship=E.pickRate([{n:ship[0],p:ship[1]}]);
  if(opt&&opt.all)o.shipAll=opt.all;
  it.chk=E.settle(s,it,o,ctx);
  if(!it.chk.noship&&!it.chk.min)st.hist[it.id]=[[TODAY,it.chk.page,it.chk.total,0]];
}
for(const r of D.shopify){
  const s=shop(r[0]),url='https://'+s.host+'/products/'+encodeURIComponent(r[7]).replace(/%2F/g,'/')+(r[13]?'?variant='+r[2]:'');
  const it=add(s,r[1],r[2],cap(r[3]),r[4],r[5],r[6],url,D.S+r[8],spec(r[12]),r[13]);
  if(r[9]===null){it.stock=false;continue}
  chk(it,s,r[9],r[10],r[11],r[14]);
}
D.nkon.split('\n').forEach(l=>{const [id,k,p,dhl,rab,name,sku,u,img]=l.split('|'),s=shop('nkon');
  const it=add(s,+id,null,cap(k),+p,null,name,'https://www.nkon.nl/en/'+u+'.html','https://www.nkon.nl/media/catalog/product/cache/5b7b6a4c95c19feba447175dc093b44e/'+img,{},'',{sku});
  const all=[{n:'DHL Express Economy',p:+dhl},{n:'Raben Freight παλέτα',p:+rab}].sort((a,b)=>a.p-b.p);chk(it,s,+p,[all[0].n,all[0].p],[],null,{all});});
for(const r of D.woo){const s=shop(r[0]);const it=add(s,r[1],null,cap(r[2]),r[3],null,r[4],r[5],r[6],spec(r[10]),'');if(r[11])it.th=r[11];chk(it,s,r[7],r[8],r[9],null,r[12]);}
for(const k in D.fix){const it=st.items[byVid[k]];it.fix=D.fix[k];Object.assign(it.spec,D.fix[k])}
for(const k in D.note)st.items[byVid[k]].note=D.note[k];
for(const k in D.hist){const it=st.items[byVid[k]];if(!it)throw new Error('ιστορικό χωρίς μπαταρία '+k);
  E.mergeHistory(st,it.id,D.hist[k].split(',').map(x=>{const [d,p]=x.split(' '),day=Math.floor(Date.parse(d+'T00:00:00Z')/864e5);return [day,E.round2(+p*E.rateAt(st,it.cur,day)),null,1]}));
  (st.arch=st.arch||{})[it.id]={at:TS,found:D.hist[k].split(',').length,n:D.hist[k].split(',').length};}
for(const k in D.codes){const o={};for(const c in D.codes[k])o[c]=Object.assign({at:TS,seen:TS},D.codes[k][c]);st.shops[k]={codes:o}}
st.seed=TS;st.lastScout=TS;
fs.writeFileSync(A+'/seed.js','/* Αρχικές τιμές: ελέγχθηκαν σε καλάθι στις 30/12/2026 για Κιλκίς 61100. Με το πρώτο άνοιγμα ελέγχονται ξανά όλες. */\nwindow.SEED='+JSON.stringify(st)+';\n');
module.exports=st;
if(require.main===module){
  console.log(Object.keys(st.items).length,'μπαταρίες',(fs.statSync(A+'/seed.js').size/1024).toFixed(0)+' KB');
  for(const c of ['5','10','16','30']){const v=E.visible(st,c,{});console.log('\n== '+c+' kWh: '+v.length);v.forEach((x,i)=>{if(c==='16'||i<4)console.log(String(i+1).padStart(2),E.eur(x.v.total).padStart(11),x.v.ask?'+μετ.':x.v.noship?'ΔΕΝ ΣΤΕΛΝΕΙ':x.v.min?'από '+x.v.min+' τεμ.':'     ',(x.v.off?'-'+x.v.off+'%':'').padStart(4),x.it.name,'['+x.shop.name+']')})}
}
