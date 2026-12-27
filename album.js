/* Sammelalbum: Tiere, Orte, Landschaften und Eastereggs, die der Fahrer entdeckt hat, jeweils mit einem Foto vom ersten Mal.

   index.html ruft self.album(api) nach dem Aufbau der Welt auf und danach jedes Bild tick(dt), kurz bevor gezeichnet wird.
   Tiere kommen aus beast und herd: Eine neue Art erscheint von selbst, am besten mit name und wo (Hinweis) in beast.
   eastereggs.js meldet Funde über found(). Was hier nicht in EIER steht, ist geheim: Es taucht erst auf, wenn es gefunden ist,
   und das Album sagt nicht, wie viele es sind. Namen von geheimen Funden gehören nur in eastereggs.js.
   Fotos von Orten und Landschaften sind ein Ausschnitt aus dem Bild, das ohnehin gezeichnet wird. Nur Tiere und Eastereggs
   brauchen im Moment des Fundes ein zusätzliches kleines Bild. Sonst kostet das Album keine Grafikleistung. */
self.album=api=>{
const {T,S,C,R,el,konto,ride,herd,beast,gulls,pods,places,landAt,lands,ground,treesAt,coin,note}=api,KEY=accounts.key('inselrunde-album'),PIC='inselrunde-foto-';
const BEASTS={schaf:['Schaf','Auf Wiesen neben der Straße'],kuh:['Kuh','Auf Wiesen neben der Straße'],reh:['Reh','Scheu, meist etwas abseits der Straße'],ziege:['Ziege','Neben der Straße, oft weiter oben'],hund:['Hund','In der Nähe von Ortschaften']};
const EIER={ziege:['Bergziege im Bergtrikot','Oben am Gipfelpass'],oma:['Oma auf dem Hollandrad','An steilen Anstiegen'],teufel:['Der Teufel am Straßenrand','An langen Anstiegen'],herde:['Schafstau','Selten, irgendwo mitten auf der Straße'],
 vulkan:['Vulkanausbruch','Auf der Feuerinsel mit über 600 Watt'],cafe:['Espresso und Kuchen','Pause vor einem Café in der Hafenstadt'],nessie:['Nessie','Nachts am Bergsee'],ufo:['Ufo','Nachts, wo Kühe weiden'],einrad:['Einrad','Ein Geheimwort mit vier Buchstaben'],delfin:['Reitdelfin','Noch ein Geheimwort mit vier Buchstaben'],
 huhn:['Huhn mit Küken','Muss auf die andere Straßenseite'],schnecke:['Rennschnecke','Am Berg, wenn du fast stehen bleibst'],laken:['Bettlaken auf Rädern','Nachts, irgendwo hinter dir'],blitzer:['Blitzerfoto','Zu schnell am Ortsschild vorbei'],auto:['Bobbycar','Während der Fahrt fünfmal schnell auf dein Tempo tippen']};
const PAY={tier:10,ort:10,land:10,ei:25};
const ITEMS=[...Object.keys(beast).map(k=>({id:'tier:'+k,name:beast[k].name||BEASTS[k]?.[0]||k[0].toUpperCase()+k.slice(1),hint:beast[k].wo||BEASTS[k]?.[1]||'Irgendwo neben der Straße'})),
 {id:'tier:moewe',name:'Möwe',hint:'An der Küste'},{id:'tier:delfin',name:'Delfin',hint:'Im Meer, wenn er gerade springt'},
 ...places.map(p=>({id:'ort:'+p.name,name:p.name,p})),...lands.map(l=>({id:'land:'+l.id,name:l.name,hint:'Landschaft'+(l.where?' '+l.where:'')})),
 ...Object.entries(EIER).map(([k,[name,hint]])=>({id:'ei:'+k,name,hint}))],byId=Object.fromEntries(ITEMS.map(i=>[i.id,i]));

let st={found:{}};const read=()=>{try{const q=JSON.parse(localStorage.getItem(KEY)||'{}');st={found:q?.found&&typeof q.found==='object'?q.found:{}}}catch(e){console.warn('Album:',e.message)}};
read();addEventListener('storage',e=>{if(e.key===KEY)read()});
const has=id=>Object.hasOwn(st.found,id),picture=id=>{try{return JSON.parse(localStorage.getItem(accounts.key(PIC+id)))}catch{return null}};

/* ================= Foto ================= */
const cam=new T.PerspectiveCamera(42,1.5,.1,30000),view=new T.Vector4(),W=288,H=192;
const pack=async pic=>{const c=Object.assign(document.createElement('canvas'),{width:W,height:H});c.getContext('2d').drawImage(pic,0,0,W,H);pic.close();
 const as=type=>new Promise(ok=>c.toBlob(ok,type,.7));let b=await as('image/webp');if(b?.type!=='image/webp')b=await as('image/jpeg');if(!b)return null; // Safari kann kein WebP schreiben
 return new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>no(f.error);f.readAsDataURL(b)})};
