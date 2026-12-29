/* Streckenauswahl: linke Seite des Fensters mit Weltkarte, Suche, Filtern und Liste. Karte, Höhenprofil und Bergwertungen rechts stehen in index.html.
   Jede Strecke gehört zu einer Gegend, das ergibt sich aus ihren Straßen. Wer weniger als vier Fünftel in einer Gegend liegt, zählt zu den Reisen
   und steht zusätzlich unter jeder Gegend, durch die er führt. Eine neue Gegend ist ein Eintrag in LAND.
     self.auswahl(api)  liefert {refresh(routes,added),mark(route),toList,land(route)}
   Eine Strecke hat hier die Form von asTour in index.html, dazu trip={roads:{Straße:Meter},towns,passes}, been, bonus (siehe bonus.js) und min (geschätzte Minuten) */
(()=>{
/* Kennung, Name, Beschreibung, Straßen, Kartenausschnitt [Mitte x, Mitte z, Breite] in Metern, Schild auf der Weltkarte [x, z] */
const LAND=[
 ['beruehmt','Berühmte Strecken','Die 20 bekanntesten Anstiege und Klassiker der Welt',new RegExp('^(zu)?('+(self.BERUEHMT?.ids||['-']).join('|')+')(tal|oben)?$'),[2300,-5600,66000],[-19500,21800]],
 ['haupt','Hauptinsel','Hafenstadt, Reben, Bergsee und die Mauer',/^(ring|tal|ost|west|mauer|nord|see|alm|forst|hirsch|stadt)$/,[0,0,5600],[-1700,-1400]],
 ['feuer','Feuerinsel','Regenwald, Asche und ein Vulkan',/^(feuer|krater)$/,[3950,900,3600],[9800,6100]],
 ['nord','Nordland','Hohe Pässe, stille Täler und viel Küste',/^(kueste|speicher|korn|pass|osttal|westtal|adler|moor|wolf|wiesen|koog|eis)$/,[-200,-10600,17500],[-1500,-11500]],
 ['kap','Pinienkap','Lavendel, Pinien und das Meer auf drei Seiten',/^(kap|grat)$/,[12700,-10700,9500],[13800,-10900]],
 ['frankfurt','Frankfurt','Hochhäuser, Mainufer und Apfelwein',/^(mainring|anlagenring|apfelwein|feldberg)$/,[9700,-6350,3400],[10000,-5900]],
 ['tiefe','Unterwasserwelt','Riff, Tangwald, Tiefsee und eine versunkene Stadt',/^(tunnel|riffbogen|tangwald|saeulen|tiefsee|wrackweg)$/,[-6000,1500,9200],[-8800,4000]],
 ['flach','Flachland','Kopfsteinpflaster, Pappeln und grüne Hügel',/^(suedstrasse|surreyweg|oststrasse|flandernweg|pflasterweg|feld\d+)$/,[7000,4500,20000],[14200,1100]],
 ['lagune','Lagune','Flach über helles Wasser und Sandinseln',/^(lagune|riff|atoll\d+)$/,[-17000,2000,14500],[-21000,300]],
 ['fjord','Fjordland','Steile Wände, Trolle und lange Anstiege',/^(fjorde|troll|fjordtal|fjord\d+)$/,[-16400,-9500,17500],[-19500,-10500]],
 ['tauern','Tauern','Trollberge und Tauern, Granit und schroffe Wände',/^(tauern|trollkueste|kante|tau\d+)$/,[-14000,-24500,24000],[-14000,-28500]],
 ['eis','Weißland','Schnee, Gletscher und weite Sicht',/^(polar|gletscher|firn|robben|eis\d+)$/,[1200,-24200,18500],[1300,-26000]],
 ['karst','Kegelberge','Teegärten, Felder und runde Felstürme',/^(kegel|tee|drachen|wulingring|karst\d+)$/,[17500,-21500,24500],[14500,-21500]],
 ['provence','Provence','Lavendel auf der einen, Lava auf der anderen Seite',/^(provenceweg|vulkankueste|vulk\d+)$/,[23000,-13000,17000],[25500,-16100]],
 ['canyon','Canyonland','Rote Schluchten und Tafelberge',/^(canyon|schlucht|tafel|lavaring|canyon\d+)$/,[22500,-1500,23000],[26000,-3400]],
 ['wueste','Dünenmeer','Dünen, Oasen und ein Salzsee',/^(duenen|karawane|salz|wuestentor|wueste\d+)$/,[20500,6700,14500],[24000,6900]],
 ['riesen','Riesenwald','Bäume wie Kirchtürme und Leuchtpilze',/^(wald|mammut|moos|riesen\d+)$/,[4200,10200,14500],[4500,11300]],
 ['westalpen','Westalpen','Hohe Pässe und die Riviera mit ihren Palmen',/^(westalpen|gebirgsstrasse|riviera|galibierbogen|alp\d+)$/,[-10500,15000,21000],[-9500,15600]],
 ['pyrenaeen','Pyrenäen','Grüne Berge am Westrand der Welt',/^(pyrenaeen|asturien)$/,[-24000,11500,16000],[-23500,10200]],
 ['suedalpen','Südalpen','Vier große Gebirge zwischen Wald und Meer',/^(alpenstrasse|suedkueste|ortlerweg|adamelloweg|karnischerweg|dolo\d+)$/,[12500,18000,33000],[13500,18500]]
].map(([id,name,info,roads,box,at])=>({id,name,info,roads,box,at}));
const REISE={id:'reise',name:'Reisen',info:'Durch mehrere Länder auf einer Runde'},EIGEN={id:'eigen',name:'Eigene Strecken',info:'Aus deinen .gpx-Dateien'},FAV={id:'fav',name:'★ Favoriten',info:'Von dir gemerkt'},BONUS={id:'bonus',name:'Bonusstrecken'};
const KM=[['bis 10 km',0,10],['10 bis 20',10,20],['20 bis 40',20,40],['40 bis 60',40,60],['über 60',60,1/0]];
const PROFIL=['Flach','Wellig','Bergig'],COLOR=['#1c8c96','#e0922e','#ff5a3c'],STATE=['Neu','Angefangen','Gefahren'];
const SORT=[['Kürzeste zuerst',(a,b)=>a.len-b.len],['Längste zuerst',(a,b)=>b.len-a.len],['Meiste Höhenmeter zuerst',(a,b)=>b.up-a.up],['Flachste zuerst',(a,b)=>a.up/a.len-b.up/b.len],['Nach Name',(a,b)=>a.name.localeCompare(b.name,'de')]];
const plain=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const steep=r=>{const g=r.up/r.len*1000;return g<6?0:g<14?1:2}; // Höhenmeter je Kilometer
const place=r=>{ // home: Gegend der Strecke, via: alle Gegenden mit mehr als einem Zehntel des Wegs
 if(r.gpx)return{home:EIGEN,via:[]};const sum=new Map();let all=0;for(const id in r.trip.roads){const l=LAND.find(l=>l.roads.test(id));if(!l)continue;sum.set(l,(sum.get(l)||0)+r.trip.roads[id]);all+=r.trip.roads[id]}
 const best=[...sum].sort((a,b)=>b[1]-a[1]);return{home:best[0]&&best[0][1]>=all*.8?best[0][0]:REISE,via:best.filter(q=>q[1]>all*.1).map(q=>q[0])}};

self.auswahl=({$,el,dec,cfg,save,show,chart,draw,line,kind,mark:badge,now,bonus})=>{
const F={land:null,km:null,pro:null,state:null,q:'',sort:0},narrow=matchMedia('(max-width:699px)');let routes=[],shown=null,top=0,opened=false;
const fav=()=>Array.isArray(cfg.fav)?cfg.fav:cfg.fav=[],stateOf=r=>['neu','teil','voll'].indexOf(kind(r.been));
const inside=(r,k)=>k==='fav'?fav().includes(r.id):k==='bonus'?!!r.bonus:r.home.id===k,words=()=>plain(F.q).split(/\s+/).filter(Boolean);
const fits=(r,skip)=>(skip==='km'||F.km===null||r.len/1000>=KM[F.km][1]&&r.len/1000<KM[F.km][2])&&(skip==='pro'||F.pro===null||steep(r)===F.pro)&&(skip==='state'||F.state===null||stateOf(r)===F.state)&&words().every(w=>r.find.includes(w));
const narrowed=()=>F.km!==null||F.pro!==null||F.state!==null;

/* Kleine Karte und Profil entstehen erst, wenn die Zeile zu sehen ist: Dafür muss der Verlauf der Strecke gebaut werden */
const eye=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){eye.unobserve(e.target);e.target.draw()}},{root:$('rLeft'),rootMargin:'200px 0px'});
const row=r=>{if(!r.row){const mi=el('span',{className:'mi'}),up=el('span',{className:'up'}),
  e=r.row=el('button',{className:'route',onclick:()=>open(r),ondblclick:()=>r.go()},mi,el('span',{className:'rt'},el('b',{textContent:r.name}),el('small'),line(r.been),...(r.bonus?[el('small',{className:'bonus',textContent:r.bonus.got?'✓ Bonus geholt':'Bonus +'+r.bonus.n+' Münzen'})]:[]),up));
  mi.append(badge(r.been));e.style.setProperty('--lv',COLOR[steep(r)]);e.draw=()=>{const q=draw(r,COLOR[steep(r)]);mi.prepend(q.map);up.append(q.profile)};eye.observe(e)}
 r.row.querySelector('small').textContent=(fav().includes(r.id)?'★ ':'')+dec(r.len/1000)+' km · '+Math.round(r.up)+' Hm · '+time(r.min)+(r.id===now()?' · gewählt':'');r.row.setAttribute('aria-pressed',r===shown);return r.row};
