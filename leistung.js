/* Leistung: erkennt das Gerät, wählt Detailtiefe, Sichtweite, Auflösung und Bildrate und regelt beim Fahren nach.
   Alles gilt für dieses Gerät und liegt deshalb unter eigenen Schlüsseln, nicht im Account oder in der Sicherung.
   Was jemand selbst einstellt, bleibt so. Nur was auf „Automatisch“ steht, wird geregelt.
   index.html fragt leistung.jetzt nach den gültigen Werten und bekommt über leistung.neu Bescheid, wenn sie sich ändern. */
/* Instanzpuffer b nur so weit hochladen, wie er sich geändert hat: Einträge von bis n. Was vom letzten Mal noch aussteht, weil solange nicht gezeichnet wurde, geht mit */
self.teilweise=(b,n,von=0)=>{const u=b.updateRanges[0],z=b.itemSize,a=Math.min(von*z,u?.start??1/0),e=Math.min(b.array.length,Math.max(n*z,u?u.start+u.count:0));if(e<=a)return;b.clearUpdateRanges();b.addUpdateRange(a,e-a);b.needsUpdate=true};
self.leistung=(()=>{
const KEY='rennrad-geraet',MARKE='rennrad-lauf',clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),coarse=matchMedia('(pointer:coarse)').matches;
const lies=(s,k)=>{try{return JSON.parse(s.getItem(k))}catch{return null}},leg=(s,k,v)=>{try{s.setItem(k,JSON.stringify(v))}catch{}};
const lager=n=>{try{return self[n]}catch{return null}},LANG=lager('localStorage'),KURZ=lager('sessionStorage'); // schon der Zugriff wirft, wenn der Browser das Speichern verbietet

/* ================= Stufen ================= */
const DETAIL=['Minimal','Niedrig','Mittel','Hoch','Sehr hoch'],WEITE=[['Sehr nah',900],['Nah',1500],['Mittel',2300],['Weit',3200],['Sehr weit',4300]],
 SCHARF=[['Sehr niedrig',.5],['Niedrig',.7],['Mittel',.85],['Hoch',1],['Sehr hoch',1.25],['Voll',2]],TAKT=[['30',30],['60',60],['90',90],['Bildschirm',240],['120',120]],TAKTE=[0,1,2,4,3]; // gespeichert ist der Platz in der Liste, deshalb kommt Neues ans Ende. TAKTE: Reihenfolge in den Einstellungen
/* Jedes wievielte Bild des Bildschirms wird gezeichnet? Der Bildtakt ist immer ein ganzer Teil des Bildschirmtakts, sonst ruckelt es. Bis 60 darf es etwas schneller sein als gewünscht (75 statt 37,5).
   Darüber gilt, was im Verhältnis näher liegt: 120 sind auf 180 Hz also 90 und nicht 180, auf 144 Hz 144. 240 steht für alles, was der Bildschirm hergibt */
const teiler=(hz,soll)=>{if(!hz)return 0;const n=Math.max(1,Math.floor(hz/soll+.2));return soll>60&&soll<240&&hz/n>soll*1.05&&hz/n/soll>soll/(hz/(n+1))?n+1:n};let hz=0;
/* Die Leiter der Automatik von der sparsamsten zur schönsten Stufe: [Detailtiefe, Sichtweite, Auflösung]. Stufe 8 entspricht dem früheren „Ausgewogen“.
   In der Mitte steigt die Sichtweite zuletzt, denn dort fahren Laptops ohne eigene Grafikkarte */
const LEITER=[[0,0,0],[0,0,1],[0,1,1],[1,1,1],[1,1,2],[1,2,2],[2,2,2],[2,3,3],[3,4,4],[4,4,4]],TOP=LEITER.length-1;

/* ================= Gerät ================= */
/* Punkte auf der Leiter je Grafikkarte. Der erste Treffer zählt, Unbekanntes bekommt einen mittleren Wert und wird beim Fahren eingependelt.
   Schwache Karten starten lieber zu tief: Nach oben tastet sich die Automatik unbemerkt, nach unten ruckelt es vorher */
const KARTEN=[[/swiftshader|llvmpipe|softpipe|basic render|software/i,1],
 [/(rtx|gtx (9|1\d)|quadro (rtx|p)|radeon (rx|pro)|arc\W|geforce (9|1\d)\d\d)/i,9],[/apple m\d/i,9],[/iris\W*(\(\w+\)\W*)?(xe|plus)|radeon.*(vega|[67]\d0m|graphics)/i,5],[/(gt|gts|mx|gtx)\W*\d+/i,6],
 [/uhd|iris|hd graphics [56]\d\d/i,4],[/hd graphics|intel/i,2],
 [/adreno\D*([78]\d\d)/i,6],[/adreno\D*6[3-9]\d/i,5],[/adreno\D*6\d\d/i,3],[/adreno\D*5[3-9]\d/i,2],[/adreno/i,1],[/immortalis|mali-g(7[7-9]|[67]1\d)/i,6],[/mali-g(7\d|68)/i,4],[/mali-g/i,2],[/mali|powervr|videocore|vivante|tegra/i,1],[/xclipse/i,5]];
const geraet={karte:'',kerne:navigator.hardwareConcurrency||0,speicher:navigator.deviceMemory||0,handy:coarse&&Math.min(screen.width,screen.height)<600,tablet:coarse&&Math.min(screen.width,screen.height)>=600,software:false};
const schaetze=()=>{const k=geraet.karte;let q=KARTEN.find(([r])=>r.test(k))?.[1]??(/apple/i.test(k)?coarse?6:8:coarse?3:5);geraet.software=q===1&&KARTEN[0][0].test(k);
 if(geraet.speicher&&geraet.speicher<=2)q-=2;else if(geraet.speicher&&geraet.speicher<4)q-=1; // Browser melden höchstens 8 GB
 if(geraet.kerne&&geraet.kerne<=2)q-=2;else if(geraet.kerne&&geraet.kerne<=4)q-=1;
 if(innerWidth*innerHeight>3.2e6)q-=1;return clamp(q,0,8)}; // die höchste Stufe erreicht nur, wer sie auch flüssig schafft
const karteVon=g=>{const e=g.getExtension('WEBGL_debug_renderer_info');return String((e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL))||g.getParameter(g.RENDERER)||'').replace(/^ANGLE \((.*)\)$/,'$1').replace(/ \(0x[\da-f]+\)|Direct3D.*|vs_.*|, OpenGL.*/gi,'').replace(/, *$/,'').slice(0,90)};

