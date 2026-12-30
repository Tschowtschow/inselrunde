/* Tägliche und wöchentliche Aufgaben mit Serie.

   index.html ruft self.aufgaben(api) einmal auf und danach
     tick(dt,cad)        jedes Bild während der Fahrt
     visit(art,name)     'ort', 'pass' oder 'land', wenn der Fahrer dort ankommt (kommt aus album.js)
     check()             auf dem Startbildschirm und nach dem Abrechnen einer Fahrt
   Kilometer, Höhenmeter, Zeit und Leistung kommen aus den abgerechneten Fahrten im Konto (konto.rides), dazu die laufende Fahrt.
   Ortsschildsprints, Funde und Ähnliches sind Zähler: Steigt einer aus SOURCES, während der Trainer läuft, zählt das für die Aufgabe.
   Aufgaben zählen wie Münzen nur mit echtem Trainer und nicht auf Testfahrten. */
self.aufgaben=api=>{
const {$,el,meter,konto,cfg,ride,live,coin,dec,note}=api,KEY=accounts.key('inselrunde-aufgaben');
const REST=2,PAY={tag:45,tagAlle:50,woche:120,wocheAlle:150}; // REST: so viele Ruhetage am Stück hält die Serie aus
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),step=(v,s)=>Math.max(s,Math.round(v/s)*s),many=(n,one,more)=>n+' '+(n===1?one:more);
const dayNo=t=>{const d=new Date(+t);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)},weekNo=n=>Math.floor((n+3)/7); // Tage seit 1970, Wochen ab Montag
const SOURCES={sprint:()=>cfg.sprint?.won||0,album:()=>konto.counts.album||0,medaille:()=>konto.counts.medaille||0,rivale:()=>konto.counts.rivale||0,ereignis:()=>konto.counts.ereignis||0};
const ORTE=['Hafenstadt','Nordhafen','Seeheim','Rebental','Mühltal','Almhütten','Palmhafen'],PAESSE=['Waldpass','Gipfelpass','Hochalm','Hirschsteig','Kraterstraße'];

/* ================= Arten von Aufgaben =================
   make(r,u) legt Ziel und Angaben fest, r ist der Zufall, u sind die üblichen Werte des Fahrers. text(a) beschreibt sie, value(a,z,e) liefert den Stand:
   z sind die Fahrten des Zeitraums, e die mitgezählten Ereignisse. show(v,a) schreibt den Stand aus */
