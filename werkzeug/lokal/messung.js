/* Fahrbenchmark: misst eine durchgehende Fahrt, Bild für Bild. Der lokale Testserver (server.ps1, server.mjs) hängt die Datei vor alle Skripte des Spiels.
   Das Spiel selbst bleibt unverändert, deshalb misst sie jeden Stand gleich, auch ältere.

   Knopf „Fahrbenchmark“ auf der Startseite oder ?fahrt=alle|stelvio,herbst…  &sek=45 je Abschnitt  &stufe=0..4
   F8 schneidet die eigene Fahrt mit (noch einmal F8 beendet), F9 setzt dabei eine Marke „hier hat es gestockt“.

   Nichts wird ausgelassen: Jeder Abschnitt zählt ab dem Ortswechsel, bei Ständen mit Ladeansicht ab deren Ende (die Ladezeit steht dabei). „Ankunft“ sind die ersten 6 s nach dem Wechsel, „Fahrt“ alles danach. Beide stehen getrennt im Bericht. */
(()=>{
{const s=document.currentScript;s.previousElementSibling?.remove();s.remove()} // sonst zählt die Prüfsumme des Stands sie mit
const Q=new URLSearchParams(location.search),AUTO=Q.get('fahrt'),ANKUNFT=6,NS='rennrad-geraet';
/* Eigenes Browserprofil: Beim ersten Start gilt „Sehr hoch“, 4,3 km, 100 %, 60 Bilder/s, wie im PC-Bericht. Danach gilt, was im Spiel eingestellt wird */
try{const st=Q.get('stufe'),v=JSON.parse(localStorage.getItem(NS)||'null');if(!v||st!==null){const d=st===null?4:+st;localStorage.setItem(NS,JSON.stringify({...(v||{v:3,ruhig30:0}),wahl:{takt:1,anzeige:false,...v?.wahl,detail:d,weite:[0,2,3,4,4][d],schaerfe:3}}))}}catch{}
if(AUTO){let z=12345;Math.random=()=>{z=z*16807%2147483647;return z/2147483647}} // gleiche Mitfahrer und Passanten in jedem Lauf
const ABSCHNITTE=[
 {k:'hafen',name:'Hafenstadt',tour:'Stadtrunde',d:30,v:7,watt:200},
 {k:'herbst',name:'Herbstwald',tour:'Hirschrunde',d:3300,v:9,watt:200},
 {k:'stelvio',name:'Stelvio, bergauf',tour:'Stelvio',d:30,v:5,watt:250},
 {k:'abfahrt',name:'Schnelle Abfahrt vom Stelvio',tour:'Stelvio',d:13400,v:12,watt:150},
 {k:'wechsel',name:'Übergang in den Herbstwald',tour:'Hirschrunde',d:2650,v:13,watt:300},
 {k:'gruppe',name:'Gruppenfahrt, 50 Fahrer',tour:'Stadtrunde',d:900,v:9,watt:200,gruppe:50}];

/* ================= Messen ================= */
let M=null,B=null,q=null,R=null,sonne=null; // M: laufende Messung, B: das Bild, das gerade entsteht
const jetzt=()=>performance.now(),raf=self.requestAnimationFrame.bind(self),takte=[];
/* B sammelt alles, was seit dem letzten Bildstart geschah. Jede Zeile: [Zeitpunkt, Abstand, JS gesamt, davon Zeichnen, davon Schatten, GPU, Shader neu, Shader ms, Hochladen KB, Hochladen ms, Strecke, Kamerax, y, z] */
const frisch=()=>({js:0,rend:0,schatt:0,sh:0,shMs:0,kb:0,upMs:0,gemalt:false});B=frisch();
self.requestAnimationFrame=f=>raf(t=>{const a=jetzt();if(takte.length<400)takte.push(t);f(t);B.js+=jetzt()-a;if(B.gemalt){if(M)bildFertig(t);B=frisch()}});
const gpuOffen=[];
const bildFertig=t=>{const c=q.C.position,z=[t,M.z.length?t-M.z.at(-1)[0]:0,B.js,B.rend,B.schatt,null,B.sh,B.shMs,B.kb/1024,B.upMs,q.ride.d,c.x,c.y,c.z];M.z.push(z);if(B.anfrage)gpuOffen.push([B.anfrage,z]);if(q.wechsel?.an)M.frei=t;welt(t)};
const haenge=()=>{const gl=R.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const um=(o,n,f)=>{const alt=o[n];if(typeof alt==='function')o[n]=f(alt)};
 um(R,'render',alt=>function(...a){const t=jetzt(),r=alt.apply(this,a);if(a[0]===q.S){B.rend+=jetzt()-t;B.gemalt=true}return r});
 um(R.shadowMap,'render',alt=>function(...a){const t=jetzt(),r=alt.apply(this,a);B.schatt+=jetzt()-t;return r});
 for(const n of['compileShader','linkProgram','getProgramParameter','getShaderParameter','getProgramInfoLog','getActiveUniform'])um(gl,n,alt=>function(...a){const t=jetzt(),r=alt.apply(gl,a);if(n==='linkProgram')B.sh++;B.shMs+=jetzt()-t;return r});
 const gross=a=>{for(let i=a.length;i--;){const x=a[i];if(ArrayBuffer.isView(x))return typeof a[a.length-1]==='number'&&a.length>=5&&i===a.length-3?a[a.length-1]*x.BYTES_PER_ELEMENT:x.byteLength;if(x&&x.width)return x.width*x.height*4}return 0};
 for(const n of['bufferData','bufferSubData','texImage2D','texSubImage2D','compressedTexSubImage2D','generateMipmap'])um(gl,n,alt=>function(...a){const t=jetzt(),r=alt.apply(gl,a);B.kb+=gross(a);B.upMs+=jetzt()-t;return r});
 /* Zeit der Grafikkarte für jedes Bild. Das Spiel misst sonst nur jedes achte */
 if(ext&&self.leistung?.messen){self.leistung.messen=f=>{if(!M||gpuOffen.length>12)return void f();const z=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,z);try{f()}finally{gl.endQuery(ext.TIME_ELAPSED_EXT)}B.anfrage=z};
  const lies=()=>{while(gpuOffen.length&&gl.getQueryParameter(gpuOffen[0][0],gl.QUERY_RESULT_AVAILABLE)){const[z,r]=gpuOffen.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))r[5]=gl.getQueryParameter(z,gl.QUERY_RESULT)/1e6;gl.deleteQuery(z)}};setInterval(lies,50)}
 q.S.traverse(o=>{if(o.isDirectionalLight&&o.castShadow&&!sonne)sonne=o})};
