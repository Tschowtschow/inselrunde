/* Drehen sich die Räder beim Aufsteigen, Losfahren und Fahren, so schnell wie das Rad rollt? Früher fiel ein Teil davon in einen Kommentar, ohne dass ein Test es merkte.
   Nicht geprüft: Räder anderer Fahrer, Aussehen. */
import{starte,pruefe,ende}from'./hilfe.mjs';
const s=await starte();
const r=await s.p.evaluate(async()=>{self.__hold=true;const q=__sim,g=q.me.g,dreh=()=>{const m=new Map();g.traverse(o=>m.set(o,o.rotation.x));return m};
 const lauf=(auf,cad)=>{const a=dreh();for(let i=0;i<60;i++){q.me.auf(auf);q.me.step(1/60,5,cad)}const b=dreh();return[...b].map(([o,x])=>x-(a.get(o)??x)).filter(d=>d>8&&d<30).length}; // 5 m/s, eine Sekunde: rund 15 rad
 return{faehrt:lauf(null,80),steht:lauf(.3,0),sitztAuf:lauf(2,0),tritt:lauf(2.7,60)}});
pruefe('Räder drehen sich in der Fahrt',r.faehrt>=2,r.faehrt);
for(const k of['steht','sitztAuf','tritt'])pruefe('Räder drehen sich beim Losfahren ebenso: '+k,r[k]>=2,r[k]);
pruefe('ohne Fehler',!s.fehler.length,s.fehler.join(' | '));
await s.zu();ende();
