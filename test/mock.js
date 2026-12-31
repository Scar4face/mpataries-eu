/* Ψεύτικα καταστήματα που απαντούν όπως τα αληθινά (Shopify, WooCommerce, Magento, ΕΚΤ, Internet Archive) */
const path=require('path');
module.exports=function(SEED,SHOPS){
  const M={vatIn:{},geo:{},down:{},price:{},soldout:{},remove:{},extra:{},codes:{},auto:{},noauto:{},fx:1.0597,ship:{},log:[],delay:0,archive:{},newShops:[],born:{},cloud:null,update:null};
  const carts={};
  const byHost={};SHOPS.concat(globalThis.CANDIDATES||[]).forEach(s=>byHost[s.host]=s);
  const items=s=>Object.values(SEED.items).filter(i=>i.shop===s.id&&!M.remove[i.id]).concat((M.extra[s.id]||[]));
  const P=i=>M.price[i.id]!==undefined?M.price[i.id]:i.price, inS=i=>i.stock&&!M.soldout[i.id];
  const title=i=>i.realTitle||(((byHost&&Object.values(byHost).find(x=>x.id===i.shop)||{}).eu==='variant'&&!i.variant?'EU stock ':'')+i.brand+' 51.2V '+(i.ah?i.ah+'Ah ':'')+'LiFePO4 Battery '+i.kwh+'kWh '+i.pid);
  const J=(d,h)=>({status:200,headers:h||{},text:JSON.stringify(d)}),X=(s,t,h)=>({status:s,headers:h||{},text:t||''});
  function discount(i){ // αυτόματη έκπτωση όπως στο αληθινό καλάθι
    const d=(i.chk&&i.chk.ds||[]).filter(x=>!i.chk.code);if(!d.length||M.noauto[i.shop])return null;const r=i.chk.rate||1;return {t:d[0].t,f:d[0].a/r/i.price};}
  const coupon=(i,code)=>{const c=M.codes[i.shop]||{};if(c[code]!==undefined)return c[code];return i.chk&&i.chk.code===code?(i.chk.page-i.chk.net)/i.chk.page:0};
  M.handle=async function(req){
    if(M.delay)await new Promise(r=>setTimeout(r,M.delay*(0.4+Math.random())));
    const u=new URL(req.url),h=u.host,m=req.method||'GET',b=req.body?JSON.parse(req.body):{},jar=req.jar||'x';M.log.push(m+' '+h+u.pathname);
    if(h==='www.ecb.europa.eu')return M.down.ecb?X(503):X(200,`<Cube time='2026-12-31'><Cube currency='USD' rate='${M.fx}'/><Cube currency='GBP' rate='0.8388'/></Cube>`);
    if(h==='api.frankfurter.dev')return J({base:'EUR',date:'2026-12-31',rates:{USD:M.fx}});
    if(h==='web.archive.org'){
      if(M.down.archive)return X(503);
      if(u.pathname==='/cdx/search/cdx'){const a=M.archive[u.searchParams.get('url')]||[];return J([['timestamp']].concat(a.map(x=>[x[0]])));}
      const q=/\/web\/(\d+)id_\/(.*)/.exec(u.pathname+u.search);const a=(M.archive[q[2]]||[]).find(x=>x[0]===q[1]);return a?X(200,`<html><script type="application/ld+json">{"@type":"Product","offers":[{"@type":"Offer","price":"${a[1]}","priceCurrency":"${a[2]||'EUR'}"}]}</script></html>`):X(404);
    }
    M.newShops.forEach(n=>{if(!byHost[n.host]){byHost[n.host]={id:'zz_'+n.host,name:n.name,type:'shopify',host:n.host,cur:n.cur,eu:'default',isNew:1};M.extra['zz_'+n.host]=n.items.map(i=>({stock:true,shop:'zz_'+n.host,brand:n.brand||n.name,url:'https://'+n.host+'/products/p-'+i.pid,img:'https://x/n'+i.pid+'.jpg',cur:n.cur,...i}))}});
    if(h==='rdap.org'){const d=u.pathname.split('/').pop();return M.born[d]?J({events:[{eventAction:'registration',eventDate:M.born[d]}]}):X(404,'{}');}
    if(h==='mcp.shop.com'){
      if(M.down.mcp)return X(503);
      const nm=b.params.name,ar=b.params.arguments,ok=d=>J({jsonrpc:'2.0',id:1,result:{structuredContent:d,content:[]}});
      const GR=ar.cart?ar.cart.context.address_country:ar.catalog.context.address_country;
      const all=[];Object.values(byHost).filter(x=>x.type==='shopify').forEach(sh=>items(sh).forEach(i=>all.push({sh,i})));
      const vat=x=>x.sh.vat==='extra'&&GR==='GR'?1.24:1;
      const card=x=>{const i=x.i,c=i.chk||{},r=c.rate||1,sp=x.i.shipP!==undefined?x.i.shipP:c.noship?null:c.ship&&c.ship.p!==null&&!c.ship.ask?c.ship.p/r:c.ship?null:0;return {id:'gid://shopify/Product/'+i.pid,title:title(i),variants:[{id:'gid://shopify/ProductVariant/'+i.vid,title:title(i),seller_product_id:'gid://shopify/Product/'+i.pid,url:'https://'+x.sh.host+'/products/p-'+i.pid+'?variant='+i.vid+'&_gsid=1',price:{amount:Math.round(P(i)*100*vat(x)),currency:x.sh.cur},availability:{available:inS(i)},seller:{name:x.sh.name,url:'https://'+x.sh.host},options:[],fulfillment:sp===null?{}:{methods:[{type:'shipping',options:[{title:c.ship?c.ship.n:'Free shipping',total:{amount:Math.round(sp*100),currency:x.sh.cur}}]}]}}]}};
      if(nm==='lookup_catalog'){const w=ar.catalog.ids.map(z=>+z.split('/').pop());return ok({products:all.filter(x=>w.includes(x.i.vid)).map(card)});}
      if(nm==='search_catalog'){const L=all.filter(x=>x.sh.isNew||x.i.vid%3===0),c=+(ar.catalog.pagination.cursor||0);return ok({products:L.slice(c,c+10).map(card),pagination:{has_next_page:c+10<L.length,cursor:String(c+10)}});}
      if(nm==='create_cart'){const vid=+ar.cart.line_items[0].item.id.split('/').pop(),x=all.find(z=>z.sh.host===ar.shop&&z.i.vid===vid);if(!x||!inS(x.i))return J({result:{isError:true,structuredContent:{messages:[{content:'sold out'}]},content:[]}});
        const v=vat(x),pr=P(x.i)*v,a=x.sh.klip?null:discount(x.i),cd=ar.cart.discounts&&ar.cart.discounts.codes[0],f=cd?coupon(x.i,cd):0,D=[];if(a)D.push({title:a.t,amount:Math.round(pr*a.f*100),automatic:true});if(f&&(!D.length||f*pr*100>D[0].amount))D.splice(0,1,{title:cd,code:cd,amount:Math.round(pr*f*100),automatic:false});
        const off=D.reduce((t,d)=>t+d.amount,0);return ok({currency:x.sh.cur,discounts:{applied:D},totals:[{type:'subtotal',amount:Math.round(pr*100)}].concat(off?[{type:'discount',amount:-off}]:[],[{type:'total',amount:Math.round(pr*100)-off}])});}
      return X(400,'{}');
    }
    if(h==='data.jsdelivr.com')return J(M.stats||[]);if(h==='cdn.jsdelivr.net'&&/\/c\/[a-z-]+\.txt$/.test(u.pathname))return X(200,'1');
    if(h==='raw.githubusercontent.com'||h.endsWith('.github.io')){
      if(/state\.json$/.test(u.pathname))return M.cloud?X(200,JSON.stringify(M.cloud)):X(404,'404');
      if(M.update){const f=u.pathname.split('/').pop();if(M.update[f]!==undefined)return X(200,M.update[f]);}
      return X(404,'404');
    }
    const s=byHost[h];if(!s)return X(404,'<html>nothing</html>');
    if(M.down[s.id])return M.down[s.id]===true?X(403,'<html><title>Just a moment...</title></html>'):Promise.reject(new Error('timeout'));
    if(s.id in {ecoworthy:1,vatrer:1,litime:1,redodo:1,powerqueen:1,lanpwr:1,powmr:1,fairdeal:1}&&!M.extra[s.id])return X(404,'nope');
    const L=items(s);
    if(s.type==='shopify'){
      const cart=carts[jar]=carts[jar]||{items:[],code:null};
      const cj=()=>({currency:s.cur,shop:s.id,items:cart.items.map(x=>{const i=x.i,p=Math.round(P(i)*(M.vatIn[s.id]||1)*100),ds=[],a=discount(i);let k=x.props&&x.props.__klipC;if(a&&!(s.klip&&!k))ds.push({title:a.t,amount:Math.round(p*a.f)});
        if(cart.code){const f=coupon(i,cart.code);if(f&&(!ds.length||f*p>ds[0].amount))ds.splice(0,1,{title:cart.code,amount:Math.round(p*f)});}
        return {id:x.i.vid,variant_id:x.i.vid,quantity:1,price:p,original_line_price:p,final_line_price:p-ds.reduce((t,d)=>t+d.amount,0),discounts:ds}}),discount_codes:cart.code?[{code:cart.code,applicable:cart.items.some(x=>coupon(x.i,cart.code)>0)}]:[]});
      if(/\/products\.json$/.test(u.pathname)){if(+u.searchParams.get('page')>1)return J({products:[]});
        const g={};L.forEach(i=>{(g[i.pid]=g[i.pid]||[]).push(i)});
        return J({products:Object.keys(g).map(pid=>({id:+pid,title:title(g[pid][0]),handle:'p-'+pid,tags:[],body_html:`<table><tr><td><p>Max continuous discharge current</p></td><td><p>${Math.round(g[pid][0].kwh*12.5)}A</p></td></tr></table><p>LiFePO4 6000 cycles CAN RS485</p>`,images:[{src:g[pid][0].img}],variants:g[pid].map(i=>({id:i.vid,_f:0,title:(g[pid].length>1?'Fully assembled 48V '+i.kwh+'kWh EU stock':i.variant&&s.eu==='variant'?'Fully assembled 51.2V '+i.kwh+'kWh EU stock':'Default Title'),price:String(+(P(i)*(M.vatIn[s.id]||1)).toFixed(2)),compare_at_price:i.cmp?String(i.cmp):null,available:inS(i),grams:120000,featured_image:{src:i.img}}))}))});}
      if(u.pathname==='/cart/add.js'){const x=b.items[0],i=L.find(z=>z.vid===x.id);if(!i)return {status:404,headers:{},text:'{"description":"Cart Error"}'};if(!inS(i))return {status:422,headers:{},text:JSON.stringify({description:"The product '"+i.name+"' is already sold out."})};cart.items.push({i,props:x.properties});return J({items:[{id:i.vid}]});}
      if(u.pathname==='/cart/shipping_rates.json'){const i=cart.items[0].i,c=i.chk||{},r=c.rate||1;if(c.noship&&!M.ship[s.id])return J({shipping_rates:[]});const p=M.ship[s.id]!==undefined?M.ship[s.id]:i.shipP!==undefined?i.shipP:c.ship&&c.ship.p?c.ship.p/r:0;return J({shipping_rates:[{name:c.ship?c.ship.n:'Free shipping',price:p.toFixed(2)}]});}
      if(u.pathname==='/cart.js')return J(cj());
      if(u.pathname==='/cart/update.js'){cart.code=b.discount||null;return J(cj());}
      if(u.pathname==='/payments/config')return J({paymentInstruments:{applePayConfig:null,googlePayConfig:{},shopifyPayConfig:null}});
      if(u.pathname==='/'||/^\/products\//.test(u.pathname))return X(200,'<html><body><h1>Shop</h1><p>'+(M.html&&M.html[s.id]||'')+'</p>'+(s.klip?'<script>const coupons = [{"id":"k1","title":"6% DISCOUNT APPLIED","published":true,"discount":{"type":"percentage","value":6},"target":{"type":"allProducts"},"type":"order","autoClipped":true}];</script>':'')+'<svg aria-labelledby="pi-visa"></svg></body></html>');
      return X(404,'{}');
    }
    if(s.type==='woo'){
      const p=u.pathname.replace('/wp-json/wc/store/v1','');
      if(p==='/products'&&u.searchParams.get('include')){const w=u.searchParams.get('include').split(',').map(Number);return J(L.filter(i=>w.includes(i.pid)).map(i=>({id:i.pid,description:'<p>LiFePO4 200A BMS CAN RS485 8000 cycles</p>',short_description:'',attributes:[]})));}
      if(p==='/products'){return J(L.map(i=>({id:i.pid,name:title(i)+(s.id==='basengreen'?'':''),permalink:i.url,prices:{price:String(Math.round(P(i)*(M.geo[s.id]||1)*100)),regular_price:String(Math.round((i.cmp||P(i))*100)),currency_code:'EUR',currency_minor_unit:2},images:[{src:i.img,thumbnail:i.th||i.img}],is_in_stock:inS(i),is_purchasable:true,description:'<p>LiFePO4</p>',short_description:'',categories:[{name:'EU warehouse'}],attributes:[]})));}
      const tk=(req.headers&&req.headers['Cart-Token'])||'t'+Math.random();const cart=carts[tk]=carts[tk]||{items:[],code:null},H={nonce:'n1','cart-token':tk};
      const out=()=>{const i=cart.items[0];if(!i)return {items:[],totals:{currency_minor_unit:2}};const c=i.chk||{},off=(c.ds&&c.ds[0]&&!M.noauto[s.id])?c.ds[0].a:0,pr=P(i)-off,tax=c.tax?P(i)*0.24:0;const sh=c.ship?[{shipping_rates:[{method_id:'flat',name:c.ship.n,price:'0',taxes:'0'}]}]:[];
        return {items:[{id:i.pid,quantity:1,prices:{price:String(Math.round(pr*100))},totals:{line_total:String(Math.round(pr*100))}}],totals:{currency_code:'EUR',currency_minor_unit:2,total_items:String(Math.round(pr*100)),total_items_tax:String(Math.round(tax*100)),total_discount:'0',total_discount_tax:'0',total_fees:'0',total_fees_tax:'0'},shipping_rates:sh,payment_methods:s.id==='basengreen'?['airwallex_card','eh_paypal_express','airwallex_klarna','bacs']:['bacs']}};
      if(p==='/cart')return J(out(),H);
      if(p==='/cart/items'){cart.items=[];return J([],H);}
      if(p==='/cart/add-item'){const i=L.find(z=>z.pid===b.id);if(i.chk&&i.chk.min)return {status:400,headers:H,text:JSON.stringify({message:'Η ελάχιστη ποσότητα αγοράς για το προϊόν είναι '+i.chk.min+' τεμάχια.'})};if(!inS(i))return {status:400,headers:H,text:'{"message":"out of stock"}'};cart.items.push(i);return {status:201,headers:H,text:JSON.stringify(out())};}
      if(p==='/cart/update-customer')return J(out(),H);
      if(p==='/cart/apply-coupon')return {status:400,headers:H,text:'{"message":"no"}'};
      return X(404,'{}');
    }
    if(s.type==='magento'){
      if(/^query/.test(b.query))return J({data:{products:{items:L.filter(i=>b.variables.s.includes(i.sku)).map(i=>({id:i.pid,description:{html:'<p>LiFePO4 CAN RS485 6000 cycles 280A BMS</p>'},short_description:{html:''}}))}}});
      if(/^\{products/.test(b.query))return J({data:{products:{total_count:L.length,items:L.map(i=>({id:i.pid,name:i.brand+' Model - 51.2V '+i.kwh+'kWh - Home Battery',sku:i.sku,url_key:i.url.replace(/.*\/|\.html/g,''),stock_status:inS(i)?'IN_STOCK':'OUT_OF_STOCK',small_image:{url:i.img},description:{html:'<p>LiFePO4 CAN RS485 6000 cycles</p>'},short_description:{html:''},price_range:{minimum_price:{regular_price:{value:P(i)},final_price:{value:P(i),currency:'EUR'}}}}))}}});
      const d={},re=/a(\d):addProductsToCart\(cartId:"(\w{32})",cartItems:\[\{sku:("(?:[^"\\]|\\.)*")/g;let k;
      while((k=re.exec(b.query))){const i=L.find(z=>z.sku===JSON.parse(k[3]));d['c'+k[1]]=k[2];d['a'+k[1]]={user_errors:inS(i)?[]:[{message:'This product is out of stock.'}]};
        d['s'+k[1]]={cart:{shipping_addresses:[{available_shipping_methods:(i.chk?i.chk.shipAll:[{n:'DHL',p:150}]).map(x=>({carrier_title:x.n.replace(' Economy',''),method_title:/Economy/.test(x.n)?'Economy Select':'x',available:true,amount:{value:x.p},price_incl_tax:{value:x.p}}))}],available_payment_methods:[{code:'banktransfer',title:'Bank'},{code:'paypal_express',title:'PayPal'},{code:'paynl_payment_creditcardgroup',title:'Cards'}],prices:{subtotal_including_tax:{value:P(i),currency:'EUR'}}}};}
      return J({data:d});
    }
    return X(404);
  };
  return M;
};