/* Was in der Welt umspringt. Geprüft wird nach jedem Bild, was direkt in der Szene hängt. Gezählt wird nur, was im Bild liegt und groß genug ist, um aufzufallen:
   mindestens 10 Bildpunkte Halbmesser und weniger als 85 % im Nebel */
let kennt=new Map(),runde=0;
const welt=t=>{const S=q.S,C=q.C,V=C.position,T=self.THREE,F=welt.F??=new T.Frustum(),P=welt.P??=new T.Matrix4(),K=welt.K??=new T.Sphere(),fog=S.fog,hoch=R.domElement.height/(2*Math.tan(C.fov*Math.PI/360));runde++;
 F.setFromProjectionMatrix(P.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse));
 const neu=!kennt.size;for(const o of S.children){if(!o.isMesh||o.geist)continue;if(o.frustumCulled===false){if(o.isInstancedMesh)streu(o,t,F,V,hoch,fog);continue}const g=o.geometry,sicht=o.visible&&(o.layers.mask&1)&&!(o.isInstancedMesh&&!o.count)?1:0;let k=kennt.get(o);
  const fest=o.visible?1:0;if(k&&k.sicht===sicht&&k.g===g&&k.ix===g.index){k.r=runde;continue}
  const da=!!k,warFest=k?.fest,warIx=k?.ix,warG=k?.g,warSicht=k?.sicht;if(!k)kennt.set(o,k={});k.sicht=sicht;k.g=g;k.ix=g.index;k.fest=fest;k.r=runde;if(neu||!M)continue;
  const art=sicht&&!warSicht?(da&&warFest&&fest?'verdeckt':da?'erscheint':'gebaut'):!sicht&&warSicht?(fest?'verdeckt':'verschwindet'):sicht?'stufe':0;if(!art)continue;
  const s=o.isInstancedMesh?o.boundingSphere:g.boundingSphere;if(!s)continue;const weich=art!=='verdeckt'&&(q.sanft?.blende(o)!==undefined||o.material?.userData?.weich||o.userData.weich);K.copy(s).applyMatrix4(o.matrixWorld);if(!F.intersectsSphere(K))continue;
  const d=Math.max(0,K.center.distanceTo(V)-K.radius),mitte=Math.max(1,d);g.boundingSphere||g.computeBoundingSphere();const einzel=o.isInstancedMesh?Math.min(K.radius,g.boundingSphere.radius):K.radius,px=einzel/mitte*hoch,nebel=fog?.far?Math.min(1,Math.max(0,(d-fog.near)/(fog.far-fog.near))):0;if(px<10||nebel>.85)continue;
  self.__sprung?.(o,(weich?'WEICH ':'')+art,d,px);M.w.push([t,weich?'weich':art,Math.round(d),Math.round(px),(o.material?.userData?.boden?'Boden':o.isInstancedMesh?'Instanzen':'Form')+' '+Math.round((g.index?g.index.count:g.attributes.position?.count||0)/3)+' Dreiecke'])}
 if(runde%120===0)for(const[o,k]of kennt)if(k.r<runde-60)kennt.delete(o);
 const sr=sonne?.shadow.camera.right|0;if(M.sr!==undefined&&M.sr!==sr)M.w.push([t,'schatten',sr,0,'Reichweite '+M.sr+' auf '+sr+' m']);M.sr=sr;
 if(t-M.mT>1000){M.mT=t;const i=R.info.memory;M.m.push([t,Math.round((performance.memory?.usedJSHeapSize||0)/1e6),i.geometries,i.textures,R.info.programs?.length||0,q.jobs])}};
