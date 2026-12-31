/* Tiere der Unterwasserwelt: fünf Arten Fische in Schwärmen, Mantarochen, Buckelwale und Quallen.
   Jeder Schwarm und jedes große Tier hat einen festen Platz neben der Röhre und schwimmt dort eine geschlossene Runde. Der Ort hängt nur von der Uhr ab, nie vom Fahrer, deshalb kann nichts springen.
   Fische und Quallen bewegt allein die Grafikkarte. Gezeichnet wird, was näher ist als die Sicht im Wasser.
     self.meerestiere(api)  liefert {bau(q),frame(e,t)}
   bau(q): Liste kleiner Arbeiten für ein Straßenstück. frame: große Tiere bewegen, Fernes ausblenden */
/* Werkzeug für Formen aus gekrümmten Gittern, auch für riff.js */
self.meerform=T=>{const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const netz=()=>{const p=[],c=[],ix=[];return{p,c,ix,punkt(x,y,z,f){p.push(x,y,z);c.push(...f);return p.length/3-1},
 gitter(n,m,f,zu=false){const o=p.length/3;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)this.punkt(...f(i/n,j/m));for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=o+i*(m+1)+j,b=a+1,d=a+m+1,e=d+1;zu?ix.push(a,d,b,b,d,e):ix.push(a,b,d,b,e,d)}return this},
 fertig(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
  // Punkte am selben Ort bekommen dieselbe Richtung, sonst sieht man die Naht
  const N=g.attributes.normal,sum=new Map(),k=i=>p.slice(i*3,i*3+3).map(v=>Math.round(v*2e3)).join();for(let i=0;i<N.count;i++){const s=sum.get(k(i))||[0,0,0];s[0]+=N.getX(i);s[1]+=N.getY(i);s[2]+=N.getZ(i);sum.set(k(i),s)}
  for(let i=0;i<N.count;i++){const s=sum.get(k(i)),l=Math.hypot(...s);if(l>.3)N.setXYZ(i,s[0]/l,s[1]/l,s[2]/l)}return g}}};
/* Weiche Kurve durch Stützstellen [t,a,b,…], t aufsteigend */
const kurve=l=>t=>{let i=0;while(i<l.length-2&&t>l[i+1][0])i++;const a=l[Math.max(0,i-1)],b=l[i],c=l[i+1],d=l[Math.min(l.length-1,i+2)],h=c[0]-b[0],u=clamp((t-b[0])/h,0,1);
 return b.slice(1).map((v,k)=>{k++;const m0=(c[k]-a[k])/(c[0]-a[0])*h,m1=(d[k]-b[k])/(d[0]-b[0])*h,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*v+(u3-2*u2+u)*m0+(3*u2-2*u3)*c[k]+(u3-u2)*m1})};
return{netz,kurve,mix,clamp}};

self.meerestiere=({T,herde,nahe,amKnoten,ground,rnd,WEITE,Fein})=>{
const PI=Math.PI,V3=T.Vector3,{netz,kurve,mix,clamp}=self.meerform(T),zeit={value:0},zufall=s=>{const z=()=>(s=s*16807%2147483647)/2147483647;z();z();return z}; // eigene Würfel für Späteres

/* ================= Formen ================= */
const farbe=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},mische=(a,b,t)=>a.map((v,i)=>mix(v,b[i],clamp(t,0,1)));
/* Rumpf aus Ringen quer zu z. Stützstellen: z, Rücken y, Bauch y, halbe Breite */
const rumpf=(g,l,n,m,f)=>{const k=kurve(l),z0=l[0][0],z1=l.at(-1)[0];return g.gitter(n,m,(u,v)=>{const z=mix(z0,z1,.5-.5*Math.cos(u*PI)),[o,b,w]=k(z),a=v*2*PI,s=Math.sin(a),y=(o+b)/2+(o-b)/2*Math.cos(a);return[w*Math.sign(s)*Math.abs(s)**.9,y,z,f(z,Math.cos(a))]},true)};
let flach=1; // Achse, in der eine Flosse dünn ist
/* Flosse als dünner Körper: Wurzel bis Spitze, je Stützstelle Vorderkante und Hinterkante */
const flosse=(g,vorn,hinten,dick,n,f,m=4)=>{const a=kurve(vorn),b=kurve(hinten);for(const s of[1,-1])g.gitter(n,m,(u,v)=>{const p=a(u),q=b(u),d=dick*(1-u*.8)*Math.sqrt(Math.max(0,Math.sin(v**.7*PI)))*s,e=p.map((w,i)=>mix(w,q[i],v));return[...e.map((w,i)=>w+(i===flach?d:0)),f(u,v,s)]},s<0)};

