/* Entdeckerkarte: Jede Straße, die du mit Trainer fährst, färbt sich auf der Karte dauerhaft in der Farbe deines Trikots, bei weißen und grauen Trikots in Orange.
   Im Fenster „Karte“ zeigt eine zweite Ansicht, wie oft du wo gefahren bist, dazu den Anteil der Welt und Strecken mit viel Neuem.

   Jede Straße aus roads ist in Stücke von etwa 100 Metern geteilt, jedes Stück gehört zu der Landschaft, in der seine Mitte liegt.
   Neue Straßen zählen von selbst mit, sie brauchen nur eine eigene id. Ist eine Landschaft komplett, gibt es Münzen, nach drei Landschaften ein Trikot.
   index.html ruft self.insel(api) nach dem Aufbau der Welt auf und danach tick() in jedem Bild.
     path()    alle eroberten Stücke als SVG-Pfad in Karteneinheiten
     neu(q)    wie viele Meter einer Strecke noch unentdeckt sind
     fresh(id) wie viele Meter die laufende Fahrt mit dieser Kennung neu entdeckt hat
     rescan()  gespeicherte Fahrten nachtragen und neu zählen, beim ersten Start und nach dem Löschen einer Fahrt
   Wie oft ein Stück gefahren wurde, steht unter einem eigenen Schlüssel. Das lässt sich jederzeit aus den Fahrten neu berechnen, loeschen.js muss es deshalb nicht kennen */
self.insel=api=>{
const{el,konto,ride,live,roads,landAt,lands,coin,dec,note,meter,MAP}=api,KEY=accounts.key('inselrunde-insel'),TIMES=accounts.key('inselrunde-wege');
const SEG=100,CELL=30,REACH=24,SHIRT=3,SPARE=.02; // Meter je Stück, Raster der Suche, so weit darf die Straße weg sein, Landschaften fürs Trikot, dieser Anteil darf fehlen
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};

/* ================= Stücke ================= */
/* Raster aller Straßenpunkte: je Zelle der erste Punkt in grid, weiter mit next. ort packt Straße und Punktnummer in eine Zahl. Einzelne Listen je Zelle bräuchten rund 25 MB */
const VIEL=1<<17,cellOf=(a,b)=>(a+4096)*8192+b+4096,grid=new Map();let ort=[],next=null;
const regions=Object.fromEntries(lands.map(l=>[l.id,{...l,all:0,len:0,x0:1/0,z0:1/0,x1:-1/0,z1:-1/0}])),nets=roads.map((r,k)=>{
 const n=Math.max(1,Math.round(r.LEN/SEG)),step=Math.max(1,Math.round(10/r.STEP)),size=r.LEN/n;
 for(let i=0;i<r.P.length;i+=step)ort.push(k*VIEL+i);
 const land=Array.from({length:n},(_,s)=>{const p=r.P[Math.min(r.P.length-1,Math.round((s+.5)*size/r.STEP))],l=landAt(p.x,p.z).id,q=regions[l];if(q){q.all++;q.len+=size;q.x0=Math.min(q.x0,p.x);q.x1=Math.max(q.x1,p.x);q.z0=Math.min(q.z0,p.z);q.z1=Math.max(q.z1,p.z)}return l});
 return{r,n,size,land}}),netOf=new Map(nets.map(o=>[o.r,o])),ALL=nets.reduce((a,o)=>a+o.r.LEN,0);
ort=Int32Array.from(ort);next=new Int32Array(ort.length);for(let e=ort.length;e--;){const p=nets[ort[e]/VIEL|0].r.P[ort[e]%VIEL],key=cellOf(Math.floor(p.x/CELL),Math.floor(p.z/CELL));next[e]=grid.get(key)??-1;grid.set(key,e)}
const NEAR=9; // An Kreuzungen gilt weiter die bisherige Straße (on), solange sie kaum weiter weg ist als die nächste. Sonst färben sich Stummel von Straßen, die du nur kreuzt
const find=(x,z,on=-1)=>{let hit=-1,m=REACH,same=-1,s=REACH;const a=Math.floor(x/CELL),b=Math.floor(z/CELL);
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let e=grid.get(cellOf(a+i,b+j))??-1;e>=0;e=next[e]){const k=ort[e]/VIEL|0,p=nets[k].r.P[ort[e]%VIEL],d=Math.hypot(p.x-x,p.z-z);if(d<m){m=d;hit=e}if(k===on&&d<s){s=d;same=e}}
 const e=same>=0&&s<m+NEAR?same:hit;if(e<0)return null;const k=ort[e]/VIEL|0,o=nets[k];return[k,Math.min(o.n-1,ort[e]%VIEL*o.r.STEP/o.size|0)]}; // Straße und Nummer des Stücks

