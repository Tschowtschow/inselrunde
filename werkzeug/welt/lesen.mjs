/* Liest Gelände und Straßen des Nordlands aus index.html und die weite Welt aus welt.js, ohne Browser */
import fs from 'fs';import{createRequire}from'module';import path from 'path';
export const welt=async(ganz=false)=>{ // ganz: auch die berechneten Straßen und alle Strecken, für runden.mjs
 const T=createRequire(path.resolve('x.js'))('three'),s=fs.readFileSync('index.html','utf8'),grab=(a,b)=>{const i=s.indexOf(a);if(i<0)throw Error('nicht gefunden: '+a);return s.slice(i,s.indexOf(b,i))};
 globalThis.self=globalThis;for(const f of['beruehmt-daten.js','beruehmt.js'])(0,eval)(fs.readFileSync(f,'utf8'));(0,eval)(fs.readFileSync('welt.js','utf8'));if(ganz)(0,eval)(fs.readFileSync('welt-strassen.js','utf8'));
 const src='const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,EXT=2700;'+grab('const smooth=','\n')+grab('const hash=(x,z)','const paint=')+grab('const PTS=',ganz?'/* Das berechnete Gelände':'/* Landschaften. at')+grab('const V3=T.Vector3',ganz?'/* ================= Freie Fahrt':'/* Abbiegebogen')+grab('const mask=','const LOT=')+';return{hash,noise,fbm,wild,inland,roads,byId,TOWNS,TOURS,V3,joints'+(ganz?',LANDS,tour':'')+'}';
 const L=new Function('T',src)(T);return{L,wild:L.wild,WELT,V3:L.V3}};
