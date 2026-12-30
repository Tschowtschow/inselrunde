/* Ressourcen: gibt Speicher zurück, ohne dass sich das Bild ändert.
   1. Geometrie, die lange außer Reichweite war, verlässt die Grafikkarte, sobald mehr als „grenze“ MB dort liegen, das am längsten Ferne zuerst.
      Die Zahlen bleiben im Arbeitsspeicher, three.js lädt beim nächsten Zeichnen von selbst wieder hoch. */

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

const g_=self.leistung?.geraet||{},api={grenze:g_.handy?32:g_.tablet?64:160, // grenze: MB Geometrie aus tiles und views, die auf der Karte bleiben dürfen
 stand,kehre,fest:(...a)=>a.forEach(x=>FEST.add(x)),
 verloren(){AUF=new WeakSet()}};
return api})();
