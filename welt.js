/* Die weite Welt rund um das Nordland: sieben Länder mit eigener Geländeform. Hier stehen Form, Landschaften, Orte, Strecken und Wahrzeichen,
   die Straßen liegen in welt-strassen.js und werden mit werkzeug/welt/strassen.mjs berechnet. Fehlt eine der Dateien, bleibt es beim Nordland.
   Die berühmten Strecken kommen aus beruehmt.js, das vorher geladen wird: hoehe(x,z,h) legt ihr echtes Gelände über dieses hier, dazu ringe, strassen, strecken, landschaften, marken und schnee in denselben Formen wie hier.

   gelaende({fbm,noise}) liefert hoehe(x,z,alt): alt(x,z) ist das Gelände des Nordlands samt Halbinsel als [Küstenmaß, Höhe].
   Das Küstenmaß m ist 0 an der Küste und wächst ins Land. Wer die Form ändert, muss die Straßen und das Kartenbild neu berechnen */
(()=>{
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
/* Länder als Ellipsen: Mitte, Halbachsen, k wie schnell es von der Küste an ins Land geht. form: Geländeform, hoch: ihre Höhe in Metern.
   v: Verschiebung. Lagune, Fjordland, Riesenwald, Canyon und Wüste lagen früher weiter nördlich. Ihr Gelände wird an der alten Stelle berechnet, sonst passten die Straßen nicht mehr dazu */
const LAENDER=[
 {id:'eis',x:1200,z:-24200,a:8600,b:6500,k:.62},
 {id:'fjord',x:-16400,z:-9500,a:7800,b:6600,k:.62,v:[-1200,10000]},
 {id:'atoll',x:-17000,z:2000,a:6800,b:4400,k:.55,v:[-1200,10000]},
 {id:'karst',x:14800,z:-20300,a:6300,b:5400,k:.6},
 {id:'canyon',x:19600,z:-1300,a:7200,b:6300,k:.62,v:[-5000,14500]},
 {id:'wueste',x:20200,z:7100,a:7400,b:4300,k:.6,v:[-5000,14500]},
 {id:'riesen',x:3500,z:10800,a:7600,b:4500,k:.6,v:[-12300,40000]},
 {id:'main',x:9700,z:-6250,a:2150,b:1650,k:.85},
 /* Berge und Ebenen für die berühmten Strecken, dazwischen Landstücke, die alles zu einer Welt verbinden */
 ...[['trollberge','berg',-16700,-21300,4400,6400,520],['tauern','berg',-11500,-29000,3800,5400,600],['wulingberge','berg',24250,-22500,4800,4900,300],['provence','berg',20200,-13550,4600,3800,120],['feuerberg','berg',26000,-13500,4100,5600,260],['lavaland','berg',29600,-900,5000,4000,180],
  ['hochgebirge','berg',-12200,12700,6800,5100,560],['kalkkueste','berg',-7300,11700,3300,3300,320],['riviera','huegel',-6400,15300,3000,1500,120],['pyrenaeen','berg',-24000,8500,5500,3200,620],['asturien','berg',-24000,14200,5000,3700,480],['galibierberge','berg',-15500,20000,3500,3900,520],
  ['ortler','berg',1000,19500,4400,3300,680],['adamello','berg',8000,19500,4000,3400,640],['dolomiten','berg',15000,18200,4700,3200,620],['karnien','berg',23000,17000,4600,3400,560],
  ['flandern','feld',9000,900,5500,4500,26],['paris','feld',9500,6700,3100,2000,20],['kemmel','feld',11800,9300,2100,2200,24],['hainaut','feld',13000,11900,2600,2600,14],['flusstal','feld',9700,-4000,2400,1500,18],['westfeld','feld',5700,1900,1900,1500,16],
  ['surrey','huegel',-300,4850,2700,2100,110],['suedhals','huegel',1250,2900,900,1300,30],['nordhals','huegel',1250,-3700,1050,1900,60],['moosbruecke','huegel',-9000,-11500,2700,2500,90],['eisbruecke','huegel',-8300,-21500,3200,1500,130],['ostsattel','huegel',22800,-8700,2900,2400,90],['kapbruecke','huegel',15300,-7500,2300,1900,60],
  ['schwarzwald','huegel',-3300,12500,2400,2300,120],['lagunenkueste','feld',-16800,6800,2600,2700,24],['westsattel','huegel',-19300,13400,2000,2600,140],['suedsattel','huegel',2400,15900,2300,1400,140],['pustertal','huegel',13900,14800,1900,1400,90],['oasenpass','huegel',21500,12700,2800,1900,90]]
  .map(([id,form,x,z,a,b,hoch])=>({id,form,x,z,a,b,hoch,k:form==='feld'?.75:.62})),
 ...[[-8300,-6300,520,420],[-8900,-4300,480,520],[-9700,-2300,560,460],[-10500,-600,620,480]].map(([x,z,a,b],i)=>({id:'perle'+(i+1),form:'feld',x,z,a,b,hoch:6,k:1.1}))];
const SALZ={x:28300,z:-9900,r:1750,y:9}; // der Salzsee, eine vollkommen ebene Fläche im Osten der Wüste, an der alten Stelle
/* Die Unterwasserwelt zwischen Hauptinsel und Lagune: Hier fällt der Meeresgrund ab, damit Riff und Glastunnel Platz haben */
const TIEFE={x:-6000,z:1500,a:3900,b:3000,y:-46};
/* Schneegrenze: Ellipsen, in denen sie um d Meter verschoben ist. Im Weißland reicht der Schnee bis ans Meer, in den warmen Ländern gibt es keinen */
const SCHNEE=[{x:1200,z:-25200,a:9900,b:7900,d:-580},{x:500,z:-15300,a:8800,b:3600,d:-110},{x:-16400,z:-9500,a:9200,b:8000,d:-110},{x:15900,z:-20300,a:5800,b:6400,d:900},
 {x:19600,z:-1300,a:9000,b:7600,d:900},{x:20200,z:7100,a:9000,b:5400,d:900},{x:3500,z:10800,a:9000,b:5400,d:900},
 ...(self.BERUEHMT?.schnee||[[-12200,12700,8000,6300,480],[-24000,11300,7500,8000,480],[-15500,20000,4800,5000,350],[8000,19000,13000,5200,420],[23000,17000,6200,4600,420],[20200,-13550,6000,5000,900],[26000,-13500,5400,7000,900],[29600,-900,6500,5200,900],[24250,-22500,6200,6000,600]].map(([x,z,a,b,d])=>({x,z,a,b,d})))];
/* Der Main teilt die Insel Mainland. In der Stadt läuft er schnurgerade, mit Kanten auf dem 9-m-Raster des Geländes, draußen in weiten Bögen. fluss: 0 an Land, 1 im Flussbett */
const MAIN={x0:8650,x1:10790,z:-6102,r:54};
const fluss=(x,z)=>{if(z<-7300||z>-5000||x<6900||x>12400)return 0;const o=Math.max(MAIN.x0-x,x-MAIN.x1,0),t=smooth(o,0,700);return smooth(MAIN.r+o*.03-Math.abs(z-MAIN.z-t*170*Math.sin(o/420)),0,9)};
const RAND={x0:-31000,z0:-36000,x1:36000,z1:25000}; // so weit reicht das Land
const gelaende=({fbm,noise,hash})=>{
 const form={
  // Eis: Steilküste, weite Wellen, in der Mitte eine Eiskuppel
  eis:(x,z,m)=>9*smooth(m,.004,.03)+smooth(m,.02,.12)*(4+34*fbm(x/1500+2,z/1500))+smooth(m,.14,.46)*(60+330*fbm(x/2700+6,z/2700+1))+(fbm(x/120,z/300)-.45)*9*smooth(m,.03,.1),
  // Fjorde: Wo c klein ist, reicht das Meer tief ins Land. Daneben ein flacher Saum für die Straße, dann steile Wände
  fjord:(x,z,m)=>{const c=Math.abs(fbm(x/3900+11,z/3900+3)*2-1+(noise(x/700,z/700)-.5)*.1),wall=smooth(c,.105,.25);
   return c<.05?-20*smooth(.05-c,0,.02)-3:-3+13*smooth(c,.05,.066)+wall*smooth(m,.02,.1)*(110+440*fbm(x/1500+4,z/1500))+(fbm(x/150,z/150)-.45)*26*wall},
  // Atolle: flache Sandinseln in einer hellen Lagune
  atoll:(x,z,m)=>{const n=fbm(x/980+31,z/980+7);return-10+4.2*smooth(n,.3,.44)+15*smooth(n,.5,.62)*(.6+.8*noise(x/300,z/300))},
  // Kegelberge: Aus ebenen Feldern steigen runde Felstürme auf
  karst:(x,z,m)=>{const C=640,i=Math.floor(x/C),j=Math.floor(z/C);let h=0;for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){const q=hash(a+.5,b+7.3);if(q<.3)continue;const R=95+q*150,cx=(a+.2+.6*hash(a+3.1,b))*C,cz=(b+.2+.6*hash(a,b+9.7))*C,d=Math.hypot(x-cx,z-cz)*(.86+.28*noise(x/90,z/90))/R;if(d<1)h=Math.max(h,(70+210*q*hash(a+1.7,b+2.2)+90*q)*Math.pow(1-d*d*d,1.15))}
   const hill=smooth(m,.2,.44)*190*fbm(x/1700+8,z/1700),s=7,t=hill/s,f=Math.floor(t);return smooth(m,.01,.08)*(5+9*fbm(x/900,z/900))+(f+smooth(t-f,.45,1))*s+h*smooth(m,.03,.1)},
  // Canyon: Tafelberge in Stufen, dazwischen tiefe Schluchten
  canyon:(x,z,m)=>{const r=clamp((fbm(x/2500+17,z/2500+5)-.27)/.42,0,1)*4*smooth(m,.02,.2),f=Math.floor(r),c=Math.abs(fbm(x/3100+51,z/3100+13)*2-1),up=(f+smooth(r-f,.7,.97))*72+(r-f)*7;
   return 14*smooth(m,0,.05)+mix(Math.min(up,8+up*.06),up,smooth(c,.045,.1))+(fbm(x/110,z/110)-.45)*7},
  // Wüste: lange Dünenkämme mit einer steilen Seite
  wueste:(x,z,m)=>{const u=(x*.42+z*.91)/470+noise(x/1300,z/1300)*2.6+noise(x/420,z/420)*.5,t=u-Math.floor(u),d=t<.72?t/.72:(1-t)/.28,A=smooth(noise(x/2100+5,z/2100),.2,.75),h=9*smooth(m,0,.05)+smooth(m,.02,.1)*(6+30*fbm(x/2300,z/2300)+(8+40*A)*d*d*(3-2*d));
   const e=Math.hypot(x-SALZ.x,z-SALZ.z)-SALZ.r-(noise(x/260,z/260)-.5)*420;return mix(SALZ.y-4,h,smooth(e,0,420))},
  // Riesenwald: weiche, runde Hügel
  // Mainland: Felder und kleine Hügel, um die Stadt herum eben
  berg:(x,z,m,l)=>{const r=1-Math.abs(fbm(x/2400+13,z/2400+6)*2-1);return smooth(m,.012,.1)*(5+40*fbm(x/900+7,z/900))+smooth(m,.05,.42)*l.hoch*(.35+.5*fbm(x/1700+5,z/1700+2)+.65*r*r*r)+(fbm(x/170,z/170)-.45)*30*smooth(m,.05,.25)},
  huegel:(x,z,m,l)=>smooth(m,.01,.1)*(5+l.hoch*.45*fbm(x/700+3,z/700+9))+smooth(m,.08,.4)*l.hoch*fbm(x/1500+1,z/1500+4)+(fbm(x/140,z/140)-.45)*5*smooth(m,.03,.1),
  feld:(x,z,m,l)=>smooth(m,0,.08)*(3+l.hoch*fbm(x/800+2,z/800+7))+smooth(m,.1,.4)*l.hoch*.5*fbm(x/2100,z/2100+3),
  main:(x,z,m)=>1.7+(4+46*fbm(x/700+5,z/700)**2)*smooth(m,.05,.3)*smooth(Math.max(Math.abs(x-9700)-1150,-7000-z,z+5780),0,450),
  riesen:(x,z,m)=>smooth(m,.01,.1)*(8+70*fbm(x/800+3,z/800))+smooth(m,.12,.4)*170*Math.pow(fbm(x/1900+9,z/1900+2),1.3)};
 const W=LAENDER.map(()=>0),rausch=(x,z)=>(fbm(x/2600+3,z/2600+8)-.5)*.62,echt=self.BERUEHMT?.hoehe;
 return(x,z,alt)=>{const[m0,h0]=alt(x,z);let M=m0,any=false,n=null;
  for(let i=0;i<LAENDER.length;i++){const l=LAENDER[i],dx=(x-l.x)/l.a,dz=(z-l.z)/l.b,r=dx*dx+dz*dz;if(r>=2.2){W[i]=-9;continue}W[i]=l.k*(1-Math.sqrt(r))+(l.v?rausch(x-l.v[0],z-l.v[1]):n??=rausch(x,z));if(W[i]>-.2)any=true;if(W[i]>M)M=W[i]}
  const t=1-Math.hypot((x-TIEFE.x)/TIEFE.a,(z-TIEFE.z)/TIEFE.b);let y=h0;
  if(any){if(M<-.04)y=-16;else{
   const base=-16+20*smooth(M,-.04,.012);let s=0,h=0,w=smooth(m0-M,-.17,0);if(w){s=w;h=w*(h0-(m0<-.04?-16:-16+20*smooth(m0,-.04,.012)))}
   for(let i=0;i<LAENDER.length;i++){w=smooth(W[i]-M,-.17,0);if(w){const l=LAENDER[i],v=l.v;s+=w;h+=w*form[l.form||l.id](v?x-v[0]:x,v?z-v[1]:z,W[i],l)}}
   y=base+h/s;const f=fluss(x,z);if(f)y=mix(y,Math.min(y,-5),f)}}
  if(t>0&&y<=-16)y=mix(-16,TIEFE.y+14*fbm(x/420,z/420)+7*fbm(x/90+5,z/90),smooth(t,0,.3));
  return echt?echt(x,z,y):y}};
/* Gibt es bei x, z überhaupt neues Land? Spart im festen Raster der Hauptinsel viel Rechnerei */
const nah=(x,z)=>Math.hypot((x-TIEFE.x)/TIEFE.a,(z-TIEFE.z)/TIEFE.b)<1||LAENDER.some(l=>((x-l.x)/l.a)**2+((z-l.z)/l.b)**2<2.2);
/* Aus Stützpunkten [x, z, Höhe] wird eine Punktreihe im Abstand von etwa 4,35 m mit geglätteter Höhe, wie trace in index.html, nur viel schneller */
const spur=(q,closed,V3)=>{const n=q.length,fx=[],fz=[],fy=[],s=[0],at=i=>closed?q[(i+n)%n]:i<0?[2*q[0][0]-q[1][0],2*q[0][1]-q[1][1],q[0][2]]:i>=n?[2*q[n-1][0]-q[n-2][0],2*q[n-1][1]-q[n-2][1],q[n-1][2]]:q[i],D=(a,b)=>Math.max(1e-4,Math.sqrt(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])));
 for(let i=0,e=closed?n:n-1;i<e;i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),r=D(a,b),t=D(b,c),u=D(c,d),k=[0,1,2].map(j=>{const m=((b[j]-a[j])/r-(c[j]-a[j])/(r+t)+(c[j]-b[j])/t)*t,o=((c[j]-b[j])/t-(d[j]-b[j])/(t+u)+(d[j]-c[j])/u)*t;return[b[j],m,-3*b[j]+3*c[j]-2*m-o,2*b[j]-2*c[j]+m+o]}),l=Math.max(2,Math.round(t*t/9));
  for(let g=0;g<l;g++){const v=g/l,f=p=>p[0]+v*(p[1]+v*(p[2]+v*p[3]));fx.push(f(k[0]));fz.push(f(k[1]));fy.push(f(k[2]))}}
 const z=at(closed?0:n-1);fx.push(z[0]);fz.push(z[1]);fy.push(z[2]);for(let i=1;i<fx.length;i++)s.push(s[i-1]+Math.hypot(fx[i]-fx[i-1],fz[i]-fz[i-1],fy[i]-fy[i-1]));
 const LEN=s[s.length-1],c=Math.round(LEN/4.35),N=closed?c:c+1,X=[],Z=[],Y=new Float64Array(N),G=34,o=[];for(let i=0,j=0;i<N;i++){const d=i/c*LEN;while(j<s.length-2&&s[j+1]<=d)j++;const t=(d-s[j])/(s[j+1]-s[j]);X.push(mix(fx[j],fx[j+1],t));Z.push(mix(fz[j],fz[j+1],t));Y[i]=mix(fy[j],fy[j+1],t)}
 const val=j=>closed?Y[(j+N)%N]:j<0?2*Y[0]-Y[-j]:j>=N?2*Y[N-1]-Y[2*N-2-j]:Y[j],w=Float64Array.from({length:2*G+1},(_,k)=>1+Math.cos((k-G)/G*Math.PI)),sum=w.reduce((a,b)=>a+b);
 for(let i=0;i<N;i++){let a=0;if(i>=G&&i<N-G)for(let k=0;k<=2*G;k++)a+=w[k]*Y[i+k-G];else for(let k=0;k<=2*G;k++)a+=w[k]*val(i+k-G);o.push(new V3(X[i],a/sum,Z[i]))}
 return{P:o,N,LEN,STEP:LEN/c,closed}};