const fisch=(a,fein)=>{const g=netz(),c=farbe(a.c),bauch=farbe(a.bauch),fl=farbe(a.fl);
 rumpf(g,a.leib,fein?13:7,fein?12:6,(z,o)=>mische(c,bauch,.45-o*.75));
 const blatt=(l,n)=>g.gitter(n,1,(u,v)=>{const p=kurve(l)(u);return[0,v?p[2]:p[1],v?p[3]:p[0],mische(fl,c,v?0:.5)]});
 for(const l of a.saum)blatt(l.map(([t,z,y,Y,Z])=>[t,z,y,Y,Z]),fein?8:4);
 // Schwanz: zwei Lappen, dazwischen der Einschnitt
 const[sz,sh,sb,se]=a.schwanz;g.gitter(fein?8:4,2,(u,v)=>{const y=(u*2-1),k=Math.abs(y);return[0,mix(y*sh*.22,y*sh,v**.8),sz-v*mix(se,sb,k**1.3),mische(c,fl,v*2)]});
 if(fein)for(const s of[-1,1])g.gitter(3,2,(u,v)=>{const w=(v-.5)*(.05+.12*u);return[s*(a.brust[0]+.13*u),a.brust[1]-.05*u+w,a.brust[2]-.14*u-Math.abs(v-.5)*.03*u,fl]});
 return g.fertig()};

