/* Kampagne der Karriere: Missionen in Kapiteln, mit Dialogszenen davor und danach und Funk während der Fahrt.

   Eine Mission steht in CHAPTERS als Datensatz. typ bestimmt den Ablauf:
     fahrt    ankommen, ohne Vorgabe
     zeit     das Ziel in einer Zeit erreichen. f: Anteil der FTP, aus dem die Zeit gerechnet wird
     mit gegen: gegen die Uhr dieses Rivalen, der vorsprung Sekunden vor dir gestartet ist
     training Vorgaben eines Workouts treffen. steps wie bei PLANS in index.html
     liga     das nächste Ligarennen, goal: mindestens dieser Platz
     duell    gegen einen Rivalen, von from über len Meter. f: Anteil seiner Leistung, sonst .95
     folgen   an der Seite von wen bleiben, der gleichmäßig mit f mal deiner FTP fährt. Mehr als 40 m Rückstand sind höchstens rest Sekunden erlaubt
     jagd     wen einholen, der mit f mal deiner FTP fährt und vorsprung Sekunden früher losgefahren ist, bevor die Strecke zu Ende ist
     locker   höchstens f mal deine FTP treten, darüber sind insgesamt rest Sekunden erlaubt
     etappe   Etappe nr des Etappenrennens race. gegen: am Ende in der Gesamtwertung vor diesem Rivalen liegen, sonst reicht ankommen
   on: Strecke aus TOURS, laps: Runden, bis: Passhöhe oder km: Kilometer, bei denen die Mission endet. radio: [Anteil des Wegs, wer, Text].
   Gewertet wird nur mit Trainer. Wie schwer alles ist, steht an einer Stelle: TUNE. */
