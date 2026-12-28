/* Leistungskurve: die besten Watt von 5 Sekunden bis 1 Stunde und der Fahrertyp, der sich daraus ergibt.

   index.html ruft self.leistungskurve(api) auf und danach
     view(rides, charts)  der Abschnitt für die Statistik, aus den gespeicherten Fahrten mit ihrer Aufzeichnung
     profil(rides)        {typ, werte, fehlt}: typ ist ein Schlüssel aus TYPEN oder null, solange fehlt nicht leer ist

   Gerechnet wird beim Öffnen direkt aus den Aufzeichnungen, je Fahrt nur einmal. Gespeichert wird nichts, eine gelöschte Fahrt fehlt also auch hier.
   Fahrertyp: Vier Werte in W/kg werden auf einer Skala von untrainiert (0) bis Weltklasse (1) eingeordnet. Sie stammt aus dem Leistungsprofil
   von Allen und Coggan, getrennt für Männer und Frauen. Der Typ ist die Stärke, die am weitesten vorn liegt. Liegen alle nah beieinander, ist man Allrounder.
   Das stimmt nur, wenn man jede Dauer schon einmal voll gefahren ist. Deshalb gibt es vorher keinen Typ, sondern den Hinweis, was noch fehlt. */
self.leistungskurve=({el,cfg,fit,dec})=>{
const DAY=864e5,YEAR=365,TAGE=[['6 Wochen',42],['3 Monate',91],['1 Jahr',YEAR],['Gesamt',1/0]];
const TIMES=[5,10,15,30,60,120,180,300,480,600,1200,1800,2700,3600],TICKS=[5,15,60,300,1200,3600];
const long=s=>s<60?s+' Sekunden':s===60?'1 Minute':s===3600?'1 Stunde':s/60+' Minuten',short=s=>s<60?s+' s':s===3600?'1 h':s/60+' min';
const watt=v=>Math.round(v)+' W',day=t=>new Date(t).toLocaleDateString('de-DE',{day:'numeric',month:'numeric',year:'numeric'});

/* ================= Rechnen ================= */
const known=new Map(); // Fahrt -> beste Mittel je Dauer
const peaks=r=>{const n=r.log?.length||0,old=known.get(r.id);if(old?.n===n)return old.p;
 const S=new Float64Array(n+1);for(let i=0;i<n;i++)S[i+1]=S[i]+(+r.log[i][3]||0); // laufende Summe, dann ist jedes Mittel eine Subtraktion
 const p=TIMES.map(t=>{let m=0;for(let i=t;i<=n;i++){const v=S[i]-S[i-t];if(v>m)m=v}return m/t});known.set(r.id,{n,p});return p};
const kilo=r=>+r.kg||cfg.kg;
const best=(rs,perKg)=>TIMES.map((_,i)=>{let top=null;for(const r of rs){const w=peaks(r)[i],v=perKg?w/kilo(r):w;if(w>0&&!(top?.v>=v))top={v,w,kg:kilo(r),at:r.id}}return top});
const since=(rs,days)=>rs.filter(r=>r.id>Date.now()-days*DAY);

/* ================= Fahrertyp ================= */
const SKALA={mann:[[10.17,24.04],[5.64,11.5],[2.33,7.6],[1.86,6.4]],frau:[[8.43,19.42],[4.67,9.29],[1.89,6.61],[1.5,5.69]]}; // W/kg über 5 s, 1 min, 5 min und an der Schwelle
const KANN=[['Sprint',5,'Fahr einen Sprint über 5 bis 10 Sekunden, so hart du kannst.'],['Antritt',60,'Fahr eine Minute lang alles, was geht.'],
 ['Kurzer Anstieg',300,'Fahr 5 Minuten so hart, wie du es gleichmäßig durchhältst.'],['Ausdauer',1200,'Mach einen FTP-Test mit Jochen oder fahr 20 Minuten hart durch.']];
const MIN=[2.5,1.4,1.08],EVEN=.1,LIGHT=22.5; // MIN: So viel mal die Schwelle bringt jeder, der die Dauer voll fährt. EVEN: ab welchem Abstand eine Stärke eine ist. LIGHT: kg je m²
const TYPEN={
 sprinter:['Sprinter','Auf den letzten Metern bist du kaum zu schlagen. Ortsschilder und Zielsprints sind dein Revier.'],
 puncheur:['Puncheur','Kurz und steil liegt dir: Du trittst an, wenn die anderen gerade nach Luft schnappen.'],
 verfolger:['Verfolger','Ein paar Minuten am Anschlag sind deine Stärke. Du fährst Lücken zu und Ausreißern davon.'],
 zeitfahrer:['Zeitfahrer','Du hältst lange ein hohes Tempo. Flache Strecken und lange Führungen sind für dich gemacht.'],
 bergziege:['Bergziege','Leicht und ausdauernd: Je länger der Anstieg, desto besser für dich.'],
 allrounder:['Allrounder','Du hast keine Schwäche und kannst auf jedem Gelände mitfahren.']};
function profil(all){
 const rs=since(all,YEAR),B=best(rs,true),at=t=>B[TIMES.indexOf(t)],werte=KANN.map(([,t])=>{const b=at(t);return b?{w:b.w,kg:b.v}:null});
 if(werte[3]){werte[3].w*=.95;werte[3].kg*=.95} // Schwelle aus 20 Minuten
 for(const r of rs)for(const t of r.trainings||[])if(t.ftp>0&&!(werte[3]?.kg>=t.ftp/kilo(r)))werte[3]={w:t.ftp,kg:t.ftp/kilo(r),test:true};
 const base=Math.max(werte[3]?.w||0,cfg.ftp*.85);
 const skala=SKALA[fit.figur==='frau'?'frau':'mann'];werte.forEach((q,i)=>{if(q){q.pos=(q.kg-skala[i][0])/(skala[i][1]-skala[i][0]);q.voll=q.w>=base*(MIN[i]??1)}});
 // 5 Minuten und Schwelle beide vorn heißt Ausdauer. Verfolger ist nur, wer die lange Leistung nicht ebenso hat
 const fehlt=KANN.flatMap((_,i)=>werte[i]?.voll?[]:[i]);if(fehlt.length)return{typ:null,werte,fehlt};
 const p=werte.map(q=>q.pos),top=p[2]===Math.max(...p)&&p[2]-p[3]<EVEN?3:p.indexOf(Math.max(...p)),light=cfg.kg/(fit.cm/100)**2<LIGHT;
 return{typ:Math.max(...p)-Math.min(...p)<EVEN?'allrounder':['sprinter','puncheur','verfolger',light?'bergziege':'zeitfahrer'][top],werte,fehlt}}

function rider(q){
 const card=(small,title,...more)=>el('div',{className:'chapter'},el('small',{textContent:small}),el('b',{textContent:title}),...more);
 return[q.typ?card('Dein Fahrertyp',TYPEN[q.typ][0],el('span',{textContent:TYPEN[q.typ][1]}))
   :card('Dein Fahrertyp','Noch offen',el('span',{textContent:q.fehlt.length===4?'Dafür brauche ich vier volle Belastungen:':q.fehlt.length===1?'Eine volle Belastung fehlt noch:':q.fehlt.length+' volle Belastungen fehlen noch:'}),el('ul',{},...q.fehlt.map(i=>el('li',{textContent:KANN[i][2]})))),
  ...KANN.map(([name,t],i)=>{const w=q.werte[i],bar=el('i');bar.style.width=w?Math.min(100,Math.max(2,w.pos*100))+'%':'0';if(!w)bar.style.visibility='hidden';
   return el('div',{className:'zone kann'+(w&&!w.voll?' offen':'')},el('span',{},name,el('small',{textContent:(i===3?'Schwelle':long(t))+(w&&!w.voll?', noch nicht voll':'')})),el('span',{},bar),el('span',{textContent:w?dec(w.kg)+' W/kg':'–'}))}),
  el('p',{className:'fine',textContent:'Ein voller Balken ist Weltklasse, ein leerer untrainiert. Es zählt das letzte Jahr.'})]}

/* ================= Kurve ================= */
const step=max=>{const p=10**Math.floor(Math.log10(max||1));return[.5,1,2,5].map(k=>k*p).find(s=>max/s<=4.5)};
const X=t=>Math.log(t/TIMES[0])/Math.log(TIMES.at(-1)/TIMES[0])*100; // logarithmisch, sonst drängen sich die kurzen Zeiten am Rand
function graph(now,old,perKg,name){
 const show_=v=>perKg?dec(v)+' W/kg':watt(v),top=Math.max(...[...now,...old||[]].map(q=>q?.v||0))*1.08,y=v=>(1-v/top)*100,st=step(top),wrap=el('div',{className:'graph form',tabIndex:0,role:'group'}),plot=el('div',{className:'plot'}),read=el('p',{className:'read',role:'status'});
 wrap.setAttribute('aria-label','Leistungskurve. Mit den Pfeiltasten links und rechts einzelne Zeiten ablesen.');
 let svg='';for(let v=0;v<=top;v+=st){svg+=`<line x1="0" x2="1000" y1="${y(v)}" y2="${y(v)}" stroke="#e4d5b8" vector-effect="non-scaling-stroke"/>`;const e=el('span',{className:'y',textContent:perKg&&st<1?dec(v):v});e.style.top=y(v)+'%';plot.append(e)}
 const path=(q,color,fill)=>{const l=q.flatMap((o,i)=>o?[(X(TIMES[i])*10).toFixed(1)+','+y(o.v).toFixed(2)]:[]);if(l.length)svg+=(fill?`<path d="M${l.join('L')}V100H0Z" fill="${color}" fill-opacity=".1"/>`:'')+`<path d="M${l.join('L')}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`};
 if(old)path(old,'#8a7f6a');path(now,'#d8402b',true);
 plot.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 1000 100" preserveAspectRatio="none" style="height:190px" aria-hidden="true">${svg}</svg>`);
 for(const t of TICKS){const e=el('span',{className:'x',textContent:short(t)});e.style.left=X(t)+'%';e.style.top='calc(100% + 6px)';plot.append(e)}
 const cross=el('div',{className:'cross'}),dot=el('i',{className:'punkt'});plot.append(cross,dot);plot.style.marginBottom='22px';
 const key=(t,c)=>{const e=el('span',{textContent:t});e.style.setProperty('--c',c);return e};if(old)wrap.append(el('p',{className:'fkey'},key(name,'#d8402b'),key('Gesamt','#8a7f6a')));wrap.append(plot);
 let on=-1;const all=TIMES.flatMap((_,i)=>now[i]||old?.[i]?[i]:[]);
 const show=i=>{on=i;const q=now[i],o=old?.[i];cross.hidden=false;cross.style.left=X(TIMES[i])+'%';dot.hidden=!q;if(q){dot.style.left=X(TIMES[i])+'%';dot.style.top=y(q.v)+'%'}
   read.textContent=[long(TIMES[i]),...(q?[show_(q.v),perKg?watt(q.w):dec(q.w/q.kg)+' W/kg',day(q.at)]:['in diesem Zeitraum nicht gefahren']),...(o&&(!q||o.v>q.v)?['Gesamt '+show_(o.v)]:[])].join(' · ')},
  idle=()=>{on=-1;cross.hidden=dot.hidden=true;read.textContent='Zeige auf die Kurve, um einzelne Zeiten abzulesen.'};
 wrap.onpointermove=wrap.onpointerdown=e=>{const b=plot.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*100;show(all.reduce((a,i)=>Math.abs(X(TIMES[i])-x)<Math.abs(X(TIMES[a])-x)?i:a,all[0]))};wrap.onpointerleave=e=>{if(e.pointerType==='mouse')idle()};
 wrap.onkeydown=e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k){e.preventDefault();show(on<0?all[0]:all[Math.min(all.length-1,Math.max(0,all.indexOf(on)+k))])}};idle();
 return[wrap,read]}

