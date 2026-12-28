/* Ladebildschirm: Ein Rennradfahrer fährt über das Höhenprofil, während die Insel entsteht. Das Stück hinter ihm ist der Ladebalken.
   Wird gleich zu Beginn der Seite geladen und verdeckt alles, bis das Menü sofort auf jeden Druck reagiert.

   weiter()   der nächste Abschnitt beginnt. Liefert ein Versprechen, das nach dem nächsten Bild eingelöst wird
   fertig()   die Insel steht: die ersten Bilder abwarten, ins Ziel fahren, Menü zeigen
   fehler()   die Insel kommt nicht: Menü mit der Meldung in #loadmsg zeigen, Knöpfe für die Insel sperren
   tot        true nach fehler()

   Beim Bauen steht die Seite immer wieder bis zu einer Sekunde still. Deshalb läuft hier alles über Animationen von transform, die der Browser
   auch dann weiterzeichnet: Bei jedem Abschnitt fährt der Fahrer schon auf dessen Ende zu, so schnell, wie es beim letzten Start gedauert hat. */
self.ladebild=(()=>{
const $=i=>document.getElementById(i),body=document.body,box=$('lade'),KEY='rennrad-ladezeit',ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Jeder weiter()-Aufruf rückt um einen Text vor, der letzte gilt für die ersten Bilder in fertig() */
const TEXTE=['Das Rad wird aus dem Keller geholt','Berge werden aufgeschüttet','Die Hafenstadt wird geplant','Das Meer läuft ein','Straßen werden asphaltiert','Bäume werden gepflanzt','Häuser werden gestrichen','Cafés stellen die Stühle raus','Mitfahrer pumpen ihre Reifen auf','Ortsschilder werden aufgestellt','Die Sonne wird angeknipst','Jochen sucht seine Trillerpfeife','Noch schnell die Kette ölen'];
let zeiten=[0,1000,1300,2700,2950,3200,3400,3450,4250,5050,5170,6150,6750,8500]; // Beginn jedes Abschnitts in ms und das Ende, danach die Werte vom letzten Start
try{const z=JSON.parse(localStorage.getItem(KEY));if(z?.length===zeiten.length&&z.every((t,i)=>Number.isFinite(t)&&(!i||t>=z[i-1]))&&z.at(-1)>0)zeiten=z}catch{}
const neu=[0];let nr=0,tot=false,vorbei=false,textAt=-1e9;

/* Szene. Maße des Rads: Radstand rund 100 Einheiten, Ursprung am Boden unter dem Tretlager, y nach unten */
const NS='xmlns="http://www.w3.org/2000/svg"',L=(p,c,w)=>`<polyline points="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const HUEFTE=[-20,-94],LAGER=[-4,-29],KURBEL=16,OBEN=44,UNTEN=44;
let W=0,H=0,k=1,von=0,bis=0,p0=0,p1=0,lauf=null;
const hoch=x=>{const u=x/W,g=(m,s)=>Math.exp(-((u-m)**2)/(2*s*s)),a=Math.min(W*.085,H*.16);return H*.74-a*(g(.3,.1)*.75+g(.68,.12)*1.25-g(.49,.06)*.1)}; // Höhe der Straße in Pixeln von oben
const ort=p=>{const x=von+(bis-von)*p,h=hoch(x-52*k),v=hoch(x+50*k);return{x,y:(h+v)/2,w:Math.atan2(v-h,102*k)}}; // beide Räder stehen auf der Straße
const teil=(cls,x,y,inhalt,innen='')=>`<div class="${cls}" style="left:${x*k}px;top:${y*k}px"><svg ${NS} width="${200*k}" height="${200*k}" viewBox="-100 -100 200 200" style="left:${-100*k}px;top:${-100*k}px">${inhalt}</svg>${innen}</div>`;
const bein=(cls,haut,schuh,hose)=>teil('ober '+cls,...HUEFTE,L(`0,0 ${OBEN},0`,haut,10)+L(`0,0 ${OBEN*.72},0`,hose,14),teil('unter '+cls,OBEN,0,L(`0,0 ${UNTEN-4},0`,haut,8)+L(`${UNTEN-13},0 ${UNTEN-5},0`,'#fff6e6',8)+L(`${UNTEN},2 ${UNTEN+1},-10`,schuh,8)));
const rad=x=>teil('rund',x,-34,`<circle r="31" fill="none" stroke="#10303a" stroke-width="5"/><circle r="27" fill="none" stroke="#d9e4e4" stroke-width="2"/>`+Array.from({length:8},(_,i)=>{const a=i*Math.PI/8,c=26*Math.cos(a),s=26*Math.sin(a);return`<path d="M${-c},${-s}L${c},${s}" stroke="#10303a" stroke-opacity=".45" stroke-width="1"/>`}).join('')+'<circle r="4" fill="#10303a"/><path d="M12,-24L17,-20" stroke="#ffd24a" stroke-width="4"/>');
function malen(){
  W=innerWidth;H=innerHeight;k=Math.max(.8,Math.min(1.7,W/620,H/480));von=88*k;bis=W-122*k;
  let d='';for(let i=0;i<=120;i++)d+=`L${(i/120*W).toFixed(1)},${hoch(i/120*W).toFixed(1)}`;const land=`M0,${H}${d}L${W},${H}Z`,kante='M'+d.slice(1);
  const strich='<path d="'+kante+'" fill="none" stroke="#10303a" stroke-width="7"/><path d="'+kante+'" fill="none" stroke="#fff6e6" stroke-width="1.500" stroke-dasharray="14 12"/>';
  const berge=(y,h,c,s)=>{let q=`M0,${H}`;for(let i=0;i<=60;i++){const u=i/60;q+=`L${(u*W).toFixed()},${(H*y-H*h*(.5+.3*Math.sin(u*7+s)+.2*Math.sin(u*17+s*3))).toFixed()}`}return`<path d="${q}L${W},${H}Z" fill="${c}"/>`};
  const svg=(cls,q)=>`<svg ${NS} class="${cls}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${q}</svg>`,zx=W-26*k,zy=hoch(zx);
  $('ladeB').innerHTML=svg('',`<circle cx="${W*.78}" cy="${H*.2}" r="${34*k}" fill="#ffd24a"/>`+berge(.66,.2,'#a9d8cf',1)+berge(.72,.13,'#7dbfae',4)+`<path d="${land}" fill="#1c8c96"/>`+strich)
    +`<div id="ladeF"><div>${svg('',`<path d="${land}" fill="#ff5a3c"/>`+strich)}</div></div>`
    +`<svg ${NS} width="${60*k}" height="${120*k}" viewBox="-30 -115 60 120" style="left:${zx-30*k}px;top:${zy-115*k}px"><path d="M0,0V-108" stroke="#10303a" stroke-width="5" stroke-linecap="round"/><path d="M0,-108h-28v20h28z" fill="#fff6e6"/>${[0,1,2,3,4,5].map(i=>`<rect x="${-28+i%3*9.33+(i>2?4.67:0)}" y="${i>2?-98:-108}" width="4.67" height="10" fill="#10303a"/>`).join('')}</svg>`
    +'<div id="ladeR">'+bein('fern','#b98566','#0b222a','#0b222a')+rad(-52)+rad(50)
    +teil('',0,0,L('-52,-34 -4,-29 32,-76 -16,-76 -52,-34','#ff5a3c',5)+L('-4,-29 -19,-84','#ff5a3c',5)+L('50,-34 34,-84 44,-88','#10303a',4)+L('44,-88 53,-84 50,-73','#10303a',4)+L('-28,-86 -10,-86','#10303a',6))
    +teil('kurbel',...LAGER,L(`${-KURBEL},0 ${KURBEL},0`,'#10303a',4)+'<circle r="8" fill="none" stroke="#10303a" stroke-width="3"/>')+bein('nah','#e0a884','#10303a','#10303a')
    +teil('',0,-40,L('-20,-54 -6,-76 20,-88','#fff6e6',20)+L('-20,-54 -17,-59','#10303a',18)+'<path d="M-14,-74L18,-97" stroke="#ff5a3c" stroke-width="5"/>'+L('18,-86 30,-64','#fff6e6',9)+L('30,-64 46,-48','#e0a884',7)+'<circle cx="37" cy="-101" r="10" fill="#e0a884"/><path d="M23,-104a14,14 0 0 1 28,-1l-3,1z" fill="#ff5a3c" stroke="#ff5a3c" stroke-width="3" stroke-linejoin="round"/><path d="M42,-102h7" stroke="#10303a" stroke-width="4" stroke-linecap="round"/>')+'</div>';
  if(!ruhig)treten();
}
/* Beine: Knie und Knöchel so drehen, dass der Fuß dem Pedal folgt */
function treten(){
  const N=24,o={duration:760,iterations:1/0},ganz=[{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],R=$('ladeR');
  for(const e of R.querySelectorAll('.rund'))e.animate(ganz,{...o,duration:900});
  R.querySelector('.kurbel').animate(ganz,o);
  for(const[cls,start]of[['nah',0],['fern',Math.PI]]){const A=[],B=[];
    for(let i=0;i<=N;i++){const f=start+i/N*2*Math.PI,x=LAGER[0]+KURBEL*Math.cos(f)-HUEFTE[0],y=LAGER[1]+KURBEL*Math.sin(f)-4-HUEFTE[1],d=Math.min(Math.hypot(x,y),OBEN+UNTEN-.1);
      const a=Math.atan2(y,x)-Math.acos((OBEN**2+d*d-UNTEN**2)/(2*OBEN*d)),b=Math.atan2(y-OBEN*Math.sin(a),x-OBEN*Math.cos(a));A.push({transform:`rotate(${a}rad)`});B.push({transform:`rotate(${b-a}rad)`})}
    R.querySelector('.ober.'+cls).animate(A,o);R.querySelector('.unter.'+cls).animate(B,o)}
}

/* Fahren: von da, wo der Fahrer gerade ist, bis p in ms Millisekunden */
const stand=()=>lauf?p0+(p1-p0)*(lauf.effect.getComputedTiming().progress??1):p1;
function fahren(p,ms){
  const a=stand(),n=Math.max(2,Math.ceil(Math.abs(p-a)*60)),o={duration:Math.max(1,ms),easing:'cubic-bezier(.3,.45,.6,1)',fill:'forwards'},x0=ort(a).x,x1=ort(p).x;
  const bahn=Array.from({length:n+1},(_,i)=>{const q=ort(a+(p-a)*i/n);return{transform:`translate(${q.x}px,${q.y-3}px) rotate(${q.w}rad)`}});
  p0=a;p1=p;lauf=$('ladeR').animate(bahn,o);
  $('ladeF').animate([x0,x1].map(x=>({transform:`translateX(${x-W}px)`})),o);$('ladeF').firstChild.animate([x0,x1].map(x=>({transform:`translateX(${W-x}px)`})),o);
  box.setAttribute('aria-valuenow',Math.round(a*100));
  return lauf;
}
const los=()=>{fahren(zeiten[nr+1]/zeiten.at(-1)*.97,(zeiten[nr+1]-zeiten[nr])*1.1);const t=performance.now();if(t-textAt>650){textAt=t;$('ladeT').textContent=TEXTE[nr]+'\u00a0…'}};
const bild=()=>document.hidden?Promise.resolve():Promise.race([new Promise(ok=>requestAnimationFrame(ok)),new Promise(ok=>setTimeout(ok,60))]);
const weiter=()=>{if(!vorbei&&nr<TEXTE.length-1){neu[++nr]=Math.round(performance.now());los()}return bild()};
const drehen=()=>{const p=stand(),ziel=p1;malen();lauf=null;p0=p1=p;fahren(ziel,1500)};
const weg=()=>{vorbei=true;removeEventListener('resize',drehen);body.classList.remove('laedt');$('start').inert=false;box.classList.add('weg');setTimeout(()=>box.remove(),600)};
malen();los();$('start').inert=true;addEventListener('resize',drehen);
try{indexedDB.deleteDatabase('inselrunde-start')}catch{} // Startbilder einer früheren Fassung
const fehler=()=>{tot=true;for(const b of document.querySelectorAll('#bRoute,#bTempo,#bCareer,#bGarageStart,#bShopStart,#bFreunde,#sGo'))b.disabled=true;if(!vorbei)weg()};
addEventListener('load',()=>setTimeout(()=>{if(nr||vorbei)return;$('loadmsg').textContent='Die Inselrunde konnte nicht starten. Bitte neu laden.';fehler()},8000)); // ein Skript ist gescheitert
return{weiter,fehler,get tot(){return tot},
  async fertig(){while(nr<TEXTE.length-1)await weiter(); // die ersten Bilder dauern am längsten, erst danach reagiert das Menü sofort
    for(let i=0;i<3;i++)await new Promise(ok=>requestAnimationFrame(ok));
    if(neu.length===TEXTE.length&&!document.hidden)try{localStorage.setItem(KEY,JSON.stringify([...neu,Math.round(performance.now())]))}catch{}
    box.setAttribute('aria-valuenow',100);await Promise.race([fahren(1,350).finished,new Promise(ok=>setTimeout(ok,700))]);weg()}};
})();
