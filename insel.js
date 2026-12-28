/* Insel erobern: Jede Straße, die du mit Trainer fährst, färbt sich auf der Karte dauerhaft in der Farbe deines Trikots, bei weißen und grauen Trikots in Orange.

   Jede Straße aus roads ist in Stücke von etwa 100 Metern geteilt, jedes Stück gehört zu der Landschaft, in der seine Mitte liegt.
   Neue Straßen zählen von selbst mit, sie brauchen nur eine eigene id. Ist eine Landschaft komplett, gibt es Münzen, nach drei Landschaften ein Trikot.
   index.html ruft self.insel(api) nach dem Aufbau der Welt auf und danach tick() in jedem Bild.
     path()    alle eroberten Stücke als SVG-Pfad in Karteneinheiten
     rescan()  gespeicherte Fahrten nachtragen, beim ersten Start und nach dem Löschen einer Fahrt */
self.insel=api=>{
const{el,konto,ride,live,roads,landAt,lands,coin,dec,note,meter,MAP}=api,KEY=accounts.key('inselrunde-insel');
const SEG=100,CELL=30,REACH=24,SHIRT=3,SPARE=.02; // Meter je Stück, Raster der Suche, so weit darf die Straße weg sein, Landschaften fürs Trikot, dieser Anteil darf fehlen
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};

/* ================= Stücke ================= */
const grid=new Map(),regions=Object.fromEntries(lands.map(l=>[l.id,{...l,all:0,len:0}])),nets=roads.map((r,k)=>{
 const n=Math.max(1,Math.round(r.LEN/SEG)),step=Math.max(1,Math.round(10/r.STEP)),size=r.LEN/n;
 for(let i=0;i<r.P.length;i+=step){const p=r.P[i],key=Math.floor(p.x/CELL)+','+Math.floor(p.z/CELL),o=[k,Math.min(n-1,i*r.STEP/size|0),p.x,p.z];grid.has(key)?grid.get(key).push(o):grid.set(key,[o])}
 const land=Array.from({length:n},(_,s)=>{const p=r.P[Math.min(r.P.length-1,Math.round((s+.5)*size/r.STEP))],l=landAt(p.x,p.z).id,q=regions[l];if(q){q.all++;q.len+=size}return l});
 return{r,n,size,land}});
const NEAR=9; // An Kreuzungen gilt weiter die bisherige Straße (on), solange sie kaum weiter weg ist als die nächste. Sonst färben sich Stummel von Straßen, die du nur kreuzt
const find=(x,z,on=-1)=>{let hit=null,m=REACH,same=null,s=REACH;const a=Math.floor(x/CELL),b=Math.floor(z/CELL);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of grid.get((a+i)+','+(b+j))||[]){const d=Math.hypot(o[2]-x,o[3]-z);if(d<m){m=d;hit=o}if(o[0]===on&&d<s){s=d;same=o}}
 return same&&s<m+NEAR?same:hit};

/* ================= Stand: road[id] = {Nummer des Stücks: 1}, won[id] = Zeitpunkt ================= */
let st,version=0;const read=()=>{let q={};try{q=obj(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){console.warn('Insel:',e.message)}st={road:obj(q.road),won:obj(q.won),past:q.past||0};count()};
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){console.warn('Insel:',e.message)}};
function count(){version++;for(const q of Object.values(regions))q.got=0;for(const o of nets){const l=obj(st.road[o.r.id]);for(let s=0;s<o.n;s++)if(l[s]&&regions[o.land[s]])regions[o.land[s]].got++}}
const full=q=>q.all>0&&q.got>=q.all-Math.floor(q.all*SPARE),part=q=>full(q)?1:q.all?Math.min(.99,q.got/q.all):0,pay=q=>Math.round((100+q.len/1000*10)/10)*10,open=()=>Object.values(regions).filter(q=>q.all);
let road=-1;const take=(x,z)=>{const h=find(x,z,road);road=h?h[0]:-1;if(!h)return null;const o=nets[h[0]],l=st.road[o.r.id]??={};if(l[h[1]])return null;l[h[1]]=1;const q=regions[o.land[h[1]]];if(q)q.got++;version++;return q||{}};
function reward(quiet){ // was neu komplett ist, auszahlen
 for(const q of open())if(full(q)&&!st.won[q.id]){st.won[q.id]=Date.now();write();const n=konto.earn(pay(q),'Erobert: '+q.name,{key:'insel:'+q.id,free:1});note({title:q.name+' erobert!',text:'Jede Straße hier gehört dir.'+(n?' +'+coin(n):'')})}
 if(open().filter(full).length>=SHIRT&&konto.unlock('muster:eroberer'))note({title:'Neues Trikot: Eroberer',text:'Du findest es in der Garage.'})}
read();addEventListener('storage',e=>{if(e.key===KEY)read()});