/* Streuware wie Leitplanken, Felsen und Bäume liegt in Sammelnetzen, die immer „da“ sind. Was darin plötzlich fehlt oder dazukommt, sah die Messung früher nicht.
   Nach jeder neuen Verteilung (Gras ausgenommen, das sind zu viele) zählt jedes Stück, das im Bild liegt, vorher keinen Platz hatte und beim Erscheinen schon größer als ein Bildpunkt ist. weit (siehe project_vertex im Spiel) sagt, wie weit es an seiner Sichtweite schon herangewachsen ist */
const STREU=new WeakMap(),streu=(o,t,F,V,hoch,fog)=>{const a=o.instanceMatrix,w=STREU.get(o),n=o.visible?o.count:0;if(w&&w.v===a.version&&w.n===n)return;if(a.array.length<160||n>5000||o.material?.transparent||o.material?.customProgramCacheKey?.().startsWith('naht')||o.geometry.boundingSphere===null&&!o.geometry.attributes.position)return;
 const s=new Set(),A=a.array,W=o.geometry.attributes.weit,g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const r0=Math.max(.05,g.boundingSphere.radius),P=streu.P??=new self.THREE.Sphere(),glatt=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};let da=0,nah=1e9,gr=0;
 for(let i=0;i<n;i++){const k=i*16,x=A[k+12],z=A[k+14],id=Math.round(x*4)*1e6+Math.round(z*4);s.add(id);if(!w||!M||w.s.has(id)||w.n<8)continue;const d=Math.hypot(x-V.x,A[k+13]-V.y,z-V.z);if(d<12)continue;
  const sk=Math.hypot(A[k+4],A[k+5],A[k+6]),e=W?W.array[W.meshPerAttribute>1?0:i]:0,da_=Math.hypot(x-V.x,z-V.z),f=e<-2?1-glatt(-e*.5,-e-12,da_):e>2?1-glatt(e*.74-9,e-12,da_):1;if(fog?.far&&(d-fog.near)/(fog.far-fog.near)>.85)continue;
  if(streu.L.some(q=>q!==w&&(q.s.has(id)||q.vor?.has(id))))continue; // nur die Detailstufe gewechselt
  const hoehe=(streu.H.get(g)??(()=>{g.computeBoundingBox();const b=g.boundingBox,v=Math.min(b.max.y-b.min.y,Math.hypot(b.max.x-b.min.x,b.max.z-b.min.z));streu.H.set(g,v);return v})())*sk*f/d*hoch;if(hoehe<1)continue;P.center.set(x,A[k+13],z);P.radius=r0*sk;if(!F.intersectsSphere(P))continue;da++;nah=Math.min(nah,d);gr=Math.max(gr,hoehe)}
 const q=w||{};q.vor=q.s;q.v=a.version;q.n=n;q.s=s;if(!w){STREU.set(o,q);streu.L.push(q)}if(da&&M)M.w.push([t,'streu',Math.round(nah),Math.round(gr*10)/10,da+' Stück '+(o.name||'')+Math.round((g.index?g.index.count:0)/3)+' Dreiecke',da])};streu.H=new WeakMap();streu.L=[];