self.kampagne=api=>{
const{ride,live,konto,CAST,el,dec,coin,clock,say,sound,state,keep,tour,liga}=api;
/* ================= Schwierigkeit =================
   Jede Vorgabe und jeder Gegner der Kampagne wird mit ease(m) malgenommen. stufen: Auswahl im Fenster, typ: Feinabstimmung je Art der Mission,
   fehl: so viel leichter je Fehlversuch, höchstens max-mal */
const TUNE={stufen:[['Leichter',.92],['Normal',1],['Härter',1.06]],typ:{zeit:1,training:1,liga:1,duell:1,folgen:1,jagd:1,locker:1,etappe:1},fehl:.03,max:5};
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/* ================= Figuren ================= */
const WHO={
 marga:{name:'Marga',rolle:'Teamchefin',skin:'#d9a27c',hair:'#b9b4ab',top:'#1c8c96',line:'#fff6e6',cut:'dutt',brille:1,back:'#f0c987'},
 piet:{name:'Piet',rolle:'Mechaniker',skin:'#e6b792',hair:'#a8522a',top:'#3b5a6b',line:'#f7c62f',cut:'kurz',bart:1,kappe:'#d8402b',back:'#bcd6c6'},
 du:{name:'',rolle:'',back:'#ffd24a'}};
const CUT={nadia:'zopf',henrike:'bob',suki:'dutt'};
for(const c of CAST){const h=n=>'#'+n.toString(16).padStart(6,'0');WHO[c.id]={name:c.name,rolle:c.typ,skin:c.look[2],hair:c.look[3],top:h(c.look[0]),line:h(c.look[1]),cut:CUT[c.id]||'kurz',bart:c.look[4].beard==='bart',back:{rocco:'#e9b0a0',alwin:'#d8c7a4',jonte:'#c9dfa8'}[c.id]||'#c4d3e6'}}
const me=()=>{const f=api.fit();return{...WHO.du,name:api.name(),skin:f.cSkin,hair:f.cHair,top:f.cJersey,line:f.cAccent,cut:f.figur==='frau'?({kurz:'kurz',bob:'bob',dutt:'dutt'}[f.hair]||'zopf'):'kurz',bart:f.beard==='bart'}};
const who=id=>id==='du'?me():WHO[id];
/* Porträt als kleine Zeichnung */
const face=(id,size)=>{const p=who(id),dark='#2a211d',e=el('span',{className:'portrait'});e.style.width=e.style.height=size+'px';
 const back={zopf:`<path d="M66 34q20 4 15 40q-4 8-9 1q3-22-9-30z" fill="${p.hair}"/>`,dutt:`<circle cx="50" cy="13" r="9" fill="${p.hair}"/>`,bob:`<path d="M27 40q0-26 23-26t23 26v20q-6 6-12 2H39q-6 4-12-2z" fill="${p.hair}"/>`}[p.cut]||'';
 e.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${p.back}"/><circle cx="78" cy="24" r="34" fill="#fff" opacity=".22"/>${back}<path d="M12 104q2-28 26-31h24q24 3 26 31z" fill="${p.top}"/><path d="M37 73q13 15 26 0l3 3q-16 19-32 0z" fill="${p.line}"/><path d="M42 58h16v17q-8 8-16 0z" fill="${p.skin}"/><path d="M42 64q8 7 16 0v5q-8 7-16 0z" fill="#000" opacity=".14"/><ellipse cx="30.500" cy="46" rx="3.500" ry="5" fill="${p.skin}"/><ellipse cx="69.500" cy="46" rx="3.500" ry="5" fill="${p.skin}"/><path d="M31 40q0-21 19-21t19 21q0 28-19 28t-19-28z" fill="${p.skin}"/>`
 +(p.bart?`<path d="M31 45q3 7 9 7q10-4 20 0q6 0 9-7q0 25-19 25t-19-25z" fill="${p.hair}"/>`:'')
 +`<path d="M29 41q-2-26 21-26t21 26q-5-12-13-13q-12 5-22 1q-5 3-7 12z" fill="${p.hair}"/>`+(p.kappe?`<path d="M29 33q0-19 21-19t21 19q-21-8-42 0z" fill="${p.kappe}"/><path d="M29 33q21-9 45 2q-22-3-45-2z" fill="${p.kappe}" stroke="#0003"/>`:'')
 +`<circle cx="42" cy="44" r="2.300" fill="${dark}"/><circle cx="58" cy="44" r="2.300" fill="${dark}"/><path d="M37.500 39q4-3 8-1M54.500 38q4-2 8 1" fill="none" stroke="${dark}" stroke-width="1.800" stroke-linecap="round"/><path d="M50 46l-2 6h4" fill="none" stroke="#0004" stroke-width="1.500"/><path d="M43 57q7 6 14 0" fill="${p.bart?'#fff6e6':'none'}" stroke="${dark}" stroke-width="1.800" stroke-linecap="round"/>`
 +(p.brille?`<g fill="#fff3" stroke="${dark}" stroke-width="1.700"><circle cx="42" cy="44.500" r="6"/><circle cx="58" cy="44.500" r="6"/><path d="M48 44h4"/></g>`:'')+'</svg>';return e};

/* ================= Kapitel ================= */
const CHAPTERS=[{id:'hafen',name:'Der Neue in der Hafenstadt',info:'Ein geliehenes Rad, ein altes Café und ein Sprinter, der dich nicht ernst nimmt.',missions:[
 {id:'leihrad',name:'Das Leihrad',typ:'fahrt',on:'stadt',laps:2,ziel:'Fahre zwei Runden durch die Hafenstadt.',
  vor:[['marga','Du bist also {name}. Ich bin Marga. Mir gehören das Café Möwe und die kleinste Rennmannschaft der Insel.'],['du','Wie klein ist die denn?'],['marga','Seit eben hat sie ein Mitglied. Vorausgesetzt, du fällst mir nicht vom Rad.'],['piet','Piet, Werkstatt. Das Rad ist geliehen, also keine Kratzer. Fahr zwei Runden durch die Stadt, dann sehen wir weiter.']],
  radio:[[.04,'marga','Hörst du mich? Gut. Ich bin ab jetzt in deinem Ohr. Roll erst mal locker.'],[.25,'piet','Klingt sauber. Also das Rad. Bei dir höre ich es schnaufen.'],[.45,'marga','Fahr dicht hinter anderen her, dann sparst du fast ein Drittel Luftwiderstand.'],[.7,'jonte','Hey, neues Gesicht! Ich bin Jonte. Wir sehen uns bestimmt noch.'],[.9,'marga','Letzte Kurve. Komm rein, der Kaffee ist fertig.']],
  gut:[['piet','Kein Kratzer. Ich bin beeindruckt.'],['marga','Runder Tritt, ruhiger Kopf. Damit kann ich arbeiten. Willkommen im Team Möwe!']]},
 {id:'espresso',name:'Espresso-Express',typ:'zeit',f:.74,on:'altstadt',laps:1,ziel:'Bring die Bohnen durch die Altstadt und zurück, bevor die Zeit abläuft.',
  vor:[['marga','Notfall! Die Winzer oben in den Reben haben keinen Kaffee mehr.'],['du','Und das ist ein Notfall?'],['marga','Du kennst die Winzer nicht. Piet hat dir zwei Kilo Bohnen in die Tasche gepackt. Durch die Altstadt, hoch in die Reben und zurück.'],['piet','Zügig, aber ohne Hektik. Wer am Anfang rast, steht am Ende.']],
  radio:[[.05,'marga','Die Uhr läuft. Teil dir die Kraft ein.'],[.35,'piet','Kopfsteinpflaster! Bleib locker im Lenker.'],[.6,'marga','Die Winzer winken schon. Bohnen abgeworfen, weiter!'],[.85,'marga','Endspurt. Ich sehe dich gleich an der Ecke.']],
  gut:[['marga','Die Winzer haben eben angerufen. Sie haben geweint vor Glück.'],['piet','Und eine Kiste Trauben geschickt. Davon steht nichts im Mietvertrag fürs Rad, aber ich will nicht so sein.']],
  schlecht:[['marga','Die Winzer mussten Tee trinken. Tee! Das versuchen wir noch mal.']]},
 {id:'werkbank',name:'Piets Werkbank',typ:'training',on:'kap',steps:[[240,.5,.7],[60,1.05,1.05],[60,.55,.55],[60,1.05,1.05],[60,.55,.55],[60,1.05,1.05],[60,.55,.55],[60,1.1,1.1],[180,.55,.45]],quote:60,ziel:'Triff im Training mindestens 60 Prozent der Zeit die vorgegebene Leistung.',
  vor:[['piet','Rad einstellen kann jeder. Heute stelle ich dich ein.'],['du','Muss ich mir Sorgen machen?'],['piet','Viermal eine Minute hart, dazwischen locker. Der Trainer gibt dir die Wattzahl vor, du trittst einfach gleichmäßig weiter.'],['marga','Und trink was!']],
  radio:[[.03,'piet','Erst warm werden. Die Kraft kommt von allein.'],[.31,'piet','Erste Minute! Nicht reißen, drücken.'],[.45,'marga','Schön. Und jetzt atmen.'],[.72,'piet','Einer noch, dann hast du es.'],[.85,'piet','Fertig. Ausrollen, Beine lockern.']],
  gut:[['piet','Sitzt, passt und hat Luft. Das meine ich ernst: Du hast noch Luft.'],['marga','Gut so. Denn ab morgen läuft die Uhr. Alwin hat nach dir gefragt.']],
  schlecht:[['piet','Zu früh aufgehört oder zu weit daneben. Nicht schlimm, eine Schraube zieht man auch zweimal nach.']]},
 {id:'kapuhr',name:'Die Uhr am Kap',typ:'zeit',f:.88,on:'kap',laps:1,ziel:'Unterbiete die Bestzeit, die Alwin am Kap hält.',
  vor:[['alwin','Du bist Margas neuer Schützling? Ich halte die Bestzeit am Kap. Seit elf Jahren.'],['du','Dann wird es ja Zeit.'],['alwin','Hihi. Frech. Bitte, die Straße ist frei.'],['marga','Alleine gegen die Uhr, kein Hinterrad hilft. Such dir ein Tempo, das gerade noch geht, und halte es.']],
  radio:[[.05,'marga','Nicht überziehen! Die ersten zwei Minuten fühlen sich immer zu leicht an.'],[.35,'alwin','An dieser Stelle hatte ich damals Rückenwind. Sag das niemandem.'],[.6,'marga','Jetzt wird es ehrlich. Gleichmäßig weiter.'],[.85,'marga','Alles raus, was noch da ist!']],
  gut:[['alwin','Elf Jahre. Na gut. Dann muss ich wohl wieder trainieren.'],['marga','Er lächelt! Das habe ich seit elf Jahren nicht gesehen.'],['alwin','Ein Rat noch: Am Waldpass zeigt sich, wer wirklich fahren kann.']],
  schlecht:[['alwin','Knapp daneben ist auch vorbei. Komm ruhig wieder, ich bin jeden Tag hier.']]},
 {id:'waldpass',name:'Angriff am Waldpass',typ:'zeit',f:.86,on:'wald',bis:'Waldpass',ziel:'Erreiche die Höhe des Waldpasses, bevor die Zeit abläuft.',
  vor:[['marga','Dein erster richtiger Berg. Bis zum Schild oben zählt die Zeit, danach darfst du rollen.'],['suki','Oh, ein Neuer! Ich fahre auch hoch. Letzter zahlt das Eis!'],['du','Wer war das denn?'],['marga','Suki. Startet immer wie eine Rakete. Fahr dein eigenes Tempo, sonst bezahlst du mehr als nur das Eis.']],
  radio:[[.05,'marga','Bis zum Fuß des Bergs ruhig bleiben.'],[.4,'suki','Huhu! Von hier vorn sieht das alles ganz leicht aus!'],[.6,'marga','Jetzt geht es richtig hoch. Leichter Gang, runder Tritt.'],[.8,'marga','Suki wird langsamer. Ich habe es dir gesagt.'],[.93,'marga','Da oben ist das Schild. Aufstehen, durchziehen!']],
  gut:[['suki','Puh. Pfff. Du bist ja ... immer noch da. Welche Sorte willst du?'],['marga','Oben, in der Zeit und noch ein Lächeln übrig. Ich melde dich an.'],['du','Wofür?'],['marga','Für die Bronzeliga.']],
  schlecht:[['marga','Der Berg läuft nicht weg. Fang unten ruhiger an, dann reicht es oben.']]},
 {id:'startnummer',name:'Die erste Startnummer',typ:'liga',goal:6,ziel:'Fahre dein Ligarennen und werde mindestens Sechster von zehn.',
  vor:[['marga','Zehn Fahrer, ein Start, ein Ziel. In der Liga gibt es vier Rennen, danach steigen die ersten drei auf.'],['rocco','Marga! Sammelst du jetzt Touristen ein?'],['marga','Rocco. Schnellster Sprinter der Hafenstadt. Sagt Rocco.'],['rocco','Leihrad, was? Süß. Bleib hinter mir, da siehst du wenigstens was.']],
  radio:[[.03,'marga','Such dir gleich ein Hinterrad und spare Kraft.'],[.3,'piet','Rechts im Bild siehst du, wer vor dir ist und wie viel dir fehlt.'],[.55,'marga','Halbzeit. Wer jetzt noch redet, fährt nicht schnell genug.'],[.85,'marga','Letzter Kilometer in Sicht. Hol dir jeden Platz!']],
  gut:[['piet','Du bist angekommen und das Rad auch. Der Verleih ist damit beendet.'],['du','Muss ich es zurückgeben?'],['piet','Nein. Es ist deins.'],['rocco','Glück gehabt. Auf der Promenade, nur wir zwei. Dann reden wir weiter.']],
  schlecht:[['marga','Lehrgeld. Zahlt jeder. Das Rennen steht in der Tabelle, und das nächste kommt bestimmt.']]},
 {id:'rocco',name:'Rocco an der Promenade',typ:'duell',boss:1,gegen:'rocco',on:'wein',from:600,len:3000,ziel:'Schlage Rocco auf drei Kilometern.',
  vor:[['rocco','Drei Kilometer. Wer verliert, putzt dem anderen einen Monat lang die Kette.'],['marga','Hör zu: Auf den letzten 200 Metern ist er kaum zu schlagen. Also darf er dort nicht mehr neben dir sein.'],['piet','Mach das Rennen vorher schwer. Vorn fahren, Druck machen, nicht umdrehen.'],['du','Und wenn er trotzdem dranbleibt?'],['marga','Dann such sein Hinterrad und geh auf den letzten Metern vorbei. So macht er es auch.']],
  radio:[[.03,'rocco','Schönes Trikot. Das kannst du nachher zum Kettenputzen nehmen.'],[.5,'marga','Er atmet schwer. Jetzt Druck machen!'],[.72,'piet','Gleich kommt sein Sprint. Lass keine Lücke!']],
  gut:[['rocco','Das ... zählt nicht. Ich hatte ... Doch. Es zählt.'],['rocco','Hier, meine Rennreifen. Auf denen hat mich noch keiner geschlagen. Bis eben.'],['marga','Die halbe Stadt steht auf der Promenade, {name}. Vor ein paar Tagen kannte dich hier niemand.'],['nadia','Nicht schlecht für das Flachland. Wenn du Mut hast: Ich warte oben in den Bergen.'],['marga','Nadia. Die beste Bergfahrerin der Insel. Pack warme Sachen ein. Wir fahren hoch.']],
  schlecht:[['rocco','Tja. Die Bürste liegt in der Werkstatt.'],['marga','Du warst näher dran, als er zugibt. Mach es ihm früher schwer.']]}],
  preis:{id:'tyre:rennen',text:'Roccos Rennreifen'}},
{id:'berge',name:'Der Ruf der Berge',info:'Dünne Luft, steile Straßen und Nadia, die hier oben jeden Stein kennt.',missions:[
 {id:'almweg',name:'Käse gegen Kaffee',typ:'zeit',f:.8,on:'alm',bis:'Hochalm',ziel:'Bring den Kaffee zur Hochalm, bevor die Zeit abläuft.',
  vor:[['marga','Da oben auf der Hochalm steht Nadias Hütte. Sie hat uns ein Zimmer angeboten.'],['du','Einfach so?'],['marga','Gegen Kaffee. In den Bergen bezahlt man mit Dingen, die man hochtragen muss.'],['piet','Ich komme mit dem Lieferwagen nach. Du nimmst die Straße. Und nimm dir unten Zeit, es geht lange bergauf.']],
  radio:[[.05,'marga','Schau nicht auf den Gipfel. Schau auf die nächste Kurve.'],[.4,'piet','Der Lieferwagen kocht. Ich warte kurz. Du kochst hoffentlich nicht.'],[.7,'nadia','Ich sehe dich schon von der Terrasse. Du schaukelst.'],[.92,'nadia','Noch zwei Kehren, dann riechst du den Käse.']],
  gut:[['nadia','Pünktlich. Der Kaffee ist sogar noch warm.'],['nadia','Dein Tritt ist ordentlich, aber du kämpfst gegen den Berg. Morgen zeige ich dir, wie man mit ihm fährt.']],
  schlecht:[['nadia','Der Kaffee ist kalt. Der Käse zum Glück auch, der muss das.'],['marga','Fahr unten gleichmäßiger, dann hast du oben noch etwas übrig.']]},
 {id:'hinterrad',name:'An Nadias Hinterrad',typ:'folgen',wen:'nadia',f:.78,rest:60,on:'hirsch',laps:1,ziel:'Bleib auf der Hirschrunde bei Nadia. Mehr als 40 Meter Rückstand darfst du insgesamt höchstens eine Minute haben.',
  vor:[['nadia','Lektion eins: Klappe halten und hinterherfahren.'],['du','Und Lektion zwei?'],['nadia','Siehst du, das war schon falsch.'],['marga','Sie fährt heute gemütlich. Für ihre Verhältnisse. Bleib an ihrem Hinterrad, dann nimmt sie dir den Wind weg.']],
  radio:[[.04,'nadia','Bleib dicht dran. Eine Radlänge reicht.'],[.25,'nadia','Hier geht es hoch. Schalte, bevor es schwer wird, nicht danach.'],[.42,'nadia','Leise! Links im Wald stehen oft Hirsche.'],[.56,'nadia','Oben. Jetzt nicht aufhören zu treten, sonst bin ich weg.'],[.85,'nadia','Gar nicht übel. Du hast seit zehn Minuten nichts gefragt.']],
  gut:[['nadia','Du kannst zuhören. Das können hier unten die wenigsten.'],['du','Wir stehen auf einem Berg.'],['nadia','Sage ich ja. Hier unten.']],
  schlecht:[['nadia','Irgendwann habe ich mich umgedreht, und da war nur noch Wald.'],['marga','Lass die Lücke gar nicht erst aufgehen. Zufahren kostet mehr als dranbleiben.']]},
 {id:'bergschule',name:'Die Schule der langen Berge',typ:'training',on:'nord',steps:[[240,.5,.72],[240,.95,.95],[120,.55,.55],[240,.95,.95],[120,.55,.55],[240,.98,.98],[180,.55,.45]],quote:60,ziel:'Triff in drei langen Bergintervallen mindestens 60 Prozent der Zeit die vorgegebene Leistung.',
  vor:[['piet','Der Lieferwagen ist da, die Werkbank auch. Und Nadia hat einen Plan geschrieben.'],['nadia','Dreimal vier Minuten. So lange dauert hier jeder ordentliche Hügel.'],['du','Und ein unordentlicher?'],['nadia','Länger.'],['marga','Du hast ein Rennen vor dir. Drei Tage, drei Etappen. Dafür brauchst du genau das.']],
  radio:[[.03,'piet','Warmfahren. Ich zähle für dich mit.'],[.18,'nadia','Erster Berg. Er ist vier Minuten lang. Mach ihn in Gedanken kürzer.'],[.44,'nadia','Zweiter Berg. Atme durch den Bauch.'],[.7,'nadia','Letzter. Der zählt, weil du ihn nicht mehr willst.'],[.9,'piet','Feierabend! Es gibt Käse. Es gibt hier immer Käse.']],
  gut:[['nadia','Drei Berge, und keiner hat dich abgeworfen.'],['piet','Ich habe deine Kette geölt. Sie hat sich bedankt.']],
  schlecht:[['nadia','Die Berge sind morgen auch noch da. Fang den ersten etwas ruhiger an.']]},
 {id:'bergsee',name:'Eine Tasche für den Bergsee',typ:'zeit',f:.86,on:'see',laps:1,ziel:'Fahre die Bergsee-Runde und bring die Tasche zurück, bevor die Zeit abläuft.',
  vor:[['jonte','{name}! Gut, dass ich dich treffe. Ich habe am Bergsee meine Tasche vergessen.'],['du','Was ist denn drin?'],['jonte','Meine Startnummer. Das Drei-Tage-Rennen schließt gleich die Anmeldung.'],['nadia','Zum Seeblick hoch, Tasche greifen, runter und zurück. Ich stoppe die Zeit. Aus Neugier.']],
  radio:[[.05,'jonte','Blaue Tasche! Neben der Bank. Oder unter der Bank.'],[.3,'marga','Gleichmäßig hoch. Die Abfahrt schenkt dir Zeit, der Anstieg nimmt sie dir.'],[.49,'jonte','Hast du sie? Du hast sie! Es sind auch Brote drin, nimm dir eins.'],[.8,'nadia','Du liegst besser, als ich gedacht hätte. Bilde dir nichts darauf ein.']],
  gut:[['jonte','Gerettet! Ich stehe auf der Liste. Und du übrigens auch, Marga hat unterschrieben.'],['du','Marga hat was?'],['marga','Du hättest ja doch Ja gesagt.']],
  schlecht:[['jonte','Zu spät, aber sie machen für mich noch einmal auf. Probierst du es noch mal?']]},
 {id:'generalprobe',name:'Generalprobe',typ:'liga',goal:5,ziel:'Fahre dein nächstes Ligarennen und werde mindestens Fünfter von zehn.',
  vor:[['marga','Vor dem großen Rennen brauchst du ein kleines. Heute ist Liga.'],['alwin','Ich schaue zu. In meinem Alter ist das die schönste Art, Rennen zu fahren.'],['marga','Fahr aufmerksam. Schau, wer angreift, und lass dich nicht zu früh locken.']],
  radio:[[.04,'marga','Ruhig bleiben. Am Start sind immer alle Weltmeister.'],[.35,'alwin','Der da vorn wackelt mit den Schultern. Der ist gleich fertig.'],[.6,'marga','Jetzt nach vorn arbeiten, einen nach dem anderen.'],[.85,'alwin','Sechster ist der erste, den keiner kennt. Los!']],
  gut:[['alwin','Mit Köpfchen gefahren. Das habe ich gern gesehen.'],['marga','Die Form stimmt. Bleibt noch eine Sache: die Mauer.']],
  schlecht:[['marga','Heute waren andere besser. Die Punkte zählen trotzdem, und morgen ist wieder Liga.']]},
 {id:'mauerprobe',name:'Die Mauer',typ:'zeit',f:.9,on:'mauer',bis:'Die Mauer',ziel:'Erreiche die Höhe der Mauer, bevor die Zeit abläuft.',
  vor:[['nadia','Das hier ist die Mauer. In ein paar Tagen entscheidet sich hier das Rennen.'],['du','Warum heißt sie Mauer?'],['nadia','Fahr hoch. Dann fragst du nicht mehr.'],['piet','Kleinster Gang ist geputzt. Du wirst ihn brauchen.']],
  radio:[[.05,'marga','Merk dir jede Kurve. Du kommst wieder.'],[.45,'nadia','Hier greife ich normalerweise an. Das sage ich dir nur einmal.'],[.7,'piet','Falls du anhalten willst: Man fällt hier rückwärts um.'],[.9,'nadia','Die letzten hundert Meter gehören dem, der noch lächeln kann.']],
  gut:[['nadia','Du lächelst nicht.'],['du','Das ist mein Lächeln.'],['nadia','Dann sehen wir uns am Start. Ab jetzt bringe ich dir nichts mehr bei.']],
  schlecht:[['nadia','Jetzt weißt du, warum sie so heißt. Unten Kraft sparen, oben ausgeben.']]},
 {id:'etappe1',name:'Drei Tage, Etappe 1',typ:'etappe',race:'berge',nr:0,on:'alm',f:.82,ziel:'Fahre die Almrunde. Deine Zeit zählt für die Gesamtwertung über alle drei Tage.',
  vor:[['marga','Fünfzehn Fahrer, drei Etappen, eine Gesamtzeit. Wer am Ende am wenigsten Zeit gebraucht hat, gewinnt.'],['marga','Wer führt, trägt das Gelbe Trikot. Oben an den Pässen gibt es außerdem Bergpunkte.'],['rocco','Berge. Wer hat sich das denn ausgedacht?'],['nadia','Ich.']],
  radio:[[.04,'marga','Heute gewinnst du das Rennen nicht. Aber du kannst es verlieren. Bleib vorn dabei.'],[.33,'marga','Gleich kommt die Bergwertung an der Hochalm.'],[.6,'jonte','Danke noch mal für die Tasche! Tut mir leid, dass ich dich jetzt überholen muss.'],[.9,'marga','Bis zur Linie fahren! Hinten zählt jede Sekunde.']],
  gut:[['marga','Der erste Tag ist geschafft. Schau dir die Gesamtwertung an, dann schlaf dich aus.'],['nadia','Morgen wird es länger. Und höher.']]},
 {id:'etappe2',name:'Drei Tage, Etappe 2',typ:'etappe',race:'berge',nr:1,on:'quer',f:.82,ziel:'Fahre die Inselquerung über den Gipfelpass, die längste Etappe des Rennens.',
  vor:[['marga','Die Königsetappe. Einmal quer über die Insel und über den Gipfelpass.'],['alwin','Iss früh, trink oft und sei nie der Erste, der müde wird.'],['suki','Ich greife heute sofort an!'],['marga','Lass sie. Der Pass kommt erst nach der Hälfte.']],
  radio:[[.05,'suki','Tschühüs!'],[.3,'piet','Trinken! Ich sehe das von hier.'],[.5,'marga','Hier beginnt der Gipfelpass. Such dir deinen Rhythmus.'],[.62,'nadia','Da bist du ja noch.'],[.7,'marga','Oben. Jetzt rollen lassen und weitertreten, Nadia ist in der Ebene verwundbar.'],[.92,'marga','Hol jede Sekunde. Morgen wirst du sie brauchen.']],
  gut:[['jonte','Ich spüre meine Beine nicht mehr. Sind sie noch dran?'],['marga','Eine Etappe noch. Morgen steht die Mauer im Weg.'],['nadia','Und ich.']]},
 {id:'etappe3',name:'Nadia an der Mauer',typ:'etappe',boss:1,race:'berge',nr:2,gegen:'nadia',on:'mauer',f:.82,ziel:'Fahre die Schlussetappe über die Mauer und liege am Ende in der Gesamtwertung vor Nadia.',
  vor:[['nadia','Drei Tage. Jetzt wissen wir gleich, ob ich eine gute Lehrerin bin.'],['du','Und wenn ich gewinne?'],['nadia','Dann war ich eine zu gute.'],['marga','Du kennst die Mauer. Nadia ist oben am stärksten, du im Flachen. Verlier am Berg nicht zu viel und hol sie danach.'],['piet','Unten im Bild siehst du, wie es zwischen euch steht. Schau nicht zu oft hin.']],
  radio:[[.05,'marga','Vor dem Berg Zeit gutmachen, da mag sie es nicht.'],[.3,'nadia','Weißt du noch, wo ich normalerweise angreife?'],[.42,'marga','Zähne zusammenbeißen! Es sind nur noch ein paar Kurven.'],[.55,'marga','Drüber! Ab hier ist es dein Rennen. Alles, was du hast!'],[.88,'piet','Ich kann nicht hinsehen. Marga, sag mir, was passiert!']],
  gut:[['nadia','Am Berg geschlagen. Auf meiner eigenen Mauer.'],['nadia','Nimm das hier. Mein altes Bergrad. Leicht wie eine Feder und zu schade für die Wand.'],['piet','Darf ich es zuerst anfassen?'],['suki','Schön habt ihr es hier. Und so kühl! Bei mir zu Hause raucht der Berg.'],['marga','Die Feuerinsel. {name}, lass die warmen Sachen hier.']],
  schlecht:[['nadia','Noch nicht. Aber ich musste mich umdrehen, und das mache ich sonst nie.'],['marga','Vergiss den Rückstand. Du fährst nur die Mauer noch einmal, und diesmal reicht es, wenn du sie dort schlägst.']]}],
  preis:{id:'frame:berg',text:'Nadias Bergrad'}},
{id:'feuer',name:'Feuer und Asche',info:'Heißer Asphalt, schwarzer Sand und Suki, die immer schon losgefahren ist.',missions:[
 {id:'eis',name:'Eis für Palmhafen',typ:'zeit',f:.8,on:'bruecke',laps:1,ziel:'Bring das Eis über die Brücke, einmal um die Feuerinsel und die leere Kühltasche zurück, bevor die Zeit abläuft.',
  vor:[['suki','Da seid ihr ja! Ihr habt doch Eis dabei?'],['marga','Woher sollten wir Eis ...'],['piet','Zwölf Kugeln. In der Kühltasche. Frag nicht.'],['suki','Oh! Einmal um die Insel verteilen, jeder kriegt was. Aber schnell, hier schmilzt alles!']],
  radio:[[.04,'piet','Vanille liegt oben. Vanille ist empfindlich.'],[.22,'marga','Da ist die Brücke. Oben weht der Wind, bleib tief.'],[.4,'suki','Links raucht der Berg. Macht er immer. Meistens passiert nichts.'],[.62,'suki','Mango ist angekommen! Weiter, weiter!'],[.88,'marga','Nur noch die Tasche nach Hause bringen. Endspurt!']],
  gut:[['suki','Alle zwölf Kugeln! Eine war sogar noch rund.'],['du','Und wer bekommt die letzte?'],['suki','Zu spät.']],
  schlecht:[['suki','Es gab dann eben Milchshake. War auch gut. Noch mal!']]},
 {id:'hitze',name:'Hitzetraining',typ:'training',on:'feuer',steps:[[240,.5,.72],[120,.88,.88],[60,1.08,1.08],[120,.88,.88],[60,1.08,1.08],[180,.55,.55],[120,.88,.88],[60,1.08,1.08],[120,.88,.88],[60,1.08,1.08],[180,.55,.45]],quote:60,ziel:'Triff im Wechsel aus zügig und hart mindestens 60 Prozent der Zeit die vorgegebene Leistung.',
  vor:[['piet','Suki fährt nicht schnell. Suki fährt schnell, langsam, schnell, langsam.'],['marga','Wer mit ihr mitwill, muss hart treten und sich erholen, ohne anzuhalten. Genau das üben wir.'],['du','Bei dieser Hitze?'],['piet','Ich habe dir eine Flasche mehr hingestellt. Und einen Ventilator, falls du einen hast.']],
  radio:[[.03,'piet','Warmfahren. Warm ist es ja schon.'],[.19,'marga','Zügig, dann hart, dann wieder zügig. Nicht ganz loslassen.'],[.46,'piet','Pause! Trinken. Das ist keine Bitte.'],[.6,'marga','Zweiter Block. Du kennst ihn jetzt.'],[.88,'piet','Geschafft. Ich hole Handtücher.']],
  gut:[['piet','Der Asphalt hat geglüht. Du auch.'],['marga','Jetzt kannst du ihr folgen. Einholen ist noch mal etwas anderes.']],
  schlecht:[['marga','Die Hitze ist ungewohnt. Fang den ersten Block eine Spur ruhiger an.']]},
 {id:'fangen',name:'Fang Suki!',typ:'jagd',wen:'suki',f:.8,vorsprung:60,on:'vulkan',laps:1,ziel:'Suki hat eine Minute Vorsprung. Hol sie ein, bevor die Vulkanrunde zu Ende ist.',
  vor:[['suki','Fangen! Ich zähle rückwärts. Sechzig, neunundfünfzig ...'],['du','Müsste nicht ich zählen?'],['suki','Keine Zeit! Bin schon weg!'],['marga','Sie ist wirklich weg. Hol sie nicht auf dem ersten Kilometer, sonst holst du sie gar nicht.']],
  radio:[[.05,'suki','Huhu! Hier vorne!'],[.3,'marga','Der Hang fängt an. Jeder Tritt bringt dich näher.'],[.55,'suki','Du bist ja immer noch da hinten. Oder ... näher?'],[.8,'marga','Jetzt oder nie. Alles rein!']],
  gut:[['suki','Gefangen! Wie hast du das gemacht?'],['du','Nicht am Anfang gerast.'],['suki','Das ist doch der beste Teil!']],
  schlecht:[['suki','Du warst nah dran! Glaube ich. Ich habe mich nicht umgedreht.']]},
 {id:'krater',name:'Post für den Krater',typ:'zeit',f:.9,on:'vulkan',bis:'Kraterstraße',ziel:'Bring die Post zum höchsten Punkt der Kraterstraße, bevor die Zeit abläuft.',
  vor:[['marga','Oben am Krater wohnt eine Forscherin. Sie wartet seit drei Wochen auf ein Messgerät.'],['piet','Es misst, ob der Vulkan bald ausbricht.'],['du','Und das liegt seit drei Wochen hier unten?'],['marga','Deshalb die Eile.']],
  radio:[[.05,'piet','Nicht fallen lassen. Es piept, wenn man es fallen lässt.'],[.45,'marga','Hier wird es steil. Dreh die Beine, nicht den Kopf.'],[.7,'piet','Piept es? Dann tritt schneller.'],[.92,'marga','Letzte Kurve! Sie steht schon mit dem Fernglas da.']],
  gut:[['marga','Zugestellt. Die Forscherin sagt, der Berg schläft tief und fest.'],['piet','Gepiept hat dann wohl dein Puls.']],
  schlecht:[['marga','Sie ist kurz Kaffee holen gegangen. Versuch es noch mal, etwas ruhiger am Anfang.']]},
 {id:'hitzeliga',name:'Das nächste Ligarennen',typ:'liga',goal:4,ziel:'Fahre dein nächstes Ligarennen und werde mindestens Vierter von zehn.',
  vor:[['marga','Die Liga ruft. Diesmal will ich dich unter den ersten vier sehen.'],['rocco','Na, wie laufen meine Reifen?'],['du','Schneller als bei dir.'],['rocco','Haha. Warte. Das war gemein.']],
  radio:[[.04,'marga','Vorn mitfahren. Die Lücken reißen immer hinten.'],[.4,'rocco','Ich schaue zu. Fahr nicht so, als wäre das peinlich.'],[.65,'marga','Jetzt trennt sich das Feld. Du gehörst nach vorn!'],[.88,'rocco','Sprint! Ellenbogen rein, Kopf runter!']],
  gut:[['rocco','Gut gesprintet. Von wem du das wohl hast.'],['marga','Und jetzt möchte jemand mit dir um den Vulkan fahren. Sie steht seit zehn Minuten auf den Pedalen.']],
  schlecht:[['rocco','Passiert den Besten. Mir zum Beispiel. Einmal.']]},
 {id:'suki',name:'Suki am Vulkan',typ:'duell',boss:1,gegen:'suki',f:.87,on:'vulkan',from:600,len:3037,ziel:'Schlage Suki am Kraterhang bis hinauf zur Kraterstraße.',
  vor:[['suki','Bis ganz nach oben! Wer verliert, trägt dem anderen ein Jahr lang das Eis hinterher.'],['nadia','Ich bin nur wegen der Aussicht hier. Und weil ich sehen will, wer platzt.'],['marga','Sie geht sofort los wie immer. Lass sie ziehen, aber nie weiter als auf Sichtweite.'],['du','Und dann?'],['marga','Dann kommt der Berg. Der zählt für dich mit.']],
  radio:[[.03,'suki','Ich bin so aufgeregt! Du auch?'],[.35,'marga','Ruhig. Sie bezahlt das gleich alles zurück.'],[.6,'nadia','Ihre Schultern wackeln. Jetzt!'],[.85,'piet','Nur noch die letzten Kehren. Ich habe das Eis schon gekauft!']],
  gut:[['suki','Ich ... hatte ... so einen ... schönen Vorsprung.'],['suki','Hier, meine Laufräder. Wenn ich langsamer bin, sehe ich vielleicht auch mal was von der Insel.'],['piet','Carbon. Ich brauche einen Moment.'],['henrike','Vierzehn Minuten beobachtet, elf unnötige Beschleunigungen. Aber der Schluss war sauber.'],['du','Wer ist das denn?'],['marga','Henrike. Die schnellste Zeitfahrerin der Insel. Wenn sie dich lobt, hat sie etwas vor.']],
  schlecht:[['suki','Gewonnen! Schoko, bitte. Mit Streuseln.'],['marga','Du bist zu früh mitgegangen oder zu spät losgefahren. Fahr deinen eigenen Berg.']]}],
  preis:{id:'wheel:mittel',text:'Sukis Carbon-Laufräder'}},
{id:'uhrwerk',name:'Das Uhrwerk',info:'Sekunden, Tabellen und Henrike, die noch nie zu spät gekommen ist.',missions:[
 {id:'messung',name:'Die Vermessung',typ:'zeit',f:.86,on:'kap',laps:2,ziel:'Fahre zwei Runden am Kap in der Zeit, die Henrike für dich ausgerechnet hat.',
  vor:[['henrike','Ich habe deine letzten Fahrten ausgewertet. Du verlierst in jeder Kurve vier Zehntel und an jeder Kuppe eine Sekunde.'],['du','Schön, dich kennenzulernen.'],['henrike','Das ist eine Vorgabe von mir für dich. Zwei Runden. Gerundet, damit du nicht erschrickst.'],['marga','Ich glaube, sie mag dich.']],
  radio:[[.04,'henrike','Startreaktion: ausreichend.'],[.3,'henrike','Zu viel Kraft bergab. Dort bringt sie nichts. Spar sie für den Gegenhang.'],[.52,'henrike','Zweite Runde. Sie sollte aussehen wie die erste.'],[.85,'henrike','Jetzt darfst du ungleichmäßig werden. Nach oben.']],
  gut:[['henrike','Du liegst innerhalb meiner Fehlertoleranz.'],['marga','Das war ein Kompliment.'],['henrike','Das war eine Feststellung. Die Toleranz ist klein.']],
  schlecht:[['henrike','Der Plan war richtig. Die Ausführung nicht. Neuer Versuch.']]},
 {id:'metronom',name:'Das Metronom',typ:'training',on:'ring',steps:[[240,.5,.75],[480,.92,.92],[180,.55,.55],[480,.95,.95],[180,.55,.45]],quote:65,ziel:'Fahre zweimal acht Minuten so gleichmäßig wie ein Uhrwerk und triff mindestens 65 Prozent der Zeit die Vorgabe.',
  vor:[['henrike','Zweimal acht Minuten. Gleiche Leistung, gleicher Tritt, gleicher Atem.'],['du','Klingt langweilig.'],['henrike','Langweilig ist, wenn nichts schiefgeht. Das ist das Ziel.'],['piet','Ich habe ein Metronom an den Lenker geschraubt. Henrike hat es wieder abgeschraubt, es ging falsch.']],
  radio:[[.03,'henrike','Aufwärmen nach Plan.'],[.17,'henrike','Erster Block. Such den Rhythmus und fass ihn dann nicht mehr an.'],[.33,'marga','Du machst das gut. Sie nickt. Einmal.'],[.6,'henrike','Zweiter Block, drei Prozent mehr. Du wirst es kaum merken.'],[.75,'piet','Ich merke es beim Zuschauen.'],[.9,'henrike','Ende. Ausrollen ist Teil des Plans.']],
  gut:[['henrike','Die Kurve ist fast eine Gerade. Ich habe sie ausgedruckt.'],['piet','Sie hängt jetzt in der Werkstatt. Neben dem Kalender.']],
  schlecht:[['henrike','Die Kurve sieht aus wie Sukis. Das üben wir.']]},
 {id:'schongang',name:'Der Rückschlag',typ:'locker',f:.7,rest:45,on:'kap',laps:1,ziel:'Fahre eine Runde ganz locker. Über der Grenze darfst du insgesamt höchstens 45 Sekunden treten.',
  vor:[['marga','Du siehst müde aus.'],['du','Mir geht es gut. Ich wollte gerade noch mal zwei Stunden ...'],['henrike','Ruhepuls erhöht, Laune gesunken. Mehr Training macht dich jetzt langsamer.'],['piet','Und dein Schaltauge ist auch verbogen. Das Rad will Pause, der Fahrer braucht eine.'],['marga','Eine Runde am Meer. Locker. Wer drückt, fliegt aus dem Team.']],
  radio:[[.05,'marga','Schau aufs Meer. Das ist heute die Aufgabe.'],[.35,'jonte','Hey! Du fährst ja mal so, dass man mit dir reden kann.'],[.6,'marga','Bergauf erst recht: kleiner Gang, kein Druck.'],[.9,'piet','So klingt ein Rad, das sich erholt.']],
  gut:[['marga','Siehst du? Die Insel war die ganze Zeit schön.'],['henrike','Erholung ist der Teil des Trainings, in dem man schneller wird. Die meisten lassen ihn weg.']],
  schlecht:[['marga','Das war nicht locker. Das war ein Rennen gegen niemanden. Und du hast verloren.']]},
 {id:'taktgeber',name:'Im Takt mit Henrike',typ:'folgen',wen:'henrike',f:.86,rest:60,on:'altstadt',laps:2,ziel:'Bleib zwei Runden lang bei Henrike. Mehr als 40 Meter Rückstand darfst du insgesamt höchstens eine Minute haben.',
  vor:[['henrike','Das Schaltauge ist gerade, dein Puls auch. Weiter im Plan.'],['henrike','Ich fahre vor. Du fährst hinterher und denkst nicht. Denken kostet Energie.'],['marga','An ihrem Hinterrad ist es windstill. Und still.']],
  radio:[[.04,'henrike','Abstand halten. Gleichmäßig.'],[.25,'henrike','Pflaster. Tempo bleibt.'],[.5,'henrike','Halbzeit. Du liegst im Plan.'],[.75,'marga','Hat sie gerade gelächelt?'],[.9,'henrike','Nein.']],
  gut:[['henrike','Sechzehn Minuten ohne Gespräch. Sehr angenehm.'],['du','Darf ich jetzt ...'],['henrike','Morgen.']],
  schlecht:[['henrike','Du bist aus dem Takt gekommen. Das passiert Uhren, die man nicht aufzieht.']]},
 {id:'uhrliga',name:'Aufs Treppchen',typ:'liga',goal:3,ziel:'Fahre dein nächstes Ligarennen und werde mindestens Dritter von zehn.',
  vor:[['marga','Heute reden wir nicht vom Mitfahren. Heute reden wir vom Treppchen.'],['henrike','Die Wahrscheinlichkeit liegt bei einundsechzig Prozent.'],['jonte','Mir hat sie vier gesagt!'],['henrike','Aufgerundet.']],
  radio:[[.04,'marga','Du weißt, wie es geht. Mach es einfach.'],[.35,'henrike','Zweiundsechzig Prozent.'],[.6,'jonte','Los, du fährst für uns beide!'],[.85,'marga','Das Podest ist direkt vor dir. Hol es dir!']],
  gut:[['jonte','Podest! Ich habe geschrien. Tut mir leid, Henrike.'],['henrike','Mein Gehör erholt sich in etwa vierzig Minuten.']],
  schlecht:[['henrike','Neununddreißig Prozent gibt es eben auch.']]},
 {id:'generaluhr',name:'Der lange Atem',typ:'zeit',f:.86,on:'quer',laps:1,ziel:'Fahre die ganze Inselquerung über den Gipfelpass, bevor die Zeit abläuft.',
  vor:[['henrike','Ein Zeitfahren über den Gipfelpass. Wer hier zu schnell beginnt, bekommt es nach dreißig Minuten schriftlich.'],['alwin','Sie hat recht. Ich habe das mal zu schnell begonnen. Achtundachtzig war das. Ich bin heute noch müde.'],['marga','Teil dir die Kraft ein. Der Pass ist erst nach neun Kilometern geschafft.']],
  radio:[[.04,'henrike','Unter dem Limit bleiben. Noch.'],[.3,'marga','Iss was. Trink was. Fahr weiter.'],[.5,'henrike','Ab hier steigt es. Leistung halten, Geschwindigkeit ignorieren.'],[.68,'alwin','Oben! Achtundachtzig stand ich hier und habe geweint.'],[.9,'henrike','Reserven verbrauchen. Alle.']],
  gut:[['henrike','Ich habe nichts zu korrigieren.'],['piet','Sie hat noch nie nichts zu korrigieren.'],['henrike','Deshalb fahren wir morgen gegeneinander.']],
  schlecht:[['alwin','Achtundachtzig, sage ich nur. Fang ruhiger an.']]},
 {id:'henrike',name:'Henrike gegen die Uhr',typ:'zeit',boss:1,gegen:'henrike',f:.87,vorsprung:60,on:'bruecke',laps:1,ziel:'Sei im Zeitfahren über die Brücke schneller als Henrike. Sie startet eine Minute vor dir.',
  vor:[['henrike','Dreizehn Kilometer. Ich starte eine Minute vor dir. Wenn du mich siehst, bist du schneller.'],['du','Und wenn nicht?'],['henrike','Dann war mein Modell richtig.'],['marga','Kein Hinterrad, kein Trick. Nur du und die Uhr. Verlier auf der Brücke nichts, da ist sie am stärksten.'],['suki','Ich drücke die Daumen! Alle! Gleichzeitig!']],
  radio:[[.04,'marga','Ruhig anfangen. Sie tut es auch.'],[.24,'piet','Zwischenzeit an der Brücke. Es ist eng!'],[.5,'marga','Halbzeit. Jetzt fängt das Zeitfahren erst an.'],[.72,'suki','Sie hat sich umgedreht! Sie dreht sich nie um!'],[.9,'marga','Alles, was du hast. Jede Sekunde!']],
  gut:[['henrike','Das Modell war falsch.'],['henrike','Interessant. Ich muss alles neu rechnen. Danke.'],['henrike','Nimm meine Laufräder. Fünfundsechzig Millimeter. Sie sparen dir im Nordland neunzehn Sekunden je zehn Kilometer.'],['du','Im Nordland?'],['alwin','Oh ja. Dort oben fahren sie die Große Rundfahrt. Hinauf bis zum Königspass.'],['marga','{name}, dafür habe ich dieses Team gegründet. Pack deine Sachen.']],
  schlecht:[['henrike','Das Modell war richtig. Es sieht vor, dass du es noch einmal versuchst.']]}],
  preis:{id:'wheel:hoch',text:'Henrikes Zeitfahr-Laufräder'}},
{id:'nordland',name:'Finale im Nordland',info:'Ein weites Land, ein letztes großes Rennen und ein Berg, der einen König sucht.',missions:[
 {id:'ankunft',name:'Der Wirt vom Westtal',typ:'zeit',f:.8,on:'taeler',km:12,ziel:'Fahre durchs Westtal zur Küste und hol die Zimmerschlüssel ab, bevor der Wirt schlafen geht.',
  vor:[['marga','Willkommen im Nordland. Riecht ihr das? Kalte Luft und große Pläne.'],['piet','Ich rieche nur den Lieferwagen. Er hat die Nordbrücke nicht gemocht.'],['marga','Der Wirt hat unsere Schlüssel, und er geht früh ins Bett. Sehr früh. Fahr vor!']],
  radio:[[.05,'marga','Immer dem Tal nach. Verfahren kann man sich hier nicht, es gibt nur eine Straße.'],[.35,'jonte','Ist das Schnee da oben? Wir fahren aber nicht da hoch, oder?'],[.65,'alwin','Doch, Jonte. Genau da hoch.'],[.9,'marga','Da brennt noch Licht. Los!']],
  gut:[['piet','Sieben Betten, ein Bad. Das wird das härteste Rennen von allen.'],['alwin','Hier habe ich schon neunundachtzig geschlafen. Dieselbe Matratze, glaube ich.']],
  schlecht:[['marga','Licht aus. Wir schlafen im Lieferwagen, und morgen versuchst du es noch mal.']]},
 {id:'alwins',name:'Alwins Geschichte',typ:'folgen',wen:'alwin',f:.8,rest:60,on:'nordland',km:9,ziel:'Fahre mit Alwin neun Kilometer an der Küste entlang. Mehr als 40 Meter Rückstand darfst du insgesamt höchstens eine Minute haben.',
  vor:[['alwin','Komm, fahr ein Stück mit mir. Ich erzähle dir was. Aber nur, solange du mithältst.']],
  radio:[[.04,'alwin','Neunundachtzig war ich jung. Na ja. Jünger.'],[.2,'alwin','Ich trug hier das Gelbe Trikot. Vier Tage lang. Nur die letzte Etappe fehlte noch.'],[.4,'alwin','Königspass. Zwei Kilometer vor dem Gipfel ging nichts mehr. Ich bin zu Fuß oben angekommen.'],[.6,'alwin','Seitdem fahre ich nur noch die Uhr am Kap. Da kann man nicht so viel verlieren.'],[.8,'marga','Alwin? Das hast du mir in elf Jahren nicht erzählt.'],[.92,'alwin','Du hast nie so gut zugehört wie {name}. Außer Atem hört man besser zu.']],
  gut:[['du','Und wenn du noch mal hochfährst?'],['alwin','In meinem Alter? Hihi. Nein.'],['alwin','...'],['alwin','Wann ist denn Anmeldeschluss?']],
  schlecht:[['alwin','Das Beste kommt am Schluss, und da warst du schon weg. Noch mal von vorn?']]},
 {id:'gipfeltraining',name:'Luft für ganz oben',typ:'training',on:'suedsattel',steps:[[240,.5,.72],[180,.9,.9],[180,1,1],[120,1.06,1.06],[240,.55,.55],[180,.9,.9],[180,1,1],[120,1.06,1.06],[180,.55,.45]],quote:60,ziel:'Steigere dich zweimal bis über deine Schwelle und triff mindestens 60 Prozent der Zeit die Vorgabe.',
  vor:[['nadia','Am Königspass gewinnt, wer am Ende noch schneller werden kann.'],['henrike','Zwei Treppen mit je drei Stufen. Acht Minuten pro Treppe.'],['suki','Und oben ganz schnell!'],['du','Ihr trainiert mich jetzt alle zusammen?'],['rocco','Einer muss ja die Kette putzen.']],
  radio:[[.03,'rocco','Kette glänzt. Ich sage es nur.'],[.15,'nadia','Erste Stufe. Sie fühlt sich leicht an, das ist Absicht.'],[.38,'suki','Oben! Schnell! Das ist mein Teil!'],[.55,'henrike','Zweite Treppe. Gleiche Höhe, weniger Luft.'],[.78,'nadia','Letzte Stufe. Da oben steht dann das Schild vom Königspass.'],[.9,'piet','Fertig! Wir haben Suppe.']],
  gut:[['henrike','Bereit.'],['nadia','Bereit.'],['suki','So bereit!']],
  schlecht:[['nadia','Nimm die erste Stufe ruhiger. Oben zählt es, nicht unten.']]},
 {id:'letzteliga',name:'Vorletzter Test',typ:'liga',goal:3,ziel:'Fahre dein nächstes Ligarennen und werde mindestens Dritter von zehn.',
  vor:[['marga','Ein Ligarennen noch, bevor es ernst wird. Zeig mir das Podest.'],['jonte','Diesmal schaue ich zu und schreie von Anfang an.']],
  radio:[[.04,'jonte','LOS! ENTSCHULDIGUNG! LOS!'],[.5,'marga','Halbzeit. Ruhig. Du hast alles unter Kontrolle.'],[.85,'jonte','JETZT! JETZT! JETZT!']],
  gut:[['marga','Du fährst inzwischen, als hättest du nie etwas anderes gemacht.'],['jonte','Isch hab keine Schtimme mehr.']],
  schlecht:[['marga','Besser heute ein schlechter Tag als übermorgen. Noch mal.']]},
 {id:'ruhetag',name:'Der Tag davor',typ:'locker',f:.7,rest:45,on:'nordland',km:5,ziel:'Rolle fünf Kilometer locker an der Küste. Über der Grenze darfst du insgesamt höchstens 45 Sekunden treten.',
  vor:[['marga','Morgen beginnt die Große Rundfahrt. Heute machen wir nichts.'],['henrike','Fast nichts. Fünf Kilometer, niedrige Leistung.'],['marga','Danach lese ich euch die Namensliste vor. Da steht einer drauf, mit dem ich nicht gerechnet habe.']],
  radio:[[.08,'marga','Ganz locker. Die Beine sollen nur wissen, dass es sie noch gibt.'],[.4,'suki','Darf ich wenigstens einmal kurz ...'],[.45,'marga','Nein, Suki.'],[.8,'piet','Dein Rad ist geputzt, geölt und hat ein Küsschen bekommen.']],
  gut:[['marga','Fünfzehn Fahrer. Und Startnummer eins: Alwin.'],['alwin','Vier Etappen. Diesmal fahre ich ganz hinauf.'],['alwin','Ich warne dich. Ich mag dich, aber ich warte nicht.']],
  schlecht:[['marga','Locker! Das Rennen ist morgen, nicht heute.']]},
 {id:'gross1',name:'Große Rundfahrt, Etappe 1',typ:'etappe',race:'gross',nr:0,on:'nordland',km:14,f:.82,ziel:'Fahre die Küstenetappe. Deine Zeit zählt für die Gesamtwertung über alle vier Etappen.',
  vor:[['marga','Vier Etappen, eine Gesamtzeit, ein Königspass. Heute die Küste, wellig und schnell.'],['rocco','Heute ist mein Tag. Morgen seht ihr mich nicht mehr.'],['marga','Lass niemanden davonfahren, der auch klettern kann.']],
  radio:[[.04,'marga','Es geht los. Finde deinen Platz im Feld.'],[.35,'henrike','Aus Fairness: Ich beschleunige in vierzig Sekunden.'],[.6,'rocco','Ich rieche das Ziel!'],[.88,'marga','Bis zur Linie! Sekunden sind hier Gold.']],
  gut:[['marga','Ein guter Anfang. Morgen geht es hinauf zum Südsattel.']]},
 {id:'gross2',name:'Große Rundfahrt, Etappe 2',typ:'etappe',race:'gross',nr:1,on:'suedsattel',bis:'Südsattel',f:.79,ziel:'Fahre die Bergankunft am Südsattel. Es geht die ganze Etappe bergauf.',
  vor:[['nadia','Achteinhalb Kilometer, nur bergauf, und das Ziel ist oben. Endlich eine vernünftige Etappe.'],['rocco','Ich hasse alles daran.'],['marga','Gleichmäßig fahren. Hier reißen die Lücken, die später nicht mehr zugehen.']],
  radio:[[.05,'nadia','Siehst du die Wolke da? Darüber ist das Ziel.'],[.35,'jonte','Ich fahre nur noch wegen der Suppe.'],[.6,'marga','Du bist in deinem Tempo. Bleib drin.'],[.9,'nadia','Die letzten Meter. Lächeln!']],
  gut:[['nadia','Du hast gelächelt.'],['du','Mir war schlecht.'],['nadia','Von außen sieht das gleich aus.']]},
 {id:'gross3',name:'Große Rundfahrt, Etappe 3',typ:'etappe',race:'gross',nr:2,on:'taeler',km:16,f:.82,ziel:'Fahre die lange Etappe durch die Täler zur Nordküste. Hier wird Zeit gewonnen oder verschenkt.',
  vor:[['henrike','Die Etappe, die alle unterschätzen. Statistisch werden hier die meisten Rundfahrten verloren.'],['alwin','Neunundachtzig hatte ich hier Rückenwind. Und Haare.'],['marga','Bleib wach. Und denk daran: Morgen kommt der Berg.']],
  radio:[[.05,'marga','Es geht bergab los. Mittreten, nicht nur rollen.'],[.3,'suki','Ich greife an! ... Doch nicht.'],[.6,'alwin','Schön hier, nicht wahr? Guck dich ruhig um. Ich fahre so lange weiter.'],[.88,'marga','Letzte Welle. Drück drüber!']],
  gut:[['piet','Ich habe dein Rad heute Nacht dreimal zerlegt. Es war nichts dran. Ich bin nur nervös.'],['alwin','Morgen also. Der Königspass und ich haben noch etwas zu klären.']]},
 {id:'gross4',name:'Der König vom Königspass',typ:'etappe',boss:1,race:'gross',nr:3,gegen:'alwin',on:'gipfelsturm',bis:'Königspass',f:.78,ziel:'Fahre die letzte Etappe hinauf zum Königspass und liege am Ende in der Gesamtwertung vor Alwin.',
  vor:[['marga','Knapp neun Kilometer. Sechshundert Höhenmeter. Danach ist es vorbei, so oder so.'],['alwin','Schenk mir nichts. Versprich mir das.'],['du','Versprochen.'],['nadia','Rhythmus.'],['henrike','Gleichmäßig.'],['suki','VOLLGAS!'],['rocco','Und die Kette ist sauber.'],['marga','Angefangen hat es mit einem Leihrad und zwei Runden durch die Stadt, {name}. Jetzt fahr da hoch.']],
  radio:[[.04,'marga','Es wird lang. Atme.'],[.22,'nadia','Erste Kehren. Schalte, bevor es schwer wird.'],[.4,'henrike','Leistung stabil. Ich auch. Fast.'],[.55,'jonte','Wir stehen alle oben! Es ist eiskalt! Es ist großartig!'],[.75,'alwin','Hier war es. Genau hier bin ich abgestiegen.'],[.8,'alwin','Heute nicht!'],[.9,'marga','Ich sehe dich. Ich sehe euch beide. FAHR!']],
  gut:[['alwin','Oben. Auf dem Rad. Nach all den Jahren.'],['du','Alwin, ich ...'],['alwin','Du hast mir nichts geschenkt. Danke. Es war das schönste Rennen meines Lebens.'],['piet','Ich weine nicht. Das ist Kettenöl.'],['rocco','Da ist nur Wasser dran, ich habe sie selbst geputzt.'],['henrike','Ich habe die Zeit nicht gestoppt. Zum ersten Mal.'],['suki','Eis für alle! Ich zahle! Ausnahmsweise!'],['marga','Die kleinste Mannschaft der Insel hat die Große Rundfahrt gefahren. Und den König vom Königspass im Team.'],['marga','Komm, {name}. Der Kaffee ist fertig.']],
  schlecht:[['alwin','Ich bin oben. Aber ich hätte gern jemanden neben mir gehabt.'],['marga','Vergiss den Rückstand. Morgen fahren wir den Berg noch einmal, und diesmal reicht es, wenn du vor ihm oben bist.']]}],
  preis:{id:'lack:gold',text:'den Goldlack des Königs'}}];
const RACE={berge:'Drei-Tage-Rennen',gross:'Große Rundfahrt'};
const ALL=CHAPTERS.flatMap(c=>c.missions);
const st=()=>{const k=state();return k.story??={done:{},fails:{}}},stars=m=>st().done[m.id]?.stars||0;
const upNext=()=>ALL.find(m=>!stars(m)),soft=m=>Math.min(TUNE.max,st().fails[m.id]||0),grade=()=>TUNE.stufen[st().stufe??1]?st().stufe??1:1;
const ease=m=>TUNE.stufen[grade()][1]*(TUNE.typ[m.typ]||1)*(1-TUNE.fehl*soft(m)),floor=m=>m.goal+Math.round(soft(m)/2); // floor: Platz, der nach Fehlversuchen noch reicht
const text=t=>t.replaceAll('{name}',/^Fahrer \d+$/.test(api.name())?'der Neue':api.name());

/* ================= Vorgaben ================= */
const tourOf=m=>api.tours().find(q=>q.id===(m.typ==='liga'?liga.next().tour:m.on));
const length=m=>{const q=tourOf(m);if(m.typ==='liga')return q.LEN*liga.next().laps;if(m.typ==='duell')return m.from+m.len;if(m.km)return m.km*1000;if(m.bis)return q.marks.find(x=>x[0]===m.bis)?.[1]||q.LEN;return q.LEN*(m.laps||1)};
const goalTime=m=>{if(!m.gegen)return paceTime(m);const c=CAST.find(c=>c.id===m.gegen);return tour.split(tourOf(m),state().r[c.id].w*(m.f||.95)*ease(m)*api.powerHold(length(m)/9),c.kg+8.5,c.cda,true,length(m))};
const paceTime=m=>tour.split(tourOf(m),api.ftp()*m.f*ease(m),api.my().mass,api.my().cda,true,length(m));
const fieldTimes=(n,e)=>n.field.map(o=>tour.split(api.tours().find(q=>q.id===n.tour),o.w*n.f*e*api.powerHold(length({typ:'liga'})/8),o.kg+8.5,o.cda,false,length({typ:'liga'})).end).sort((a,b)=>a-b);
const bossWatts=(m,q)=>{const c=CAST.find(c=>c.id===m.gegen),w=state().r[c.id].w*(m.f||.95)*ease(m)*api.powerHold(m.len/9);return tour.wattsFor(q,m.len,tour.split(q,w*(c.art==='antritt'?.99:1),c.kg+8.5,c.cda,true,m.len).end)};
/* Etappenrennen: story.races[race] hält Feld und Ergebnis je Etappe, res[id]={me:[Zeit, Bergpunkte], f:[[Zeit, Bergpunkte], …]}. Eine wiederholte Etappe ersetzt nur ihr eigenes Ergebnis */
const FIELD=14;
function raceOf(m){const s=st();if(s.race){(s.races??={})[s.race.id]??=s.race;delete s.race}if(s.races?.[m.race])return s.races[m.race]; // race: Ablage aus der ersten Fassung
 const seed=m.race+Date.now(),rnd=tour.dice(seed),names=[...tour.NAMES].sort(()=>rnd()-.5),n=FIELD-CAST.length;
 (s.races??={})[m.race]={id:m.race,seed,res:{},field:[...CAST.map(c=>({n:c.name,id:c.id,kg:c.kg,cda:c.cda,w:Math.round(api.power(c.id))})),...Array.from({length:n},(_,i)=>{const kg=Math.round(57+rnd()*26);return{n:names[i],kg,cda:.3,w:Math.round(clamp(api.ftp()*(kg/75)**.7*(.62+.36*(i+rnd())/n),kg*1.2,kg*5.4))}})]};keep();return s.races[m.race]}
const cap=m=>Math.round(api.ftp()*m.f/5)*5; // Obergrenze bei typ locker, bewusst ohne ease
const climb=(q,len)=>{if(len>=q.LEN)return q.up;let u=0;for(let i=1;i*q.STEP<=len;i++)u+=Math.max(0,q.P[i%q.N].y-q.P[i-1].y);return u};
const foe=(r,m)=>m.gegen?r.field.findIndex(o=>o.id===m.gegen):-1;
/* Nach einem Fehlversuch reicht es, den Gegner auf der Etappe selbst zu schlagen. Sonst wäre ein großer Rückstand aus den Tagen davor nicht mehr aufzuholen */
const easier=m=>!!m.gegen&&soft(m)>0;
const stageField=(m,r)=>tour.stageTimes(tourOf(m),r.field,m.f*ease(m),r.seed+m.nr,length(m));
/* Gesamtzeit oder Bergpunkte (what 1) vor der Etappe m, ohne m für alle Etappen. i: Platz im Feld, sonst du */
const total=(r,m,i,what=0)=>ALL.filter(x=>x.race===r.id&&(!m||x.nr<m.nr)&&r.res[x.id]).reduce((a,x)=>a+(i===undefined?r.res[x.id].me:r.res[x.id].f[i])[what],0);
const ranking=(r,m,what=0)=>[{n:'Du',me:true},...r.field.map((o,i)=>({n:o.n,i}))].map(o=>({...o,t:total(r,m,o.i),b:total(r,m,o.i,1)})).sort((a,b)=>what?b.b-a.b||a.t-b.t:a.t-b.t||!!b.me-!!a.me);
/* Was die Mission verlangt, in einem Satz */
const memo={};
function demand(m){
 const q=tourOf(m),len=length(m),k=[m.id,m.typ,len,m.gegen&&state().r[m.gegen].w,ease(m),api.ftp(),api.my().mass,api.my().cda,m.typ==='liga'&&liga.next().seed,m.typ==='etappe'&&JSON.stringify([raceOf(m).res,raceOf(m).seed])].join();if(memo[k])return memo[k];
 const km=dec(len/1000)+' km',mins=w=>Math.max(1,Math.round(tour.split(q,w,api.my().mass,api.my().cda,true,len).end/60));let o;
 if(m.typ==='zeit'){const t=goalTime(m).end;o=[km,'Zeit '+clock(t),'etwa '+(m.gegen?tour.wattsFor(q,len,t):Math.round(api.ftp()*m.f*ease(m)/5)*5)+' W']}
 else if(m.typ==='training')o=[Math.round(m.steps.reduce((a,s)=>a+s[0],0)/60)+' min','Spitze '+Math.round(Math.max(...m.steps.map(s=>s[2]))*api.ftp()*ease(m)/5)*5+' W'];
 else if(m.typ==='liga'){const t=fieldTimes(liga.next(),ease(m)),g=m.goal?floor(m):3;o=[km,'etwa '+Math.round(t[g-1]/60)+' min','etwa '+tour.wattsFor(q,len,t[g-1])+' W für Platz '+g]}
 else if(m.typ==='jagd'){const w=api.ftp()*m.f*ease(m);o=['höchstens '+km,m.vorsprung+' s Vorsprung','etwa '+tour.wattsFor(q,len,tour.split(q,w,api.my().mass,api.my().cda,false,len).end-m.vorsprung)+' W']}
 else if(m.typ==='locker')o=[km,'etwa '+mins(cap(m)*.95)+' min','höchstens '+cap(m)+' W'];
 else if(m.typ==='folgen')o=[km,'etwa '+mins(api.ftp()*m.f*ease(m))+' min','etwa '+Math.round(api.ftp()*m.f*ease(m)/5)*5+' W'];
 else if(m.typ==='etappe'){const r=raceOf(m),S=stageField(m,r).map(s=>s.end),i=foe(r,m),sum=i<0?0:total(r,m,i)-total(r,m),goal=i<0?[...S].sort((a,b)=>a-b)[4]:S[i]+(easier(m)?Math.max(0,sum):sum);o=[km,Math.round(climb(q,len))+' Hm','etwa '+tour.wattsFor(q,len,goal)+' W '+(i<0?'für Platz 5':'gegen '+who(m.gegen).name)]}
 else o=[km,'etwa '+mins(api.ftp()*.8)+' min',...(m.typ==='duell'?['etwa '+bossWatts(m,q)+' W']:['ohne Zeitvorgabe'])];
 return memo[k]=o}

/* ================= Szenen ================= */
let scene=null;
function show(lines,then){
 scene={lines,i:0,then};const d=$('dStory');draw();if(!d.open)d.showModal();$('stNext').focus()}
function draw(){const[id,t]=scene.lines[scene.i],p=who(id);$('stFace').replaceChildren(face(id,150));$('stFace').parentNode.classList.toggle('mine',id==='du');$('stName').textContent=p.name;$('stRole').textContent=p.rolle;$('stText').textContent=text(t);
 $('stNext').textContent=scene.i<scene.lines.length-1?'Weiter':scene.last||'Weiter';$('stSkip').hidden=scene.i>=scene.lines.length-1}
const end=()=>{const s=scene;scene=null;if($('dStory').open)$('dStory').close();s?.then()};
const step=()=>{if(!scene)return;if(++scene.i>=scene.lines.length)return end();draw()};
$('stNext').onclick=step;$('stSkip').onclick=end;$('dStory').addEventListener('close',()=>{if(scene)end()});
/* Funk während der Fahrt */
let funkT=0;
const funk=(id,t)=>{$('fuFace').replaceChildren(face(id,54));$('fuName').textContent=who(id).name;$('fuText').textContent=text(t);$('funk').hidden=false;funkT=Math.max(6,t.length/11);sound.ping('schritt')};
const quietRadio=()=>{funkT=0;$('funk').hidden=true;$('mission').hidden=true};

/* ================= Ablauf ================= */
let armed=null,run=null,result=null; // armed: gewählte Mission, wartet auf den Start; run: die laufende; result: das letzte Ergebnis für das Fenster
function start(m){
 const go=()=>{api.only('story');armed=m;result=null;const q=tourOf(m);api.go(q);say((m.name||'Ligarennen')+': '+(live.trainer?'Los geht’s!':'Verbinde den Trainer, sonst zählt die Mission nicht.'),9000);if(api.lobby()&&live.trainer)$('sGo').click()};
 if(!m.vor)return go();show(m.vor,go);scene.last='Aufs Rad!';draw()}
function begin(){
 const m=armed,q=tourOf(m),len=length(m);run={m,q,len,real:0,out:0,w:0,radio:[...(m.radio||[])],fails:st().fails[m.id]||0};
 if(m.typ==='zeit')run.goal=goalTime(m);
 if(m.typ==='liga'){const n=liga.next();run.race=n;tour.launch({q,len,field:n.field,f:n.f*ease(m),seed:n.seed+run.fails,title:'Ligarennen '+n.nr,end:r=>finish({...r,ok:r.place<=place(m)})})}
 if(m.typ==='folgen'||m.typ==='jagd')run.lead={s:tour.split(q,api.ftp()*m.f*ease(m),api.my().mass,api.my().cda,false,len),out:0};
 if(m.typ==='etappe'){const r=raceOf(m);if(m.nr){const y=ranking(r,m)[0].me,b=ranking(r,m,1)[0].me;if(y||b)api.wear(y?'gelb':'kuppe')}
  tour.launch({q,len,field:r.field.map((o,i)=>({...o,t:total(r,m,i)})),total:total(r,m),f:m.f*ease(m),seed:r.seed+m.nr,title:'Etappe '+(m.nr+1),end:o=>stageEnd(m,r,o)})}
 if(m.typ==='training'){const f=ease(m);api.startWork({id:'kampagne',name:m.name,steps:m.steps.map(([s,a,b])=>[s,a*f,b*f])});run.total=m.steps.reduce((a,s)=>a+s[0],0)}
 $('miName').textContent=m.name||liga.name+', Rennen '+run.race.nr;$('mission').hidden=false;paint()}
const place=m=>m.goal?floor(m):10;
/* Zeiten mit Bonussekunden für die ersten drei eintragen */
function stageEnd(m,r,o){
 const l=[{time:o.time},...o.order.map((x,i)=>({time:x.time,i}))].sort((a,b)=>a.time-b.time),bonus=i=>tour.BONUS[l.findIndex(x=>x.i===i)]||0,
  res={me:[o.time-bonus(),o.got],f:o.order.map((x,i)=>[x.time-bonus(i),x.b])},old=r.res[m.id];
 const real=run.real>ride.t*.97&&!ride.test,sum=(x,i)=>total(r,m,i)+(i===undefined?x.me:x.f[i])[0],j=foe(r,m),whole=j<0?0:sum(res,j)-sum(res),day=j<0?0:res.f[j][0]-res.me[0],byDay=easier(m)&&day>whole,lead=byDay?day:whole,ok=j<0||lead>0;
 if(real&&ok&&(!old||res.me[0]<old.me[0]))r.res[m.id]=res; // gespeichert wird in finish()
 finish({...o,ok,lead,byDay,all:1+r.field.filter((_,i)=>sum(res,i)<sum(res)).length})}
const timeAt=(s,d,len)=>{const i=Math.floor(d/100),a=s[i]??s.end,b=s[i+1]??s.end,span=s[i+1]===undefined?Math.max(1,len-i*100):100;return a+(b-a)*clamp((d-i*100)/span,0,1)};
function paint(){
 const{m,len,goal}=run,left=Math.max(0,len-ride.d),km=left<1000?Math.round(left/10)*10+' m':dec(left/1000)+' km';
 if(m.typ==='training'){$('miGoal').textContent='Halte die Vorgabe';$('miLeft').textContent='noch '+clock(Math.max(0,run.total-ride.t));return}
 $('miLeft').textContent='noch '+km;
 if(goal){const s=timeAt(goal,Math.min(ride.d,len),len)-ride.t;$('miGoal').textContent=Math.abs(s)<1?m.gegen?'Gleichauf mit '+who(m.gegen).name:'Genau im Zeitplan':clock(Math.abs(s))+(m.gegen?(s>0?' schneller als ':' langsamer als ')+who(m.gegen).name:s>0?' Vorsprung auf die Zeit':' hinter der Zeit');$('mission').dataset.on=s>=-1?'ja':'nein'}
 else if(m.typ==='locker'){const left=Math.max(0,Math.ceil(m.rest-run.out));$('miGoal').textContent=run.w>cap(m)?'Zu viel Druck! Noch '+left+' s':'Bleib unter '+cap(m)+' W';$('mission').dataset.on=run.w>cap(m)?'nein':'ja'}
 else if(m.typ==='jagd'){const d=tour.where(run.lead.s,ride.t+m.vorsprung,len)-ride.d;$('miGoal').textContent=who(m.wen).name+' ist '+(d<995?Math.max(0,Math.round(d/5)*5)+' m':dec(d/1000)+' km')+' vor dir';$('mission').dataset.on='ja'}
 else if(m.typ==='folgen'){const g=tour.where(run.lead.s,ride.t,len)-ride.d,name=who(m.wen).name,left=Math.max(0,Math.ceil(m.rest-run.lead.out));$('miGoal').textContent=g>40?name+' ist '+Math.round(g)+' m weg! Noch '+left+' s Zeit':g>0?'Du bist dran, '+Math.round(g)+' m hinter '+name:'Du fährst vor '+name;$('mission').dataset.on=g>40?'nein':'ja'}
 else if(m.gegen&&m.typ==='etappe'){const n=who(m.gegen).name,g=tour.behind(n),e=g-total(raceOf(m),m)+total(raceOf(m),m,foe(raceOf(m),m)),day=easier(m)&&e<g,s=day?e:g;$('miGoal').textContent=(day?'Etappe ':'Gesamt ')+clock(Math.abs(s))+(s>0?' hinter ':' vor ')+who(m.gegen).name;$('mission').dataset.on=s>0?'nein':'ja'}
 else if(m.typ==='liga'||m.typ==='etappe')$('miGoal').textContent=tour.status()?.replace(/^.*?: /,'')||'';
 else $('miGoal').textContent=m.typ==='duell'?ride.d<m.from?'Einrollen, das Duell startet in '+Math.max(0,Math.round((m.from-ride.d)/10)*10)+' m':'Schlage '+who(m.gegen).name+'!':'Komm gut an'}
let paintT=0;
function tick(dt){
 if(funkT>0&&(funkT-=dt)<=0)$('funk').hidden=true;
 if(!run){if(!armed)return;const id=api.way();if(id!==tourOf(armed).id){armed=null;return}if(ride.test||ride.d>40)return;begin()}
 if(ride.test||api.way()!==run.q.id){drop();armed=null;return}
 const{m,len}=run;if(live.trainer)run.real+=dt;
 const part=m.typ==='training'?ride.t/run.total:ride.d/len;if(run.radio.length&&part>=run.radio[0][0]){const[,id,t]=run.radio.shift();funk(id,t)}
 if(m.typ==='duell'&&!run.duel&&ride.d>150)run.duel=api.boss(CAST.find(c=>c.id===m.gegen),m.from,len,(m.f||.95)*ease(m),r=>r?finish({...r,ok:r.won,time:ride.t}):lost());
 const show=(id,s,t)=>api.stage([{c:CAST.find(c=>c.id===id),d:tour.where(s,t,len),v:tour.where(s,t+1,len)-tour.where(s,t,len),lane:.5}],ride.t<3);
 if(m.typ==='zeit'&&m.gegen)show(m.gegen,run.goal,ride.t+m.vorsprung);
 if(m.typ==='jagd'){show(m.wen,run.lead.s,ride.t+m.vorsprung);const won=ride.d>=tour.where(run.lead.s,ride.t+m.vorsprung,len);if(won||ride.d>=len)return finish({time:ride.t,ok:won,part:ride.d/len,d:ride.d})}
 if(m.typ==='locker'){run.w+=((live.w||0)-run.w)*Math.min(1,dt/4);if(run.w>cap(m)&&(run.out+=dt)>m.rest)return finish({time:ride.t,ok:false,out:run.out});if(ride.d>=len)return finish({time:ride.t,ok:true,out:run.out})}
 if(m.typ==='folgen'){const L=run.lead,d=tour.where(L.s,ride.t,len);api.stage([{c:CAST.find(c=>c.id===m.wen),d,v:tour.where(L.s,ride.t+1,len)-d,lane:.5}],ride.t<3);
  if(ride.d>400&&d-ride.d>40&&(L.out+=dt)>m.rest)return finish({time:ride.t,ok:false});if(ride.d>=len)return finish({time:ride.t,ok:true,out:L.out})}
 if((paintT+=dt)>.25&&run){paintT=0;paint()}
 if(run&&(m.typ==='zeit'||m.typ==='fahrt')&&ride.d>=len){const time=ride.t-(ride.d-len)/Math.max(1,ride.v);finish({time,ok:m.typ==='fahrt'||time<=run.goal.end})}}
const lost=()=>{drop();armed=null;say('Das Duell ist abgebrochen. Starte die Mission unter „Karriere“ noch einmal.',8000)};
/* Ende eines Workouts, aus index.html. true, wenn es zur Mission gehörte */
function trained(o,hit){if(run?.m.typ!=='training')return false;finish({time:ride.t,hit:hit||0,ok:!!o?.done&&(hit||0)>=run.m.quote});return true}
const rate=(m,r,goal)=>m.typ==='zeit'&&m.gegen?goal-r.time>=40?3:goal-r.time>=12?2:1:m.typ==='jagd'?r.part<=.6?3:r.part<=.85?2:1:m.typ==='locker'?r.out<=5?3:r.out<=20?2:1:m.typ==='zeit'?r.time<=goal*.94?3:r.time<=goal*.97?2:1:m.typ==='training'?r.hit>=90?3:r.hit>=75?2:1:m.typ==='liga'?r.place===1?3:r.place<=3?2:1:m.typ==='duell'?r.lead>=8?3:r.lead>=2.5?2:1:m.typ==='folgen'?r.out<=5?3:r.out<=25?2:1:m.typ==='etappe'?m.gegen?r.lead>=30?3:r.lead>=8?2:1:r.place<=2?3:r.place<=6?2:1:3;
function finish(r){
 const{m,goal,race}=run,s=st(),counts=run.real>ride.t*.97&&!ride.test;run=null;armed=null;quietRadio();api.done();
 const score=r.ok?rate(m,r,goal?.end):0,o=result={m,ok:r.ok,stars:score,counts,facts:[],coins:0};
 if(m.typ==='zeit')o.facts.push('Deine Zeit: '+clock(r.time)+', '+(m.gegen?who(m.gegen).name:'Ziel')+': '+clock(goal.end)+'.');
 if(m.typ==='training')o.facts.push(r.hit+' Prozent im Ziel.');if(m.typ==='liga')o.facts.push('Platz '+r.place+' von 10.');
 if(m.typ==='duell')o.facts.push(r.ok?dec(r.lead)+' s Vorsprung.':'Rückstand: '+dec(-r.lead)+' s.');
 if(m.typ==='jagd')o.facts.push(r.ok?'Eingeholt nach '+dec(r.d/1000)+' km.':who(m.wen).name+' war im Ziel noch vor dir.');
 if(m.typ==='locker')o.facts.push(Math.round(r.out)+' s über der Grenze, '+m.rest+' s sind erlaubt.');
 if(m.typ==='folgen')o.facts.push(r.ok?Math.round(r.out)+' von '+m.rest+' s abgehängt.':'Du warst länger als '+m.rest+' s abgehängt.');
 if(m.typ==='etappe')o.facts.push('Platz '+r.place+' von '+(FIELD+1)+', Gesamtrang '+r.all+'.'+(r.got?' '+r.got+(r.got===1?' Bergpunkt.':' Bergpunkte.'):''),...(m.gegen?[(r.byDay?'Auf der Etappe ':'Gesamt ')+(r.ok?'':'fehlen dir ')+(Math.abs(r.lead)<60?dec(Math.abs(r.lead))+' s':clock(Math.abs(r.lead))+' min')+(r.ok?' vor ':' auf ')+who(m.gegen).name+'.']:[]));
 let last=false;
 if(counts){
  const old=stars(m),book=[];
  if(race){const e=liga.enter(r);o.facts.push(e.pts+(e.pts===1?' Ligapunkt.':' Ligapunkte.'));if(e.end)o.season=e.end}
  if(m.id){if(r.ok){if(!old)last=m===CHAPTERS.find(c=>c.missions.includes(m)).missions.at(-1);if(score>old)s.done[m.id]={stars:score,t:Date.now()};s.fails[m.id]=0;if(!old)book.push([m.boss?200:80,'Mission: '+m.name]);if(score>Math.max(1,old))book.push([20*(score-Math.max(1,old)),'Sterne: '+m.name])}
   else s.fails[m.id]=(s.fails[m.id]||0)+1}
  else book.push([Math.round(40+(liga.POINTS[r.place-1]||0)*3),'Ligarennen, Platz '+r.place]);
  keep(); // erst merken, dann auszahlen
  for(const[n,t]of book)o.coins+=konto.earn(n,t);if(r.ok&&m.id)konto.count('mission');
  if(last){const c=CHAPTERS.find(c=>c.missions.includes(m));o.chapter=c;if(konto.unlock(c.preis.id))o.gift=c.preis.text;else o.coins+=konto.earn(300,'Kapitel: '+c.name)}}
 sound.ping(r.ok?'sieg':'zweiter');
 const lines=!counts?[['marga','Schöne Probefahrt. Gewertet wird aber nur, was du ganz mit dem Trainer fährst.']]:r.ok?m.gut:m.schlecht;
 api.hold(()=>{api.open('',m.id?'Kampagne':'Liga');if(lines)show(lines,()=>{})})}
const drop=()=>{if(run){run=null;api.done()}quietRadio()};
const reset=()=>drop(); // armed bleibt: Ein Neustart am Anfang der Strecke beginnt die Mission von vorn

/* ================= Fenster ================= */
const star=n=>{const e=el('span',{className:'stars',textContent:'★'.repeat(n)+'☆'.repeat(3-n)});e.setAttribute('aria-label',n+' von 3 Sternen');return e};
const lead=m=>m.gegen||m.wen||m.vor?.[0][0]||'marga';
const chips=(...l)=>el('ul',{className:'chips'},...l.map(textContent=>el('li',{textContent})));
const outcome=()=>{if(!result)return[];const o=result;result=null;const b=[];
 if(o.season)b.push((o.season.move>0?'Aufgestiegen in die '+liga.name+'!':o.season.move<0?'Abgestiegen in die '+liga.name+'.':'Die Saison ist zu Ende: Platz '+o.season.place+'.')+(o.season.coins?' Dafür gibt es '+coin(o.season.coins)+'.':''));
 if(o.chapter)b.push('Kapitel „'+o.chapter.name+'“ geschafft!'+(o.gift?' Du bekommst '+o.gift+'. Du findest das Teil in der Garage.':''));
 if(o.counts&&!o.ok&&o.m.id)b.push(o.m.typ==='etappe'?'Beim nächsten Versuch reicht es, wenn du auf der Etappe vor '+who(o.m.gegen).name+' ins Ziel kommst.':o.m.typ==='locker'?'Bleib beim nächsten Versuch von Anfang an deutlich unter der Grenze.':'Beim nächsten Versuch ist das Ziel etwas leichter.');if(o.coins)b.push('+'+coin(o.coins)+'.');
 return[el('div',{className:'loot'},el('h3',{},(o.m.name||'Ligarennen')+(o.counts?o.ok?' geschafft ':' noch nicht geschafft':', Probefahrt'),...(o.counts&&o.ok&&o.m.id?[star(o.stars)]:[])),el('p',{textContent:[...o.facts,...b].join(' ')}))]};
const path=(c,n)=>el('ol',{className:'path'},...c.missions.map((m,k)=>{const s=stars(m),now=m===n,b=el('button',{disabled:!s||m.typ==='liga',onclick:()=>start(m)},face(lead(m),46),el('span',{},el('b',{textContent:s||now?m.name:'Mission '+(k+1)}),el('small',{textContent:s?m.typ==='liga'?'geschafft':'geschafft, noch einmal fahren':now?'als Nächstes':'noch gesperrt'})),...(s?[star(s)]:[]));const li=el('li',{className:s?'done':now?'now':'shut'},b);return li}));
/* Gesamtwertung des Etappenrennens, sobald eine Etappe gefahren ist */
function standings(c,n){
 const m=c.missions.find(m=>m.race),r=m&&(stars(m)||m===n)&&raceOf(m);if(!r||!Object.keys(r.res).length)return[];
 const G=ranking(r),H=ranking(r,null,1).filter(o=>o.b),me=G.findIndex(o=>o.me),rows=G.map((o,i)=>[o,i]).filter(([,i])=>i<5||Math.abs(i-me)<2),
  t=api.table(['Platz','Fahrer','Zeit'],rows.map(([o,i])=>[i+1+'',o.n,i?tour.gap(o.t-G[0].t):clock(o.t)]));
 t.className='liga';rows.forEach(([o],i)=>{if(o.me)t.tBodies[0].rows[i].className='me'});
 return[el('h3',{textContent:RACE[r.id]+', Gesamtwertung'}),t,...(H[0]?[el('p',{className:'fine',textContent:'Bergwertung: '+H.slice(0,3).map(o=>o.n+' '+o.b).join(', ')+'.'})]:[])]}
/* Auswahl der Schwierigkeit, gilt für alle Missionen und Ligarennen */
const choose=()=>{const b=el('div',{className:'bar',role:'group',style:'margin:0 0 6px'},...TUNE.stufen.map(([n],i)=>{const e=el('button',{textContent:n,onclick:()=>{st().stufe=i;keep();api.paint()}});e.setAttribute('aria-pressed',i===grade());return e}));b.setAttribute('aria-label','Schwierigkeit');return b};
function view(){
 const n=upNext(),out=outcome(),c=CHAPTERS.find(c=>c.missions.includes(n))||CHAPTERS.at(-1),i=CHAPTERS.indexOf(c),got=c.missions.reduce((a,m)=>a+stars(m),0);
 return[...out,el('div',{className:'chapter'},el('small',{textContent:'Kapitel '+(i+1)+' von '+CHAPTERS.length}),el('b',{textContent:c.name}),el('span',{textContent:c.info}),el('span',{className:'stars',textContent:'★ '+got+' von '+c.missions.length*3})),
  ...(n?[el('div',{className:'brief'},face(lead(n),104),el('div',{},el('small',{textContent:'Mission '+(c.missions.indexOf(n)+1)+(n.boss?', Endgegner':'')}),el('b',{textContent:n.name}),el('p',{textContent:easier(n)?'Komm auf der Schlussetappe vor '+who(n.gegen).name+' ins Ziel oder hol den Rückstand in der Gesamtwertung auf.':n.ziel}),chips(...demand(n)))),
    el('div',{className:'bar',style:'margin:0 0 6px'},el('button',{className:'go',textContent:st().fails[n.id]?'Noch einmal versuchen':'Mission starten',onclick:()=>start(n)}))]
   :[el('p',{textContent:'Du hast die ganze Kampagne geschafft! Du kannst weiter Sterne nachholen, in der Liga aufsteigen oder eine freie Rundfahrt gewinnen.'})]),
  path(c,n),...standings(c,n),
  ...CHAPTERS.slice(0,i).reverse().map((c,j)=>el('details',{className:'past'},el('summary',{textContent:'Kapitel '+(i-j)+': '+c.name+', ★ '+c.missions.reduce((a,m)=>a+stars(m),0)+' von '+c.missions.length*3}),path(c,n))),
  ...(i<CHAPTERS.length-1?[el('h3',{textContent:'Wie es weitergeht'}),...CHAPTERS.slice(i+1).map((c,k)=>el('p',{className:'soon'},el('b',{textContent:'Kapitel '+(i+k+2)+': '+c.name}),el('small',{textContent:c.info})))]:[]),
  el('h3',{textContent:'Schwierigkeit'}),choose(),
  el('p',{className:'fine',textContent:'Alle Ziele richten sich nach deiner FTP von '+api.ftp()+' Watt, du änderst sie in den Einstellungen. Klappt eine Mission nicht, wird sie beim nächsten Mal etwas leichter. Gewertet wird nur mit Trainer.'})]}
const brief=()=>{const n=upNext();if(!n)return'';const i=CHAPTERS.findIndex(c=>c.missions.includes(n));return'Kapitel '+(i+1)+', Mission '+(CHAPTERS[i].missions.indexOf(n)+1)+': '+n.name};
const ligaOpen=()=>stars(ALL.find(m=>m.id==='startnummer'))>0;
return{tick,reset,view,brief,start,trained,ligaOpen,outcome,face,demand,CHAPTERS,ALL,WHO,TUNE,standings,stars,show,step,get scene(){return scene},get run(){return run},get armed(){return armed},set armed(v){armed=v}}};
