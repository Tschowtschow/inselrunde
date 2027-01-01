"""Übernimmt Assets ins Spiel: GLB -> v3/<gruppe>.bin, PNG/JPG -> v3/<gruppe>-<name>-f.webp und -n.webp, Verzeichnis v3/verzeichnis.json und je Gruppe v3/<gruppe>.json.
   Das Spiel lädt nur die Dateien je Gruppe. verzeichnis.json behält zusätzlich die Herkunft und wird von ihm nicht geladen.
   python3 -I werkzeug/assets/uebernehmen.py <Asset-Repository> <CC0-Ordner> [Gruppe ...]      braucht Pillow und numpy
   Das Spiel lädt nur, was hier entsteht, nie direkt aus dem Asset-Repository. Quelle, Commit und Prüfsumme jeder Datei stehen im Verzeichnis.
   Formen: je Material ein Netz, gleiche Punkte verschweißt. Punkt = 20 Byte: Lage i16x3 + frei, Richtung i8x3 + frei, uv f16x2 -> hier f32 als i16 mit Maßstab, Farbe u8x4.
   Je Gruppe eine Datei liste-<gruppe>.json: formen: Name -> [Dateien der LOD-Stufen]; bilder: Name -> {f: Farbe, n: Normale, r: Rauheit, rau: fester Wert, a: 1 = Alpha behalten, g: [Breite, Höhe], karten: JSON der Felder}; anker: Name -> JSON der Astpunkte.
   Materialnamen stehen im Verzeichnis (stoffe). Farbe ohne Textur steckt in der Farbe der Punkte. .bin.gz ist dieselbe Datei gepackt, der Lader nimmt sie, wo der Browser entpacken kann.
   Bild -n: R,G Normale (OpenGL), B Rauheit. Die Tiefe der Normale rechnet der Shader aus."""
