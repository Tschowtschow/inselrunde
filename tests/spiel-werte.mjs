/* Strecken, Höhen und Fahrphysik gegen gespeicherte Sollwerte aus dem Original (main, 98929da).
   Geprüft: jede Strecke in __sim.TOURS (Länge, Punkte, Anstieg, Prüfsumme über alle Punkte und Steigungen) und Tempo, Meter, Zeit, Höhenmeter
   auf mehreren Strecken, steilste Stelle bergauf und bergab, mit Wattwechseln 250 → 420 → 0 → 160 und Bildschritten von 1/60 bis 0,25 s.
   Nicht geprüft: Windschatten (Mitfahrer werden weit weggestellt), Power-ups, Fähigkeiten, eigene GPX-Strecken.
   node tests/spiel-werte.mjs            vergleicht mit tests/soll/spiel-werte.json
   ORDNER=… node tests/spiel-werte.mjs --soll   schreibt die Sollwerte neu (nur aus dem Original erzeugen)
   VERGLEICH=… node tests/spiel-werte.mjs       vergleicht statt mit der Datei mit einem zweiten Spielordner */
import fs from'fs';import{starte,pruefe,ende,hinweis}from'./hilfe.mjs';
const SOLL=new URL('./soll/spiel-werte.json',import.meta.url);
const messen=async ordner=>{const s=await starte({ordner});try{
 await s.p.evaluate(()=>{self.__hold=true;document.getElementById('sGo').click()});await s.p.waitForTimeout(300);
 const strecken=await s.p.evaluate(()=>{const q=__sim,o={},h=(s,v)=>(s*31+Math.round(v*1e4))%2147483647;
  for(const t of[...q.TOURS]){q.isle.use(t.id);const P=q.P,n=P.length,L=q.LEN;let p=0,g=0,up=0;for(let i=0;i<n;i++){p=h(h(h(p,P[i].x),P[i].y),P[i].z);if(i)up+=Math.max(0,P[i].y-P[i-1].y)}
   for(let i=0;i<600;i++)g=h(g,q.gradeAt(L*i/600));o[t.id]={laenge:+L.toFixed(3),punkte:n,anstieg:+up.toFixed(2),punktsumme:p,steigungssumme:g}}
  return o});
 const physik={};
 for(const id of['ring','hirsch','stelvio','w-mainufer','w-riff','s-riffbogen'])
  physik[id]=await s.p.evaluate(async id=>{const q=__sim,o={};q.cfg.tour=id;q.isle.use(id);if(q.isle.now.id!==id)return{fehlt:{grade:0,verlauf_v_d_t_hm:[[q.isle.now.id]]}};let auf=0,ab=0,hi=-99,lo=99;
   for(let d=0;d<q.LEN;d+=50){const g=q.gradeAt(d);if(g>hi){hi=g;auf=d}if(g<lo){lo=g;ab=d}}
   for(const[lage,start]of[['bergauf',auf],['bergab',ab],['start',100]])for(const dt of lage==='start'?[1/60,1/30,.1,.25]:[1/30,.25]){
    Object.assign(q.ride,{d:start,v:5,t:0,up:0,real:0,done:false,anlauf:false,echt:null,test:true});q.gather();q.live.trainer=true;q.live.cad=88;const r=[];
    const N=Math.round(40/dt);for(let i=0;i<N;i++){const t=i*dt;q.live.w=t<10?250:t<20?420:t<30?0:160;q.live.at=performance.now();
     for(const b of q.BOTS)b.d=q.ride.d-600;q.tick(dt);if(i%Math.round(5/dt)===0||i===N-1)r.push([+q.ride.v.toFixed(4),+q.ride.d.toFixed(3),+q.ride.t.toFixed(3),+q.ride.up.toFixed(3)]);if(i%200===199)await new Promise(o=>setTimeout(o,0))}
    o[lage+' dt='+dt.toFixed(3)]={grade:+q.gradeAt(start).toFixed(3),verlauf_v_d_t_hm:r}}
   return o},id);
 return{daten:{strecken,physik},fehler:s.fehler}}finally{await s.zu()}};
const ist=await messen();
if(process.argv.includes('--soll')){fs.writeFileSync(SOLL,JSON.stringify(ist.daten));hinweis('Sollwerte geschrieben:',Object.keys(ist.daten.strecken).length,'Strecken');process.exit(0)}
const soll=process.env.VERGLEICH?(await messen(process.env.VERGLEICH)).daten:JSON.parse(fs.readFileSync(SOLL));
const gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const namen=new Set([...Object.keys(soll.strecken),...Object.keys(ist.daten.strecken)]),anders=[...namen].filter(n=>!gleich(soll.strecken[n],ist.daten.strecken[n]));
pruefe(`${namen.size} Strecken: Länge, Punkte, Höhen und Steigungen wie im Original`,!anders.length,anders.join(', '));
for(const id in soll.physik)for(const fall in soll.physik[id]){const a=soll.physik[id][fall],b=ist.daten.physik[id]?.[fall];
 pruefe(`Physik ${id} ${fall} (${a.grade} %)`,gleich(a,b),gleich(a,b)?'Ende v,d,t,hm '+a.verlauf_v_d_t_hm.at(-1):'soll '+a.verlauf_v_d_t_hm.at(-1)+', ist '+b?.verlauf_v_d_t_hm.at(-1))}
pruefe('ohne Skriptfehler',!ist.fehler.length,ist.fehler.slice(0,3).join(' | '));
ende();