const time=m=>'~'+(m<60?m+' min':(m/60|0)+' h'+(m%60?' '+m%60:''));

function chips(){ // was mit den übrigen Filtern nichts mehr findet, ist gesperrt
 const l=routes.filter(r=>!F.land||inside(r,F.land)||r.via.some(q=>q.id===F.land)),make=(box,key,names,ok)=>names.forEach((t,i)=>{const b=$(box).children[i]||$(box).appendChild(el('button',{textContent:t,onclick:()=>{F[key]=F[key]===i?null:i;list();$('rLeft').scrollTop=0}}));
  b.setAttribute('aria-pressed',F[key]===i);b.disabled=F[key]!==i&&!l.some(r=>fits(r,key)&&ok(r,i))});
 make('rKm','km',KM.map(k=>k[0]),(r,i)=>r.len/1000>=KM[i][1]&&r.len/1000<KM[i][2]);make('rPro','pro',PROFIL,(r,i)=>steep(r)===i);make('rState','state',STATE,(r,i)=>stateOf(r)===i);
 const n=[F.km,F.pro,F.state].filter(v=>v!==null).length;$('rFilter').textContent='Filter'+(n?' ('+n+')':'');$('rFilter').setAttribute('aria-expanded',opened);$('rFilters').classList.toggle('open',opened)}