let range=1,perKg=false;
function view(rides,{table}){
 const rs=rides.filter(r=>r.log?.length>=TIMES[0]),head=el('h3',{textContent:'Leistungskurve'});if(!rs.length)return[];
 const old=(Date.now()-Math.min(...rs.map(r=>r.id)))/DAY,some=TAGE.filter((_,i)=>!i||old>TAGE[i-1][1]),box=el('div'),end=TAGE.length-1;
 const paint=focus=>{ // Zeiträume ohne zusätzliche Fahrten fehlen in der Auswahl
  let k=Math.min(range,some.length-1);if(!since(rs,TAGE[k][1]).length)k=some.length-1;
  const every=best(rs,perKg),now=k===end?every:best(since(rs,TAGE[k][1]),perKg),worse=now.some((q,i)=>every[i]&&!(q?.v>=every[i].v));
  const button=(t,on,go,id)=>{const b=el('button',{textContent:t,onclick:()=>{go();paint(id)}});b.dataset.id=id;b.setAttribute('aria-pressed',on);return b};
  box.replaceChildren(el('div',{className:'bar',style:'margin:12px 0'},...(some.length>1?some.map(([t],i)=>button(t,i===k,()=>{range=i},'z'+i)):[]),button('Watt',!perKg,()=>{perKg=false},'w'),button('W/kg',perKg,()=>{perKg=true},'kg')),
   ...graph(now,worse?every:null,perKg,TAGE[k][0]),el('details',{},el('summary',{textContent:'Alle Bestwerte und Erklärung'}),table(['Dauer','Leistung','W/kg','Fahrt'],now.flatMap((q,i)=>q?[[long(TIMES[i]),watt(q.w),dec(q.w/q.kg),day(q.at)]]:[])),
    el('p',{className:'fine',textContent:'Jeder Punkt ist dein bester Schnitt über diese Dauer. Der Fahrertyp vergleicht Sprint, Antritt, kurzen Anstieg und Ausdauer in Watt pro Kilogramm mit dem Leistungsprofil von Allen und Coggan. Deine größte Stärke gibt den Ausschlag. Ob du Bergziege oder Zeitfahrer bist, hängt zusätzlich von Gewicht und Größe ab. Beides stellst du in der Garage ein.'})));
  if(focus)box.querySelector(`[data-id=${focus}]`)?.focus()};paint();
 return[head,...rider(profil(rs)),box]}
return{view,profil,TYPEN}};
