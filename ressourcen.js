/* Ressourcen: gibt Speicher zurück, ohne dass sich das Bild ändert.
   1. Geometrie, die lange außer Reichweite war, verlässt die Grafikkarte, sobald mehr als „grenze“ MB dort liegen, das am längsten Ferne zuerst.
      Die Zahlen bleiben im Arbeitsspeicher, three.js lädt beim nächsten Zeichnen von selbst wieder hoch.
   Ganze Gegenden legt lager() gepackt beiseite.
   2. Bilder verlieren nach dem Hochladen ihren Canvas. fluechtig() malt bei Bedarf neu, das geht nur ohne Zufall. schone() merkt sie sich als PNG,
      das taugt nur für deckende Bilder und weiße Schrift, und holt sie nach einem Grafikverlust zurück, bevor wieder gezeichnet wird */
self.ressourcen=(()=>{
/* ================= Geometrie ================= */
let AUF=new WeakSet(); // AUF: liegt auf der Karte
const MASS=new WeakMap(),FEST=new Set(); // FEST: Indizes, die sich viele Formen teilen, sie bleiben oben
const mass=g=>{let n=MASS.get(g);if(n===undefined){const s=new Set();n=0;for(const a of[...Object.values(g.attributes),g.index])if(a&&!FEST.has(a)){const d=a.data||a;if(!s.has(d)){s.add(d);n+=d.array.byteLength}}MASS.set(g,n)}return n};
const stand={mb:0,frei:0,freiMb:0};
/* Ein Eintrag aus views {o} oder tiles {t}. auf: war seit dem letzten Mal zu sehen. nah: letzte Runde in Reichweite */
let F=null,e=null,jetzt=0;
const merke=q=>{if(!q.isMesh||q.isInstancedMesh||q.isSkinnedMesh)return;const g=q.geometry;if(g.userData.stufen)return; // Fahrer und Instanzen verwaltet leistung.js
 let r=F.get(g);if(!r)F.set(g,r={g,nah:0});if(e.nah>r.nah)r.nah=e.nah;if(e.auf)AUF.add(g)},
 nimm=o=>{if(o)o.children.length?o.traverse(merke):merke(o)};
const los=g=>{const i=g.index,fest=FEST.has(i);if(fest)g.index=null;g.dispose();if(fest)g.index=i};
const kehre=(tiles,views,runde,sprung)=>{if(!sprung&&runde%4)return;F=new Map();jetzt=runde;
 for(e of tiles){if(e.t.busy){e.auf=1;e.nah=runde}nimm(e.t);e.auf=0} // das Doppel zum Überblenden (ghost) teilt sich die Zahlen mit der Kachel und geht mit ihr
 for(e of views){nimm(e.o);e.auf=0}
 let n=0;const kalt=[],ruhe=sprung?1:8; // nach einem Sprung kommt die alte Gegend nicht gleich wieder
 for(const r of F.values())if(AUF.has(r.g)){n+=mass(r.g);if(jetzt-r.nah>=ruhe)kalt.push(r)}
 const max=api.grenze*1e6;if(n>max){kalt.sort((a,b)=>a.nah-b.nah);for(const{g}of kalt){los(g);if(g.userData.doppel)los(g.userData.doppel);AUF.delete(g);const m=mass(g);n-=m;stand.frei++;stand.freiMb+=m/1e6;if(n<=max)break}}
 stand.mb=n/1e6;F=e=null};

/* ================= Bilder ================= */
const leer=c=>{c.width=c.height=0};
/* male() liefert jedes Mal dasselbe Bild. Ein schon gemalter Canvas in t wird beim ersten Hochladen noch genommen */
const fluechtig=(t,male)=>{let c=t.image;Object.defineProperty(t.source,'data',{configurable:true,enumerable:true,get:()=>c??=male(),set:v=>{c=v}});t.onUpdate=()=>{if(c){leer(c);c=null}};return t};
const SPAR=[];let weg=false,lade=null,verluste=0;
const oeffne=b=>Promise.resolve().then(()=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})).catch(()=>new Promise((ok,no)=>{const u=URL.createObjectURL(b),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=no;i.src=u}));
const schone=t=>{let png=null,von=null,w=0,h=0,laeuft=false,oben=-1; // oben: seit welchem Grafikverlust die Karte das Bild hat
 t.onUpdate=()=>{const c=t.image;if(weg||!c?.width)return;oben=verluste;if(von===c)return leer(c);if(laeuft)return;laeuft=true;const W=c.width,H=c.height;
  c.toBlob(b=>{laeuft=false;if(!b||oben!==verluste||t.image!==c)return;png=b;von=c;w=W;h=H;leer(c)})}; // bis das PNG fertig ist und solange die Karte das Bild nicht hat, bleibt der Canvas
 /* dispose() statt nur needsUpdate: Wurde das leere Canvas doch schon hochgeladen, legt three.js den Speicher der Textur sonst nicht neu an */
 SPAR.push(async()=>{const c=von;if(!c||t.image!==c||c.width)return;const b=await oeffne(png);if(c.width)return;c.width=w;c.height=h;c.getContext('2d').drawImage(b,0,0);b.close?.();t.dispose();t.needsUpdate=true});return t};