const go=k=>{F.land=k;list();$('rLeft').scrollTop=0;$('tourList').querySelector('button')?.focus({preventScroll:true})};
const head=(t,n)=>el('h4',{},t,...(n===undefined?[]:[el('small',{textContent:' '+n})]));
const sorter=()=>{const s=el('select',{ariaLabel:'Reihenfolge',onchange:()=>{F.sort=+s.value;list();$('tourList').querySelector('select')?.focus()}},...SORT.map(([t],i)=>el('option',{value:i,textContent:t,selected:i===F.sort})));return s};
const score=l=>{const n=l.filter(r=>stateOf(r)===2).length;return n?n===l.length?'✓ alle gefahren':n+' gefahren':''};
const crop=([x,z,w],home)=>{ // Ausschnitt des Kartenbilds als Hintergrund, 3 zu 2
 const c=home?chart():chart().world,W=c.x1-c.x0,H=c.z1-c.z0,h=w/1.6,f=(a,b)=>Math.min(1,Math.max(0,a/b))*100;
 return`background-image:url("${c.relief}");background-size:${W/w*100}% ${H/h*100}%;background-position:${f(x-w/2-c.x0,W-w)}% ${f(z-h/2-c.z0,H-h)}%`};
let atlas=null;const world=n=>{ // Weltkarte mit einem Schild je Gegend
 const c=chart().world,W=c.x1-c.x0,H=c.z1-c.z0;if(!atlas){atlas=el('div',{className:'atlas',style:`aspect-ratio:${W}/${H};background-image:url("${c.relief}")`});
  atlas.innerHTML=`<svg viewBox="${c.x0} ${c.z0} ${W} ${H}" aria-hidden="true"><path fill="none" stroke="#10303a" stroke-opacity=".5" stroke-width="1.2" vector-effect="non-scaling-stroke" d="${chart().roads.map(r=>{const k=Math.max(1,Math.round(250/r.STEP));return'M'+r.P.filter((_,i)=>i%k===0||i===r.N-1).map(p=>p.x.toFixed()+' '+p.z.toFixed()).join('L')+(r.closed?'Z':'')}).join('')}"/></svg>`}
 for(const b of atlas.querySelectorAll('button'))b.remove();
 for(const l of LAND)if(n.get(l.id)?.length)atlas.append(el('button',{style:`left:${(l.at[0]-c.x0)/W*100}%;top:${(l.at[1]-c.z0)/H*100}%`,onclick:()=>go(l.id)},l.name,el('small',{textContent:' '+n.get(l.id).length})));
 return atlas};
