/* Berühmte Strecken in Originalgröße: echter Verlauf, echtes Gelände. Beides steht in beruehmt-daten.js und entsteht mit werkzeug/beruehmt/bauen.py.
   Diese Datei macht daraus alles, was die Welt braucht. Reihenfolge der Skripte: beruehmt-daten.js, beruehmt.js, welt.js, welt-deko.js. Fehlt eine der beiden Dateien, bleibt die Welt ohne diese Strecken.

   hoehe(x, z, h)  letzter Schritt in WELT.gelaende: h ist die Höhe der Welt, zurück kommt im Umland das echte Gelände, am Rand weich im Übergang
   ringe, strassen Form wie WELT.ringe und WELT.strassen. Jede Strecke hat unten (<id>tal) und oben (<id>oben) einen Kreis zum Wenden. Verbindungsstraßen der Welt münden in den unteren
   schnee          Ellipsen {x, z, a, b, d}: um so viele Meter liegt die Schneegrenze dort höher
   landschaften, strecken, marken, deko, bau  Landschaften, Strecken und Wahrzeichen in der Form von welt.js und welt-deko.js */
(()=>{
const D=self.BERUEHMT_DATEN;if(!D)return;
const byId=Object.fromEntries(D.map(q=>[q.id,q])),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};

/* ================= Gelände ================= */
const lesen=q=>{const H=new Float32Array(q.nx*q.nz),s=q.h;let i=0;const c=()=>{const v=s.charCodeAt(i++);return v===33?92:v}; // siehe packen in bauen.py
 for(let j=0;j<q.nz;j++){let v=0;for(let k=0;k<q.nx;k++){const a=c();v+=a===126?(c()-40)*80+c()-40-4000:a-80;H[j*q.nx+k]=v/q.fein}}q.h=null;return q.H=H};
const kacheln=new Map(),K=1024;let X0=1/0,Z0=1/0,X1=-1/0,Z1=-1/0; // je Kachel höchstens zwei Strecken, überall sonst ist nach einem Blick Schluss
for(const q of D){q.x1=q.x+(q.nx-1)*q.d;q.z1=q.z+(q.nz-1)*q.d;X0=Math.min(X0,q.x);Z0=Math.min(Z0,q.z);X1=Math.max(X1,q.x1);Z1=Math.max(Z1,q.z1);
 for(let a=Math.floor(q.x/K);a<=q.x1/K;a++)for(let b=Math.floor(q.z/K);b<=q.z1/K;b++){const k=a*4096+b;kacheln.has(k)?kacheln.get(k).push(q):kacheln.set(k,[q])}}
/* Zwischen den Punkten eine quadratische B-Spline-Fläche, sonst sähe man die 48-m-Dreiecke in den Hängen */
const echt=(q,x,z)=>{const H=q.H||lesen(q),u=(x-q.x)/q.d,v=(z-q.z)/q.d,i=Math.min(q.nx-2,Math.max(1,Math.round(u))),j=Math.min(q.nz-2,Math.max(1,Math.round(v))),a=u-i,b=v-j,p=.5*(.5-a)**2,r=.5*(.5+a)**2,m=1-p-r,s=.5*(.5-b)**2,t=.5*(.5+b)**2,o=1-s-t,n=j*q.nx+i,w=q.nx;
 return s*(p*H[n-w-1]+m*H[n-w]+r*H[n-w+1])+o*(p*H[n-1]+m*H[n]+r*H[n+1])+t*(p*H[n+w-1]+m*H[n+w]+r*H[n+w+1])};
/* Das echte Gelände folgt der Straße als breites Band mit unregelmäßigem Rand und läuft in die Berge der Welt aus. Am Rechteck selbst ist der Anteil immer 0, an der Straße immer 1 */
const WEIT=240,ferne=q=>{const P=[...q.pts,...q.tal,...q.gipfel].filter((_,i)=>i%2===0),w=q.fw=Math.ceil((q.x1-q.x)/WEIT)+2,h=Math.ceil((q.z1-q.z)/WEIT)+2,F=new Float32Array(w*h); // grobes Raster: Abstand zur Straße
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=q.x+i*WEIT,z=q.z+j*WEIT;let m=1e12;for(const p of P){const e=(p[0]-x)**2+(p[1]-z)**2;if(e<m)m=e}F[j*w+i]=Math.sqrt(m)}return q.F=F};
const anteil=(q,x,z)=>{const R=q.rand,F=q.F||ferne(q),u=(x-q.x)/WEIT,v=(z-q.z)/WEIT,i=u|0,j=v|0,a=u-i,b=v-j,n=j*q.fw+i,d=(F[n]*(1-a)+F[n+1]*a)*(1-b)+(F[n+q.fw]*(1-a)+F[n+q.fw+1]*a)*b;
 const e=Math.min(x-q.x,q.x1-x,z-q.z,q.z1-z);if(e<=0)return 0;const t=e/(e+d); // 0 am Rechteck, 1 auf der Straße, die Linien dazwischen folgen der Straße
 const r=.3*Math.sin(x/410+1.6*Math.sin(z/530))+.3*Math.sin(z/350+1.9*Math.sin(x/470))+.2*Math.sin(x/130+1.4*Math.sin(z/170))+.2*Math.sin(z/110+1.7*Math.sin(x/150)); // welliger Rand
 return smooth(t+r*.3*(1-t)*Math.min(1,e/300),.2,.72)};