/* ================= Gespeichertes ================= */
const wahl={detail:'auto',weite:'auto',schaerfe:'auto',takt:'auto',anzeige:false}; // Auswahl in den Einstellungen
let st=lies(LANG,KEY),q=null,alt_=false,ruhig30=false,ruhigSeit=0; // ruhig30: Die Automatik hat sich für 30 Bilder entschieden. Nach drei Tagen versucht sie es wieder mit 60, vielleicht war das Gerät nur heiß
const gut=(k,v)=>v==='auto'||Number.isInteger(v)&&v>=0&&v<{detail:DETAIL,weite:WEITE,schaerfe:SCHARF,takt:TAKT}[k].length;
if(st&&typeof st==='object'){for(const k in wahl)if(k==='anzeige')wahl[k]=st.wahl?.[k]===true;else if(gut(k,st.wahl?.[k]))wahl[k]=st.wahl[k];
 if(Number.isInteger(st.q))q=clamp(st.q,0,TOP);alt_=!(st.v>=2);if(Date.now()-st.ruhig30<2592e5){ruhig30=true;ruhigSeit=st.ruhig30}
 if(ruhig30&&!(st.v>=3)){q=null;ruhig30=false;ruhigSeit=0} // Früher hielt die Automatik den Stromsparmodus für ein zu langsames Gerät. Solche Geräte werden einmal neu eingeschätzt
 geraet.karte=typeof st.karte==='string'?st.karte:''}
const merke=()=>leg(LANG,KEY,{v:3,q,ruhig30:ruhig30?ruhigSeit||=Date.now():0,karte:geraet.karte,wahl});
/* Früher gab es eine einzige Auswahl im Account. Wer dort bewusst etwas gewählt hatte, behält es */
const erbe=alt=>{if(st)return;st={};if(alt==='spar'){wahl.takt=0;wahl.detail=2}else if(alt==='schoen')wahl.detail=4};

/* Blieb beim letzten Mal eine Marke stehen, ist der Tab mitten im Spiel abgestürzt, meist weil der Speicher nicht reichte. Dann geht es zwei Stufen tiefer weiter */
let sturz=false,laeuft=false;const rest=lies(KURZ,MARKE);
const mark=()=>{if(!document.hidden)leg(KURZ,MARKE,{q,test:testet})},ab=()=>{try{sessionStorage.removeItem(MARKE)}catch{}};
addEventListener('pagehide',ab);document.addEventListener('visibilitychange',()=>document.hidden?ab():laeuft&&mark());

/* ================= Gültige Werte ================= */
const jetzt={detail:3,weite:4300,schaerfe:1,fps:60};let hoeren=()=>{};
let vorgabe=null,testet=false; // Der Leistungstest gibt Stufen vor, ohne die eigene Auswahl zu ändern. Solange er läuft, regelt die Automatik nicht
const rechne=()=>{if(vorgabe)return{detail:vorgabe[0],weite:WEITE[vorgabe[1]][1],schaerfe:Math.min(devicePixelRatio||1,SCHARF[vorgabe[2]][1]*(coarse?1.4:1)),fps:wahl.takt==='auto'?60:TAKT[wahl.takt][1]};const s=LEITER[q??6],w=k=>wahl[k]==='auto'?s[['detail','weite','schaerfe'].indexOf(k)]:wahl[k],fein=coarse?1.4:1; // Handys haben sehr feine Bildschirme, dort wirkt dieselbe Auflösung sonst unscharf
 return{detail:w('detail'),weite:WEITE[w('weite')][1],schaerfe:Math.min(devicePixelRatio||1,SCHARF[w('schaerfe')][1]*fein),fps:wahl.takt==='auto'?ruhig30?30:60:TAKT[wahl.takt][1]}};
const setze=()=>{const n=rechne(),anders=Object.keys(n).some(k=>n[k]!==jetzt[k]);Object.assign(jetzt,n);if(anders){pause(2.5);hoeren(jetzt)}return anders};
const stufe=n=>{q=clamp(n,0,TOP);merke();return setze()};

/* ================= Regler ================= */
/* Gemessen wird in Fenstern von etwa anderthalb Sekunden: der mittlere Bildabstand und der, den nur jedes zehnte Bild überschreitet.
   Nach unten geht es schnell, nach oben langsam und nur auf Probe. Hilft Sparen gar nicht, bremst der Bildschirm oder der Energiesparmodus, dann kommt die alte Stufe zurück */
const med=l=>{const a=[...l].sort((x,y)=>x-y);return a[a.length>>1]||0},anteil=(l,p)=>{const a=[...l].sort((x,y)=>x-y);return a[Math.min(a.length-1,a.length*p|0)]||0};
let ab_=[],js_=[],still=3,gutZeit=0,lahm=0,deckel=TOP,grenze=0,vor=null,gpu=0;
/* lahm sammelt langsame Fenster: ein ganzes zählt 1, eines mit nur einzelnen langen Bildern 1/2, jedes gute nimmt 1/4 weg. Erst bei 2 geht es tiefer. Eine Stockung von zwei Sekunden bleibt darunter, dauerhaft Langsames ist nach drei Sekunden drüber.
   deckel: höher geht es bis zur Zeit offen (auf uhr) nicht, weil es dort zu langsam war. Kommt dieselbe Not bald wieder, dauert die Sperre jedes Mal dreimal so lang: Eine Stelle, die alle paar Minuten schwer ist, führt so nach wenigen Versuchen zu einer Stufe, die auch dort reicht, statt zu ständigem Wechsel.
   heim: die Stufe, die vor dem Abstieg mindestens zwei Minuten gut lief. Ist die Sperre vorbei, geht es in Schritten von bis zu drei Stufen dorthin zurück, denn jeder Stufenwechsel ist zu sehen und kostet Rechenzeit. her: von hier kam der letzte Aufstieg, bis er sich bewährt hat */
/* letzt: der vorige Abstieg [von, bis, Bildabstand]. Kommt dieselbe Not auch auf der Stufe, auf der er endete, hat Sparen nicht geholfen: Es geht zurück nach oben, und geduld wächst, damit so kurze Spitzen künftig ausgesessen werden */
const BEWAEHRT=120,SPERRE=[90,600],LAENGSTE=3600;let uhr=0,offen_=0,sperre=0,sturzT=-1e9,treu=0,heim=-1,her=-1,letzt=null,geduld=2;
const pause=s=>{still=Math.max(still,s);ab_=[];js_=[]};
const fest=()=>wahl.detail!=='auto'&&wahl.weite!=='auto'&&wahl.schaerfe!=='auto';
/* Drosselt der Bildschirm oder der Stromsparmodus, kommen die Bilder gleichmäßig, das Rechnen ist kurz und Sparen hat nichts gebracht. Dann gilt sein Takt als Ziel, und die Stufe von vorher kommt zurück */
const gedrosselt=(m,p,j)=>j<m*.4&&p<m*1.35&&(vor?m>vor.m*.92:Math.abs(m-1000/30)<1.5),
 nimmTakt=m=>{grenze=m*1.02;const z=vor?.q??q;vor=null;deckel=TOP;sperre=0;sturzT=uhr;letzt=null;ruhig30=false;ruhigSeit=0;stufe(z)};
