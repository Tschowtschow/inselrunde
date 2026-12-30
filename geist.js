/* Geist an Freunde schicken: Die Bestrunde einer Strecke wird zu einer kleinen Datei, die ein Freund in seiner App lädt und dann als Geist vor sich hat.
   Kein Server nötig. Verschickt werden nur Runden mit Trainer, in der Datei stehen Name des Accounts, Strecke, Zeit und der Weg alle zwei Sekunden.

   index.html ruft self.geist(api) auf und danach
     on(way)            der geladene Geist für diese Strecke oder null, in derselben Form wie die eigenen: {len, t, p, name}
     lap(way, t, real)  nach jeder ganzen Runde, liefert den Satz für die Meldung. won: war die letzte Runde ein Sieg?
     view(q)            Knöpfe für die Streckenauswahl
   Je Strecke gibt es einen Gast, ein neuer ersetzt den alten. Was aus der Datei kommt, ist fremd und wird streng geprüft. */
self.geist=api=>{
const{el,konto,ghosts,STEP,clock,coin,dec}=api,KEY=accounts.key('inselrunde-gast'),APP='inselrunde-geist',MAX=2e6;
const num=v=>typeof v==='number'&&Number.isFinite(v),clean=s=>String(s??'').replace(/[<>&"'\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,24)||'Freund';
let st={};const read=()=>{try{const q=JSON.parse(localStorage.getItem(KEY)||'{}');st=q&&typeof q==='object'?q:{}}catch(e){console.warn('Gast:',e.message)}};
read();addEventListener('storage',e=>{if(e.key===KEY)read()});
const keep=()=>localStorage.setItem(KEY,JSON.stringify(st)); // darf werfen, open meldet es
const fits=(g,q)=>!!g&&Array.isArray(g.p)&&g.p.length>0&&g.t>0&&Math.abs(g.len-q.LEN)<1,on=q=>q&&Object.hasOwn(st,q.id)&&fits(st[q.id],q)?st[q.id]:null,mine=q=>{const g=ghosts()[q.id+'+trainer'];return fits(g,q)?g:null};
let won=false;
function lap(q,t,real){
 won=false;const g=on(q);if(!g)return'';const by=g.t-t;if(by<=0)return' '+g.name+' war '+dec(-by)+' s schneller.';if(!real)return' Schneller als '+g.name+', zählt aber nur mit Trainer.';
 won=true;const n=konto.earn(50,'Geist von '+g.name+' geschlagen',{key:'gast:'+q.id+':'+g.name+':'+g.t.toFixed(1)});return' '+g.name+' geschlagen, '+dec(by)+' s Vorsprung!'+(n?' +'+coin(n)+'.':'')}

/* ================= Schicken und laden ================= */
async function send(q){
 const g=mine(q);if(!g)return;const name=clean(accounts.name),file=new File([JSON.stringify({app:APP,v:1,tour:q.id,strecke:q.name,name,len:g.len,t:g.t,p:g.p})],'geist-'+(q.id+'-'+name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/-$/,'')+'.txt',{type:'text/plain'}); // .txt, weil Handys andere Dateien oft nicht teilen
 const text='Fahr gegen meinen Geist: '+q.name+' in '+clock(g.t)+'. Lade die Datei in der Inselrunde unter „Strecke“.';
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))try{return await navigator.share({files:[file],text})}catch(e){if(e.name==='AbortError')return}
 const a=el('a',{href:URL.createObjectURL(file),download:file.name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);tell('Gespeichert als „'+file.name+'“. Schick die Datei deinem Freund.')}
function check(text){
 let o;try{o=JSON.parse(text)}catch{}if(o?.app!==APP||typeof o.tour!=='string'||!Array.isArray(o.p))throw Error('Das ist kein Geist der Inselrunde.');
 const q=api.tours().find(q=>q.id===o.tour);if(!q)throw Error('Diese Strecke gibt es hier nicht. Ist deine App auf dem neuesten Stand?');
 if(!num(o.len)||Math.abs(o.len-q.LEN)>=1)throw Error('Die Strecke „'+q.name+'“ hat sich geändert, der Geist passt nicht mehr.');
 const n=o.p.length;if(!num(o.t)||o.t<o.len/40||o.t>2e5||n<2||Math.abs(n-o.t/STEP)>2||!o.p.every((d,i)=>num(d)&&d>=0&&d<=o.len+1&&(!i||d>=o.p[i-1])))throw Error('Die Datei ist beschädigt.');
 return{q,g:{name:clean(o.name),len:o.len,t:o.t,p:o.p,at:Date.now()}}}
async function load(f){if(f.size>MAX)throw Error('Die Datei ist zu groß.');const{q,g}=check(await f.text()),old=st[q.id];st[q.id]=g;try{keep()}catch{if(old)st[q.id]=old;else delete st[q.id];throw Error('Der Speicher im Browser ist voll.')}return{q,g}}

/* ================= Streckenauswahl ================= */
let note='';const tell=t=>{note=t;api.redraw()};
function view(q){
 const g=on(q),m=mine(q),pick=el('input',{type:'file',accept:'.txt,.json,text/plain,application/json',hidden:true,onchange:async e=>{const f=e.target.files[0];if(!f)return;
  try{const{q:to,g}=await load(f);note='Der Geist von '+g.name+' ist da: '+to.name+' in '+clock(g.t)+'. Er fährt mit, sobald du die Strecke fährst.'+(api.on()?'':' Schalte dafür in den Einstellungen „Geist deiner Bestzeit“ ein.');api.redraw(to.id)}catch(x){tell('Laden fehlgeschlagen. '+x.message)}}});
 const out=[el('h3',{textContent:'Gegen Freunde'}),el('p',{textContent:g?g.name+' fährt hier als Geist mit und hat '+clock(g.t)+' vorgelegt.'+(m?' Deine Bestzeit: '+clock(m.t)+'.':''):m?'Schick deine Bestrunde von '+clock(m.t)+' einem Freund. Er fährt dann gegen deinen Geist.':'Fahre hier eine Runde mit Trainer, dann kannst du sie als Geist verschicken.'}),
  el('div',{className:'bar',style:'margin:8px 0'},...(m?[el('button',{textContent:'Geist verschicken',onclick:()=>send(q)})]:[]),el('button',{textContent:'Geist laden',onclick:()=>pick.click()}),...(g?[el('button',{textContent:g.name+' entfernen',onclick:()=>{delete st[q.id];try{keep()}catch{}tell('')}})]:[])),pick];
 if(note){const p=el('p',{textContent:note});p.setAttribute('role','status');out.push(p)}note='';return out}
return{on,lap,view,load,check,send,get won(){return won}}};