/* ================= Stand: road[id] = {Nummer des Stücks: 1}, won[id] = Zeitpunkt ================= */
let st,version=0;const read=()=>{let q={};try{q=obj(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){console.warn('Insel:',e.message)}st={road:obj(q.road),won:obj(q.won),past:q.past||0};count()};
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){console.warn('Insel:',e.message)}};
function count(){version++;for(const q of Object.values(regions))q.got=0;for(const o of nets){const l=obj(st.road[o.r.id]);for(let s=0;s<o.n;s++)if(l[s]&&regions[o.land[s]])regions[o.land[s]].got++}}
const full=q=>q.all>0&&q.got>=q.all-Math.floor(q.all*SPARE),part=q=>full(q)?1:q.all?Math.min(.99,q.got/q.all):0,pay=q=>Math.round((100+q.len/1000*10)/10)*10,open=()=>Object.values(regions).filter(q=>q.all);
/* Eine Fahrt merkt sich ihre Straße und die letzten Stücke, damit ein Wackeln an der Grenze zweier Stücke nicht doppelt zählt */
const trail=()=>({road:-1,last:[]});
const step=(w,x,z)=>{const h=find(x,z,w.road);w.road=h?h[0]:-1;if(!h)return null;const k=h[0]+'/'+h[1],pass=!w.last.includes(k);if(pass){w.last.push(k);if(w.last.length>4)w.last.shift()}return{o:nets[h[0]],s:h[1],pass}};
const take=h=>{if(!h)return null;const{o,s}=h,l=st.road[o.r.id]??={};if(l[s])return null;l[s]=1;const q=regions[o.land[s]];if(q)q.got++;version++;return q||{}};
/* mal[id] = {Nummer des Stücks: wie oft gefahren}. counting: neue Zählung, die gerade aus den Fahrten entsteht */
let mal=null,counting=null;try{const q=JSON.parse(localStorage.getItem(TIMES)||'null');if(q)mal=obj(q)}catch(e){console.warn('Insel:',e.message)}
const bump=(m,{o,s})=>{const l=m[o.r.id]??={};l[s]=(l[s]||0)+1},keepTimes=()=>{try{localStorage.setItem(TIMES,JSON.stringify(mal||{}))}catch(e){console.warn('Insel:',e.message)}};
const known=o=>Object.keys(obj(st.road[o.r.id])).length,times=(o,s)=>st.road[o.r.id]?.[s]?Math.max(1,mal?.[o.r.id]?.[s]||0):0;
const share=()=>nets.reduce((a,o)=>a+Math.min(o.n,known(o))*o.size,0)/ALL;
function reward(quiet){ // was neu komplett ist, auszahlen
 for(const q of open())if(full(q)&&!st.won[q.id]){st.won[q.id]=Date.now();write();const n=konto.earn(pay(q),'Erobert: '+q.name,{key:'insel:'+q.id,free:1});note({title:q.name+' erobert!',text:'Jede Straße hier gehört dir.'+(n?' +'+coin(n):'')})}
 if(open().filter(full).length>=SHIRT&&konto.unlock('muster:eroberer'))note({title:'Neues Trikot: Eroberer',text:'Du findest es in der Garage.'})}
read();addEventListener('storage',e=>{if(e.key===TIMES)try{mal=obj(JSON.parse(e.newValue||'{}'));version++}catch{}
 if(e.key===KEY){read();if(!e.storageArea)setTimeout(rescan)}}); // ohne storageArea kommt es von loeschen.js: Fahrt gelöscht oder zurückgeholt

