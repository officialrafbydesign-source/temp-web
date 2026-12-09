const test=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module'),path=require('node:path'),ts=require('typescript'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);
let calls=[],donors=[];
const originalLoad=Module._load;
Module._load=function(name,parent,isMain){
 if(name==='server-only')return {};
 if(name==='@/lib/prisma')return {prisma:{song:{findMany:async q=>{calls.push(q);return donors}}}};
 if(name.startsWith('@/lib/'))return originalLoad.call(this,path.join(root,'lib',name.slice(6)+'.ts'),parent,isMain);
 return originalLoad.call(this,name,parent,isMain);
};
const {recordingMediaUrls,recordingMediaFamily}=require('../lib/musicPresentation.ts');
const {withSharedMusicMedia}=require('../lib/musicMediaServer.ts');
const promo='https://public.invalid/shared.mp4',video='https://youtu.be/SrmvoMAKwH4';
test.beforeEach(()=>{calls=[];donors=[]});
test('Fortress, Grind and Come Up variations inherit both media URLs without changing track identity or stored fields',()=>{
 for(const title of ['Fortress Of Solitude','Grind','Come Up']){
  const main={id:'main',title,promoVideoUrl:promo,musicVideoUrl:video},edit={id:'edit',title:title+' Edit',promoVideoUrl:null,musicVideoUrl:null,price:.99};
  assert.deepEqual(recordingMediaUrls(edit,[main,edit],'Trexx'),{promoVideoUrl:promo,musicVideoUrl:video});assert.equal(edit.musicVideoUrl,null);assert.equal(edit.id,'edit');assert.equal(edit.price,.99);
 }
});
test('Trexx Journey and Journey Remix are an explicit two-way media exception, including variations',()=>{
 const main={id:'remix',title:'Journey (Remix)',promoVideoUrl:promo,musicVideoUrl:video};
 for(const title of ['Journey','Journey Edit','Journey Remix','Journey (Remix) Instrumental','Journey Remix Extended'])assert.deepEqual(recordingMediaUrls({title},[main],'Trexx'),{promoVideoUrl:promo,musicVideoUrl:video});
 assert.deepEqual(recordingMediaUrls({title:'Journey Remix Edit'},[{title:'Journey',promoVideoUrl:promo,musicVideoUrl:video}],'Trexx'),{promoVideoUrl:promo,musicVideoUrl:video});
 assert.equal(recordingMediaFamily('Journey Remix','Other artist'),'journey remix');
 assert.equal(recordingMediaUrls({title:'Journey'},[main],'Other artist').musicVideoUrl,null);
});
test('different track names and unrelated remixes do not inherit; explicit per-recording overrides win separately',()=>{
 const main={title:'Grind',promoVideoUrl:promo,musicVideoUrl:video};
 for(const title of ['Grinder','Grind Remix','Come Up','Journey Home'])assert.equal(recordingMediaUrls({title},[main],'Trexx').musicVideoUrl,null);
 const own='https://youtu.be/ugJoENVNJcE';assert.deepEqual(recordingMediaUrls({title:'Grind Edit',musicVideoUrl:own},[main],'Trexx'),{musicVideoUrl:own,promoVideoUrl:promo});
 assert.equal(recordingMediaUrls({title:'Grind Edit'},[{title:'Grind',musicVideoUrl:'private/paid.wav'}],'Trexx').musicVideoUrl,null);
});
test('cross-release lookup selects only public media for the same artist and leaves products/recordings distinct',async()=>{
 donors=[{id:'elsewhere',title:'Fortress Of Solitude',promoVideoUrl:promo,musicVideoUrl:video}];const edit={id:'edit',title:'Fortress Of Solitude Edit',price:.99};
 const result=await withSharedMusicMedia([edit],{id:'trexx-id',name:'Trexx'});
 assert.equal(result[0].id,'edit');assert.equal(result[0].price,.99);assert.equal(result[0].musicVideoUrl,video);assert.equal(result[0].promoVideoUrl,promo);assert.equal(edit.musicVideoUrl,undefined);
 assert.equal(calls[0].where.artistId,'trexx-id');assert.deepEqual(calls[0].where.release.product.is,{isPublished:true,deletedAt:null});assert.ok(!JSON.stringify(calls[0].select).includes('fileUrl'));assert.ok(!JSON.stringify(calls[0].select).includes('downloadFiles'));assert.equal(calls[0].take,500);
});
test('local main recording takes priority over other-release media; fully resolved releases need no lookup',async()=>{
 const main={id:'main',title:'Grind',promoVideoUrl:promo,musicVideoUrl:video},edit={id:'edit',title:'Grind Edit'};const result=await withSharedMusicMedia([main,edit],{id:'trexx-id',name:'Trexx'});assert.equal(result[1].musicVideoUrl,video);assert.equal(calls.length,0);
});
test('cross-release Journey exception works without rewriting any saved admin URLs',async()=>{
 donors=[{id:'remix',title:'Journey Remix',promoVideoUrl:promo,musicVideoUrl:video}];const original={id:'original',title:'Journey',promoVideoUrl:null,musicVideoUrl:null};const result=await withSharedMusicMedia([original],{id:'trexx-id',name:'Trexx'});assert.equal(result[0].musicVideoUrl,video);assert.equal(original.musicVideoUrl,null);assert.equal(calls[0].where.AND[0].OR[0].title.startsWith,'journey');
});
test('another artist in the same project cannot supply or inherit the selected artist media',async()=>{
 const result=await withSharedMusicMedia([{id:'main',title:'Grind',artistId:'other',promoVideoUrl:promo,musicVideoUrl:video},{id:'edit',title:'Grind Edit',artistId:'trexx-id'}],{id:'trexx-id',name:'Trexx'});assert.equal(result[1].musicVideoUrl,null);assert.equal(result[0].musicVideoUrl,video);assert.equal(calls[0].where.artistId,'trexx-id');assert.equal(recordingMediaUrls({id:'edit',title:'Grind Edit',artistId:'trexx-id'},[{title:'Grind',artistId:'other',musicVideoUrl:video}],'Trexx').musicVideoUrl,null);
});
