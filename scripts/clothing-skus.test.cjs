const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),Module=require('node:module');
const root=path.resolve(__dirname,'..');require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node'}});
let current,collision,active,mutations,locks,allowed;
const db={$queryRawUnsafe:async(q,key)=>{locks.push(key);return[]},$transaction:async cb=>cb(db),product:{findUnique:async()=>current,findFirst:async q=>{assert.ok(locks.includes('raf-clothing-sku-writes'));return typeof collision==='function'?collision(q):collision},create:async q=>{mutations.push(q);return{id:'new',...q.data}},update:async q=>{mutations.push(q);return{id:q.where.id,...q.data}}},productVariant:{deleteMany:async q=>{mutations.push({deleted:q});return{count:1}},updateMany:async q=>{mutations.push(q);return{count:1}}},clothingPreorder:{count:async()=>active}};
const load=Module._load;Module._load=function(name,parent,main){if(name==='server-only')return{};if(name==='@/lib/prisma')return{prisma:db};if(name==='@/lib/adminApi')return{authorizeAdminApi:async()=>allowed?{authorized:true}:{authorized:false,response:new Response('{}',{status:401})}};if(name==='@/lib/catalogueAdmin')return{catalogueAdminAction:async()=>new Response('{}')};if(name.startsWith('@/lib/'))return load.call(this,path.join(root,'lib',name.slice(6)+'.ts'),parent,main);return load.call(this,name,parent,main)};
const sku=require('../lib/clothingSku.ts'),{saveClothingWithSkus}=require('../lib/clothingCatalogueWriteServer.ts'),{clothingStock,filterClothing}=require('../lib/clothingPresentation.ts');
const config=()=>({enabled:true,rangeCode:'KIH',designColours:2,typeCode:'H',designCode:'',sizeSuffix:true,colourCodes:{}});
const ranges=require('../lib/clothingRanges.ts');
const hat=()=>[{size:'One Size',color:'Navy',stock:0,sku:null}];
const data=()=>({name:'KeepIt100 Beanie Hat',brand:'HipHop100',range:'keepit100',category:'Beanie',price:20,tags:['raf-preorder-adults'],sku:'untrusted',imageUrls:[]});
test.beforeEach(()=>{current={id:'existing',skuConfig:null,variants:hat().map(v=>({...v,id:'stable',stock:7}))};collision=null;active=0;mutations=[];locks=[];allowed=true});
test('the saved legacy one-size beanie generates exactly HH-KIH-2C-H-NA',()=>{const result=sku.generateClothingSkus('HipHop100',config(),hat());assert.equal(result.sku,'HH-KIH-2C-H-NA');assert.equal(result.variants[0].sku,result.sku);assert.equal(hat()[0].sku,null)});
test('design colour count is independent of garment colours; sized variants use stable optional suffixes',()=>{const variants=[{size:'M',color:'Navy'},{size:'L',color:'Black'}],c={...config(),typeCode:'T',designColours:1};assert.deepEqual(sku.generateClothingSkus('HipHop100',c,variants).variants.map(x=>x.sku),['HH-KIH-1C-T-NA-M','HH-KIH-1C-T-BK-L']);assert.equal(sku.generateClothingSkus('HipHop100',{...c,sizeSuffix:false},variants).variants[0].sku,'HH-KIH-1C-T-NA')});
test('range/type/colour codes can be changed deliberately; a design code distinguishes another design',()=>{const c={...config(),rangeCode:'CUSTOM',typeCode:'CAP',designCode:'02',colourCodes:{'navy blue':'NV'}};assert.equal(sku.generateClothingSkus('HipHop100',c,[{size:'OS',color:'Navy Blue'}]).sku,'HH-CUSTOM-2C-CAP-02-NV')});
test('unknown colours and ambiguous variant codes require correction rather than guessing',()=>{assert.throws(()=>sku.generateClothingSkus('HipHop100',config(),[{size:'OS',color:'New colour'}]),/colour abbreviation/);assert.throws(()=>sku.generateClothingSkus('HipHop100',{...config(),colourCodes:{navy:'XX',black:'XX'}},[{size:'OS',color:'Navy'},{size:'OS',color:'Black'}]),/separate colour/);assert.throws(()=>sku.generateClothingSkus('HipHop100',config(),[{size:'OS',color:'Navy'},{size:'One Size',color:'Navy'}]),/same SKU/);assert.equal(sku.clothingColourCode('__proto__'),'')});
test('invalid configuration and non-HipHop automatic codes are rejected',()=>{for(const change of [{rangeCode:'bad-code'},{designColours:0},{designColours:1.5},{typeCode:''},{designCode:'!'}])assert.throws(()=>sku.generateClothingSkus('HipHop100',{...config(),...change},hat()));assert.throws(()=>sku.generateClothingSkus('Other',config(),hat()),/HipHop100/)});
test('server generates authoritative SKUs, stores the explicit design settings and starts pre-orders without inventory',async()=>{await saveClothingWithSkus(data(),hat(),config());const saved=mutations[0].data;assert.equal(saved.sku,'HH-KIH-2C-H-NA');assert.equal(saved.variants.create[0].sku,saved.sku);assert.equal(saved.variants.create[0].stock,0);assert.equal(saved.skuConfig.designColours,2)});
test('a conflicting product SKU fails before source data or variants are mutated',async()=>{collision={name:'Another hat'};await assert.rejects(saveClothingWithSkus(data(),hat(),config()),/already used by Another hat/);assert.equal(mutations.length,0)});
test('older clients preserve an existing automatic configuration instead of replacing its generated SKU',async()=>{current.skuConfig=config();await saveClothingWithSkus(data(),hat(),undefined,'existing');const saved=mutations.at(-1).data;assert.equal(saved.sku,'HH-KIH-2C-H-NA');assert.equal(Object.hasOwn(saved,'skuConfig'),false);assert.equal(saved.variants.create[0].stock,7)});
test('manual SKU products remain manual and ordinary inventory values are preserved',async()=>{const manual={...data(),brand:'Other',tags:[],sku:'MANUAL'};await saveClothingWithSkus(manual,[{...hat()[0],stock:5,sku:'MANUAL-NAVY'}],undefined);assert.equal(mutations[0].data.sku,'MANUAL');assert.equal(mutations[0].data.variants.create[0].stock,5);assert.equal(Object.hasOwn(mutations[0].data,'skuConfig'),false)});
test('active pre-order option IDs and inventory survive SKU updates; removing their options is rejected',async()=>{active=1;await saveClothingWithSkus(data(),hat(),config(),'existing');assert.equal(mutations[0].where.id,'stable');assert.equal(Object.hasOwn(mutations[0].data,'stock'),false);assert.equal(Object.hasOwn(mutations.at(-1).data,'variants'),false);mutations=[];await assert.rejects(saveClothingWithSkus(data(),[{...hat()[0],color:'Black'}],config(),'existing'),/open pre-orders/);assert.equal(mutations.length,0)});
test('KeepIt100 accepts only its one- and two-colour design versions',async()=>{await assert.rejects(saveClothingWithSkus(data(),hat(),{...config(),designColours:3}),/1C, 2C/);assert.equal(mutations.length,0)});
test('range rules include Other/OTH and remove Accessories from range choices',()=>{assert.deepEqual(ranges.clothingRanges.map(x=>x.slug),['originals','state-of-mind','4-elements','keepit100','other']);assert.equal(sku.newClothingSkuConfig('other','Beanie').rangeCode,'OTH');assert.equal(sku.newClothingSkuConfig('accessories-merch','Beanie').rangeCode,'OTH');assert.equal(sku.clothingRangeCodes['accessories-merch'],undefined);assert.equal(ranges.normaliseClothingRange(' Other '),'other')});
test('Other catalogue filtering keeps earlier accessories assignments visible without changing their category or SKU',()=>{const old={id:'old',name:'Navy beanie',price:20,range:'accessories-merch',category:'Beanie',sku:'KEEP-THIS'};const result=filterClothing([old,{...old,id:'new',range:'other'},{...old,id:'different',range:'originals'}],{range:'other',category:'all',query:'',inStock:false,sort:'newest'});assert.deepEqual(result.map(x=>x.id),['old','new']);assert.equal(old.category,'Beanie');assert.equal(old.sku,'KEEP-THIS');assert.equal(old.range,'accessories-merch')});
test('pre-order catalogue items do not report out-of-stock counts; the in-stock filter remains for ordinary inventory',()=>{const base={id:'hat',name:'Hat',price:20,variants:[{...hat()[0],id:'v',stock:0}]};assert.equal(clothingStock({...base,tags:['raf-preorder-adults']}),null);assert.equal(clothingStock(base),0);const rows=filterClothing([{...base,tags:['raf-preorder-adults']},{...base,id:'normal',variants:[{...base.variants[0],stock:2}]}],{range:'all',category:'all',query:'',inStock:true,sort:'newest'});assert.deepEqual(rows.map(x=>x.id),['normal'])});
for(const [label,file]of[['admin','../app/api/admin/clothing/route.ts'],['legacy','../app/api/clothing/route.ts']]){
 const api=require(file),request=body=>new Request('https://qa.invalid/api/admin/clothing',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 test(label+' create uses server generation and ignores client-supplied SKU text',async()=>{const response=await api.POST(request({...data(),skuConfig:config(),variants:hat()}));assert.equal(response.status,200);assert.equal((await response.json()).sku,'HH-KIH-2C-H-NA')});
 test(label+' rejects unauthorised saves before reading input',async()=>{allowed=false;assert.equal((await api.POST({json(){throw Error('must not read')}})).status,401);assert.equal(mutations.length,0)});
 test(label+' accepts Other and saves the old accessories range as Other while retaining its product category',async()=>{for(const range of ['other','accessories-merch']){const response=await api.POST(request({...data(),range,category:'Accessory',sku:'',variants:hat()}));assert.equal(response.status,200);const saved=await response.json();assert.equal(saved.range,'other');assert.equal(saved.category,'Accessory')}});
}

const modern=(range='keepit100',category='T-Shirt')=>({...sku.newClothingSkuConfig(range,category),designColours:range==='keepit100'?2:null});
test('new rule maps owner ranges, garment types and exact colour codes',()=>{
 assert.deepEqual(ranges.clothingRanges.map(x=>x.code),['OR','SM','4E','KH','OTH']);
 assert.equal(sku.clothingTypeCodes.hoodie,'H');assert.equal(sku.clothingTypeCodes.jumper,'J');
 assert.deepEqual(['red','blue','black','green','purple','white'].map(colour=>sku.clothingColourCode(colour)),['R','BL','BA','G','P','W']);
});
test('new format orders size/audience before colour; adult and kids share no codes',()=>{
 const rows=[{size:'S',color:'Red'},{size:'XL',color:'Black'}];
 assert.deepEqual(sku.generateClothingSkus('HipHop100',modern(),rows).variants.map(x=>x.sku),['HH-KH-2C-T-SA-R','HH-KH-2C-T-XLA-BA']);
 assert.equal(sku.generateClothingSkus('HipHop100',{...modern(),audience:'kids'},rows).variants[0].sku,'HH-KH-2C-T-SK-R');
 assert.equal(sku.generateClothingSkus('HipHop100',modern('originals','Hoodie'),[{size:'M',color:'White'}]).sku,'HH-OR-H-MA-W');
 assert.equal(sku.generateClothingSkus('HipHop100',modern('other','Hat'),[{size:'OS',color:'Navy'}]).sku,'HH-OTH-C-A-NA');
});
test('blank old overrides no longer block copied products; invalid codes identify their field',()=>{
 const c={...modern(),colourCodes:{navy:'',red:' '}};
 assert.equal(sku.generateClothingSkus('HipHop100',c,[{size:'S',color:'Red'}]).sku,'HH-KH-2C-T-SA-R');
 for(const [change,label]of [[{rangeCode:'HH-KH'},'Range abbreviation'],[{typeCode:'T-S'},'Product type abbreviation'],[{designCode:'!'},'Design code'],[{colourCodes:{red:'R-1'}},'red colour abbreviation']])assert.throws(()=>sku.parseClothingSkuConfig({...c,...change}),new RegExp(label));
 assert.throws(()=>sku.generateClothingSkus('HipHop100',{...c,colourCodes:{mystery:''}},[{size:'S',color:'Mystery'}]),/colour abbreviation for Mystery/);
});
test('copy conversion uses new defaults while preserving configured new kids settings',()=>{
 const old=config(),converted=sku.upgradeClothingSkuConfig(old,'keepit100','Hoodie');
 assert.equal(converted.rangeCode,'KH');assert.equal(converted.typeCode,'H');assert.equal(old.rangeCode,'KIH');
 const kid={...modern(),audience:'kids',colourCodes:{red:'R'}};assert.deepEqual(sku.upgradeClothingSkuConfig(kid,'keepit100','T-Shirt'),kid);
});
test('both APIs generate and persist authoritative new rules, with optional count outside KeepIt100',async()=>{
 for(const file of ['../app/api/admin/clothing/route.ts','../app/api/clothing/route.ts']){
  const api=require(file);const response=await api.POST(new Request('https://qa.invalid/api/admin/clothing',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...data(),range:'originals',category:'Hoodie',skuConfig:modern('originals','Hoodie'),variants:[{size:'M',color:'Black',stock:0}]})}));
  assert.equal(response.status,200);const saved=await response.json();assert.equal(saved.sku,'HH-OR-H-MA-BA');assert.equal(saved.skuConfig.version,2);
 }
});
test('design colour count can be omitted for KeepIt100 and new variants always distinguish size',async()=>{
 await saveClothingWithSkus(data(),hat(),{...modern(),designColours:null});
 assert.equal(mutations[0].data.sku,'HH-KH-T-A-NA');
 assert.throws(()=>sku.parseClothingSkuConfig({...modern(),audience:'none'}),/Adult or Kids/);
 assert.throws(()=>sku.generateClothingSkus('HipHop100',modern(),[{size:'S',color:'Red'},{size:'S',color:'Red'}]),/same SKU/);
});

