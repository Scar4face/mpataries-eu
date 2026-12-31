const path='../assets/';
const {SHOPS,CANDIDATES}=require(path+'shops.js'); global.SHOPS=SHOPS; global.CANDIDATES=CANDIDATES;
const E=require(path+'engine.js');
const S=id=>SHOPS.concat(CANDIDATES).find(s=>s.id===id);
// [κατάστημα, τίτλος, επιλογή, αναμενόμενο] : αναμενόμενο = null (όχι) ή [kWh, τεμ, κιτ]
const T=[
['wattcycle','WattCycle 48V 314Ah LiFePO4 Solar Battery with Active Balance & Bluetooth','1 Pack (16.07 kWh)',[16.08,1,0]],
['wattcycle','WattCycle 48V 314Ah LiFePO4 Solar Battery with Active Balance & Bluetooth','2 Pack (32.15 kWh)',[16.08,2,0]],
['wattcycle','WattCycle 48V 100Ah Wall-mounted Solar Battery with Active Balance & Bluetooth','1 Pack (5.12kWh)',[5.12,1,0]],
['wattcycle','WattCycle 48V 100Ah 3U Server Rack Battery with Bluetooth & Active Balance','Default Title',[5.12,1,0]],
['wattcycle','WattCycle 48V 628Ah 32kWh Home Battery with Active Balance & Bluetooth','Default Title',[32.15,1,0]],
['wattcycle','WattCycle 12V 314Ah Mini LiFePO4 Battery with Bluetooth | ECE R10 Certified','4 Pack (16.08kWh)',null],
['wattcycle','WattCycle 24V 314Ah Ultra LiFePO4 Battery with Bluetooth | ECE R10 Certified','2 Pack (16.07 kWh)',null],
['wattcycle','WattCycle Parallel Cable for 48V 314Ah Home Battery','Default Title',null],
['wattcycle','WattCycle Link Set | 48V LiFePO4 Home Battery with Expansion Cable','EcoFlow Delta 2/3 / 48V 314Ah 16kWh',null],
['wattcycle','WattCycle 2.5kW 10kWh All-in-One AC Coupled Battery Storage System','Default Title',null],
['wattcycle','WattCycle 48V 50Ah GC2 LiFePO4 Battery with Bluetooth & Free Monitor','Default Title',null],
['datouboss','DATOUBOSS 48V 314Ah LiFePO4 Battery, 16kWh Solar Energy Storage System with 210A BMS, Metal Case with Wheels for Home Energy Storage, Solar, RV & Off-Grid Backup Power','Default Title',[16.08,1,0]],
['datouboss','DATOUBOSS 48V 314Ah LiFePO4 Battery with 6200W Solar Hybrid Inverter, 210A BMS, Metal Case with Wheels','Default Title',null],
['datouboss','DATOUBOSS 48V 6000W Hybrid Inverter + 314Ah LiFePO4 Battery Portable Power Supply','Default Title',null],
['datouboss','DATOUBOSS EVE 324Ah 3.2V LiFePO4 Prismatic Battery Cell – 4 Pcs/Box, Welded Studs & Accessories Included for DIY Solar & RV','48V (16 Pcs)',null],
['datouboss','DATOUBOSS 24V 314Ah LiFePO4 Battery, 8kWh Large Capacity Energy Storage','Default Title',null],
['datouboss','DATOUBOSS 32kWh 48V 628Ah LiFePO4 Battery','Default Title',[32.15,1,0]],
['tewaycell','Tewaycell 48V 51.2V 314Ah LiFePO4 Battery 16KWh Lithium ion Battery Mobile ESS With Active Balancer, Fire Extinguisher','51.2V 314Ah 16S / 10000W / EU (7-15 days)',[16.08,1,0]],
['tewaycell','Tewaycell 48V 51.2V 314Ah LiFePO4 Battery 16KWh Lithium ion Battery Mobile ESS With Active Balancer, Fire Extinguisher','51.2V 314Ah 16S / 10000W / China(45-60 days)',null],
['tewaycell','Tewaycell 48V 51.2V 200Ah LiFePO4 Server Rack Battery Pack 10KWH Lithium Iron Battery for Solar Energy Storage','51.2V 200Ah 10KWH / CHINA (45-60 DAYS)',null],
['tewaycell','Tewaycell 48V 51.2V 314Ah 16kWh 15kWh All in One Mobile ESS Built-in 5kW Hybrid Off-grid 220V/230V Inverter,BMS,Equalization Module','EU(7-15 days) / 51.2V 314Ah 5KW-EU Standard-16S / With',null],
['tewaycell','Tewaycell DIY Case Kit 51.2V 280Ah 304Ah 314Ah LiFePO4 Battery Case with JK 200A BMS, Circuit Breaker, 2A Active Balance Vertical DIY Battery Box','Battery Case+16pcs EVE 280K / No / EU (5-8 DAYS)',null],
['deligreencs','EU Stock- Deligreen 10kWh 51.2V 200Ah LiFePO4 Battery – CATL Cells, JK V19 200A Smart BMS','Default Title',[10.24,1,0]],
['deligreencs','EVE 5.12kWh 51.2V 100Ah Pre-assembled LiFePO4 Battery Pack | JK V19 100A BMS & 2A Active Balancing | Plug & Play | EU Stock','Default Title',[5.12,1,0]],
['deligreencs','Pre-Assembled 51.2V 314Ah LiFePO4 Battery Pack | 3A Active Balancer + Heated Pads + Fire Safety | 8000 Cycles','In Stock🌟Active Balancer + Fire Extinguisher / Ship to EU （From Poland Warehouse）',[16.08,1,0]],
['deligreencs','Pre-Assembled 51.2V 314Ah LiFePO4 Battery Pack | 3A Active Balancer + Heated Pads + Fire Safety | 8000 Cycles','In Stock🌟Active Balancer + Fire Extinguisher / Ship to UK （From Bedfordshire Warehouse）',null],
['deligreencs','Pre-Assembled 51.2V 314Ah LiFePO4 Battery Pack | 3A Active Balancer + Heated Pads + Fire Safety | 8000 Cycles','In Stock🌟Active Balancer + Fire Extinguisher / Ship to North America （From China Warehouse）',null],
['deligreencs','Deligreen EVE MB31 Pre-assembled Battery Pack Plug-and-Play 51.2V 314Ah 16kWh LiFePO4 | Grade A+ EVE314 Cells | JK V19 BMS | 8000+ Cycles','No Heating Pad / Ship to EU From Poland',[16.08,1,0]],
['deligreencs','Deligreen EVE MB31 Pre-assembled Battery Pack Plug-and-Play 51.2V 314Ah 16kWh LiFePO4 | Grade A+ EVE314 Cells | JK V19 BMS | 8000+ Cycles','No Heating Pad / Shipping to Other Countries',null],
['deligreencs','EVE 314Ah Pre-assembled Battery Pack -Stackable Model- 51.2V | 314Ah 16kWh| LiFePO4 Plug-and-Play | Grade A+ New Cells | JK V19 BMS | 8000+ Cycles','JK V19 + EVE 314Ah (Real test 330AH) 16.9kWh / Ship to EU From Poland',[16.08,1,0]],
['deligreencs','Assembled SEPLOS V4- 51.2V 314ah LiFePO4 16kWh battery system 8000 cycles battery pack','White',[16.08,1,0]],
['deligreencs','EU Stock- JK V19 51.2V 280AH 314AH Battery Pack System Stackable DIY Kits','Standard Kit',null],
['deligreencs','EU Stock- JK V19 51.2V 280AH 314AH Battery Pack System Stackable DIY Kits','With EVE 314AH(330+) Grade A+(16.9kWh)',[16.08,1,1]],
['deligreencs','EU Stock-51.2V 628Ah LiFePO4 Battery DIY Kit - 32kWh Complete Pack with Cells | Smart BMS  for Home Solar Storage-Pre-sale','Only Case',null],
['deligreencs','EU Stock-51.2V 628Ah LiFePO4 Battery DIY Kit - 32kWh Complete Pack with Cells | Smart BMS  for Home Solar Storage-Pre-sale','With 16pcs Grade A EVE 628Ah',[32.15,1,1]],
['deligreencs','EU Stock-Deligreen 96kWh High Voltage LiFePO4 Battery 8000 Cycles HV Control Unit  with WiFi Monitoring','Default Title',null],
['deligreencs','JKESS 51.2V 280Ah/314Ah 16S LiFePO4 Battery Kit JKLU015 (JK V19 BMS) | Stackable DIY Solar Storage','Standard Kit (Include BMS & LCD - no Cells- JKLU010D)',null],
['deligreencs','SEPLOS V4- With Battery Cell 51.2V 314ah LiFePO4 Battery System 8000 cycles Battery DIY Kit','White / Only V4 Case',null],
['deligreencharger','EU stock 16kWh 51.2V 314Ah LiFePO4 Battery Pack with Heating pad & fire extinguisher','16KWH Battery Pack with  fire extinguisher & active balancer -1 pcs',[16.08,1,0]],
['deligreencharger','EU stock 16kWh 51.2V 314Ah LiFePO4 Battery Pack with Heating pad & fire extinguisher','16KWH Battery Pack with  fire extinguisher & active balancer -2 pcs',[16.08,2,0]],
['deligreencharger','EU warehouse 16KWH 51.2V 314ah Battery pack with  JK V19 200A BMS 16 PCS EVE 314ah battery inside','白',[16.08,1,0]],
['deligreencharger','EU free shipping 15KWH 51.2V 280ah Battery pack with Seplos V4 and 280ah battery inside','黑色',[14.34,1,0]],
['deligreencharger','EVE 105AH LF105 Tax free shipping EU warehouse LFP 3.2V 100ah battery cells','16pcs EVE 105AH +1 units 48v-105ah DIY kits',null],
['deligreencharger','USA stock 16S  51.2V 280AH 300AH 314AH 330AH battery DIY kits with JK BMS','Default Title',null],
['deligreencharger','China stock 16KWH Seplos V3 stacked 51.2v 16 pcs EVE MB31 314ah battery for DIY user','1 unit Seplos Stacked DIY kits + 16 pcs  EVE 314AH',null],
['deligreencharger','EU Stock 16S Vertical 51.2V 280ah 304ah 314ah DIY kits battery box for JK BMS','Default Title',null],
['deligreencharger','EU warehouse 32kwh DIY kits with JK V19 16S 300A BMS （can put 16 pcs EVE 628AH inside）','1 unit DIY kits + 16 pcs EVE 628AH battery cells',[32.15,1,1]],
['hakadi','HAKADI PACEEX BMS 48V 16S LiFePO4 15-16 kwh DIY Battery Box With WiFi Bluetooth For Home Energy Storage System','Fully assembled 48V 314Ah 16Kwh(EU STOCK)',[16.08,1,0]],
['hakadi','HAKADI PACEEX BMS 48V 16S LiFePO4 15-16 kwh DIY Battery Box With WiFi Bluetooth For Home Energy Storage System','Fully assembled 48V 15kWh-EU STOCK',[15,1,0]],
['hakadi','HAKADI PACEEX BMS 48V 16S LiFePO4 15-16 kwh DIY Battery Box With WiFi Bluetooth For Home Energy Storage System','Fully assembled EVE 314Ah 48V 16kwh',null],
['hakadi','HAKADI PACEEX BMS 48V 16S LiFePO4 15-16 kwh DIY Battery Box With WiFi Bluetooth For Home Energy Storage System','DIY BOX 1PCS-China Stock',null],
['hakadi','EU STOCK HAKADI 48V 16S EVE MB56 628Ah LiFePO4 Battery Box JK V19 300A BMS Bluetooth RS485+CAN For Solar Energy Storage & Off-Grid Backup','Fully assembled 48V 32kWh battery pack',[32.15,1,0]],
['hakadi','EU Stock Ganfeng 3.2V 314Ah LiFePO4 Battery Brand new Grade A 8000+ Cycle Life 7-10 Days Delivery EU','16PCS',null],
['hakadi','EU Stock! EVE MB56 3.2V 628Ah LiFePO4 Battery LF560K Prismatic Lithium ion Cells For Solar System ,Inverter Free tax and Shipping','Fully assembled 51.2V 32kWh battery pack',null],
['hakadi','HAKADI 48V LiFePO4 Battery BOX With JK BMS For 16S 280Ah-314Ah, Solar System','Fully assembled 48V 16kwh Battery pack(EUSTOCK）',[16,1,0]],
['hakadi','EU Stock HAKADI Sodium ion battery 3V 200Ah Brand New Na Cell DIY 12V 24V 48V Battery Pack For Home Energy Storage,Boat,Solar','16PCS',null],
['humsienk','Humsienk HAVEN 51.2V 300Ah LiFePO4 Solar Battery, 15.36kWh Floor-standing Smart Energy Storage','1 Pack (15.36kWh) / Only Battery',[15.36,1,0]],
['humsienk','Humsienk HAVEN 51.2V 300Ah LiFePO4 Solar Battery, 15.36kWh Floor-standing Smart Energy Storage','1 Pack (15.36kWh) / 👍48V 6.2kW Inverter (Complete Kit)',null],
['humsienk','Humsienk HAVEN 51.2V 314Ah 16kWh  LiFePO4 Battery','4 Pack / Only Battery',[16.08,4,0]],
['humsienk','Humsienk Local Pickup : 12V & 24V & 48V LiFePO4 Batteries','Poland Warehouse / 48V 314Ah',null],
['humsienk','Humsienk HAVEN 48V 314Ah Battery Quick Connect Cable','Default Title',null],
['humsienk','Humsienk HAVEN 48V 628Ah 32kWh with 3A Active Balance & Bluetooth','1 Pack',[32.15,1,0]],
['easun','[0% Vat] Easun Power 15KW 51.2.V 300AH LiFePO4 Battery','51.2V-300AH Touch Screen',[15.36,1,0]],
['easun','[0% Vat] Easun Power 15KW 51.2.V 300AH LiFePO4 Battery','51.2V-300AH Touch Screen + SMT 12KP from Poland',null],
['easun','[0% VAT] Easun Power 51.2V 300Ah LiFePO4 Battery 15KW Touch Screen','51.2V-300AH Touch Screen*2（Extra Save €100）',[15.36,2,0]],
['easun','[0% Vat] Easun Power 51.2V 100Ah 6000+ Cycle 5kwh Solar Pack 10 Years Lifespan','IBattery-EA-51.2V-100AH-JJ',[5.12,1,0]],
['easun','[0% Vat] Easun Power 51.2.V 100AH LiFePO4 Battery with BMS','IBattery-EA-51.2V-100AH+SMS-6.5KP-W-E',null],
['easun','EASUNPOWER 12KW 48V Hybrid Inverter 150A Solar Charger Dual MPPT WIFI','SGR-12KP-W-E',null],
['anenji','(🔥Featured Deals)Anenji 51.2V 200Ah LiFePO4 Wall-Mounted Battery Pack 48V 10Kwh','Poland Warehouse',[10.24,1,0]],
['anenji','(🔥Featured Deals)Anenji 51.2V 200Ah LiFePO4 Wall-Mounted Battery Pack 48V 10Kwh','China Warehouse（60-70 days shipping time）',null],
['anenji','[0% Vat]Aninerel 51.2V 300Ah LFP Battery, 16kWh Solar Storage, BMS, 6,000+ Cycles','16 kWh-LiFePO4',[15.36,1,0]],
['anenji','Anenji 11kW Dual‑MPPT Inverter +16kWh LiFePO4 Battery Bundle | Ukraine Winter Blackout','11 kW hybrid inverter / 51.2V 300Ah LiFePO4',null],
['nkon','Deye SE-F16 Max-H - 51.2V 16kWh - Home Battery','',[16,1,0]],
['nkon','16kWh - 1-phase - Off-grid inverter + home battery','',null],
['nkon','Seplos MASON 314L-O 3.0 - 51.2V +16kWh Home battery DIY Kit - Without cells','',null],
['nkon','Marstek Venus-E V3 - 5,12 kWh - Plug & Play home battery','',null],
['nkon','Pylontech Fidus Plus Pro - 51.2V 16.08kWh - Home Battery','',[16.08,1,0]],
['nkon','BSL Li-Pro StyX - 51.2V 16.07kWh - Home Battery','',[16.07,1,0]],
['blackoutsolar','Deye LV SE-F16 16 kWh LiFePO₄ Photovoltaik-Speicher – 51,2 V Niedervolt-Batteriespeicher | Rack-System | Integriertes BMS','Default Title',[16,1,0]],
['blackoutsolar','Pytes V16 LiFePO4 Batteriespeicher 16,07 kWh – 51,2 V / 314 Ah – IP66 mit Heizung','Default Title',[16.08,1,0]],
['blackoutsolar','Felicity Solar FLH48100UG2 Hochvolt Speicher 25,6–61,44 kWh LiFePO4','25,60 kWh',null],
['blackoutsolar','MR.Mining PV SET S - 8,19kWp Modulleistung, 10KW Deye Hybrid, 16kWh Speicher','Default Title',null],
['blackoutsolar','Dyness Stack100 Batteriespeicher Komplettsystem – Modular erweiterbar (15,36 – 97 kWh)','15,36 kWh (3 Batterien + BDU)',null],
['blackoutsolar','Felicity LUX-X-48100LG01 5,12 kWh LiFePO₄ Erweiterungsmodul – 51,2 V | Batteriemodul','Default Title',null],
['electron','DEYE SE-F16 C Low Voltage Lithium Battery 314Ah 16kWh LiFePO4 IP21 Μπαταρία Λιθίου Φωτοβολταϊκών','',[16.08,1,0]],
['electron','Αυτόνομο μονοφασικό φωτοβολταϊκό πακέτο ισχύος 7.200Wp, μπαταρία λιθίου 14,3kWh, υβριδικό inverter Growatt 6kW','',null],
['electron','DEYE High Voltage Lithium Battery system BOS-G25 Pro 25,6kWh IP20 σε RACK Σύστημα Μπαταρίας Λιθίου Φωτοβολταϊκών','',null],
['electron','GOODWE Μπαταρία Ιόντων Λιθίου GW 5,4 kwh LYNX HOME U SERIES Low Voltage','',[5.4,1,0]],
['electron','Deye SE-F12 C 11,8 kWh 51.2V 230Ah LiFePO4 IP21 Low Voltage Μπαταρία Λιθίου Φωτοβολταϊκών','',[11.78,1,0]],
['aelion','Μπαταρία Λιθίου Deye SE-F16 MAX | 16kWh 51.2V LiFePO4 IP65','',[16,1,0]],
['aelion','Αυτόνομο Σύστημα Backup/UPS &#8211; Deye 6kW/48V &#38; Μπαταρία Deye 5.12kWh','',null],
['aelion','NORTHBATT NLFP 25.6-200 LiFePO4 | 25.6V 200Ah (5.12kWh) | BMS with Bluetooth','',null],
['aelion','Sunlight powerESS Li.ON 51.2V 100Ah | 5.12kWh | Floor Mounted','',[5.12,1,0]],
['eshops','XD BATTERY Europe Lifepo4-16kwh 320Ah (16.38KWh) rack mounted lifepo4 για φωτοβολταϊκά','',[16.38,1,0]],
['eshops','CYLAID-JK-H04 314Ah Μπαταρία Λιθίου LiFePO4 51.2V (48V) 16kWh Power Wall με JK BMS','',[16.08,1,0]],
['eshops','EASYWAY UNIV-16kWh(II) Μπαταρία Λιθίου LiFePO4 51,2V 314Ah Low Voltage','',[16.08,1,0]],
['eshops','10kwh Αυτόνομο φωτοβολταϊκό με Victron Multiplus 3kva 48V + μπαταρία ECO 5.12KWh 51.2V ESS5000M','',null],
['eshops','5.12kWh Dyness DL5.0C 48V LiFePO4 Μπαταρία','',[5.12,1,0]],
['proportal','LITHTECH LifePo4 51.2v 314ah 16kw Μπαταρία Φωτοβολταικών Συστημάτων','',[16.08,1,0]],
['proportal','Μπαταρία Φωτοβολταικών LifePo4 51.2v 100ah 5kw LITHTECH','',[5.12,1,0]],
['ecoworthy','ECO-WORTHY 48V 314Ah Lithium LiFePO4 Batterie—16kWh—Notstromversorgung für Zuhause','0% MwSt.-1 Batterie',[16.08,1,0]],
['ecoworthy','ECO-WORTHY 48V 314Ah Lithium LiFePO4 Batterie—16kWh—Notstromversorgung für Zuhause','0% MwSt.-2 Batterien  (1599.99€/Batterie)',[16.08,2,0]],
['ecoworthy','ECO-WORTHY Heimspeicher Bündel—48V 314AH Lithium Batterie und 5000W 48V All-in-One-Wechselrichter','Default Title',null],
['vatrer','Vatrer 51.2V 100Ah LiFePO4 Lithium Solar Battery, Built-In 100A BMS, Max. 5120W Load Power, Bluetooth Version EU','1 PACK',[5.12,1,0]],
['vatrer','Vatrer 51.2V 100Ah LiFePO4 Lithium Solar Battery, Built-In 100A BMS, Max. 5120W Load Power, Bluetooth Version CA','1 PACK',null],
['vatrer','Vatrer 48V 105Ah Mini Lithium Battery 200A BMS EU','Default Title',[5.38,1,0]],
['vatrer','【UL】Vatrer 48V 105AH LiFePO4 Golf Cart Battery, 200A BMS, 4000+ Cycles Lithium Battery, Max 10.24kW Power EU','1 PACK',null],
];
let bad=0;
for(const [s,t,v,x] of T){ const r=E.classify(S(s),{title:t,variant:v}); const g=r.ok?[r.kwh,r.qty,r.kit?1:0]:null;
 if(JSON.stringify(g)!==JSON.stringify(x)){ bad++; console.log('✗',s,'|',t.slice(0,70),'|',v.slice(0,50),'\n    περίμενα',JSON.stringify(x),'πήρα',JSON.stringify(g),r.why||''); } }
