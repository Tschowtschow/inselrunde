/* Stammfahrer: Wer einen Sprint (wertung.js) oder Anstieg (bergwertung.js) in den letzten 90 Tagen am häufigsten gefahren ist, trägt dort den Titel. Wie schnell, ist egal.

   Den Titel gibt es ab drei Fahrten. Bei Gleichstand teilt man ihn sich, so sehen zwei Freunde auf beiden Geräten dasselbe.
   Gezählt werden ganze Fahrten mit Trainer, ohne Testfahrten, Fähigkeiten und Power-ups, genau wie bei Bestzeiten.
   Gegen dich zählen die Fahrten deiner Freunde (freunde.js, sie schicken je Abschnitt nur die Anzahl) und die der sechs Rivalen aus karriere.js. Deren Fahrten sind gerechnet:
   Je Woche entscheidet eine feste Zufallszahl, ob einer dort war. Die Tabellen verschieben sich also langsam, sind aber auf jedem Gerät gleich.

   Schnittstelle, in index.html heißt das Objekt stamm:
     ride(s,r)         Abschnitt s ist mit dem Ergebnis r zu Ende: zählt mit, setzt r.stamm auf 1 (Titel) oder 2 (Titel ist neu), liefert den Satz für die Meldung
     board(s)          wer wie oft dort war: [{name, n, me, sim}], der häufigste zuerst
     label(s)          kurze Zeile für die Anzeige vor dem Abschnitt
     counts()          eigene Fahrten je Abschnitt für Freunde: {id: Anzahl}
     drop(r)           die Fahrten einer gelöschten Aufzeichnung r wieder abziehen
     titles(), section(open), detail(s), tag(text)  Teile für das Fenster in wertung.js */
self.stammfahrer=api=>{
const{konto,el,find}=api,KEY=accounts.key('inselrunde-stammfahrer'),DAY=864e5,SPAN=90,WEEKS=13,MIN=3,COINS=25;

/* ================= Gespeichertes: seg[id] = {Zeitpunkt: 1}, past: wann frühere Fahrten nachgetragen wurden ================= */
let st;const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const read=()=>{let q={};try{q=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){console.warn('Stammfahrer:',e.message)}st={seg:plain(q?.seg)?q.seg:{},past:q?.past||0}};
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){console.warn('Stammfahrer:',e.message)}};
read();addEventListener('storage',e=>{if(e.key===KEY)read()});
const mine=id=>{const l=Object.hasOwn(st.seg,id)?st.seg[id]:null,from=Date.now()-SPAN*DAY;let n=0;for(const t in l)if(+t>from)n++;return n};
const tidy=()=>{const from=Date.now()-(SPAN+1)*DAY;for(const id in st.seg){for(const t in st.seg[id])if(+t<from)delete st.seg[id][t];if(!Object.keys(st.seg[id]).length)delete st.seg[id]}};
const counts=()=>{const o={};for(const id in st.seg){const n=find(id)&&mine(id);if(n)o[id]=Math.min(999,n)}return o};
/* Einträge einer gespeicherten Fahrt: [Abschnitt, Zeitpunkt]. Fahrten von früher kennen nur ihren Beginn, dort hält die Nummer sie auseinander */
const entries=r=>[...(r.climbs||[]),...(r.sprints||[])].map((c,i)=>[c.id,c.at||r.id+i,c]).filter(([id,,c])=>c.trainer&&!c.test&&find(id));
async function backfill(){ // nur, solange keine Fahrt läuft, sonst hielte loeschen.js die Nachträge für einen Teil davon
 try{const l=await api.rides();if(api.ride.log.length)return;read();const from=Date.now()-SPAN*DAY;for(const r of l)if(r.id>from)for(const[id,at]of entries(r))(st.seg[id]??={})[at]=1;st.past=Date.now();write();api.news()}catch(e){console.warn('Stammfahrer:',e.message)}}
if(!st.past)setTimeout(backfill,2500);
const drop=r=>{read();for(const[id,at]of entries(r))if(st.seg[id]){delete st.seg[id][at];if(!Object.keys(st.seg[id]).length)delete st.seg[id]}write()};

