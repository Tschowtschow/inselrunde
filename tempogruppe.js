/* Tempogruppen: ein großes Feld, das im Mittel eine feste Leistung je Kilogramm fährt. Das Tempo schwankt, bergauf und bei Antritten geht es schneller, danach wird es ruhiger.
   self.tempofeld rechnet nur (Leistung, Plätze, Spuren) und kennt weder Bild noch Seite. self.tempogruppe verbindet es mit der App und zeichnet.

   Schnittstelle, in index.html heißt das Objekt pack:
     pack.waehle(id)     Gruppe wählen, '' für keine. Gilt sofort, auch mitten in der Fahrt
     pack.tick(dt)       in jedem Schritt der Fahrt, nachdem ride.d weitergezählt wurde
     pack.male(auge)     in jedem Bild: Lage und Haltung aller Fahrer auf die Grafikkarte
     pack.sog            Anteil des Luftwiderstands, der dir im Feld bleibt, 1 ohne Windschatten
     pack.werk           {vorlage, netze}: Fahrer für die Grafikkarte vorbereiten, benutzt auch profis.js
     pack.nah            Die Gruppe ist in Sicht. Dann gehört ihr die Straße, andere Mitfahrer, Sprints und Zufallsereignisse pausieren */
{
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const GRUPPEN=[['kaffee','Kaffeefahrt',1.2],['genuss','Genussrunde',1.6],['abend','Feierabend',2],['wind','Rückenwind',2.4],['zug','Zugpferde',2.8],['kante','Windkante',3.2],['ziegen','Bergziegen',3.7],['reisser','Ausreißer',4.2]].map(([id,name,wkg])=>({id,name,wkg}));

/* ================= Rechnen ================= */
const SPUR=[.55,1.5,2.4,3.25],VERSATZ=[0,.7,.25,1.1],REIHE=2.5,DU=1.5,RECHTS=3.45,LINKS=.45; // Spuren in Metern rechts der Mittellinie, die Straße endet bei 3,8. Du fährst auf 1,5
const WIND=.68; // Luftwiderstand der Gruppe im Mittel über alle Plätze
const sog=vorn=>vorn<=0?1:vorn<15?mix(1,WIND,1-(1-vorn/15)**2):mix(WIND,.64,Math.min(1,(vorn-15)/15)); // vorn: Meter bis zur Spitze. Wer genau das Ziel tritt, pendelt sich etwa 15 m dahinter ein
const warten=(vorn,lang,treu)=>treu>.96&&vorn<lang+60?clamp((vorn-lang*.6)/12,0,1):0; // treu: deine Leistung im Verhältnis zum Ziel
const feld=(n,wkg)=>{
 const M=Array.from({length:n},(_,i)=>({i,spur:i%4,platz:i>>2,x:SPUR[i%4],d:0,v:0,ph:Math.random(),roll:0,takt:74+Math.random()*20,wo:Math.random()*TAU,wt:.1+Math.random()*.15}));
 const dabei=()=>M.reduce((s,m)=>s+!m.raus,0),lang=()=>Math.ceil(dabei()/4)*REIHE+1;
 const F={M,wkg,d:0,v:0,t:0,arbeit:0,jetzt:wkg,luecke:null,antritt:40+Math.random()*60,phase:Math.random()*100,get lang(){return lang()},get mittel(){return F.t?F.arbeit/F.t:wkg},
  /* Aufstellen mit der Spitze bei d */
  stelle(d,v,du){F.d=d;F.v=v;F.luecke=null;loch(du);for(const m of M){m.d=d-weit(m);m.v=v;m.x=SPUR[m.spur]}},
  /* Leistung gerade, in W/kg. Schwankt in Wellen und Antritten, der Regler am Ende hält den Durchschnitt der Fahrt auf dem Ziel.
     warte: 0 bis 1, die Gruppe nimmt etwas heraus, weil du hinten hängst, obwohl du das Ziel trittst */
  druck(dt,grad,warte=0){const t=F.t+F.phase;let f=1+.045*Math.sin(t*TAU/70)+.025*Math.sin(t*TAU/23+1);
   F.antritt-=dt;if(F.antritt<0){if(F.antritt>-18)f+=.13;else if(F.antritt>-42)f-=.0975;else F.antritt=90+Math.random()*120}
   f+=clamp(grad,-4,4)*(grad>0?.006:.03);f+=clamp((1-F.mittel/wkg)*Math.min(F.t,240)/45,-.07,warte?0:.07)-.07*warte;
   F.jetzt+=(wkg*f-F.jetzt)*Math.min(1,dt/2);F.t+=dt;F.arbeit+=F.jetzt*dt;return F.jetzt},
  /* Verkleinern, wenn das Gerät nicht nachkommt: Die Letzten lassen sich hinter dich zurückfallen und verschwinden erst dort */
  schrumpfe(z){const l=M.filter(m=>!m.raus&&!m.fest).sort((a,b)=>b.platz-a.platz);for(let k=dabei()-z;k-->0&&l.length;)l.shift().raus=true},
  /* Alle an ihre Plätze. du: deine Meter, v: dein Tempo */
  ordne(dt,du,duV){for(let i=M.length;i--;)if(M[i].raus&&(M[i].d<du-20||M[i].d>du+320))M.splice(i,1);loch(du);
   for(const m of M){const ziel=m.raus?du-60:F.d-weit(m)+.3*Math.sin(F.t*m.wt+m.wo);let v=F.v+clamp((ziel-m.d)*.4,-1.5,1.5),x=SPUR[m.spur]+.1*Math.sin(F.t*m.wt*1.7+m.wo*2);
    const g=m.d-du,vorbei=(ziel-du)*g<0&&Math.abs(g)<5;
    if(vorbei||m.spur!==0&&Math.abs(g)<2.2)x=m.spur?Math.max(x,2.35):x; // an dir vorbei geht es rechts
    if(Math.abs(g)<2.3&&Math.abs(m.x-DU)<.66)v=g>0?Math.max(v,duV+(2.2-g)*.9):Math.min(v,duV-(2.2+g)*.9); // Platz machen, solange noch keiner daneben ist
    let s=0;for(const o of M)if(o!==m){const a=o.d-m.d,b=m.x-o.x;if(a>-1.95&&a<1.95){if(b<.74&&b>-.74)s+=(b||(m.i<o.i?.01:-.01))>0?.74-b:-.74-b;if(a>0&&b<.5&&b>-.5)v=Math.min(v,o.v-(1.95-a)*.8)}}
    if(g>-2&&g<2){const b=m.x-DU;if(b<.8&&b>-.8)s+=b>0?.8-b:-.8-b}
    m.v+=clamp(Math.max(0,v)-m.v,-3*dt,2*dt);m.d+=m.v*dt;m.x=clamp(m.x+clamp((x-m.x)*.8+s*1.6,-.8,.8)*dt,LINKS,RECHTS);
    m.roll+=m.v*dt}
   if((tausch+=dt)>14){tausch=0;const a=M[Math.random()*M.length|0],b=M.filter(o=>!o.raus&&Math.abs(o.spur-a.spur)===1&&Math.abs(Math.abs(o.d-a.d)-2.6)<.5&&Math.abs(o.d-du)>6)[0];if(b&&Math.abs(a.d-du)>6&&!a.fest&&!a.raus&&!b.fest){[a.spur,b.spur]=[b.spur,a.spur];[a.platz,b.platz]=[b.platz,a.platz]}}}};
 let tausch=0;
 /* In deiner Spur bleibt genau dort ein Platz frei, wo du fährst. Rückst du vor, lässt sich der Fahrer vor dir rechts an dir vorbei zurückfallen */
 const loch=du=>{const q=(F.d-du-VERSATZ[1])/REIHE;if(q<-1.2||q>Math.ceil(dabei()/4)+1.2){F.luecke=null;return}if(F.luecke===null||Math.abs(q-F.luecke)>.7)F.luecke=Math.max(0,Math.round(q))};
 const weit=m=>(m.platz+(m.spur===1&&F.luecke!==null&&m.platz>=F.luecke?1:0))*REIHE+VERSATZ[m.spur];
 return F};
self.tempofeld={GRUPPEN,feld,sog,warten,WIND,DU};

/* ================= Zeichnen =================
   Ein einzelner Fahrer kostet sechs Zeichenaufrufe und eigene Knochen, das wäre für ein großes Feld zu viel. Hier teilen sich viele Fahrer eine Vorlage:
   Die Haltung für 24 Kurbelstellungen steht in einer kleinen Textur, die Grafikkarte sucht sich für jeden Fahrer die passende heraus. Trikots bekommen je Fahrer einen anderen Farbton.
   Ein Fahrer mehr kostet so nur eine Zeile Zahlen, kein Modell */
const BILDER=24,KNOCHEN=18; // 17 Knochen des Fahrers, dazu das Rad
const GLSL=`uniform highp sampler2D tKn;attribute vec3 kn;attribute vec3 rad;attribute vec3 akt;
mat4 knochen(float b,float f){float y=(f+.5)/${BILDER}.,x=b*3.;vec4 p=texture2D(tKn,vec2((x+.5)/${KNOCHEN*3}.,y)),q=texture2D(tKn,vec2((x+1.5)/${KNOCHEN*3}.,y)),r=texture2D(tKn,vec2((x+2.5)/${KNOCHEN*3}.,y));return mat4(p.x,q.x,r.x,0.,p.y,q.y,r.y,0.,p.z,q.z,r.z,0.,p.w,q.w,r.w,1.);}
mat4 haltung(){float f=floor(akt.x),t=akt.x-f,h=mod(f+1.,${BILDER}.);mat4 m=knochen(kn.x,f)*(1.-t)+knochen(kn.x,h)*t;if(kn.z>.004)m=m*(1.-kn.z)+(knochen(kn.y,f)*(1.-t)+knochen(kn.y,h)*t)*kn.z;return m;}
vec3 dreh(vec3 p){float w=akt.y*rad.z,c=cos(w),s=sin(w);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}`; // rad: Mitte des Laufrads (y, z) und 1 durch Halbmesser. akt: Kurbelstellung, gerollte Meter, Farbton
const einbau=(m,tex,hemd,tiefe)=>{const vor=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{vor?.call(m,s,r);s.uniforms.tKn={value:tex};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+GLSL+(hemd?'varying float vTon;':'')).replace('#include <beginnormal_vertex>',tiefe?'#include <beginnormal_vertex>':'mat4 hal_=haltung();vec3 objectNormal=mat3(hal_)*(rad.z>0.?dreh(normal):normal);')
   .replace('#include <begin_vertex>',(tiefe?'mat4 hal_=haltung();':'')+(hemd?'vTon=akt.z;':'')+'vec3 transformed=(hal_*vec4(rad.z>0.?dreh(position-vec3(0.,rad.xy))+vec3(0.,rad.xy):position,1.)).xyz;');
  if(hemd)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTon;').replace('#include <map_fragment>','#include <map_fragment>\n{vec3 k_=vec3(.57735);float c_=cos(vTon);diffuseColor.rgb=max(vec3(0.),diffuseColor.rgb*c_+cross(k_,diffuseColor.rgb)*sin(vTon)+k_*dot(k_,diffuseColor.rgb)*(1.-c_));}')};
 m.customProgramCacheKey=()=>'tempo'+(hemd?1:0)+(tiefe?1:0);return m};

self.tempogruppe=api=>{
const{T,S,C,cfg,save,ride,live,konto,el,$,rider,trikots,form,my,at,dirAt,slope,push,bend,put,seitlich,NAMES,Fein,stufen,say,sound,dec,coin,frei,warteBots,lossBots,dot,MAP,ende,tailM}=api;
const M4=new T.Matrix4(),O={g:new T.Object3D()},V=new T.Vector3(),K=new T.Sphere(new T.Vector3(),2.6),sicht=new T.Frustum(),P4=new T.Matrix4();O.g.rotation.order='YXZ';

/* Vorlagen: jede ist ein vollständiger Fahrer mit eigenem Gesicht, Trikot und Rad. Die erste trägt der Kapitän */
const HAUT=[['#f0c9a8','#a8743a'],['#7a4a30','#17130f'],['#e0ac86','#3a2a20'],['#d9a27c','#17130f'],['#e6b792','#c79a4a'],['#5a3524','#17130f'],['#c98f6b','#3a2a20'],['#f0c9a8','#8a2f1c'],['#b57a52','#17130f'],['#e6b792','#b9b4ab']];
const HEMD=[['uni',0xf2c23a,0x23272b],['ring',0x245fa8,0xf4f2ec],['streifen',0xf0b92c,0x1d3c48],['halb',0xd1402e,0x23272b],['wellen',0x2f8fb5,0xf4f2ec],['retro',0x15805f,0xf4f2ec],['karo',0xd96a8c,0xf4f2ec],['verlauf',0x5b3a96,0xe07b39],['gipfel',0x2f6f9a,0xf4f2ec],['ring',0xff7a2e,0x23272b],['uni',0xd8503e,0xf4f2ec],['kachel',0x245fa8,0xf4f2ec],['streifen',0x23272b,0x7fc4b8]];
const LACK=[0x23272b,0xf4f2ec,0xd1402e,0x245fa8,0xf0b92c,0x15805f,0x8a8f94,0x7fc4b8,0xd96a8c,0x5b3a96,0xe07b39,0x1d3c48],TON=[0,2.1,-2.1,1.05,-1.05,3.1,.5,-.5]; // Farbton in Bogenmaß
const wahl=(l,i)=>l[i%l.length];
const vorlagen=[];
const backe=i=>{const frau=i%2>0,[muster,j,a]=HEMD[i],[haut,haar]=wahl(HAUT,i*3),r=rider(j,a,wahl(LACK,i*5),haut,haar,{ph:0,muster,...frau?{figur:'frau',hair:wahl(['zopf','flecht','dutt','bob','kurz','zwei'],i>>1),k:.9+i%3*.035,wide:.94+i%4*.04}:{beard:i%6===4?'bart':'ohne',k:.96+i%5*.026,wide:.95+i%4*.06},fit:(i*7%10)/6-.5,
  helmet:wahl(['luft','aero','luft','basis'],i),kit:wahl(['eng','eng','basis','eng','weit'],i),lens:wahl(['dunkel','ohne','orange','blau','dunkel'],i),pose:wahl(['griff','griff','tief','griff','hoch'],i),frame:wahl(['allround','berg','aero','stahl'],i),wheel:wahl(['mittel','flach','hoch','basis'],i),flasche:wahl(['eine','zwei','ohne'],i),socken:wahl(['mittel','hoch','kurz'],i),shoe:i%3?'#f4f2ec':'#23272b'});
 return{frau,...am_stueck(vorlage(r))}};
/* Aus einem fertigen Fahrer eine Vorlage machen, in kleinen Schritten. Auch profis.js baut damit */
const am_stueck=g=>{for(;;){const q=g.next();if(q.done)return q.value}};
const vorlage=function*(r){
 const b=r.g.children[0],haeute=[],stuecke=[];r.g.updateMatrixWorld(true);const heim=new T.Matrix4().copy(b.matrixWorld).invert(),lampe=new T.Vector3();
 r.g.traverse(o=>{if(o.isSkinnedMesh)haeute.push(o);else if(o.material===tailM)o.getWorldPosition(lampe);else if(o.isMesh)stuecke.push(o)});
 const hemd=haeute.find(o=>!o.material.map?.userData.own),mensch=haeute.find(o=>o!==hemd),{bones,boneInverses}=mensch.skeleton;
 const F=new Float32Array(BILDER*KNOCHEN*12);
 for(let f=0;f<BILDER;f++){if(f%6===5)yield;if(f)r.step(1,0,60/BILDER);r.g.updateMatrixWorld(true);for(let k=0;k<KNOCHEN;k++){if(k<17)M4.multiplyMatrices(bones[k].matrixWorld,boneInverses[k]);else M4.copy(b.matrixWorld);const e=M4.elements,q=(f*KNOCHEN+k)*12;for(let z=0;z<3;z++)for(let s=0;s<4;s++)F[q+z*4+s]=e[s*4+z]}}
 const tex=new T.DataTexture(F,KNOCHEN*3,BILDER,T.RGBAFormat,T.FloatType);tex.needsUpdate=true;
 const sammle=teile=>{let n=0,m=0;for(const[g]of teile){n+=g.attributes.position.count;m+=g.index.count}
  const A={position:new Float32Array(n*3),normal:new Float32Array(n*3),color:new Float32Array(n*3),finish:new Float32Array(n*3),uv:new Float32Array(n*2),kn:new Float32Array(n*3),rad:new Float32Array(n*3)},ix=new Uint32Array(m);let v0=0,i0=0;
  for(const[g,mat,wheel]of teile){const a=g.attributes,c=a.position.count,nm=mat&&new T.Matrix3().getNormalMatrix(mat);
   for(let v=0;v<c;v++){const w=v0+v;V.fromBufferAttribute(a.position,v);if(mat)V.applyMatrix4(mat);V.toArray(A.position,w*3);V.fromBufferAttribute(a.normal,v);if(mat)V.applyMatrix3(nm).normalize();V.toArray(A.normal,w*3);
    for(let k=0;k<3;k++){A.color[w*3+k]=a.color?a.color.array[v*3+k]:1;A.finish[w*3+k]=a.finish?a.finish.array[v*3+k]:1}
    if(mat){A.uv[w*2]=504/512;A.uv[w*2+1]=.5;A.kn[w*3]=17;if(wheel)A.rad.set(wheel,w*3)}else{A.uv[w*2]=a.uv.getX(v);A.uv[w*2+1]=a.uv.getY(v);A.kn[w*3]=a.skinIndex.getX(v);A.kn[w*3+1]=a.skinIndex.getY(v);A.kn[w*3+2]=a.skinWeight.getY(v)}}
   for(let k=0;k<g.index.count;k++)ix[i0+k]=g.index.array[k]+v0;v0+=c;i0+=g.index.count}
  const g=new T.BufferGeometry();for(const k in A)g.setAttribute(k,new T.BufferAttribute(A[k],k==='uv'?2:3));g.setIndex(new T.BufferAttribute(ix,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.6);return g};
 yield;r.g.updateMatrixWorld(true);heim.copy(b.matrixWorld).invert();let umfang=2;
 const koerper=sammle([[mensch.geometry],...stuecke.map(o=>{const m=new T.Matrix4().multiplyMatrices(heim,o.matrixWorld),G=o.parent;if(G===b)return[o.geometry,m];const kw=G.scale.x,R=.34*kw;umfang=R*TAU;m.multiplyMatrices(new T.Matrix4().compose(G.position,new T.Quaternion(),G.scale),o.matrix);return[o.geometry,m,[G.position.y,G.position.z,1/R]]})]);
 yield;const stoff=sammle([[hemd.geometry]]);stoff.deleteAttribute('color');stoff.deleteAttribute('finish');
 einbau(mensch.material,tex,false);einbau(hemd.material,tex,true);
 const tief=einbau(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),tex,false,true);
 /* Je Entfernung eine gröbere Form, früher als bei den anderen Fahrern, weil hier viele ganz nah sind */
 const formen=[];for(const[g,m]of[[koerper,mensch.material],[stoff,hemd.material]]){yield;formen.push({m,S:stufen(g,[.013,.028,.055],true)})}
 return{umfang,lampe,formen,tief,netze:null,platz:0}};
/* Netze für bis zu n Fahrer je Vorlage */
const netze=(q,n)=>{if(q.platz>=n)return;if(q.netze)for(const l of q.netze)for(const o of l.o){S.remove(o);o.dispose()}q.platz=n;
 q.netze=[0,1,2,3].map(s=>{const akt=new T.InstancedBufferAttribute(new Float32Array(n*3),3);akt.setUsage(T.DynamicDrawUsage);let lage=null;
  const o=q.formen.map(({m,S:F})=>{const f=F[Math.min(s,F.length-1)],g=new T.BufferGeometry();for(const k in f.g.attributes)if(k!=='akt')g.setAttribute(k,f.g.attributes[k]);g.setIndex(f.g.index);g.boundingSphere=f.g.boundingSphere;g.setAttribute('akt',akt);
   const I=new T.InstancedMesh(g,m,n);if(lage)I.instanceMatrix=lage;else{lage=I.instanceMatrix;lage.setUsage(T.DynamicDrawUsage)}I.count=0;I.visible=false;I.castShadow=true;I.customDepthMaterial=q.tief;I.frustumCulled=false;I.matrixAutoUpdate=false;S.add(I);return I});
  return{o,akt,lage,n:0,ab:Math.max(...q.formen.map(({S:F})=>F[Math.min(s,F.length-1)].zelle))}})};
let lichter=null;

/* ================= Die Gruppe ================= */
let G=null,art=null,kapitaen='',warZu=false,mit=0,weg=0,bonus=0,laut=false,punkte=[],schnitt=0,warnung=0,holt=false;
const treu=()=>schnitt/cfg.kg/(art?.wkg||1);
const AUTO=()=>[12,20,30,50,60][Fein.detail],groesse=()=>cfg.gruppeN||AUTO();
const benenne=()=>{const da=NAMES.map(l=>[...l].sort(()=>Math.random()-.5));for(const m of G.M){m.name=(da[+m.v_.frau].pop()||da[+!m.v_.frau].pop()||'Gast');m.ton=m.i?TON[(m.i/vorlagen.length|0)%TON.length]:0}};
const VOR=()=>Fein.detail<2?8:HEMD.length; // auf langsamen Geräten weniger verschiedene Gesichter, das spart Speicher und Zeichenaufrufe
const fertig=()=>vorlagen.length>=VOR();
const verteile=()=>{const n=vorlagen.length;G.M.forEach(m=>m.v_=vorlagen[m.i?1+(m.i-1)%(n-1):0]);for(const q of vorlagen)netze(q,G.M.filter(m=>m.v_===q).length);benenne();
 G.M[0].fest=true;const p=G.M.find(m=>m.spur===2&&m.platz===1);if(p){[p.spur,p.platz,G.M[0].spur,G.M[0].platz]=[G.M[0].spur,G.M[0].platz,2,1]} // der Kapitän fährt weit vorn, wo du ihn siehst
 G.M[0].name=kapitaen};
const KAP={kaffee:'Momo',genuss:'Ferdi',abend:'Juna',wind:'Kalle',zug:'Ronja',kante:'Mattis',ziegen:'Smilla',reisser:'Bosse'};
const bau=()=>{G=self.tempofeld.feld(groesse(),art.wkg);while(!fertig())vorlagen.push(backe(vorlagen.length));verteile();stelle(ride.d+15)};
const stelle=d=>{G.stelle(Math.min(d,ende()-5),Math.max(ride.v,3),ride.d);mit=weg=bonus=0;laut=false;schnitt=art.wkg*cfg.kg;holt=false;warteBots(true,true)};
const an=()=>!!art&&!!G&&frei();
const vorn=()=>G.d-ride.d,abstand=()=>{const v=vorn();return v<0?v:v>G.lang?v-G.lang:0}; // negativ: du bist vor der Gruppe, positiv: dahinter
const verbirg=()=>{for(const q of vorlagen)for(const l of q.netze||[])for(const o of l.o)o.visible=false;if(lichter)lichter.visible=false;$('tempo').hidden=true;mitte.style.display='none'};
const mitte=dot(52,'#8be04e');mitte.style.display='none';
const loes=()=>{G=null;verbirg();lossBots()};
const waehle=(id,still)=>{const neu=self.tempofeld.GRUPPEN.find(g=>g.id===id)||null;if(neu===art&&(!neu||G?.M.length===groesse()))return;art=neu;cfg.gruppe=neu?.id||'';if(!still)save();
 if(!neu)return loes();kapitaen=KAP[neu.id];if(G){verbirg();for(const q of vorlagen)q.platz&&(q.platz=0)}bau();if(!live.trainer&&!still)api.watt(Math.round(neu.wkg*cfg.kg/5)*5)};
const tick=(dt,w)=>{if(!an()){if(G&&!warZu){warZu=true;verbirg();lossBots()}return}
 if(warZu){warZu=false;stelle(ride.d+15)}
 schnitt+=(w-schnitt)*Math.min(1,dt/30);const v=vorn();if(Math.abs(v)>2500)return; // so weit weg wartet sie, bis du dich wieder anschließt
 const wo=clamp(ride.d,G.d-G.lang,G.d),g=slope(wo),lage=my();
 if(!cfg.gruppeN&&G.M.length>AUTO())G.schrumpfe(AUTO());
 const p=G.druck(dt,g,self.tempofeld.warten(v,G.lang,treu()));G.v=push(G.v,p*cfg.kg,lage.mass,g,lage.cda*self.tempofeld.WIND,dt,lage.crr);if(holt&&(v>10||v<-200))holt=false;if(holt&&ride.t<60)G.v=Math.min(G.v,ride.v+1.2); // beim Losfahren rollt sie langsam heran, statt an dir vorbeizuziehen
 G.d=Math.min(G.d+(G.v+(holt?1.3:0))*dt,ende()); // gerechnet mit deinem Gewicht und deinem Rad: Wer dieselben Watt je Kilogramm tritt, bleibt dran, egal wie schwer er ist
 G.ordne(dt,ride.d,ride.v);const roll=slope(ride.d)<-3;for(const m of G.M){if(!roll)m.ph=(m.ph+m.takt/60*dt)%1;m.roll%=m.v_.umfang}
 const ab=abstand();warteBots(Math.abs(ab)<400);
 if(ab>-8&&ab<12){mit+=dt;weg=0;laut=false;if(mit>=300*(bonus+1)){bonus++;const c=konto.earn(Math.min(25,5+bonus*5),'Tempogruppe '+art.name);sound.ping('schritt');say(bonus*5+' Minuten in der Gruppe!'+(c?' +'+coin(c)+'.':live.trainer?'':' Münzen gibt es nur mit Trainer.'),5000)}}
 else if((weg+=dt)>30&&(mit||bonus)){mit=bonus=0}
 if(ab>12&&!laut&&ride.t>15){laut=true;if(ride.t-warnung>60){warnung=ride.t;say('Du verlierst die Gruppe! Tritt etwas mehr, im Windschatten wird es wieder leichter.',6000)}}
};
const anschliessen=()=>{if(!G)return;G.stelle(ride.d-25,ride.v+1,ride.d);mit=weg=bonus=0;laut=false;G.t=0;G.arbeit=0;holt=true;warteBots(true);say('Die Gruppe kommt von hinten. Lass sie heran und häng dich rein!',5000)};
$('teGo').onclick=()=>{anschliessen();$('teGo').blur()};
/* Anzeige während der Fahrt */
const tafel=()=>{if(!an()||api.lobby){$('tempo').hidden=true;return}const ab=abstand(),fern=Math.abs(ab)>60,n=1+G.M.filter(m=>m.d>ride.d).length;$('tempo').hidden=!!self.turnOpen;
 $('teT').textContent=art.name+' '+dec(art.wkg)+' W/kg';$('teG').textContent='Gruppe '+dec(G.jetzt)+' · Du '+dec(schnitt/cfg.kg);
 $('teP').textContent=ab>12?Math.round(ab)+' m hinter der Gruppe':ab<-8?Math.round(-ab)+' m vor der Gruppe':'Platz '+n+' von '+(G.M.length+1);
 $('teP').className=ab>12?'raus':'';$('teB').hidden=!fern;
 const q=Math.min(1,(mit-300*bonus)/300);$('teBar').style.left=(fern?0:q*100)+'%'};
/* Karte und Rangliste */
const karte=(p,k)=>{const da=an()&&!api.lobby;mitte.style.display=da?'':'none';if(da){const q=p(G.d-G.lang/2);mitte.setAttribute('cx',q.x*k);mitte.setAttribute('cy',q.z*k)}};
const liste=()=>an()&&Math.abs(abstand())<400?G.M.map(m=>[m.i?m.name:m.name+' ★',m.d,m.v,G.jetzt]):null;

/* Bild: Wer außerhalb des Blicks fährt, wird nicht gezeichnet. Die Nächsten bekommen die feine Form, auf langsamen Geräten nur die Allernächsten */
const male=(auge,dt,du=ride.d,tempo=ride.v,schau=false)=>{for(const q of vorlagen)for(const l of q.netze||[])l.n=0;let z=0;punkte.length=0;
 if(!schau&&(!an()||api.garage||Math.abs(abstand())>330))return verbirg();
 P4.multiplyMatrices(C.projectionMatrix,M4.copy(C.matrixWorld).invert());sicht.setFromProjectionMatrix(P4);const e=[.003,.0022,.0018,.0015,.0012][Fein.detail],steht=(schau||!api.lobby)&&tempo>0?Math.min(1,tempo/5):0,schluss=schau?1/0:api.schluss();
 for(const m of G.M){const g=m.d-du;if(g<-60||g>320||m.d<0&&schluss<1/0||m.d>schluss||!schau&&(api.fern||api.lobby&&g>-2.5))continue; // auf der Startseite steht die Gruppe hinter dir. fern: Du stehst am Straßenrand, sie kommt erst beim Losfahren
  at(m.d,K.center);K.center.y+=1.1;const d=K.center.distanceTo(auge);if(!sicht.intersectsSphere(K)||d<1.5||!schau&&api.vorn&&(d<2.9||g>-.6&&g<5))continue; // wer direkt vor der Kamera fährt, würde alles verdecken. api.vorn: Sie steht bei einem Emote vor dir
  const w=seitlich(m,m.d,m.x,m.v,dt);put(O,m.d,w.x,d<70?bend(m.d,m.v)*steht+w.neig:0,w.gier);O.g.updateMatrix();const N=m.v_.netze;let s=3;while(s>0&&d<N[s].ab/e)s--;const l=N[s],i=l.n++;O.g.matrix.toArray(l.lage.array,i*16);const a=l.akt.array;a[i*3]=Math.min(BILDER-.001,m.ph*BILDER);a[i*3+1]=m.roll;a[i*3+2]=m.ton;
  punkte.push([O.g.position.x,O.g.position.y,O.g.position.z,O.g.rotation.x,O.g.rotation.y]);
  if(tailM.visible){lichter??=licht();if(z<lichter.instanceMatrix.count)lichter.setMatrixAt(z++,P4.copy(O.g.matrix).multiply(M4.makeTranslation(m.v_.lampe.x,m.v_.lampe.y,m.v_.lampe.z)))}}
 for(const q of vorlagen)for(const l of q.netze||[]){for(const o of l.o){o.count=l.n;o.visible=l.n>0}if(l.n){l.lage.needsUpdate=l.akt.needsUpdate=true}}
 if(lichter){lichter.count=z;lichter.visible=z>0;lichter.instanceMatrix.needsUpdate=true}};
/* Für den Leistungstest: ein eigenes Feld in voller Größe vor dem Meter du, ohne die Gruppe der Fahrt anzufassen. auge null räumt es weg */
let probe=null;const vorfuehren=(auge,dt,du,v)=>{if(!auge){if(probe)verbirg();probe=null;return}const alt=G;
 try{if(probe)G=probe;else{G=probe=self.tempofeld.feld(AUTO(),2.4);while(!fertig())vorlagen.push(backe(vorlagen.length));const k=kapitaen;verteile();kapitaen=k;G.stelle(du+16,v,du)}
  G.d+=v*dt;G.v=v;G.ordne(dt,du,v);for(const m of G.M){m.ph=(m.ph+m.takt/60*dt)%1;m.roll%=m.v_.umfang}male(auge,dt,du,v,true)}finally{G=alt}};
const licht=()=>{const l=new T.InstancedMesh(new T.SphereGeometry(.028,6,5),tailM,120);l.frustumCulled=false;S.add(l);return l};

/* ================= Auswahl ================= */
const kmh=g=>{const m=my();let v=8;for(let i=0;i<60;i++)v=push(v,g.wkg*cfg.kg,m.mass,0,m.cda*self.tempofeld.WIND,.6,m.crr);return v*3.6};
const haerte=g=>{const q=g.wkg*cfg.kg/cfg.ftp;return q<.56?['Sehr locker',0]:q<.7?['Locker',1]:q<.84?['Zügig',2]:q<1?['Hart',3]:q<1.12?['An deiner Grenze',4]:['Zu schnell für dich',5]};
const zeige=()=>{const passt=self.tempofeld.GRUPPEN.reduce((a,b)=>Math.abs(b.wkg*cfg.kg/cfg.ftp-.68)<Math.abs(a.wkg*cfg.kg/cfg.ftp-.68)?b:a);
 $('teInfo').textContent='Fahr in einer großen Gruppe mit. Sie hält im Durchschnitt ihre Watt je Kilogramm, das Tempo schwankt dabei wie bei einer echten Ausfahrt. Im Windschatten bleibst du mit derselben Leistung dran.';
 const knopf=(g,b)=>{const e=el('button',{type:'button',className:'pick tg',onclick(){waehle(g?.id||'');$('dTempo').close();api.neu()}},...b);e.setAttribute('aria-pressed',(art?.id||'')===(g?.id||''));return e};
 $('teList').replaceChildren(knopf(null,[el('span',{},el('b',{textContent:'Ohne Gruppe'}),el('small',{textContent:'Du triffst unterwegs einzelne Mitfahrer'}))]),
  ...self.tempofeld.GRUPPEN.map(g=>{const[t,s]=haerte(g);return knopf(g,[el('span',{},el('b',{textContent:g.name}),el('small',{textContent:Math.round(g.wkg*cfg.kg)+' Watt für dich, etwa '+Math.round(kmh(g))+' km/h in der Ebene'}),el('small',{className:'hart h'+s,textContent:t+(g===passt?', passt gut zu dir':'')})),el('strong',{},dec(g.wkg),el('small',{textContent:'W/kg'}))])}));
 $('teN').replaceChildren(...[0,20,50,80].map(n=>{const b=el('button',{type:'button',textContent:n||'Automatisch, '+AUTO(),onclick(){cfg.gruppeN=n;save();if(art)waehle(art.id);zeige();$('teN').children[[0,20,50,80].indexOf(n)].focus()}});b.setAttribute('aria-pressed',(cfg.gruppeN||0)===n);return b}));
 $('teFein').textContent='Gerechnet mit '+dec(cfg.kg,cfg.kg%1?1:0)+' kg und '+cfg.ftp+' Watt Schwellenleistung. Alle 5 Minuten in der Gruppe gibt es Münzen, von Mal zu Mal mehr.'};
const oeffne=()=>{zeige();$('dTempo').showModal()};
if(cfg.gruppe)waehle(cfg.gruppe,true);
return{werk:{vorlage,netze,BILDER},waehle,tick,male,vorfuehren,tafel,karte,liste,oeffne,anschliessen,mitte,punkte,treu,stelle(){if(G&&frei())stelle(ride.d+15)},
 /* Ist schon jemand über den Punkt d hinaus, ist die Richtung an der Kreuzung entschieden */
 vorbei:d=>an()&&Math.abs(abstand())<330&&G.d>d,
 get gruppe(){return art},get feld(){return G},get aktiv(){return an()},get nah(){return an()&&Math.abs(abstand())<400},get drin(){return an()&&Math.abs(abstand())<12},get vorlagen(){return vorlagen},
 get sog(){if(!an())return 1;const v=vorn();return v>G.lang?v-G.lang<10?.7:1:self.tempofeld.sog(v)},
 kurz:()=>art?art.name+', '+dec(art.wkg)+' W/kg, '+groesse()+' Fahrer':'Ohne'}};
}