const whole=n=>Math.floor(n).toLocaleString('de-DE'),plain=(v,a)=>whole(v)+' von '+whole(a.goal);
const KINDS={
 km:{make:(r,u)=>({goal:step(u.km*(.7+r()*.4),1)}),wide:u=>({goal:step(u.km*u.n*.95,5)}),text:a=>'Fahre '+a.goal+' Kilometer',value:(a,z)=>z.d/1000,show:(v,a)=>dec(Math.floor(v*10)/10)+' von '+a.goal+' km'},
 hm:{make:(r,u)=>({goal:step(u.hm*(.75+r()*.5),25)}),wide:u=>({goal:step(u.hm*u.n,50)}),text:a=>'Klettere '+whole(a.goal)+' Höhenmeter',value:(a,z)=>z.up,show:(v,a)=>plain(v,a)+' m'},
 zeit:{make:(r,u)=>({goal:step(u.min*(.7+r()*.4),5)}),wide:u=>({goal:step(u.min*u.n,15)}),text:a=>'Sitze '+a.goal+' Minuten im Sattel',value:(a,z)=>z.t/60,show:(v,a)=>plain(v,a)+' min'},
 arbeit:{make:(r,u)=>({goal:step(u.min*60*cfg.ftp*.65/1000*(.7+r()*.4),25)}),text:a=>'Leiste '+whole(a.goal)+' Kilojoule Arbeit',value:(a,z)=>z.kj,show:(v,a)=>plain(v,a)+' kJ'},
 fuenf:{make:r=>({goal:step(cfg.ftp*(.85+r()*.12),5)}),text:a=>'Halte 5 Minuten lang im Schnitt '+a.goal+' Watt',value:(a,z)=>z.five,show:(v,a)=>'Bisher '+plain(v,a)+' W'},
 eine:{make:r=>({goal:step(cfg.ftp*(1.1+r()*.15),5)}),text:a=>'Halte 1 Minute lang im Schnitt '+a.goal+' Watt',value:(a,z)=>z.one,show:(v,a)=>'Bisher '+plain(v,a)+' W'},
 kurbeln:{make:r=>({goal:step(8+r()*8,2)}),text:a=>'Tritt '+a.goal+' Minuten mit mindestens 85 U/min',value:(a,z,e)=>(e.kurbeln||0)/60,show:(v,a)=>plain(v,a)+' min'},
 sprint:{ok:()=>cfg.sprints&&cfg.wettkampf!==false,make:()=>({goal:1}),wide:()=>({goal:3}),text:a=>'Gewinne '+(a.goal===1?'einen Ortsschildsprint':a.goal+' Ortsschildsprints'),value:(a,z,e)=>e.sprint||0},
 rivale:{ok:()=>!!self.karriere,make:()=>({goal:1}),wide:()=>({goal:3}),text:a=>a.goal===1?'Schlage einen Rivalen':'Schlage '+a.goal+'-mal einen Rivalen',value:(a,z,e)=>e.rivale||0},
 medaille:{ok:()=>SOURCES.medaille()>0,make:()=>({goal:1}),text:()=>'Hol dir eine neue Medaille an einer Bergwertung',value:(a,z,e)=>e.medaille||0},
 ereignis:{ok:()=>SOURCES.ereignis()>0,make:()=>({goal:1}),wide:()=>({goal:3}),text:a=>'Schaffe '+(a.goal===1?'ein Zufallsereignis':a.goal+' Zufallsereignisse'),value:(a,z,e)=>e.ereignis||0},
 ort:{make:r=>({goal:1,name:ORTE[r()*ORTE.length|0]}),text:a=>'Fahre durch '+a.name,value:(a,z,e)=>+!!e.ort?.includes(a.name),place:true},
 pass:{make:r=>({goal:1,name:PAESSE[r()*PAESSE.length|0]}),text:a=>'Erreiche den höchsten Punkt: '+a.name,value:(a,z,e)=>+!!e.pass?.includes(a.name),place:true},
 land:{make:()=>({goal:3}),wide:()=>({goal:6}),text:a=>'Fahre durch '+a.goal+' verschiedene Landschaften',value:(a,z,e)=>e.land?.length||0},
 album:{ok:()=>SOURCES.album()<35,make:()=>({goal:1}),wide:()=>({goal:4}),text:a=>'Entdecke '+(a.goal===1?'etwas Neues':a.goal+' neue Dinge')+' für dein Album',value:(a,z,e)=>e.album||0},
 fahrten:{wide:u=>({goal:u.n}),text:a=>'Fahre '+a.goal+'-mal, jeweils mindestens 10 Minuten',value:(a,z)=>z.n}};
const DAILY=[['km','hm','zeit','arbeit'],['fuenf','eine','kurbeln','sprint','rivale','medaille','ereignis'],['ort','pass','land','album']],WEEKLY=[['fahrten'],['km','hm','zeit'],['land','album','sprint','rivale','ereignis']];

/* ================= Stand ================= */
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},sheet=q=>{q=obj(q);return Array.isArray(q.list)&&q.list.every(a=>a&&typeof a==='object')?{no:0,...q,ev:obj(q.ev)}:{no:0,list:[],ev:{}}}; // ein kaputtes Blatt wird neu ausgelost
const tidy=q=>({tag:sheet(q.tag),woche:sheet(q.woche),serie:{n:0,last:0,...obj(q.serie)},days:Array.isArray(q.days)?q.days:[]});
let st=tidy({});const read=()=>{try{st=tidy(obj(JSON.parse(localStorage.getItem(KEY)||'{}')))}catch(e){console.warn('Aufgaben:',e.message)}};
let dirty=false;const write=()=>{dirty=false;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){console.warn('Aufgaben:',e.message)}};
read();addEventListener('storage',e=>{if(e.key===KEY){read();last=null}}); // last: Zähler neu ansetzen, sonst gälte ein geänderter Stand als neues Ereignis

const dice=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);h^=h>>>16;return(h>>>0)/4294967296}};
const mid=(a,d)=>{a=a.filter(v=>v>0).sort((x,y)=>x-y);return a.length>2?a[a.length>>1]:d}; // mittlerer Wert, erst ab drei Fahrten
const usual=()=>{const L=Object.entries(konto.rides).filter(([,r])=>r.t>=600).sort((a,b)=>b[0]-a[0]).slice(0,10).map(q=>q[1]),since=Date.now()-28*864e5,
  m=Object.entries(konto.rides).filter(([id,r])=>+id>since&&r.t>=600).length;return{km:clamp(mid(L.map(r=>r.d/1000),14),6,60),hm:clamp(mid(L.map(r=>r.up),240),75,900),min:clamp(mid(L.map(r=>r.t/60),35),15,120),n:clamp(Math.round(m/4)||3,2,5)}};