const tiefer=(n,m,p,j)=>{let i=q;for(let k=0;k<n;k++){let z=i-1;while(z>=0&&gleich(z,i))z--;if(z<0)break;i=z} // Stufen überspringen, die bei den eigenen Einstellungen nichts ändern
  if(i===q){if(gedrosselt(m,p,j))return nimmTakt(m);if(wahl.takt==='auto'&&!ruhig30&&m>20){ruhig30=true;deckel=TOP;sperre=0;sturzT=-1e9;letzt=null;merke();setze()}return} // ganz unten: lieber gleichmäßige 30 als wacklige 40 Bilder
  vor??={q,m,n:0};vor.n++;treu=0;letzt={q:vor.q,unten:i,m};stufe(i)};
const gleich=(a,b)=>['detail','weite','schaerfe'].every((k,i)=>wahl[k]!=='auto'||LEITER[a][i]===LEITER[b][i]);
const bild=(dt,js,fps,faehrt)=>{ // dt: Abstand zum letzten Bild in s, js: Rechenzeit in ms, fps: gerade angestrebte Bildrate
 zaehl(dt,js);if(!document.hidden)uhr+=Math.min(dt,.5);if(document.hidden||dt>.5||messung||testet)return pause(1);if(still>0){still-=dt;return}
 ab_.push(dt*1000);js_.push(js);if(ab_.length<30||ab_.length<fps*1.5&&dt*ab_.length<1.5)return;
 const m=med(ab_),p=anteil(ab_,.9),j=med(js_),ziel=Math.max(1000/fps,grenze),dauer=ab_.reduce((a,b)=>a+b,0)/1000;ab_=[];js_=[];
 if(q===null||fest()&&(wahl.takt!=='auto'||ruhig30))return;
 if(grenze&&m<grenze*.75){grenze=0;vor=null;if(uhr-sturzT<300)geduld=Math.min(geduld+4,12);return} // die Drosselung ist vorbei. War sie kurz, bremste doch nicht der Bildschirm: länger abwarten
 const zaeh=m>ziel*1.25;if(zaeh||p>ziel*1.9){gutZeit=0;if((lahm+=zaeh?1:.5)<(vor&&m>ziel*1.5?1:geduld))return;lahm=0;
  if(vor&&vor.n>=3&&gedrosselt(m,p,j))return nimmTakt(m); // drei Stufen tiefer und kein Bild schneller: Der Bildschirm gibt den Takt vor
  if(!vor&&letzt&&q<=letzt.unten&&letzt.unten<letzt.q&&m>letzt.m*.92&&uhr-sturzT<150){const z=letzt.q;geduld=Math.min(geduld+2,6);letzt=null;sturzT=uhr;offen_=0;deckel=TOP;sperre=0;heim=her=-1;treu=0;stufe(z);return}
  if(uhr-sturzT>1800)geduld=2;
  const zurueck=her>=0&&her<q?q-her:0,neu=treu<BEWAEHRT&&zurueck; // neu: Diese Stufe war nur ein Versuch
  if(!vor&&q>0){sperre=uhr-sturzT<sperre*2+900&&sperre?Math.min(sperre*3,LAENGSTE):SPERRE[neu?1:0];if(!neu&&treu>=BEWAEHRT)heim=q;else if(neu&&heim>=q)heim=-1}
  if(q>0){sturzT=uhr;offen_=uhr+sperre;deckel=q-1}her=-1; // ganz unten gibt es nichts zu sperren, sonst käme ein schwaches Gerät nach kurzer Last lange nicht mehr hoch
  tiefer(neu?zurueck:m>ziel*2.2?3:m>ziel*1.5?2:1,m,p,j);return} // je langsamer, desto größer der Schritt. Ein Versuch geht dorthin zurück, wo er herkam
 lahm=Math.max(0,lahm-.25);treu+=dauer;if(treu>=BEWAEHRT){her=-1;if(heim<=q)heim=-1}
 if(vor&&(m<vor.m*.92||m<ziel*1.12&&p<ziel*1.5))vor=null; // Sparen hat geholfen. Bliebe vor stehen, gälte die nächste langsame Stelle, vielleicht erst in einer Stunde, als Bremse des Bildschirms
 if(uhr>=offen_)deckel=TOP;if(!faehrt||m>ziel*1.12||p>ziel*1.5){gutZeit=0;return}
 gutZeit+=dauer;const luft=j<ziel*.45&&(gpu?gpu<ziel*.5:true);
 if(!luft||gutZeit<Math.max(gpu?15:30,Math.min(300,sperre===SPERRE[1]?0:sperre/3))||grenze>20)return;gutZeit=0; // gibt der Bildschirm höchstens 50 Bilder her, will das Gerät meist Strom sparen
 if(ruhig30&&wahl.takt==='auto'&&gpu&&gpu+j<9){ruhig30=false;ruhigSeit=0;merke();setze();return}
 const oben=Math.min(deckel,TOP-(gpu?0:1));let i=heim>q&&heim<=oben?Math.min(heim,q+3):q+1;while(i<oben&&gleich(i,q))i++;if(i<=oben&&!gleich(i,q)){her=q;treu=0;stufe(i)}};

/* Zeit auf der Grafikkarte, wo der Browser sie verrät. Gemessen wird jedes achte Bild */
let G=null,ext=null,offen=null,nr=0;
const messen=f=>{if(!ext||offen||nr++%8)return void f();const z=G.createQuery();G.beginQuery(ext.TIME_ELAPSED_EXT,z);try{f()}finally{G.endQuery(ext.TIME_ELAPSED_EXT)}offen=z};
const ablesen=()=>{if(!offen)return;if(G.isContextLost()){offen=null;return}if(!G.getQueryParameter(offen,G.QUERY_RESULT_AVAILABLE))return;
 if(!G.getParameter(ext.GPU_DISJOINT_EXT)){const v=G.getQueryParameter(offen,G.QUERY_RESULT)/1e6;if(v>0&&v<1000)gpu=gpu?gpu+(v-gpu)*.2:v}G.deleteQuery(offen);offen=null};

/* ================= Einfachere Formen für die Ferne ================= */
/* verschweissen legt gleiche Punkte zusammen, das Bild bleibt genau gleich. vergroebern schiebt alle Punkte einer Zelle an einen Ort und lässt Dreiecke ohne Fläche weg.
   Es entsteht nur eine neue Reihenfolge der Punkte, Lage und Farbe teilen sich beide Formen */
