/* Profi-Teams: ein seltenes Easteregg für alle. Ab und zu rauscht ein Profi-Zug aus 8 oder 10 Fahrern in Zweierreihen vorbei, oder ein einzelner Profi.
   Teams, Fahrernamen und Trikots sind erfunden. Die Trikots stehen in trikots.js unter profi_…

   Wie oft: Die erste Begegnung kommt nach 10 bis 75 gefahrenen Minuten, danach ist lange Ruhe (WIEDER). Die Uhr läuft über Neustarts und Streckenwechsel weiter.
   Wer die Seite neu lädt und gerade erst Profis gesehen hat, wartet ebenso lange.
   Wie schnell: Profileistung mit derselben Physik wie bei dir, also in der Ebene um 50 km/h und am Berg entsprechend. Beim Überholen sind sie immer schneller als du.
   Gezeichnet wird mit dem Werkzeug der Tempogruppe: ein oder zwei Vorlagen je Team, jeder weitere Fahrer kostet nur ein paar Zahlen.

   In index.html heißt das Objekt profis:
     profis.bau(ruhig)   in jedem Bild: das nächste Team in kleinen Schritten vorbereiten
     profis.tick(dt)     in jedem Schritt der Fahrt
     profis.male(auge)   in jedem Bild
     profis.da           sie sind gerade unterwegs, dann pausieren Sprints, Zufallsereignisse und Gegenverkehr
     profis.platz(d)     Mitfahrer bei d sollen rechts bleiben
     profis.sog          Anteil des Luftwiderstands, der dir an ihrem Hinterrad bleibt */
{
const TEAMS=[
 {id:'wind',name:'Wüstenwind',lack:0x15171b,helm:'#f7f6f2',socken:'hoch',shoe:'#f4f2ec',frame:'aero',fahrer:['Rayan Sandberg','Luca Montero','Timo Schirokko']},
 {id:'wespe',name:'Wespennest',lack:0x1b1d21,helm:'#ffd21c',socken:'hoch',shoe:'#23272b',frame:'aero',fahrer:['Jurre Honigmans','Sverre Stachel','Bram Wabe']},
 {id:'gletscher',name:'Gletscherblau',lack:0x1f5fd0,helm:'#1f5fd0',socken:'hoch',shoe:'#f4f2ec',frame:'aero',fahrer:['Mika Firn','Loris Eisner','Niels van Frost']},
 {id:'sturm',name:'Sturmflug',lack:0x0e1b46,helm:'#f6f7f9',socken:'hoch',shoe:'#f4f2ec',frame:'berg',fahrer:['Raffael Böe','Hugo Zenit','Anders Orkan']},
 {id:'raute',name:'Rautenexpress',lack:0xe2202c,helm:'#18306e',socken:'hoch',shoe:'#f4f2ec',frame:'aero',fahrer:['Carlo Quadri','Jens Kantner','Milos Eckström']}];
const KOERPER=[['#e0ac86','#3a2a20',{pose:'griff',k:1,wide:.94,fit:.9,lens:'dunkel'}],['#c98f6b','#17130f',{pose:'tief',k:1.045,wide:.96,fit:.8,lens:'orange',beard:'bart'}]];
const REIHE=2.4,SICHT=320,ZUG=[430,.21],SOLO=[425,.25],MASSE=77; // Watt und Luftwiderstand: Im Zug wechseln sie sich vorn ab
const KEY=accounts.key('inselrunde-profis'),WIEDER=[75*60,120*60];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),chance=(a,b)=>a+Math.random()*(b-a),any=l=>l[Math.random()*l.length|0];