const tau=(a,b,z)=>`smoothstep(${a}-.006,${a}+.006,${z})*(1.-smoothstep(${b}-.006,${b}+.006,${z}))`;
/* Fische, Länge 1, Kopf bei z=.5. auge: z,y,Größe. bild: Zeichnung auf der Haut in GLSL, p Ort am Fisch, c Farbe */
const FISCHE=[
 {n:18,k:.9,A:11,B:6,v:1.1,hoch:[1.2,3.5],streu:[.55,.2,1.1],c:'#ff7a14',bauch:'#ffa040',fl:'#ff8a1c',auge:[.36,.035,.03],iris:'vec3(.9,.35,.05)',
  leib:[[-.36,.05,-.05,.016],[-.24,.085,-.08,.035],[0,.175,-.165,.085],[.2,.18,-.165,.1],[.36,.125,-.115,.082],[.45,.07,-.07,.055],[.49,.02,-.03,.026],[.5,-.004,-.008,.006]],
  saum:[[[0,.24,.15,.17,.2],[.3,.12,.15,.255,.06],[.55,-.02,.14,.2,-.06],[.75,-.12,.11,.23,-.2],[1,-.24,.07,.1,-.31]],[[0,.02,-.15,-.17,-.02],[.5,-.1,-.12,-.24,-.18],[1,-.24,-.07,-.1,-.3]]],schwanz:[-.33,.14,.13,.18],brust:[.085,-.04,.2],
  bild:`float k=p.y*p.y*1.6;float b=${tau('.2','.275','p.z+k')}+${tau('-.085','.02','p.z+k*.5-max(0.,.05-abs(p.y))*.9')}+${tau('-.3','-.245','p.z')};float r=${tau('.175','.3','p.z+k')}+${tau('-.115','.05','p.z+k*.5-max(0.,.05-abs(p.y))*.9')}+${tau('-.325','-.22','p.z')};float s=smoothstep(.2,.235,abs(p.y))+1.-smoothstep(-.475,-.45,p.z);c=mix(mix(c,vec3(.012),clamp(r+s,0.,1.)),vec3(.92),clamp(b,0.,1.)*(1.-clamp(s,0.,1.)));`},
 {n:18,k:.95,A:16,B:8,v:1.5,hoch:[2.5,6],streu:[.55,.22,1.8],c:'#ffd400',bauch:'#ffe23c',fl:'#ffc800',auge:[.33,.06,.024],iris:'vec3(.85,.6,.02)',
  leib:[[-.36,.035,-.035,.012],[-.27,.09,-.085,.022],[-.05,.235,-.22,.05],[.12,.245,-.215,.062],[.28,.16,-.13,.055],[.4,.05,-.045,.034],[.47,.012,-.03,.02],[.5,-.004,-.018,.005]],
  saum:[[[0,.24,.18,.2,.22],[.3,.1,.23,.35,.02],[.7,-.12,.18,.36,-.2],[1,-.3,.07,.14,-.35]],[[0,.12,-.19,-.21,.1],[.5,-.06,-.21,-.34,-.14],[1,-.3,-.07,-.13,-.35]]],schwanz:[-.34,.17,.17,.12],brust:[.055,-.01,.2],
  bild:`c=mix(c,vec3(.95),${tau('-.345','-.28','p.z')}*(1.-smoothstep(.008,.02,abs(p.y))));c*=.93+.07*sin(p.y*150.);`},
 {n:18,k:.92,A:15,B:8,v:1.7,hoch:[1.8,5],streu:[.6,.22,1.6],c:'#1c4fe0',bauch:'#3a74f4',fl:'#1a48d0',auge:[.35,.05,.024],iris:'vec3(.02,.05,.2)',
  leib:[[-.37,.04,-.04,.014],[-.25,.085,-.08,.028],[-.02,.19,-.18,.06],[.16,.195,-.175,.07],[.32,.13,-.11,.06],[.43,.055,-.055,.038],[.5,-.002,-.02,.006]],
  saum:[[[0,.26,.15,.165,.24],[.3,.1,.185,.265,.04],[.7,-.14,.13,.22,-.2],[1,-.31,.065,.1,-.35]],[[0,.08,-.16,-.175,.06],[.5,-.1,-.15,-.23,-.16],[1,-.31,-.065,-.1,-.35]]],schwanz:[-.35,.19,.19,.1],brust:[.062,-.03,.19],
  bild:`float o=length((p.zy-vec2(.03,.0))*vec2(1.,1.7));float d=(1.-smoothstep(.0,.012,abs(p.y-.075+.25*p.z*p.z)-(.075-.09*abs(p.z))))*step(p.z,.36);d=max(d,${tau('.125','.2','o')}*step(p.z,.1)*step(-.3,p.z));d=max(d,smoothstep(.215,.235,abs(p.y))*step(-.34,p.z));c=mix(c,vec3(.006,.008,.03),clamp(d,0.,1.));float g=1.-smoothstep(-.35+.55*abs(p.y),-.33+.55*abs(p.y),p.z);c=mix(c,vec3(1.,.72,.02),g*(1.-smoothstep(.145,.155,abs(p.y))));`},
 {n:44,k:.8,A:26,B:11,v:2.6,hoch:[4,11],streu:[.5,.2,2],c:'#8fb4c4',bauch:'#eef6f8',fl:'#9fb4bc',auge:[.4,.012,.022],iris:'vec3(.85)',
  leib:[[-.39,.02,-.02,.01],[-.25,.045,-.05,.024],[0,.085,-.105,.045],[.2,.088,-.1,.052],[.36,.06,-.066,.042],[.46,.025,-.032,.022],[.5,-.002,-.008,.005]],
  saum:[[[0,.06,.08,.085,.05],[.35,.0,.082,.17,-.05],[1,-.12,.062,.075,-.13]],[[0,-.14,-.075,-.08,-.15],[.4,-.19,-.06,-.105,-.23],[1,-.3,-.038,-.045,-.31]]],schwanz:[-.38,.15,.17,.05],brust:[.045,-.035,.24],
  bild:`c=mix(vec3(.035,.10,.16),c,1.-smoothstep(.01,.05,p.y));c=mix(c,vec3(.9,.72,.18),${tau('.0','.022','p.y')}*step(-.36,p.z));c*=.9+.16*sin(p.z*120.)*sin(p.y*170.);`},
 // Laternenfisch der Tiefsee: dunkel, mit leuchtenden Punkten am Bauch
 {n:26,k:.62,A:13,B:7,v:.9,hoch:[1.6,5],streu:[.7,.35,1.8],c:'#1a2a3c',bauch:'#24405a',fl:'#20384c',auge:[.37,.03,.05],iris:'vec3(.2,.8,.9)',
  leib:[[-.38,.025,-.025,.01],[-.25,.06,-.06,.026],[0,.13,-.13,.055],[.2,.145,-.14,.072],[.36,.12,-.12,.07],[.46,.06,-.075,.045],[.5,0,-.03,.01]],
  saum:[[[0,.1,.13,.14,.08],[.4,-.02,.125,.23,-.07],[1,-.18,.085,.1,-.2]],[[0,-.04,-.115,-.12,-.05],[.4,-.12,-.1,-.17,-.17],[1,-.28,-.05,-.06,-.29]]],schwanz:[-.37,.14,.15,.06],brust:[.06,-.03,.2],
  bild:'',ende:`{vec3 p=vO;float o=length(vec2((fract(p.z*9.)-.5)/9.,p.y+.085-.2*p.z*p.z));outgoingLight+=vec3(.15,1.,1.1)*(1.-smoothstep(.012,.024,o))*step(-.34,p.z)*step(p.z,.4)*1.6;outgoingLight+=vec3(.1,.7,.8)*(1.-smoothstep(.02,.05,length(p.zy-vec2(.37,.03))))*.7;}`},
 // Napoleonfisch: wenige, große, mit Stirnbuckel (eigen: würfelt für sich, damit die übrigen Orte bleiben)
 {eigen:true,n:3,k:2.3,A:13,B:5,v:.75,hoch:[2.5,5],streu:[.6,.35,1.5],c:'#1f8a8c',bauch:'#8fd0a4',fl:'#2a62b0',auge:[.34,.07,.028],iris:'vec3(.9,.55,.1)',
  leib:[[-.36,.08,-.075,.025],[-.24,.13,-.12,.05],[-.02,.22,-.2,.095],[.18,.23,-.19,.105],[.29,.25,-.15,.092],[.36,.23,-.115,.075],[.43,.1,-.085,.055],[.5,-.02,-.05,.014]],
  saum:[[[0,.14,.2,.22,.08],[.4,-.08,.21,.3,-.18],[1,-.27,.11,.2,-.36]],[[0,.0,-.19,-.21,-.04],[.5,-.14,-.16,-.25,-.23],[1,-.27,-.11,-.16,-.34]]],schwanz:[-.33,.14,.13,.1],brust:[.1,-.05,.16],
  bild:`float m=sin(p.y*95.+sin(p.z*38.)*2.2)*sin(p.z*70.);c*=.86+.24*smoothstep(-.2,.6,m);float l=1.-smoothstep(.01,.022,abs(sin((p.y-.05)*34.+p.z*13.)*.04))*step(.24,p.z);c=mix(c,vec3(.02,.05,.2),(1.-smoothstep(.006,.016,abs(p.y-.07+(p.z-.34)*.7)))*step(.2,p.z)*step(p.z,.33));c=mix(c,vec3(.5,.62,.12),smoothstep(.3,.45,p.z)*.35);`}];