const MARKS=[.01,.05,.1,.25,.5,.75,1];
let last=-99,walk=trail(),trip={id:0,m:0}; // erst ab dem ersten Eintrag der Fahrt, vorher kennt loeschen.js den Stand davor noch nicht
function tick(){
 if(api.paused||api.lobby||api.course||ride.test||!live.trainer||!ride.log.length)return;if(ride.log[0][0]!==trip.id){trip={id:ride.log[0][0],m:0};walk=trail();last=-99}
 if(Math.abs(ride.d-last)<12)return;last=ride.d;
 const p=api.at(ride.d),h=step(walk,p.x,p.z);if(!h)return;
 if(h.pass){bump(mal??={},h);if(counting)bump(counting,h);version++;if(!counting)keepTimes()}
 const was=share(),q=take(h);if(!q)return;trip.m+=h.o.size;write();api.changed?.();
 if(known(h.o)===Math.min(3,h.o.n))note({title:'Neue Straße: '+api.roadName(h.o.r),text:nets.filter(o=>known(o)>=Math.min(3,o.n)).length+' von '+nets.length+' Straßen entdeckt'}); // erst nach drei Stücken, sonst zählt schon das Kreuzen
 const now=share(),m=MARKS.find(m=>was<m&&now>=m);if(m)note({title:Math.round(m*100)+' % der Welt entdeckt',text:'Das sind '+dec(now*ALL/1000)+' km Straße.'});
 if(!q.id)return;
 if(q.all>7&&q.got===Math.ceil(q.all/2))note({title:q.name+' halb erobert',text:'Noch '+dec((q.all-q.got)*q.len/q.all/1000)+' km bis zur Belohnung.'});reward()}
let busy=null,again=false;
const rescan=()=>{if(busy){again=true;return busy}return busy=(async()=>{try{
 let n=0;const m=counting={},now=ride.log.length&&!ride.done&&!ride.test&&live.trainer?{id:ride.log[0][0],log:ride.log.slice()}:null,all=(await api.rides()).filter(r=>r.id!==now?.id);
 for(const r of now?[...all,now]:all){const l=(r.log||[]).filter(e=>e.length>7);
  const alt=l.map(e=>self.WELT?.umzug(e[6],e[7])||[e[6],e[7]]),wie=o=>o.reduce((a,[x,z],i)=>a+(i%5===0&&!!find(x,z)),0),neu=l.map(e=>[e[6],e[7]]),w=trail(); // Fahrten von vor der Verschiebung der Länder liegen an den alten Stellen
  for(const[x,z]of wie(alt)>wie(neu)?alt:neu){const h=step(w,x,z);if(!h)continue;if(h.pass)bump(m,h);if(take(h))n++}
  await new Promise(ok=>setTimeout(ok))}
 mal=m;counting=null;keepTimes();version++;if(n||!st.past){st.past=Date.now();write();reward();api.changed?.()}if(box.open)show()}
 catch(e){console.warn('Insel:',e.message)}finally{counting=busy=null;if(again){again=false;rescan()}}})()};
if(!st.past||!mal)setTimeout(rescan,6000);

/* ================= Strecken mit viel Neuem ================= */
const seen=new Map();let seenAt=-1; // Strecke -> unentdeckte Meter
const neu=q=>{if(seenAt!==version){seen.clear();seenAt=version}if(seen.has(q))return seen.get(q);let m=0;const had=new Set();
 for(const{r,i,n,dir}of api.path(q)){const o=netOf.get(r),l=obj(st.road[r.id]),every=Math.max(1,Math.floor(o.size/r.STEP/3));for(let c=0;c<=n;c+=every){const k=r.closed?((i+c*dir)%r.N+r.N)%r.N:i+c*dir,s=Math.min(o.n-1,k*r.STEP/o.size|0),id=r.id+'/'+s;if(!had.has(id)){had.add(id);if(!l[s])m+=o.size}}}
 m=Math.min(m,q.LEN);seen.set(q,m);return m};
const LONG=[[0,20],[20,50],[50,1/0]];
const ideas=()=>LONG.map(([a,b])=>{let best=null,top=0;for(const q of api.tours){const km=q.LEN/1000;if(km<a||km>=b)continue;const m=neu(q),v=Math.round(m/q.LEN*20);if(m>500&&v>top){top=v;best=q}}return best}).filter(Boolean);