/* ================= Einlagern ================= */
/* lager(Formen): was eine weit entfernte Gegend an gebauten Formen im Arbeitsspeicher hält, gepackt beiseitelegen und beim Zurückkommen wieder auspacken.
   ein() und aus() dürfen jederzeit kommen, das Letzte gilt. da() sagt, ob gezeichnet werden darf: solange eingelagert ist, müssen die Netze unsichtbar bleiben, denn ihre Felder sind leer.
   Ohne CompressionStream geschieht nichts. */
const fluss=async(d,S)=>new Response(new Blob([d]).stream().pipeThrough(new S('gzip')));
const lager=formen=>{const F=[];let soll=false,ist=false,laeuft=null,da=true;
 const felder=()=>{const s=new Set();for(const g of formen())for(const a of[...Object.values(g.attributes),g.index])if(a)s.add(a.data||a);return[...s]};
 /* in Paketen von etwa 4 MB: einzeln gepackt dauerten tausend kleine Felder viel zu lange */
 const packen=async()=>{const B=[];let P=null;for(const a of felder()){const n=a.array.byteLength;if(n<4e3)continue;if(!P||P.n>4e6)B.push(P={n:0,l:[]});P.l.push([a,a.array.constructor,P.n,a.array.length]);P.n+=n+3&~3}
  for(const P of B){if(!soll)return;const z=new Uint8Array(P.n);for(const[a,,o]of P.l){const A=a.array;z.set(new Uint8Array(A.buffer,A.byteOffset,A.byteLength),o)}P.b=await(await fluss(z,CompressionStream)).blob()}if(!soll)return; // bis hierher ist alles noch benutzbar
  da=false;for(const g of formen())los(g);for(const P of B){for(const q of P.l)q[0].array=new q[1](0);F.push(P)}ist=true};
 const auspacken=async()=>{for(const P of F.splice(0)){const z=await(await fluss(P.b,DecompressionStream)).arrayBuffer();for(const[a,K,o,n]of P.l)a.array=new K(z.slice(o,o+n*K.BYTES_PER_ELEMENT))}ist=false;da=true};
 const lauf=()=>laeuft??=(async()=>{try{while(soll!==ist){if(soll)await packen();else await auspacken()}}catch(e){console.warn('Lager:',e.message);soll=ist}finally{laeuft=null}})();
 const geht=!!self.CompressionStream&&!!self.DecompressionStream;
 return{ein(){if(geht&&!soll){soll=true;lauf()}},aus(){if(soll){soll=false;return lauf()}},da:()=>da}};

const g_=self.leistung?.geraet||{},api={lager,grenze:g_.handy?32:g_.tablet?64:160, // grenze: MB Geometrie aus tiles und views, die auf der Karte bleiben dürfen
 stand,kehre,fest:(...a)=>a.forEach(x=>FEST.add(x)),fluechtig,schone,
 verloren(){weg=true;verluste++;AUF=new WeakSet();lade=Promise.allSettled(SPAR.map(f=>f())).then(r=>{const q=r.find(x=>x.status==='rejected');if(q)throw q.reason});lade.catch(()=>{})},holen:()=>lade,zurueck(){weg=false}};
return api})();
