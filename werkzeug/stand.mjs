/* Schreibt stand.js: auf welchem Commit der Stand beruht. Der Leistungstest nennt das am Anfang seines Berichts.
   Als letzten Schritt vor dem Veröffentlichen aufrufen, nach dem Erhöhen der ?v=-Nummern, und die Datei mit einchecken:
     node werkzeug/stand.mjs [Name]        schreibt stand.js, Name ist sonst der Branch
     node werkzeug/stand.mjs --pruef [Commit]   nennt nur die Prüfsumme, die ein Bericht dieses Commits trägt. Ohne Commit: die der Dateien hier
   Die Prüfsumme rechnet leistung.js im Browser genauso: SHA-256 über alle Skripte der index.html in ihrer Reihenfolge, eingebettete mit ihrem Text, andere mit ihrer Adresse samt ?v= */
import{execFileSync}from'child_process';import{createHash}from'crypto';import{readFileSync,writeFileSync}from'fs';import{fileURLToPath}from'url';
const ort=fileURLToPath(new URL('..',import.meta.url)),git=(...a)=>execFileSync('git',a,{cwd:ort,encoding:'utf8',maxBuffer:1e8}),[eins,zwei]=process.argv.slice(2);
const pruef=html=>createHash('sha256').update([...html.replace(/\r\n?/g,'\n').replace(/<!--[\s\S]*?-->/g,'').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(([,a,t])=>a.match(/\bsrc="([^"]*)"/)?.[1]||t).join('\n')).digest('hex').slice(0,8);
if(eins==='--pruef')console.log(pruef(zwei?git('show',zwei+':index.html'):readFileSync(ort+'index.html','utf8')));
else{const offen=git('status','--porcelain','--untracked-files=no').split('\n').some(z=>z&&!z.endsWith('stand.js'));
 const s={commit:git('rev-parse','--short=9','HEAD').trim()+(offen?'+':''),datum:git('log','-1','--format=%cs').trim(),name:eins||git('rev-parse','--abbrev-ref','HEAD').trim(),pruef:pruef(readFileSync(ort+'index.html','utf8'))};
 writeFileSync(ort+'stand.js','/* Erzeugt von werkzeug/stand.mjs, nicht von Hand ändern. commit: darauf beruht dieser Stand, ein + heißt: mit Änderungen, die noch nicht eingecheckt waren */\nself.STAND='+JSON.stringify(s)+';\n');console.log(s)}