const beginne=()=>{kennt=new Map();M={spaet:q.sanft?.stand.spaet||0,z:[],w:[],m:[],marken:[],mT:0,lang:[]};B=frisch()};
try{new PerformanceObserver(l=>{if(M)for(const e of l.getEntries())M.lang.push([e.startTime,e.duration])}).observe({type:'longtask'})}catch{}

self.__messM=()=>M?.z;
/* ================= Auswerten ================= */
/* Alle Kennzahlen kommen aus denselben Bildern. 1-%-Low und 0,1-%-Low: Bildrate aus dem Mittel der langsamsten 1 % und 0,1 % (mindestens ein Bild) */
const r1=v=>Math.round(v*10)/10,anteil=(l,p)=>l.length?l[Math.min(l.length-1,Math.ceil(l.length*p)-1)]:0,auf=l=>[...l].sort((a,b)=>a-b);
const zahlen=(z,hz)=>{const d=auf(z.map(x=>x[1]).filter(x=>x>0)),n=d.length;if(!n)return null;const s=d.reduce((a,b)=>a+b,0),low=p=>{const k=Math.max(1,Math.ceil(n*p)),l=d.slice(-k);return r1(1000*k/l.reduce((a,b)=>a+b,0))},sp=(i,f=x=>x!==null)=>{const l=auf(z.map(x=>x[i]).filter(f));return{median:r1(anteil(l,.5)),p95:r1(anteil(l,.95)),max:r1(l.at(-1)||0)}};
 /* Gleichmaß: Weg der Kamera je Bild geteilt durch die Zeit. Springt dieses Tempo von Bild zu Bild, wirkt die Bewegung ruckelig, auch wenn die Bildrate stimmt */
 const v=[];for(let i=1;i<z.length;i++){const w=Math.hypot(z[i][11]-z[i-1][11],z[i][12]-z[i-1][12],z[i][13]-z[i-1][13]);v.push(w/(z[i][1]/1000||1))}const u=[];for(let i=1;i<v.length;i++)if(v[i-1]>1)u.push(Math.abs(v[i]-v[i-1])/v[i-1]*100);
 const takt=1000/hz,soll=Math.max(takt,1000/(self.leistung?.jetzt?.fps||60)),un=z.filter(x=>x[1]>0&&Math.abs(x[1]-soll)>takt*.5).length;
 return{bilder:n,sekunden:r1(s/1000),fps:r1(1000*n/s),low1:low(.01),low01:low(.001),p50:r1(anteil(d,.5)),p95:r1(anteil(d,.95)),p99:r1(anteil(d,.99)),p999:r1(anteil(d,.999)),max:r1(d.at(-1)),
  ueber25:d.filter(x=>x>25).length,ueber33:d.filter(x=>x>34).length,ueber50:d.filter(x=>x>50).length,ueber100:d.filter(x=>x>100).length,ungleich:r1(un/n*100),js:sp(2),tick:(()=>{const l=auf(z.map(x=>x[2]-x[3]));return{median:r1(anteil(l,.5)),p95:r1(anteil(l,.95)),max:r1(l.at(-1)||0)}})(),zeichnen:sp(3),schatten:sp(4),gpu:sp(5),shader:z.reduce((a,x)=>a+x[6],0),shaderMs:r1(z.reduce((a,x)=>a+x[7],0)),hochKB:Math.round(z.reduce((a,x)=>a+x[8],0)),hochMs:r1(z.reduce((a,x)=>a+x[9],0)),
  tempoSprung:{p95:r1(anteil(auf(u),.95)),p99:r1(anteil(auf(u),.99))}}};
