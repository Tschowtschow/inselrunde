/* Fahrt als Garmin-FIT-Datei (Activity, Indoor-Radfahren). index.html ruft self.fitDatei(r) auf und bekommt ein Uint8Array.
   r: {id: Start in ms, t: Fahrzeit in s, d: Meter, up: Höhenmeter, log: [[zeitMs, meter, höhe, watt, trittfrequenz, puls (0 = keiner), …], …]}, Pausen sind Lücken in den Zeiten.
   Ort, Name und Gewicht kommen nicht in die Datei. Feldnummern und Skalen stehen so im Garmin-FIT-SDK (Profil 21.225). */
self.fitDatei=(()=>{
const E=0,U8=2,U16=0x84,U32=0x86,Z32=0x8c,SIZE={[E]:1,[U8]:1,[U16]:2,[U32]:4,[Z32]:4},EPOCHE=631065600, // FIT zählt Sekunden seit dem 31.12.1989
  PAUSE=3000,HER=255,CYCLING=2,INDOOR=6,START=0,STOP=1,STOPALL=4;
/* je Nachricht: [globale Nummer, Felder [Nummer, Typ, Skala, Versatz]] */
const zeit=[253,U32],kopf=[[254,U16],zeit,[0,E],[1,E],[2,U32],[7,U32,1000],[8,U32,1000],[9,U32,100],[11,U16]],
  MSG={fileId:[0,[[0,E],[1,U16],[2,U16],[3,Z32],[4,U32]]],creator:[49,[[0,U16]]],geraet:[23,[zeit,[0,U8],[2,U16],[4,U16],[3,Z32]]],
    event:[21,[zeit,[0,E],[1,E]]],
    record:[20,[zeit,[5,U32,100],[78,U32,5,500],[73,U32,1000],[7,U16],[4,U8],[3,U8]]],
    // Rest: ascent, avg/max speed, avg/max power, avg/max cadence, avg/max Puls, sport, sub_sport, trigger …
    lap:[19,[...kopf,[21,U16],[110,U32,1000],[111,U32,1000],[19,U16],[20,U16],[17,U8],[18,U8],[15,U8],[16,U8],[25,E],[39,E],[24,E]]],
    session:[18,[...kopf,[22,U16],[124,U32,1000],[125,U32,1000],[20,U16],[21,U16],[18,U8],[19,U8],[16,U8],[17,U8],[5,E],[6,E],[28,E],[25,U16],[26,U16]]],
    activity:[34,[zeit,[0,U32,1000],[1,U16],[2,E],[3,E],[4,E],[5,U32]]]};
const CRC=[0,0xcc01,0xd801,0x1400,0xf001,0x3c00,0x2800,0xe401,0xa001,0x6c00,0x7800,0xb401,0x5000,0x9c01,0x8801,0x4400],
  crc=b=>b.reduce((c,x)=>{for(const n of[x&15,x>>4])c=(c>>4)^CRC[c&15]^CRC[n];return c},0);
const num=v=>typeof v==='number'&&Number.isFinite(v),le=(v,n)=>Array.from({length:n},(_,i)=>Math.floor(v/256**i)%256);

return r=>{
  const out=[],lokal={};
  const schreib=(name,werte)=>{const[global,felder]=MSG[name];let l=lokal[name];
    if(l===undefined){l=lokal[name]=Object.keys(lokal).length;out.push(0x40|l,0,0,...le(global,2),felder.length);for(const[n,typ]of felder)out.push(n,SIZE[typ],typ)}
    out.push(l);felder.forEach(([,typ,skala=1,versatz=0],i)=>{const size=SIZE[typ],frei=256**size-1,z=typ===Z32,v=werte[i]; // fehlt der Wert oder ist er kaputt, steht „ungültig“ da
      out.push(...le(num(v)?Math.min(frei-(z?0:1),Math.max(z?1:0,Math.round((v+versatz)*skala))):z?0:frei,size))})};

  const L=(Array.isArray(r.log)?r.log:[]).map(p=>p||[]);
  // ganze Sekunden, streng steigend, auch wenn die Uhr springt
  let vor=-1;const sek=ms=>vor=Math.max(vor+1,num(ms)?Math.round(ms/1000)-EPOCHE:0),
    T=L.map((p,i)=>sek(!i&&!num(p[0])?r.id:p[0])),anfang=T.length?T[0]:sek(r.id),ende=T.length?T.at(-1):anfang;
  // Tempo aus Meter- und Zeitdifferenz, nie über eine Pause hinweg. Zwischen zwei Einträgen liegt rund eine gefahrene Sekunde, auch wenn die Uhr ruckelt: unter einer halben rechnet sie nie; der erste Punkt eines Abschnitts übernimmt das des zweiten
  const pause=i=>L[i][0]-L[i-1][0]>PAUSE,V=L.map((p,i)=>{if(!i||pause(i))return;const q=L[i-1],s=Math.max(.5,(p[0]-q[0])/1000),v=(p[1]-q[1])/s;return num(v)?Math.max(0,v):undefined});
  V.forEach((v,i)=>{if(!i||pause(i))V[i]=i+1<L.length&&!pause(i+1)?V[i+1]:0});

  const watt=L.map(p=>p[3]).filter(num),tritt=L.map(p=>p[4]).filter(num),puls=L.map(p=>p[5]).filter(v=>num(v)&&v>0),tempo=V.filter(num),
    schnitt=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:undefined,max=a=>a.length?a.reduce((m,v)=>Math.max(m,v)):undefined,
    dauer=num(r.t)?r.t:undefined,gesamt=Math.max(ende-anfang,dauer||0),
    summe=[0,ende,0,STOP,anfang,gesamt,dauer,r.d,watt.reduce((a,v)=>a+v,0)/1000], // Kalorien wie in der TCX-Datei
    werte=[r.up,dauer>0?r.d/dauer:undefined,max(tempo),schnitt(watt),max(watt),
      schnitt(tritt.filter(v=>v>0)),max(tritt),schnitt(puls),max(puls)].map((v,i)=>i>4&&num(v)?Math.min(254,v):v); // Trittfrequenz ohne Rollphasen

  schreib('fileId',[4,HER,1,1,anfang]);schreib('creator',[100]);schreib('geraet',[anfang,0,HER,1,1]);
  schreib('event',[anfang,0,START]);
  L.forEach((p,i)=>{if(i&&pause(i)){schreib('event',[T[i-1],0,STOPALL]);schreib('event',[T[i],0,START])}
    schreib('record',[T[i],p[1],p[2],V[i],p[3],num(p[4])?Math.min(254,p[4]):undefined,p[5]>0?Math.min(254,p[5]):undefined])});
  schreib('event',[ende,0,STOPALL]);
  summe[2]=9;schreib('lap',[...summe,...werte,CYCLING,INDOOR,7]); // event lap, Auslöser session_end
  summe[2]=8;schreib('session',[...summe,...werte,CYCLING,INDOOR,0,0,1]); // event session, Auslöser activity_end, eine Runde ab 0
  schreib('activity',[ende,dauer,1,0,26,STOP,ende-new Date((ende+EPOCHE)*1000).getTimezoneOffset()*60]);

  const h=[14,0x20,...le(21225,2),...le(out.length,4),46,70,73,84]; // „.FIT“
  h.push(...le(crc(h),2));
  const datei=new Uint8Array(h.length+out.length+2);datei.set(h);datei.set(out,14);datei.set(le(crc(datei.subarray(0,-2)),2),datei.length-2);
  return datei}})();