/* Was in welchem Thema schwimmt. fische: Arten der Reihe nach, wal, rochen, quallen: jeder wievielte Platz */
const THEMEN={riff:{kroete:5,gross:6,fische:[0,1,2,3],wal:16,rochen:5,quallen:6},tang:{kroete:7,gross:8,fische:[3,0,3,1],wal:0,rochen:6,quallen:0},stadt:{kroete:8,gross:7,fische:[1,2,3],wal:0,rochen:4,quallen:9},graben:{fische:[4],wal:0,rochen:0,quallen:2},wrack:{kroete:7,gross:5,fische:[3,2,3],wal:11,rochen:4,quallen:9}};

const rochen=()=>{const g=netz(),dkl=farbe('#1d2f42'),hl=farbe('#eef3f2'),vk=kurve([[0,1.05],[.16,1.02],[.3,.78],[.6,.3],[.85,-.25],[1,-.75]]),hk=kurve([[0,-1.15],[.14,-1.05],[.35,-.72],[.65,-.62],[.9,-.78],[1,-.8]]),dk=kurve([[0,.27],[.14,.25],[.3,.15],[.6,.06],[1,.006]]);
 for(const s of[1,-1])g.gitter(26,9,(u,v)=>{const x=u*2-1,k=Math.abs(x),w=v**1.35,z=mix(vk(k)[0],hk(k)[0],w),d=dk(k)[0]*Math.sqrt(Math.max(0,Math.sin(v**.62*PI)));return[x*2.7,(s>0?1:.72)*d*s,z,s>0?dkl:mische(hl,dkl,(k-.72)*3+(w>.9?.5:0))]},s<0);
 // Kopfflossen links und rechts vom Maul, Rückenflosse, Schwanz
 for(const s of[-1,1])g.gitter(6,3,(u,v)=>[s*(.5-.12*u*u+(v-.5)*.05),.02-.16*u+(v-.5)*(.26-.12*u),.9+.62*u,mische(dkl,hl,(1-v)*.7)]);
 g.gitter(4,1,(u,v)=>[0,.12+v*.2*Math.sin(u*PI*.8+.2),-.75-u*.32-v*.08,dkl]);g.gitter(8,5,(u,v)=>{const r=.035*(1-u*.8);return[Math.sin(v*2*PI)*r,.03+Math.cos(v*2*PI)*r,-1.05-u*2.3,dkl]},true);
 for(const s of[-1,1])g.gitter(5,7,(u,v)=>{const a=u*PI,b=v*2*PI;return[s*.56+Math.sin(a)*Math.cos(b)*.06,.03+Math.cos(a)*.06,.92+Math.sin(a)*Math.sin(b)*.07,[.01,.01,.012]]});
 return g.fertig()};

const wal=()=>{const g=netz(),ob=farbe('#2b4356'),un=farbe('#c9d6da'),fl=farbe('#dfe8ea');
 rumpf(g,[[-8.6,.28,-.22,.14],[-7.4,.42,-.4,.26],[-5,.85,-.85,.62],[-2,1.45,-1.6,1.4],[1,1.75,-2.05,1.95],[4,1.65,-2.15,2.05],[6.4,1.15,-1.75,1.6],[8.3,.6,-1.05,.98],[9.4,.2,-.5,.42],[9.7,-.1,-.2,.08]],34,24,(z,o)=>mische(ob,un,z>-3?(-o-.18)*5:(-o-.75)*4));
 for(const s of[-1,1]){flach=1; // lange Brustflossen, unten hell
  flosse(g,[[0,s*1.5,-1.05,4.3],[.3,s*2.9,-1.5,4.1],[.7,s*4.6,-1.95,3],[1,s*5.7,-2.1,1.7]],[[0,s*1.5,-1.15,2.7],[.3,s*2.8,-1.55,2.75],[.7,s*4.3,-2,2],[1,s*5.6,-2.1,1.5]],.16,10,(u,v,o)=>o*s>0?mische(ob,fl,v<.12?.6:.1):fl);
  flosse(g,[[0,0,.05,-7.7],[.3,s*1,.08,-8.05],[.7,s*2.2,.1,-8.8],[1,s*3,.06,-9.8]],[[0,0,.05,-9.1],[.3,s*1,.08,-9.35],[.7,s*2.1,.1,-9.65],[1,s*2.98,.06,-9.95]],.12,9,(u,v,o)=>o*s>0?ob:mische(fl,ob,v*.8));
  g.gitter(6,8,(u,v)=>{const a=u*PI,b=v*2*PI;return[s*(1.5+Math.sin(a)*Math.cos(b)*.1),-.62+Math.cos(a)*.12,6.55+Math.sin(a)*Math.sin(b)*.15,[.01,.012,.015]]})}
 flach=0;flosse(g,[[0,0,1.2,-2.2],[.5,0,1.62,-2.85],[1,0,1.95,-3.6]],[[0,0,.9,-4.3],[.5,0,1.4,-3.95],[1,0,1.9,-3.75]],.13,5,()=>ob);
 // Höcker auf dem Kopf
 for(const[x,y,z]of[[0,1.05,7.1],[0,.82,7.9],[0,.55,8.7],[.5,.85,7.4],[-.5,.85,7.4],[.45,.6,8.2],[-.45,.6,8.2],[.85,.35,7.8],[-.85,.35,7.8]])g.gitter(4,6,(u,v)=>{const a=u*PI*.5,b=v*2*PI;return[x+Math.sin(a)*Math.cos(b)*.13,y+Math.cos(a)*.1-.03,z+Math.sin(a)*Math.sin(b)*.13,mische(ob,un,.25)]});
 return g.fertig()};

