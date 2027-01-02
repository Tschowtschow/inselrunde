/* Fahrt als FIT-Datei (fit.js), ohne Browser: eine erfundene Fahrt schreiben und mit einem eigenen kleinen Dekoder zurücklesen.
   FITSDK=<Ordner von @garmin/fitsdk> prüft zusätzlich mit dem offiziellen Decoder. Nicht geprüft: der Import bei Garmin selbst. */
import fs from'fs';import path from'path';import vm from'vm';import{fileURLToPath,pathToFileURL}from'url';
import{pruefe,ende,hinweis}from'./hilfe.mjs';
const datei=path.resolve(process.env.ORDNER||fileURLToPath(new URL('..',import.meta.url)),'fit.js');
globalThis.self=globalThis;vm.runInThisContext(fs.readFileSync(datei,'utf8'),{filename:datei});

// 10 min, je Sekunde ein Eintrag, nach 4 min eine Pause von 90 s, Höhe mit Anstieg und einem Stück unter null
const ID=Date.UTC(2027,0,1,9,30),log=[];let d=0,up=0,y=2;
for(let i=0;i<600;i++){d+=7+3*Math.sin(i/40);const h=+(40*Math.sin(i/90)**3+2).toFixed(1);if(h>y)up+=h-y;y=h;
  log.push([ID+i*1000+(i>=240?90000:0)+(i%7)*13,+d.toFixed(1),h,150+i%120,i%50<3?0:85+i%11,120+i%40,i,-i])}
const fahrt={id:ID,t:600,d:log.at(-1)[1],up,log};

const crc=b=>{let c=0;for(const x of b){c^=x;for(let i=0;i<8;i++)c=c&1?c>>>1^0xa001:c>>>1}return c};
const lies=b=>{const v=new DataView(b.buffer,b.byteOffset,b.byteLength),defs={},msgs=[],n=v.getUint32(4,true),endeDaten=b[0]+n;
  for(let i=b[0];i<endeDaten;){const h=b[i++];
    if(h&0x40){const global=v.getUint16(i+2,true),felder=[];if(b[i+1])throw Error('big endian');let k=b[i+4];i+=5;while(k--){felder.push([b[i],b[i+1],b[i+2]]);i+=3}defs[h&15]={global,felder}}
    else{const def=defs[h&15],m={nr:def.global,f:{}};for(const[nr,size,typ]of def.felder){const w=size===1?b[i]:size===2?v.getUint16(i,true):v.getUint32(i,true),leer=typ===0x8c?0:256**size-1;if(w!==leer)m.f[nr]=w;i+=size}msgs.push(m)}}
  return{msgs,groesse:n,von:nr=>msgs.filter(m=>m.nr===nr).map(m=>m.f)}};
const sek=ms=>Math.round(ms/1000)-631065600,RECORD=20,SESSION=18,LAP=19,EVENT=21,ACTIVITY=34;

const b=fitDatei(fahrt),x=lies(b);
pruefe('Kopf: 14 Byte, Protokoll 2.0, .FIT, Länge passt',b[0]===14&&b[1]===0x20&&String.fromCharCode(...b.subarray(8,12))==='.FIT'&&x.groesse===b.length-16,`${b.length} Byte`);
pruefe('Kopf-CRC',crc(b.subarray(0,12))===(b[12]|b[13]<<8));
pruefe('Datei-CRC',crc(b.subarray(0,-2))===(b.at(-2)|b.at(-1)<<8));
const folge=x.msgs.map(m=>m.nr).filter((n,i,a)=>n!==a[i-1]);
pruefe('Reihenfolge der Nachrichten',folge.join()==='0,49,23,21,20,21,20,21,19,18,34',folge.join());
const id=x.von(0)[0];pruefe('file_id: Aktivität, Entwicklung, Produkt und Seriennummer 1',id[0]===4&&id[1]===255&&id[2]===1&&id[3]===1&&id[4]===sek(ID));

const R=x.von(RECORD);pruefe('Ein Record je Eintrag',R.length===log.length,R.length);
const falsch=log.findIndex((p,i)=>{const f=R[i];return!(f[253]===sek(p[0])&&Math.abs(f[5]/100-p[1])<=.01&&Math.abs(f[78]/5-500-p[2])<=.2&&f[7]===p[3]&&f[4]===p[4]&&f[3]===p[5])});
pruefe('Zeit, Distanz, Höhe, Watt, Trittfrequenz, Puls Punkt für Punkt',falsch<0,falsch<0?'':'erster Fehler bei '+falsch);
pruefe('Zeiten streng steigend',R.every((f,i)=>!i||f[253]>R[i-1][253]));
const soll=i=>(log[i][1]-log[i-1][1])/((log[i][0]-log[i-1][0])/1000);
pruefe('Tempo aus den Differenzen, nicht über die Pause',R.every((f,i)=>Math.abs(f[73]/1000-soll(i===0||i===240?i+1:i))<.001),`nach der Pause ${R[240][73]/1000} m/s`);
const ev=x.von(EVENT).map(f=>[f[253],f[0],f[1]].join()),T=i=>sek(log[i][0]);
pruefe('Timer: Start, Pause (stop_all, start), Ende',ev.join(';')===[[T(0),0,0],[T(239),0,4],[T(240),0,0],[T(599),0,4]].join(';'),ev.join(';'));