/* Ohne Ziel ist das Foto ein Ausschnitt aus dem nächsten Bild der Fahrt. Mit Ziel {x,y,z,size} steht die Kamera nah davor, auf der Seite des Fahrers.
   Auslesen und Packen laufen nebenher, damit die Fahrt nicht stockt. Ergebnis ist ein Promise mit der Bildadresse oder null */
const grab=(...cut)=>createImageBitmap(R.domElement,...cut).then(pack).catch(e=>{console.warn('Foto:',e.message);return null});
const views=[];S.onAfterRender=(r,s,c)=>{if(c!==C||!views.length)return;const{width:w,height:h}=R.domElement,ch=Math.min(h*.84,w/1.5)|0,cw=ch*1.5|0,mid=h*(.5-(C.view?.enabled?C.view.offsetY/C.view.fullHeight:0))+(w<h?ch*.15:0); // mid: Blickrichtung, das Bild ist wegen der Anzeigen verschoben. Im Hochformat etwas tiefer, sonst fehlt das Rad
 const url=grab((w-cw)/2|0,Math.max(0,Math.min(h-ch,mid-ch/2))|0,cw,ch);for(const done of views.splice(0))done(url)};
const shoot=o=>{if(!o)return new Promise(done=>views.push(done));const pr=R.getPixelRatio(),cv=R.domElement,w=Math.min(W*1.5,cv.width,cv.height*1.5)|0,h=w/1.5|0,shadow=R.shadowMap.autoUpdate;R.getViewport(view);
 try{
  const p=api.me.g.position,l=Math.hypot(p.x-o.x,p.z-o.z),a=o.front?api.heading():Math.atan2(p.x-o.x,p.z-o.z),d=o.far||Math.max(1.3,o.size*2);cam.fov=42;
   for(const k of[.5,-.5,0,1,-1]){cam.position.set(o.x+Math.sin(a+k)*d,0,o.z+Math.cos(a+k)*d);if(d>30||!treesAt(cam.position.x,cam.position.z))break}
   cam.position.y=Math.max(o.y+(o.up||o.size*.6),ground(cam.position.x,cam.position.z)+.6);cam.lookAt(o.x,o.y+o.size*.38,o.z);
  cam.updateProjectionMatrix();R.shadowMap.autoUpdate=false;R.setViewport(0,0,w/pr,h/pr);R.render(S,cam);
  return grab(0,cv.height-h,w,h)
 }catch(e){console.warn('Foto:',e.message);return Promise.resolve(null)}finally{R.shadowMap.autoUpdate=shadow;R.setViewport(view)}};

/* ================= Entdecken ================= */
const add=(id,name,o,old)=>{read();if(has(id))return;const shot=old?null:shoot(o),item=byId[id];
 st.found[id]=item?{t:Date.now()}:{t:Date.now(),name};try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){return console.warn('Album:',e.message)}
 const n=konto.earn(PAY[id.split(':')[0]],'Album: '+(item?.name||name),{key:'album:'+id,free:1});if(n)konto.count('album');
 if(!old)shot.then(url=>{if(url&&has(id))try{localStorage.setItem(accounts.key(PIC+id),JSON.stringify(url))}catch(e){console.warn('Foto:',e.message)}
  note({img:url,title:'Neu im Album: '+(item?.name||name),text:n?'+'+coin(n):''})})};
