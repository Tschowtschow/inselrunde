/* Beschädigte Spielstände: Halbes JSON, falsche Typen, null, fehlende und unbekannte Felder dürfen den Start nicht verhindern, eine Fahrt muss danach laufen. Lesbares neben Beschädigtem
   bleibt, wie es ist, der andere Account und unbekannte Felder auch. Ein sehr großer Stand startet und fährt. Nicht geprüft: jede denkbare Verbindung mehrerer Schäden. */
import{starte,oeffne,pruefe,ende}from'./hilfe.mjs';import{uhr,fahre,lies,unterschied,wechselserver,setze}from'./daten-hilfe.mjs';import{ORDNER}from'./hilfe.mjs';
const srv=await wechselserver(ORDNER),b=await oeffne(),s=await starte({b,srv,davor:uhr,arg:0,spiel:{tour:'stadt'}}),{p}=s;
const EIGEN=k=>/^inselrunde(-|$)/.test(k)&&!/foto-/.test(k);
try{
 await fahre(p,430,{watt:420});await p.waitForTimeout(800);await p.goto(srv.url+'leer');const gut=await lies(p);
 for(const k in{...gut.ls})if(k.startsWith('inselrunde')&&!/@|foto-/.test(k))gut.ls['inselrunde@zwei'+k.slice(10)]=gut.ls[k]; // zweiter Account
 gut.ls['inselrunde@accounts']=JSON.stringify({list:[{id:'',name:'Eins'},{id:'zwei',name:'Zwei'}],active:''});
 gut.ls['inselrunde-karriere']=JSON.stringify({...JSON.parse(gut.ls['inselrunde-karriere']||'{}'),neuesFeld:{a:1}});gut.ls.inselrunde=JSON.stringify({...JSON.parse(gut.ls.inselrunde),neuesFeld:[1,2]});
 gut.ls['inselrunde-plan']??=JSON.stringify({goal:'fit',n:8,days:[1,3],time:45,long:60,lv:1,test:true,from:20800,ftp0:200,at:1,weeks:{0:{list:[]}}});
 const jede=f=>{const o=structuredClone(gut);for(const k in o.ls)if(EIGEN(k))o.ls[k]=f(o.ls[k],k);return o};
 const feld=(tief,v)=>jede(t=>{let q;try{q=JSON.parse(t)}catch{return t}const geh=(o,n)=>{if(o&&typeof o==='object')for(const k of Object.keys(o))if(n)geh(o[k],n-1);else if(v===undefined)delete o[k];else o[k]=v};geh(q,tief);return JSON.stringify(q)});
 const probe=async(name,stand,mehr)=>{s.fehler.length=0;let r=null,was='';try{await setze(s,stand,srv.url);const vor=await lies(p);r=await fahre(p,8,{watt:200});was=mehr?.(vor,await lies(p))||'';
   const u=unterschied(Object.fromEntries(Object.entries(stand.ls).filter(([k])=>/@|foto-/.test(k))),Object.fromEntries(Object.entries(vor.ls).filter(([k])=>/@|foto-/.test(k))));if(u.length)was+=' anderes geändert: '+u[0][0]}catch(e){was=e.message.slice(0,200)}
  pruefe(name,r?.d>10&&!was&&!s.fehler.length,was||s.fehler[0]?.slice(0,200)||'')};
 await probe('Unbekannte Felder bleiben erhalten',gut,(v,n)=>JSON.parse(n.ls.inselrunde).neuesFeld?.length===2&&JSON.parse(n.ls['inselrunde-karriere']).neuesFeld?.a===1?'':'verloren');
 await probe('Abgeschnittenes JSON in allen Einträgen',jede(t=>t.slice(0,t.length/2|0)),(v,n)=>Object.keys(n.idb.inselrunde.rides).length===1&&Object.keys(JSON.parse(n.ls['inselrunde-konto']).rides).length===1?'':'Fahrt nicht mehr da oder nicht wieder gutgeschrieben');
 await probe('null in allen Einträgen',jede(()=>'null'));
 for(const[n,v]of[['null',null],['Text','x'],['Liste',[]]])for(const t of[0,1])await probe(`${n} statt des Werts, Ebene ${t+1}`,feld(t,v));
 await probe('Fehlende Felder',feld(1,undefined));
 await probe('Accountliste beschädigt: Der erste Account startet, die Daten des zweiten bleiben',{...gut,ls:{...gut.ls,'inselrunde@accounts':'{"list":['}},(v,n)=>n.ls['inselrunde@zwei-konto']===gut.ls['inselrunde@zwei-konto']?'':'zweiter Account verändert');
 {const L=await p.evaluate(()=>__sim.LEN);await probe('Geist eines Freundes ohne Aufzeichnung',{...gut,ls:{...gut.ls,'inselrunde-geist':'{}','inselrunde-gast':JSON.stringify({stadt:{name:'Probe',len:L,t:400,at:1}})}})}
 /* Drei Jahre mit gut 1000 Fahrten, davon 50 mit Aufzeichnung über je eine Stunde */
 const gross=structuredClone(gut),k=JSON.parse(gross.ls['inselrunde-konto']),r0=Object.values(k.rides)[0],w0=Object.values(gross.idb.inselrunde.rides)[0],t0=Object.keys(k.rides)[0];
 for(let i=1;i<=1000;i++){const id=+t0-i*864e5;k.rides[id]={...r0};if(i<=50)gross.idb.inselrunde.rides[id]={...w0,id,log:Array.from({length:3600},(_,j)=>[id+j*1000,j*8,20,200+j%50,88,140,j,j])}}
 gross.ls['inselrunde-konto']=JSON.stringify(k);
 await probe('Sehr großer Stand',gross,(v,n)=>Object.keys(n.idb.inselrunde.rides).length===51&&Object.keys(JSON.parse(n.ls['inselrunde-konto']).rides).length>=1001?'':'Fahrten fehlen');
}finally{await s.zu();await b.close();srv.zu()}
ende();