// Wie sehr gilt hier das echte Gelände (0 bis 1)? Dort passt der Hang schon zur Straße, index.html braucht dann nur einen schmalen Übergang
const nah=(x,z)=>{if(x<X0||x>X1||z<Z0||z>Z1)return 0;const l=kacheln.get(Math.floor(x/K)*4096+Math.floor(z/K));let m=0;if(l)for(const q of l)if(x>q.x&&x<q.x1&&z>q.z&&z<q.z1)m=Math.max(m,anteil(q,x,z));return m};
const hoehe=(x,z,h)=>{if(x<X0||x>X1||z<Z0||z>Z1)return h;const l=kacheln.get(Math.floor(x/K)*4096+Math.floor(z/K));if(!l)return h;for(const q of l)if(x>q.x&&x<q.x1&&z>q.z&&z<q.z1)h=mix(h,echt(q,x,z),anteil(q,x,z));return h};

/* ================= Straßen und Strecken ================= */
const ringe=[],strassen=[],strecken=[];
const PFLASTER={flandern:[[.085,.235],[.32,.37],[.845,.91]],arenberg:[[0,1]],champs:[[0,1]]}; // Kopfsteinpflaster, in Flandern nur an den drei Hellingen
const TEXT={trollstigen:'Elf Kehren in einer norwegischen Felswand',alpe:'21 Kehren zum Skiort, der berühmteste Anstieg der Tour',sacalobra:'Von der Bucht auf Mallorca durch den Krawattenknoten',poggio:'Der letzte Hügel von Mailand–Sanremo',flandern:'Oude Kwaremont, Paterberg und Koppenberg',
 glockner:'Die Kehren der Hochalpenstraße zum Fuscher Törl',wuling:'Die letzten zehn Kilometer der Taiwan KOM Challenge',ventoux:'Vom Chalet Reynard durch weißes Geröll zum Gipfel',haleakala:'Über Lavafelder zum Kraterrand auf Hawaii',tourmalet:'Von Barèges auf den Klassiker der Pyrenäen',
 angliru:'Asturien, bis zu 22 Prozent steil',galibier:'Von Plan Lachat ins karge Hochgebirge',stelvio:'Die Kehren am Stilfser Joch, eine über der anderen',mortirolo:'Durch dichten Wald, steil bis zum Schluss',pordoi:'Von Arabba in 33 Kehren zu den Dolomitentürmen',
 zoncolan:'Neun Kilometer, die nie nachgeben',teide:'Durch die Lavawüste am Fuß des Vulkans',champs:'Paris, vom Obelisken zum Triumphbogen',arenberg:'Schnurgerades Kopfsteinpflaster durch den Wald',boxhill:'Zickzack durch die grünen Hügel von Surrey'};
for(const q of D){const id=q.id,t=id+'tal',g=id+'oben',an=(r,p)=>[id+(r===t?'u':'o'),r,p[0][0],p[0][1]];
 ringe.push({id:t,name:q.name,north:true,far:true,pts:q.tal},{id:g,name:q.name,north:true,far:true,pts:q.gipfel});
 strassen.push({id,name:q.name,north:true,far:true,from:an(t,q.tal),pts:q.pts,to:an(g,q.gipfel),...PFLASTER[q.id]&&{pflaster:PFLASTER[q.id]}});
 strecken.push({id,name:q.name,info:TEXT[q.id],beruehmt:true,start:[t,.5],legs:[[id,id+'u',id+'o'],[g,id+'o',id+'o',1],[id,id+'o',id+'u'],[t,id+'u',id+'u',1]]})}