/* Woran ein langer Abstand ab lag: am Bild davor, x. Der größte Anteil, der sich messen lässt. „außerhalb“: Das Spiel war schnell fertig, das Bild kam trotzdem spät (Browser, Grafiktreiber, Bildschirm, Speicherbereinigung) */
const grund=(x,ab)=>{const t=x[2]-x[3],s=x[7],h=x[9],z=x[3]-s-h;const l=[['Welt und Simulation',t],['Shader übersetzen',s],['Daten hochladen',h],['Zeichenbefehle',z],['Grafikkarte',x[5]||0]].sort((a,b)=>b[1]-a[1])[0];return l[1]<ab*.35?'außerhalb des Spiels':l[0]};
const werte=(M,a,hz)=>{const lade=M.frei?Math.round(q.wechsel.letzter?.ms||0):0;if(M.frei)M.z=M.z.filter(x=>x[0]>M.frei);const t0=M.z[0]?.[0]||0,an=M.z.filter(x=>x[0]-t0<ANKUNFT*1000),fa=M.z.filter(x=>x[0]-t0>=ANKUNFT*1000),von=fa[0]?.[0]??1/0,w=M.w.filter(x=>x[0]>=von),zs={};for(const x of w){const k=x[1];(zs[k]??=[]).push(x[2])}if(q.sanft&&q.sanft.stand.spaet>M.spaet)zs.spaet=Array(q.sanft.stand.spaet-M.spaet).fill(0);const hart=w.filter(x=>['erscheint','verschwindet','gebaut','stufe'].includes(x[1]));
 const ruck=M.z.map((x,i)=>[i?M.z[i-1]:x,x[0],x[1],x[10]]).map(([x,t,ab,m])=>({s:r1((t-t0)/1000),ms:r1(ab),grund:grund(x,ab),tick:r1(x[2]-x[3]),shader:r1(x[7]),hoch:r1(x[9]),gpu:x[5]===null?null:r1(x[5]),m:Math.round(m)})).filter(x=>x.ms>25);
 const gr={};for(const x of ruck)if(x.s>=ANKUNFT)gr[x.grund]=(gr[x.grund]||0)+1;
 return{...a,lade,ladePhasen:lade?q.wechsel.letzter.phasen:undefined,hart:{zahl:hart.length,unter150:hart.filter(x=>x[2]<150).length,naechster:hart.length?Math.min(...hart.map(x=>x[2])):null},streu:(l=>({stueck:l.reduce((a,x)=>a+x[5],0),male:l.length,naechstes:l.length?Math.min(...l.map(x=>x[2])):null,groesstes:l.length?Math.max(...l.map(x=>x[3])):0}))(w.filter(x=>x[1]==='streu')),ankunft:zahlen(an,hz),fahrt:zahlen(fa,hz),gruende:gr,welt:Object.fromEntries(Object.entries(zs).map(([k,l])=>[k,{zahl:l.length,naechstes:Math.min(...l),median:anteil(auf(l),.5)}])),weltBeispiele:w.filter(x=>x[1]!=='verdeckt').sort((a,b)=>b[3]-a[3]).slice(0,12).map(x=>x.slice(1)),speicher:M.m.map(x=>[r1((x[0]-t0)/1000),...x.slice(1)]),ruckler:ruck.slice(0,80),marken:M.marken.map(t=>r1((t-t0)/1000)),meter:M.z.length?Math.round(M.z.at(-1)[10]-M.z[0][10]):0}};
