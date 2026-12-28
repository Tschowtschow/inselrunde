/* Formkurve: wie fit und wie müde man über die Wochen ist, gerechnet aus der Belastung der gespeicherten Fahrten.

   Jede Fahrt hinterlässt beides: etwas Fitness, die über rund sechs Wochen abklingt, und mehr Ermüdung, die nach etwa einer Woche weg ist.
   Frische ist Fitness minus Ermüdung. Die Belastung ist dieselbe wie in der Auswertung und in workouts.js: 100 entspricht einer Stunde an der Schwelle.
   Fitness 50 heißt also: Im Schnitt der letzten Wochen kamen am Tag 50 Punkte Belastung zusammen.

   index.html ruft self.formkurve(api) auf und danach
     at(t, more)      Stand zum Zeitpunkt t (Millisekunden, sonst jetzt). more: geplante Einheiten [{at, load}], die mitzählen sollen.
                      Fahrten nach t zählen nicht. Liefert {fit, tired, fresh, state, known}:
                      state  'leer' keine Fahrt, 'neu' weniger als zwei Wochen Daten, sonst 'frisch', 'normal', 'belastet', 'platt' oder 'pause'
                      known  Tage seit der ersten Fahrt. Unter 42 ist die Fitness eher zu niedrig, weil frühere Fahrten fehlen
     rest(t)          in wie vielen Tagen man ohne weitere Fahrt frisch ist, 0 wenn schon jetzt
     view(charts)     der Abschnitt für die Statistik
   Die Belastung je Fahrt steht als load in konto.rides. Wird eine Fahrt gelöscht, fehlt sie auch hier. */
self.formkurve=({el,konto})=>{
const DAY=864e5,FIT=42,TIRED=7,YOUNG=14,LONG=10; // Tage: Abklingen von Fitness und Ermüdung, ab wann ein Urteil Sinn hat, ab wann es eine Pause ist
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),gain=d=>1-Math.exp(-1/d); // gain: Wer jeden Tag gleich viel fährt, landet bei genau dieser Zahl
const loads=()=>Object.entries(konto.rides).filter(([,r])=>r.load>0).map(([id,r])=>({at:+id+(r.t||0)*1000,load:r.load})).sort((a,b)=>a.at-b.at);
/* Ab wann man frisch, belastet oder platt ist, richtet sich nach der Fitness: Wer viel fährt, verträgt mehr */
const judge=(fit,fresh,since,known)=>known<YOUNG?'neu':since>=LONG?'pause':fresh<-clamp(fit*.5,18,30)?'platt':fresh<-clamp(fit*.2,6,10)?'belastet':fresh>clamp(fit*.1,2,5)?'frisch':'normal';
const calc=(L,t)=>{let fit=0,tired=0,first=null,last=0;for(const r of L){if(r.at>t)continue;const d=(t-r.at)/DAY;fit+=r.load*gain(FIT)*Math.exp(-d/FIT);tired+=r.load*gain(TIRED)*Math.exp(-d/TIRED);first=Math.min(first??r.at,r.at);last=Math.max(last,r.at)}
 const known=first===null?0:(t-first)/DAY,fresh=fit-tired;return{fit,tired,fresh,known,state:first===null?'leer':judge(fit,fresh,(t-last)/DAY,known)}};
const at=(t=Date.now(),more=[])=>calc([...loads(),...more],t);
const rest=(t=Date.now(),L=loads())=>{for(let d=0;d<60;d++){const q=calc(L,t+d*DAY);if(q.state==='leer')return 0;if(q.fresh>clamp(q.fit*.1,2,5)||q.fresh>=0&&q.fit<2)return d}return 60};

const TELL={
 neu:['Noch zu früh für ein Urteil','Fahr ein paar Wochen weiter, dann zeigt die Kurve, wie es um deine Form steht.'],
 frisch:['Du bist frisch','Ein guter Tag für einen Test, ein Rennen oder eine harte Einheit.'],
 normal:['Belastung und Erholung halten sich die Waage','Du kannst normal weitertrainieren.'],
 belastet:['Du bist im Training','Du bist etwas müde, und genau davon wirst du fitter. Plane zwischendurch lockere Tage ein.'],
 platt:['Du bist ziemlich müde','Heute lieber locker rollen oder frei machen.'],
 pause:['Du bist ausgeruht, aber deine Fitness sinkt','Eine lockere Fahrt ist ein guter Wiedereinstieg.']};