const VERT=new WeakMap(),ORTE=new WeakMap();let T=null;
const tabelle=(n,schluessel,B)=>{ // liefert je Punkt den ersten Punkt mit demselben Schlüssel. schluessel(i,K) schreibt B ganze Zahlen nach K
 let g=16;while(g<n*2)g<<=1;const t=new Int32Array(g).fill(-1),K=new Int32Array(B),A=new Int32Array(n*B),o=new Int32Array(n);
 for(let i=0;i<n;i++){schluessel(i,K);let h=17;for(let k=0;k<B;k++)h=Math.imul(h^K[k],0x9E3779B1)^h>>>15;h=(h^h>>>13)&g-1;A.set(K,i*B);
  for(;;h=h+1&g-1){const e=t[h];if(e<0){t[h]=i;o[i]=i;break}let ok=true;for(let k=0;k<B;k++)if(A[e*B+k]!==K[k]){ok=false;break}if(ok){o[i]=e;break}}}return o};
const verschweissen=g=>{let w=VERT.get(g.attributes.position);if(w)return w;const n=g.attributes.position.count,L=Object.entries(g.attributes).filter(([,a])=>!a.isInstancedBufferAttribute);
 let B=0;for(const[,a]of L)B+=a.itemSize;const o=tabelle(n,(i,K)=>{let k=0;for(const[name,a]of L){const f=name==='position'?1e4:name==='uv'?4096:200;for(let c=0;c<a.itemSize;c++)K[k++]=Math.round(a.array[i*a.itemSize+c]*f)}},B),neu=new Int32Array(n);
 let m=0;for(let i=0;i<n;i++)if(o[i]===i)neu[i]=m++;for(let i=0;i<n;i++)if(o[i]!==i)neu[i]=neu[o[i]];
 const at={};for(const[name,a]of L){const s=a.itemSize,A=new a.array.constructor(m*s);for(let i=0;i<n;i++)if(o[i]===i)for(let c=0;c<s;c++)A[neu[i]*s+c]=a.array[i*s+c];at[name]=new T.BufferAttribute(A,s,a.normalized)}
 const alt=g.index?.array,z=alt?alt.length:n,ix=m>65535?new Uint32Array(z):new Uint16Array(z);for(let i=0;i<z;i++)ix[i]=neu[alt?alt[i]:i];
 w={at,ix,n:m};VERT.set(g.attributes.position,w);return w};
/* Legt genau gleiche Punkte einer Form zusammen. Anders als verschweissen ändert es keinen Wert, das Bild bleibt gleich */
const einmal=g=>{const n=g.attributes.position.count,L=Object.entries(g.attributes);let B=0;for(const[,a]of L)B+=a.itemSize;const F=new Float32Array(B),bits=new Int32Array(F.buffer);
 const o=tabelle(n,(i,K)=>{let k=0;for(const[,a]of L)for(let c=0;c<a.itemSize;c++)F[k++]=a.array[i*a.itemSize+c];K.set(bits)},B),neu=new Int32Array(n);let m=0;for(let i=0;i<n;i++)neu[i]=o[i]===i?m++:neu[o[i]];
 for(const[name,a]of L){const s=a.itemSize,A=new a.array.constructor(m*s);for(let i=0;i<n;i++)if(o[i]===i)for(let c=0;c<s;c++)A[neu[i]*s+c]=a.array[i*s+c];g.setAttribute(name,new T.BufferAttribute(A,s,a.normalized))}
 g.setIndex(new T.BufferAttribute(m>65535?new Uint32Array(neu):new Uint16Array(neu),1));return g};
const vergroebern=(at,ix,cell)=>{const P=at.position.array,N=at.normal?.array,ns=at.normal?.itemSize,U=at.uv?.array,C=at.color?.array,cs=at.color?.itemSize,n=P.length/3;
 let orte=ORTE.get(at.position);if(!orte){const o=tabelle(n,(i,K)=>{for(let k=0;k<3;k++)K[k]=Math.round(P[i*3+k]*1e4)},3),l=new Int32Array(n).fill(-1);for(let i=n;i--;)if(o[i]!==i){l[i]=l[o[i]];l[o[i]]=i}ORTE.set(at.position,orte={o,l})} // o: erster Punkt am selben Ort, l: der nächste dort
 const z=tabelle(n,(i,K)=>{for(let k=0;k<3;k++)K[k]=Math.floor(P[i*3+k]/cell+.5)},3); // alle Punkte einer Zelle rücken an den Ort ihres ersten Punkts
 const ecke=i=>{const r=orte.o[z[i]];if(orte.o[i]===r)return i;let b=r,m=-1e9;for(let j=r;j>=0;j=orte.l[j]){let v=0;if(N)for(let c=0;c<3;c++)v+=N[i*ns+c]*N[j*ns+c]/(N instanceof Float32Array?1:127*127);if(U)v-=Math.min(1,Math.abs(U[i*2]-U[j*2])+Math.abs(U[i*2+1]-U[j*2+1]));if(C)for(let c=0;c<3;c++)v-=Math.abs(C[i*cs+c]-C[j*cs+c])/(C instanceof Float32Array?1:255);if(v>m){m=v;b=j}}return b}; // von den Punkten dort passt der mit der ähnlichsten Richtung und Farbe, so bleiben Kanten hart
 const q=new Float32Array(N?n:0);if(N)for(let i=0;i<n;i++)q[i]=Math.abs((P[i*3]-P[z[i]*3])*N[i*ns]+(P[i*3+1]-P[z[i]*3+1])*N[i*ns+1]+(P[i*3+2]-P[z[i]*3+2])*N[i*ns+2])/(N instanceof Float32Array?1:127); // wie weit die Oberfläche selbst verrutscht, Verschieben in der Fläche fällt nicht auf
 const r=[],O=orte.o;for(let i=0;i<ix.length;i+=3){const a=O[z[ix[i]]],b=O[z[ix[i+1]]],c=O[z[ix[i+2]]];if(a!==b&&b!==c&&a!==c)r.push(ecke(ix[i]),ecke(ix[i+1]),ecke(ix[i+2]))}return{ix:n>65535?new Uint32Array(r):new Uint16Array(r),fehl:N?Math.max(cell*.3,q.sort()[n*.95|0]):cell}};