/* ================= Landschaften ================= */
const entlang=q=>{const o=[];let l=null;for(const[x,z]of q.pts)if(!l||Math.hypot(x-l[0],z-l[1])>450)o.push(l=[Math.round(x),Math.round(z)]);return o}; // an der Straße gilt immer die eigene Landschaft
const L=(ort,id,name,wo,rest,felder=[[.5,.5],[.25,.25],[.75,.25],[.25,.75],[.75,.75]])=>{const q=byId[ort];return{id,name,wo,at:[...felder.map(([a,b])=>[Math.round(mix(q.x,q.x1,a)),Math.round(mix(q.z,q.z1,b))]),...entlang(q)],high:.8,dens:1,beruehmt:1,flowers:['#ffffff','#ffd23e'],bloom:.5,...rest}};
const FICHTE=['#a9c4a6','#8fb098','#c9d6c4'],LAUB=['#c0e0a0','#a8d090','#d0dc98'],ALM={grass:['#829c58','#688852','#aaa666'],rock:'#a8aab0',herds:['kuh','murmel','ziege'],trees:[['fir',.8,FICHTE],['bush',.2,['#c04c68','#66784a','#7c7c4a']]],flowers:['#ffffff','#ffd23e','#a58be0']};
const lands=[
 L('trollstigen','b-troll','Trollstigen','am Trollstigen',{herds:['ziege','elch'],grass:['#648656','#4e7056','#8e9a5e'],rock:'#7f8a96',dens:.85,trees:[['fir',.48,['#a4c4bc','#88aaa8']],['birch',.38,['#c0be58','#a4b654']],['bush',.14,['#7a5088','#66784c']]]}),
 L('alpe','b-alpe',"Alpe d'Huez","in Alpe d'Huez",ALM),
 L('sacalobra','b-calobra','Sa Calobra','bei Sa Calobra',{herds:['ziege','esel'],grass:['#a8a565','#8a9155','#c4b780'],rock:'#e4dccb',strasse:'#f2ead8',high:.7,dens:.75,trees:[['pine',.65,['#5f7f45','#728c4e']],['bunt',.2,['#93a07a','#7f8f6c']],['bush',.15]],bloom:.65}),
 L('poggio','b-riviera','Riviera','an der Riviera',{herds:['hase','esel'],grass:['#94a552','#7d9548','#b8b066'],rock:'#e0ccaa',dens:.8,trees:[['pine',.35,['#4f7f3c','#64904a']],['palm',.3],['cypress',.35]],flowers:['#e2452c','#ff9ec4','#ffd23e'],bloom:.15}),
 L('flandern','b-flandern','Flandern','in Flandern',{herds:['kuh','pferd','schaf'],strasse:'#d8d0c0',grass:['#8ca250','#74904c','#aeac5e'],rock:'#b8aa98',dens:.35,felder:['#8fb043','#c9a65a','#6f9a3c','#a8c050','#8a6a48'],fields:1,trees:[['leaf',.75,LAUB],['birch',.25,['#b4bc5c','#98b050']]],flowers:['#e2452c','#ffffff','#5a7ad8'],bloom:.4}),
 L('glockner','b-glockner','Hohe Tauern','am Großglockner',{...ALM,herds:['steinbock','murmel','kuh'],grass:['#849662','#6c8458','#a4a070'],rock:'#939ba6'}),
 L('wuling','b-wuling','Hehuanshan','am Wuling-Pass',{herds:['ziege','hirsch'],grass:['#9aa658','#7f9350','#bdb56c'],rock:'#8f8f8a',high:1.1,dens:.45,trees:[['fir',.55,['#9dbb94','#87a884']],['bush',.45,['#c0607a','#6f8a48','#5f7a40']]],flowers:['#ff7fa8','#ffffff'],bloom:.45}),
 L('ventoux','b-ventoux','Mont Ventoux','am Mont Ventoux',{herds:['schaf','hase'],strasse:'#efe9dc',grass:['#e2dac8','#d2c9b4','#ece6d8'],rock:'#f6f0e4',high:.35,halm:.08,dens:.12,trees:[['pine',.6,['#6f8a5a','#7f9464']],['bush',.4,['#9a86b8','#8a9466']]],flowers:['#ffd23e'],bloom:.85}),
 L('haleakala','b-haleakala','Haleakalā','am Haleakalā',{herds:['ziege'],strasse:'#e0cfc4',grass:['#8a5a48','#74493c','#a8755a'],rock:'#7a4a3e',high:.35,halm:.12,dens:.12,trees:[['bush',1,['#9aa88c','#b8bfa8','#7f8a5c']]],flowers:['#e6e0d0'],bloom:.85}),
 L('tourmalet','b-pyrenaeen','Pyrenäen','in den Pyrenäen',{herds:['schaf','kuh','pferd'],grass:['#84a054','#6a8c50','#aaaa62'],rock:'#a4a8a6',dens:.55,trees:[['fir',.5,FICHTE],['leaf',.4,LAUB],['bush',.1]],flowers:['#a58be0','#ffffff','#ffd23e'],bloom:.35}),
 L('angliru','b-asturien','Asturien','in Asturien',{herds:['kuh','pferd','ziege'],grass:['#789c4c','#608a48','#9eac58'],rock:'#d4d4cc',high:1,dens:.6,trees:[['leaf',.7,LAUB],['bush',.3,['#7f8a48','#c8a83c']]],flowers:['#ffd23e','#ffffff'],bloom:.35}),
 L('galibier','b-galibier','Galibier','am Galibier',{herds:['murmel','steinbock','schaf'],grass:['#93975e','#7f8554','#aca874'],rock:'#a09a92',high:.45,halm:.6,dens:.3,trees:[['bush',1,['#767c4e','#66724a','#a07a4c','#b0586a']]],bloom:.45}),
 L('stelvio','b-stelvio','Stilfser Joch','am Stilfser Joch',{...ALM,herds:['steinbock','murmel'],grass:['#8f9a60','#7a8854','#a6a472'],rock:'#a2a2a2',high:.55,dens:.75,trees:[['fir',.55,['#b8ccb4','#a0b8a4']],['bush',.45,['#62744a','#74784a','#b0586a']]]}),
 L('mortirolo','b-valtellina','Veltlin','im Veltlin',{herds:['reh','fuchs','kuh'],grass:['#768c54','#607c50','#96985e'],rock:'#a09c90',high:1.05,dens:1.7,trees:[['leaf',.45,['#a8d090','#b8cc80']],['fir',.5,FICHTE],['bush',.05]]}),
 L('pordoi','b-dolomiten','Dolomiten','in den Dolomiten',{...ALM,grass:['#8aa454','#70904e','#aeae62'],rock:'#ecdcc8',bloom:.25,dens:.8}),
 L('zoncolan','b-karnien','Karnien','am Zoncolan',{herds:['reh','hirsch','kuh'],grass:['#6c8450','#56724c','#8c925a'],rock:'#a8a496',high:1.05,dens:1.6,trees:[['fir',.65,FICHTE],['leaf',.35,LAUB]]}),
 L('teide','b-teide','Teide','am Teide',{herds:['leguan','ziege'],strasse:'#ecd8c0',grass:['#b08a5c','#94704c','#c8a470'],rock:'#8a5f4a',high:.4,halm:.1,dens:.18,trees:[['bush',.85,['#b0a868','#c8c08a','#8f9458']],['dead',.15]],flowers:['#e2452c','#ffd23e'],bloom:.7}),
 L('champs','b-paris','Paris','in Paris',{herds:['hase'],strasse:'#cfc8bc',grass:['#88a05c','#769254','#a2aa68'],rock:'#d8d0c0',dens:.5,trees:[['leaf',1,LAUB]],flowers:['#ff5f6f','#ffffff'],bloom:.5}),
 L('arenberg','b-arenberg','Wald von Arenberg','im Wald von Arenberg',{herds:['reh','schwein','fuchs'],strasse:'#c4bcae',grass:['#717f4c','#5c704a','#908e58'],rock:'#a49c8c',high:1.05,dens:2.1,dicht:.8,trees:[['leaf',.6,['#a8d090','#b8cc80','#98bc78']],['birch',.4,['#a8cc5a','#8cbc4c']]],bloom:.7}),
 L('boxhill','b-surrey','Surrey Hills','in den Surrey Hills',{herds:['reh','hase','schaf'],grass:['#7c9c52','#64884c','#9eaa5c'],rock:'#f0ece0',dens:1.25,trees:[['leaf',.8,LAUB],['bush',.2,['#4f7a3c','#5f8a44']]],flowers:['#a58be0','#ffffff','#ffd23e'],bloom:.35})];

