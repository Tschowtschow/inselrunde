/* Tierformen. Hier Kuh, Schaf, Reh, Hund, Pferd und Ziege, die übrigen Arten stehen in arten.mjs. Nach einer Änderung neu backen: siehe backen.mjs */
import{cl,mix,ss,n3,P,both,hex}from'./sdf.mjs';
/* o.ks verkleinert die weichen Übergänge, für Tiere unter 60 cm. */
/* Skelett eines Vierbeiners in Metern: y vom Boden, z nach vorn. o.H Widerrist, o.L Rumpflänge, o.g Fülle */
export const quad=o=>{const{H,L,ch,be,hi,lt,w=.8}=o,z1=L/2,z0=-L/2,y=H-ch*.98,hd=o.hd,s=hd.s,ps=[],add=(...p)=>ps.push(...p.map(a=>o.ks?{...a,k:a.k*o.ks}:a)),dir=[0,hd.m[1]-s[1],hd.m[2]-s[2]],len=Math.hypot(...dir),d=dir.map(a=>a/len),up=[0,d[2],-d[1]],on=(t,u,x=0)=>[x,s[1]+d[1]*t*len+up[1]*u,s[2]+d[2]*t*len+up[2]*u],rs=hd.rs,rm=hd.rm;
 add(P('body',[0,y,z1*.6],ch,[0,y-(o.sag||0),0],be,.1,w),P('body',[0,y-(o.sag||0),0],be,[0,H*(o.croup||1)-hi*1.02,z0*.68],hi,.14,w*.98),
  P('body',[0,H-ch*.4,z1*.5],ch*.4,[0,H*(o.croup||1)-hi*.55,z0*.8],hi*.5,.12,w),P('body',[0,y-ch*.12,z1*.86],ch*.6,[0,y+ch*.1,z1*.7],ch*.7,.12,w), // Brust
  P('neck',[0,H-ch*.72,z1*.82],o.nk[0],o.nk[2],o.nk[1],.12,.72),P('neck',[0,y+ch*.05,z1*.95],o.nk[0]*.72,[0,s[1]-rs*.7,s[2]-rs*.35],o.nk[1]*.8,.1,.7));
 // Kopf: Schädel, Nasenrücken, Kiefer, Maul, Wangen, Augenbögen
 add(P('head',s,rs,on(.38,.0),rs*.8,.04,.84),P('head',on(.3,rs*.12),rs*.72,on(.9,rm*.12),rm*.86,.05,.74),P('head',on(.12,-rs*.5),rs*.62,on(.8,-rm*.42),rm*.62,.04,.74),
  P('nose',on(.93,0),rm*.93,on(1.03,-rm*.08),rm*.84,.03,hd.mw||1),...both('head',on(.2,-rs*.18,rs*.42),rs*.5,on(.4,-rs*.2,rs*.3),rs*.4,.04),...both('head',on(.22,rs*.42,rs*.5),rs*.27,on(.34,rs*.38,rs*.5),rs*.2,.035));
 const e=hd.ear,E=on(-.02,rs*(hd.eu||.62),rs*(hd.eu?.8:.62)),T=[E[0]+e[0],E[1]+e[1],E[2]+e[2]],M=E.map((a,i)=>mix(a,T[i],.5));add(...both('ear',E,hd.er*.55,M,hd.er,.02,hd.ef||.6),...both('ear',M,hd.er,T,hd.er*.3,.015,hd.ef||.6));
 const X=ch*w*.56,l=lt,ye=H*.52,yk=H*.29,yf=H*.095,zf=z1*.6,zb=z0*.7,k=H*.02;
 add(...both('leg',[X*.85,H*.74,zf+l*.6],l*2.7,[X*1.12,ye,zf-l*.5],l*1.6,.07,.8),...both('leg',[X*1.12,ye,zf-l*.5],l*1.5,[X,yk,zf+l*.2],l*.98,.03),...both('leg',[X,yk+k,zf+l*.28],l*1.12,[X,yk-k,zf+l*.28],l*1.05,.03),...both('leg',[X,yk,zf+l*.15],l*.86,[X,yf,zf],l*.74,.02),...both('leg',[X,yf,zf],l*.98,[X,yf-k*.5,zf+l*.2],l*.9,.02),...both('hoof',[X,yf-k,zf+l*.25],l*.8,[X,l*.62,zf+l*.8],l*1.02,.012),
 ...both('leg',[X*.86,H*.76*(o.croup||1),zb+l*.2],l*3.5,[X*1.14,H*.54,zb+l*2.2],l*2.2,.08,.8),...both('leg',[X*1.14,H*.54,zb+l*2.2],l*2.1,[X,H*.335,zb-l*1.7],l*1.0,.04),...both('leg',[X,H*.36,zb-l*2.1],l*.82,[X,H*.31,zb-l*1.7],l*1.02,.02),...both('leg',[X,H*.32,zb-l*1.7],l*.92,[X,yf,zb-l*.8],l*.76,.02),...both('leg',[X,yf,zb-l*.8],l*1.0,[X,yf-k*.5,zb-l*.6],l*.92,.02),...both('hoof',[X,yf-k,zb-l*.55],l*.8,[X,l*.62,zb],l*1.02,.012));
 for(let i=1;i<o.tail.length;i++)add(P('tail',o.tail[i-1].slice(0,3),o.tail[i-1][3],o.tail[i].slice(0,3),o.tail[i][3],.02));
 for(const m of o.more||[])add(m);
 const ey=on(hd.et||.27,rs*.2,0),ew=0;return{ps,on,rs,rm,ey,d,up}};
