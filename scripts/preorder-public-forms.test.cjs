const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),Module=require('node:module');
const root=path.resolve(__dirname,'..');require(path.join(root,'node_modules/ts-node')).register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node'}});
const load=Module._load;Module._load=function(name,parent,main){if(name==='server-only')return{};if(name==='@/lib/authRateLimit')return{consumeAuthRateLimit:async()=>({allowed:true}),getRequestIp:()=>null};return load.call(this,name,parent,main)};
const {readPublicForm}=require(path.join(root,'lib/publicForms.ts'));
const req=headers=>new Request('http://localhost:4173/api/newsletter',{method:'POST',headers:{'content-type':'application/json',host:'127.0.0.1:4173',origin:'http://127.0.0.1:4173','x-forwarded-proto':'http',...headers},body:JSON.stringify({email:'qa@example.invalid'})});
test('newsletter accepts its browser origin behind the same internal proxy as News',async()=>{assert.equal((await readPublicForm(req({}))).email,'qa@example.invalid')});
test('newsletter rejects foreign and cross-site forms before subscription',async()=>{for(const headers of [{origin:'https://evil.invalid'},{'sec-fetch-site':'cross-site'}])await assert.rejects(readPublicForm(req(headers)),error=>error.status===403)});
