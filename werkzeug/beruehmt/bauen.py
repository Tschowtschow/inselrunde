"""Berechnet beruehmt-daten.js: Verlauf und Gelände der berühmten Strecken in Originalgröße, in Kartenkoordinaten.

Aufruf im Hauptordner: pip install numpy pillow && python3 werkzeug/beruehmt/bauen.py
Mit Namen (python3 werkzeug/beruehmt/bauen.py alpe poggio) wird nur geprüft und nichts geschrieben.

verlauf.json: echte Straßen als [Breite, Länge], aus Overture Maps (© OpenStreetMap-Mitwirkende, ODbL).
Höhen: AWS Terrain Tiles (Mapzen/Tilezen, u. a. Copernicus EU-DEM, SRTM, 3DEP, Kartverket, Environment Agency). Beide Quellen müssen in der App genannt werden.
Wer mitte oder rand ändert, muss den Aufruf wiederholen und die Verbindungsstraßen in welt.js anpassen."""
import io, json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
ZELLE = 48  # Abstand der Höhenpunkte in Metern
ZOOM = 13
# mitte: Mitte des Verlaufs in der Welt. rand: Umland in m. fuss: Höhe des tiefsten Straßenpunkts über dem Meer. glatt: Glättung der Steigung in m. auf, ab: steilste Steigung und steilstes Gefälle der echten Straße, denn an Tunneln und Felskanten zeigen die Höhendaten den Berg darüber
ORTE = {
    'trollstigen': dict(name='Trollstigen', mitte=(-16700, -21100), rand=1200, fuss=8, glatt=55, auf=0.12, ab=0.02),
    'alpe': dict(name="Alpe d'Huez", mitte=(-15200, 12600), rand=1200, fuss=10, glatt=55, auf=0.13, ab=0.02),
    'sacalobra': dict(name='Sa Calobra', mitte=(-7400, 9900), rand=1200, fuss=5, glatt=55, meer=1, knoten=(9150, 9525), auf=0.11, ab=0.02),
    'poggio': dict(name='Poggio', mitte=(-6500, 16000), rand=900, fuss=6, glatt=45, meer=1, auf=0.13, ab=0.03),
    'flandern': dict(name='Flandern', mitte=(9000, 700), rand=700, fuss=8, glatt=24, auf=0.19, ab=0.12),
    'glockner': dict(name='Großglockner', mitte=(-11500, -29000), rand=1300, fuss=10, glatt=55, auf=0.13, ab=0.02),
    'wuling': dict(name='Wuling', mitte=(24250, -22500), rand=1200, fuss=60, glatt=55, auf=0.16, ab=0.06),
    'ventoux': dict(name='Mont Ventoux', mitte=(20000, -13550), rand=1100, fuss=140, glatt=55, auf=0.12, ab=0.02),
    'haleakala': dict(name='Haleakalā', mitte=(26000, -13500), rand=1100, fuss=100, glatt=55, auf=0.1, ab=0.02),
    'tourmalet': dict(name='Tourmalet', mitte=(-24000, 8500), rand=1200, fuss=10, glatt=55, auf=0.12, ab=0.02),
    'angliru': dict(name='Angliru', mitte=(-24000, 14200), rand=1200, fuss=10, glatt=45, auf=0.22, ab=0.06),
    'galibier': dict(name='Galibier', mitte=(-15500, 20000), rand=1200, fuss=10, glatt=55, auf=0.12, ab=0.02),
    'stelvio': dict(name='Stelvio', mitte=(1000, 19500), rand=1200, fuss=10, glatt=55, auf=0.13, ab=0.02),
    'mortirolo': dict(name='Mortirolo', mitte=(8000, 19500), rand=1200, fuss=10, glatt=45, auf=0.18, ab=0.02),
    'pordoi': dict(name='Passo Pordoi', mitte=(15000, 18000), rand=1200, fuss=10, glatt=55, auf=0.1, ab=0.02),
    'zoncolan': dict(name='Zoncolan', mitte=(23000, 17000), rand=1200, fuss=10, glatt=45, auf=0.2, ab=0.02),
    'teide': dict(name='Teide', mitte=(29500, -750), rand=1100, fuss=60, glatt=55, auf=0.1, ab=0.08),
    'champs': dict(name='Champs-Élysées', mitte=(9500, 6500), rand=600, fuss=8, glatt=40, auf=0.05, ab=0.05),
    'arenberg': dict(name='Wald von Arenberg', mitte=(13000, 11750), rand=600, fuss=8, glatt=60, auf=0.02, ab=0.02),
    'boxhill': dict(name='Box Hill', mitte=(-1250, 4500), rand=600, fuss=8, glatt=35, auf=0.11, ab=0.02),
}