const draw=(slots,no,old,weekly)=>{const r=dice(KEY+(weekly?'w':'t')+no),u=usual(),was=old.map(a=>a.kind);return slots.map(S=>{
  const all=S.filter(k=>KINDS[k].ok?.()??true),fresh=all.filter(k=>!was.includes(k)),L=fresh.length?fresh:all,kind=L[r()*L.length|0]||S[0];return{kind,...(weekly?KINDS[kind].wide(u):KINDS[kind].make(r,u))}})};

/* Die laufende Fahrt zählt zu dem Tag, an dem sie begonnen hat, auch über Mitternacht */
const going=()=>ride.log.length>0&&!ride.done&&!ride.test&&ride.real>=60&&Date.now()-ride.log.at(-1)[0]<6e5;
const today=()=>dayNo(going()?ride.log[0][0]:Date.now());
const renew=()=>{const d=today(),w=weekNo(d);let q=false;
 if(st.woche.no!==w){st.woche={no:w,list:draw(WEEKLY,w,st.woche.list,true),ev:{}};q=true}
 if(st.tag.no!==d){st.tag={no:d,list:draw(DAILY,d,[...st.tag.list,...st.woche.list]),ev:{}};q=true}
 if(q)write()};
const sum=(from,to)=>{const z={d:0,t:0,up:0,kj:0,n:0,five:0,one:0},now=going()?String(ride.log[0][0]):'',L=Object.entries(konto.rides).filter(([id])=>id!==now&&dayNo(id)>=from&&dayNo(id)<=to).map(q=>q[1]);
 if(now&&dayNo(now)>=from&&dayNo(now)<=to)L.push({...konto.rides[now],d:(ride.echt||ride).d,t:ride.t,up:(ride.echt||ride).up});
 for(const r of L){z.d+=r.d||0;z.t+=r.t||0;z.up+=r.up||0;z.kj+=r.kj||0;z.n+=r.t>=600?1:0;z.one=Math.max(z.one,r.p?.[1]||0);z.five=Math.max(z.five,r.p?.[2]||0)}return z};
const standing=(s,weekly)=>{const z=weekly?sum(s.no*7-3,s.no*7+3):sum(s.no,s.no);return s.list.map(a=>{const k=KINDS[a.kind];if(!k)return{a,v:0};return{a,k,v:k.value(a,z,s.ev)}})};

/* ================= Prüfen und auszahlen ================= */
let last=null,busy=false;
const counters=()=>{const now={};for(const k in SOURCES)now[k]=SOURCES[k]();if(last&&live.trainer&&!ride.test)for(const k in now)if(now[k]>last[k])for(const s of[st.tag,st.woche]){s.ev[k]=(s.ev[k]||0)+now[k]-last[k];dirty=true}last=now};
const check=()=>{if(busy||ride.test)return;busy=true;try{renew();counters();
 for(const[s,weekly]of[[st.tag,false],[st.woche,true]]){const name=weekly?'Wochenaufgabe':'Tagesaufgabe',key=(weekly?'woche:':'tag:')+s.no;
  for(const[i,{a,k,v}]of standing(s,weekly).entries()){if(a.done||!k||v<a.goal)continue;a.done=Date.now();const first=!weekly&&!st.days.includes(s.no);
   if(first){st.serie.n=s.no-st.serie.last<=REST+1?st.serie.n+1:1;st.serie.last=s.no;st.days=[...st.days,s.no].slice(-60)}write();
   const n=konto.earn(weekly?PAY.woche:PAY.tag,name+': '+k.text(a),{key:key+':'+i,free:1});if(!n)continue; // schon in einem anderen Tab ausgezahlt
   konto.count('aufgabe');if(first&&st.serie.n>(konto.counts.serie||0))konto.count('serie',st.serie.n-(konto.counts.serie||0));
   note({title:name+' geschafft',text:k.text(a)+'. +'+coin(n)+(first&&st.serie.n>1?'. Serie: '+st.serie.n+' Tage':'')})}
  if(s.list.length&&s.list.every(a=>a.done)&&!s.all){s.all=Date.now();write();const n=konto.earn(weekly?PAY.wocheAlle:PAY.tagAlle,'Alle '+name+'n',{key:key+':alle',free:1});if(n)note({title:'Alle '+name+'n geschafft',text:'Dafür gibt es +'+coin(n)+' extra.'})}}
 }finally{busy=false}};

let t=0,saved=0;
const tick=(dt,cad)=>{if(!live.trainer||ride.test)return;if(cad>=85)for(const s of[st.tag,st.woche])s.ev.kurbeln=(s.ev.kurbeln||0)+dt;
 if((saved+=dt)>20){saved=0;dirty=true}if((t+=dt)>1){t=0;check();if(dirty)write()}};