const S=x.von(SESSION),Lp=x.von(LAP),s=S[0],l=Lp[0];
pruefe('session und lap: Radfahren, Indoor',S.length===1&&Lp.length===1&&s[5]===2&&s[6]===6&&l[25]===2&&l[39]===6);
const W=log.map(p=>p[3]),C=log.map(p=>p[4]).filter(Boolean),P=log.map(p=>p[5]),mittel=a=>Math.round(a.reduce((q,v)=>q+v,0)/a.length),V=R.map(f=>f[73]),gesamt=T(599)-T(0);
for(const[name,m,nr]of[['session',s,{up:22,v:124,vm:125,w:20,wm:21,c:18,cm:19,p:16,pm:17}],['lap',l,{up:21,v:110,vm:111,w:19,wm:20,c:17,cm:18,p:15,pm:16}]]){
  pruefe(name+': Zeiten und Strecke',m[254]===0&&m[2]===T(0)&&m[253]===T(599)&&m[7]===gesamt*1000&&m[8]===600000&&Math.abs(m[9]/100-fahrt.d)<=.01,`${m[7]/1000} s gesamt, ${m[8]/1000} s gefahren`);
  pruefe(name+': Kalorien, Anstieg, Tempo, Watt, Trittfrequenz, Puls',m[11]===Math.round(W.reduce((a,v)=>a+v,0)/1000)&&m[nr.up]===Math.round(up)&&m[nr.v]===Math.round(fahrt.d/600*1000)&&m[nr.vm]===Math.max(...V)
    &&m[nr.w]===mittel(W)&&m[nr.wm]===Math.max(...W)&&m[nr.c]===mittel(C)&&m[nr.cm]===Math.max(...C)&&m[nr.p]===mittel(P)&&m[nr.pm]===Math.max(...P))}
pruefe('session: eine Runde ab 0, Auslöser activity_end',s[26]===1&&s[25]===0&&s[28]===0);
const a=x.von(ACTIVITY)[0];pruefe('activity: eine Session, manuell, Ortszeit',a[1]===1&&a[2]===0&&a[0]===600000&&a[5]===a[253]-new Date(log[599][0]).getTimezoneOffset()*60);
pruefe('Keine Position',x.msgs.every(m=>m.nr!==RECORD||(m.f[0]===undefined&&m.f[1]===undefined&&Object.keys(m.f).every(k=>[253,5,78,73,7,4,3].includes(+k)))));

const ohne=lies(fitDatei({...fahrt,log:log.map(p=>[...p.slice(0,5),0])})),os=ohne.von(SESSION)[0];
pruefe('Ohne Puls: nirgends ein Pulswert',ohne.von(RECORD).every(f=>f[3]===undefined)&&os[16]===undefined&&os[17]===undefined&&ohne.von(LAP)[0][15]===undefined);
const probiere=(name,r,n)=>{try{const q=fitDatei(r),y=lies(q);pruefe(name,y.von(RECORD).length===n&&y.von(SESSION).length===1&&crc(q)===0)}catch(e){pruefe(name,false,e.message)}};
probiere('Leeres Log',{id:ID,t:0,d:0,up:0,log:[]},0);
probiere('Ein Punkt',{id:ID,t:1,d:5,up:0,log:[log[0]]},1);
const kaputt=lies(fitDatei({id:ID,t:NaN,d:-3,up:1e9,log:[[ID,0,-900,-5,300,undefined],[ID,NaN,undefined,1e9,null,999],[ID-5000,2,3,'x',80,0]]})),K=kaputt.von(RECORD),ks=kaputt.von(SESSION)[0];
pruefe('Kaputte Werte: begrenzt oder ungültig, Zeit steigt weiter',K[0][78]===0&&K[0][7]===0&&K[0][4]===254&&K[1][5]===undefined&&K[1][78]===undefined&&K[1][7]===65534&&K[1][4]===undefined&&K[1][3]===254&&K[2][7]===undefined&&K[1][253]===K[0][253]+1&&K[2][253]===K[1][253]+1&&ks[8]===undefined&&ks[9]===0&&ks[22]===65534);

const probe='/tmp/fit-probe/probe.fit';fs.mkdirSync(path.dirname(probe),{recursive:true});fs.writeFileSync(probe,b);hinweis('Probedatei:',probe);

if(process.env.FITSDK){
  const{Decoder,Stream}=await import(pathToFileURL(path.resolve(process.env.FITSDK,'src/index.js')));
  const strom=()=>Stream.fromByteArray(Array.from(b)),neu=()=>new Decoder(strom());
  pruefe('SDK: isFIT',neu().isFIT());pruefe('SDK: checkIntegrity',neu().checkIntegrity());
  const{messages:m,errors}=neu().read();pruefe('SDK: ohne Fehler gelesen',!errors.length,errors.map(e=>e.message).join('; '));
  const q=m.sessionMesgs?.[0]||{},r=m.recordMesgs||[],p=r[300]||{};
  pruefe('SDK: Radfahren, Indoor',q.sport==='cycling'&&q.subSport==='indoorCycling'&&m.lapMesgs[0].subSport==='indoorCycling',q.sport+' / '+q.subSport);
  pruefe('SDK: Records und Werte',r.length===log.length&&p.power===log[300][3]&&p.cadence===log[300][4]&&p.heartRate===log[300][5]&&Math.abs(p.distance-log[300][1])<=.01&&Math.abs(p.enhancedAltitude-log[300][2])<=.2&&p.timestamp.getTime()===Math.round(log[300][0]/1000)*1000&&p.positionLat===undefined);
  pruefe('SDK: Summen',q.totalTimerTime===600&&Math.abs(q.totalDistance-fahrt.d)<=.01&&q.totalAscent===Math.round(up)&&q.trigger==='activityEnd'&&m.activityMesgs[0].numSessions===1&&m.fileIdMesgs[0].type==='activity')
}else hinweis('Offizieller Decoder übersprungen: FITSDK=<Ordner von @garmin/fitsdk> setzen.');
ende();
