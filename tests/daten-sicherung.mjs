/* „Spielstand speichern“ und „Spielstand laden“: Die Datei stellt den Stand wieder her, auch nach einer Fahrt in derselben Sitzung und mit gewählter Figur der Crew. Eine nach dem Sichern
   länger gewordene Fahrt wird nicht verkürzt. Ist der Speicher voll, bleibt der alte Stand vollständig. Beschädigte Dateien ändern nichts. Texte aus einer präparierten Datei werden nirgends
   als HTML ausgeführt. Nicht geprüft: echte Dateiauswahl des Betriebssystems. */
import{starte,pruefe,ende}from'./hilfe.mjs';import{uhr,fahre,lies,unterschied,fenster}from'./daten-hilfe.mjs';import fs from'fs';
const s=await starte({davor:uhr,arg:0,spiel:{tour:'stadt'}}),{p}=s,w=ms=>p.waitForTimeout(ms),zu=()=>p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});
const sichere=async()=>{const[d]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.getElementById('saveOut').click())]);return JSON.parse(fs.readFileSync(await d.path(),'utf8'))};
const waehle=async o=>{await p.setInputFiles('#saveIn',{name:'stand.json',mimeType:'application/json',buffer:Buffer.from(typeof o==='string'?o:JSON.stringify(o))});await w(400);return p.evaluate(()=>({text:document.getElementById('saveMsg').textContent,geht:!document.getElementById('saveGo').hidden}))};
const lade=async()=>{await p.evaluate(()=>{self.__alt=1;document.getElementById('saveGo').click()});await p.waitForFunction(()=>!self.__alt,null,{timeout:20000});await s.bereit()};
const eigen=ls=>Object.fromEntries(Object.entries(ls).filter(([k])=>/^inselrunde(-|$)/.test(k)));
try{
 await fahre(p,130,{watt:400});await p.evaluate(()=>localStorage.setItem('inselrunde-crew','a'));const datei=await sichere(),id=Object.keys((await lies(p)).idb.inselrunde.rides)[0];
 pruefe('Sicherung enthält Fahrt und Konto, aber keine Anmeldung bei Strava',datei.data.rides.length===1&&!!datei.keys['inselrunde-konto']&&!Object.keys(datei.keys).some(k=>/strava/.test(k)));
 await fahre(p,120,{watt:400});await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await w(300);
 await p.evaluate(()=>document.getElementById('bEnd').click());await w(1500);await p.mouse.click(300,300);await w(1500);await zu();
 const vor=await lies(p),lang=vor.idb.inselrunde.rides[id].t;
 /* Voller Speicher mitten im Laden */
 pruefe('Datei wird angenommen, auch mit gewählter Figur der Crew',(await waehle(datei)).geht);
 await p.evaluate(()=>{const alt=Storage.prototype.setItem;let n=0;Storage.prototype.setItem=function(k,v){if(k.startsWith('inselrunde')&&++n===4)throw new DOMException('voll','QuotaExceededError');return alt.call(this,k,v)};self.__heil=()=>Storage.prototype.setItem=alt;document.getElementById('saveGo').click()});await w(1200);
 {const text=await p.evaluate(()=>{__heil();return document.getElementById('saveMsg').textContent}),u=unterschied(eigen(vor.ls),eigen((await lies(p)).ls));pruefe('Speicher voll beim Laden: alter Stand bleibt ganz',!u.length&&/nicht geklappt/.test(text),u.slice(0,4).map(q=>q[0]).join(', ')||text)}
 for(const[name,t]of[['abgeschnitten',JSON.stringify(datei).slice(0,900)],['fremde Datei','{"a":1}'],['Feld kaputt',{...datei,keys:{...datei.keys,'inselrunde-konto':'{"coins":'}}],['leer','']]){const r=await waehle(t);pruefe('Abgelehnt: '+name,!r.geht&&/nicht geklappt/.test(r.text),r.text)}
 /* Richtig laden, in der Sitzung, in der gefahren wurde */
 await waehle(datei);await lade();const nach=await lies(p),soll=Object.fromEntries(Object.entries(datei.keys)),u=unterschied(soll,Object.fromEntries(Object.keys(soll).map(k=>[k,nach.ls[k]])));
 pruefe('Gesicherter Stand ist wiederhergestellt',!u.length,u.slice(0,6).map(q=>q.join(' ')).join('; ').slice(0,500));
 pruefe('Die inzwischen längere Fahrt ist nicht verkürzt',nach.idb.inselrunde.rides[id]?.t===lang,Math.round(datei.data.rides[0].t)+' s in der Datei, '+Math.round(lang)+' s gespeichert');
 /* Präparierte Datei: In jedem Text steckt HTML */
 const GIFT='<img src=x onerror="self.__gift=1">',vergifte=o=>{for(const k in o)if(o[k]&&typeof o[k]==='object')vergifte(o[k]);else if(typeof o[k]==='string'&&/^(name|n|text|course|plan|info|strecke|strava)$/.test(k))o[k]=GIFT;return o};
 const boese=structuredClone(datei);boese.account=GIFT;vergifte(boese.data);for(const k in boese.keys)if(/^[[{]/.test(boese.keys[k]))boese.keys[k]=JSON.stringify(vergifte(JSON.parse(boese.keys[k])));
 boese.data.routes=[{id:'gpx1',name:GIFT,x:[0,500,900],y:[0,5,9],z:[0,400,0],len:1000,up:9}];boese.data.plans=[{id:'zwo1',name:GIFT,info:GIFT,steps:[[60,.5,.5]]}];
 const LEN=await p.evaluate(()=>__sim.LEN),n=Math.ceil(LEN/8/2);
 boese.keys['inselrunde-gast']=JSON.stringify({stadt:{name:GIFT,len:LEN,t:n*2,p:Array.from({length:n},(_,i)=>i*LEN/n),at:1}});
 boese.keys['inselrunde-freunde']=JSON.stringify({name:GIFT,share:true,npc:true,uid:'ABCDEFGHJK',list:[{uid:'BBCDEFGHJK',name:GIFT,look:{muster:GIFT,cSkin:GIFT},s:{ftp:200,kg:75,p:[1,2,3,4]},at:1}]});
 const r=await waehle(boese);pruefe('Präparierte Datei: Vorschautext ist kein HTML',r.geht&&!await p.evaluate(()=>document.querySelector('#saveMsg img')));await lade();
 const f=await fenster(p);await fahre(p,25,{watt:150});await w(400);
 pruefe('Geist aus der Datei fährt mit',await p.evaluate(()=>/img|onerror/.test(document.getElementById('sG').textContent)||/img/.test(document.getElementById('rank').textContent)),await p.evaluate(()=>document.getElementById('sG').textContent));
 pruefe('Kein Text aus der Datei wird als HTML ausgeführt',!await p.evaluate(()=>self.__gift||document.querySelectorAll('img[src=x]').length),f.join(', '));
 pruefe('Keine Fehler auf der Seite',!s.fehler.length,s.fehler.slice(0,3).join(' | '));
}finally{await s.zu()}
ende();
