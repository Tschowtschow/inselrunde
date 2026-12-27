/* Der Straßenplan der weiten Welt. Ringe sind geschlossen, Straßen münden an beiden Enden in eine Straße, die über ihnen steht.
   via: Punkte x, z, die der Weg ungefähr berührt. k: Steigung, ab der ein Umweg lohnt. max: größte Steigung */
export const RINGE=[
 {id:'lagune',name:'Lagunenring',via:[[-9800,-8200],[-12500,-6300],[-16500,-5300],[-19500,-6300],[-20400,-9200],[-18300,-11300],[-14500,-11600],[-11300,-10300]]},
 {id:'fjorde',name:'Fjordring',via:[[-9300,-17500],[-9500,-20800],[-13200,-22800],[-14500,-25200],[-18500,-25000],[-20800,-22000],[-20500,-18200],[-18800,-15200],[-15300,-13300],[-12800,-14800]],k:.045,low:70},
 {id:'polar',name:'Polarring',via:[[700,-18300],[-4000,-19800],[-6500,-23500],[-5000,-26300],[-3300,-28500],[500,-28800],[5500,-29500],[8200,-27500],[8300,-24000],[6500,-19800]]},
 {id:'wald',name:'Riesenring',via:[[11000,-28500],[11500,-32000],[15500,-33300],[20500,-31800],[22300,-28800],[19500,-26800],[15500,-26300]]},
 {id:'kegel',name:'Kegelring',via:[[8800,-19300],[9600,-22400],[13500,-24000],[18000,-23700],[20800,-21700],[18300,-18800],[16300,-16000],[12000,-16300]]},
 {id:'canyon',name:'Canyonring',via:[[20200,-18500],[23500,-21200],[27500,-21300],[30000,-18800],[28600,-16000],[27600,-13600],[23500,-13500],[19700,-14800]],k:.05},
 {id:'duenen',name:'Dünenring',via:[[19900,-9600],[19700,-6500],[22700,-4300],[27800,-4400],[31300,-6600],[31400,-9800],[28500,-11950],[24500,-10500]]},
 /* fest: Punkte x, z, Höhe von Hand, für Straßen in der Stadt */
 {id:'mainring',name:'Mainufer',fest:[[8942,-6190,6.2],[9039,-6190,6.2],[9137,-6190,6.2],[9234,-6190,6.2],[9331,-6190,6.2],[9428,-6190,6.2],[9526,-6190,6.2],[9623,-6190,6.2],[9720,-6190,6.2],[9817,-6190,6.2],[9914,-6190,6.2],[10012,-6190,6.2],[10109,-6190,6.2],[10206,-6190,6.2],[10303,-6190,6.2],[10401,-6190,6.2],[10498,-6190,6.2],[10595,-6190,6.2],[10618,-6184,6.2],[10634,-6168,6.2],[10640,-6145,6.2],[10640,-6102,10.5],[10640,-6059,6.2],[10634,-6036,6.2],[10618,-6020,6.2],[10595,-6014,6.2],[10498,-6014,6.2],[10401,-6014,6.2],[10303,-6014,6.2],[10206,-6014,6.2],[10109,-6014,6.2],[10012,-6014,6.2],[9914,-6014,6.2],[9817,-6014,6.2],[9720,-6014,6.2],[9623,-6014,6.2],[9526,-6014,6.2],[9428,-6014,6.2],[9331,-6014,6.2],[9234,-6014,6.2],[9137,-6014,6.2],[9039,-6014,6.2],[8942,-6014,6.2],[8845,-6014,6.2],[8822,-6020,6.2],[8806,-6036,6.2],[8800,-6059,6.2],[8800,-6102,10.5],[8800,-6145,6.2],[8806,-6168,6.2],[8822,-6184,6.2],[8845,-6190,6.2]]}];