/* Schneegrenze: d Meter über der üblichen. Hohe Pässe behalten oben etwas Schnee, der Süden keinen */
const SCHNEE={trollstigen:900,alpe:780,glockner:560,tourmalet:760,angliru:3000,galibier:420,stelvio:620,mortirolo:3000,pordoi:700,zoncolan:3000};
const WALD={mortirolo:800,zoncolan:700,angliru:350,alpe:250,sacalobra:300,wuling:120,glockner:100,stelvio:60};
const schnee=D.map(q=>({x:(q.x+q.x1)/2,z:(q.z+q.z1)/2,a:(q.x1-q.x)*.72,b:(q.z1-q.z)*.72,d:SCHNEE[q.id]||9000,wald:WALD[q.id]||0})).filter(e=>e.d);
// Baumgrenze: um so viele Meter reicht der Wald höher als sonst
const wald=(x,z)=>{let m=0;for(const e of schnee)if(e.wald&&Math.abs(x-e.x)<e.a*.7&&Math.abs(z-e.z)<e.b*.7)m=Math.max(m,e.wald);return m};

/* ================= Am Straßenrand, Form wie DEKO und MARKEN in welt-deko.js ================= */
const latschen=(p,q=.02)=>[['krummholz',p,8.5,.6,1.5,1e4,170],['alpenrose',q,8,.7,1.3,1e4,90]],alm=(o=700)=>[['weidezaun',.012,9,.9,1.1,o,70],['wegkreuz',.0022,8.5,1,1.1,1e4,22]]; // Krummholz und Zwergsträucher auch dort, wo kein Baum mehr wächst
const deko={'b-troll':[['steinmann',.016,8,.7,1.6,1e4,120],['farn',.05,8,.6,1.2,90,70],...latschen(.05)],'b-calobra':[['kalkblock',.05,9,.5,2.4],['trockenmauer',.008,9,.8,1,1e4,60]],'b-ventoux':[['geroell',.16,8,.5,1.3],['schneestange',.004,7,1,1],['krummholz',.02,8.5,.5,1,1e4,140],['wegstein',.004,8,.8,1.2,1e4,30]],'b-haleakala':[['lavablock',.09,9,.5,2.2]],'b-teide':[['lavablock',.1,9,.5,2.6]],
 'b-alpe':[...latschen(.07),...alm(900),['heureiter',.006,10,.9,1.2,700,80]],'b-pyrenaeen':[['kalkblock',.012,10,.4,1.2],...latschen(.05,.03),...alm()],'b-asturien':[['kalkblock',.025,10,.5,1.8],['trockenmauer',.01,9,.8,1,1e4,60],['heureiter',.005,10,.9,1.2,500,80],...latschen(.02)],'b-dolomiten':[['kalkblock',.025,10,.5,1.8],...latschen(.07,.03),...alm(),['heureiter',.006,10,.9,1.2,500,80]],
 'b-galibier':[['geroell',.05,9,.5,1.4],['schneestange',.01,7,1,1],...latschen(.05,.05),['wegstein',.003,8,.8,1.2,1e4,30]],'b-glockner':[['schneestange',.012,7,1,1],['steinmann',.008,8,.7,1.5,1e4,80],...latschen(.07,.03),...alm()],'b-stelvio':[['geroell',.03,9,.5,1.4],...latschen(.09,.04),...alm(850),['wegstein',.003,8,.8,1.2,1e4,30],['steinmann',.005,8,.8,1.5,1e4,60]],
 'b-wuling':[['bambus',.02,10,.6,1,90],['schneestange',.008,7,1,1],...latschen(.06,.05)],'b-arenberg':[['farn',.14,8,.7,1.4,1e4,80],['baumpilz',.014,8.5,.8,1.4,1e4,50],['pilzkreis',.014,8,.7,1.1,1e4,40],['stamm',.012,11,.7,1.1,1e4,80]],'b-karnien':[['farn',.08,8,.6,1.3,1e4,70],['holzstapel',.009,9,.9,1.1,1e4,45],['baumpilz',.01,8.5,.8,1.3,1e4,50],['stamm',.008,11,.7,1.1,1e4,80]],
 'b-valtellina':[['farn',.09,8,.6,1.3,1e4,70],['holzstapel',.009,9,.9,1.1,1e4,45],['pilzkreis',.01,8,.7,1.1,1e4,40],['stamm',.008,11,.7,1.1,1e4,80]],'b-riviera':[['trockenmauer',.013,9,.8,1,1e4,60],['fass',.002,9,.9,1.1,1e4,40]],'b-surrey':[['farn',.06,8,.6,1.2,1e4,60],['weidezaun',.012,9,.9,1.1,1e4,70],['bienen',.003,9,.9,1.1,1e4,50]]};