const spots=(s,f,t)=>(x,y,z)=>n3(x*f+s,y*f*.9+s*1.7,z*f*.85+s*2.3)-t; // >0 dunkler Fleck
/* Jede Art liefert Varianten: {h Rasterweite, tri, o Skelett, coat(x,y,z,tag) -> [Farbe A, Farbe B, Maske], horn, eye} */
export const V={};
const cow=(v)=>{const calf=v===3,bull=v===2,q=calf?.62:1,H=(bull?1.45:1.36)*q,L=(bull?1.72:1.6)*q*(calf?.88:1),g=(bull?1.12:v===1?.94:1),s=[0,H*1.0+(calf?.08:.03),L*.5+.24*q],m=[0,s[1]-.25*q,s[2]+.27*q];
 const A=['#f3eee4','#efe4d2','#4a2a1a','#f3eee4'][v],B=['#2b2422','#8a4a26','#4a2a1a','#8a4a26'][v],sp=spots([5.7,8.4,0,12.9][v],1.75/q,[.45,.5,0,.5][v]),a=hex(A),b=hex(B);
 return{h:.03*(calf?.72:1),tri:3600,o:{H,L,ch:.35*q*g,be:.385*q*g*(calf?.85:1),hi:.3*q*g*(calf?.85:1),sag:.03*q,w:.82,nk:[.24*q*g,.155*q*g,[0,s[1]-.07*q,s[2]-.1*q]],lt:.06*q*(calf?1.12:1),hd:{s,m,rs:.135*q*(calf?1.1:1),rm:.098*q,mw:1.12,er:.062*q,ef:.8,eu:.42,ear:[.2*q,-.02*q,-.05*q]},tail:[[0,H*.93,-L*.5,.035*q],[0,H*.82,-L*.56,.024*q],[0,H*.5,-L*.57,.02*q],[0,H*.4,-L*.56,.05*q],[0,H*.33,-L*.56,.02*q]],
  more:bull?[P('neck',[0,H*.98,L*.3],.2,[0,H*1.0,L*.42],.17,.1,.7)]:calf?[]:[P('udder',[0,H*.48,-.42],.125,[0,H*.5,-.3],.12,.05),...both('udder',[.05,H*.4,-.38],.02,[.05,H*.36,-.38],.014,.02)]},
  horn:calf?null:{c:'#e6dcc4',l:bull?[[[.105,.09,-.02,.036],[.24,.13,.0,.03],[.31,.25,.05,.01]]]:[[[.09,.1,-.03,.026],[.18,.15,-.01,.021],[.2,.26,.03,.008]]]},eye:.02*q*(calf?1.1:1),nos:['#c99a8a',.012*q],
  coat:(x,y,z,t,K)=>{if(t==='hoof')return y<H*.055?[hex('#2f2722'),hex('#2f2722'),-1]:[a,b,-1];if(t==='udder')return[hex('#dfa798'),b,-1];if(t==='nose')return[hex(v===2?'#6a5248':'#d3a595'),b,-1];if(t==='ear')return[b,b,1];if(t==='tail')return[a,b,y<H*.47?-1:1];
   if(t==='head')return[a,b,Math.abs(x)-(.032+.03*n3(z*7+v,y*7,3))*q-(z<s[2]+.02?-.02:0)];return[a,b,t==='leg'?Math.min(sp(x,y,z)*1.2,(y-H*.45)*4):sp(x,y,z)*1.2]}}};
