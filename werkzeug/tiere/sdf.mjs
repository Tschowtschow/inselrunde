/* Rechenhilfen für backen.mjs: Rundkegel als Abstandsfunktion, weich verschmolzen, und daraus ein Netz (Surface Nets) */
export const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
export const n3=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u*=u*(3-2*u);v*=v*(3-2*v);w*=w*(3-2*w);let r=0;for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++)r+=(a?u:1-u)*(b?v:1-v)*(c?w:1-w)*hash(i+a,j+b,k+c);return r};
// Rundkegel, x gestaucht um sx
export const P=(tag,a,ra,b,rb,k=.05,sx=1)=>({tag,a,b,ra,rb,k,sx});
export const both=(tag,a,ra,b,rb,k,sx)=>[1,-1].map(s=>({...P(tag,[a[0]*s,a[1],a[2]],ra,[b[0]*s,b[1],b[2]],rb,k),sx:sx||1}));
export const dist=(p,x,y,z)=>{const c=(p.a[0]+p.b[0])/2,X=c+(x-c)/p.sx;const bx=p.b[0]-p.a[0],by=p.b[1]-p.a[1],bz=p.b[2]-p.a[2],px=X-p.a[0],py=y-p.a[1],pz=z-p.a[2],t=cl((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz+1e-9),0,1);return(Math.sqrt((px-bx*t)**2+(py-by*t)**2+(pz-bz*t)**2)-mix(p.ra,p.rb,t))*Math.min(1,p.sx*1.0)};
export const field=(ps,wool)=>(x,y,z)=>{let d=1e3;for(const p of ps){const e=dist(p,x,y,z),k=p.k,h=cl(.5+.5*(d-e)/k,0,1);d=mix(d,e,h)-k*h*(1-h)}return wool?d-wool(x,y,z):d};
export const tagAt=(ps,x,y,z)=>{let m=1e9,t;for(const p of ps){const e=dist(p,x,y,z);if(e<m){m=e;t=p}}return t};
export const nets=(f,lo,hi,h)=>{const N=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),[A,B,C]=N,g=new Float32Array(A*B*C),id=(i,j,k)=>i+A*(j+B*k);
 for(let k=0;k<C;k++)for(let j=0;j<B;j++)for(let i=0;i<A;i++)g[id(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const v=[],ix=[],m=new Int32Array(A*B*C).fill(-1);
 for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){let s=0,c=0,X=0,Y=0,Z=0;const q=[];for(let a=0;a<8;a++){const d=g[id(i+(a&1),j+(a>>1&1),k+(a>>2))];q.push(d);if(d<0)c++}if(!c||c===8)continue;
  for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)&&(q[a]<0)!==(q[a|b]<0)){const t=q[a]/(q[a]-q[a|b]);X+=(a&1)+(b===1?t:0);Y+=(a>>1&1)+(b===2?t:0);Z+=(a>>2)+(b===4?t:0);s++}
  m[id(i,j,k)]=v.length/3;v.push(lo[0]+(i+X/s)*h,lo[1]+(j+Y/s)*h,lo[2]+(k+Z/s)*h)}
 for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const a=g[id(i,j,k)]<0;for(const[d,u,w]of[[[1,0,0],[0,1,0],[0,0,1]],[[0,1,0],[0,0,1],[1,0,0]],[[0,0,1],[1,0,0],[0,1,0]]]){if(a===g[id(i+d[0],j+d[1],k+d[2])]<0)continue;const M=(x,y)=>m[id(i-u[0]*x-w[0]*y,j-u[1]*x-w[1]*y,k-u[2]*x-w[2]*y)];const q=[M(1,1),M(0,1),M(0,0),M(1,0)];if(!a)q.reverse();ix.push(q[0],q[1],q[2],q[0],q[2],q[3])}}
 return{v,ix}};
export const hex=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<.04045?c/12.92:((c+.055)/1.055)**2.4});