const M=(id,...l)=>l.map(q=>[id,...q]),reihe=(n,a,b,f)=>Array.from({length:n},(_,i)=>f(a+(b-a)*i/(n-1),i));
const marken=[
 ...M('trollstigen',[.985,'huette',30,16],[.95,'aussicht',14,12],[.05,'huette',32,16]),
 ...M('alpe',[.99,'chalet',24,22,1.2],[.955,'chalet',34,22],[.93333,'chalet',26,22,1.1],[.99,'chalet',36,22],[.965,'liftmast',70,8],[.92,'liftmast',74,8],[.02,'chalet',34,22],[.56833,'kapelle',34,16]),
 ...M('sacalobra',[.99674,'steinhaus',22,18],[.00373,'steinhaus',24,18],[.02191,'steinhaus',46,18],[.12,'felsentor',0,14],[.9674,'bruecke',0,0]),
 ...M('poggio',[.277,'gewaechshaus',46,26,.8],[.27,'gewaechshaus',46,26,.95],[.39,'gewaechshaus',46,26,1.1],[.51,'gewaechshaus',46,26,.8],[.511,'gewaechshaus',46,26,.95],[.8212,'gewaechshaus',36,26,1.1],[.97,'telefonzelle',9,4],[.96203,'kapelle',24,16],[.96677,'steinhaus',34,18],[.05,'steinhaus',34,18]),
 ...M('flandern',[.13859,'backstein',18,16],[.15938,'backstein',28,16],[.17,'kirche',44,22],[.185,'backstein',28,16],[.4,'backstein',30,16],[.45,'windmuehle',46,18],[.7,'windmuehle',52,18],[.93,'backstein',30,16],[.97,'backstein',30,16]),
 ...M('glockner',[.99781,'huette',22,16,1.2],[.51641,'huette',44,16],[.9,'aussicht',14,12]),
 ...M('wuling',[.99824,'pagode',32,18,.7],[.40211,'huette',24,16],[.97,'gipfelstein',12,6]),
 ...M('ventoux',[.985,'sender',46,26],[.77,'gipfelstein',12,6],[.01596,'chalet',44,22]),
 ...M('haleakala',[.95982,'sternwarte',60,26],[.9887,'sternwarte',48,26,.75],[.955,'sternwarte',70,26,.6]),
 ...M('tourmalet',[.988,'riese',22,12],[.99809,'huette',34,16],[.6,'liftmast',70,8],[.01489,'steinhaus',24,18],[.05,'steinhaus',34,18]),
 ...M('angliru',[.06025,'steinhaus',34,18],[.06,'steinhaus',36,18],[.98,'gipfelstein',12,6]),
 ...M('galibier',[.93786,'rundturm',16,12],[.985,'gipfelstein',12,6],[.03,'huette',34,16]),
 ...M('stelvio',[.99723,'chalet',24,22,1.2],[.99758,'chalet',24,22],[.31224,'huette',34,16],[.99,'gipfelstein',12,6]),
 ...M('mortirolo',[.73449,'riese',16,12,.7],[.97,'huette',34,16],[.00538,'steinhaus',34,18]),
 ...M('pordoi',[.7,'zinne',620,0,1.1,-30],[.85,'zinne',560,0,1.3,-30],[.95,'zinne',700,0,1,-30],[.985,'huette',34,16,1.2],[.03,'chalet',34,22],[.05258,'chalet',24,22],[.9,'liftmast',74,8]),
 ...M('zoncolan',[.985,'gipfelstein',12,6],[.95,'liftmast',74,8],[.01075,'steinhaus',24,18],[.04,'kapelle',34,16]),
 ...M('teide',[.5,'aussicht',14,12],[.12,'huette',36,16]),
 ...M('champs',...reihe(34,.46,.87,f=>[[f,'stadthaus',37,17],[f,'stadthaus',37,17]]).flat(),...reihe(48,.05,.87,f=>[[f,'platanen',14,1],[f,'platanen',14,1]]).flat(),[.965,'triumph',0,30],[.03,'obelisk',30,10]), // immer zu zweit, dann steht je eins links und rechts. Unten Park, ab dem Rond-Point Häuser
 ...M('arenberg',[.02,'foerderturm',60,26],[.05,'backstein',30,16],[.5,'gipfelstein',12,6]),
 ...M('boxhill',[.98,'steinhaus',34,18],[.99,'aussicht',14,12])];
/* Je Strecke auf der letzten Geraden ein Bogen mit Zielbanner, außer in Paris und Arenberg */
for(const q of D)if(!['champs','arenberg'].includes(q.id))marken.push([q.id,.992,'ziel',0,10]);