V.kuh=[0,1,2,3].map(cow);
const sheep=v=>{const lamb=v===3,ram=v===2,q=lamb?.55:ram?1.1:1,H=.72*q,L=.84*q*(lamb?.85:1),wo=lamb?.3:v===1?.75:1,s=[0,H*1.13,L*.5+.09*q],m=[0,s[1]-.125*q,s[2]+.17*q],F=hex(['#2b2624','#efe6d6','#4a3a30','#2b2624'][v]),W=hex(['#ece4d4','#f1ebe0','#cbb79c','#f4efe6'][v]);
 return{h:.017*(lamb?.68:1),tri:4200,wool:(x,y,z)=>{const k=ss(H*.36,H*.5,y)*(1-ss(s[2]-.13*q,s[2]-.03*q,z));const f=14/q;const a=n3(x*f+9,y*f,z*f);return k*q*wo*(.03+.03*Math.sqrt(a)+.008*n3(x*f*2,y*f*2,z*f*2))},
 o:{H,L,ch:.205*q,be:.225*q,hi:.195*q,sag:.005,w:.92,nk:[.15*q,.1*q,[0,s[1]-.04*q,s[2]-.05*q]],lt:.027*q*(lamb?1.2:1),hd:{s,m,rs:.076*q*(lamb?1.15:1),rm:.047*q,mw:.95,er:.024*q,ef:.7,eu:.02,ear:[.1*q,-.055*q,-.025*q]},tail:[[0,H*.85,-L*.5,.05*q],[0,H*.66,-L*.57,.035*q]]},
 horn:ram?{c:'#b39c78',l:[[[.05,.05,-.03,.034],[.13,.06,-.12,.032],[.19,-.04,-.12,.027],[.19,-.12,-.03,.02],[.2,-.08,.06,.012],[.23,-.02,.07,.005]]]}:null,eye:.0125*q,nos:['#1c1716',.006*q],
 coat:(x,y,z,t)=>{const face=(t==='head'||t==='nose')&&!(y>s[1]+.03*q&&z<s[2]-.01*q)||t==='ear'||(t==='leg'||t==='hoof')&&y<H*.42;const f=.72+.36*n3(x*14/q+9,y*14/q,z*14/q);return[W.map(c=>c*f),t==='hoof'&&y<H*.06?hex('#1d1816'):F,face?1:-1]}}};
V.schaf=[0,1,2,3].map(sheep);
const deer=v=>{const kid=v===2,buck=v===0,q=kid?.62:1,H=(buck?.82:.77)*q,L=.96*q*(kid?.86:1),s=[0,H*1.42,L*.5+.17*q],m=[0,s[1]-.085*q,s[2]+.175*q],a=hex(['#a4683a','#95603a','#a9683a'][v]),lt=hex('#e2c8a2');
 return{h:.0175*(kid?.68:1),tri:3600,o:{H,L,ch:.18*q,be:.165*q,hi:.165*q,sag:-.01,croup:1.03,w:.76,nk:[.12*q,(buck?.068:.057)*q,[0,s[1]-.06*q,s[2]-.06*q]],lt:.0245*q*(kid?1.12:1),hd:{s,m,rs:.068*q*(kid?1.1:1),rm:.035*q,er:.036*q,ef:.75,ear:[.075*q,.1*q,-.035*q]},tail:[[0,H*.9,-L*.48,.045*q],[0,H*.82,-L*.53,.028*q]]},
 horn:buck?{c:'#5e4a36',l:[[[.03,.055,-.02,.013],[.055,.16,-.05,.011],[.095,.27,-.02,.005]],[[.052,.15,-.048,.009],[.06,.19,.02,.0035]],[[.07,.2,-.04,.008],[.075,.27,-.1,.0035]]]}:null,eye:.0155*q,nos:['#191413',.013*q,1],
 coat:(x,y,z,t)=>{const j=.94+.12*n3(x*22,y*22,z*9);const A=a.map(c=>c*j);if(t==='hoof')return[y<H*.055?hex('#241d18'):A,lt,-1];if(t==='nose')return[hex('#cfae88'),lt,-1];if(z<-L*.47&&y>H*.6&&y<H*.98||t==='tail')return[A,hex('#f6f0e4'),1];
  if(kid&&(t==='body'||t==='leg'&&y>H*.6)&&y>H*.62){const f=15,i=Math.round(z*f),k=Math.round(y*f*1.1+(i&1)*.5),d=Math.hypot(z*f-i,y*f*1.1+(i&1)*.5-k);return[A,hex('#f3e6cf'),.26-d]}
  return[A,lt,t==='body'?(H*.6-y)*2.2:t==='leg'?-.5:t==='neck'?(z-(s[2]-.03*q))*3-.05:-1]}}};