/* Landschaften, gleiche Form wie LANDS in index.html. wo: Ortsangabe im Album, halm: Anteil der Grasbüschel, form und deko: siehe dekor    strasse: Farbton des Asphalts, riesig: so viel höher werden die Bäume */
const LANDS=[
 {id:'lagune',strasse:'#f6ead0',name:'Lagune',wo:'in der Lagune im Westen',herds:['flamingo','leguan','pferd'],at:[[-17000,2000],[-12700,2400],[-20700,1500],[-15200,5000],[-16800,6700],[-9300,-3500]],grass:['#d9c98c','#b9bf6e','#efe0b0'],rock:'#f3e6cc',high:.8,halm:.5,dens:1.1,trees:[['palm',.8],['bush',.2,['#5fae4c','#3f9f5a','#e85a8a']]],flowers:['#ff5f8f','#ffb03c','#ffffff'],bloom:.45},
 {id:'fjordland',name:'Fjordland',wo:'im Fjordland',herds:['elch','ziege','rentier'],at:[[-16400,-9500],[-10700,-7500],[-20700,-13000],[-13700,-13000],[-19700,-6000],[-16700,-18500],[-16500,-24000],[-12800,-18500]],grass:['#5f8a45','#4a7540','#7f9a55'],rock:'#8b949c',high:.9,dens:1.25,trees:[['fir',.6,['#a9c4a6','#8fb098']],['birch',.3,['#a8cc5a','#8cbc4c']],['bush',.1,['#7a4f8c','#5f7a40']]],flowers:['#ffffff','#a58be0','#ffd23e'],bloom:.45},
 {id:'eis',strasse:'#dfeaf4',name:'Weißland',wo:'im Weißland',herds:['rentier','polarfuchs','moschus','schneehase'],at:[[1200,-24200],[-3500,-22000],[5500,-22000],[3500,-28000],[-3000,-27500]],grass:['#a5b0ac','#8f9a94','#c0c9c6'],rock:'#a9c4dc',high:.4,halm:.12,dens:.28,trees:[['fir',.8,['#c4d8d4','#d8e6e2']],['dead',.2]],flowers:['#ffffff'],bloom:.95},
 {id:'riesenwald',riesig:3.6,strasse:'#cdd2c0',name:'Riesenwald',wo:'im Riesenwald',herds:['hirsch','fuchs','schwein','hase'],at:[[700,9500],[200,12000],[3500,7700]],grass:['#4f7f3c','#3f6e38','#6f8f48'],rock:'#7d8a72',high:1.4,dens:.5,trees:[['fir',.5,['#8fb890','#a4c89c']],['leaf',.25,['#b8d89c','#9cc88c']],['bush',.25,['#3f8a3c','#5fa048']]],flowers:['#ffffff','#e8c8ff','#ffd23e'],bloom:.4},
 {id:'pilzwald',strasse:'#c4c6d8',name:'Pilzwald',wo:'im Riesenwald',herds:['fuchs','reh','capybara'],at:[[6500,10000],[6900,12500],[4200,12800]],grass:['#5a6f58','#4d5f63','#7a7f5c'],rock:'#8a7f94',high:1.2,dens:.7,trees:[['bunt',.55,['#7c6fc4','#5f8fc0','#a07fd0','#5fb0a8']],['bush',.45,['#5f5fa8','#4a8f8a','#8a5fb0']]],flowers:['#9fe8ff','#e0a8ff','#ffffff'],bloom:.2},
 {id:'teegarten',strasse:'#ece4cc',name:'Teegärten',wo:'bei den Kegelbergen',herds:['capybara','storch','ziege'],at:[[13800,-19500],[13000,-21500],[15500,-18500]],grass:['#5f9e3f','#4a8a36','#86b454'],rock:'#a8b49c',high:.7,dens:.75,trees:[['bush',.75,['#3f8a34','#4f9e3c','#347a30']],['bunt',.25,['#f7b9cf','#fbd9e3','#f094b8']]],flowers:['#ffffff','#ffd0e0'],bloom:.5},
 {id:'kegelberge',strasse:'#ece4cc',name:'Kegelberge',wo:'bei den Kegelbergen',herds:['storch','capybara','kuh'],at:[[9800,-20500],[17800,-21500],[12000,-23500],[16800,-16500],[11000,-17200]],grass:['#8fb84a','#a9c050','#6fa044'],rock:'#93a08c',high:1.15,dens:.8,felder:['#8fc04a','#b8cc5a','#6fae7a','#7fb8a0','#c9b84a'],trees:[['leaf',.5,['#c0e0a0','#a8d090']],['bunt',.3,['#fbd9e3','#f7b9cf','#ffffff']],['palm',.2]],flowers:['#ff9ec4','#ffffff'],bloom:.5},
 {id:'canyonland',strasse:'#f0b698',name:'Canyonland',wo:'im Canyonland',herds:['kamel','strauss','leguan'],at:[[19600,-2500],[16000,-3000],[23500,-3000],[19000,1000]],grass:['#c98a5c','#b9744c','#d9a878'],rock:'#d0693a',high:.5,halm:.35,dens:.3,bunt:1,trees:[['bush',.7,['#9a9450','#b8a45a','#7f8848']],['pine',.2,['#7c8848','#8a9450']],['dead',.1]],flowers:['#ffb03c','#e2452c'],bloom:.7},
 {id:'duenen_',strasse:'#f4dcae',name:'Dünenmeer',wo:'im Dünenmeer',herds:['kamel','leguan','strauss'],at:[[19000,7700],[16000,7000],[23500,8000],[25500,5500]],grass:['#e2bd7c','#d8ae6a','#eccb90'],rock:'#d9a86a',high:.5,halm:.1,dens:.12,trees:[['palm',.45],['bush',.35,['#a8a05a','#8f9450']],['dead',.2]],flowers:['#ffd23e'],bloom:.9},
 {id:'mainland',name:'Mainland',wo:'am Main',herds:['pferd','kuh','fuchs'],at:[[9700,-6300],[8500,-6300],[10900,-6200]],grass:['#6f9a45','#5a8a3c','#94aa58'],rock:'#a89c8c',high:1,dens:.8,felder:['#d9b65a','#7fae3c','#e8c81c','#a8c050'],trees:[['leaf',.7,['#c0e0a0','#a8d090','#d0dc98']],['birch',.15],['bush',.15]],flowers:['#ffffff','#e2452c','#ffd23e'],bloom:.5},
 {id:'hochalpen',name:'Hochgebirge',wo:'im Hochgebirge',herds:['kuh','murmel','steinbock','ziege'],at:[[-12800,12700],[-15500,20000],[-11500,-29000],[-10500,-25500],[-19300,13400],[1000,19500],[8000,19500],[15000,18200],[23000,17000],[13800,15000]],grass:['#7f9a55','#6b8848','#a3a868'],rock:'#c3c0b8',high:.7,dens:1.25,trees:[['fir',.86,['#c4d0bc','#a8bca4']],['birch',.06],['bush',.08,['#c4325c','#5f7a40']]],flowers:['#5a48c8','#ffffff','#ffd23e','#c4325c'],bloom:.3},
 {id:'gruenberge',name:'Grüne Berge',wo:'in den grünen Bergen im Westen',herds:['kuh','pferd','schaf'],at:[[-24000,8500],[-24000,14200],[-27500,11000],[-20500,10500]],grass:['#6fa03e','#5a8e38','#8fb050'],rock:'#b4b6b0',high:.9,dens:.9,trees:[['leaf',.6,['#c0e0a0','#a8d090']],['birch',.15],['bush',.25,['#4f8a2c','#c9b03a']]],flowers:['#ffffff','#ffd23e','#b45fc0'],bloom:.4},
 {id:'kalkkueste',name:'Kalkküste',wo:'an der Kalkküste',herds:['ziege','esel','schaf'],at:[[-7300,10800],[-6400,15300],[-4500,12800]],grass:['#a8a566','#8a9654','#c4b880'],rock:'#f4ead8',high:.85,dens:1.1,trees:[['pine',.55,['#5f8a48','#6f9a50']],['cypress',.15],['bush',.3,['#8f9c62','#a8a466','#e0b030']]],flowers:['#ffd23e','#ffffff','#e85a8a'],bloom:.45},
 {id:'flachland',strasse:'#e6e0d4',name:'Flachland',wo:'im Flachland',herds:['kuh','pferd','storch','schaf'],at:[[9000,900],[6300,1700],[12000,2600],[9700,-3700],[13000,11900],[11900,9300],[9500,6700]],grass:['#84aa42','#6f9a3a','#a4b04e'],rock:'#c8c0b0',high:1.1,dens:.5,fields:1,trees:[['leaf',.6,['#c0e0a0','#d0dc98']],['birch',.2],['cypress',.08],['bush',.12]],flowers:['#d8301f','#ffffff','#3f62d8'],bloom:.35},
 {id:'kreide',name:'Kreidehügel',wo:'in den Kreidehügeln',herds:['schaf','reh','hase','fuchs'],at:[[-700,4800],[900,3300],[1250,-3700]],grass:['#7fa548','#648f3c','#a9bc62'],rock:'#fbf6ea',high:1.05,dens:1.2,trees:[['leaf',.75,['#a8d090','#c0e0a0','#d8c070']],['bush',.25,['#4f8a2c','#3f7a34']]],flowers:['#ffffff','#ffd23e','#b45fc0'],bloom:.35},
 {id:'weissberg',name:'Provence',wo:'in der Provence',herds:['esel','ziege','schnucke'],at:[[20200,-13550],[18800,-11500]],grass:['#a49a78','#94966a','#b8a8c8'],rock:'#f6efe2',high:.9,dens:.55,trees:[['pine',.4,['#6b8a50','#7c9458']],['cypress',.25],['bush',.35,['#8a6cc0','#7d9455']]],flowers:['#7a4fd0','#9a72e0'],bloom:.2},
 {id:'lavaland',strasse:'#c8beb8',name:'Lavaland',wo:'im Lavaland im Osten',herds:['leguan','ziege'],at:[[26000,-13500],[29600,-900],[25500,-10000]],grass:['#7a5f4c','#5f5048','#a07a50'],rock:'#9a6a54',high:.5,dens:.3,trees:[['pine',.45,['#5f7a40','#6b8750']],['bush',.45,['#8f9450','#a89a50']],['dead',.1]],flowers:['#ffd23e','#e2452c'],bloom:.75},
 {id:'nebelberge',strasse:'#e4e4d4',name:'Nebelberge',wo:'in den Nebelbergen',herds:['capybara','reh','ziege'],at:[[24250,-22500],[23000,-19000]],grass:['#8aa852','#6f9446','#b4b868'],rock:'#a4a498',high:1.3,dens:.9,trees:[['fir',.55,['#a8c4a0','#8fb090']],['bunt',.2,['#f7b9cf','#fbd9e3']],['bush',.25,['#5f8a3c','#8fae4c']]],flowers:['#ffffff','#ff9ec4'],bloom:.4},
 {id:'salzsee',strasse:'#fff6ec',name:'Salzsee',wo:'im Dünenmeer',herds:['flamingo','kamel'],at:[[23300,4600]],grass:['#ece6dc','#f4f0ea','#dcd4cc'],rock:'#e8dccb',high:.3,halm:.03,dens:.02,trees:[['bush',1,['#c08a6a','#b89a6a']]],flowers:['#f6b8c0'],bloom:.95}];