const RANGE=[['6 Wochen',42],['3 Monate',91],['1 Jahr',365]];let range=1;
const date=(t,o={day:'numeric',month:'numeric'})=>new Date(t).toLocaleDateString('de-DE',o),whole=v=>String(Math.round(v)).replace(/^-0$/,'0').replace('-','−'),signed=v=>(Math.round(v)>0?'+':'')+whole(v);
const step=max=>{const p=10**Math.floor(Math.log10(max||1));return[1,2,5,10].map(k=>k*p).find(s=>max/s<=4)};
const night=back=>{const d=new Date();d.setHours(24,0,0,0);d.setDate(d.getDate()-back);return+d}; // Mitternacht am Ende des Tages, auch bei Zeitumstellung

function graph(L){ // beginnt frühestens kurz vor der ersten Fahrt
 const N=clamp(Math.ceil((Date.now()-L[0].at)/DAY)+2,14,RANGE[range][1]),days=Array.from({length:N},(_,i)=>{const back=N-1-i,end=night(back),from=night(back+1),t=back?end-1:Date.now();return{t,...calc(L,t),load:L.reduce((a,r)=>a+(r.at>=from&&r.at<end?r.load:0),0)}});
 const X=i=>i/(N-1)*1000,lines=[],wrap=el('div',{className:'graph form',tabIndex:0,role:'group'}),read=el('p',{className:'read',role:'status'});
 wrap.setAttribute('aria-label','Formkurve. Mit den Pfeiltasten links und rechts einzelne Tage ablesen.');
 const draw=(name,h,lo,hi,rows)=>{const y=v=>(1-(v-lo)/(hi-lo))*100,st=Math.max(1,step(hi-lo)),plot=el('div',{className:'plot'});let svg='';
  for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st){svg+=`<line x1="0" x2="1000" y1="${y(v)}" y2="${y(v)}" stroke="${v===0&&lo<0?'#10303a':'#e4d5b8'}" vector-effect="non-scaling-stroke"/>`;const e=el('span',{className:'y',textContent:whole(v)});e.style.top=y(v)+'%';plot.append(e)}
  for(const[key,color,fill]of rows){const d=days.map((q,i)=>(i?'L':'M')+X(i).toFixed(1)+','+y(q[key]).toFixed(2)).join('');svg+=(fill?`<path d="${d}V${y(0)}H0Z" fill="${color}" fill-opacity=".14"/>`:'')+`<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`}
  plot.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 1000 100" preserveAspectRatio="none" style="height:${h}px" aria-hidden="true">${svg}</svg>`);
  const c=el('div',{className:'cross',hidden:true});plot.append(c);lines.push(c);wrap.append(...[name].flat(),plot);return plot};
 const key=(t,c)=>{const e=el('span',{textContent:t});e.style.setProperty('--c',c);return e};
 draw([el('h4',{textContent:'Fitness und Ermüdung'}),el('p',{className:'fkey'},key('Fitness','#1c8c96'),key('Ermüdung','#d8402b'))],150,0,Math.max(10,...days.flatMap(q=>[q.fit,q.tired]))*1.05,[['tired','#d8402b'],['fit','#1c8c96']]);
 const f=days.map(q=>q.fresh),last=draw(el('h4',{textContent:'Frische, über null bist du ausgeruht'}),90,Math.min(-5,...f)*1.08,Math.max(5,...f)*1.08,[['fresh','#10303a',true]]);last.style.marginBottom='22px';
 const every=Math.ceil(N/5);for(let i=Math.floor(every/2);i<N;i+=every){const e=el('span',{className:'x',textContent:date(days[i].t,N>200?{month:'short',year:'2-digit'}:undefined)});e.style.left=X(i)/10+'%';e.style.top='calc(100% + 6px)';last.append(e)}
 let on=-1;const show=i=>{on=clamp(i,0,N-1);const q=days[on];for(const c of lines){c.hidden=false;c.style.left=X(on)/10+'%'}
   read.textContent=[on===N-1?'Heute':date(q.t,{weekday:'short',day:'numeric',month:'numeric'}),'Fitness '+whole(q.fit),'Ermüdung '+whole(q.tired),'Frische '+signed(q.fresh),...(q.load?['gefahren mit Belastung '+whole(q.load)]:[])].join(' · ')},
  idle=()=>{on=-1;for(const c of lines)c.hidden=true;read.textContent='Zeige auf die Kurve, um einzelne Tage abzulesen.'};
 wrap.onpointermove=wrap.onpointerdown=e=>{const b=last.getBoundingClientRect();show(Math.round((e.clientX-b.left)/b.width*(N-1)))};wrap.onpointerleave=e=>{if(e.pointerType==='mouse')idle()};
 wrap.onkeydown=e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k){e.preventDefault();show(on<0?N-1:on+k*(e.shiftKey?7:1))}};idle();
 return[wrap,read]}