/* Meeresschildkröte, Kopf bei +z: gewölbter Panzer mit Feldern, heller Bauch, lange Vorder- und kurze Hinterflossen */
const kroete=()=>{const g=netz(),pz=farbe('#6d5a2a'),rand=farbe('#c9a652'),bauch=farbe('#e2d6a0'),haut2=farbe('#5f8a5c');
 for(const s of[1,-1])g.gitter(9,22,(u,v)=>{const a=v*2*PI,x=Math.sin(a),z=Math.cos(a),r=u,h=s>0?.42*Math.sqrt(Math.max(0,1-r*r*.96)):-.17*Math.sqrt(Math.max(0,1-r*r*.9));return[x*r*.74*(1-.12*Math.max(0,-z)),h,z*r*(z>0?.9:1.05),s<0?bauch:mische(pz,rand,(r-.82)*7)]},s<0);
 rumpf(g,[[.72,.05,-.08,.1],[.95,.13,-.09,.14],[1.14,.19,-.09,.2],[1.33,.15,-.06,.15],[1.45,.04,-.01,.03]],9,9,(z,o)=>mische(haut2,bauch,-o));
 for(const s of[-1,1]){flach=1;
  flosse(g,[[0,s*.5,-.02,.72],[.4,s*1.15,-.03,.75],[1,s*1.95,-.05,-.05]],[[0,s*.55,-.02,.3],[.4,s*1.05,-.03,.25],[1,s*1.9,-.05,-.2]],.06,8,(u,v)=>mische(haut2,rand,(v-.75)*3),3);
  flosse(g,[[0,s*.42,-.05,-.68],[.5,s*.75,-.06,-.95],[1,s*.95,-.07,-1.38]],[[0,s*.2,-.05,-.92],[.5,s*.38,-.06,-1.22],[1,s*.82,-.07,-1.48]],.05,5,()=>haut2,3);
  g.gitter(4,6,(u,v)=>{const a=u*PI,b=v*2*PI;return[s*.165+Math.sin(a)*Math.cos(b)*.035,.06+Math.cos(a)*.04,1.24+Math.sin(a)*Math.sin(b)*.045,[.008,.008,.008]]})}
 return g.fertig()};

const qualle=()=>{const g=netz(),a=farbe('#ffc2ee'),b=farbe('#b06cf0'),w=farbe('#ffe6fb');
 g.gitter(9,20,(u,v)=>{const p=kurve([[0,0,1],[.35,.62,.82],[.7,.98,.35],[.9,1,.02],[1,.93,-.1]])(u),l=v*2*PI,r=p[0]*(1+(u>.85?.05*Math.cos(l*10):0));return[Math.cos(l)*r,p[1]+(u>.95?.05*Math.cos(l*10):0),Math.sin(l)*r,mische(a,b,u)]});
 g.gitter(4,16,(u,v)=>{const l=v*2*PI,r=.93*(1-u);return[Math.cos(l)*r,-.1+.62*Math.sin(u*PI/2),Math.sin(l)*r,b]});
 for(let i=0;i<4;i++){const l=i*PI/2+.4,c=Math.cos(l),s=Math.sin(l);g.gitter(12,2,(u,v)=>{const q=(v-.5)*(.42-.3*u),k=Math.sin(u*22+v*3)*.09*(1-u*.5),r=.24+.1*u;return[c*r-s*q+c*k,.35-u*2.5,s*r+c*q+s*k,mische(w,a,u)]})}
 for(let i=0;i<14;i++){const l=i/14*2*PI,c=Math.cos(l),s=Math.sin(l);g.gitter(8,1,(u,v)=>{const q=(v-.5)*.035*(1-u*.7);return[c*.93-s*q,-.08-u*(2.2+(i%3)*.5),s*.93+c*q,mische(b,a,u)]})}
 return g.fertig()};

/* ================= Haut ================= */
const haut=(name,{kopf='',norm='',ort='',bild='',ende='',vari='',...o})=>{const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x0e3640,emissiveIntensity:.55,...o});m.customProgramCacheKey=()=>'meer-'+name;m.onBeforeCompile=s=>{s.uniforms.t=zeit;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float t;varying vec3 vO;'+kopf).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat ph=modelMatrix[3].x*.7+modelMatrix[3].z*.3;ph=mod(ph,6.2831853);'+norm).replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;'+ort);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float t;varying vec3 vO;'+vari).replace('#include <color_fragment>','#include <color_fragment>\n{vec3 p=vO,c=diffuseColor.rgb;'+bild+'diffuseColor.rgb=c;}').replace('#include <opaque_fragment>',ende+'\n#include <opaque_fragment>')};return m};
/* Lichtflecken von der Oberfläche auf dem Rücken */
const NETZ='float li=0.;{vec2 q=p.xz*vec2(1.5,1.1);for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.4+t*.7+float(i)*1.9),cos(q.x*1.3-t*.6+float(i)*2.3))*.6;li+=pow(1.-abs(sin(q.x+q.y*.7)),6.)*.5;}}';

