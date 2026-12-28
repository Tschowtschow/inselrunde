/* Prüft die Strecken in strecken.js und rechnet Länge, Höhenmeter und höchsten Punkt neu aus. Nach jeder Änderung an Straßen oder Strecken im Hauptordner laufen lassen:
     node werkzeug/welt/strecken.mjs
   Die App zeigt diese Zahlen in der Auswahl und baut den Verlauf erst, wenn er gebraucht wird. Bestzeiten hängen an der gerundeten Länge */
import fs from 'fs';import{welt}from'./lesen.mjs';
const{L}=await welt(true),{TOURS,joints,byId,tour}=L;(0,eval)(fs.readFileSync('strecken.js','utf8'));
const seen=new Set(TOURS.flatMap(q=>[q.id,q.name])),bad=[],out=[];
for(const q of self.STRECKEN){
 for(const v of[q.id,q.name]){if(seen.has(v))bad.push(q.id+': '+v+' gibt es schon');seen.add(v)}
 const lost=q.legs.filter(([r,a,b])=>!byId[r]||!joints[a]||!joints[b]);if(lost.length){bad.push(q.id+': unbekannte Straße oder Kreuzung in '+JSON.stringify(lost));continue}
 q.legs.forEach((l,i)=>{if(l[2]!==q.legs[(i+1)%q.legs.length][1])bad.push(q.id+': Lücke nach '+l[2])});
 const t=tour({...q,legs:q.legs.map(l=>[...l])}),jump=Math.max(...t.P.map((p,i)=>p.distanceTo(t.P[(i+1)%t.N])));if(jump>8)bad.push(q.id+': Sprung von '+jump.toFixed(1)+' m');
 const len=+t.LEN.toFixed(2);if(q.len&&Math.round(q.len)!==Math.round(len))console.log('neue Länge, alte Bestzeiten gelten nicht mehr:',q.id,q.len,len);
 out.push({id:q.id,name:q.name,info:q.info,len,up:Math.round(t.up),max:Math.round(t.max),start:q.start,legs:q.legs})}
if(bad.length){console.error(bad.join('\n'));process.exit(1)}
const head=fs.readFileSync('strecken.js','utf8').split('self.STRECKEN=')[0],row=q=>JSON.stringify(q).replace(/"(\w+)":/g,'$1:').replace(/"/g,"'");
fs.writeFileSync('strecken.js',head+'self.STRECKEN=[\n'+out.map(row).join(',\n')+'];\n');
console.log(out.length,'Strecken geprüft,',TOURS.length+out.length,'insgesamt');