_kachel = {}


def kachel(x, y):
    if (x, y) not in _kachel:
        weg = os.path.join('/tmp/hoehen', f'{ZOOM}-{x}-{y}.png')
        if not os.path.exists(weg):
            os.makedirs('/tmp/hoehen', exist_ok=True)
            d = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png', timeout=60).read()
            with open(weg, 'wb') as f:
                f.write(d)
        a = np.asarray(Image.open(weg).convert('RGB')).astype(float)
        _kachel[x, y] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return _kachel[x, y]


def hoehen(la, lo):
    """Höhe an vielen Stellen, zwischen den Bildpunkten gemittelt"""
    n = 2 ** ZOOM * 256
    X = (lo + 180) / 360 * n - .5
    Y = (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n - .5
    i, j = np.floor(X).astype(int), np.floor(Y).astype(int)
    alle = {(int(a) // 256, int(b) // 256) for a, b in {(p // 256 * 256, q // 256 * 256) for p, q in zip(np.r_[i.ravel(), i.ravel() + 1], np.r_[j.ravel(), j.ravel() + 1])}}
    with ThreadPoolExecutor(8) as e:
        list(e.map(lambda k: kachel(*k), alle))
    def px(a, b):
        o = np.empty(a.shape)
        for k in alle:
            m = (a // 256 == k[0]) & (b // 256 == k[1])
            o[m] = kachel(*k)[b[m] % 256, a[m] % 256]
        return o
    u, v = X - i, Y - j
    return (px(i, j) * (1 - u) + px(i + 1, j) * u) * (1 - v) + (px(i, j + 1) * (1 - u) + px(i + 1, j + 1) * u) * v


def glaetten(a, s):
    """Gauß-Glättung, an den Enden gespiegelt, damit Anfang und Ende bleiben"""
    r = max(1, int(s * 3))
    w = np.exp(-(np.arange(-r, r + 1) / s) ** 2 / 2)
    w /= w.sum()
    r = min(r, len(a) - 1)
    w = w[len(w) // 2 - r:len(w) // 2 + r + 1] / w[len(w) // 2 - r:len(w) // 2 + r + 1].sum()
    b = np.r_[2 * a[0] - a[r:0:-1], a, 2 * a[-1] - a[-2:-r - 2:-1]]
    return np.convolve(b, w, 'valid')


def strecke(P, schritt):
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
    n = max(2, round(s[-1] / schritt))
    t = np.linspace(0, s[-1], n + 1)
    return np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])], s[-1]


def radius(P, k):
    a, b = P[k:-k] - P[:-2 * k], P[2 * k:] - P[k:-k]
    w = np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1)))
    return np.hypot(*a.T) / np.maximum(w, 1e-9)


def entzerren(P, frei, knoten):
    """Schiebt Fahrbahnen auseinander, die sich sonst berühren würden, und rundet Knicke. Eine Feder hält jeden Punkt nahe an seiner echten Stelle"""
    P, _ = strecke(P, 6)
    P = np.c_[glaetten(P[:, 0], 1.2), glaetten(P[:, 1], 1.2)]
    echt, n = P.copy(), len(P)
    i, j = np.triu_indices(n, 7)
    nur = np.hypot(*(P[i] - P[j]).T) < 60  # weiter entfernte Paare kommen sich nie nahe
    if knoten:
        nur &= ~((i * 6 > knoten[0]) & (j * 6 < knoten[1]))
    i, j = i[nur], j[nur]
    # In der Kehre selbst dürfen sich die Fahrbahnen nähern, erst nach einem Halbkreis gilt der volle Abstand
    soll = np.minimum(frei, (j - i) * 6 * 2 / np.pi * .8)
    for _ in range(160):
        d = P[i] - P[j]
        l = np.maximum(np.hypot(*d.T), .1)
        nah = l < soll
        zug = (echt - P) * .04
        if nah.any():
            f = d[nah] / l[nah, None] * ((soll[nah] - l[nah]) * .3)[:, None]
            z, sch = np.zeros(n), np.zeros_like(P)
            np.add.at(sch, i[nah], f), np.add.at(sch, j[nah], -f), np.add.at(z, i[nah], 1), np.add.at(z, j[nah], 1)
            zug += sch / np.maximum(z, 1)[:, None]
        eng = np.convolve(np.r_[False, False, radius(P, 2) < 9.5, False, False], np.ones(5), 'same') > 0
        mitte = np.zeros_like(P)
        mitte[1:-1] = (P[:-2] + P[2:]) / 2 - P[1:-1]
        # erst glätten, dann fast ganz zurück: so schrumpfen die Kehren nicht (Taubin)
        zug += mitte * np.where(eng, .5, .1)[:, None]
        zug[[0, -1]] = 0
        P = P + zug
    return P