/* Meldung aus eastereggs.js. o: {name, x,y,z,size,far,front,up, old}; far: Abstand, front: von vorn, up: Höhe der Kamera; name nur bei geheimen Funden, old: früher gefunden, ohne Foto und Meldung */
const found=(id,o={})=>{id='ei:'+id;if(has(id)||!o.old&&(ride.test||api.lobby))return;if(o.old)add(id,o.name,null,true);else wait.push({id,name:o.name,o})};
const wait=[],_f=new T.Vector3();let t=0,land='',stay=0,was='';
const seen=(x,y,z,max,wide=.86)=>{const p=api.me.g.position;if(Math.hypot(x-p.x,z-p.z)>max)return false;const a=x-C.position.x,b=y-C.position.y,c=z-C.position.z;return(a*_f.x+b*_f.y+c*_f.z)>wide*Math.hypot(a,b,c)}; // nah genug und im Bild
const tick=dt=>{if(api.lobby||api.garage||ride.test)return void(wait.length=0);
 const q=wait.shift();if(q)return add(q.id,q.name,q.o.x===undefined?null:q.o);
 if(api.paused||(t+=dt)<.4||ride.t<2)return;const gone=t;t=0;C.getWorldDirection(_f);const p=api.me.g.position;
 for(const h of herd){const id='tier:'+h.kind;if(has(id)||!h.g.parent||!byId[id])continue;const g=h.g.position;if(!seen(g.x,g.y,g.z,24))continue;const b=beast[h.kind];return add(id,'',{x:g.x,y:g.y,z:g.z,size:Math.max(b.len*1.5,b.leg+b.r*2+(b.nh??b.bird?.at(-1)[1]??0))*(h.sz||1)})}
 const cat=api.cat;if(cat&&!has('tier:katze')&&seen(cat.x,cat.y,cat.z,26))return add('tier:katze','',{x:cat.x,y:cat.y,z:cat.z,size:.75});
 if(!has('tier:moewe'))for(const{g:{position:g}}of gulls)if(seen(g.x,g.y,g.z,45))return add('tier:moewe','',{x:g.x,y:g.y-.5,z:g.z,size:1.6});
 if(!has('tier:delfin'))for(const{q}of pods)if(q.visible&&q.position.y>.7&&seen(q.position.x,q.position.y,q.position.z,260,.72))return add('tier:delfin','',{x:q.position.x,y:q.position.y-.9,z:q.position.z,size:3});
 let here='';for(const o of places)if(Math.hypot(o.x-p.x,o.z-p.z)<o.r&&Math.abs((o.y??p.y)-p.y)<40){here=o.name;if(was!==here)api.visit?.(o.kind,o.name);if(!has('ort:'+o.name)){was=here;return add('ort:'+o.name)}}was=here;
 const l=landAt(p.x,p.z);if(l.id!==land){land=l.id;stay=0}else if(stay<5&&!places.some(o=>o.town&&Math.hypot(o.x-p.x,o.z-p.z)<o.town)&&(stay+=gone)>=5){api.visit?.('land',l.id);if(!has('land:'+l.id)&&byId['land:'+l.id])add('land:'+l.id)}};

/* ================= Anzeige ================= */
const box=el('dialog',{id:'dAlbum',className:'broad hub'}),body=el('div');box.append(el('h2',{tabIndex:-1,autofocus:true,textContent:'Fortschritt'}),body);document.body.append(box);
const card=(id,name,hint)=>{const f=st.found[id],u=f&&picture(id);return el('li',{className:f?'':'miss'},u?el('img',{src:u,alt:'',width:W,height:H}):el('span',{className:'blank',ariaHidden:'true',textContent:f?'✓':'?'}),el('b',{textContent:name}),
 el('small',{textContent:f?'Entdeckt am '+new Date(f.t).toLocaleDateString('de-DE'):hint}))};
const show=()=>{read();const part=(title,L,more)=>[el('h3',{textContent:title}),el('ul',{className:'album'},...L),...(more?[el('p',{className:'fine',textContent:more})]:[])],
  of=k=>ITEMS.filter(i=>i.id.startsWith(k+':')),count=L=>L.filter(i=>has(i.id)).length+' von '+L.length,
  cards=L=>L.map(i=>{const q=i.p&&!has(i.id)&&api.route?.(i.name);return card(i.id,i.name,q?'Zum Beispiel auf „'+q.name+'“':i.hint||'In der freien Fahrt zu finden')}),
  secret=Object.keys(st.found).filter(id=>id.startsWith('ei:')&&!byId[id]);
 body.replaceChildren(el('p',{textContent:count(ITEMS)+' entdeckt'+(secret.length?', dazu '+(secret.length===1?'ein geheimer Fund':secret.length+' geheime Funde'):'')+'. Beim ersten Mal entsteht ein Foto, und es gibt Münzen. Das klappt auch ohne Trainer, nur nicht auf Testfahrten nach einem Sprung.'}),
  ...[['tier','Tiere'],['ort','Orte'],['land','Landschaften'],['ei','Eastereggs']].flatMap(([k,title])=>{const L=of(k);return part(title+', '+count(L),cards(L))}),
  ...part('Geheime Funde',secret.map(id=>card(id,st.found[id].name)),'Geheimes erscheint hier erst, wenn du es gefunden hast.'));
 if(!box.open)box.showModal();box.scrollTop=0};
box.addEventListener('close',()=>api.closed?.());
return{tick,found,show,ITEMS,has,shoot,get state(){return st}}};