V.reh=[0,1,2].map(deer);
const dog=v=>{const q=[1,.72,1.12][v],long=v===1,H=.56*q*(long?.72:1),L=.62*q*(long?1.25:1),g=[1,1.05,.95][v],s=[0,H*1.26+(long?.05:0),L*.5+.09*q],m=[0,s[1]-.055*q,s[2]+.155*q],A=hex(['#f4eee1','#e9c9a0','#2a2523'][v]),B=hex(['#94582b','#b8763c','#a8683a'][v]);
 return{h:.0128*q,tri:3600,o:{H,L,ch:.12*q*g,be:.1*q*g,hi:.1*q*g,sag:-.018*q,w:.8,nk:[.09*q,.064*q,[0,s[1]-.05*q,s[2]-.05*q]],lt:.021*q,hd:{s,m,rs:.073*q,rm:.038*q,mw:.95,er:.036*q,ef:.55,ear:v===2?[.012*q,.075*q,-.012*q]:[.038*q,-.105*q,.0]},tail:v===2?[[0,H*.92,-L*.48,.026*q],[0,H*.75,-L*.68,.04*q],[0,H*.6,-L*.8,.012*q]]:[[0,H*.94,-L*.48,.024*q],[0,H*1.05,-L*.66,.022*q],[0,H*1.24,-L*.78,.02*q],[0,H*1.36,-L*.78,.008*q]]},
 eye:.0125*q,nos:['#171211',.0165*q,1],coat:(x,y,z,t)=>{if(v===0){const w=t==='nose'||t==='head'&&Math.abs(x)<.012+.16*Math.max(0,z-s[2]-.06)||t==='tail'&&y>H*1.2;if(t==='head')return[A,B,(Math.abs(x)-.012-.2*Math.max(0,z-s[2]-.05))*8];if(w)return[A,B,-1];if(t==='ear')return[A,B.map(c=>c*.75),1];if(t==='leg'||t==='hoof')return[A,B,(y-H*.42)*6];if(t==='tail')return[A,B,1];return[A,B,Math.min((y-H*.62)*5,(L*.42-z)*4)+.35*(n3(z*9,x*9,y*9)-.5)]}
  if(v===1)return[A,B,t==='nose'?-1:t==='ear'?1:t==='leg'||t==='hoof'?-.2:(y-H*.62)*5];const tan=t==='nose'||t==='head'&&y<s[1]-.02*q||(t==='leg'||t==='hoof')&&y<H*.42||t==='neck'&&z>L*.5&&y<H*1.05;return[A,B,tan?.6:-.6]}}};