const tile=(l,rs)=>el('button',{className:l.box?'land':'',onclick:()=>go(l.id)},...(l.box||l===REISE?[el('i',{style:l.box?crop(l.box,/^(haupt|feuer)$/.test(l.id)):crop([(chart().world.x0+chart().world.x1)/2,(chart().world.z0+chart().world.z1)/2,chart().world.x1-chart().world.x0])})]:[]),el('b',{textContent:l.name}),el('small',{textContent:rs.length+(rs.length===1?' Strecke':' Strecken')+(score(rs)?' · '+score(rs):'')}));

function list(){
 chips();const out=[],hit=routes.filter(r=>fits(r)),sort=l=>l.sort(SORT[F.sort][1]),open=F.land||narrowed()||F.q.trim();
 if(!open){
  const by=new Map();for(const r of routes)for(const l of new Set([r.home,...r.via]))by.set(l.id,[...(by.get(l.id)||[]),r]);const f=routes.filter(r=>fav().includes(r.id)),last=routes.filter(r=>r.been.at).sort((a,b)=>b.been.at-a.been.at).slice(0,2);if(f.length)by.set('fav',f);
  const extra=routes.filter(r=>r.bonus),got=extra.filter(r=>r.bonus.got).length;
  if(extra.length)out.push(el('button',{id:'bBonus',onclick:()=>go('bonus')},el('span',{},el('b',{textContent:'Bonusstrecken im '+bonus().month()}),el('small',{textContent:extra.length+' Strecken mit doppelten Münzen'+(got?' · '+(got===extra.length?'✓ alle':got)+' geholt':'')})),el('b',{textContent:'›',ariaHidden:'true'})));
  out.push(head('Wo willst du fahren?'),world(by),el('div',{className:'lands'},...[FAV,...LAND,REISE,EIGEN].filter(l=>by.has(l.id)).map(l=>tile(l,by.get(l.id)))));
  if(last.length)out.push(head('Zuletzt gefahren'),...last.map(row))}
 else{
  const l=[FAV,BONUS,...LAND,REISE,EIGEN].find(l=>l.id===F.land),mine=l?sort(hit.filter(r=>inside(r,l.id))):sort(hit);
  out.push(el('div',{className:'rsort'},el('button',{className:'back',textContent:l?'‹ Alle Gegenden':'‹ Zurücksetzen',onclick:()=>{if(l)go(null);else{F.km=F.pro=F.state=null;F.q=$('rFind').value='';go(null)}}}),sorter()));
  if(l){const via=l.box?sort(hit.filter(r=>r.home!==l&&r.via.includes(l))):[];out.push(head(l.name,mine.length),el('p',{className:'gi',textContent:l===BONUS?'Für die erste ganze Runde auf jeder dieser Strecken gibt es die Münzen doppelt. Das zählt nur mit Trainer. Am '+bonus().next()+' werden neue Strecken ausgelost.':l.info}),...mine.map(row));
   if(via.length)out.push(head('Reisen durch diese Gegend',via.length),...via.map(row))}
  else out.push(head(hit.length===1?'1 Strecke gefunden':hit.length+' Strecken gefunden'),...mine.map(row));
  if(!hit.length||l&&!mine.length&&out.length<4)out.push(el('p',{textContent:'Dazu gibt es keine Strecke. Nimm einen Filter heraus oder suche nach etwas anderem.'}))}
 $('tourList').replaceChildren(...out)}