const rohdaten=M=>{const t0=M.z[0]?.[0]||0;return M.z.map(x=>[r1(x[0]-t0),r1(x[1]),r1(x[2]),r1(x[3]),r1(x[4]),x[5]===null?-1:r1(x[5]),x[6],r1(x[7]),Math.round(x[8]),r1(x[10])])};
const hertz=()=>{const l=auf(takte.slice(1).map((t,i)=>t-takte[i]).filter(x=>x>1));return l.length<20?60:Math.round(1000/anteil(l,.25))};
const k=v=>String(v).replace('.',',');
const text=e=>{const z=[`Fahrbenchmark Inselrunde: ${e.version}`,`Stand: ${e.stand}`,`Gerät: ${e.karte}`,`Browser: ${e.browser}`,`Fenster ${e.fenster}, gezeichnet ${e.gezeichnet}, Bildschirm ${e.schirm}, rund ${e.hz} Hz`,`Einstellung: ${e.einstellung}`];
 for(const a of e.abschnitte){const f=a.fahrt;z.push('',`== ${a.name} (${a.meter} m)`);if(a.lade)z.push(`Ladeansicht: ${k(r1(a.lade/1000))} s, gemessen wird ab ihrem Ende`);for(const[n,x]of[['Ankunft',a.ankunft],['Fahrt',f]])if(x)z.push(`${n}: ${k(x.fps)} Bilder/s über ${k(x.sekunden)} s, 1-%-Low ${k(x.low1)}, 0,1-%-Low ${k(x.low01)}, P50 ${k(x.p50)} ms, P95 ${k(x.p95)}, P99 ${k(x.p99)}, P99,9 ${k(x.p999)}, längstes ${k(x.max)} ms`,
   `  über 25/33/50/100 ms: ${x.ueber25}/${x.ueber33}/${x.ueber50}/${x.ueber100}, ungleichmäßig ${k(x.ungleich)} %, Tempo springt P99 um ${k(x.tempoSprung.p99)} %`,`  CPU Welt ${k(x.tick.median)}/${k(x.tick.max)} ms, Zeichnen ${k(x.zeichnen.median)}/${k(x.zeichnen.max)} ms, Schatten ${k(x.schatten.median)} ms, GPU ${x.gpu.max?k(x.gpu.median)+'/'+k(x.gpu.max)+' ms':'nicht messbar'} (Median/Höchstwert), ${x.shader} neue Shader in ${k(x.shaderMs)} ms, ${k(r1(x.hochKB/1024))} MB hochgeladen in ${k(x.hochMs)} ms`);if(a.last)z.push(`Grafikkarte ausgelastet: ${k(a.last.bild)} ms je Bild (${a.last.n} gleiche Bilder ohne Pause am Ende der Strecke, davon ${k(a.last.cpu)} ms Zeichenbefehle)`);
  const g=Object.entries(a.gruende);if(g.length)z.push('  lange Bilder wegen: '+g.map(([n,c])=>n+' '+c).join(', '));const N={erscheint:'plötzlich da',verschwindet:'plötzlich weg',gebaut:'erst jetzt gebaut',stufe:'Detailstufe gewechselt',schatten:'Schattenreichweite gewechselt',weich:'weich überblendet',spaet:'zu spät fertig und darum gesprungen'};
  const w=Object.entries(a.welt).filter(([n])=>N[n]);if(a.hart)z.push(`  harte Sprünge: ${a.hart.zahl}, davon näher als 150 m: ${a.hart.unter150}${a.hart.zahl?`, nächster ${a.hart.naechster} m`:''}`);if(a.streu)z.push(`  Streuware (Planken, Felsen, Masten): ${a.streu.stueck} Stück sprangen ins Bild${a.streu.stueck?`, nächstes ${a.streu.naechstes} m, größtes ${k(a.streu.groesstes)} Bildpunkte`:''}`);if(w.length)z.push('  im Bild: '+w.map(([n,c])=>`${N[n]} ${c.zahl}× (am nächsten ${c.naechstes} m)`).join(', '));const s=a.speicher;if(s.length)z.push(`  JS-Speicher ${s[0][1]} auf ${s.at(-1)[1]} MB, Spitze ${Math.max(...s.map(x=>x[1]))}, tiefster Stand ${Math.min(...s.map(x=>x[1]))} (gleich nach dem Aufräumen, nur der zählt für den Vergleich), Geometrien ${s.at(-1)[2]}, Texturen ${s.at(-1)[3]}, Programme ${s.at(-1)[4]}`)}
 z.push('','Hinweis zur GPU-Zeit: Der Messwert je Bild enthält auch das Warten auf den Bildschirm und springt darum in ganzen Takten (bei 180 Hz in 5,5 ms). Was die Karte wirklich braucht, steht unter „ausgelastet“.');
 return z.join('\n')};

