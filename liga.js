/* Liga der Karriere: fünf Klassen, jede Woche eine Tabelle mit zehn Fahrern, danach Auf- und Abstieg.

   Die Gegner sind simuliert. Ihre Punkte hängen nur von Klasse und Woche ab, nicht davon, wie viel du fährst: Aus Woche und Klasse entsteht
   immer dieselbe Tabelle, deshalb wird nur dein Stand gespeichert. Deine Punkte kommen aus den Fahrten im Konto und den Siegen gegen Rivalen.
   state() liefert das Objekt, in dem die Liga ihren Stand ablegt: {lv, week, rv, hist, idle, news} */
self.liga=({konto,rivals,wins,state,keep,earn})=>{
const CLASS=[['Bronze',5,70,'#b0703c'],['Silber',30,130,'#8a949c'],['Gold',70,200,'#d39a1c'],['Platin',120,290,'#3f8f97'],['Diamant',180,400,'#5a6fd0']]; // Name, wenigste und meiste Punkte der Gegner in einer Woche
const SIZE=10,UP=3,DOWN=3,WIN=10;
const NAMES='Arne,Britta,Cem,Dörte,Enno,Fenja,Gunnar,Hanne,Ivo,Jule,Kaja,Lasse,Merle,Nils,Olga,Per,Ronja,Sören,Thea,Veit,Wiebke,Xaver,Yusuf,Zora'.split(',');
const monday=(t,n=0)=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7+7*n);return+d};
const dice=s=>{let a=2166136261;for(const c of s)a=Math.imul(a^c.charCodeAt(0),16777619);return()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const mix=(l,rnd)=>{l=[...l];for(let i=l.length-1;i>0;i--){const j=rnd()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}return l};
const tag=w=>new Date(w).toLocaleDateString('sv'); // Woche als Datum, unabhängig von der Uhrzeit
const me=()=>{const s=state();if(!Number.isFinite(s.week))Object.assign(s,{lv:0,week:monday(Date.now()),rv:Object.fromEntries(rivals.map((c,i)=>[c.id,i%3===1?1:0])),hist:[],idle:0,news:null}),keep();return s};

/* Punkte: 1 je Kilometer, 1 je 20 Höhenmeter, 10 je gewonnenem Duell */
const score=(a,b)=>{let km=0,up=0;for(const[id,r]of Object.entries(konto.rides))if(+id>=a&&+id<b){km+=(r.d||0)/1000;up+=(r.up||0)/20}
 const duels=wins().filter(w=>w.t>=a&&w.t<b).length*WIN;return{km:Math.floor(km),up:Math.floor(up),duels,all:Math.floor(km)+Math.floor(up)+duels}};
/* Tabelle einer Woche zum Zeitpunkt now, ohne dich */
const field=(week,lv,rv,now)=>{const rnd=dice(tag(week)+lv),[,lo,hi]=CLASS[lv],in_=rivals.filter(c=>rv[c.id]===lv),who=[...in_.map(c=>({name:c.name,id:c.id})),...mix(NAMES,rnd).slice(0,SIZE-1-in_.length).map(name=>({name}))];
 return mix(who,rnd).map((q,i)=>{const total=lo+(hi-lo)*(i+rnd())/(SIZE-1),n=2+(rnd()*4|0),rides=Array.from({length:n},()=>({w:.5+rnd(),at:week+((rnd()*7|0)*24+7+rnd()*13)*36e5})),sum=rides.reduce((a,r)=>a+r.w,0);
  return{...q,pts:Math.floor(rides.reduce((a,r)=>a+(r.at<=now?r.w/sum*total:0),0)+1e-6)}})};
const rank=(week,lv,rv,now,mine)=>[{name:'Du',me:true,pts:mine},...field(week,lv,rv,now)].sort((a,b)=>b.pts-a.pts||!!b.me-!!a.me).map((q,i)=>({...q,place:i+1})); // bei Gleichstand stehst du vorn
const zone=(place,lv)=>place<=UP&&lv<CLASS.length-1?1:place>SIZE-DOWN&&lv>0?-1:0;

/* Abgelaufene Wochen abrechnen */
function settle(now=Date.now()){
 const s=me();let changed=false;
 while(monday(s.week,1)<=now){
  const end=monday(s.week,1),p=score(s.week,end).all,list=rank(s.week,s.lv,s.rv,end,p),mine=list.find(q=>q.me),lv=s.lv,rnd=dice('rv'+tag(s.week));
  let move=zone(mine.place,lv);if(!p){move=s.idle?0:Math.min(0,move);s.idle=1}else s.idle=0; // wer länger pausiert, steigt nur einmal ab
  s.lv+=move;
  for(const c of rivals){const q=list.find(x=>x.id===c.id);if(q)s.rv[c.id]=lv+zone(q.place,lv);else if(rnd()<.5)s.rv[c.id]+=Math.sign(s.lv-s.rv[c.id])}
  const coins=p&&mine.place<=3?Math.round([150,100,60][mine.place-1]*(1+lv*.25)/5)*5:0;
  const o={week:s.week,lv,place:mine.place,pts:p,move,coins};s.hist=[o,...s.hist].slice(0,20);s.week=end;if(p||move)s.news=o;changed=true;keep(); // erst merken, dann auszahlen
  if(coins)earn(coins,CLASS[lv][0]+'liga, Platz '+mine.place,'liga:'+tag(o.week))}
 if(changed)keep();return changed}
const table=(now=Date.now())=>{const s=me();return rank(s.week,s.lv,s.rv,now,score(s.week,monday(s.week,1)).all)};
return{CLASS,settle,table,zone,score:()=>{const s=me();return score(s.week,monday(s.week,1))},get s(){return me()},get end(){return monday(me().week,1)},get name(){return CLASS[me().lv][0]+'liga'}}};