const mark=r=>{const was=shown;shown=r;for(const q of[was,r])q?.row?.setAttribute('aria-pressed',q===r);const on=fav().includes(r.id);$('rStar').textContent=on?'★ Favorit':'☆ Merken';$('rStar').setAttribute('aria-pressed',on)};
const open=r=>{if(!$('dRoute').classList.contains('one'))top=$('rLeft').scrollTop;$('dRoute').classList.add('one');show(r);if(narrow.matches)$('rGo').focus({preventScroll:true})};
const toList=()=>{$('dRoute').classList.remove('one');$('rLeft').scrollTop=top;if(shown?.row?.isConnected)shown.row.focus({preventScroll:true})};
$('rBack').onclick=toList;$('rFind').oninput=e=>{F.q=e.target.value;list()};$('rFilter').onclick=()=>{opened=!opened;chips()};
$('rStar').onclick=()=>{const f=fav(),i=f.indexOf(shown.id);i<0?f.push(shown.id):f.splice(i,1);save();mark(shown);if(F.land==='fav'&&!fav().length)F.land=null;list()};
$('rLuck').onclick=()=>{const all=routes.filter(r=>fits(r)&&r!==shown&&(!F.land||inside(r,F.land))),fresh=all.filter(r=>stateOf(r)<2),l=fresh.length?fresh:all;if(l.length)open(l[Math.random()*l.length|0])};
$('dRoute').addEventListener('cancel',e=>{if(narrow.matches&&$('dRoute').classList.contains('one')){e.preventDefault();toList()}});
return{toList,mark,time,
 refresh(l,added){ // added: gerade geladene Strecke, sie soll zu sehen sein
  eye.disconnect();routes=l;for(const r of routes){Object.assign(r,place(r));r.find=plain([r.name,r.info,r.home.name,...r.via.map(q=>q.name),PROFIL[steep(r)],...(r.trip?[...r.trip.towns,...r.trip.passes,...r.trip.names]:[])].join(' '))}
  if(shown)shown=routes.find(r=>r.id===shown.id)||null;if(added){F.km=F.pro=F.state=null;F.q=$('rFind').value='';F.land='eigen'}
  if(F.land&&!routes.some(r=>inside(r,F.land)))F.land=null;list()},
 where:r=>r.home===REISE?r.via.map(q=>q.name).join(', '):r.home.name,
 groups:l=>{const m=new Map();for(const r of l){const p=place(r).home;m.set(p.name,[...(m.get(p.name)||[]),r])}return[...LAND,REISE].filter(q=>m.has(q.name)).map(q=>[q.name,m.get(q.name).sort(SORT[0][1])])}}};
})();
