"""雕花鏡框的算圖。先把花紋做成高低起伏的浮雕（高度圖），再用同一個光源打光，所以亮面、暗面和陰影一致。
全部由程式的曲線產生，沒有外部素材。輸出每種花紋一張拼圖（webp，3 倍解析度）和切片位置（json）。
單位是 css px；X 是算圖時每 css px 的點數，OUT 是輸出的倍率。用法：python3 carve.py <輸出資料夾> [種類]"""
import sys, json, math, pathlib
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
OUT, SS = 3, 3
X = OUT * SS
B, C, D = 12, 62, 24          # 框寬、角的大小、邊條的深度（含花邊與陰影）
pi, sin, cos = math.pi, math.sin, math.cos

class Relief:
    """w x h 的浮雕。h 高度、a 有沒有材質（花邊的洞是 0）"""
    def __init__(s, w, h, ox=0, oy=0):
        s.w, s.h_, s.ox, s.oy = w, h, ox, oy
        s.W, s.H = round(w * X), round(h * X)
        s.z = np.zeros((s.H, s.W)); s.a = np.zeros((s.H, s.W), bool); s.en = np.zeros((s.H, s.W))
        s.yy, s.xx = np.mgrid[0:s.H, 0:s.W]; s.xx = (s.xx + .5) / X - ox; s.yy = (s.yy + .5) / X - oy
    def box(s, pts, m=1):
        p = np.asarray(pts); x0 = max(0, int((p[:, 0].min() + s.ox - m) * X)); x1 = min(s.W, int((p[:, 0].max() + s.ox + m) * X) + 1); y0 = max(0, int((p[:, 1].min() + s.oy - m) * X)); y1 = min(s.H, int((p[:, 1].max() + s.oy + m) * X) + 1)
        return (slice(y0, y1), slice(x0, x1)) if x1 > x0 and y1 > y0 else None
    def mask(s, pts, b):
        im = Image.new('1', (b[1].stop - b[1].start, b[0].stop - b[0].start)); ImageDraw.Draw(im).polygon([((x + s.ox) * X - b[1].start, (y + s.oy) * X - b[0].start) for x, y in pts], fill=1); return np.array(im)
    def put(s, b, m, z): s.z[b] = np.where(m & (z > s.z[b]), z, s.z[b]); s.a[b] |= m
    def dome(s, pts, base, amp, r=None, groove=None, tilt=None):
        """一塊鼓起的形狀。r 是邊緣圓角的寬度；groove 是刻在上面的線；tilt 讓一端翹起"""
        b = s.box(pts)
        if not b: return
        m = s.mask(pts, b)
        if not m.any(): return
        d = nd.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1] / X; r = r or max(.2, d.max()); t = np.clip(d / r, 0, 1); z = base + amp * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
        if tilt: (ax, ay), (bx, by), k = tilt; L = (bx - ax) ** 2 + (by - ay) ** 2 or 1; z = z + k * np.clip(((s.xx[b] - ax) * (bx - ax) + (s.yy[b] - ay) * (by - ay)) / L, 0, 1.2)
        if groove:
            im = Image.new('L', (m.shape[1], m.shape[0]), 0); dr = ImageDraw.Draw(im)
            for line, wd in groove: dr.line([((x + s.ox) * X - b[1].start, (y + s.oy) * X - b[0].start) for x, y in line], fill=255, width=max(1, round(wd * X)))
            z = z - amp * .55 * nd.gaussian_filter(np.array(im) / 255., .09 * X) * m
        s.put(b, m, z)
    def ball(s, x, y, r, base, sq=1):
        b = s.box([(x - r, y - r), (x + r, y + r)], .3)
        if not b: return
        q = ((s.xx[b] - x) ** 2 + (s.yy[b] - y) ** 2) / r ** 2; s.put(b, q < 1, base + sq * r * np.sqrt(np.clip(1 - q, 0, 1)))
    def tube(s, pts, wide, base, amp=None, groove=0, twist=0):
        """粗細會變的圓管或緞帶"""
        p = np.asarray(pts, float); g = np.gradient(p, axis=0); n = np.stack([-g[:, 1], g[:, 0]], 1) / (np.hypot(g[:, 0], g[:, 1])[:, None] + 1e-9); t = np.linspace(0, 1, len(p)); w = np.array([wide(k) if callable(wide) else wide for k in t])[:, None] / 2
        poly = np.concatenate([p + n * w, (p - n * w)[::-1]]); mx = float(w.max()); gl = [(p + n * w * k, .16) for k in ([-.45, .45] if groove == 2 else [0])] if groove else None
        s.dome(poly.tolist(), base, amp if amp is not None else mx * 1.1, mx, gl)