def ausduennen(Q, fehler, weit):
    """Nur so viele Stützpunkte wie nötig (Douglas-Peucker), aber mindestens alle `weit` Punkte einer"""
    halten = {0, len(Q) - 1, *range(0, len(Q), weit)}
    stapel = sorted(halten)
    stapel = list(zip(stapel, stapel[1:]))
    while stapel:
        a, b = stapel.pop()
        if b - a < 2:
            continue
        p, q = Q[a], Q[b]
        t = np.linspace(0, 1, b - a + 1)[1:-1, None]
        d = np.linalg.norm((Q[a + 1:b] - (p + (q - p) * t)) * [1, 1, 2], axis=1)
        k = int(d.argmax())
        if d[k] > fehler:
            m = a + 1 + k
            halten.add(m)
            stapel += [(a, m), (m, b)]
    return Q[sorted(halten)]


def wendeplatz(E, y, vorn):
    """Kreis zum Wenden an einem Ende. Die Straße mündet im rechten Winkel, sein Platz darf keine andere Kehre berühren"""
    R = 55
    e, i = (E[0], 15) if vorn else (E[-1], -16)
    u = e - E[i]
    w0 = math.atan2(u[1], u[0])
    rest = E[30:] if vorn else E[:-30]
    beste = None
    for g in sorted(np.radians(np.arange(-80, 81, 10)), key=abs):
        m = e + R * np.array([math.cos(w0 + g), math.sin(w0 + g)])
        frei = np.hypot(*(rest - m).T).min() - R
        wert = min(frei, 60) - abs(g) * 12
        if beste is None or wert > beste[0]:
            beste = (wert, m, frei)
    m = beste[1]
    a = math.atan2(*(e - m)[::-1])
    h = float(y[0] if vorn else y[-1])
    return [[round(float(m[0] + R * math.cos(a + k * math.pi / 8)), 1), round(float(m[1] + R * math.sin(a + k * math.pi / 8)), 1), round(h, 1)] for k in range(16)], beste[2]