const form=(at,ix,vorbild)=>{const g=new T.BufferGeometry();for(const k in at)g.setAttribute(k,at[k]);for(const k in vorbild.attributes)if(vorbild.attributes[k].isInstancedBufferAttribute)g.setAttribute(k,vorbild.attributes[k]);g.setIndex(ix);g.boundingSphere=vorbild.boundingSphere;return g};
/* Stufen einer Form: [{g, zelle, n Dreiecke}], die erste ist die volle. Bei Instanzen (place) teilen sich viele Formen dieselben Punkte, deshalb werden sie nur einmal gerechnet und nie von der Karte gelöscht.
   frei() löst nur, was einer einzelnen Form gehört. Bei Fahrern gehören die Punkte allein ihnen, wer dort eine Stufe freigibt, gibt alle frei */
const stufen=(g,zellen,eigen=false)=>{const f=g.userData;if(f.stufen)return f.stufen;if(!g.boundingSphere)g.computeBoundingSphere();
 if(eigen){const l=[{g,zelle:0,n:g.index.count/3}],at=g.attributes;let wurf=null;for(const z of zellen){const{ix,fehl}=vergroebern(at,g.index.array,z);if(ix.length>=9&&ix.length/3<l.at(-1).n*.72){l.push({g:form(at,new T.BufferAttribute(ix,1),g),zelle:fehl,n:ix.length/3});if(z<.03)wurf=l.at(-1)}}
  ORTE.delete(at.position); // die Nachbarschaft der Punkte braucht nur das Rechnen
  if(wurf)for(const s of l){if(s===wurf)break;werfe(s.g,wurf.g.index)}
  let weg=false;for(const s of l)s.g.addEventListener('dispose',()=>{if(weg)return;weg=true;for(const o of l)o.g.dispose()});return f.stufen=l}
 const w=verschweissen(g);if(!w.l){w.l=[{ix:new T.BufferAttribute(w.ix,1),zelle:0}];for(const z of zellen){const{ix,fehl}=vergroebern(w.at,w.ix,z);if(ix.length>=9&&ix.length<w.l.at(-1).ix.count*.72)w.l.push({ix:new T.BufferAttribute(ix,1),zelle:fehl})}ORTE.delete(w.at.position)}
 return f.stufen=w.l.map(({ix,zelle})=>({g:form(w.at,ix,g),zelle,n:ix.count/3}))};
/* Schatten von Fahrern: Ein Punkt der Schattenkarte ist 4 bis 5 cm groß, feiner als etwa 3 cm muss die Form dort nicht sein. Für die Karte gilt deshalb die gröbere Liste von Dreiecken, das Bild selbst bleibt wie es ist.
   Alle Fahrer teilen sich ihre Punkte, getauscht wird nur der Index und gleich danach wieder zurück. In der großen Gruppe war vorher jedes zweite gezeichnete Dreieck eines für den Schatten */
const WURF=new WeakMap(),werfe=(g,ix)=>{WURF.set(g.index,ix);const weg=g.dispose;g.dispose=()=>{g.attributes.wurf=ix;weg.call(g);delete g.attributes.wurf}}; // so gibt three.js auch diesen Puffer frei, wenn der Fahrer verschwindet
const schattenform=()=>{const M=T.Mesh.prototype;let voll=null;M.onBeforeShadow=(R,o,k,l,g)=>{const ix=g.index&&WURF.get(g.index);if(ix){voll=g.index;g.index=ix}};M.onAfterShadow=(R,o,k,l,g)=>{if(voll){g.index=voll;voll=null}}};
const frei=g=>{for(const s of[{g},...g.userData.stufen||[]]){const o=s.g;for(const k in o.attributes)if(!o.attributes[k].isInstancedBufferAttribute)delete o.attributes[k];o.index=null;o.dispose()}g.userData.stufen=null};
/* Instanzen einer Kachel: nahe bekommen die volle Form, ferne eine einfachere. v ist der Eintrag aus views, e die Kamera, eng: wie viele Meter je Meter Abstand als ein Bildpunkt gelten */
let frist=0;
const ordne=(v,e,eng)=>{const I=v.o,L=v.fern;if(!L)return;if(!L.s){if(performance.now()>frist)return;const r=(L.g.boundingSphere||(L.g.computeBoundingSphere(),L.g.boundingSphere)).radius;L.s=stufen(L.g,[.03,.06,.11,.2,.36].map(k=>r*k));if(I.geometry!==L.s[0].g)I.geometry=L.s[0].g}
 const S=L.s,d=Math.hypot(v.x-e.x,v.z-e.z)-v.r,ab=i=>S[i].zelle*L.k/eng;if(S.length<2)return;const da=S.findIndex(s=>s.g===I.geometry);let i=S.length-1;while(i>0&&d<ab(i)*(i>da&&da>=0?1.15:1))i--;
 const D=ab(1);if(i||L.n<8||L.n*(S[0].n-S[1].n)<5000||d+2*v.r<D*1.1){if(L.teil){I.instanceMatrix.array.set(L.m);if(L.c)I.instanceColor.array.set(L.c);I.count=L.n;I.instanceMatrix.needsUpdate=true;if(L.c)I.instanceColor.needsUpdate=true;L.teil.visible=false;L.sig=-1}I.geometry=S[i].g;return}
 if(!L.teil){L.m=I.instanceMatrix.array.slice();L.c=I.instanceColor?.array.slice();const F=L.teil=new T.InstancedMesh(S[1].g,I.material,L.n);if(L.c)F.setColorAt(0,new T.Color());F.castShadow=false;F.receiveShadow=I.receiveShadow;F.boundingSphere=I.boundingSphere;F.matrixAutoUpdate=false;I.add(F);I.addEventListener('dispose',()=>F.dispose());L.sig=-1}
 let sig=0,a=0,b=0;const M=L.m,nah=k=>(M[k*16+12]-e.x)**2+(M[k*16+14]-e.z)**2<D*D;for(let k=0;k<L.n;k++)if(nah(k))sig=Math.imul(sig,31)+k+1|0;
 L.teil.visible=true;I.geometry=S[0].g;if(sig===L.sig)return;L.sig=sig;const F=L.teil,A=I.instanceMatrix.array,B=F.instanceMatrix.array;
 for(let k=0;k<L.n;k++){const n=nah(k),z=n?a++:b++;(n?A:B).set(M.subarray(k*16,k*16+16),z*16);if(L.c)(n?I:F).instanceColor.array.set(L.c.subarray(k*3,k*3+3),z*3)}
 I.count=a;F.count=b;for(const o of[I,F]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}};
/* Fahrer und Räder: gleiche Punkte, weniger Dreiecke, je nach Abstand d zur Kamera. Auf Menschen achtet man, Helm und Trikot dürfen beim Näherkommen nicht umspringen.
   Deshalb gilt hier ein fester, strenger Wert je Detailtiefe statt der Bildpunkte: volle Form bis etwa 14 m, die gröbste erst ab etwa 60 m. Zurück auf eine gröbere Form geht es etwas später, damit nichts hin und her springt */