# ---------- 曲線 ----------
def bez(a, b, c, d, n=40):
    t = np.linspace(0, 1, n)[:, None]; a, b, c, d = map(np.array, (a, b, c, d)); return ((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d)
def spiral(x, y, r, a0, turns, sgn, end=.16, n=70):
    t = np.linspace(0, 1, n); rr = r * (1 - (1 - end) * t ** .85); a = a0 + sgn * turns * 2 * pi * t; return np.stack([x + rr * np.cos(a), y + rr * np.sin(a)], 1)
def drop(x, y, a, L, W, bend=0, sharp=1.0, n=18):
    """水滴形的小葉，回傳外形和中脈"""
    t = np.linspace(0, 1, n); w = W * np.sin(pi * t ** .62) ** sharp; v = bend * L * t ** 2; ca, sa = cos(a), sin(a)
    f = lambda u, q: np.stack([x + u * ca - q * sa, y + u * sa + q * ca], 1); return np.concatenate([f(L * t, v + w), f(L * t, v - w)[::-1]]).tolist(), f(L * t[1:-2], v[1:-2]).tolist()
def leaf(R, sp, W, base, amp, lobes=5, side=0, rise=0):
    """莨苕葉：沿著葉脊 sp 由尖到根一片一片疊上小葉，每片都有自己的脈"""
    p = np.asarray(sp); n = len(p); g = np.gradient(p, axis=0)
    env = lambda t: (sin(pi * min(1, t ** .75 * .86 + .1))) ** .8
    for i in range(lobes, -1, -1):
        t = (i + .15) / (lobes + .6); k = min(n - 1, int(t * n)); a = math.atan2(g[k][1], g[k][0]); w = W * env(t); L = w * 1.35
        for s in (-1, 1):
            if side and s != side and i % 2: continue
            o, v = drop(p[k][0], p[k][1], a + s * (1.02 - .42 * t), L, w * .43, -s * .2); z = base + rise * t; R.dome(o, z, amp * (.75 + .25 * (1 - t)), max(.18, w * .28), [(v, .13)])
    k = int(n * .8); a = math.atan2(g[-1][1], g[-1][0]); o, v = drop(p[k][0], p[k][1], a, W * .95, W * .3); R.dome(o, base + rise, amp, W * .26, [(v, .13)])
    R.tube(p, lambda t: W * (.34 - .24 * t), base + rise * .4, amp * 1.25)
def curl(R, x, y, r, a0, turns, sgn, w, base, bead=True):
    c = spiral(x, y, r, a0, turns, sgn); R.tube(c, lambda t: w * (1 - .5 * t), base, w * .62, groove=1 if w > 1.5 else 0)
    if bead: R.ball(x, y, max(.55, w * .52), base + .25)
def rose(R, x, y, r, base):
    """玫瑰：三圈花瓣由外往內疊，花瓣外緣翹起，中心是捲起的花苞"""
    for ring, (n, rr, off) in enumerate([(6, 1, 0), (5, .74, .5), (4, .5, .2)]):
        for i in range(n):
            a = (i + off) * 2 * pi / n; pw = 2 * pi / n * .66; q = [(x + r * rr * .16 * cos(a), y + r * rr * .16 * sin(a))]
            for k in np.linspace(-1, 1, 15): e = r * rr * (1 - .2 * k * k - .05 * math.exp(-(k / .18) ** 2)); q.append((x + e * cos(a + k * pw), y + e * sin(a + k * pw)))
            vs = [([(x + r * rr * u * cos(a + g), y + r * rr * u * sin(a + g)) for u in np.linspace(.45, .86, 6)], .1) for g in (-.26, 0, .26)] if r > 5 else None
            R.dome(q, base + ring * r * .13, r * .1, r * .11, vs, ((x, y), (x + r * rr * cos(a), y + r * rr * sin(a)), r * .1))
    R.ball(x, y, r * .27, base + r * .36, .6); R.tube(spiral(x, y, r * .22, .5, 1.3, 1, .1), r * .075, base + r * .5, r * .07)
def gem(R, x, y, w, h, base, bez_=.55):
    """切面寶石：四個斜面加一個平台"""
    p = [(x - w - bez_, y), (x, y - h - bez_), (x + w + bez_, y), (x, y + h + bez_)]; R.dome(p, base, bez_ * 1.1, bez_)
    b = R.box(p); 
    if not b: return
    q = np.abs(R.xx[b] - x) / w + np.abs(R.yy[b] - y) / h; m = q < 1; R.z[b] = np.where(m, base + min(w, h) * .62 * np.minimum(1 - q, .52) + .25, R.z[b]); R.en[b] = np.maximum(R.en[b], m * 1.)
def shell(R, x, y, r, a, base, ribs=9, spread=1.18):
    """扇貝：一條條放射的稜，外緣圓弧，根部兩個小渦"""
    d = 2 * spread / ribs
    for i in sorted(range(ribs), key=lambda i: -abs(i - (ribs - 1) / 2)):
        t = -spread + (i + .5) * d; L = r * (1 - .13 * (t / spread) ** 2); u, v = cos(a + t), sin(a + t); q = [(x + r * .1 * u, y + r * .1 * v)]
        for k in np.linspace(-1, 1, 11): e = L * (1 + .075 * cos(k * pi / 2)); q.append((x + e * cos(a + t + k * d * .53), y + e * sin(a + t + k * d * .53)))
        R.dome(q, base, r * .085, r * d * .42, [([(x + L * g * cos(a + t), y + L * g * sin(a + t)) for g in np.linspace(.62, .97, 5)], .1)] if r > 7 else None, ((x, y), (x + L * u, y + L * v), r * .13))
    if r > 7:
        for g in (.55, .78): R.tube([(x + r * g * cos(a + t), y + r * g * sin(a + t)) for t in np.linspace(-spread * .92, spread * .92, 40)], r * .025, base + r * .16 * g + r * .07, r * .018)
    R.ball(x + r * .06 * cos(a), y + r * .06 * sin(a), r * .16, base + r * .12)
def heart(R, x, y, r, base, up=1):
    t = np.linspace(0, 2 * pi, 60); px = 16 * np.sin(t) ** 3 / 16; py = -up * (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 16
    R.dome(np.stack([x + r * 1.18 * px, y + r * 1.18 * py], 1).tolist(), base, r * .3, r * .22); b = R.box([(x - r * 1.2, y - r * 1.2), (x + r * 1.2, y + r * 1.2)]); q = np.stack([x + r * .82 * px, y + r * .82 * py], 1).tolist(); m = R.mask(q, b); e = nd.distance_transform_edt(m) / X; R.z[b] = np.where(m, base + r * .2 + r * .55 * np.sqrt(np.clip(1 - (1 - np.clip(e / (r * .7), 0, 1)) ** 2, 0, 1)), R.z[b]); R.en[b] = np.maximum(R.en[b], m * 1.)

# ---------- 框的剖面：外緣、珠邊、細線、凹槽、細線、小珠、內緣 ----------
def profile(d):
    f = lambda a, b, h, e=.22: h * np.clip((d - a) / e, 0, 1) * np.clip((b - d) / e, 0, 1)
    z = np.clip(d / .7, 0, 1) ** .6 * 1.0; z = np.where(d > .9, .35, z); z = np.maximum(z, .35 + f(2.55, 3.2, 1.0)); cove = .75 - .5 * np.sin(np.clip((d - 3.1) / 6, 0, 1) * pi); z = np.where((d > 3.2) & (d < 9.1), np.maximum(cove, z), z)
    z = np.maximum(z, .35 + f(9, 9.6, 1.0)); z = np.where((d > 9.7) & (d < 11.1), .35, z); return np.where(d > 11.1, .3 + .85 * np.clip((d - 11.1) / .2, 0, 1) * np.clip((12.1 - d) / .45, 0, 1), z)
def body(R, d): m = (d > 0) & (d < B); R.z = np.where(m, profile(d), R.z); R.a |= m
def beads(R, kind, path, n1, n2):
    """path(s, d)：沿邊走 s、離外緣 d 的位置；s 從 0 到 1"""
    for i in range(n1):
        x, y, a, L = path((i + .5) / n1, 1.75); 
        if kind == 'script': e = L / n1; R.tube([(x + cos(a) * k * e * .62 - sin(a) * -k * 1.05, y + sin(a) * k * e * .62 + cos(a) * -k * 1.05) for k in np.linspace(-.62, .62, 8)], .95, .35, .8)      # 麻花繩
        elif kind == 'promo' and i % 3 == 2: R.dome(drop(x - cos(a) * .3, y - sin(a) * .3, a, .6, .62)[0], .4, .6, .3)
        else: R.ball(x, y, .74, .5, 1.1)
    for i in range(n2): x, y, a, L = path((i + .5) / n2, 10.4); R.ball(x, y, .54, .45, 1.15)
def lace(R, kind, path, n):
    """鏤空花邊：細金屬線彎成的圈，尖端有小珠"""
    for i in range(n):
        q = lambda u, v: path((i + .5 + u / 2) / n, 11.7 + v)[:2]; W = .52
        T = lambda f, w=W, b=.65, m=28: R.tube([q(*f(k)) for k in np.linspace(0, 1, m)], w, b, w * .75)
        if kind == 'fit':
            T(lambda k: (-cos(k * pi) * .98, sin(k * pi) ** .8 * 4.5)); T(lambda k: (-cos(k * pi) * .62, sin(k * pi) * 2.75), .4)
            for s in (-1, 1): T(lambda k: (s * .3 * sin(k * pi), .3 + 3.9 * k), .36, .1); T(lambda k: (s * (.98 - .1 * k), .2 + .9 * k), .4)
            R.ball(*q(0, 4.75), .62, .3); R.ball(*q(0, 1.45), .42, .3); R.ball(*q(1, 1.0), .5, .3)
        elif kind == 'script':
            for s in (-1, 1): T(lambda k: (s * (1 - k ** 1.5 * .98), .1 + 5.1 * k ** .8)); T(lambda k: (s * (.62 - k * .6), .1 + 3.1 * k ** .8), .36)
            R.dome([q(-.3, 2.05), q(0, 1.0), q(.3, 2.05), q(0, 3.1)], .15, .5, .3); R.ball(*q(0, 5.35), .56, .3); R.ball(*q(1, .9), .46, .3)
        else:
            for j in range(5): a = -1 + j * .5; o, v = drop(*q(0, .1), math.atan2(q(a * .8, 3.6)[1] - q(0, .1)[1], q(a * .8, 3.6)[0] - q(0, .1)[0]), math.dist(q(a * .84, 4.3 - abs(a) * 1.5), q(0, .1)), .42); R.dome(o, .1, .5, .3, [(v, .1)])
            T(lambda k: (-cos(k * pi) * .99, sin(k * pi) ** .75 * 4.9), .44); R.ball(*q(0, 5.15), .5, .3); R.ball(*q(1, .95), .5, .3)

# ---------- 主花紋：一格 ----------
PER = {'fit': 38, 'script': 21, 'promo': 25}
def motif(R, kind, x0):
    P = PER[kind]; m = 6.15
    if kind == 'fit':
        t = np.linspace(-.02, 1.02, 90); R.tube(np.stack([x0 + t * P, m + 1.55 * np.sin(t * 2 * pi)], 1), .95, .9, .85, groove=1)
        for k, s in ((.25, 1), (.75, -1)):      # 藤蔓每個彎長一片莨苕葉和一個捲鬚
            x = x0 + k * P; y = m + s * 1.5; leaf(R, bez((x - 3.6, y - s * .2), (x + .5, y - s * .3), (x + 3, y - s * 2.2), (x + 7.6, y - s * 3.4)), 3.5, 1.0, 1.15, 3); leaf(R, bez((x - 1.5, y), (x - 4, y - s * .6), (x - 6, y - s * 2.2), (x - 8.4, y - s * 3.2)), 2.7, .95, 1.0, 3)
            curl(R, x + 1.6, y - s * 3.3, 1.25, s * pi / 2, 1.15, -s, .55, 1.2, False)
        rose(R, x0 + P * .5, m, 2.7, 1.3); R.ball(x0, m, .95, 1.6); R.ball(x0 + P, m, .95, 1.6)
        for s in (-1, 1):
            for z in (0, P): R.ball(x0 + z + s * 1.5, m + s * .5, .55, 1.4)
    elif kind == 'script':      # 兩條緞帶一上一下交織，孔裡是切面寶石
        A = 2.35
        for g in (1, -1):
            t = np.linspace(-.03, 1.03, 80); p = np.stack([x0 + t * P, m + g * A * np.sin(t * 2 * pi)], 1); R.tube(p, 1.75, .85, .85, groove=2)
        for c, g in ((0, 1), (.5, -1), (1, 1)):      # 上面那條在交叉處高一點
            t = np.linspace(c - .13, c + .13, 30); R.tube(np.stack([x0 + t * P, m + g * A * np.sin(t * 2 * pi)], 1), 1.75, 1.45, .85, groove=2)
        for k in (.25, .75): gem(R, x0 + k * P, m, 2.7, 1.25, 1.0, .35)
    else:                       # 扇貝和垂花相間
        shell(R, x0 + P / 2, 9.0, 6.3, -pi / 2, .9, 9, 1.05)
        for s in (-1, 1):
            curl(R, x0 + P / 2 + s * 6.1, 7.4, 1.5, pi / 2, 1.2, -s, .8, 1.1); leaf(R, bez((x0 + P / 2 + s * 5.4, 5.2), (x0 + P / 2 + s * 7, 3.6), (x0 + P / 2 + s * 9.4, 3.6), (x0 + P / 2 + s * 12.2, 5.6)), 2.1, 1, .85, 4)
            R.ball(x0 + P / 2 + s * P / 2, 8.0, .85, 1.2); R.ball(x0 + P / 2 + s * (P / 2 - 1.5), 7.6, .5, 1.1)
def edge(kind):
    P = PER[kind]; R = Relief(P * 3, D); body(R, R.yy); n = {'fit': 20, 'script': 14, 'promo': 15}[kind]; path = lambda s, d: (s * 3 * P, d, 0, 3 * P)
    beads(R, kind, path, n * 3, round(P / 1.45) * 3); lace(R, kind, path, {'fit': 4, 'script': 3, 'promo': 3}[kind] * 3)
    for i in range(-1, 4): motif(R, kind, i * P)
    return R

# ---------- 四角：沿 45 度對稱 ----------
class Mirror:
    """在左上半畫一次，另一半自動對稱"""
    def __init__(s, R): s.R = R
    def __getattr__(s, k): return getattr(s.R, k)
def corner(kind):
    R = Relief(C, C); x, y = R.xx, R.yy; r = 20
    d = np.where((x < r) & (y < r), r - np.hypot(r - x, r - y), np.minimum(x, y)); body(R, d)
    def path_of(half):
        def path(s, d):
            L1 = C - r; L2 = r * pi / 4 * .72; L = L1 + L2; u = s * L
            if u < L1: p = (C - u, d, pi)
            else: a = pi / 2 + (u - L1) / L2 * pi / 4; p = (r + (r - d) * cos(a), r - (r - d) * sin(a), pi + (u - L1) / L2 * -pi / 4)
            return (p[0], p[1], p[2], L) if not half else (p[1], p[0], -pi / 2 - (p[2] - pi), L)
        return path
    L = C - r + r * pi / 4 * .72; P = PER[kind]; nb = {'fit': 20, 'script': 14, 'promo': 15}[kind]; nl = {'fit': 4, 'script': 3, 'promo': 3}[kind]
    for h in (0, 1): p = path_of(h); beads(R, kind, p, round(L / P * nb), round(L / 1.45)); inner = lambda s, d, p=p: p(s * (C - 14) / L, d); lace(R, kind, inner, round((C - 14) / P * nl))
    T = Relief(C, C); T.z[:] = -9
    # 主花紋的手臂：一大一小兩片葉子往外伸，末端是渦卷
    m = 6.1
    leaf(T, bez((17, m + .6), (28, m - 2.6), (38, m + 2.4), (52, m + .2)), 5.2, 1.05, 1.4, 6, rise=.1)
    leaf(T, bez((19, m + 3), (25, m + 6), (31, m + 8.4), (39, m + 6.4)), 4.2, 1.0, 1.25, 4)
    if kind == 'script': T.dome([(60.2, m - 3), (61.8, m - 2.2), (61.8, m + 2.2), (60.2, m + 3)], 1.5, .9, .5)
    curl(T, 55.2, m + .2, 2.7, pi, 1.45, 1, 1.35, 1.2); T.ball(59.5, m, 1.0, 1.2)
    c = bez((15, 13.5), (22, 15.5), (27, 17), (31.5, 13.2)); T.tube(c, lambda t: 1.9 - .7 * t, 1.0, 1.0, groove=1); curl(T, 30.0, 14.4, 2.3, -.5, 1.35, 1, 1.15, 1.25)
    for i, (px, py, q) in enumerate(((35, 13.6, .75), (37.6, 12.9, .6), (39.8, 12.4, .45))): T.ball(px, py, q, .9)
    tz = np.maximum(T.z, T.z.T); R.z = np.maximum(R.z, tz); R.a |= T.a | T.a.T; R.en = np.maximum(T.en, T.en.T)
    o = 12.2; dg = pi / 4
    if kind == 'fit':
        for a, l, w in ((dg - 1.25, 13, 4.2), (dg + 1.25, 13, 4.2), (dg - .62, 13.5, 4.4), (dg + .62, 13.5, 4.4), (dg, 15.5, 4.8)): e = np.array([o + cos(a) * 3, o + sin(a) * 3]); f = np.array([o + cos(a) * l, o + sin(a) * l]); leaf(R, np.linspace(e, f, 40), w, 1.6, 1.25, 5, rise=.2)
        rose(R, o, o, 8.6, 2.2)
    elif kind == 'script':
        for s in (-1, 1):
            a = dg + s * 1.02; u = np.array([cos(a), sin(a)]); n = np.array([-sin(a), cos(a)]) * s; e = np.array([o, o]); R.tube(bez(e, e + u * 7 + n * 3.5, e + u * 13 + n * 1, e + u * 15.5 - n * 4), lambda t: 3.6 - 1.4 * t, 1.6, 1.2, groove=2); q = e + u * 13.6 - n * 4.6; curl(R, q[0], q[1], 2.5, a, 1.3, -s, 1.3, 1.9)
            leaf(R, np.linspace(e + np.array([cos(dg + s * .5), sin(dg + s * .5)]) * 5, e + np.array([cos(dg + s * .42), sin(dg + s * .42)]) * 14, 40), 3.8, 1.5, 1.1, 5)
        leaf(R, np.linspace((o + 4, o + 4), (o + 12, o + 12), 40), 4.0, 1.7, 1.15, 5)
        t = np.linspace(0, 2 * pi, 80); R.tube(np.stack([o + 7.2 * np.cos(t), o + 7.2 * np.sin(t)], 1), 1.7, 2.1, 1.0)
        for i in range(20): R.ball(o + 7.2 * cos(i * pi / 10), o + 7.2 * sin(i * pi / 10), .62, 2.9)
        b = R.box([(o - 6.6, o - 6.6), (o + 6.6, o + 6.6)]); q = np.hypot(R.xx[b] - o, R.yy[b] - o); an = np.arctan2(R.yy[b] - o, R.xx[b] - o); k = np.cos((an % (pi / 4)) - pi / 8) * q / 6.2; m_ = q < 6.2; star = np.abs(((an / (pi / 4)) % 1) - .5) * 1.2; R.z[b] = np.where(m_, 2.1 + 3.2 * np.minimum(1.04 - k, .42) + star * .28 * np.clip(q / 6, 0, 1), R.z[b]); R.en[b] = np.maximum(R.en[b], m_ * 1.); R.a[b] |= m_
    else:
        for s in (-1, 1): a = dg + s * 1.5; e = np.array([o + cos(a) * 2, o + sin(a) * 2]); leaf(R, bez(e, e + 5 * np.array([cos(a), sin(a)]), e + 9 * np.array([cos(a - s * .4), sin(a - s * .4)]), e + 13 * np.array([cos(a - s * .7), sin(a - s * .7)])), 4.2, 1.5, 1.2, 5)
        shell(R, 7.6, 7.6, 17.5, dg, 1.8, 13, 1.12)
        for s in (-1, 1): a = dg + s * 1.72; curl(R, 7.9 + 3.6 * cos(a), 7.9 + 3.6 * sin(a), 2.4, a, 1.3, s, 1.2, 2.6)
    out = (x < r) & (y < r) & (np.hypot(r - x, r - y) > r); R.a &= ~out; R.z[out] = 0; return R

# ---------- 上方中央的名牌與下方中央的花 ----------
PLATE = {'fit': 96, 'script': 122, 'promo': 76}
def crest(kind, mini=False):
    """mini 給一排兩張的小卡：只有名牌和兩側的小渦卷"""
    pw = PLATE[kind]; w = pw + (24 if mini else 64); R = Relief(w, 31 if mini else 48, w / 2, 0); t, h = 3.0, 25; hw = pw / 2
    def cart(i, k=6):
        q = []; a, b = hw - i, t + i; c, e = t + h - i, k
        for sx, sy, y0 in ((-1, 1, b), (1, 1, b), (1, -1, c), (-1, -1, c)):
            arc = [(sx * (a - e * cos(v)), y0 + sy * e * sin(v)) for v in np.linspace(0, pi / 2, 9)]      # 內凹的角
            q += arc if (sx, sy) in ((1, 1), (-1, -1)) else arc[::-1]
        return q
    for s in (-1, 1) if mini else ():
        leaf(R, bez((s * (hw - 4), 11), (s * (hw + 3), 6), (s * (hw + 6), 9), (s * (hw + 11), 5)), 3.0, .8, 1.1, 4); leaf(R, bez((s * (hw - 4), 20), (s * (hw + 3), 24), (s * (hw + 6), 22), (s * (hw + 10), 25)), 2.8, .8, 1.1, 4)
        curl(R, s * (hw + 3.6), 15.3, 3.2, pi if s > 0 else 0, 1.45, -s, 1.6, 1.5)
    for s in () if mini else (-1, 1):
        leaf(R, bez((s * (hw - 4), 15), (s * (hw + 8), 10), (s * (hw + 15), 14), (s * (hw + 28), 7.4)), 5.4, .8, 1.35, 7); leaf(R, bez((s * (hw - 4), 20), (s * (hw + 6), 21), (s * (hw + 11), 25), (s * (hw + 19), 21.4)), 4.2, .7, 1.2, 6)
        curl(R, s * (hw + 5.2), 14.8, 4.2, pi if s > 0 else 0, 1.55, -s, 1.9, 1.5)
        leaf(R, bez((s * 9, 26), (s * 16, 31.5), (s * 23, 31), (s * 32, 26.4)), 4.2, .7, 1.2, 7)
    if mini: pass
    elif kind == 'fit':
        for s in (-1, 1): leaf(R, bez((s * 2, 30), (s * 5, 34), (s * 8, 35), (s * 12, 33)), 3.6, .9, 1.1, 5)
        rose(R, 0, 31.5, 6.6, 1.2)
    elif kind == 'script':
        for s in (-1, 1): R.tube(bez((s * 2, 28), (s * 10, 30), (s * 11, 37), (s * 3, 36.5)), lambda k: 2.4 - .9 * k, .9, 1.0, groove=2)
        gem(R, 0, 33, 5.2, 6.4, 1.5, .8)
        for s in (-1, 1): R.ball(s * 7.4, 33, .8, 1.4)
        R.ball(0, 40.6, .9, .8)
    else: shell(R, 0, 27.5, 12.2, pi / 2, 1.1, 11, 1.12)
    R.dome(cart(0), 1.3, 1.5, .8); b = np.s_[0:R.H, 0:R.W]
    for i, zz, dome_ in ((1.5, 1.7, 0), (2.5, 2.4, 0), (3.1, 1.6, 1)):
        m = R.mask(cart(i, 6 - .2 * i), b); R.z = np.where(m, zz, R.z)
        if dome_: R.en = np.maximum(R.en, m * 2.); d = nd.distance_transform_edt(m) / X; R.z = np.where(m, zz + .35 * np.clip(d / 3, 0, 1) ** .5, R.z)
    n = round((pw - 14) / 1.9)
    for i in range(n):
        for y in (t + 2.0, t + h - 2.0): R.ball(-hw + 7.6 + (i + .5) * (pw - 15.2) / n, y, .46, 1.75)
    R.a &= R.yy > .3; return R
def foot(kind):
    """畫在上緣的方向，用的時候轉到下緣"""
    R = Relief(84, 28, 42, 0); m = 6.2
    for s in (-1, 1): leaf(R, bez((s * 4, m + 1), (s * 13, m - 3), (s * 21, m + 3), (s * 33, m)), 4.8, 1.3, 1.25, 8); leaf(R, bez((s * 3, m + 3), (s * 9, m + 7), (s * 14, m + 9), (s * 20, m + 6.6)), 3.8, 1.2, 1.1, 6); curl(R, s * 36.3, m, 2.4, pi if s > 0 else 0, 1.4, -s, 1.2, 1.4)
    if kind == 'fit': heart(R, 0, m + 1.4, 5.6, 2.2, -1)
    elif kind == 'script': gem(R, 0, m + 1.4, 6.6, 5.4, 2.0, .9); [R.ball(s * 8.8, m + 1.4, .85, 2) for s in (-1, 1)]
    else: shell(R, 0, 1.6, 12.4, pi / 2, 1.8, 11, 1.1)
    R.a &= R.yy > .3; return R

# ---------- 進入鏡子時的整面鏡框：上緣半圓、下緣方形 ----------
AW, AH = 300, 438      # js/mirror.js 依這個比例放大縮小
def arch(kind='fit'):
    """先把整條邊（左下到頂端再到右下）做成一條直的浮雕，再彎成拱形；下面兩個角用原本的角。s 從頂端的正中間起算"""
    P = PER[kind]; n = 12; L = n * P; R = Relief(2 * L + 8, 36, L + 4, 0); body(R, R.yy); path = lambda s, d: (-L + s * 2 * L, d, 0, 2 * L)
    beads(R, kind, path, 20 * 2 * n, round(P / 1.45) * 2 * n); lace(R, kind, path, 4 * 2 * n)
    for i in range(-n, n): motif(R, kind, i * P)
    m = 6.2
    for s in (-1, 1):      # 頂端的玫瑰與往兩邊垂下的葉子
        leaf(R, bez((s * 5, m), (s * 16, m - 3.2), (s * 26, m + 3), (s * 41, m + .2)), 5.4, 1.5, 1.4, 8, rise=.1); leaf(R, bez((s * 4, m + 4), (s * 11, m + 8), (s * 18, m + 10.5), (s * 27, m + 7.6)), 4.4, 1.35, 1.25, 6); leaf(R, bez((s * 1.5, m + 7), (s * 4, m + 12), (s * 8, m + 15.5), (s * 13, m + 15)), 3.8, 1.3, 1.15, 5)
        curl(R, s * 44.5, m, 2.6, pi if s > 0 else 0, 1.4, -s, 1.3, 1.5)
        x = s * 6 * P      # 圓弧與直邊交接的地方
        for g in (-1, 1): leaf(R, bez((x + g * 2, m), (x + g * 8, m - 2.6), (x + g * 13, m + 2.4), (x + g * 21, m)), 4.8, 1.5, 1.3, 6, rise=.1)
        rose(R, x, m + .4, 5.6, 2.0)
    rose(R, 0, m + 2.2, 8.6, 2.3); R.a &= R.yy > .15
    K = corner(kind); W, H = AW * X, AH * X; yy, xx = np.mgrid[0:H, 0:W]; xx = (xx + .5) / X; yy = (yy + .5) / X; r = AW / 2; left = xx < r; side = np.minimum(xx, AW - xx); low = AH - r - C
    up = yy < r; d = np.where(up, r - np.hypot(xx - r, yy - r), side); s = np.where(up, np.arctan2(np.abs(xx - r), r - yy) / (pi / 2) * 6 * P, 6 * P + (yy - r) / low * 6 * P); s = np.where(left, -s, s)
    on = (d > 0) & (d < 35.5) & (yy < AH - C); at = [d[on] * X - .5, (s[on] + R.ox) * X - .5]; z, a, en = np.zeros((H, W)), np.zeros((H, W), bool), np.zeros((H, W))
    z[on] = nd.map_coordinates(R.z, at, order=1); a[on] = nd.map_coordinates(R.a.astype(float), at, order=1) > .5
    c = C * X
    for o, k in ((z, K.z), (a, K.a), (en, K.en)): o[-c:, :c] = k[::-1]; o[-c:, -c:] = k[::-1, ::-1]
    E = edge(kind); w = E.z.shape[0]; u = (np.arange(W - 2 * c) + .5) / (W - 2 * c) * round((AW - 2 * C) / P) % 1      # 下緣中段，照一格一格排滿
    for o, k in ((z, E.z), (a, E.a), (en, E.en)): o[-w:, c:-c] = k[::-1][:, ((1 + u) * P * X).astype(int)]
    return z, a, en

# ---------- 打光 ----------
TONE = {  # 由暗到亮；en 是寶石與琺瑯
    'fit': (['#141f3f', '#3a4d7d', '#7d92bd', '#b7c7e4', '#e9f0fb', '#ffffff'], ['#0a1a4a', '#1c3c8c', '#4f7fe0', '#dce9ff'], '#1d3570'),
    'script': (['#1a0b3a', '#432a7c', '#7b5bbf', '#b59be6', '#ebe1fc', '#ffffff'], ['#24075e', '#5a22b4', '#a066f2', '#f3e6ff'], '#3a1f82'),
    'promo': (['#3a2406', '#805a1c', '#c49a4c', '#e8cb86', '#fbeec6', '#fffef6'], ['#5a2c04', '#b0681a', '#f0b04e', '#fff2d0'], '#54390c')}
hexa = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def ramp(v, cs, at): c = np.array([hexa(x) for x in cs]); return np.stack([np.interp(v, at, c[:, i]) for i in range(3)], -1)
def light(z, a, en, kind, shade=1):
    """z、a、en 是已經轉到正確方向的陣列，光永遠從左上方來"""
    z = nd.gaussian_filter(np.where(a, z, 0), .035 * X); g = 1.25 * X; dx, dy = np.gradient(z, axis=1) * g, np.gradient(z, axis=0) * g; n = 1 / np.sqrt(dx * dx + dy * dy + 1); nx, ny, nz = -dx * n, -dy * n, n
    L = np.array([-.46, -.66, .6]); L /= np.linalg.norm(L); diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1); rx, ry, rz = 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1
    spec = np.clip(rx * L[0] + ry * L[1] + rz * L[2], 0, 1); soft = spec ** 5; hot = spec ** 38; back = np.clip(rx * .55 + ry * .62 + rz * .3, 0, 1) ** 5
    ao = 1.; 
    for s, k in ((.35, .55), (1.0, .42), (2.6, .2)): ao = ao - k * np.clip(nd.gaussian_filter(z, s * X) - z, 0, 1.2)
    cast = np.zeros_like(z)      # 往光的方向看，有沒有被比較高的東西擋住
    for s in np.arange(.25, 3.3, .3): cast = np.maximum(cast, nd.shift(z, (s * .82 * X, s * .57 * X), order=0) - z - s * .62)
    cast = 1 - .5 * np.clip(nd.gaussian_filter(np.clip(cast, 0, 1), .08 * X) * 2.2, 0, 1); ao = np.clip(ao, .22, 1)
    high = np.clip((nd.gaussian_filter(z, .05 * X) - .45) / 1.5, 0, 1); v = ((.13 + .62 * diff + .42 * soft) * (.62 + .5 * high)) * ao * cast + .2 * back * ao + .62 * hot * cast
    met, stone, plate = TONE[kind]; v = v * 1.16 + .015; rgb = ramp(v, met, [.04, .2, .38, .58, .8, 1.06])
    sv = (.08 + .62 * diff + .3 * back) * ao + .42 * spec ** 14 + .22 * np.clip(rx * .5 + ry * .7 + rz * .2, 0, 1) ** 9; rgb = np.where((en == 1)[..., None], ramp(sv, stone, [.1, .42, .78, 1.1]), rgb)
    yy = np.linspace(0, 1, z.shape[0])[:, None]; pv = np.clip(.0 + .2 * soft + .75 * hot, 0, 1)[..., None]; base = hexa(plate) * (.78 + .22 * ao * diff / .72)[..., None]; rgb = np.where((en == 2)[..., None], base + (1 - base) * pv * .16, rgb)
    al = nd.gaussian_filter(a.astype(float), .03 * X); sh = nd.shift(nd.gaussian_filter(a.astype(float), .55 * X), (1.05 * X, .7 * X), order=1) * .5 * shade; A = al + (1 - al) * sh; pre = np.clip(rgb, 0, 1) * al[..., None] + hexa(met[0]) * .35 * (sh * (1 - al))[..., None]
    return np.concatenate([pre, A[..., None]], -1)      # 顏色已乘上透明度
def shrink(p):
    h, w = p.shape[0] // SS * SS, p.shape[1] // SS * SS; return p[:h, :w].reshape(h // SS, SS, w // SS, SS, 4).mean((1, 3))
def save(p, f): a = p[..., 3:]; q = np.concatenate([np.where(a > 1e-4, p[..., :3] / np.maximum(a, 1e-4), 0), a], -1); im = Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype('uint8'), 'RGBA'); f and im.save(f); return im