/* ================= Tabellen ================= */
const chance=s=>{let a=2166136261;for(const c of s)a=Math.imul(a^c.charCodeAt(0),16777619);a^=a>>>13;a=Math.imul(a,0x5bd1e995);return((a^a>>>15)>>>0)/4294967296};
const memo=new Map();let week=0;
const rival=(s,c)=>{const w=Math.floor(Date.now()/DAY/7);if(w!==week){week=w;memo.clear()}const k=s.id+c.id;let n=memo.get(k);if(n!==undefined)return n;
 const p=chance('stamm'+k)**2*.3*Math.min(1,Math.max(.3,1.2-s.len/12000));n=0;for(let i=0;i<WEEKS;i++)if(chance(k+':'+(w-i))<p)n++;memo.set(k,n);return n}; // lange Anstiege fährt auch ein Rivale seltener
const board=s=>[{name:'Du',n:mine(s.id),me:true},...api.friends().filter(f=>f.s.n?.[s.id]&&Date.now()-f.at<SPAN*DAY).map(f=>({name:f.name,n:f.s.n[s.id]})),...api.rivals().map(c=>({name:c.name,n:rival(s,c),sim:true}))].filter(o=>o.n).sort((a,b)=>b.n-a.n||!!b.me-!!a.me||!!a.sim-!!b.sim);
const state=(s,l=board(s))=>{const n=l.find(o=>o.me)?.n||0,top=l[0]?.n||0;return{n,top,title:n>=MIN&&n===top,need:Math.max(MIN,top)-n,lead:top>=MIN?l[0]:null}};
const times=n=>n+(n===1?' Fahrt':' Fahrten');
const label=s=>{const q=state(s);return'Stammfahrer: '+(q.title?'du, '+times(q.n):q.lead?q.lead.name+', '+times(q.top):'noch frei')};

/* ================= Während der Fahrt ================= */
function ride(s,r){
 if(r.test||!r.trainer||!find(s.id))return'';
 read();tidy();const had=state(s).title;r.at=Date.now();(st.seg[s.id]??={})[r.at]=1;write();api.news();
 const q=state(s);let c=0;if(q.title){r.stamm=had?1:2;c=konto.earn(COINS,'Stammfahrer: '+s.name,{key:'stamm:'+s.id});if(c)konto.count('stamm')}
 if(!api.shown())return'';
 return q.title?(had?' Stammfahrer mit '+times(q.n)+'.':' Du bist jetzt Stammfahrer mit '+times(q.n)+' in '+SPAN+' Tagen!')+(c?' +'+c+' Münzen.':''):q.n>1&&q.need<3?' Noch '+times(q.need)+' bis zum Stammfahrer.':''}

/* ================= Teile für das Fenster ================= */
document.head.append(el('style',{textContent:'.trikot.stamm{background:#245fa8;color:#fff}'}));
const tag=(text='Stammfahrer')=>el('span',{className:'trikot stamm',textContent:text}),who=o=>o.name+(o.sim?' (simuliert)':'');
const ridden=()=>Object.keys(st.seg).map(id=>({s:find(id),n:mine(id)})).filter(o=>o.s&&o.n).map(o=>({s:o.s,...state(o.s)}));
const titles=()=>ridden().filter(o=>o.title).length;
const RULE='Wer einen Abschnitt in den letzten '+SPAN+' Tagen am häufigsten gefahren ist, ist dort Stammfahrer, egal wie schnell. Den Titel gibt es ab '+times(MIN)+' mit Trainer.';
function section(open){
 const l=ridden().sort((a,b)=>b.title-a.title||a.need-b.need||b.n-a.n);
 return[el('h3',{},tag()),el('p',{textContent:RULE}),...(l.length?[el('div',{className:'wide_'},api.ui().table(['Abschnitt','Deine Fahrten','Stammfahrer'],l.map(o=>[el('button',{textContent:o.s.name,onclick:()=>open(o.s.id)}),o.n+'',o.title?tag('Du'):o.lead?o.lead.name+', '+o.top:'noch frei'])))]:[])]}
function detail(s){
 const l=board(s),q=state(s,l),out=[el('h3',{textContent:'Stammfahrer'})];
 if(l.length){const t=api.ui().table(['Platz','Fahrer','Fahrten'],l.map(o=>[l.findIndex(x=>x.n===o.n)+1+'.',o.n===q.top&&o.n>=MIN?[who(o)+' ',tag()]:who(o),o.n+'']));t.className='rang';l.forEach((o,i)=>{if(o.me)t.tBodies[0].rows[i].className='me'});out.push(t)}
 out.push(el('p',{className:'fine',style:'margin-top:12px',textContent:(q.title?'':'Dir '+(q.need===1?'fehlt':'fehlen')+' noch '+times(q.need)+' bis zum Titel. ')+'Es zählen die letzten '+SPAN+' Tage.'}));return out}
return{ride,board,state,label,counts,drop,titles,section,detail,tag,backfill}};