const ZELLEN=[.014,.028,.055],SCHAU=[.001,.0007,.00065,.0006,.0005];
const leute=(g,d)=>{const e=SCHAU[jetzt.detail];g.traverse(o=>{if(!o.isMesh||!o.geometry.index)return;const voll=o.userData.voll||o.geometry;if(voll.index.count<900)return;if(!voll.userData.stufen){if(d<14||performance.now()>frist)return}o.userData.voll=voll;
 const S=stufen(voll,ZELLEN,true),da=S.findIndex(s=>s.g===o.geometry);let i=S.length-1;while(i>0&&d<S[i].zelle/e*(i>da?1.1:1))i--;if(i!==da)o.geometry=S[i].g})};
/* Dieselben Formen schon beim Bauen rechnen, Stück für Stück, damit es beim Fahren nicht stockt */
const leuteVorab=function*(g){const l=[];g.traverse(o=>{if(o.isMesh&&o.geometry.index?.count>=900)l.push(o.geometry)});for(const q of l){yield;stufen(q,ZELLEN,true)}};

/* ================= Schutz ================= */
/* Diagnoseschalter, nur für Tests: ?ohne=schatten,wasser,unterholz,fernwald,stadtdetails,glatt (glatt: ohne Kantenglättung). Sie blenden nur aus, die gebaute Welt bleibt gleich. Ohne den Zusatz ändert sich nichts */
const ohne=new Set((new URLSearchParams(location.search).get('ohne')||'').split(',').filter(n=>['schatten','wasser','unterholz','fernwald','stadtdetails','glatt'].includes(n))),schalter=ohne.size?'ohne='+[...ohne].join(','):'';
const fehler=[];const notiere=(wo,e)=>{const t=(wo+': '+(e?.message||e)).slice(0,160);const f=fehler.find(q=>q.t===t);if(f)f.n++;else if(fehler.length<12)fehler.push({t,n:1,wo:String(e?.stack||'').split('\n')[1]?.trim().slice(0,120)})};
addEventListener('error',e=>e.message&&notiere('Skript',e.error||e.message));addEventListener('unhandledrejection',e=>notiere('Versprechen',e.reason));
/* Geht die Grafik verloren, etwa weil das Handy die App schlafen gelegt hat, malt neu() alles nach, was nur auf der Grafikkarte lag. o: {verloren(), vor(), zurueck(), neu:[…]}. vor() holt zurück, was dafür Zeit braucht, erst danach wird wieder gezeichnet */
let verlust=0;const schutz=(R,o)=>{const c=R.domElement;let t=0;
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();offen=null;verlust++;notiere('Grafik','Verbindung zur Grafikkarte verloren');o.verloren();clearTimeout(t);t=setTimeout(()=>o.fort(),12000)});
 /* Schlägt vor() fehl oder hängt es, wird trotzdem gezeichnet, und fort() bittet um Neuladen. Kam inzwischen der nächste Verlust, wartet alles auf dessen Rückkehr */
 c.addEventListener('webglcontextrestored',()=>{clearTimeout(t);const n=verlust;let da=false;
  const weiter=e=>{if(da||n!==verlust)return;da=true;clearTimeout(t);try{ext=G?.getExtension('EXT_disjoint_timer_query_webgl2')||null;if(verlust>1&&q>1)stufe(q-2);for(const f of o.neu)f();pause(4);o.zurueck();if(e){notiere('Grafik',e);o.fort()}}catch(f){notiere('Grafik',f);o.fort()}};
  const v=o.vor?.();if(!v)return weiter();t=setTimeout(()=>weiter('Bilder kommen nicht zurück'),12000);v.then(()=>weiter(),e=>weiter(e||'Bild nicht zurück'))})};