let M=null;const modelle=()=>M??=(()=>{const r={fische:[]};
 r.arbeit=[...FISCHE.map((a,i)=>()=>{const w=new Float32Array(a.n*4),x=new Float32Array(a.n*2),rnd2=a.eigen?zufall(911):rnd;for(let j=0;j<a.n;j++){w.set([(rnd2()+rnd2()-1)*a.streu[0]*1.6,(rnd2()-.5)*2*a.streu[1],(rnd2()-.5)*2*a.streu[2],.8+rnd2()*.4],j*4);x.set([rnd2()*6.28,.86+rnd2()*.22],j*2)}
   const W=new T.InstancedBufferAttribute(w,4),X=new T.InstancedBufferAttribute(x,2),kugel=new T.Sphere(new V3(),a.A*1.3+4),form=fein=>{const f=fisch(a,fein),g=new T.InstancedBufferGeometry();g.index=f.index;for(const k in f.attributes)g.setAttribute(k,f.attributes[k]);g.setAttribute('w',W);g.setAttribute('eig',X);g.instanceCount=a.n;g.boundingSphere=kugel;return g};
   const f=v=>v.toFixed(4),om=a.v/Math.sqrt((a.A**2+a.B**2)/2);
   // Runde auf einer Ellipse. th Winkel des Fischs darauf, he Blickrichtung, sw Schwanzschlag
   r.fische[i]={nah:form(true),fern:form(false),m:haut('fisch'+i,{kopf:'attribute vec4 w;attribute vec2 eig;varying float vT;',
    norm:`float th=t*${f(om)}+ph+w.x+sin(t*.21+eig.x)*.05;vec2 ra=vec2(${f(a.B)},${f(a.A)})*(1.+w.y+.03*sin(t*.37+eig.x*2.));vec2 he=normalize(vec2(-sin(th)*ra.x,cos(th)*ra.y));float ta=t*${f(4+2.2*a.v)}+eig.x,we=.035+.12*(.5-position.z)*(.5-position.z);vT=eig.y;
objectNormal=vec3(objectNormal.x,objectNormal.y,objectNormal.z-objectNormal.x*cos(position.z*5.+ta)*we*4.);objectNormal=vec3(objectNormal.x*he.y+objectNormal.z*he.x,objectNormal.y,-objectNormal.x*he.x+objectNormal.z*he.y);`,
    ort:`transformed.x+=sin(position.z*5.+ta)*we;transformed*=w.w*${f(a.k)};transformed=vec3(transformed.x*he.y+transformed.z*he.x,transformed.y,-transformed.x*he.x+transformed.z*he.y)+vec3(cos(th)*ra.x,w.z+.25*sin(t*.6+eig.x),sin(th)*ra.y);`,
    bild:a.bild+`float e=length(p.zy-vec2(${f(a.auge[0])},${f(a.auge[1])}));c=mix(c,${a.iris},1.-smoothstep(${f(a.auge[2])}-.003,${f(a.auge[2])}+.003,e));c=mix(c,vec3(.004),1.-smoothstep(${f(a.auge[2]*.62)}-.003,${f(a.auge[2]*.62)}+.003,e));c*=vT;`,vari:'varying float vT;',ende:a.ende||''})}}),
  ()=>{r.rochen={g:rochen(),m:haut('rochen',{norm:'float ax=abs(position.x),fw=t*1.25-ax*.75+ph,am=.13*ax*ax,sy=sin(fw)+.25;{float d=(.26*ax*sy-am*.75*cos(fw))*sign(position.x);objectNormal=normalize(vec3(objectNormal.x-d*objectNormal.y,objectNormal.y,objectNormal.z));}',ort:'transformed.y+=am*sy;transformed.x*=1.-.02*ax*sy*sy;if(position.z<-1.1)transformed.x+=sin(t*1.1+position.z*1.3)*.09*(-1.1-position.z);',
   bild:NETZ+'float o=step(c.r,.1);float s=(1.-smoothstep(.0,.05,abs(p.z-.52+.42*abs(p.x)-.1*sin(abs(p.x)*5.))-.13+.07*abs(p.x)))*smoothstep(.16,.3,abs(p.x))*(1.-smoothstep(1.3,1.7,abs(p.x)));c=mix(c,vec3(.62,.72,.76),s*o*.8);c+=li*o*vec3(.05,.13,.14);float k=1.-smoothstep(.02,.05,abs(fract((p.z+.12*abs(p.x))*6.)-.5)*.17);k*=step(.22,abs(p.x))*step(abs(p.x),.5)*step(-.25,p.z)*step(p.z,.5);c=mix(c,vec3(.12,.16,.2),k*(1.-o)*.8);'})};r.rochen.g.boundingSphere=new T.Sphere(new V3(0,0,-.8),4)},
  ()=>{r.kroete={g:kroete(),m:haut('kroete',{norm:'float ax=max(0.,abs(position.x)-.55),vorn=step(-.4,position.z),fw=t*1.5+ph-ax*.9-(1.-vorn)*1.8,am=(.25*ax+.1*ax*ax)*(.4+.6*vorn);objectNormal=normalize(vec3(objectNormal.x-objectNormal.y*.45*sin(fw)*sign(position.x)*step(.001,ax),objectNormal.y,objectNormal.z));',ort:'transformed.y+=am*sin(fw);transformed.z-=ax*.22*cos(fw);',
   bild:NETZ+'float o=step(.0,p.y-.06)*step(abs(p.x),.72)*step(p.z,.85)*step(-1.,p.z);vec2 q=vec2(p.x*2.6,p.z*2.7);q.y+=.5*step(1.,abs(q.x));float f=max(smoothstep(.36,.47,abs(fract(q.y+.5)-.5)),1.-smoothstep(.04,.11,abs(abs(q.x)-.85)));f=max(f,smoothstep(.62,.68,length(vec2(p.x/.74,p.z))));c*=1.+o*(.22*sin(p.x*23.+p.z*9.)*sin(p.z*19.)-.6*f);c*=1.-(1.-o)*.45*smoothstep(.1,.6,sin(p.x*31.)*sin(p.z*29.+p.y*17.))*step(.0,p.y);c+=li*o*vec3(.07,.13,.1);'})};r.kroete.g.boundingSphere=new T.Sphere(new V3(),2.6)},
  ()=>{r.wal={g:wal(),m:haut('wal',{norm:'float hi=clamp((2.-position.z)/11.6,0.,1.),wl=t*1.05+position.z*.2,am=1.15*hi*hi,ar=max(0.,abs(position.x)-2.)*step(0.,position.z);objectNormal=normalize(vec3(objectNormal.x,objectNormal.y,objectNormal.z-objectNormal.y*(am*.2*cos(wl)-.2*hi*sin(wl))));',ort:'transformed.y+=am*sin(wl)+ar*ar*.045*sin(t*.55+ph);transformed.x+=.0055*position.z*position.z;',
   bild:NETZ+'float u=step(.3,c.r);float a=atan(p.x,-p.y);float f=(1.-smoothstep(.1,.32,abs(fract(a*7.5)-.5)))*u*smoothstep(.5,1.6,p.z)*step(abs(p.x),2.3)*step(p.y,-.35);c*=1.-.62*f;c*=.86+.2*sin(p.x*2.1+sin(p.z*1.3)*2.)*sin(p.z*1.7+p.y*2.);float li2=(1.-smoothstep(.02,.06,abs(p.y+.95-.115*(p.z-6.2))))*step(6.4,p.z)*step(.12,abs(p.x));c*=1.-.7*li2;c+=li*(1.-u)*vec3(.05,.14,.15);'})};r.wal.g.boundingSphere=new T.Sphere(new V3(0,0,0),12)},
  ()=>{const n=9,w=new Float32Array(n*4),f=qualle(),g=new T.InstancedBufferGeometry();for(let j=0;j<n;j++){const a=j*2.4,d=2.2*Math.sqrt(j+.3);w.set([Math.cos(a)*d,(rnd()-.5)*7,Math.sin(a)*d*1.6,.5+rnd()*.75],j*4)}g.index=f.index;for(const k in f.attributes)g.setAttribute(k,f.attributes[k]);g.setAttribute('w',new T.InstancedBufferAttribute(w,4));g.instanceCount=n;g.boundingSphere=new T.Sphere(new V3(0,-1,0),16);
   r.quallen={g,m:haut('qualle',{transparent:true,depthWrite:false,emissive:0x6a3a78,emissiveIntensity:.6,kopf:'attribute vec4 w;',norm:'float pt=t*1.5+w.x*3.+w.z,pu=sin(pt+position.y*.9);',
    ort:'transformed.xz*=1.+.13*pu*smoothstep(.95,-.1,position.y);transformed.y*=1.-.07*sin(pt);float un=max(0.,.1-position.y);transformed.x+=sin(t*.8+position.y*1.7+w.x)*.13*un;transformed.z+=cos(t*.65+position.y*1.5+w.z)*.13*un;transformed=transformed*w.w+w.xyz;transformed.y+=.8*sin(t*.23+w.x)-.16*cos(pt);transformed.x+=.7*sin(t*.11+w.z);',
    bild:'float a=atan(p.x,p.z);c+=vec3(.35,.2,.4)*pow(abs(cos(a*8.)),14.)*step(-.1,p.y)*smoothstep(.1,.5,length(p.xz));c=mix(c,vec3(1.,.75,.9),(1.-smoothstep(.0,.05,abs(length(vec2(abs(p.x)-.27,abs(p.z)-.27))-.17)))*step(.3,p.y));',
    ende:'float ra=1.-abs(dot(normalize(normal),normalize(vViewPosition)));diffuseColor.a=vO.y>-.12?mix(.3,.85,ra*ra):.55;'})}}];return r})();