self.profis=q=>{
const{T,S,C,ride,slope,push,werk,tailM}=q,M4=new T.Matrix4(),O={g:new T.Object3D()},K=new T.Sphere(new T.Vector3(),2.6),sicht=new T.Frustum(),P4=new T.Matrix4();O.g.rotation.order='YXZ';
const fertig=new Map(); // Team -> Vorlagen, bleiben für die Sitzung
let plan=null,naht=null,G=null,lichter=null;
let pause=(()=>{try{return Date.now()-(+localStorage.getItem(KEY)||0)<WIEDER[0]*1000}catch{return false}})()?chance(...WIEDER):chance(600,4500);
const denke=o=>{const n=o?.n??(Math.random()<.5?1:Math.random()<.5?8:10);plan={team:o?.team?TEAMS.find(t=>t.id===o.team):any(TEAMS.filter(t=>t!==plan?.team)),n,gegen:o?.gegen??Math.random()<.35}};denke();
const vorlagen=()=>fertig.get(plan.team)||[],braucht=()=>plan.n>1&&q.Fein.detail>1?2:1;

/* ================= Vorbereiten ================= */
const baue=function*(team,i){const[haut,haar,o]=KOERPER[i],[j,a]=q.farben('profi_'+team.id);
 const r=yield*q.rider.nachundnach(j,a,team.lack,haut,haar,{ph:0,muster:'profi_'+team.id,helmet:i?'aero':'luft',helm:team.helm,kit:'eng',frame:team.frame,wheel:'hoch',flasche:'zwei',socken:team.socken,shoe:team.shoe,...o});
 yield;const v=yield*werk.vorlage(r);yield;werk.netze(v,10);q.warm(v.netze.flatMap(l=>l.o));return v};
const bau=ruhig=>{if(G||!ruhig&&pause>180)return;
 if(!naht){const l=vorlagen();if(l.length>=braucht())return;naht={team:plan.team,g:baue(plan.team,l.length)}}
 const at=performance.now();try{do{const s=naht.g.next();if(s.done){fertig.set(naht.team,[...fertig.get(naht.team)||[],s.value]);naht=null;return}}while(performance.now()-at<1.5)}
 catch(e){console.error('Profis:',e);naht=null;pause=1e9}}; // dann kommt in dieser Sitzung niemand

/* ================= Fahren ================= */
const vorn=()=>G.d,lang=()=>(Math.ceil(G.n/2)-1)*REIHE,hinten=()=>G.gegen?G.d+lang():G.d-lang();
const verbirg=()=>{for(const l of fertig.values())for(const v of l)for(const n of v.netze)for(const o of n.o)o.visible=false;if(lichter)lichter.visible=false};
const weg=neu=>{if(!G)return;G=null;verbirg();if(neu){pause=chance(...WIEDER);denke()}else pause=Math.max(pause,120)}; // neu: Begegnung vorbei. Sonst wurde sie abgebrochen und kommt später noch einmal
const start=()=>{const{team,n,gegen}=plan,[w,cda]=n>1?ZUG:SOLO,l=vorlagen();
 G={team,n,gegen,w,cda,t:0,am:0,gesagt:false,gesehen:false,gelobt:false,v:0,d:gegen?ride.d+SICHT+10:ride.d-80,M:[]};G.v=8;for(let i=0;i<40;i++)G.v=push(G.v,w,MASSE,(gegen?-1:1)*slope(G.d),cda,.6);
 for(let i=0;i<n;i++)G.M.push({reihe:i>>1,links:n>1&&i%2===0,v_:l[(i+(i>>1))%l.length],ph:Math.random(),roll:0,takt:chance(92,102),x:0,d:0,wo:Math.random()*6.3});
 ordne(0)};
const ordne=dt=>{const s=G.gegen?1:-1;for(const m of G.M){m.d=G.d+s*(m.reihe*REIHE+(m.links?0:.18)+.1*Math.sin(G.t*.4+m.wo));let x;
  if(G.gegen)x=G.n>1?m.links?-2.95:-2.15:-2.4;
  else{let r=9;for(const o of[{d:ride.d,x:1.5},...q.bots])if(!o.weg&&o.d-m.d>-4&&o.d-m.d<45)r=Math.min(r,o.x-(o.d===ride.d?.95:.8)); // links an dir und den anderen vorbei
   const innen=clamp(r,-1.2,2.2);x=G.n>1&&m.links?innen-.8:innen}
  if(!dt)m.x=x;else m.x+=clamp((x-m.x)*1.5,-1.3,.6)*dt;
  if(dt){if(slope(m.d)*-s>-3)m.ph=(m.ph+m.takt/60*dt)%1;m.roll=(m.roll+G.v*dt)%m.v_.umfang}}};
const wer=()=>G.n>1?'das Profi-Team '+G.team.name:'Profi '+G.wer+' vom Team '+G.team.name;
const tick=dt=>{
 if(!G){if(ride.v>1)pause-=dt;if(pause>0||ride.v<2.5||ride.d<120||ride.d+420>q.ende()||vorlagen().length<braucht()||!q.bereit()||q.gesperrt()||q.gegen())return;start();G.wer=any(G.team.fahrer);return}
 if(q.gesperrt())return weg(G.gesagt);
 G.t+=dt;const s=G.gegen?-1:1,rest=hinten()-ride.d;let v=push(G.v,G.w*(G.eilig?1.5:1),MASSE,s*slope(clamp(G.d,0,q.ende())),G.cda,dt);
 if(!G.gegen){if(rest<1)v=Math.max(v,Math.min(ride.v+2.4,G.v+3*dt));else if(rest<12&&(G.am+=dt)>45||G.t>150)G.eilig=true;if(G.eilig)v=Math.max(v,Math.min(ride.v+2,G.v+2*dt))} // wer stark ist, kann sich ein Stück dranhängen, dann treten sie an
 G.v=Math.max(3,v);G.d+=s*G.v*dt;ordne(dt);
 const gap=G.d-ride.d;
 if(!G.gesagt&&(G.gegen?gap<110:gap>-45)){G.gesagt=true;try{localStorage.setItem(KEY,Date.now())}catch{}q.say(G.gegen?'Dir kommt '+wer()+' entgegen!':G.n>1?'Achtung, links kommt '+wer()+' vorbei!':wer()+' fliegt links an dir vorbei!',6000)}
 if(!G.gesehen&&(G.gegen?gap<14:gap>5)){G.gesehen=true;const m=G.M[0],p=lage(m,0).g.position;q.found(G.n>1?'profizug':'profi',{name:G.n>1?'Profi-Zug in Zweierreihen':'Profi auf Trainingsfahrt',x:p.x,y:p.y,z:p.z,size:G.n>1?3:2,up:1.7,front:G.gegen?0:1})}
 if(!G.gegen&&G.am>20&&!G.gelobt&&rest<12){G.gelobt=true;q.say('Stark! Du hältst das Hinterrad der Profis.',5000)}
 if(G.gegen?rest<-35||G.d<5:rest>SICHT||G.d>q.ende())weg(true)};
const lage=(m,dt)=>{const roll=ride.v>0?1:0;if(G.gegen){q.put(O,m.d,m.x,-q.bend(m.d,G.v)*roll);O.g.rotation.y+=Math.PI;O.g.rotation.x*=-1}else{const w=q.seitlich(m,m.d,m.x,G.v,dt);q.put(O,m.d,w.x,q.bend(m.d,G.v)*roll+w.neig,w.gier)}O.g.updateMatrix();return O};

/* ================= Zeichnen ================= */
const male=(auge,dt)=>{if(!G)return;if(q.lobby||q.garage)return verbirg();
 for(const v of vorlagenVon(G))for(const l of v.netze)l.n=0;let z=0;P4.multiplyMatrices(C.projectionMatrix,M4.copy(C.matrixWorld).invert());sicht.setFromProjectionMatrix(P4);
 const e=[.003,.0022,.0018,.0015,.0012][q.Fein.detail],ende=q.schluss();
 for(const m of G.M){const g=m.d-ride.d;if(g>SICHT||m.d<0||m.d>ende)continue;lage(m,dt);K.center.copy(O.g.position);K.center.y+=1;const d=K.center.distanceTo(auge);if(d<1.3||q.vorn&&d<2.9||!sicht.intersectsSphere(K))continue; // wer direkt vor der Kamera fährt, würde alles verdecken
  const N=m.v_.netze;let s=3;while(s>0&&d<N[s].ab/e)s--;const l=N[s],i=l.n++;O.g.matrix.toArray(l.lage.array,i*16);const a=l.akt.array;a[i*3]=Math.min(werk.BILDER-.001,m.ph*werk.BILDER);a[i*3+1]=m.roll;a[i*3+2]=0;
  if(tailM.visible){lichter??=licht();lichter.setMatrixAt(z++,P4.copy(O.g.matrix).multiply(M4.makeTranslation(m.v_.lampe.x,m.v_.lampe.y,m.v_.lampe.z)))}}
 for(const v of vorlagenVon(G))for(const l of v.netze){for(const o of l.o){o.count=l.n;o.visible=l.n>0}if(l.n)l.lage.needsUpdate=l.akt.needsUpdate=true}
 if(lichter){lichter.count=z;lichter.visible=z>0;lichter.instanceMatrix.needsUpdate=true}};
const vorlagenVon=g=>fertig.get(g.team)||[];
const licht=()=>{const l=new T.InstancedMesh(new T.SphereGeometry(.028,6,5),tailM,10);l.frustumCulled=false;S.add(l);return l};

return{bau,tick,male,reset:()=>weg(!!G?.gesagt),reroute(d){if(G&&Math.max(vorn(),hinten())>d)weg(G.gesagt)},
 platz:d=>!!G&&!G.gegen&&d>hinten()-5&&d<G.d+45,get da(){return!!G},
 get sog(){if(!G||G.gegen)return 1;const g=hinten()-ride.d;return g>.8&&g<8?.62:g<=.8&&vorn()>ride.d?.8:1},
 get stand(){return{pause,plan,fertig:vorlagen().length>=braucht(),G}},
 jetzt(o={}){weg();denke(o);pause=0}}}; // für Tests, o: {team, n, gegen}
self.profis.TEAMS=TEAMS;
}
