/* Speicher gesperrt, voll oder weg: Das Spiel startet, fährt und kommt nach dem Ende einer Fahrt zur Startseite zurück. Bei vollem Speicher bleibt der alte Stand lesbar und unverändert,
   und die Fahrt aus der IndexedDB wird beim nächsten Start gutgeschrieben. Absturz mitten in der Fahrt, zwei Tabs, verstellte Uhr, Accountwechsel und Löschen.
   Der Speicher wird im Browser nachgestellt (gesperrte Zugriffe, Ausnahmen beim Schreiben), nicht mit echten Browsereinstellungen. */
import{starte,oeffne,pruefe,ende,ORDNER}from'./hilfe.mjs';import{uhr,fahre,lies,unterschied,wechselserver}from'./daten-hilfe.mjs';
const srv=await wechselserver(ORDNER),b=await oeffne(),J=JSON.parse,w=(p,ms)=>p.waitForTimeout(ms);
const beende=async p=>{await p.evaluate(()=>document.getElementById('bEnd').click());await w(p,1200);await p.mouse.click(300,300);await w(p,1500);await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()})};
const spiel={tour:'stadt'};
const art=a=>{const D=Date;self.__uhr=0;const nein=()=>{throw new DOMException('gesperrt','SecurityError')};
 if(a.includes('ls'))for(const k of['localStorage','sessionStorage'])Object.defineProperty(self,k,{configurable:true,get:nein});
 if(a.includes('idb'))IDBFactory.prototype.open=nein;if(a.includes('fehlt'))Object.defineProperty(self,'indexedDB',{value:undefined})};