function view({tiles,table}){
 const L=loads(),now=calc(L,Date.now()),head=el('h3',{textContent:'Formkurve'});
 if(now.state==='leer')return[head,el('p',{textContent:'Nach deiner ersten Fahrt mit Trainer siehst du hier, wie fit und wie müde du bist.'})];
 const[title,text]=TELL[now.state],wait=now.state==='belastet'||now.state==='platt'?rest(Date.now(),L):0,was=calc(L,Date.now()-28*DAY),box=el('div');
 const old=(Date.now()-L[0].at)/DAY,some=RANGE.filter((_,i)=>!i||old>RANGE[i-1][1]);range=Math.min(range,some.length-1); // Zeiträume ohne zusätzliche Tage weglassen
 const paint=focus=>{const bar=el('div',{className:'bar',style:'margin:12px 0 0'},...(some.length>1?some:[]).map(([t],i)=>{const b=el('button',{textContent:t,onclick:()=>{range=i;paint(true)}});b.setAttribute('aria-pressed',i===range);return b}));box.replaceChildren(bar,...graph(L));if(focus)bar.children[range]?.focus()};paint();
 const weeks=Array.from({length:8},(_,i)=>{const d=new Date(night(1));d.setDate(d.getDate()-(d.getDay()+6)%7-7*i);const e=new Date(d);e.setDate(e.getDate()+7);const t=Math.min(e-1,Date.now()),q=calc(L,t);return[date(d),whole(L.reduce((a,r)=>a+(r.at>=+d&&r.at<+e?r.load:0),0)),whole(q.fit),whole(q.tired),signed(q.fresh)]}).slice(0,Math.ceil(now.known/7)+1);
 return[head,el('div',{className:'formnow'},el('b',{textContent:title}),el('p',{textContent:text+(wait?' Ohne weitere Fahrt bist du in etwa '+(wait===1?'einem Tag':wait+' Tagen')+' wieder frisch.':'')})),
  tiles([['Fitness',whole(now.fit)],['Ermüdung',whole(now.tired)],['Frische',signed(now.fresh)],was.known>=YOUNG&&['Fitness seit vier Wochen',signed(now.fit-was.fit).replace(/^0$/,'±0')]]),
  ...(now.known<FIT?[el('p',{className:'fine',textContent:'Deine erste Fahrt hier ist '+(now.known<1?'noch keinen Tag':Math.floor(now.known)===1?'einen Tag':Math.floor(now.known)+' Tage')+' her. Die Fitness beginnt bei null und stimmt erst nach etwa sechs Wochen.'})]:[]),
  box,el('details',{},el('summary',{textContent:'Werte je Woche und Erklärung'}),table(['Woche ab','Belastung','Fitness','Ermüdung','Frische'],weeks),
   el('p',{className:'fine',textContent:'Fitness ist deine durchschnittliche Belastung am Tag über rund sechs Wochen, Ermüdung die über etwa eine Woche. Frische ist der Unterschied. Eine Belastung von 100 entspricht einer Stunde an der Schwelle, deshalb sollte deine FTP in den Einstellungen stimmen. Es zählen nur Fahrten, die hier gespeichert sind.'}))]}
return{at,rest,view}};