test('4 Elements subtype differentiates the main SKU and every variant',()=>{
 const rows=[{size:'S',color:'Green'},{size:'M',color:'Green'}],results=[];
 for(const element of ['M','B','D','G']){
  const c=sku.prepareClothingSkuConfig({...modern('4-elements'),audience:'kids',element},'4-elements');
  const result=sku.generateClothingSkus('HipHop100',c,rows);results.push(result.sku);
  assert.equal(result.sku,`HH-4E${element}-T-K`);assert.equal(result.variants[0].sku,`HH-4E${element}-T-SK-G`);
 }
 assert.equal(new Set(results).size,4);
 assert.throws(()=>sku.prepareClothingSkuConfig(modern('4-elements'),'4-elements'),/Choose the 4 Elements/);
 assert.equal(sku.prepareClothingSkuConfig({...modern('4-elements'),rangeCode:'4ED'},'4-elements').element,'D');
 assert.throws(()=>sku.parseClothingSkuConfig({...modern('4-elements'),element:'X'}),/MC, Bboy, DJ or Graff/);
});
test('design colour count is optional everywhere and explicit choices are retained',async()=>{
 for(const range of ['keepit100','4-elements','originals']){
  const c={...modern(range),designColours:null,...(range==='4-elements'?{element:'D'}:{})};
  await saveClothingWithSkus({...data(),range},[{size:'S',color:'Green',stock:0,sku:null}],c);
  assert.ok(!mutations.at(-1).data.sku.includes('nullC'));assert.ok(!mutations.at(-1).data.sku.includes('-1C-'));
 }
 const c=sku.prepareClothingSkuConfig({...modern('4-elements'),designColours:1,element:'D'},'4-elements');
 assert.equal(sku.generateClothingSkus('HipHop100',c,[{size:'S',color:'Green'}]).sku,'HH-4ED-1C-T-SA-G');
});
test('DJ can save alongside Bboy; an actual duplicate DJ SKU is still rejected',async()=>{
 const rows=[{size:'S',color:'Green',stock:0,sku:null},{size:'M',color:'Green',stock:0,sku:null}];
 const bboy=sku.generateClothingSkus('HipHop100',sku.prepareClothingSkuConfig({...modern('4-elements'),element:'B',audience:'kids'},'4-elements'),rows);
 const stored=new Set([bboy.sku,...bboy.variants.map(v=>v.sku)]);
 collision=q=>q.where.OR.some(item=>item.sku&&stored.has(item.sku.equals)||item.variants?.some.OR.some(v=>stored.has(v.sku.equals)))?{name:'Bboy Kids'}:null;
 const settings={...modern('4-elements'),element:'D',audience:'kids'};
 await saveClothingWithSkus({...data(),range:'4-elements'},rows,settings);
 const saved=mutations.at(-1).data;assert.equal(saved.sku,'HH-4ED-T-K');assert.equal(saved.skuConfig.rangeCode,'4ED');assert.equal(saved.skuConfig.element,'D');
 for(const code of [saved.sku,...saved.variants.create.map(v=>v.sku)])stored.add(code);
 mutations=[];await assert.rejects(saveClothingWithSkus({...data(),range:'4-elements'},rows,settings),/already used/);assert.equal(mutations.length,0);
});
test('misplaced audience design code cannot generate K-A or A-K SKUs',()=>{
 for(const designCode of ['K','A'])assert.throws(()=>sku.generateClothingSkus('HipHop100',{...modern('4-elements'),designCode},[{size:'S',color:'Green'}]),/A.K belongs in SKU audience/);
});