/* ================= Karte ================= */
const HEAT=[['1-mal',1,'#ffd08a',18],['2- bis 4-mal',2,'#ff8f2e',21],['5- bis 9-mal',5,'#e23a14',24],['ab 10-mal',10,'#8c0f0a',28]],level=n=>HEAT.findLastIndex(h=>n>=h[1]);
const trace=(o,a,b)=>{const{r,size}=o,i0=Math.round(a*size/r.STEP),i1=Math.round(b*size/r.STEP),L=r.P.length;let q='';for(let i=i0;;i=Math.min(i1,i+6)){const p=r.closed?r.P[i%L]:r.P[Math.min(L-1,i)];q+=(q?'L':'M')+(p.x*MAP).toFixed()+' '+(p.z*MAP).toFixed();if(i>=i1)return q}}; // Stück a bis b einer Straße
const strands=kind=>{const out=[];for(const o of nets)if(st.road[o.r.id])for(let s=0;s<o.n;s++){const k=kind(o,s);if(k<0)continue;let e=s;while(e+1<o.n&&kind(o,e+1)===k)e++;out[k]=(out[k]||'')+trace(o,s,e+1);s=e}return out}; // aufeinanderfolgende Stücke gleicher Art als ein Pfad
let drawn='',at=-1;
const path=()=>{if(at!==version){at=version;drawn=strands((o,s)=>st.road[o.r.id][s]?0:-1)[0]||''}return drawn};
const heat=()=>{const l=strands((o,s)=>level(times(o,s))),f=(d,c,w)=>d?`<path d="${d}" fill="none" stroke="${c}" style="--w:${w}px" stroke-linejoin="round" stroke-linecap="round"/>`:'';return f(l.join(''),'#10303a',36)+HEAT.map((h,i)=>f(l[i],h[2],h[3])).join('')};
const box=el('dialog',{id:'dInsel',className:'broad hub'}),body=el('div');box.append(el('h2',{tabIndex:-1,autofocus:true,textContent:'Fortschritt'}),body);document.body.append(box);
const PC=v=>!v?'0':v<.001?'unter 0,1':v<.1?dec(Math.floor(v*1000)/10):Math.floor(v*100+1e-6)+''; // Anteil in Prozent, nie aufgerundet
let far=api.maps.length-1,often=false,home=null; // Ausschnitt: Nummer aus maps oder eine Region; often: wie oft statt nur entdeckt
const area=()=>{if(!home)return far;const pad=600,w=home.x1-home.x0+2*pad,h=home.z1-home.z0+2*pad,W=Math.max(w,h*1.4),x=(home.x0+home.x1)/2,z=(home.z0+home.z1)/2;return{x0:x-W/2,x1:x+W/2,z0:z-W/2.8,z1:z+W/2.8}};
const button=(textContent,on,onclick)=>{const b=el('button',{textContent,onclick});b.setAttribute('aria-pressed',on);return b};
const group=(label,...kids)=>{const e=el('div',{className:'bar',role:'group'},...kids);e.setAttribute('aria-label',label);return e};
function atlas(){ // Karte mit Umschalter, Legende und Auskunft zur Straße unter dem Zeiger
 const wrap=el('div',{className:'explore'}),map=document.createElementNS('http://www.w3.org/2000/svg','svg'),read=el('p',{className:'read',role:'status'}),key=el('p',{className:'heatkey'}),modes=el('div'),areas=el('select',{ariaLabel:'Kartenausschnitt'});let karte=null;
 const width=w=>map.style.setProperty('--z',w/(2160*1.25)); // Linien bleiben beim Zoomen gleich dick, siehe .explore im Stil von index.html
 const idle=()=>{read.textContent=(home?home.name+'. ':'')+'Zeige oder tippe auf eine Straße, um mehr zu erfahren.'};
 const view=soft=>{const[x,y,w,h]=api.map(area()).view.split(' ').map(Number);if(karte)karte.zeige({x,y,w,h},soft);else{map.setAttribute('viewBox',[x,y,w,h].join(' '));width(w)}idle();
  areas.replaceChildren(...(home?[el('option',{value:-1,textContent:home.name})]:[]),...api.maps.map((t,v)=>el('option',{value:v,textContent:t})));areas.value=home?-1:far};
 areas.onchange=()=>{if(+areas.value<0)return;far=+areas.value;home=null;view(true)};
 const paint=()=>{map.setAttribute('aria-label',often?'Karte, wie oft du welche Straße gefahren bist':'Karte mit deinen entdeckten Straßen');map.innerHTML=api.map(api.maps.length-1).html+(often?heat():line())+'<path class="aim" fill="none" stroke="#fff" stroke-linejoin="round" stroke-linecap="round"/>';idle();
  key.replaceChildren(...(often?HEAT.map(([t,,c])=>[t,c]):[['Entdeckt',api.colour()],['Noch offen','#10303a88']]).map(([t,c])=>{const e=el('span',{textContent:t});e.style.setProperty('--c',c);return e}));
  modes.replaceChildren(group('Ansicht',button('Entdeckt',!often,()=>{often=false;paint();modes.querySelector('button').focus()}),button('Wie oft',often,()=>{often=true;paint();modes.querySelectorAll('button')[1].focus()})))};
 map.setAttribute('class','won');map.setAttribute('role','img');
 map.onpointermove=map.onpointerdown=e=>{const c=map.getScreenCTM();if(!c)return;const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(c.inverse()),x=q.x/MAP,z=q.y/MAP;let m=1/0,o=null,s=0;
  for(const t of nets)for(let i=0;i<t.n;i++){const p=t.r.P[Math.min(t.r.P.length-1,Math.round((i+.5)*t.size/t.r.STEP))],d=(p.x-x)**2+(p.z-z)**2;if(d<m){m=d;o=t;s=i}}
  if(!o)return;const got=known(o)*o.size,aim=map.querySelector('.aim'),n=times(o,s);aim.setAttribute('d',trace(o,0,o.n));
  read.textContent=api.roadName(o.r)+': '+(got?known(o)>=o.n?'ganz entdeckt, '+dec(o.r.LEN/1000)+' km':dec(got/1000)+' von '+dec(o.r.LEN/1000)+' km entdeckt':'noch nicht entdeckt, '+dec(o.r.LEN/1000)+' km')+(n?', an dieser Stelle warst du '+n+'-mal':'')};
 map.onpointerleave=e=>{if(e.pointerType==='mouse'){map.querySelector('.aim')?.removeAttribute('d');idle()}};
 wrap.append(el('div',{className:'exbar'},modes,areas),map,key,read);paint();
 if(self.kartenzoom){const[x,y,w,h]=api.map(api.maps.length-1).view.split(' ').map(Number);karte=self.kartenzoom(map,{grenze:()=>({x,y,w,h}),eng:1500*MAP,rollt:true,sicht:v=>width(v.w)})} // Zoomen mit Mausrad und Fingern, siehe bedienung.js
 return{wrap,view}}