def packen(H):
    """Höhen als Unterschiede zum linken Nachbarn, ein Zeichen je Punkt, große Sprünge als drei Zeichen"""
    o = []
    for z in H:
        vor = 0
        for v in z:
            d = int(v) - vor
            vor = int(v)
            if -44 <= d <= 44:
                o.append(chr(d + 80))
            else:
                d += 4000
                o.append('~' + chr(d // 80 + 40) + chr(d % 80 + 40))
    # " und \ kommen nicht vor: 36 bis 124 ohne 92, das für 12 stünde
    return ''.join(o).replace('\\', '!')


def bauen(id, q, roh):
    P = np.array(roh[id], float)
    f = 111320 * math.cos(math.radians(P[:, 0].mean()))
    m = (P.min(0) + P.max(0)) / 2
    cx, cz = q['mitte']
    geo = lambda x, z: (m[0] - (z - cz) / 110570, m[1] + (x - cx) / f)
    W = np.c_[cx + (P[:, 1] - m[1]) * f, cz - (P[:, 0] - m[0]) * 110570]
    halb = (W.max(0) - W.min(0)) / 2 + q['rand']
    W, lang = strecke(W, 6)
    E = entzerren(W, 22, q.get('knoten'))
    # Höhe an der echten Stelle, nicht an der verschobenen
    y = hoehen(*geo(*W.T))
    y = np.interp(np.linspace(0, 1, len(E)), np.linspace(0, 1, len(y)), y)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(E, axis=0).T))]
    E, neu = strecke(E, 6)
    y = np.interp(np.linspace(0, neu, len(E)), s, y)
    if q.get('knoten'):
        a, b = [int(k / lang * (len(y) - 1)) for k in q['knoten']]
        a -= 25
        y[a:b + 1] = np.linspace(y[a], y[b], b - a + 1)
    y = glaetten(y, q['glatt'] / 6)
    l = np.r_[0, np.cumsum(np.hypot(*np.diff(E, axis=0).T))]
    # zu steile Stücke strecken: Mittel aus der kleinsten Hülle darüber und der größten darunter
    hi, lo, auf, ab = y.copy(), y.copy(), q['auf'], q['ab']
    for k in range(1, len(y)):
        s = l[k] - l[k - 1]
        hi[k], lo[k] = max(hi[k], hi[k - 1] - s * ab), min(lo[k], lo[k - 1] + s * auf)
    for k in range(len(y) - 2, -1, -1):
        s = l[k + 1] - l[k]
        hi[k], lo[k] = max(hi[k], hi[k + 1] - s * auf), min(lo[k], lo[k + 1] + s * ab)
    y = glaetten((hi + lo) / 2, 4)
    null = y.min() - q['fuss']
    y -= null
    # Gelände
    nx, nz = [int(2 * h // ZELLE) + 2 for h in halb]
    x0, z0 = round(cx - (nx - 1) * ZELLE / 2), round(cz - (nz - 1) * ZELLE / 2)
    X, Z = np.meshgrid(x0 + np.arange(nx) * ZELLE, z0 + np.arange(nz) * ZELLE)
    H = np.mean([hoehen(*geo(X + a, Z + b)) for a in (-12, 12) for b in (-12, 12)], 0) - null
    if q.get('meer'):
        H = np.where(H + null < .6, np.clip(H, -16, -5), np.maximum(H, 2.5))
    else:  # Täler unter dem Fuß der Straße laufen flach aus, statt unter das Meer zu fallen
        b = 4.5
        H = np.where(H < b + 12, b + 12 * np.exp((H - b - 12) / 12), H)
    fein = 4 if H.max() - H.min() < 300 else 1
    r = radius(E, 2)
    st = np.diff(y) / np.maximum(np.diff(l), .1)
    D = np.hypot(E[:, None, 0] - E[None, :, 0], E[:, None, 1] - E[None, :, 1])
    i, j = np.triu_indices(len(E), 22)
    weg = np.hypot(*(np.interp(np.linspace(0, 1, 200), np.linspace(0, 1, len(E)), E[:, k]) - np.interp(np.linspace(0, 1, 200), np.linspace(0, 1, len(W)), W[:, k]) for k in (0, 1)))
    print(f"{q['name']:18} {l[-1] / 1000:5.1f} km ({lang / 1000:.1f})  hm {np.maximum(np.diff(y), 0).sum():5.0f}  max {st.max() * 100:4.1f} % min {st.min() * 100:5.1f} %  Radius {r.min():4.0f} m  Parallele {D[i, j].min():4.0f} m  Versatz {weg.max():3.0f} m  Gelände bis {H.max():4.0f} m  {nx}x{nz}")
    tal, f1 = wendeplatz(E, y, True)
    gipfel, f2 = wendeplatz(E, y, False)
    if min(f1, f2) < 25:
        print('   Wendeplatz eng:', round(f1), round(f2))
    Q = ausduennen(np.c_[E, y][13:-13], .5, 11)  # die Enden formt die Einmündung
    return dict(id=id, name=q['name'], x=x0, z=z0, nx=nx, nz=nz, d=ZELLE, fein=fein, meer=q.get('meer', 0), rand=q['rand'], tal=tal, gipfel=gipfel,
                pts=[[round(float(a), 1), round(float(b), 1), round(float(c), 1)] for a, b, c in Q], h=packen(np.round(H * fein).astype(int)))


if __name__ == '__main__':
    roh = json.load(open(os.path.join(HIER, 'verlauf.json')))
    nur = sys.argv[1:]
    alle = [bauen(k, ORTE[k], roh) for k in ORTE if not nur or k in nur]
    if not nur:
        with open('beruehmt-daten.js', 'w', encoding='utf-8') as f:
            f.write('/* Erzeugt von werkzeug/beruehmt/bauen.py, nicht von Hand ändern. Straßen © OpenStreetMap-Mitwirkende (ODbL), Höhen: Terrain Tiles (Mapzen) */\nself.BERUEHMT_DATEN=[\n')
            f.write(',\n'.join(json.dumps(a, ensure_ascii=False, separators=(',', ':')) for a in alle))
            f.write('];\n')
        print(os.path.getsize('beruehmt-daten.js') // 1024, 'KB')