/* ================= Plätze ================= */
const gruppen=[];let wo=0,alt=0; // wo: Meter seit dem ersten Platz, verteilt die Arten der Reihe nach
/* Freier Platz für eine Runde neben Straßenstück q: Abstand zu allen Röhren und zum Grund */
const platz=(q,i,s,ab,A,B,hoch,luft,rand)=>{const p=q.P[i],w=q.right[i],n=q.P[Math.min(q.N-1,i+1)],v=q.P[Math.max(0,i-1)],l=Math.hypot(n.x-v.x,n.z-v.z)||1,tx=(n.x-v.x)/l,tz=(n.z-v.z)/l,m=new V3(p.x+w.x*ab*s,p.y+hoch,p.z+w.z*ab*s);let g=-1e9;
 for(let k=0;k<8;k++){const a=k*PI/4,X=B*Math.cos(a),Z=A*Math.sin(a),x=m.x+tz*X+tx*Z,z=m.z-tx*X+tz*Z;g=Math.max(g,ground(x,z));if(nahe(x,z,rand)||amKnoten(x,z,rand+11))return null}
 m.y=Math.max(m.y,g+luft);return m.y>-luft-1.5?null:{m,a:Math.atan2(tx,tz)}};
const setze=(art,o,h)=>{gruppen.push({art,...o,...h,nr:h.ab?gruppen.length:alt++})}; // Neues zählt nicht mit, sonst verschieben sich die Runden der anderen
const belegt=new WeakSet(); // Straßenstücke verschwinden hinter dem Fahrer und entstehen neu, die Plätze bleiben
const belege=q=>{if(belegt.has(q))return;belegt.add(q);const schritt=Math.max(1,Math.round(36/(q.P[0].distanceTo(q.P[1])||4)));for(let i=schritt>>1;i<q.N-2;i+=schritt){if(q.P[i].y>-13)continue;const n=wo++,s=n%2?1:-1,th=THEMEN[(q.whole||q).thema]||THEMEN.riff;
  if(th.wal&&n%th.wal===3){for(const d of[s,-s]){const o=platz(q,i,d,58,60,32,10,5.5,17);if(o){setze('wal',o,{A:60,B:32,v:2.3,rad:75});break}}}
  if(th.rochen&&n%th.rochen===2){const o=platz(q,i,s,24+rnd()*6,17,10,6.5+rnd()*4,4.8,11);if(o)setze('rochen',o,{A:17,B:10,v:1.7,rad:24})}
  if(th.quallen&&n%th.quallen===(th.quallen>4?4:1)){const o=platz(q,i,-s,19+rnd()*8,6,6,6+rnd()*3,6,10);if(o)setze('quallen',o,{rad:16})}
  const f=th.fische[n*7%th.fische.length],a=FISCHE[f],o=platz(q,i,-s,a.B*1.25+8+rnd()*4,a.A*1.2,a.B*1.2,mix(...a.hoch,rnd()),2.4,7.6);if(o)setze('fische',o,{f,rad:a.A*1.3+4});
  // Schildkröten (ab Stufe 2) und Napoleonfische (ab Stufe 3) mit eigenem Würfel
  const Z=zufall(n*48271+7);
  if(th.kroete&&n%th.kroete===1){const o=platz(q,i,s,15+Z()*5,16,6,3.5+Z()*3,3,9);if(o)setze('kroete',o,{A:16,B:6,v:1,rad:20,ab:2})}
  if(th.gross&&n%th.gross===4%th.gross){const g=FISCHE.length-1,b=FISCHE[g],o=platz(q,i,s,13+Z()*4,b.A,b.B,mix(...b.hoch,Z()),2.6,7.6);if(o)setze('fische',o,{f:g,rad:b.A*1.3+4,ab:3})}}};