/* ================= Start ================= */
/* Vor dem Renderer: Welche Karte ist es? Kantenglättung lässt sich nur beim Anlegen wählen. Beim allerersten Start verrät es ein kleiner Probe-Canvas */
const vorab=alt=>{erbe(alt);if(q===null||!geraet.karte)try{const g=document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl');if(g){geraet.karte=karteVon(g);g.getExtension('WEBGL_lose_context')?.loseContext()}}catch(e){notiere('Erkennung',e)}
 const s=schaetze();if(q===null||alt_&&s<8)q=Math.min(q??s,s); // Stufen aus der Zeit vor den strengeren Startwerten gelten auf schwachen Geräten nicht mehr
 if(rest?.test)leg(KURZ,MARKE,{q});else if(rest){sturz=true;q=clamp(Math.min(q,Number.isInteger(rest.q)?rest.q:q)-2,0,TOP)}laeuft=true;mark();merke();setze();return{glatt:jetzt.detail>0&&!ohne.has('glatt')}};
const an=(three,R)=>{T=three;schattenform();G=R.getContext();const k=karteVon(G);if(k&&k!==geraet.karte){geraet.karte=k;q=schaetze();setze()}merke();ext=G.getExtension?.('EXT_disjoint_timer_query_webgl2')||null;if(ext&&typeof G.beginQuery!=='function')ext=null;pause(4)};

/* ================= Anzeige und Test ================= */
let feld=null,fenster=[],jsF=[],zT=0,messung=null,letzte={fps:0,schlecht:0,js:0};
const zaehl=(dt,js)=>{fenster.push(dt*1000);jsF.push(js);zT+=dt;if(zT<1)return;const n=fenster.length;letzte={fps:n/zT,schlecht:anteil(fenster,.99),js:med(jsF)};fenster=[];jsF=[];zT=0;if(wahl.anzeige)male()};
let info=()=>({});const zahl=(v,n=0)=>v.toFixed(n).replace('.',','),km=m=>zahl(m/1000,1)+' km';
const male=()=>{if(!feld){feld=document.createElement('div');feld.id='perf';feld.setAttribute('aria-hidden','true');document.body.append(feld)}feld.hidden=!wahl.anzeige;const i=info();
 feld.textContent=`${zahl(letzte.fps)} Bilder/s, längstes ${zahl(letzte.schlecht)} ms\nRechnen ${zahl(letzte.js,1)} ms${gpu?', Zeichnen '+zahl(gpu,1)+' ms':''}\n${DETAIL[jetzt.detail]}, ${km(jetzt.weite)}, ${i.breite}×${i.hoehe}\n${zahl((i.dreiecke||0)/1000)} Tsd. Dreiecke, ${i.aufrufe} Aufrufe`};
const zeile=()=>`Detailtiefe ${DETAIL[jetzt.detail]}, Sichtweite ${km(jetzt.weite)}, Auflösung ${zahl(jetzt.schaerfe*100)} %, bis ${rate()} Bilder/s`;
const kurz=()=>[geraet.karte||'Grafikkarte unbekannt',geraet.kerne&&geraet.kerne+' Kerne',geraet.speicher&&(geraet.speicher>=8?'8 GB oder mehr':geraet.speicher+' GB')+' Speicher'].filter(Boolean).join(', ');
/* Ein Messabschnitt: sammelt die Bildabstände, bis er abgeholt wird */
const beginn=()=>{messung={d:[],j:[],gpu:[]}},sammle=(dt,js)=>{if(!messung)return;messung.d.push(dt*1000);messung.j.push(js);if(gpu)messung.gpu.push(gpu)},
 ende=()=>{const m=messung;messung=null;pause(2);if(!m?.d.length)return null;const s=m.d.reduce((a,b)=>a+b,0),r=v=>Math.round(v*100)/100,lang=[...m.d].sort((a,b)=>b-a).slice(0,Math.ceil(m.d.length*.01)); // low1: Bildrate des langsamsten Hundertstels
  return{fps:r(m.d.length/s*1000),p95:r(anteil(m.d,.95)),max:r(Math.max(...m.d)),js:r(med(m.j)),gpu:r(med(m.gpu)),n:m.d.length,p50:r(med(m.d)),p99:r(anteil(m.d,.99)),low1:r(1000*lang.length/lang.reduce((a,b)=>a+b,0))}};

/* Satz für die Startseite, wenn etwas auffällt. Sonst leer */
const hinweis=()=>geraet.software?'Dein Browser zeichnet ohne Grafikkarte. Schalte in seinen Einstellungen die Hardwarebeschleunigung ein, dann läuft es viel flüssiger.':sturz?'Die App wurde beim letzten Mal unerwartet beendet. Die Grafik startet deshalb sparsamer, soweit sie auf „Automatisch“ steht.':'';
/* Für den Leistungstest in leistungstest.js: Kopf und Fuß seines Berichts. Enthält nur Technisches, nichts über die Person oder ihre Fahrten */
const wieGewaehlt=()=>zeile()+(Object.keys(NAMEN).every(k=>wahl[k]==='auto')?' (automatisch, Stufe '+q+' von '+TOP+')':' (teils selbst gewählt)');
/* Kennung im Bericht: welcher Stand hier wirklich läuft. Die Prüfsumme entsteht aus dem Text der geladenen Seite und den Adressen ihrer Skripte samt ?v=, ohne etwas neu zu laden. werkzeug/stand.mjs rechnet sie genauso und schreibt sie mit dem Commit nach stand.js.
   Gerechnet wird erst, wenn ein Test startet. stand.js darf fehlen */
const VERSION='V3 Pilot',skripte=()=>[...document.querySelectorAll('script')];let seite=document.readyState==='loading'?null:skripte();if(!seite)document.addEventListener('DOMContentLoaded',()=>seite=skripte()); // was später dazukommt, zählt nicht
let kenn=null;const kennung=()=>kenn??=(async()=>{let p='';try{const t=seite.map(s=>s.getAttribute('src')||s.textContent).join('\n');p=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].slice(0,4).map(b=>b.toString(16).padStart(2,'0')).join('')}catch{} // ohne https gibt es kein crypto.subtle
 await new Promise(ok=>{const s=document.createElement('script');s.src='stand.js?v='+p;s.onload=s.onerror=ok;setTimeout(ok,2000);document.head.append(s)});
 const S=self.STAND,w=v=>String(v||'').slice(0,40);return[VERSION,p?'Prüfsumme '+p:'ohne Prüfsumme',S?.commit?'Commit '+w(S.commit)+(S.datum?' vom '+w(S.datum):'')+(S.name?' ('+w(S.name)+')':'')+(p&&S.pruef&&S.pruef!==p?', seitdem geändert':''):'Commit unbekannt'].join(', ')})();
const rahmen=(version=VERSION)=>{const ua=navigator.userAgent.replace(/^Mozilla\/5\.0 /,'').slice(0,130),heap=performance.memory?.usedJSHeapSize;
 return[['Leistungstest Rennrad-Sim: '+version,'Gerät: '+kurz(),'Browser: '+ua,`Bildschirm: ${screen.width}×${screen.height}, Pixeldichte ${zahl(devicePixelRatio||1,2)}`,'Deine Einstellungen: '+wieGewaehlt()],
  [...(startzeit?['Startzeit: '+zahl(startzeit/1000,1)+' s'+(startteile.grafik===undefined?'':' (Herunterladen '+zahl(startteile.laden/1000,1)+', Insel bauen '+zahl(startteile.bauen/1000,1)+', Grafikkarte vorbereiten '+zahl(startteile.grafik/1000,1)+')')]:[]),...(heap?['Arbeitsspeicher: '+zahl(heap/1e6)+' MB']:[]),...(verlust?['Grafik verloren: '+verlust+'×']:[]),...(sturz?['Letzter Start: unerwartet beendet']:[]),...(fehler.length?['Fehler: '+fehler.map(f=>f.n+'× '+f.t).join('; ')]:[])]]};
let startzeit=0;const startteile={}; // wie lange die Abschnitte des Starts gedauert haben, in ms: laden, bauen, grafik