const bau=({T,tint,neu,V,rund,dreh,kugel,stab,rohr,kiste,rau,glut,hell,noise,PI})=>{
 const dach=(w,h,l,c,y,x=0,z=0)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(0,h);s.lineTo(w/2,0);s.closePath();return tint(new T.ExtrudeGeometry(s,{depth:l,bevelEnabled:false}).translate(x,y,z-l/2),c)};
 const fenster=(w,y,z,n,c='#3a4a58')=>Array.from({length:n},(_,i)=>tint(kiste(.9,1.2,.12,(i-(n-1)/2)*w/n,y,z),c));
 const grau=(x,y,z)=>hell('#b8b0a2',.8+.35*noise(x*1.7+y,z*1.7+y*2));
 neu('kalkblock',420,[tint(rau(kugel(1.1,0,.5,0,1.2,.85,1,10),.3,1.2),'#e8e0d0')]);
 neu('geroell',260,[[0,0,.55],[.9,.3,.4],[-.6,.8,.35],[.3,-.9,.45]].map(([x,z,r])=>tint(rau(kugel(r,x,r*.5,z,1.2,.7,1,7),.12,2.4),hell('#f0eadc',.8+r*.3))));
 neu('lavablock',420,[tint(rau(kugel(1,0,.4,0,1.2,.85,1.05,10),.42,1.8),(x,y,z)=>hell(y>1?'#8a5040':'#4a3a36',.85+.3*noise(x*3,z*3)))]);
 neu('schneestange',300,[tint(stab(.06,.05,3.4,6),(x,y)=>Math.floor(y/.7)%2?'#e2452c':'#fff6d8')]);
 neu('huette',1300,[tint(kiste(10,3,7,0,-.6),grau),tint(kiste(9.6,2.2,6.6,0,2.4),'#8a5f3c'),dach(9.4,3.2,12,'#5a4a42',4.6),...fenster(8,.9,3.55,3,'#ffdf9a'),tint(kiste(1.2,2.1,.14,3.6,0,3.55),'#4a3020')].map(g=>g));
 neu('chalet',1600,[tint(kiste(13,3.2,9,0,-.8),'#f2ebdc'),tint(kiste(12.6,5.4,8.6,0,2.4),(x,y)=>hell('#a0683c',.86+.16*(Math.floor(y*2.4)%2))),dach(16,4.6,12,'#6a4a38',7.7),tint(kiste(13.4,.2,1.6,0,4.6,5),'#7a4c2c'),tint(kiste(13.4,.8,.12,0,4.8,5.8),'#8f5c36'),...fenster(11,3.1,4.35,4,'#ffe2a0'),...fenster(11,5.6,4.35,3,'#ffe2a0'),...fenster(9,.8,4.55,3),...[-4,-1.4,1.2,3.8].map(x=>tint(kiste(1.6,.4,.3,x,5.5,5.95),'#e2452c')),tint(kiste(.9,2.6,.9,3.4,9.4,-1),'#b8aa98')]);
 neu('steinhaus',1300,[tint(kiste(9,5.6,8,0,-.8),(x,y,z)=>hell('#e0cfae',.88+.2*noise(x*1.3+z,y*1.6))),dach(10,2.2,9,'#c0683c',4.8),tint(kiste(5,3.6,6,6.6,-.8,.6),(x,y,z)=>hell('#d6c4a2',.88+.2*noise(x*1.3+z,y*1.6))),dach(6,1.4,6.8,'#b8603a',2.8,6.6,.6),...fenster(7.4,2.3,4.05,3,'#4a7a6a'),tint(kiste(1.3,2.2,.14,-1.2,-.1,4.05),'#5a7a4a')]);
 neu('kapelle',1500,[tint(kiste(6,5.6,9,0,-.8),'#f6efe0'),dach(7,3,10,'#b0603c',4.8),tint(kiste(3,10,3,0,-.8,-5),'#f6efe0'),tint(new T.ConeGeometry(2.5,4,4).rotateY(PI/4).translate(0,11.2,-5),'#b0603c'),tint(kiste(.16,1.5,.16,0,13,-5),'#4a4038'),tint(kiste(.8,.16,.16,0,13.8,-5),'#4a4038'),tint(kiste(1.4,2.6,.14,0,0,4.55),'#6a4a30'),tint(kugel(.55,0,4,4.5,1,1,.2),'#5a88a8')]);
 {const zg=(x,y,z)=>hell('#a8563c',.84+.2*noise(x*2+z*2,y*3));neu('backstein',1300,[tint(kiste(10,5.4,7.4,0,-.6),zg),dach(8.4,3.6,11,'#5a4640',4.8).rotateY(PI/2),...fenster(8,.9,3.72,3,'#f4f0e4'),...fenster(8,3,3.72,3,'#f4f0e4'),tint(kiste(1.2,2.2,.16,-4,0,3.72),'#2f5a4a'),tint(kiste(.9,2.2,.9,3.6,6.8,0),zg)]);
  neu('kirche',2400,[tint(kiste(10,8,18,0,-.8),zg),dach(11.4,5.6,19,'#4f5660',7.2),tint(kiste(6,18,6,0,-.8,-11),zg),tint(new T.ConeGeometry(4.6,13,4).rotateY(PI/4).translate(0,23.6,-11),'#4f5660'),tint(kugel(1.1,0,14.6,-13.95,1,1,.1),'#f4f0e4'),...[-5,0,5].flatMap(z=>[-1,1].map(s=>tint(kiste(.16,3.6,1.3,s*5.02,2,z),'#5a7a98')))])}
 neu('windmuehle',2600,[tint(rund([[3.6,-1],[3.3,3],[2.7,9],[2.3,12]],18),(x,y)=>'#f0e8d8'),tint(rund([[2.5,12],[2.3,13.2],[1.3,14.6],[.01,15]],16),'#5a463a'),...[0,1,2,3].map(i=>tint(kiste(.24,9,.2,0,.3,0),'#5a463a').rotateZ(i*PI/2+.4).translate(0,12.6,3)),...[0,1,2,3].map(i=>tint(kiste(1.5,7,.08,.85,1.8,0),'#f6efe0').rotateZ(i*PI/2+.4).translate(0,12.6,3))]);
 neu('gewaechshaus',1300,[0,1,2].flatMap(i=>[tint(kiste(6.4,2.6,26,(i-1)*6.6,-.8),'#c8dcdc'),dach(6.6,1.8,26,(x,y,z)=>Math.abs(z)%3<.4?'#8aa0a0':'#dcecec',1.8,(i-1)*6.6)]));
 neu('telefonzelle',260,[tint(kiste(1.1,2.5,1.1,0,0),'#c8382c'),tint(kiste(1.14,1.6,.7,0,.6),'#bcd4dc'),tint(kiste(.7,1.6,1.14,0,.6),'#bcd4dc')]);
 neu('liftmast',1700,[tint(stab(.5,.34,13,10).translate(0,-1,0),'#8a949c'),tint(kiste(7,.4,.5,0,11.6),'#6a747c'),...[-3.2,3.2].flatMap(x=>[tint(kiste(.12,.12,64,x,11.5),'#3a4248'),...[-22,-4,15].flatMap(z=>[tint(kiste(.1,2.2,.1,x,9.3,z+x),'#3a4248'),tint(kiste(1.8,.2,.6,x,8.6,z+x),'#d8443a'),tint(kiste(1.8,.8,.12,x,8.7,z+x-.3),'#d8443a')])])]);
 neu('sender',5200,[tint(kiste(24,5,12,0,-1),'#f2eee4'),tint(kiste(14,4,9,-2,4),'#e6e0d4'),...fenster(22,1.2,6.05,8),tint(rund([[4,4],[3.4,14],[2.6,24],[2.2,28]],20),'#f6f2ea'),tint(dreh([[2.2,28],[3.6,28.4],[3.6,31],[2,31.6]],20),'#dcd6ca'),tint(stab(.9,.25,22,10).translate(0,31,0),(x,y)=>Math.floor(y/3.6)%2?'#e2452c':'#ffffff')]);
 neu('sternwarte',3600,[tint(stab(6,6,6,24).translate(0,-1,0),'#f4f2ee'),tint(new T.SphereGeometry(6.4,26,14,0,PI*2,0,PI/2).translate(0,5,0),'#fafaf8'),tint(kiste(2,6.2,.6,0,5.2,4.6).rotateX(-.35),'#5a646c'),tint(kiste(9,3.4,7,8,-1),'#e8e4dc')]);
 neu('gipfelstein',420,[tint(rau(rund([[1.1,-.6],[1,.8],[.85,2],[.5,2.9],[.01,3.1]],12,10).scale(1.2,1,.55),.12,1.4),grau),tint(kiste(1.4,.9,.1,0,1.1,.52),'#f4f0e4')]);
 neu('rundturm',1600,[tint(dreh([[4.4,-1],[4.4,.8],[3.4,.8],[3.1,8.6],[3.5,8.8],[3.5,9.6],[.01,9.8]],24),(x,y,z)=>hell('#cfc4ac',.86+.2*noise(Math.atan2(z,x)*5,y*1.6))),tint(kiste(1.6,2.8,.4,0,.8,3.1),'#5a4a3c')]);
 {const s='#c4ccd2',a=(x0,y0,x1,y1,r)=>tint(rohr([V(x0,y0),V((x0+x1)/2,(y0+y1)/2+.05),V(x1,y1)],r,6,8),s),rad=x=>tint(new T.TorusGeometry(1.35,.1,8,28).translate(x,1.4,0),s);
  neu('riese',1500,[tint(kiste(8,1.2,2.6,0,-1.2),grau),rad(-1.9),rad(1.9),a(-1.9,1.4,-.7,3.1,.1),a(-.7,3.1,1.4,3.1,.1),a(1.4,3.1,1.9,1.4,.1),a(-.1,1.4,1.4,3,.1),a(-.1,1.4,-.7,3.1,.1),a(-.1,1.4,-1.9,1.4,.1),a(1.4,3.1,1.8,3.7,.1),a(-.8,3.6,.7,5.2,.42),a(.6,5,1.8,3.8,.2),a(-.8,3.5,.5,2.7,.3),a(.5,2.7,.1,1.2,.2),a(-.8,3.5,.1,2.2,.28),tint(kugel(.46,1.15,5.7,0,1.1,1,1),s)])}
 // Dolomitentürme: senkrechte, zerklüftete Wände mit ebenen Bruchflächen, waagrechte Bänder, oben ausgezackt, unten ein Schuttkegel
 neu('zinne',7000,[[0,0,62,250],[-92,18,46,196],[84,-12,50,214],[34,46,34,132],[-150,40,38,128],[140,22,30,120]].map(([x,z,r,h],n)=>{const S=22,Y=[-40,.1,.24,.4,.56,.7,.84,1],W=[2.1,1.55,1.04,1,.94,.9,.78,.5],g=new T.CylinderGeometry(1,1,1,S,Y.length-1),q=g.attributes.position;
  for(let i=0;i<q.count;i++){const a=Math.atan2(q.getZ(i),q.getX(i)),m=Math.hypot(q.getX(i),q.getZ(i)),e=Math.round((q.getY(i)+.5)*(Y.length-1)),t=noise(Math.cos(a)*2.1+n*7+9,Math.sin(a)*2.1+n*3+9),u=noise(Math.cos(a)*5+n+20,Math.sin(a)*5+e*.35+20),b=m*r*W[e]*(.62+.55*t+.3*u);q.setXYZ(i,x+Math.cos(a)*b,e?Y[e]*h*(e>4?.72+.5*t:1):-40,z+Math.sin(a)*b)}
  const f=g.toNonIndexed();f.computeVertexNormals();return tint(f,(a,y,b)=>hell(y<h*.2?'#c9bda8':y>h*.6?'#ecd2ba':'#dccab4',.78+.2*noise(a*.09+b*.09,y*.02)+.12*(Math.floor(y/17)%2)))}));
 neu('aussicht',700,[tint(kiste(7,.4,5,0,-.1),'#9a7850'),...[-3.3,-1.1,1.1,3.3].map(x=>tint(kiste(.14,1.2,.14,x,.3,2.4),'#6a4a30')),tint(kiste(7,.14,.14,0,1.4,2.4),'#6a4a30'),tint(kiste(2.6,.16,.7,-1.4,.8,-.6),'#8a6440'),tint(stab(.08,.08,1.4,6).translate(2,.3,1.4),'#4a5258'),tint(stab(.16,.2,.7,8).rotateX(PI/2).translate(2,1.7,1.1),'#4a5258')]);
 {const p=[V(-13,-4),V(-11.5,4),V(-8,10),V(0,12.6),V(8,10.4),V(11.5,4),V(13,-4)],g=new T.TubeGeometry(new T.CatmullRomCurve3(p),36,3.6,14),q=g.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,q.getZ(i)*1.5);neu('felsentor',2200,[tint(rau(g,1,.3),(x,y,z)=>hell('#dcd2be',.82+.3*noise(x*.4+z*.4,y*.5)))])}
 neu('ziel',900,[...[-1,1].map(s=>tint(stab(.24,.2,6.6,10).translate(s*6.2,-.4,0),'#f4f2ee')),tint(kiste(12.8,1.3,.5,0,5.3),(x,y)=>(Math.floor((x+20)/.65)+Math.floor(y/.65))%2?'#22282e':'#ffffff'),tint(kiste(13,.2,.6,0,6.6),'#d8443a')]);
 {const s=(x,y,z)=>hell('#e4d6b8',.92+.12*(Math.floor(y*1.6)%2)),g=[],saeule=(w,l,x,z)=>tint(kiste(w,17,l,x,-1,z),s);for(const x of[-13.5,13.5])g.push(saeule(11,14,x,0));
  const f=new T.Shape();f.moveTo(-19,0);f.lineTo(-19,20);f.lineTo(19,20);f.lineTo(19,0);f.lineTo(8,0);f.absarc(0,0,8,0,PI,false);f.closePath();g.push(tint(new T.ExtrudeGeometry(f,{depth:14,bevelEnabled:false,curveSegments:20}).translate(0,16,-7),s),tint(kiste(40.5,1.4,15.6,0,28),'#d8c8a6'),tint(kiste(39,1.6,14.4,0,35.4),'#d8c8a6'));
  for(const x of[-13.5,13.5])for(const z of[-7.3,7.3])g.push(tint(rau(kiste(6,8,.9,x,3,z),.2,1),'#d0c09c'));neu('triumph',4200,g)}
 {const f=new T.Shape();f.moveTo(-13,-3);f.lineTo(-13,9.2);f.lineTo(13,9.2);f.lineTo(13,-3);f.lineTo(6.6,-3);f.lineTo(6.6,1.4);f.absarc(0,1.4,6.6,0,PI,false);f.lineTo(-6.6,-3);f.closePath();neu('bruecke',1500,[tint(new T.ExtrudeGeometry(f,{depth:10.6,bevelEnabled:false,curveSegments:16}).translate(0,-10.7,-5.3).rotateY(PI/2),(x,y,z)=>hell('#cdbf9f',.82+.24*noise(z*.9+x,y*1.3)))])} // trägt den Krawattenknoten über sich selbst
 neu('platanen',900,[-18,-6,6,18].flatMap((x,i)=>[tint(stab(.24,.17,4.2,6).translate(x,-.3,0),'#b8ac94'),...[[-1.7,5.9,.3,2.6],[1.6,6.3,-.4,2.7],[.1,7.6,.1,2.5]].map(([a,b,c,k])=>tint(rau(kugel(k,x+a,b,c,1.15,.95,.95,9),.55,.9),(X,y,z)=>hell(i%2?'#86ad54':'#92b95c',.55+.09*(y-3.4)+.18*noise(X*2,z*2+y))))]));
 neu('obelisk',2200,[tint(kiste(4,3.4,4,0,-.4),'#d8cdb8'),tint(new T.CylinderGeometry(.95,1.5,19,4).rotateY(PI/4).translate(0,12.5,0),(x,y)=>hell('#d6a888',.92+.1*(Math.floor(y*.9)%2))),tint(new T.ConeGeometry(.98,1.8,4).rotateY(PI/4).translate(0,22.9,0),'#e8c23c')]);
 {const w=(x,y)=>hell('#ecdfc6',y<4?.92:1),g=[tint(kiste(31,17,13,0,-1),w)];for(let e=0;e<4;e++){g.push(tint(kiste(31.6,.25,13.8,0,3.6+e*3.4),'#d8c8a8'));for(let i=0;i<9;i++)for(const s of[-1,1])g.push(tint(kiste(1.2,2,.14,-13.4+i*3.35,e?4.4+(e-1)*3.4:.6,s*6.52),e?'#5a6874':'#3a4650'))}
  const m=new T.BoxGeometry(31,4.6,13).translate(0,18.3,0),p=m.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>18){p.setX(i,p.getX(i)*.93);p.setZ(i,p.getZ(i)*.72)}m.computeVertexNormals();g.push(tint(m,'#66727e'));for(let i=0;i<7;i++)for(const s of[-1,1])g.push(tint(kiste(1.3,2,1.2,-12+i*4,16.6,s*5.6),'#dccfb4'));for(const x of[-10,3,12])g.push(tint(kiste(1.6,2.4,1,x,20),'#c88a64'));neu('stadthaus',2200,g)}
 {const e='#5a4a44',b=(a,c,r=.22)=>tint(rohr([V(...a),V((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2),V(...c)],r,2,6),e),g=[tint(kiste(12,6,10,14,-1),'#a8563c'),dach(13,3,11,'#5a4640',5,14)];
  for(const x of[-3,3])for(const z of[-3,3]){g.push(b([x*1.3,-1,z*1.3],[x*.7,27,z*.7],.34))}for(let y=2;y<26;y+=6){const r=3*(1.28-.6*y/27),t=3*(1.28-.6*(y+6)/27);for(const s of[-1,1])g.push(b([-r,y,s*r],[t,y+6,s*t]),b([s*r,y,-r],[s*t,y+6,t]))}
  g.push(b([1,27,0],[13,-1,0],.4),b([-1,27,0],[13,5,0],.3),tint(kiste(6,.5,5,0,26.8),e));for(const z of[-1.2,1.2])g.push(tint(new T.TorusGeometry(2.4,.22,6,24).translate(0,29.6,z),'#3f3834'),tint(kiste(.2,4.6,.2,0,27.3,z),'#3f3834'),tint(kiste(4.6,.2,.2,0,29.5,z),'#3f3834'));neu('foerderturm',3600,g)}
};
self.BERUEHMT={hoehe,nah,wald,ringe,strassen,strecken,landschaften:lands,schnee,deko,marken,bau,ids:D.map(q=>q.id),namen:D.map(q=>({name:q.name,x:(q.x+q.x1)/2,z:(q.z+q.z1)/2})),quelle:'Straßen: © OpenStreetMap-Mitwirkende (ODbL), über Overture Maps. Höhen: Terrain Tiles von Mapzen, u. a. mit Daten von Copernicus/EU, USGS, NASA, Kartverket, Umweltbehörde England und offene Daten Österreichs.'};
})();