return{gruppen,
 bau:q=>[...(modelle().arbeit.splice(0)),()=>belege(q)],
 frame(e,t){zeit.value=t;for(const g of gruppen){const x=g.m.x-e.x,z=g.m.z-e.z,d=Math.hypot(x,z),da=d<WEITE+g.rad&&!(g.ab&&Fein&&Fein.detail<g.ab);
  if(!da){if(g.o?.parent)herde.remove(g.o);continue}
  if(!g.o){const m=g.art==='fische'?M.fische[g.f]:M[g.art];g.o=new T.Mesh(m.nah||m.g,m.m);g.o.position.copy(g.m);g.o.rotation.y=g.a}
  if(!g.o.parent)herde.add(g.o);
  if(g.art==='fische'){const m=M.fische[g.f],k=d-g.rad<(g.o.geometry===m.nah?25:20);g.o.geometry=k?m.nah:m.fern}
  else if(g.A){const b=t*g.v/Math.sqrt((g.A**2+g.B**2)/2)+g.nr*1.7,X=g.B*Math.cos(b),Z=g.A*Math.sin(b),s=Math.sin(g.a),c=Math.cos(g.a),k=g.art==='wal'?.05:g.art==='kroete'?.1:.16;
   g.o.position.set(g.m.x+c*X+s*Z,g.m.y+Math.sin(t*.13+g.nr)*(g.art==='wal'?1.4:.9),g.m.z-s*X+c*Z);g.o.rotation.set(-Math.cos(t*.13+g.nr)*.05,g.a+Math.atan2(-g.B*Math.sin(b),g.A*Math.cos(b)),k,'YXZ')}}}};
};
