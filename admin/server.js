#!/usr/bin/env node
/* Vocab admin — localhost only, zero dependencies.
   Certificates: verify a code from the app and keep a register in data/certificates.json
   Sets: read-only overview of www/sets (built from content/*.txt by content/build.py)
   Also serves the app at /app/ for local preview (add ?dev=1 to skip the internet lock). */
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'..'),WWW=path.join(ROOT,'www'),DATA=path.join(ROOT,'data'),CERTS=path.join(DATA,'certificates.json');
const PORT=+process.env.PORT||4321;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webmanifest':'application/manifest+json'};
fs.mkdirSync(DATA,{recursive:true});

// must match www/js/app.js
const CERT_KEY='vocab·odilxanivichinkorea·2026',B32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const sig=(id,name,total)=>[...crypto.createHash('sha256').update(`${CERT_KEY}|${id}|${name.trim().toUpperCase()}|${total}`).digest().subarray(0,5)].map(b=>B32[b%32]).join('');
const readCerts=()=>{try{return JSON.parse(fs.readFileSync(CERTS,'utf8'))}catch{return[]}};
function verify({code,name,total}){
  const m=String(code||'').trim().toUpperCase().match(/^VC-([A-Z2-9]{6})-([A-Z2-9]{5})$/);
  if(!m)return{ok:false,why:'Code format is VC-XXXXXX-XXXXX'};
  if(!String(name||'').trim())return{ok:false,why:'Enter the name printed on the certificate'};
  const t=+total||setsTotal();
  return sig(m[1],name,t)===m[2]?{ok:true,code:m[0],name:String(name).trim(),total:t}:{ok:false,why:'Not valid: code, name or word count does not match'};
}
const setsTotal=()=>{try{return JSON.parse(fs.readFileSync(path.join(WWW,'sets','index.json'),'utf8')).total}catch{return 0}};

const send=(res,code,body,type='application/json; charset=utf-8')=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'});res.end(typeof body==='string'?body:JSON.stringify(body))};
const body=req=>new Promise((ok,no)=>{const c=[];req.on('data',d=>c.push(d));req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(c).toString()||'{}'))}catch(e){no(e)}});req.on('error',no)});
function file(res,base,rel){
  const p=path.normalize(path.join(base,rel));
  if(!p.startsWith(base))return send(res,403,{error:'forbidden'});
  fs.stat(p,(e,st)=>{
    if(e)return send(res,404,{error:'not found'});
    if(st.isDirectory())return file(res,base,path.join(rel,'index.html'));
    res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(p).pipe(res);
  });
}
http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x'),P=decodeURIComponent(u.pathname),M=req.method;
  try{
    if(P==='/api/certs'&&M==='GET')return send(res,200,readCerts());
    if(P==='/api/certs/verify'&&M==='POST')return send(res,200,verify(await body(req)));
    if(P==='/api/certs'&&M==='POST'){
      const b=await body(req),v=verify(b);if(!v.ok)return send(res,400,{error:v.why});
      const all=readCerts();if(all.some(c=>c.code===v.code))return send(res,409,{error:'Already registered'});
      all.unshift({code:v.code,name:v.name,total:v.total,contact:String(b.contact||'').slice(0,80),issued:String(b.issued||'').slice(0,10),registered:new Date().toISOString()});
      fs.writeFileSync(CERTS,JSON.stringify(all,null,1)+'\n');return send(res,200,all[0]);
    }
    if(P.startsWith('/api/certs/')&&M==='DELETE'){const code=P.slice(11);fs.writeFileSync(CERTS,JSON.stringify(readCerts().filter(c=>c.code!==code),null,1)+'\n');return send(res,200,{ok:true})}
    if(P==='/api/sets')return file(res,path.join(WWW,'sets'),'index.json');
    if(P==='/app')return res.writeHead(302,{Location:'/app/?dev=1'}).end();
    if(P.startsWith('/app/'))return file(res,WWW,P.slice(5));
    if(P.startsWith('/fonts/'))return file(res,path.join(WWW,'fonts'),P.slice(7));
    if(['/','/admin.js','/admin.css'].includes(P))return file(res,__dirname,P==='/'?'index.html':P);
    return send(res,404,{error:'not found'});
  }catch(e){send(res,400,{error:e.message||String(e)})}
}).listen(PORT,'127.0.0.1',()=>console.log(`\n  Admin  http://localhost:${PORT}\n  App    http://localhost:${PORT}/app/?dev=1\n`));