function show(){
 const L=open(),wins=L.filter(full).length,done=share(),met=nets.filter(o=>known(o)>=Math.min(3,o.n)).length,world=atlas(),tips=ideas();
 const row=q=>el('button',{className:'award region',onclick:()=>{home=q;world.view(true);world.wrap.scrollIntoView({block:'center'})}},el('span',{className:'pips'},el('b',{textContent:q.name}),el('span',{textContent:full(q)?'Erobert':PC(part(q))+' %'})),meter(part(q),1,q.name+': '+PC(part(q))+' Prozent'),
  el('small',{textContent:dec(q.got*q.len/q.all/1000)+' von '+dec(q.len/1000)+' km'+(full(q)?'':' · '+coin(pay(q))+', wenn alles dir gehört')}));
 body.replaceChildren(api.ui().tiles([['Welt entdeckt',PC(done),'%'],['von '+Math.round(ALL/1000)+' km Straße',dec(done*ALL/1000),'km'],['von '+nets.length+' Straßen',met+''],['von '+L.length+' Regionen erobert',wins+'']]),
  world.wrap,
  ...(tips.length?[el('h3',{textContent:'Hier gibt es viel Neues'}),el('div',{className:'ideas'},...tips.map(q=>el('button',{className:'pick',onclick:()=>{box.close();api.open(q.id)}},el('b',{textContent:q.name}),el('small',{textContent:dec(q.LEN/1000)+' km, davon '+dec(neu(q)/1000)+' km neu für dich'}))))]:[]),
  el('p',{style:'margin-top:12px',textContent:'Jede Straße, die du mit Trainer fährst, ist danach entdeckt, auch in früheren Fahrten. Hast du alle Straßen einer Region, ist sie erobert, und es gibt Münzen. '+(wins<SHIRT?'Für '+SHIRT+' eroberte Regionen bekommst du das Trikot „Eroberer“.':'Das Trikot „Eroberer“ hast du schon.')+' In der freien Fahrt kommst du auf jede Straße.'}),
  ...[['haupt','Hauptinsel'],['feuer','Feuerinsel'],['nord','Nordland und weite Welt']].flatMap(([k,t])=>{const l=L.filter(q=>q.isle===k).sort((a,b)=>part(b)-part(a));return l.length?[el('h3',{textContent:t}),...l.map(row)]:[]}));
 if(!box.open)box.showModal();world.view()}
const line=(zoom=1)=>{const d=path(),f=(c,w)=>`<path class="mineWon" d="${d}" fill="none" stroke="${c}" stroke-width="${Math.round(w*zoom)}" style="--w:${w}px" stroke-linejoin="round" stroke-linecap="round"/>`;return f('#10303a',34)+f(api.colour(),20)};
return{tick,show,path,line,rescan,neu,fresh:id=>id===trip.id?trip.m:0,share,times,regions,nets,find,full,get state(){return st}}};