export const STRASSEN=[
 {id:'perlen',name:'Perlenstraße',from:['perltor','kueste',-6496,-9338],to:['perlkai','lagune',-9800,-8200]},
 {id:'sund',name:'Sundstraße',from:['sundtorwest','kueste',-5424,-13326],to:['sundkai','fjorde',-9300,-17500],low:70},
 {id:'schaeren',name:'Schärenweg',from:['schaeren','fjorde',-15300,-13300],to:['schaerkai','lagune',-14000,-11500]},
 {id:'eisweg',name:'Eisstraße',from:['eistor2','kueste',564,-16349],to:['eiskai','polar',700,-18300]},
 {id:'kante',name:'Eiskante',from:['kantewest','fjorde',-11500,-22300],to:['kanteost','polar',-7600,-25000]},
 {id:'nebel',name:'Nebelweg',from:['nebeltor','polar',8200,-27500],to:['nebelwald','wald',11000,-29000]},
 {id:'laternen',name:'Laternenweg',from:['laterntor','polar',7200,-21000],to:['laternkai','kegel',9100,-20800]},
 {id:'bambus',name:'Bambusweg',from:['bambustor','wald',17500,-26500],to:['bambuskai','kegel',18000,-23600]},
 {id:'pinien',name:'Pinienstraße',from:['pinientor','kap',13300,-12750],to:['pinienkai','kegel',13500,-16200]},
 {id:'stufen',name:'Stufenweg',from:['stufentor','kegel',20800,-21700],to:['stufenkai','canyon',23500,-21200]},
 {id:'morgen',name:'Morgenstraße',from:['morgentor','kap',15800,-11200],to:['morgenkai','canyon',19700,-14800]},
 {id:'oase',name:'Oasenweg',from:['oasentor','canyon',22000,-13700],to:['oasenkai','duenen',22000,-10300]},
 {id:'riff',name:'Riffstraße',from:['riffsued','lagune',-16500,-5300],via:[[-16500,-8500]],to:['riffnord','lagune',-16800,-11400]},
 {id:'troll',name:'Trollpass',from:['trollost','fjorde',-9200,-22000],via:[[-13000,-19700],[-16500,-20500]],to:['trollwest','fjorde',-20700,-20500],k:.09,max:.095},
 {id:'fjordtal',name:'Fjordtal',from:['talmund','fjorde',-12800,-14800],to:['talkopf','troll',-13000,-19700],k:.08,max:.09},
 {id:'gletscher',name:'Gletscherstraße',from:['gletschersued','polar',-1500,-18900],via:[[500,-23500]],to:['gletschernord','polar',500,-28800],k:.055,max:.09},
 {id:'firn',name:'Firnweg',from:['firnwest','polar',-6500,-23500],to:['firnost','gletscher',300,-24500],k:.05},
 {id:'robben',name:'Robbenweg',from:['robbentor','gletscher',900,-22000],to:['robbenkai','polar',8300,-24000],k:.05},
 {id:'mammut',name:'Mammutallee',from:['mammutsued','wald',14000,-26500],via:[[16500,-29500]],to:['mammutnord','wald',15500,-33300],k:.045},
 {id:'moos',name:'Moosweg',from:['mooswest','wald',11300,-30500],to:['moosost','mammut',16500,-29500],k:.04},
 {id:'tee',name:'Teestraße',from:['teesued','kegel',11000,-17000],via:[[13800,-20000]],to:['teenord','kegel',14900,-23400],k:.045},
 {id:'drachen',name:'Drachenweg',from:['drachenwest','tee',13800,-20000],to:['drachenost','kegel',20000,-20300],k:.045},
 {id:'schlucht',name:'Schluchtstraße',from:['schluchtnord','canyon',25500,-22000],via:[[24500,-17500]],to:['schluchtsued','canyon',25500,-13500],k:.05,max:.095},
 {id:'tafel',name:'Tafelbergstraße',from:['tafelwest','canyon',19800,-16500],via:[[22000,-16000]],to:['tafelost','schlucht',24500,-17500],k:.05,max:.095},
 {id:'karawane',name:'Karawanenweg',from:['karawanesued','duenen',22500,-4100],via:[[24000,-7300]],to:['karawanenord','duenen',24500,-10800],k:.045},
 {id:'salz',name:'Salzstraße',from:['salzwest','karawane',24000,-7300],via:[[27300,-9700]],to:['salzost','duenen',29300,-9900],k:.05},
 {id:'anlagenring',name:'Anlagenring',from:['mainbruecke','mainring',9330,-6190],fest:[[9330,-6340,6.2],[9330,-6400,6.2],[9330,-6470,6.2],[9330,-6540,6.2],[9330,-6600,6.2],[9336,-6640,6.2],[9356,-6672,6.2],[9390,-6688,6.2],[9440,-6690,6.2],[9510,-6690,6.2],[9580,-6690,6.2],[9650,-6690,6.2],[9720,-6690,6.2],[9790,-6690,6.2],[9860,-6690,6.2],[9930,-6690,6.2],[10000,-6690,6.2],[10070,-6690,6.2],[10140,-6690,6.2],[10240,-6686,6.2],[10272,-6668,6.2],[10292,-6636,6.2],[10300,-6590,6.2],[10300,-6520,6.2],[10300,-6440,6.2],[10300,-6340,6.2]],to:['ostend','mainring',10300,-6190]},
 {id:'apfelwein',name:'Apfelweinstraße',from:['apfelwest','kueste',6532,-7417],to:['gallus','mainring',8960,-6190]},
 {id:'feldberg',name:'Feldbergstraße',from:['taunustor','anlagenring',9860,-6690],to:['feldbergkap','kap',10066,-8704]}];