test('an incomplete variant no longer erases completed automatic variant previews',()=>{
 const c={...modern('4-elements'),element:'D',audience:'kids'};
 const preview=sku.previewClothingSkus('HipHop100',c,'4-elements',[{size:'S',color:'Green'},{size:'M',color:''},{size:'L',color:'Red'}]);
 assert.equal(preview.base,'HH-4ED-T');assert.equal(preview.main,'HH-4ED-T-K');assert.equal(preview.rows[0].sku,'HH-4ED-T-SK-G');assert.equal(preview.rows[2].sku,'HH-4ED-T-LK-R');assert.match(preview.rows[1].error,/garment colour/);assert.equal(preview.result,null);assert.ok(preview.error);
 const ready=sku.previewClothingSkus('HipHop100',c,'4-elements',[{size:'S',color:'Green'},{size:'M',color:'Green'}]);assert.ok(ready.result);assert.deepEqual(ready.rows.map(row=>row.sku),ready.result.variants.map(row=>row.sku));
});
test('copying manual or older HipHop100 products enables current variant generation without mutating the source',()=>{
 const source={...modern('originals'),enabled:false},old=JSON.stringify(source),copy=sku.copiedClothingSkuConfig('HipHop100','originals','T-Shirt',source,true);
 assert.equal(copy.enabled,true);assert.equal(copy.audience,'kids');assert.equal(JSON.stringify(source),old);
 assert.equal(sku.previewClothingSkus('HipHop100',copy,'originals',[{size:'S',color:'White'}]).rows[0].sku,'HH-OR-T-SK-W');
 assert.equal(sku.copiedClothingSkuConfig('HipHop100','originals','T-Shirt',null).enabled,true);
 assert.equal(sku.copiedClothingSkuConfig('Other','originals','T-Shirt',null).enabled,false);
});
test('duplicate rows and colour-code collisions remain save errors while the individual row codes remain visible',()=>{
 const c=modern('originals'),preview=sku.previewClothingSkus('HipHop100',c,'originals',[{size:'S',color:'Red'},{size:'S',color:'Red'}]);
 assert.equal(preview.rows[0].sku,'HH-OR-T-SA-R');assert.equal(preview.rows[1].sku,'HH-OR-T-SA-R');assert.match(preview.error,/same SKU/);assert.equal(preview.result,null);
});