V.hund=[0,1,2].map(dog);
const horse=v=>{const foal=v===2,q=foal?.66:1,H=1.55*q,L=1.56*q*(foal?.78:1),s=[0,H*1.3,L*.5+.42*q],m=[0,s[1]-.36*q,s[2]+.32*q],A=hex(['#7a4524','#d9d4cb','#a86a38'][v]),D=hex(['#1f1714','#8f8a86','#5a3820'][v]),mane=[];
 for(let i=0;i<7;i++){const t=i/6,y=mix(H*1.02,s[1]+.09*q,t),z=mix(L*.33,s[2]-.1*q,Math.pow(t,.8));mane.push(P('mane',[0,y,z],.055*q,[.075*q*(i&1?1:.6),y-.17*q,z+.0*q],.022*q,.03,.8))}
 return{h:.031*(foal?.7:1),tri:4200,o:{H,L,ch:.31*q*(foal?.86:1),be:.3*q*(foal?.8:1),hi:.31*q*(foal?.82:1),sag:0,croup:1.0,w:.8,nk:[.235*q,.125*q,[0,s[1]-.11*q,s[2]-.12*q]],lt:.056*q*(foal?1.1:1),hd:{s,m,rs:.125*q,rm:.078*q,mw:.9,er:.042*q,ef:.7,ear:[.015*q,.14*q,.01*q]},tail:[[0,H*.95,-L*.5,.06*q],[0,H*.86,-L*.575,.075*q],[0,H*.7,-L*.605,.082*q],[0,H*.52,-L*.605,.075*q],[0,H*.36,-L*.59,.05*q],[0,H*.26,-L*.575,.014*q]],more:[...mane,P('mane',[0,s[1]+.11*q,s[2]-.02*q],.05*q,[0,s[1]+.02*q,s[2]+.13*q],.02*q,.03,.8)]},
 eye:.023*q,nos:['#1d1614',.013*q],coat:(x,y,z,t)=>{const j=v===1?.86+.24*n3(x*7,y*7,z*7):.95+.1*n3(x*9,y*9,z*5),a=A.map(c=>c*j);if(t==='mane'||t==='tail')return[a,D,1];if(t==='hoof')return[y<H*.06?hex('#2a2320'):hex(v===0?'#efe8dc':'#cfc4b4'),D,-1];if(t==='nose')return[a,D,.1];if(t==='leg')return[a,v===0&&y<H*.17?hex('#efe8dc'):D,(H*(v===0?.33:.24)-y)*5];if(t==='head'&&v!==1)return[a,hex('#f1ebdf'),z>s[2]+.04*q&&y>m[1]?(.03*q-Math.abs(x))*25:-1];return[a,D,-1]}}};
V.pferd=[0,1,2].map(horse);
const goat=v=>{const kid=v===2,q=kid?.6:1,H=.72*q,L=.78*q*(kid?.85:1),s=[0,H*1.27,L*.5+.13*q],m=[0,s[1]-.105*q,s[2]+.15*q],A=hex(['#f0e9db','#8a5c3a','#f0e9db'][v]),B=hex(['#5d3f2c','#2a211d','#3a2f2a'][v]),sp=spots(8.3+v*3,3.4/q,.55);
 return{h:.0165*(kid?.66:1),tri:3600,o:{H,L,ch:.175*q,be:.19*q,hi:.16*q,sag:.01,w:.82,nk:[.115*q,.075*q,[0,s[1]-.05*q,s[2]-.05*q]],lt:.026*q*(kid?1.12:1),hd:{s,m,rs:.069*q,rm:.041*q,mw:.95,er:.03*q,ef:.7,eu:.35,ear:[.095*q,-.015*q,-.02*q]},tail:[[0,H*.95,-L*.48,.03*q],[0,H*1.06,-L*.55,.022*q]],more:kid?[]:[P('beard',[0,m[1]-.05*q,m[2]-.04*q],.02*q,[0,m[1]-.17*q,m[2]-.06*q],.006*q,.02,.8)]},
 horn:kid?null:{c:'#6b5a46',l:[[[.03,.06,-.02,.02],[.05,.17,-.07,.017],[.09,.23,-.18,.011],[.13,.22,-.27,.004]]]},eye:.0125*q,nos:['#2a201c',.006*q],
 coat:(x,y,z,t)=>{if(t==='hoof')return[y<H*.055?hex('#241d18'):v===1?B:A,B,-1];if(v===0)return[A,B,t==='head'||t==='ear'||t==='neck'?1:t==='nose'?-.2:t==='beard'?1:t==='tail'?-1:(z-L*.16)*5+.3*(n3(z*8,y*8,x*8)-.5)];if(v===1)return[A,B,t==='body'?(y-H*.93)*14:t==='leg'?(H*.4-y)*6:t==='head'?(Math.abs(Math.abs(x)-.035)<.012?.3:-.3):t==='beard'||t==='tail'?1:-1];return[A,B,t==='nose'||t==='leg'&&y<H*.5?-1:t==='ear'?1:sp(x,y,z)*1.6]}}};
V.ziege=[0,1,2].map(goat);
import{W}from'./arten.mjs';Object.assign(V,W);