/* Das Netz dazwischen: Der Generator sucht in jedem Land die größte Lücke, legt eine Straße hindurch und macht weiter, bis kein Ort weiter als "bis" Meter von einer Straße weg ist oder die Namen ausgehen. cut: höchster Einschnitt oder Damm in Metern.
   Die Runden darauf stellt er selbst zusammen: [Name, ungefähre Länge in km, Beschreibung] */
export const NETZ=[
 {id:'fjord',bis:900,k:.035,max:.1,cut:115,namen:['Lachsweg','Wikingerstraße','Runenweg','Wasserfallweg','Birkenweg','Fischerweg','Elchpfad','Heringsstraße','Nordmannweg','Steinbockpfad','Otterweg','Schäreninselweg','Bootsbauerweg','Heidelbeerweg'],
  runden:[['Lachsrunde',12,'Kurze Runde zwischen den Fjordarmen'],['Runenrunde',18,'Durch stille Täler abseits der Küste'],['Wikingerfahrt',28,'An der Westküste des Fjordlands entlang']]},
 {id:'atoll',bis:900,k:.05,max:.07,namen:['Muschelpfad','Korallenweg','Flamingostraße','Krabbenpfad','Kokosweg','Mantaweg','Seesternweg','Schildkrötenweg'],
  runden:[['Muschelrunde',10,'Flache Runde über die Sandinseln'],['Flamingorunde',16,'Über Dämme zu den äußeren Inseln']]},
 {id:'eis',bis:950,k:.05,max:.085,namen:['Polarlichtweg','Eisbärenweg','Schlittenweg','Walfängerstraße','Frostweg','Schneefuchsweg','Kristallstraße','Forscherweg','Eisfischerweg','Nordmeerstraße','Rentierweg','Lawinenweg','Eiszapfenweg','Pulverschneeweg','Winterweg','Husky-Weg'],
  runden:[['Schlittenrunde',12,'Kleine Runde über die Schneefelder'],['Kristallrunde',18,'Weite Runde über das ewige Eis'],['Polarlichtrunde',28,'Die große Runde über das Eis']]},
 {id:'riesen',bis:850,k:.045,max:.08,namen:['Farnweg','Wurzelpfad','Elfenweg','Zwergenweg','Eulenweg','Harzweg','Dachspfad','Glühwürmchenweg','Pilzsammlerweg','Borkenweg'],
  runden:[['Wurzelrunde',10,'Kurz und schattig unter den höchsten Bäumen'],['Elfenrunde',16,'Auf Waldwegen in den Riesenwald und zurück'],['Eulenrunde',18,'Durch den stillen Teil des Waldes']]},
 {id:'karst',bis:850,k:.045,max:.08,namen:['Kranichweg','Kirschblütenweg','Reisfelderstraße','Lotusweg','Mondtorweg','Jadeweg','Karpfenweg','Nebeltalweg','Koiteichweg','Drachenfliegerweg'],
  runden:[['Lotusrunde',10,'Kurze Runde zwischen Reisfeldern und Felstürmen'],['Kirschblütenrunde',16,'Zwischen den Felstürmen hindurch'],['Kranichrunde',24,'Große Runde durch das Teeland']]},
 {id:'canyon',bis:900,k:.055,max:.09,namen:['Kaktusweg','Goldgräberstraße','Kojotenweg','Postkutschenweg','Geisterstadtweg','Rotsandweg','Ballonstraße','Hufeisenweg','Klapperschlangenweg','Adobeweg','Geierweg','Sheriffweg'],
  runden:[['Kojotenrunde',12,'Kurz durch die roten Wände'],['Goldgräberrunde',18,'Auf und ab durch die Seitentäler'],['Postkutschenrunde',28,'Die alte Route zwischen Canyon und Wüste']]},
 {id:'wueste',bis:850,k:.05,max:.08,namen:['Skorpionweg','Dattelweg','Sterndünenweg','Pyramidenstraße','Nomadenweg','Kamelpfad','Sandmeerstraße','Mirageweg','Wüstenfuchsweg','Zeltlagerweg'],
  runden:[['Dattelrunde',10,'Kurze Runde durch die Dünen'],['Nomadenrunde',16,'Quer durch die Dünen'],['Pyramidenrunde',24,'Weit hinaus in das Dünenmeer']]}];