console.log(T.length-bad+'/'+T.length+' σωστά');
const M=[["1.699,00",1699],["1,699.00",1699],["€2.399,99 EUR",2399.99],["1699.00",1699],["949,99",949.99],["1,680.00",1680],["1.990",1990],["$3,253.00",3253],["899.99",899.99],["0,00",0]];
M.forEach(([a,b])=>{const g=E.money(a); if(g!==b) console.log('money ✗',a,b,g)});
[['datouboss','DATOUBOSS 48V 314Ah LiFePO4 Battery, 16kWh Solar Energy Storage System with 210A BMS, Metal Case',''],['wattcycle','WattCycle 48V 314Ah LiFePO4 Solar Battery with Active Balance & Bluetooth',''],['deligreencs','Pre-Assembled 51.2V 314Ah LiFePO4 Battery Pack | 3A Active Balancer + Heated Pads + Fire Safety | 8000 Cycles',''],['basengreen','51.2V 314ah 16KWh(5A Active Balancer) Wall Mounted Battery Pack LiFePO4',''],['easun','[0% Vat] Easun Power 15KW 51.2.V 300AH LiFePO4 Battery',''],['nkon','Deye SE-F16 Max-H - 51.2V 16kWh - Home Battery',''],['electron','DEYE SE-F16 C Low Voltage Lithium Battery 314Ah 16kWh LiFePO4 IP21 Μπαταρία Λιθίου Φωτοβολταϊκών',''],['hakadi','HAKADI PACEEX BMS 48V 16S LiFePO4 15-16 kwh DIY Battery Box With WiFi Bluetooth For Home Energy Storage System','Fully assembled 48V 314Ah 16Kwh(EU STOCK)'],['deligreencharger','EU warehouse 16KWH 51.2V 314ah Battery pack with  JK V19 200A BMS 16 PCS EVE 314ah battery inside','白'],['tewaycell','Tewaycell 48V 51.2V 314Ah LiFePO4 Battery 16KWh Lithium ion Battery Mobile ESS With Active Balancer, Fire Extinguisher',''],['blackoutsolar','Felicity FLB48314TG1-H-EU 16 kWh LiFePO₄ Niedervolt-Batteriespeicher mit Heizung – 51,2 V | IP65 | WLAN & Bluetooth | Erweiterbar',''],['proportal','Μπαταρία Φωτοβολταικών LifePo4 51.2v 100ah 5kw LITHTECH',''],['aelion','Μπαταρία Λιθίου Deye SE-F16 MAX | 16kWh 51.2V LiFePO4 IP65',''],['deligreencs','EVE 314Ah Pre-assembled Battery Pack -Stackable Model- 51.2V | 314Ah 16kWh| LiFePO4 Plug-and-Play | Grade A+ New Cells | JK V19 BMS | 8000+ Cycles','']].forEach(([s,t,v])=>console.log('  όνομα:',E.shortName(t,v,S(s),{kwh:16.08})));
const T2=[
['deligreenbattery','EU Stock Grade A CATL314AH LifePO4 Battery For 48V Home Solar System','16PCS-EU STOCK',null],
['deligreenbattery','48V Lithium Battery Box for 280AH 314AH 334AH in EU Warehouse','48V DIY Box + 16pcs EVE314AH',[16.08,1,1]],
['deligreenbattery','16kWh Complete 48V 314AH LiFePO4 Battery Pack with MB31 EVE 314AH Cells','LFP 48V 314AH Pack',[16.08,1,0]],
['hakadi','HAKADI PACEEX BMS 51.2V-48V 16S Stackable DIY Box With WiFi Bluetooth For 280-314Ah 15-16Kwh LiFePO4 Battery','Fully assembled 48V 15kWh-EU Poland STOCK',[15,1,0]],
['hakadi','HAKADI PACEEX BMS 51.2V-48V 16S Stackable DIY Box With WiFi Bluetooth For 280-314Ah 15-16Kwh LiFePO4 Battery','Fully assembled 48V 16kWh-EU Poland STOCK',[16,1,0]],
['deligreencharger','EU stock 16kWh 51.2V 314Ah LiFePO4 Battery Pack with Heating pad & fire extinguisher','16KWH Battery Pack-with  fire extinguisher & heating pad & active balancer-2 pcs',[16.08,2,0]],
['eshops','Fuji BATTERY Lifepo4 16KWh ( 15.67kwh)  306Ah επιτοίχια  μπαταρία λιθίου για αποθήκευση σε φωτοβολταϊκά','',[15.67,1,0]],
];
let b2=0; for(const [s,t,v,x] of T2){ const r=E.classify(S(s),{title:t,variant:v}); const g=r.ok?[r.kwh,r.qty,r.kit?1:0]:null; if(JSON.stringify(g)!==JSON.stringify(x)){b2++;console.log('✗2',s,'|',t.slice(0,60),'|',v.slice(0,40),JSON.stringify(x),JSON.stringify(g),r.why||'');} }
console.log(T2.length-b2+'/'+T2.length+' σωστά (2)');
const tbl='Model | 51.2V–100AH | 51.2V–200AH | 51.2V–300AH\nStandard Charge Current | 50A | 50A | 100A\nMax Continuous Charge Current | 100A (T ≥ 10℃) | 200A (T ≥ 10℃) | 200A (T ≥ 10℃)\nMax Continuous Discharge Current | 100A (T ≥ 10℃) | 200A (T ≥ 10℃) | 200A (T ≥ 10℃)\nCycle Life | ≥ 6000 cycles | ≥ 6000 cycles | ≥ 6000 cycles\nWeight | 46 ±3 kg | 87 ±3 kg | 120 ±3 kg\nDimensions (L × W × H) | 600mm × 407mm × 154mm | 839mm × 486mm × 154mm | 520mm × 280mm × 751mm\nCommunication Interfaces | RS232, RS485-1, RS485-2, CAN | RS232 CAN | RS485 CAN';
console.log('πίνακας EASUN 300Ah:',JSON.stringify(E.spec(tbl,'Easun Power 51.2V 300Ah',{ah:300,kwh:15.36})));
console.log('πίνακας EASUN 100Ah:',JSON.stringify(E.spec(tbl,'Easun Power 51.2V 100Ah',{ah:100,kwh:5.12})));
console.log(E.shortName('(🔥Featured Deals)Anenji 51.2V 200Ah LiFePO4 Wall-Mounted Battery Pack 48V 10Kwh','',S('anenji'),{kwh:10.24}),'|',E.shortName('[0% Vat]Aninerel- 51.2V 100Ah Rack-mounted LiFePO4 Battery 6000+ Cycles','',S('anenji'),{kwh:5.12}));
/* Αληθινοί τίτλοι από καταστήματα που βρήκε μόνη της η εφαρμογή (31/12/2026) */
(()=>{const N=(name,host,pids)=>({id:'n_x',name,brand:E.shortShop(name),host,eu:'say',pids:pids||[],found:1,type:'shopify'});let g=0,b=0;
const C=(shop,title,variant,want,name,pid)=>{const c=E.classify(shop,{title,variant:variant||'',pid}),ok=c.ok&&!c.kit,n=c.ok?E.shortName(title,variant||'',shop,c):c.why;if(ok===want&&(!name||n===name))g++;else{b++;console.log('✗ '+title.slice(0,60)+' -> '+n+(name?' (ήθελα '+name+')':''))}};
const eel=N('EEL BATTERY','eelbattery.myshopify.com'),ibq=N('iBatteryQueen Store','ibatteryqueen.com'),dk=N('Battery DIY Kits','batterydiykits.com'),be=N('BetterESS','better-ess.com'),ge=N('Gesike.com','gesike.com',[1]),sa=N('SANDISOLAR','sandisolar.shop',[5]),yx=N('yixiangnewenergy','yixiangpower.com'),lw=N('Ludwiglust','schwimmbadtechnik-ludwigslust.de'),ms=N('Multi Solar','multi-solar.nl'),hk=N('HAKADI LiFePo4','hakadilifepo4.com');
C(yx,'YIXIANG US Stock EVE MB56 Finished Battery Pack 32kwh 51.2V 628Ah Lithium Battery With Heating Pad','',false);
C(ibq,'EU Stock 16kWh Assembled Battery Pack Lifepo4 Battery 51.2V 314AH 3A Active Balancer Extinguisher','16kWh Finished Battery Pack',true,'iBatteryQueen 16,1 kWh');
C(ibq,'EU Stock Lifepo4 Battery LS314AH 8000 Cycles 12V 24V 48V 96V Rechargeable Batteries VAT Free','LS314AH 16PCS',false);C(ibq,'Ukraine Tax Free EVE314AH Grade A+ Lifepo4 Battery 12V 24V 48V 96V Rechargeable Battery Free','48V 16PCS EVE314A',false);C(ibq,'CALB280 Grade A Lifepo4 Battery 12V 24V 48V 96V Rechargeable Battery Pack 9000 Cycles Home','48V 16PCS 280AH',false);
C(ibq,'EU Stock 16kWh Finished Battery Pack 51.2V314AH Lifepo4 Battery CATL314 Grade A 8000 Cycles','1PCS 16kWh 51.2V314AH Finished Pack',true,'iBatteryQueen 16,1 kWh');
C(eel,'EU Stock 51.2V 17kWh EEL Server Rack LiFePO4 Battery Pack with JK V19 200A BMS for Home Power','48V EVE LF324 330Ah(17Kwh) +heating(Pre-sale)',true,'EEL 16,9 kWh για rack, με θέρμανση');C(eel,'EEL 48V 16S V6-Pro JK Battery Stackable Box DIY Kits with 200A JK V19 BMS Energy Storage','V19 16S 200A 2A Balance / With CATL 314A',false);
C(dk,'16Kwh 51.2V 314AH Complete LiFePO4 Battery Pack with Fire Extinguisher','',false);C(dk,'EU Stock Completely 48V 314AH Battery Pack 16kWh System 2A Active Balancer  Heating Pad','LFP 48V 314AH Pack',true,'Battery DIY Kits 16,1 kWh με θέρμανση');
C(be,'BetterESS 51.2V 314Ah 16KWh LiFePO4 Mobile ESS With Active Balancer for Home Energy Storage','51.2V 314Ah 100A 16S / EU STOCK(7-15 Days)',true,'BetterESS 16,1 kWh');C(be,'51.2V 100Ah LiFePO4 Wall Mounted Battery Pack With Active Balancer Powerwall 6000+Cycles','51.2V 100Ah 16S',false);
C(ge,'GSIKE FixWall 5.0: 51.2V 100Ah 5.12kWh Wall LiFePO4 Battery, NL','',true,'Gesike 5,1 kWh τοίχου',1);C(ge,'GSIKE 51.2V 100Ah LiFePO4 Wall Battery: 5.12kWh Whole-Home Backup | US','',false,'',2);
C(sa,'HANDA 51.2V 314AH 16KWH LiFePO4 Battery','',true,null,5);C(sa,'HANDA 51.2V 314AH 16KWH LiFePO4 Battery','',false,null,6);C(lw,'Deye RW-F16 Batteriespeicher Photovoltaik 16 kWh 60V LiFePO4 16000 Watt','',true,'Deye RW-F16 16 kWh');C(ms,'Dyness PowerBrick Plus 16.07 kWh Thuisbatterij (51.2V)','',true,'Dyness PowerBrick Plus 16,1 kWh');
C(hk,'EU PL Stock 51.2V314AH CATL 280AH lifepo4 Akku 15KWH Battery Pack PACE BMS wifi Bluetooth','1PCS',true);
console.log(g+' σωστά, '+b+' λάθος (καταστήματα που βρέθηκαν)');if(b)process.exitCode=1;})();