let last=-99; // erst ab dem ersten Eintrag der Fahrt, vorher kennt loeschen.js den Stand davor noch nicht
function tick(){
 if(api.paused||api.lobby||api.course||ride.test||!live.trainer||!ride.log.length)return;if(Math.abs(ride.d-last)<12)return;last=ride.d;
 const p=api.at(ride.d),q=take(p.x,p.z);if(!q)return;write();api.changed?.();if(!q.id)return;
 if(q.all>7&&q.got===Math.ceil(q.all/2))note({title:q.name+' halb erobert',text:'Noch '+dec((q.all-q.got)*q.len/q.all/1000)+' km bis zur Belohnung.'});reward()}
let busy=null;
const rescan=()=>busy??=(async()=>{try{let n=0;for(const r of await api.rides()){road=-1;const l=(r.log||[]).filter(e=>e.length>7),alt=l.map(e=>self.WELT?.umzug(e[6],e[7])||[e[6],e[7]]),wie=o=>o.reduce((a,[x,z],i)=>a+(i%5===0&&!!find(x,z)),0),neu=l.map(e=>[e[6],e[7]]); // Fahrten von vor der Verschiebung der Länder liegen an den alten Stellen
 for(const[x,z]of wie(alt)>wie(neu)?alt:neu)if(take(x,z))n++}road=-1;if(n||!st.past){st.past=Date.now();write();reward();api.changed?.()}}catch(e){console.warn('Insel:',e.message)}finally{busy=null}})();
if(!st.past)setTimeout(rescan,6000);

/* ================= Karte ================= */
let drawn='',at=-1;
const path=()=>{if(at===version)return drawn;at=version;drawn='';for(const{r,n,size}of nets){const l=st.road[r.id];if(!l)continue;
  for(let s=0;s<n;s++){if(!l[s])continue;let e=s;while(e+1<n&&l[e+1])e++;const a=Math.round(s*size/r.STEP),b=Math.round((e+1)*size/r.STEP),L=r.P.length;let q='';
   for(let i=a;;i=Math.min(b,i+6)){const p=r.closed?r.P[i%L]:r.P[Math.min(L-1,i)];q+=(q?'L':'M')+(p.x*MAP).toFixed()+' '+(p.z*MAP).toFixed();if(i>=b)break}drawn+=q;s=e}}
 return drawn};
const box=el('dialog',{id:'dInsel',className:'broad hub'}),body=el('div');box.append(el('h2',{tabIndex:-1,autofocus:true,textContent:'Fortschritt'}),body);document.body.append(box);
let far=0;
function show(){
 const L=open(),all=L.reduce((a,q)=>a+q.all,0),got=L.reduce((a,q)=>a+q.got,0),len=L.reduce((a,q)=>a+q.len,0),wins=L.filter(full).length,map=document.createElementNS('http://www.w3.org/2000/svg','svg'),m=api.map(far);
 map.setAttribute('viewBox',m.view);map.setAttribute('class','won');map.setAttribute('role','img');map.setAttribute('aria-label','Karte mit deinen eroberten Straßen');map.innerHTML=m.html+line(m.zoom);
 const tabs=el('div',{className:'bar',role:'group',style:'margin:0 0 10px'},...api.maps.map((t,v)=>{const b=el('button',{textContent:t,onclick:()=>{far=v;show()}});b.setAttribute('aria-pressed',v===far);return b}));tabs.setAttribute('aria-label','Kartenausschnitt');
 const row=q=>el('div',{className:'award'},el('div',{className:'pips'},el('b',{textContent:q.name}),el('span',{textContent:full(q)?'Erobert':Math.floor(part(q)*100)+' %'})),meter(part(q),1,q.name+': '+Math.floor(part(q)*100)+' Prozent'),
  el('small',{textContent:dec(q.got*q.len/q.all/1000)+' von '+dec(q.len/1000)+' km'+(full(q)?'':' · '+coin(pay(q))+', wenn alles dir gehört')}));
 body.replaceChildren(api.ui().tiles([['Erobert',got&&got<all*.01?'unter 1':Math.floor(got/all*100)+'','%'],['Straßen',dec(got/all*len/1000),'von '+Math.round(len/1000)+' km'],['Regionen',wins+'','von '+L.length]]),
  tabs,map,el('p',{style:'margin-top:12px',textContent:'Jede Straße, die du mit Trainer fährst, gehört danach dir, auch in früheren Fahrten. '+(wins<SHIRT?'Für '+SHIRT+' ganz eroberte Regionen bekommst du das Trikot „Eroberer“.':'Das Trikot „Eroberer“ hast du schon.')+' In der freien Fahrt kommst du auf jede Straße.'}),
  ...[['haupt','Hauptinsel'],['feuer','Feuerinsel'],['nord','Nordland und weite Welt']].flatMap(([k,t])=>{const l=L.filter(q=>q.isle===k).sort((a,b)=>part(b)-part(a));return l.length?[el('h3',{textContent:t}),...l.map(row)]:[]}));
 if(!box.open)box.showModal()}
const line=(zoom=1)=>{const d=path(),f=(c,w)=>`<path class="mineWon" d="${d}" fill="none" stroke="${c}" stroke-width="${Math.round(w*zoom)}" stroke-linejoin="round" stroke-linecap="round"/>`;return f('#10303a',34)+f(api.colour(),20)};
return{tick,show,path,line,rescan,regions,nets,find,take,full,get state(){return st}}};