import json,struct,sys,os,hashlib,subprocess,gzip
import numpy as np
from PIL import Image
REPO,CC0,*NUR=sys.argv[1:];HIER=os.path.dirname(os.path.abspath(__file__));ZIEL=os.path.join(HIER,'../../v3')
L={g:json.load(open(os.path.join(HIER,f'liste-{g}.json'))) for g in sorted(f[6:-5] for f in os.listdir(HIER) if f.startswith('liste-') and f.endswith('.json'))};vz=os.path.join(ZIEL,'verzeichnis.json');V=json.load(open(vz)) if os.path.exists(vz) else {}
commit=subprocess.run(['git','-C',REPO,'rev-parse','HEAD'],capture_output=True,text=True,check=True).stdout.strip()
pfad=lambda p:os.path.join(CC0,p[4:]) if p.startswith('cc0:') else os.path.join(REPO,p)
sha=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()[:16]
TYP={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def glb(p):
    b=open(p,'rb').read();assert b[:4]==b'glTF',p;n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bi=b[20+n+8:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(TYP[a['componentType']]);k=N[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or t.itemsize*k
        if s==t.itemsize*k:r=np.frombuffer(bi,t,a['count']*k,o).reshape(-1,k)
        else:r=np.stack([np.frombuffer(bi,t,k,o+q*s) for q in range(a['count'])])
        r=r.astype('f8')
        return r/np.iinfo(t).max if a.get('normalized') else r
    out=[];stoffe=[m.get('name','').lower() for m in j.get('materials',[])];roh=[None if 'baseColorTexture' in m.get('pbrMetallicRoughness',{}) else m.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3] for m in j.get('materials',[])]
    def matrix(k):
        if 'matrix' in k:return np.array(k['matrix'],'f8').reshape(4,4).T
        x,y,z,w=k.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
        M=np.eye(4);M[:3,:3]=R*np.array(k.get('scale',[1,1,1]));M[:3,3]=k.get('translation',[0,0,0]);return M
    def geh(i,M):
        k=j['nodes'][i];M=M@matrix(k)
        if 'mesh' in k:netz(j['meshes'][k['mesh']],M)
        for c in k.get('children',[]):geh(c,M)
    def netz(m,M):
        for q in m['primitives']:
            A=q['attributes'];P=acc(A['POSITION'])@M[:3,:3].T+M[:3,3];I=acc(q['indices']).astype('i8').ravel() if 'indices' in q else np.arange(len(P))
            U=acc(A['TEXCOORD_0']) if 'TEXCOORD_0' in A else np.zeros((len(P),2));C=acc(A['COLOR_0'])[:,:3] if 'COLOR_0' in A else np.ones((len(P),3));t=q.get('material',0)
            if t<len(roh) and roh[t]:C=C*np.array(roh[t])
            out.append((t,P,acc(A['NORMAL'])@np.linalg.inv(M[:3,:3]),U,C,I))
    for i in j['scenes'][j.get('scene',0)]['nodes']:geh(i,np.eye(4))
    # gleiche Materialien zusammenlegen, sonst kostet jeder Knoten einen Zeichenaufruf
    je={}
    for t,P,Nn,U,C,I in out:je.setdefault(t,[]).append((P,Nn,U,C,I))
    out=[]
    for t,l in je.items():
        o=np.cumsum([0]+[len(x[0]) for x in l]);out.append((t,*[np.concatenate([x[k] for x in l]) for k in range(4)],np.concatenate([x[4]+o[n] for n,x in enumerate(l)])))
    out=[(*x,stoffe) for x in out]
    return out
def form(p,buf):
    teile=[]
    for mat,P,Nn,U,C,I,stoffe in glb(p):
        lo,hi=P.min(0),P.max(0);mp=max(np.abs(P).max(),1e-6)/32767;mu=max(np.abs(U).max(),1e-6)/32767
        r=np.zeros(len(P),dtype=[('p','<i2',3),('_','<i2'),('n','i1',4),('u','<i2',2),('c','u1',4)])
        r['p']=np.round(P/mp);l=np.linalg.norm(Nn,axis=1,keepdims=True);r['n'][:,:3]=np.round(Nn/np.maximum(l,1e-9)*127);r['u']=np.round(U/mu);r['c'][:,:3]=np.round(np.clip(C,0,1)*255);r['c'][:,3]=255
        u,inv=np.unique(r.view('V20').ravel(),return_inverse=True);idx=inv.ravel()[I].reshape(-1,3);idx=idx[(idx[:,0]!=idx[:,1])&(idx[:,1]!=idx[:,2])&(idx[:,0]!=idx[:,2])]
        # Punkte in der Reihenfolge ihrer ersten Verwendung, das hilft dem Cache der Grafikkarte
        f=idx.ravel();erst=np.unique(f,return_index=True);ord_=erst[0][np.argsort(erst[1])];neu=np.empty(len(u),'i8');neu[ord_]=np.arange(len(ord_));u=u[ord_];idx=neu[idx]
        assert len(u)<65536
        while len(buf)%4:buf.append(0)
        o=len(buf);buf.extend(u.tobytes());i=len(buf);buf.extend(idx.astype('<u2').tobytes())
        teile.append({'m':mat,**({'s':stoffe[mat]} if mat<len(stoffe) and stoffe[mat] else {}),'o':o,'v':len(u),'i':i,'d':int(len(idx)),'mp':mp,'mu':mu})
    return teile
def bild(name,b,g):
    W=tuple(b['g']);q=[b['f']];im=Image.open(pfad(b['f']));alpha=b.get('a') and im.mode in('RGBA','LA','P')
    im=im.convert('RGBA' if alpha else 'RGB').resize(W,Image.LANCZOS) if not alpha else rgba(im.convert('RGBA'),W);d=f'{g}-{name}-f.webp';im.save(os.path.join(ZIEL,d),quality=b.get('q',84),method=6,alpha_quality=92,exact=True);o={'f':d,'g':list(W)}
    if 'n' in b:
        q.append(b['n']);n=np.array(Image.open(pfad(b['n'])).convert('RGB').resize(W,Image.LANCZOS));r=np.full(n.shape[:2],round(255*b.get('rau',.85)),'u1')
        if 'r' in b:q.append(b['r']);r=np.array(Image.open(pfad(b['r'])).convert('L').resize(W,Image.LANCZOS))
        n[:,:,2]=r;d=f'{g}-{name}-n.webp';Image.fromarray(n).save(os.path.join(ZIEL,d),quality=b.get('qn',84),method=6,use_sharp_yuv=True);o['n']=d
    if 'karten' in b:
        k=json.load(open(pfad(b['karten'])));q.append(b['karten']);o['karten']=[{'name':c['name'],'uv':c['uv'],'fuss':c['pivotLocal'],'m':c['cardSizeMeters']} for c in k['cards']]
    o['quelle']={p:sha(pfad(p)) for p in q};return o
def rgba(im,W): # Farbe unter durchsichtigen Pixeln bleibt erhalten: Kanäle einzeln verkleinern
    return Image.merge('RGBA',[c.resize(W,Image.LANCZOS) for c in im.split()])
os.makedirs(ZIEL,exist_ok=True)
for g,e in L.items():
    if NUR and g not in NUR:continue
    buf=bytearray();E={'commit':commit,'formen':{},'bilder':{}}
    for n,fs in e['formen'].items():E['formen'][n]={'lod':[form(pfad(f),buf) for f in fs],'quelle':{f:sha(pfad(f)) for f in fs}}
    for n,b in e['bilder'].items():E['bilder'][n]=bild(n,b,g)
    if 'anker' in e:E['anker']={n:[[round(x,3) for x in a['position']+a['direction']] for a in json.load(open(pfad(p)))['anchors']] for n,p in e['anker'].items()}
    if buf:open(os.path.join(ZIEL,g+'.bin'),'wb').write(buf);open(os.path.join(ZIEL,g+'.bin.gz'),'wb').write(gzip.compress(bytes(buf),9,mtime=0));E['bin']=[g+'.bin',hashlib.sha256(buf).hexdigest()[:8]]
    for b in E['bilder'].values():b['v']=hashlib.sha256(b''.join(open(os.path.join(ZIEL,b[k]),'rb').read() for k in('f','n') if k in b)).hexdigest()[:8]
    V[g]=E;print(g,'bin',round(len(buf)/1e6,2),'MB, Bilder',round(sum(os.path.getsize(os.path.join(ZIEL,b[k])) for b in E['bilder'].values() for k in('f','n') if k in b)/1e6,2),'MB')
json.dump(V,open(vz,'w'),ensure_ascii=False,separators=(',',':'))


# Je Gruppe eine Datei ohne Herkunft (quelle, commit) für das Spiel. Ihre Fassungen stehen im Lader, sonst nimmt der Browser die alte
import re
H={}
for g,E in V.items():
    K={k:v for k,v in E.items() if k!='commit'}
    for art in('formen','bilder'):K[art]={n:{k:v for k,v in e.items() if k!='quelle'} for n,e in E[art].items()}
    ziel=os.path.join(ZIEL,g+'.json');json.dump(K,open(ziel,'w'),ensure_ascii=False,separators=(',',':'));H[g]=sha(ziel)[:8]
js=os.path.join(HIER,'../../v3-assets.js');s=open(js).read();open(js,'w').write(re.sub(r"hole\.v=\{[^}]*\}","hole.v={"+",".join(f"{g}:'{h}'" for g,h in H.items())+"}",s))