/* ================= Fahren ================= */
const warte=ms=>new Promise(ok=>setTimeout(ok,ms));
const springe=a=>{const t=q.TOURS.find(t=>t.name===a.tour);if(!t)throw Error('Strecke fehlt: '+a.tour);Object.assign(q.cfg,{watt:a.watt,events:false,powerups:false,sprints:false,zeit:'tag',wetter:'heiter',gruppeN:a.gruppe||0});self.skyChanged?.();q.cfg.tour=t.id;q.isle.use(t.id);
 if(document.body.classList.contains('lobby'))document.getElementById('sGo').click();q.ride.d=a.d;q.ride.v=a.v;q.pack?.waehle(a.gruppe?'abend':'',true);q.gather()};
const kopf=()=>{const g=R.domElement;return{zeit:new Date().toISOString(),version:self.MESS_STAND||document.title,stand:self.STAND?`${STAND.name}, Commit ${STAND.commit}, Prüfsumme ${STAND.pruef}`:'ohne Kennung',karte:self.leistung?.geraet?.karte||'unbekannt',browser:navigator.userAgent.replace(/^Mozilla\/5.0 /,''),fenster:innerWidth+'×'+innerHeight,gezeichnet:g.width+'×'+g.height,schirm:screen.width+'×'+screen.height+' bei '+devicePixelRatio,hz:hertz(),einstellung:JSON.stringify(self.leistung?.jetzt||{})}};
const sende=async(e,roh)=>{try{await fetch('/__mess/ergebnis',{method:'POST',headers:{'content-type':'text/plain'},body:text(e)+'\n=====DATEN=====\n'+JSON.stringify({ergebnis:e,roh})});return true}catch{return false}};
let tafel=null;const zeige=(t,knoepfe=[])=>{tafel?.remove();tafel=document.createElement('div');tafel.style.cssText='position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:99999;background:#102a35;color:#fff;font:500 16px/1.4 system-ui;padding:12px 16px;border-radius:12px;max-width:min(900px,94vw);max-height:80vh;overflow:auto;white-space:pre-wrap';tafel.textContent=t;for(const[n,f]of knoepfe){const b=document.createElement('button');b.textContent=n;b.style.cssText='margin:10px 8px 0 0;padding:8px 14px;border-radius:8px;border:0;font:600 15px system-ui;cursor:pointer;background:#fff;color:#102a35;display:inline-block;width:auto';b.onclick=f;tafel.append(b)}document.body.append(tafel);return tafel};
const fertig=async(e,roh)=>{try{const v=await self.leistung?.kennung?.();if(v)e.stand=typeof v==='string'?v:JSON.stringify(v)}catch{}self.__fahrt={e,roh,text:text(e)};const ok=await sende(e,roh);zeige((ok?'Fertig. Das Ergebnis liegt im Ordner „ergebnisse“.':'Fertig. Speichern ging nicht, bitte kopieren.')+'\n\n'+text(e),[['Ergebnis kopieren',()=>navigator.clipboard.writeText(text(e))],['Schließen',()=>tafel.remove()]])};
/* Anzeige während der Messung. Eigene Ebene mit fester Größe: Die Schrift ändert sich einmal je Sekunde, den Balken schiebt der Browser ohne Skript. Das Bild des Spiels wird dafür nie neu gemalt */
const WEG=8; // Sekunden je Ortswechsel, geschätzt
const anzeige=(n,sek)=>{const je=sek+ANKUNFT+WEG,k=document.createElement('div'),z=document.createElement('div'),b=document.createElement('div'),f=document.createElement('div');k.id='messAnzeige';
 k.style.cssText='position:fixed;left:50%;top:10px;width:min(560px,92vw);height:54px;margin-left:calc(min(560px,92vw)/-2);z-index:99999;background:#102a35;color:#fff;border-radius:12px;contain:strict;will-change:transform;pointer-events:none;box-sizing:border-box;padding:8px 16px;font:600 16px/22px system-ui;text-align:center;white-space:nowrap';
 b.style.cssText='height:8px;margin-top:6px;border-radius:4px;background:#ffffff2e;overflow:hidden';f.style.cssText='height:100%;background:#ff5a3c;transform-origin:0 0;transform:scaleX(0);will-change:transform';b.append(f);k.append(z,b);document.body.append(k);
 let i=0,name='',t0=0,alt='';const male=()=>{const s=Math.max(0,(n-i)*je-Math.min(je-1,(jetzt()-t0)/1000)),r=Math.ceil(s/5)*5,t=`Schritt ${i+1} von ${n}: ${name}, noch etwa ${r/60|0}:${String(r%60).padStart(2,'0')} min`;if(t!==alt)z.textContent=alt=t},u=setInterval(male,1000);
 return{schritt(j,w){i=j;name=w;t0=jetzt();male();f.style.transition='none';f.style.transform=`scaleX(${j/n})`;f.getBoundingClientRect();f.style.transition=`transform ${je}s linear`;f.style.transform=`scaleX(${(j+1)/n})`},weg(){clearInterval(u);k.remove()}}};