/* Orte an den Straßen. f: Lage als Anteil der Stützpunkte, c: Farben der Häuser */
const WEISS=['#ffffff','#f7eede','#cfe4ea','#f4e0c8'],BUNT=['#c8432e','#e0a02c','#f4efe4','#3f6f94','#7a9a5c'],LEHM=['#d9a46a','#c98a54','#e8c08a','#b9744c'],HOLZ=['#b98a5a','#a87848','#d0b088','#8f6a44'];
const ORTE=[['Perlmutt','lagune',.04,22,WEISS,1],['Korallenhaven','lagune',.42,20,WEISS],['Muschelsand','lagune',.72,14,WEISS],['Skarvik','fjorde',.05,20,BUNT],['Trollhaven','fjorde',.4,18,BUNT],['Nebelvik','fjorde',.68,16,BUNT,1],['Almsund','troll',.55,10,BUNT],
 ['Frosthaven','polar',.02,20,BUNT],['Station Nordlicht','polar',.45,12,['#e0702c','#f4efe4','#3f6f94']],['Robbensund','polar',.78,14,BUNT],['Wurzelheim','wald',.2,18,HOLZ],['Glimmerbach','wald',.62,16,HOLZ],['Moosbruck','mammut',.5,10,HOLZ],
 ['Laternental','kegel',.05,22,HOLZ],['Drachenstein','kegel',.45,18,HOLZ],['Teehausen','tee',.5,14,HOLZ],['Kupferschlucht','canyon',.2,16,LEHM],['Roter Stein','canyon',.62,16,LEHM],['Palmenoase','duenen',.12,20,LEHM],['Dünenrand','duenen',.5,14,LEHM],['Salzhütten','salz',.55,9,LEHM],['Frankfurt','mainring',.22,0,WEISS,0,700]]; // Frankfurt baut frankfurt.js
