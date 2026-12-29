/* Vorschau einer Crew-Figur ohne Passwort:
     node werkzeug/crew/bild.mjs <quelle.js> <bild.jpg> [berg|flach]
   Startet die App im Browser (Playwright), baut die Figur und zeichnet sie von allen Seiten, den Kopf von nahem und jedes eigene Emote zu sechs Zeitpunkten.
   Quelle und Bild gehören nicht ins Repo. Fehler der Figur stehen in der Ausgabe */
import{createRequire}from'module';import http from'http';import fs from'fs';import path from'path';import{fileURLToPath}from'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),[quelle,bild,art='berg']=process.argv.slice(2);if(!bild){console.error('Aufruf: node werkzeug/crew/bild.mjs <quelle.js> <bild.jpg> [berg|flach]');process.exit(1)}
const{chromium}=createRequire(import.meta.url)('playwright'),TYPE={'.webp':'image/webp','.html':'text/html','.js':'text/javascript'};
const s=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))});await new Promise(ok=>s.listen(0,ok));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:500,height:400}});
p.on('pageerror',e=>console.log('FEHLER',e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))console.log('FEHLER',m.text())});await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
try{await p.goto(`http://localhost:${s.address().port}/`);await p.waitForFunction(()=>self.__sim?.mannschaft&&!document.getElementById('sGo').disabled,null,{timeout:180000});
const out=await p.evaluate(async([code,art])=>{const T=THREE,f=crew.figur(code,'e');let g=crew.bauer(f,art),q;const t0=performance.now();do q=g.next();while(!q.done);const r=q.value,ms=performance.now()-t0;r.g.visible=true;
 const W=430,H=430,R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H);R.debug.checkShaderErrors=true;R.toneMapping=T.ACESFilmicToneMapping;
 const S=new T.Scene(),C=new T.PerspectiveCamera(30,1,.05,50);S.background=new T.Color(0xcfe3ea);S.add(new T.HemisphereLight(0xffffff,0x8a9a80,2.2));const L=new T.DirectionalLight(0xfff2dd,3);L.position.set(3,5,4);S.add(L);
 {const c=document.createElement('canvas');c.width=64;c.height=32;const x=c.getContext('2d'),l=x.createLinearGradient(0,0,0,32);l.addColorStop(0,'#8fc4ea');l.addColorStop(.5,'#f4f8fa');l.addColorStop(.52,'#7d8a70');l.addColorStop(1,'#5a6450');x.fillStyle=l;x.fillRect(0,0,64,32);const t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;S.environment=new T.PMREMGenerator(R).fromEquirectangular(t).texture}
 S.add(r.g);const k=f.cm/180,rows=[],shot=(a,dist,y,h=y)=>{C.position.set(Math.sin(a)*dist,h,Math.cos(a)*dist);C.lookAt(0,y,0);R.render(S,C);return createImageBitmap(R.domElement)};
 r.step(.1,8,80);rows.push([await shot(.6,4.4,.85*k,1.3),await shot(Math.PI/2,4.4,.85*k),await shot(0,4.4,.85*k),await shot(Math.PI,4.4,.85*k,1.2),await shot(-Math.PI/2,4.4,.85*k),await shot(-2.4,4.4,.85*k,1.6)]);
 const hd=new T.Vector3();r.g.updateMatrixWorld(true);r.g.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones[2].getWorldPosition(hd)});
 const near=async(a,h=.05)=>{C.position.set(hd.x+Math.sin(a)*1.15,hd.y+h,hd.z+Math.cos(a)*1.15);C.lookAt(hd);R.render(S,C);return createImageBitmap(R.domElement)};rows.push([await near(0),await near(.6),await near(1.57),await near(3.14,.3),await near(-1.57),await near(-.6)]);
 const draw=R.info.render.calls,em=[];for(const n of f.emotes){const E=__sim.EMOTES[n],l=[];r.hush();r.emote(n);let t=0;for(let i=0;i<6;i++){const z=E.len*(.08+i*.168);while(t<z){r.step(.05,8,80);t+=.05}l.push(await shot(.75,3.6,1*k,1.4))}while(t<E.len+1){r.step(.05,8,80);t+=.05}em.push(n+(r.busy?' endet nicht!':''));rows.push(l)}
 const c=document.createElement('canvas');c.width=W*6;c.height=H*rows.length;const x=c.getContext('2d');rows.forEach((l,j)=>l.forEach((q,i)=>x.drawImage(q,i*W,j*H)));
 return{url:c.toDataURL('image/jpeg',.88),info:{name:f.name,ms:Math.round(ms),zeichenaufrufe:draw,emotes:em,form:f.form,kg:f.kg,ftp:f.ftp,cda:f.cda}}},[fs.readFileSync(quelle,'utf8'),art]);
fs.writeFileSync(bild,Buffer.from(out.url.split(',')[1],'base64'));console.log(out.info)}catch(e){console.log('FEHLER',e.message);process.exitCode=1}
await b.close();s.close();