/* Was ein Bild die Grafikkarte wirklich kostet: dasselbe Bild oft hintereinander, ohne auf den Bildschirm zu warten, am Ende ein Bildpunkt zurückgelesen. Erst danach ist die Karte sicher fertig */
const auslasten=async()=>{const gl=R.getContext(),n=40,px=new Uint8Array(4),fertig_=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);try{R.render(q.S,q.C);fertig_();const t=jetzt();for(let i=0;i<n;i++)R.render(q.S,q.C);const c=jetzt();fertig_();return{n,bild:r1((jetzt()-t)/n),cpu:r1((c-t)/n)}}catch{return null}};
const laeuft=async(wahl,sek)=>{const L=ABSCHNITTE.filter(a=>wahl==='alle'||wahl.split(',').includes(a.k)),aus=[],roh={},tafel_=anzeige(L.length,sek);
 for(const[i,a]of L.entries()){springe(a);beginne();const ende=()=>!q.wechsel?.an&&M.z.length>1&&M.z.at(-1)[0]-(M.frei||M.z[0][0])>(sek+ANKUNFT)*1000;tafel_.schritt(i,a.name);
  while(!ende()){await warte(50);if(document.hidden){M=null;tafel_.weg();zeige('Abgebrochen: Das Fenster war verdeckt. Bitte neu laden und im Vordergrund lassen.');return}}
  const m=M;M=null;await warte(150);aus.push({...werte(m,{k:a.k,name:a.name},hertz()),last:await auslasten()});roh[a.k]=rohdaten(m)}
 tafel_.weg();await fertig({...kopf(),art:'Fahrbenchmark',sekunden:sek,abschnitte:aus},roh)};
const schnitt=async()=>{if(!M){beginne();zeige('Die Aufnahme läuft. F9: hier hat es gestockt. F8: fertig.');setTimeout(()=>tafel?.remove(),3000);return}const m=M;M=null;await warte(150);await fertig({...kopf(),art:'eigene Fahrt',abschnitte:[werte(m,{k:'eigen',name:'Eigene Fahrt'},hertz())]},{eigen:rohdaten(m)})};
addEventListener('keydown',e=>{if(!R)return;if(e.key==='F8'){e.preventDefault();schnitt()}if(e.key==='F9'&&M){e.preventDefault();M.marken.push(jetzt())}},true);
const bereit=setInterval(()=>{if(!self.__sim||document.getElementById('sGo')?.disabled||document.body.classList.contains('laedt'))return;clearInterval(bereit);q=self.__sim;R=q.R;haenge();const sek=+Q.get('sek')||45;
 if(AUTO)return setTimeout(()=>laeuft(AUTO,sek),1500);
 const b=document.createElement('button');b.type='button';b.textContent='Fahrbenchmark (rund 5 Minuten)';b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:14px;z-index:9999;width:auto;padding:10px 16px;border-radius:10px;border:0;font:600 16px system-ui;background:#102a35;color:#fff;cursor:pointer';b.onclick=()=>{location.search='?fahrt=alle'};document.body.append(b);setInterval(()=>{b.hidden=!document.body.classList.contains('lobby')},500)},300);
})();