/* Strecken, gleiche Form wie TOURS in index.html. start: [Straße, Anteil der Stützpunkte] */
const STRECKEN=[
 {id:'w-lagune',name:'Lagunenring',info:'Von Insel zu Insel über das helle Wasser, völlig flach',start:['lagune',.04],legs:[['lagune']]},
 {id:'w-riff',name:'Perlentauchen',info:'Mitten durch die Lagune zum Riff und zurück',start:['lagune',.42],legs:[['riff','riffsued','riffnord'],['lagune','riffnord','riffsued',-1]]},
 {id:'w-fjord',name:'Fjordring',info:'Immer am Wasser unter steilen Wänden entlang',start:['fjorde',.05],legs:[['fjorde']]},
 {id:'w-troll',name:'Trollpass',info:'Über das kahle Hochland und am Nordfjord zurück',start:['fjorde',.4],legs:[['troll','trollost','trollwest'],['fjorde','trollwest','trollost',-1]]},
 {id:'w-tal',name:'Fjord und Fjell',info:'Erst an der Ostküste, dann hoch über die Fjorde',start:['fjorde',.05],legs:[['fjorde','talmund','trollost',1],['troll','trollost','talkopf'],['fjordtal','talkopf','talmund']]},
 {id:'w-polar',name:'Polarring',info:'Rund um das Weißland, weit weg von allem',start:['polar',.02],legs:[['polar']]},
 {id:'w-gletscher',name:'Gletscherritt',info:'Über die Eiskuppel ans Nordmeer',start:['polar',.02],legs:[['gletscher','gletschersued','gletschernord'],['polar','gletschernord','gletschersued',1]]},
 {id:'w-firn',name:'Firnrunde',info:'Lang und sanft hinauf ins ewige Eis',start:['polar',.02],legs:[['polar','gletschersued','firnwest',1],['firn','firnwest','firnost'],['gletscher','firnost','gletschersued']]},
 {id:'w-robben',name:'Robbenbucht',info:'Vom Gletscher hinab zur Robbenbucht',start:['polar',.78],legs:[['polar','robbenkai','gletschersued',1],['gletscher','gletschersued','robbentor'],['robben','robbentor','robbenkai']]},
 {id:'w-wald',name:'Riesenring',info:'Zwischen Bäumen, die höher sind als Kirchtürme',start:['wald',.2],legs:[['wald']]},
 {id:'w-mammut',name:'Mammutallee',info:'Durch den hohlen Baum und an den Leuchtpilzen vorbei',start:['wald',.62],legs:[['mammut','mammutsued','mammutnord'],['wald','mammutnord','mammutsued',1]]},
 {id:'w-moos',name:'Moosrunde',info:'Kurz und weich durch den stillen Westen des Riesenwalds',start:['wald',.2],legs:[['moos','mooswest','moosost'],['mammut','moosost','mammutnord'],['wald','mammutnord','mooswest',-1]]},
 {id:'w-kegel',name:'Kegelring',info:'Flach durch die Felder zwischen den Felstürmen',start:['kegel',.05],legs:[['kegel']]},
 {id:'w-tee',name:'Teestraße',info:'In Stufen hinauf durch die Teegärten',start:['kegel',.05],legs:[['tee','teesued','teenord'],['kegel','teenord','teesued',-1]]},
 {id:'w-drachen',name:'Drachenweg',info:'Durch rote Tore zum Drachenstein',start:['kegel',.45],legs:[['tee','drachenwest','teenord'],['kegel','teenord','drachenost',1],['drachen','drachenost','drachenwest']]},
 {id:'w-canyon',name:'Canyonring',info:'Unter Felsbögen und über die Hochebenen',start:['canyon',.2],legs:[['canyon']]},
 {id:'w-schlucht',name:'Schluchtstraße',info:'Tief unten zwischen roten Wänden',start:['canyon',.2],legs:[['schlucht','schluchtnord','schluchtsued'],['canyon','schluchtsued','schluchtnord',1]]},
 {id:'w-tafel',name:'Tafelbergrunde',info:'Steil auf die Tafelberge und wieder hinab',start:['canyon',.2],legs:[['tafel','tafelwest','tafelost'],['schlucht','tafelost','schluchtnord'],['canyon','schluchtnord','tafelwest',-1]]},
 {id:'w-duenen',name:'Dünenring',info:'Auf und ab über die langen Dünenkämme',start:['duenen',.12],legs:[['duenen']]},
 {id:'w-karawane',name:'Karawanenweg',info:'Von der Oase ans Meer und durch die Dünen zurück',start:['duenen',.12],legs:[['karawane','karawanesued','karawanenord'],['duenen','karawanenord','karawanesued',1]]},
 {id:'w-salz',name:'Salzseerunde',info:'Schnurgerade über den weißen Salzsee',start:['salz',.55],legs:[['salz','salzwest','salzost'],['duenen','salzost','karawanenord',1],['karawane','karawanenord','salzwest']]},
 {id:'w-skyline',name:'Skyline-Runde',info:'Durch Frankfurt: Hochhäuser, Alte Oper und beide Mainufer',start:['anlagenring',.1],legs:[['anlagenring','mainbruecke','ostend'],['mainring','ostend','mainbruecke',1]]},
 {id:'w-mainufer',name:'Mainufer',info:'Über zwei Brücken um den Main, mit Blick auf die Skyline',start:['mainring',.2],legs:[['mainring']]},
 {id:'w-apfelwein',name:'Apfelweinrunde',info:'Von der Nordlandküste nach Frankfurt und über das Pinienkap zurück',start:['apfelwein',.3],legs:[['apfelwein','apfelwest','gallus'],['mainring','gallus','mainbruecke',1],['anlagenring','mainbruecke','taunustor'],['feldberg','taunustor','feldbergkap'],['kap','feldbergkap','kapsued'],['kueste','kapsued','apfelwest',-1]]},
 {id:'w-insel',name:'Inselspringen',info:'Fjordheim, Lagune, Fjordland und über den Sund zurück',start:['perlen',.4],legs:[['perlen','perltor','perlkai'],['lagune','perlkai','schaerkai',-1],['schaeren','schaerkai','schaeren'],['fjorde','schaeren','sundkai',1],['sund','sundkai','sundtorwest'],['kueste','sundtorwest','perltor',1]]},
 {id:'w-nordwest',name:'Vom Fjord ins Eis',info:'Über den Sund ins Fjordland und an der Eiskante zurück',start:['sund',.3],legs:[['sund','sundtorwest','sundkai'],['fjorde','sundkai','kantewest',1],['kante','kantewest','kanteost'],['polar','kanteost','eiskai',-1],['eisweg','eiskai','eistor2'],['kueste','eistor2','sundtorwest',1]]},
 {id:'w-laternen',name:'Laternenfahrt',info:'Eis, Kegelberge und Pinienkap an einem Tag',start:['eisweg',.4],legs:[['eisweg','eistor2','eiskai'],['polar','eiskai','laterntor',-1],['laternen','laterntor','laternkai'],['kegel','laternkai','pinienkai',-1],['pinien','pinienkai','pinientor'],['kap','pinientor','kapnord'],['kueste','kapnord','eistor2',1]]},
 {id:'w-tauern',name:'Tauernrunde',info:'Über die Eiskante und einmal rund um die Hohen Tauern',start:['tauern',.4],legs:[['tauern','tauernwest','tauernost'],['kante','tauernost','tauernwest']]},
 {id:'w-seide',name:'Seidenstraße',info:'Vom Pinienkap durch den Canyon zu den Kegelbergen',start:['morgen',.3],legs:[['morgen','morgentor','morgenkai'],['canyon','morgenkai','stufenkai',1],['stufen','stufenkai','stufentor'],['kegel','stufentor','pinienkai',1],['pinien','pinienkai','pinientor'],['kap','pinientor','morgentor']]},
 {id:'w-welt',name:'Weltumrundung',info:'Durch alle Länder rund um die Hauptinsel, die längste Strecke der Welt',start:['perlen',.4],legs:[['perlen','perltor','perlkai'],['lagune','perlkai','gebirgstor',1],['gebirgsstrasse','gebirgstor','gebirgskai'],['wald','gebirgskai','alpentor',-1],['alpenstrasse','alpentor','alpenkai'],['duenen','alpenkai','oasenkai',-1],['oase','oasenkai','oasentor'],['canyon','oasentor','stufenkai',1],['stufen','stufenkai','stufentor'],['kegel','stufentor','laternkai',-1],['laternen','laternkai','laterntor'],['polar','laterntor','kanteost',1],['kante','kanteost','kantewest'],['fjorde','kantewest','sundkai',-1],['sund','sundkai','sundtorwest'],['kueste','sundtorwest','perltor',1]]},
 {id:'w-tunnel',name:'Unter dem Meer',info:'Im Glastunnel durch das Korallenriff zur Lagune und über den Süden zurück',start:['tunnel',.02],legs:[['tunnel','tunnelost','tunnelwest'],['lagune','tunnelwest','gebirgstor',1],['gebirgsstrasse','gebirgstor','gebirgskai'],['wald','gebirgskai','waldtor',1],['suedstrasse','waldtor','suedende'],['ring','suedende','tunnelost',-1]]},
 {id:'w-riff-unten',name:'Riffrunde',info:'Kleine Runde am Meeresgrund, zwischen Korallen und einem alten Wrack',start:['riffbogen',.5],legs:[['riffbogen','riffost','riffwest'],['tunnel','riffwest','riffost']]},
 {id:'w-surrey',name:'Hügelrunde',info:'Rund um die grünen Kreidehügel im Süden der Hauptinsel',start:['surreyweg',.4],legs:[['surreyweg','surreysued','surreynord'],['suedstrasse','surreynord','surreysued']]},
 {id:'w-suedost',name:'Drei Ecken',info:'Über die Feuerinsel nach Flandern, durch den Riesenwald und zurück',start:['oststrasse',.4],legs:[['oststrasse','ostende','parisnord'],['pflasterweg','parisnord','parissued'],['wald','parissued','waldtor',-1],['suedstrasse','waldtor','suedende'],['ring','suedende','ostufer',1],['bruecke','ostufer','westufer'],['feuer','westufer','ostende',1]]},
 {id:'w-osten',name:'Roter Osten',info:'Von der Feuerinsel durch Flandern in den Canyon und über die Heide zurück',start:['wuestentor',.5],legs:[['oststrasse','parisnord','ostkai'],['canyon','ostkai','oasentor',-1],['oase','oasentor','oasenkai'],['duenen','oasenkai','wuestenkai',1],['wuestentor','wuestenkai','heidetor'],['pflasterweg','heidetor','parisnord']]},
 {id:'w-feldweg',name:'Von Frankfurt nach Flandern',info:'Über die Felder in den Süden und am Pinienkap zurück',start:['flandernweg',.4],legs:[['flandernweg','sachsenhausen','flandernost'],['morgen','flandernost','morgentor'],['kap','morgentor','feldbergkap',1],['feldberg','feldbergkap','taunustor'],['anlagenring','taunustor','mainbruecke'],['mainring','mainbruecke','sachsenhausen',-1]]},
 {id:'w-suedalpen',name:'Südalpenfahrt',info:'Am Fuß der hohen Berge im Süden vom Riesenwald bis in die Wüste',start:['alpenstrasse',.3],legs:[['alpenstrasse','alpentor','alpenkai'],['duenen','alpenkai','wuestenkai',-1],['wuestentor','wuestenkai','heidetor'],['pflasterweg','heidetor','parissued'],['wald','parissued','alpentor',1]]},
 {id:'w-westalpen',name:'Westalpenrunde',info:'Über zwei Pässe rund um das Hochgebirge im Westen',start:['westalpen',.4],legs:[['westalpen','westost','westnord'],['gebirgsstrasse','westnord','westost']]},
 {id:'w-pyrenaeen',name:'Pyrenäenrunde',info:'Durch das Tal zwischen den Bergen und an der Küste zurück',start:['pyrenaeen',.4],legs:[['pyrenaeen','pyrsued','pyrnord'],['westalpen','pyrnord','pyrsued']]},
 {id:'w-riviera',name:'Rivierarunde',info:'Aus den Bergen hinab an die Blumenküste',start:['riviera',.4],legs:[['riviera','rivwest','rivost'],['gebirgsstrasse','rivost','rivwest']]},
 {id:'w-wuling',name:'Wulingrunde',info:'Rund um die grünen Hochberge am Rand der Kegelberge',start:['wulingring',.4],legs:[['wulingring','wulingsued','wulingnord'],['kegel','wulingnord','stufentor',1],['stufen','stufentor','wulingsued']]},
 {id:'w-galibierbogen',name:'Rund um den Galibier',info:'Einmal ganz außen herum, immer mit Blick auf die Gipfel',start:['galibierbogen',.4],legs:[['galibierbogen','galost','galwest'],['westalpen','galwest','galost']]},
 {id:'w-asturien',name:'Apfelbaumrunde',info:'Durch die grünen Berge im äußersten Westen',start:['asturien',.4],legs:[['asturien','astwest','astost'],['westalpen','astost','pyrsued'],['pyrenaeen','pyrsued','astwest']]},
 {id:'w-ortler',name:'Ortlerrunde',info:'An der Südküste um das Ortlergebirge',start:['ortlerweg',.4],legs:[['ortlerweg','ortlernord','ortlersued'],['suedkueste','ortlersued','kuestewest'],['alpenstrasse','kuestewest','ortlernord']]},
 {id:'w-adamello',name:'Adamellorunde',info:'Zwischen Küste und Hochgebirge',start:['adamelloweg',.4],legs:[['adamelloweg','adamellonord','adamellosued'],['suedkueste','adamellosued','ortlersued'],['ortlerweg','ortlersued','ortlernord'],['alpenstrasse','ortlernord','adamellonord']]},
 {id:'w-dolomiten',name:'Dolomitenrunde',info:'Unter hellen Felswänden rund um die Dolomiten',start:['karnischerweg',.4],legs:[['karnischerweg','karnischnord','karnischsued'],['suedkueste','karnischsued','adamellosued'],['adamelloweg','adamellosued','adamellonord'],['alpenstrasse','adamellonord','karnischnord']]},
 {id:'w-karnien',name:'Karnische Runde',info:'Die südöstlichste Ecke der Welt',start:['suedkueste',.8],legs:[['suedkueste','karnischsued','kuesteost'],['alpenstrasse','kuesteost','karnischnord'],['karnischerweg','karnischnord','karnischsued']]},
 {id:'w-suedkueste',name:'Südküste komplett',info:'Alle vier Gebirge des Südens auf einer großen Runde',start:['suedkueste',.3],legs:[['suedkueste','kuestewest','kuesteost'],['alpenstrasse','kuesteost','kuestewest']]},
 {id:'w-trollkueste',name:'Trollküste',info:'Zwischen Meer und Felswänden hoch in den Norden',start:['trollkueste',.4],legs:[['trollkueste','trollkai','trolltor'],['tauern','trolltor','tauernwest'],['kante','tauernwest','kantewest'],['fjorde','kantewest','trollkai',1]]},
 {id:'w-vulkankueste',name:'Vulkanküste',info:'Schwarzer Sand auf der einen, der große Vulkan auf der anderen Seite',start:['vulkankueste',.4],legs:[['vulkankueste','vulkannord','vulkansued'],['stufen','vulkansued','wulingsued'],['wulingring','wulingsued','vulkannord']]},
 {id:'w-provence',name:'Lavendelbogen',info:'Einmal um den weißen Berg der Provence',start:['provenceweg',.4],legs:[['provenceweg','provnord','provsued'],['stufen','provsued','provnord']]},
 {id:'w-lava',name:'Lavarunde',info:'Um den großen Vulkan und durch den Canyon zurück',start:['lavaring',.4],legs:[['lavaring','lavanord','lavasued'],['duenen','lavasued','oasenkai',1],['oase','oasenkai','oasentor'],['canyon','oasentor','lavanord',-1]]}];
