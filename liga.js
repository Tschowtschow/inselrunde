/* Liga der Karriere: fünf Klassen. Eine Saison besteht aus vier Ligarennen gegen neun simulierte Gegner, danach Auf- und Abstieg.

   Die Rennen selbst fährt rundfahrt.js aus (launch), gestartet werden sie über kampagne.js. Hier stehen Gegner, Punkte und Tabelle.
   state() liefert das Objekt, in dem die Liga ihren Stand ablegt: {lv, rv, season, hist, news}. rv ist die Klasse jedes Rivalen.
   In der ersten Fassung gab es statt der Rennen eine Wochentabelle für gefahrene Kilometer. Wer daraus einen Stand hat, nimmt ihn mit, siehe convert(). */
self.liga=({konto,rivals,state,keep,earn,power,ftp,dice,NAMES})=>{
const CLASS=[['Bronze',.84,'#b0703c'],['Silber',.89,'#8a949c'],['Gold',.94,'#d39a1c'],['Platin',.98,'#3f8f97'],['Diamant',1.03,'#5a6fd0']]; // Name, Leistung der Gegner als Anteil ihrer Schwelle
const ON=[[['wein',2],['kap',2],['wald',1],['altstadt',2]],[['alm',1],['kap',2],['mauer',1],['feuer',2]],[['quer',1],['bruecke',1],['mauer',1],['ring',1]]]; // Strecke und Runden: Bronze und Silber, Gold, ab Platin
const POINTS=[15,12,10,8,6,5,4,3,2,1],SIZE=10,UP=3,DOWN=3;
const course=(lv,i)=>ON[Math.max(0,Math.min(2,lv-1))][i];
const me=()=>{const s=state();if(!Number.isFinite(s.lv))Object.assign(s,{lv:0,hist:[],news:null});if(!s.rv)s.rv=Object.fromEntries(rivals.map((c,i)=>[c.id,i%3===1?1:0]));if(!s.v)convert(s);if(!s.season)open(s);return s};
/* Stand der Wochentabelle übernehmen: ein Aufstiegsplatz steigt auf, jeder andere Punktestand gibt einen Vorsprung in der ersten Saison */
function convert(s){
 s.v=2;s.hist=(Array.isArray(s.hist)?s.hist:[]).map(h=>({t:h.week||Date.now(),lv:h.lv||0,place:h.place,pts:h.pts,move:h.move||0}));
 if(Number.isFinite(s.week)){let p=0;for(const[id,r]of Object.entries(konto.rides))if(+id>=s.week)p+=(r.d||0)/1000+(r.up||0)/20;
  const need=[55,108,170,250,1/0][s.lv];if(p>=need){s.hist=[{t:s.week,lv:s.lv,place:3,pts:Math.floor(p),move:1},...s.hist];s.news=s.hist[0];s.lv++}else s.bonus=Math.min(10,Math.ceil(p/need*10))||0;delete s.week;delete s.idle}
 keep()}
function open(s){
 const n=s.hist.length,rnd=dice('saison'+n+s.lv+Date.now()),mates=rivals.filter(c=>s.rv[c.id]===s.lv).slice(0,SIZE-1),names=[...NAMES].sort(()=>rnd()-.5),free=SIZE-1-mates.length;
 s.season={race:0,me:s.bonus||0,bonus:s.bonus||0,log:[],field:[...mates.map(c=>({n:c.name,id:c.id,w:Math.round(power(c.id)),kg:c.kg,cda:c.cda,p:0})),...Array.from({length:free},(_,i)=>{const kg=Math.round(57+rnd()*26);return{n:names[i],kg,cda:.3,p:0,w:Math.round(Math.min(kg*5.4,ftp()*(kg/75)**.7*(.68+.34*(i+rnd())/free)))}})]};
 delete s.bonus;keep()}
const table=()=>{const q=me().season;return[{n:'Du',me:true,p:q.me},...q.field].sort((a,b)=>b.p-a.p||!!b.me-!!a.me).map((o,i)=>({...o,place:i+1}))};
const zone=(place,lv)=>place<=UP&&lv<CLASS.length-1?1:place>SIZE-DOWN&&lv>0?-1:0;
const next=()=>{const s=me(),[tour,laps]=course(s.lv,s.season.race);return{tour,laps,nr:s.season.race+1,of:4,f:CLASS[s.lv][1],field:s.season.field,seed:'liga'+s.hist.length+s.lv+s.season.race}};
/* Ergebnis eines Ligarennens eintragen. r: {place, order}. Liefert {pts, end}, end ist der Abschluss der Saison */
function enter(r){
 const s=me(),q=s.season,pts=POINTS[r.place-1]||0;q.me+=pts;
 [...r.order].sort((a,b)=>a.time-b.time).forEach((o,i)=>{const f=q.field.find(x=>x.n===o.n);if(f)f.p+=POINTS[i+(i+1>=r.place?1:0)]||0});
 q.log.push({place:r.place,pts});q.race++;if(q.race<4){keep();return{pts}}
 const list=table(),mine=list.find(o=>o.me),lv=s.lv,move=zone(mine.place,lv),rnd=dice('rv'+Date.now());s.lv+=move;
 for(const c of rivals){const o=list.find(x=>x.id===c.id);if(o)s.rv[c.id]=lv+zone(o.place,lv);else if(rnd()<.5)s.rv[c.id]+=Math.sign(s.lv-s.rv[c.id])}
 const end={t:Date.now(),lv,place:mine.place,pts:mine.p,move};s.hist=[end,...s.hist].slice(0,20);s.season=null;s.news=end;open(s);keep(); // erst merken, dann auszahlen
 end.coins=mine.place<=3?earn(Math.round([200,140,90][mine.place-1]*(1+lv*.25)/5)*5,CLASS[lv][0]+'liga, Platz '+mine.place):0;keep();return{pts,end}}
return{CLASS,POINTS,table,zone,next,enter,course,get s(){return me()},get name(){return CLASS[me().lv][0]+'liga'}}};