try{
 for(const a of['ls und idb gesperrt','idb gesperrt','indexedDB fehlt']){const s=await starte({b,srv,spiel,davor:art,arg:a,warte:false});let r,was='';
  try{await s.bereit();r=await fahre(s.p,65,{watt:220});await beende(s.p);if(await s.p.evaluate(()=>document.getElementById('start').hidden))was='nach dem Ende keine Startseite'}catch(e){was=e.message.slice(0,200)}
  pruefe('Startet und fährt: '+a,!was&&r.d>200&&!s.fehler.length,was||s.fehler[0]?.slice(0,200)||'');await s.zu()}
 {/* Voll ab dem n-ten Schreiben, mitten in einer Fahrt */
  const s=await starte({b,srv,spiel,davor:uhr,arg:0}),{p}=s;await fahre(p,130,{watt:400});await beende(p);const vor=await lies(p);
  await p.evaluate(()=>{const alt=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage)throw new DOMException('voll','QuotaExceededError');return alt.call(this,k,v)}});
  await fahre(p,70,{watt:400});await beende(p);const voll=await lies(p),u=unterschied(vor.ls,voll.ls);
  pruefe('Voller Speicher: alter Stand unverändert, Fahrt trotzdem gespeichert',!u.length&&Object.keys(voll.idb.inselrunde.rides).length===2,u[0]?.[0]||'');
  await p.reload();await s.bereit();await w(p,800);const k=J((await lies(p)).ls['inselrunde-konto']);pruefe('Danach wird die Fahrt beim nächsten Start gutgeschrieben',Object.keys(k.rides).length===2&&k.earned>J(vor.ls['inselrunde-konto']).earned,k.earned+' statt '+J(vor.ls['inselrunde-konto']).earned);
  /* Absturz: Die Seite verschwindet ohne pagehide */
  await fahre(p,100,{watt:300});await w(p,500);const cdp=await s.c.newCDPSession(p);await Promise.race([p.waitForEvent('crash'),cdp.send('Page.crash').catch(()=>{}),w(p,3000).catch(()=>{})]);
  const q=await s.c.newPage();await q.goto(srv.url);await q.waitForFunction(()=>self.__sim&&!document.getElementById('sGo').disabled,null,{timeout:90000});await w(q,800);const n=await lies(q),L=Object.values(n.idb.inselrunde.rides).sort((x,y)=>y.id-x.id);
  pruefe('Absturz in der Fahrt: höchstens 30 Sekunden fehlen',L.length===3&&L[0].t>=60,L.length+' Fahrten, zuletzt '+Math.round(L[0]?.t)+' von 100 s');pruefe('Früheres nach dem Absturz unverändert',Object.keys(voll.idb.inselrunde.rides).every(id=>!unterschied(voll.idb.inselrunde.rides[id],n.idb.inselrunde.rides[id]).length)&&Object.keys(J(n.ls['inselrunde-konto']).rides).length===3);
  await s.zu()}
 {/* Zwei Tabs mit demselben Account */
  const s=await starte({b,srv,spiel,davor:uhr,arg:0}),{p}=s,q=await s.c.newPage();await q.addInitScript(uhr,0);await q.goto(srv.url);await q.waitForFunction(()=>self.__sim&&!document.getElementById('sGo').disabled,null,{timeout:90000});
  await fahre(p,430,{watt:420});await w(p,600);const A=await lies(p);
  await q.evaluate(()=>{const i=document.getElementById('laut');i.value=33;i.dispatchEvent(new Event('input'))});await w(q,400); // der zweite Tab speichert seine Einstellungen
  const B=await lies(p);pruefe('Zwei Tabs: Bestzeit und Geist überleben das Speichern im anderen Tab',A.ls.inselrunde.includes('stadt+trainer')&&!!J(B.ls.inselrunde).bests['stadt+trainer']&&!!J(B.ls['inselrunde-geist'])['stadt+trainer'],JSON.stringify(J(B.ls.inselrunde).bests));
  await fahre(q,430,{watt:300});await w(q,800);const C=await lies(p),k=J(C.ls['inselrunde-konto']);pruefe('Zwei Tabs: langsamere Runde im zweiten ersetzt die Bestzeit nicht, beide Fahrten zählen',J(C.ls.inselrunde).bests['stadt+trainer'][1]===J(A.ls.inselrunde).bests['stadt+trainer'][1]&&Object.keys(C.idb.inselrunde.rides).length===2&&Object.keys(k.rides).length===2,JSON.stringify(J(C.ls.inselrunde).bests)+' '+Object.keys(k.rides).length);
  await q.close();
  /* Uhr ein Jahr vor, dann zurück */
  const vor=await lies(p);for(const[name,d]of[['ein Jahr vor',365*864e5],['zwei Jahre zurück',-730*864e5]]){await p.reload();await s.bereit();await p.evaluate(d=>{__uhr+=d},d);await fahre(p,70,{watt:200});await p.evaluate(()=>{document.getElementById('bProgress').click()});await w(p,600);await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});
   const n=await lies(p),fehlt=Object.keys(J(vor.ls['inselrunde-konto']).rides).filter(id=>!J(n.ls['inselrunde-konto']).rides[id]||unterschied(vor.idb.inselrunde.rides[id],n.idb.inselrunde.rides[id]).length);pruefe('Uhr '+name+': Früheres bleibt, die Fahrt zählt',!fehlt.length&&J(n.ls['inselrunde-konto']).coins>=J(vor.ls['inselrunde-konto']).coins,fehlt.join())}
  /* Accounts: wechseln während der Fahrt, zweiten löschen */
  const laden=async f=>{await p.evaluate(()=>{self.__alt=1});await p.evaluate(f);await p.waitForFunction(()=>!self.__alt,null,{timeout:20000});await s.bereit();await w(p,600)};
  await p.reload();await s.bereit();await w(p,800); // zurück in der richtigen Zeit, sonst würfelt erst der nächste Start neue Aufgaben aus
  const e=await lies(p);await fahre(p,70,{watt:200});await laden(()=>{document.getElementById('accName').value='Zwei';document.getElementById('accNew').requestSubmit()});const f=await lies(p),zwei=J(f.ls['inselrunde@accounts']).active;
  pruefe('Accountwechsel in der Fahrt speichert sie im alten Account',Object.keys(f.idb.inselrunde.rides).length===Object.keys(e.idb.inselrunde.rides).length+1&&!Object.keys(f.idb['inselrunde@'+zwei]?.rides||{}).length&&J(f.ls['inselrunde@'+zwei+'-konto']||'{"coins":250}').coins===250);
  await fahre(p,70,{watt:200});await laden(()=>{document.getElementById('bAccount').click();const z=[...document.querySelectorAll('#accList .acc')].find(r=>/Zwei/.test(r.textContent));[...z.querySelectorAll('button')].find(b=>b.textContent==='Löschen').click();[...document.querySelectorAll('#accList button')].find(b=>b.textContent==='Endgültig löschen').click()});await w(p,1200);
  const g=await lies(p),eigen=l=>Object.fromEntries(Object.entries(l).filter(([k])=>/^inselrunde(-|$)/.test(k)));
  pruefe('Löschen entfernt nur den einen Account',!Object.keys(g.ls).some(k=>k.startsWith('inselrunde@'+zwei))&&!g.idb['inselrunde@'+zwei]&&!unterschied(eigen(f.ls),eigen(g.ls)).length&&!unterschied(f.idb.inselrunde,g.idb.inselrunde).length,unterschied(eigen(f.ls),eigen(g.ls)).slice(0,3).map(q=>q[0]).join());
  pruefe('Keine Fehler auf der Seite',!s.fehler.length,s.fehler.slice(0,3).join(' | ').slice(0,400));await s.zu()}
}finally{await b.close();srv.zu()}
ende();