def build(kind, out):
    E, K, T, F = edge(kind), corner(kind), crest(kind), foot(kind); P = PER[kind]; W = P * X; parts = {}
    side = {'t': lambda m: m, 'b': lambda m: m[::-1], 'l': lambda m: m.T, 'r': lambda m: m.T[:, ::-1]}
    for k, f in side.items():
        q = light(f(E.z), f(E.a), f(E.en), kind); q = q[:, W:2 * W] if k in 'tb' else q[W:2 * W]; parts[k] = shrink(q)
    for k, f in {'tl': lambda m: m, 'tr': lambda m: m[:, ::-1], 'bl': lambda m: m[::-1], 'br': lambda m: m[::-1, ::-1]}.items(): parts[k] = shrink(light(f(K.z), f(K.a), f(K.en), kind))
    parts['crest'] = shrink(light(T.z, T.a, T.en, kind)); N = crest(kind, True); parts['mini'] = shrink(light(N.z, N.a, N.en, kind)); parts['foot'] = shrink(light(F.z[::-1], F.a[::-1], F.en[::-1], kind))
    pos, rows, x, y, rh, aw = {}, [], 0, 0, 0, C * OUT * 4 + 12
    for k, p in sorted(parts.items(), key=lambda t: -t[1].shape[0]):
        h, w = p.shape[:2]
        if x + w > aw: x, y, rh = 0, y + rh + 3, 0
        pos[k] = [x, y, w, h]; x += w + 3; rh = max(rh, h)
    atlas = np.zeros((y + rh, aw, 4))
    for k, (x, y, w, h) in pos.items(): atlas[y:y + h, x:x + w] = parts[k]
    im = save(atlas, None); im.save(out / f'{kind}.webp', quality=88, alpha_quality=92, method=6, exact=False); im.save(out / f'{kind}.png'); json.dump({'per': P, 'pos': pos}, open(out / f'{kind}.json', 'w')); print(kind, im.size, (out / f'{kind}.webp').stat().st_size)
def build_arch(out): im = save(shrink(light(*arch(), 'fit')), None); im.save(out / 'arch.webp', quality=84, alpha_quality=88, method=6, exact=False); print('arch', im.size, (out / 'arch.webp').stat().st_size)
if __name__ == '__main__':
    o = pathlib.Path(sys.argv[1]); o.mkdir(parents=True, exist_ok=True); ks = sys.argv[2:] or list(TONE)
    if 'arch' in ks or len(sys.argv) < 3: build_arch(o)
    ks = [k for k in ks if k != 'arch']
    if not ks: pass
    elif len(ks) == 1: build(ks[0], o)
    else:
        from multiprocessing import Pool
        with Pool(3) as p: p.starmap(build, [(k, o) for k in ks])