/* ================= Einstellungen ================= */
const NAMEN={detail:['Detailtiefe','Schatten, Gras, Formen und Boden',DETAIL],weite:['Sichtweite','Wie weit du die Landschaft siehst',WEITE.map(w=>w[0])],schaerfe:['Auflösung','Wirkt am stärksten, wenn es ruckelt',SCHARF.map(w=>w[0])],takt:['Bilder pro Sekunde','30 hält das Gerät kühl und leise',TAKT.map(w=>w[0])]};
/* So viele Bilder je Sekunde gibt es mit der jetzigen Wahl auf diesem Bildschirm */
const rate=()=>hz?Math.round(hz/teiler(hz,jetzt.fps)):jetzt.fps;
const einstellungen=({box,el,dialog})=>{let taktText;const p=el('p',{}),jetzt_=el('p',{className:'fine'}),teile={},det=el('details',{},el('summary',{textContent:'Selbst einstellen'}));
 for(const[k,[titel,text,namen]]of Object.entries(NAMEN)){const id='gfx-'+k,g=el('div',{className:'opts gfx',role:'group'});g.setAttribute('aria-labelledby',id);const s=el('small',{textContent:text});if(k==='takt')taktText=s;det.append(el('p',{id},el('b',{textContent:titel}),s),g);
  teile[k]=['auto',...k==='takt'?TAKTE:namen.keys()].map(v=>{const b=el('button',{type:'button',textContent:v==='auto'?'Automatisch':namen[v],onclick(){api.waehle(k,v);zeige()}});g.append(b);return[v,b]})}
 const an_=el('input',{type:'checkbox',id:'gfxPerf',checked:wahl.anzeige,onchange(){api.waehle('anzeige',an_.checked)}});
 const zeige=()=>{const selbst=Object.keys(NAMEN).filter(k=>wahl[k]!=='auto').map(k=>NAMEN[k][0]);p.textContent=selbst.length?'Selbst eingestellt: '+selbst.join(', ')+'. Der Rest passt sich an dein Gerät an.':'Die Grafik passt sich an dein Gerät an und regelt beim Fahren nach.';jetzt_.textContent=`Erkannt: ${kurz()}. Gerade: ${zeile()}.`;
  if(hz)taktText.textContent=`${NAMEN.takt[1]}. Dein Bildschirm zeigt ${Math.round(hz)}, gezeichnet werden ${rate()}`;
  for(const k in teile)for(const[v,b]of teile[k])b.setAttribute('aria-pressed',wahl[k]===v)};
 const w=el('label',{className:'set'},el('span',{},el('b',{textContent:'Leistung anzeigen'}),el('small',{textContent:'Bilder pro Sekunde und Rechenzeit oben links'})),an_);
 box.replaceChildren(p,jetzt_,det,w);zeige();new MutationObserver(()=>dialog.open&&zeige()).observe(dialog,{attributes:true,attributeFilter:['open']})};

/* Eine Gruppe aus vielen festen Teilen (Kirche, Leuchtturm, Schiff) kostet je Teil einen Zeichenaufruf und damit Prozessorzeit. buendeln legt Teile zusammen, die gleich gezeichnet werden:
   dasselbe Material, oder einfarbige Materialien, die sich nur in der Farbe unterscheiden. Die Farbe steckt dann in den Punkten. los: Teile, die sich einzeln bewegen und so bleiben müssen */
const FARBIG=new Map(),einfarbig=m=>m.type==='MeshStandardMaterial'&&!m.transparent&&!m.vertexColors&&m.emissive.getHex()===0&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&!m.flatShading&&!m.polygonOffset&&!Object.keys(m).some(k=>/map$/i.test(k)&&m[k]);
const buendeln=(g,los=[])=>{const arten=new Map();
 for(const o of g.children){const q=o.geometry,m=o.material;if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||!o.visible||!o.frustumCulled||los.includes(o)||Array.isArray(m)||m.transparent||!q.attributes.normal||q.drawRange.count!==Infinity)continue;
  const bunt=einfarbig(m)&&!q.attributes.color,k=[bunt?['bunt',m.roughness,m.metalness,m.envMapIntensity,m.side]:[m.uuid,Object.keys(q.attributes).sort()],o.castShadow,o.receiveShadow].join();(arten.get(k)||arten.set(k,{bunt,l:[]}).get(k)).l.push(o)}
 for(const[k,{bunt,l}]of arten){if(l.length<2)continue;const erst=l[0],namen=bunt?['position','normal']:Object.keys(erst.geometry.attributes),n=l.reduce((s,o)=>s+o.geometry.attributes.position.count,0),z=l.reduce((s,o)=>s+(o.geometry.index||o.geometry.attributes.position).count,0),at={},ix=n>65535?new Uint32Array(z):new Uint16Array(z),v=new T.Vector3(),N=new T.Matrix3(),neu=new T.BufferGeometry();
  for(const a of namen){const s=erst.geometry.attributes[a].itemSize;neu.setAttribute(a,at[a]=new T.BufferAttribute(new Float32Array(n*s),s))}if(bunt)neu.setAttribute('color',at.color=new T.BufferAttribute(new Float32Array(n*3),3));
  let p=0,i=0;for(const o of l){const q=o.geometry,c=q.attributes.position.count;o.updateMatrix();N.getNormalMatrix(o.matrix);
   for(const a of namen){const A=q.attributes[a],B=at[a];for(let e=0;e<c;e++)if(a==='position')v.fromBufferAttribute(A,e).applyMatrix4(o.matrix).toArray(B.array,(p+e)*3);else if(a==='normal')v.fromBufferAttribute(A,e).applyMatrix3(N).normalize().toArray(B.array,(p+e)*3);else for(let d=0;d<A.itemSize;d++)B.array[(p+e)*A.itemSize+d]=A.getComponent(e,d)}
   if(bunt)for(let e=0;e<c;e++)o.material.color.toArray(at.color.array,(p+e)*3);
   const x=q.index?.array,m=x?x.length:c,um=o.matrix.determinant()<0;for(let e=0;e<m;e++){const w=um?e-e%3+[0,2,1][e%3]:e;ix[i++]=p+(x?x[w]:w)}p+=c;g.remove(o)}
  neu.setIndex(new T.BufferAttribute(ix,1));let mat=erst.material;if(bunt&&!(mat=FARBIG.get(k))){mat=erst.material.clone();mat.color.set(0xffffff);mat.vertexColors=true;FARBIG.set(k,mat)}
  const o=new T.Mesh(neu,mat);o.castShadow=erst.castShadow;o.receiveShadow=erst.receiveShadow;g.add(o)}return g};

const api={teiler,get hz(){return hz},set hz(v){hz=v},ohne,schalter,buendeln,einmal,jetzt,wahl,geraet,fehler,get stufe(){return q},get sturz(){return sturz},get gpu(){return gpu},get letzte(){return letzte},DETAIL,WEITE,SCHARF,TAKT,vorab,an,schutz,notiere,bild,messen,ablesen,pause,stufen,ordne,leute,leuteVorab,frei,frist:ms=>{frist=performance.now()+ms},beginn,sammle,ende,get verluste(){return verlust},zeile,version:VERSION,kennung,rahmen,groesse:()=>info(),selbst:()=>Object.keys(NAMEN).some(k=>wahl[k]!=='auto'),get testet(){return testet},set testet(v){testet=v;mark();pause(4)},set vorgabe(v){vorgabe=v;setze()},kurz,hinweis,einstellungen,set startzeit(v){startzeit=v},teile:startteile,
 set neu(f){hoeren=f},set info(f){info=f},
 waehle(k,v){if(k==='anzeige'){wahl.anzeige=!!v;merke();v?male():feld&&(feld.hidden=true);return}if(!gut(k,v))return;wahl[k]=v;if(k==='takt'&&v==='auto')ruhig30=false;ruhigSeit=0;grenze=0;vor=null;deckel=TOP;sperre=0;sturzT=-1e9;letzt=null;heim=her=-1;merke();setze()}};return api
})();
