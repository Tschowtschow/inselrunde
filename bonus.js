/* Bonusstrecken: Jeden Monat sind acht der vorhandenen Strecken ausgelost. Wer eine davon in diesem Monat zum ersten Mal ganz fährt, bekommt die Münzen für die Runde doppelt.
   Der Monat selbst ist das Los, deshalb haben alle dieselben Strecken und nichts muss gepflegt, geladen oder gespeichert werden. Neue Strecken kommen von selbst in den Topf.
     self.bonus({konto,tours})  liefert
       of(id,t)      null oder {n, got}: Münzen für diese Strecke im Monat von t, und ob sie schon geholt sind
       pay(q,t)      Runde auf der Strecke q geschafft, die zur Zeit t begonnen hat. Liefert die gutgeschriebenen Münzen, konto.earn prüft Trainer und Testfahrt
       month(t), next(t)  „Dezember“ und „1. Januar“ */
(()=>{
const TOPF=[[0,15,3],[15,35,3],[35,1/0,2]]; // von km, bis km, so viele Strecken: für jeden Trainingstag ist etwas dabei
const los=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);return(h^h>>>16)>>>0};
const key=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
self.bonus=({konto,tours})=>{
let was='',now=new Map();
const drawn=t=>{const m=key(t),k=m+':'+tours.length;if(k!==was){was=k;now=new Map();
  for(const[a,b,n]of TOPF)for(const q of tours.filter(q=>q.LEN/1000>=a&&q.LEN/1000<b).map(q=>[los(m+q.id),q]).sort((x,y)=>x[0]-y[0]).slice(0,n))now.set(q[1].id,konto.pay({d:q[1].LEN,up:q[1].up}))}
 return now};
const paid=(id,t)=>'bonus:'+key(t)+':'+id;
return{
 of(id,t=Date.now()){const n=drawn(t).get(id);return n?{n,got:Object.hasOwn(konto.paid,paid(id,t))}:null},
 pay(q,t){const n=drawn(t).get(q.id);return n?konto.earn(n,'Bonusstrecke '+q.name,{key:paid(q.id,t)}):0},
 month:(t=Date.now())=>new Date(t).toLocaleDateString('de-DE',{month:'long'}),
 next:(t=Date.now())=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth()+1,1).toLocaleDateString('de-DE',{day:'numeric',month:'long'})}}};
})();