const visit=(what,name)=>{if(!live.trainer||ride.test)return;for(const s of[st.tag,st.woche]){const L=s.ev[what]??=[];if(!L.includes(name)){L.push(name);dirty=true}}};
addEventListener('pagehide',()=>{if(dirty||saved)write()});

/* ================= Anzeige ================= */
const runs=()=>today()-st.serie.last<=REST+1?st.serie.n:0,days=n=>many(n,'Tag','Tage');
const dayName=n=>new Date(n*864e5).toLocaleDateString('de-DE',{weekday:'long',timeZone:'UTC'});
const box=el('dialog',{id:'dZiele',className:'broad hub'}),body=el('div');box.append(el('h2',{tabIndex:-1,autofocus:true,textContent:'Fortschritt'}),body);document.body.append(box);
const rows=(s,weekly)=>standing(s,weekly).filter(q=>q.k).map(({a,k,v})=>{const where=k.place&&!a.done&&api.route?.(a.name),stand=(k.show||plain)(Math.min(v,k.show?v:a.goal),a);
 return el('div',{className:'task'+(a.done?' done':'')},el('i',{ariaHidden:'true',textContent:a.done?'✓':''}),el('div',{},el('div',{className:'pips'},el('b',{textContent:k.text(a)}),el('span',{textContent:a.done?'Geschafft':'+'+(weekly?PAY.woche:PAY.tag)})),
  ...(a.done?[]:[meter(v,a.goal,stand),el('small',{textContent:where?'Zum Beispiel auf „'+where.name+'“, '+dec(where.len/1000)+' km':k.place?'Noch nicht erreicht':stand})])))});
const all=(s,n)=>el('p',{className:'fine',textContent:s.all?'Alle geschafft, '+coin(n)+' extra sind auf deinem Konto.':'Schaffst du alle drei, gibt es '+coin(n)+' extra.'});
const show=()=>{check();const d=today(),n=runs(),mon=weekNo(d)*7-3,end=st.serie.last+REST+1,left=st.woche.no*7+3-d;
 body.replaceChildren(el('h3',{textContent:'Heute'}),...rows(st.tag),all(st.tag,PAY.tagAlle),
  el('h3',{textContent:'Diese Woche'}),...rows(st.woche,true),all(st.woche,PAY.wocheAlle),el('p',{className:'fine',textContent:left?'Noch '+many(left+1,'Tag','Tage')+' Zeit, bis Sonntag.':'Heute ist der letzte Tag.'}),
  el('h3',{textContent:n?'Serie: '+days(n):'Serie'}),el('div',{className:'week'},...Array.from({length:7},(_,i)=>{const q=mon+i,ok=st.days.includes(q),e=el('span',{className:(ok?'ok':'')+(q===d?' now':'')},el('i',{textContent:ok?'✓':'',ariaHidden:'true'}),dayName(q).slice(0,2));e.setAttribute('role','img');e.setAttribute('aria-label',dayName(q)+(ok?', Aufgabe geschafft':q===d?', heute':''));return e})),
  el('p',{textContent:(n?st.days.includes(d)?'Heute ist erledigt. ':end===d?'Heute noch eine Aufgabe, sonst beginnt die Serie neu. ':'':'Mit deiner nächsten Tagesaufgabe beginnt eine neue Serie. ')+(n&&end!==d?'Die Serie hält bis '+dayName(end)+'. ':'')+'Jeder Tag mit mindestens einer Tagesaufgabe zählt. Bis zu '+REST+' Ruhetage am Stück sind erlaubt.'+(konto.counts.serie>n?' Deine längste Serie: '+days(konto.counts.serie)+'.':'')}),
  el('p',{className:'fine',textContent:'Aufgaben zählen nur mit Trainer. Neue Tagesaufgaben gibt es um Mitternacht, neue Wochenaufgaben am Montag. Die Ziele richten sich nach deinen letzten Fahrten und deiner FTP.'}));
 if(!box.open)box.showModal();box.scrollTop=0};
box.addEventListener('close',()=>api.closed?.());
/* Kurzfassung für den Startbildschirm */
const brief=()=>{check();const n=st.tag.list.filter(a=>a.done).length,r=runs();return{done:n,of:st.tag.list.length,text:'Heute '+n+' von '+st.tag.list.length+(r?' · Serie '+days(r):'')}};
return{tick,visit,check,flush:()=>{if(dirty||saved)write()},show,brief,get state(){return st},read}};