const stelle=(id,f)=>{const r=[...WELT.ringe,...WELT.strassen].find(r=>r.id===id),p=r.pts[Math.round(f*(r.pts.length-1))];return[p[0],p[1]]};
const orte=()=>ORTE.map(([name,road,f,n,c,church,weit=120])=>{const[x,z]=stelle(road,f);return{name,road,x,z,a:weit+n*4,b:weit+n*4,n,r:130+n*5,c,church}}),strecken=()=>[...STRECKEN,...WELT.runden].map(q=>({...q,start:stelle(...q.start)}));
const KARTE={x0:-24500,z0:-35200,x1:34500,z1:2700,bild:'welt-karte.webp?v=20261230c'}; // fertiges Kartenbild, siehe werkzeug/welt/karte.mjs
const GEBIETE=[['Lagune und Fjorde',{x0:-24500,z0:-27500,x1:2500,z1:-3500}],['Weißland',{x0:-9500,z0:-32500,x1:11500,z1:-16500}],['Riesenwald und Kegelberge',{x0:5500,z0:-34500,x1:26500,z1:-13500}],['Canyon und Dünen',{x0:12500,z0:-23000,x1:34500,z1:-2700}]];
const NAMEN=[['Lagune',-14500,-7300],['Fjordland',-15500,-20500],['Weißland',1200,-24500],['Riesenwald',15500,-29500],['Kegelberge',13500,-20000],['Canyonland',25000,-17000],['Dünenmeer',25500,-6300],['Nordland',200,-9500],['Pinienkap',12300,-10700],['Frankfurt',9700,-5000],['Hauptinsel',1200,0]].map(([name,x,z])=>({name,x,z})); // Beschriftung der ganzen Welt
self.WELT={spur,LANDS,NAMEN,KARTE,GEBIETE,orte,strecken,ringe:[],strassen:[],runden:[],LAENDER,SALZ,RAND,TIEFE,SCHNEE,gelaende,nah,fluss,MAIN};
})();
