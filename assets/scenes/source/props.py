from s_a import roof, lantern
from kit import *
def facade(s, c, size, mat, panes, fw=1.4, fh=3.2, ww=.62, wh=.55, lit=.45, faces='xXy', z0=0, dark=None):
    """大樓：一個方塊加上一格一格的窗。panes 是亮窗的材質清單"""
    x, y, z = c; w, d, h = size; s.box((x, y, z+h/2), size, mat); Q = {id(m): (m, []) for m in panes+([dark] if dark else [])}; R = s.rnd
    for f in faces:
        L = w if f in 'yY' else d; n = max(1, int(L/fw)); m = max(1, int((h-z0)/fh)); a = L/n
        for i in range(n):
            col = R.random()
            for j in range(m):
                on = R.random() < lit*(1.35 if col > .6 else .75); mt = R.choice(panes) if on else dark
                if not mt: continue
                u0 = -L/2+a*i+a*(1-ww)/2; u1 = u0+a*ww; v0 = z+z0+fh*j+fh*(1-wh)/2; v1 = v0+fh*wh; e = .03
                q = {'y': [(x+u0, y-d/2-e, v0), (x+u1, y-d/2-e, v0), (x+u1, y-d/2-e, v1), (x+u0, y-d/2-e, v1)], 'x': [(x-w/2-e, y+u1, v0), (x-w/2-e, y+u0, v0), (x-w/2-e, y+u0, v1), (x-w/2-e, y+u1, v1)], 'X': [(x+w/2+e, y+u0, v0), (x+w/2+e, y+u1, v0), (x+w/2+e, y+u1, v1), (x+w/2+e, y+u0, v1)]}[f]; Q[id(mt)][1].append(q)
    for m, l in Q.values(): s.quads(l, m)
def books(s, x0, x1, y, z, h=.28, d=.2, rot=False, mats=None, fill=.95):
    """一排書"""
    R = s.rnd; mats = mats or [s.mat(c, .7, noise=.2, bump=0) for c in ('#5a2b22', '#2c3f4a', '#6b5a3a', '#3c4a34', '#7a6a55', '#4a2a3a', '#232a38', '#8a7350')]; B = {i: [] for i in range(len(mats))}; x = x0
    while x < x1:
        w = R.uniform(.02, .055); hh = h*R.uniform(.68, 1); k = R.randrange(len(mats))
        if R.random() < fill: B[k].append(((x+w/2, y, z+hh/2) if not rot else (y, x+w/2, z+hh/2), (w*.94, d*R.uniform(.75, 1), hh) if not rot else (d*R.uniform(.75, 1), w*.94, hh)))
        x += w
    return B, mats
def shelf(s, c, w, h, d, wood, rows=5, face='y', fill=.95, bh=None):
    """書架。face 是 y（朝 -y）或 x（書架沿 y 擺放）"""
    x, y, z = c; r = face != 'y'; sz = lambda a, b, e: (b, a, e) if r else (a, b, e); at = lambda u, v, e: (x+v, y+u, z+e) if r else (x+u, y+v, z+e)
    s.boxes([(at(0, 0, h*i/rows+.02), sz(w, d, .035)) for i in range(rows+1)]+[(at(k*(w/2-.02), 0, h/2), sz(.04, d, h)) for k in (-1, 0, 1)], wood); T = {}
    for i in range(rows):
        B, M = books(s, -w/2+.06, w/2-.06, 0, 0, (h/rows-.06)*.92 if not bh else bh, d*.8, False, fill=fill)
        for k, l in B.items(): T.setdefault(k, []).extend([(at(q[0][0], q[0][1], h*i/rows+.04+q[0][2]), sz(*q[1])) for q in l])
    for k, l in T.items(): s.boxes(l, M[k])
def chair(s, x, y, a=0, wood=None, seat=None, h=.45):
    wood = wood or s.mat('#4a2f1e', .5, scale=4); seat = seat or wood; c, n = math.cos(a), math.sin(a); P = lambda u, v, z: (x+u*c-v*n, y+u*n+v*c, z)
    s.boxes([(P(u, v, h/2), (.035, .035, h), a) for u in (-.19, .19) for v in (-.19, .19)]+[(P(u, .2, h+.25), (.035, .03, .5), a) for u in (-.19, .19)]+[(P(0, .2, h+q), (.4, .025, .06), a) for q in (.2, .34, .47)], wood); s.boxes([(P(0, 0, h), (.44, .44, .045), a)], seat)
def rtable(s, x, y, r=.38, z=.74, top=None, leg=None): top = top or s.mat('#5b3b25', .35, scale=3, stretch=(1, .2, 1)); leg = leg or s.mat('#1c1c1e', .4, .6); s.cyl((x, y, z-.03), (x, y, z), r, top, n=40); s.cyl((x, y, .02), (x, y, z-.03), .03, leg, n=12); s.cyl((x, y, 0), (x, y, .025), r*.62, leg, n=32)
def cup(s, p, k=1, col='#e8e2d6'): s.lathe([(.0, 0), (.025, 0), (.038, .03), (.042, .06), (.038, .06), (.034, .03), (.0, .012)], s.mat(col, .25, noise=0, bump=0), p, 20, scale=(k, k, k)); s.cyl((p[0], p[1], p[2]+.045*k), (p[0], p[1], p[2]+.047*k), .036*k, s.mat('#2a150b', .15, noise=0, bump=0), n=16); s.cyl((p[0], p[1], p[2]-.002), (p[0], p[1], p[2]+.006), .075*k, s.mat(col, .25, noise=0, bump=0), n=24)
def pendant(s, p, top, r=.16, col='#1d1f22', light='#ffc27a', k=26, live=True, a=.35):
    s.lathe([(.02, r*.9), (r*.35, r*.85), (r*.8, r*.35), (r, 0), (r*.97, 0), (r*.75, r*.3), (.02, r*.8)], s.mat(col, .4, .5, noise=0, bump=0), p, 28); s.cyl((p[0], p[1], p[2]+r*.85), (p[0], p[1], top), .006, s.mat('#111111'), n=6); s.ball((p[0], p[1], p[2]+r*.15), r*.33, s.glow(light, 14), sub=2); s.point((p[0], p[1], p[2]-r*.3), light, k, r*.3)
    if live: s.live((p[0], p[1]-.02, p[2]-.02), r*4, light, 'breathe', a)
def plant(s, p, h=.9, pot='#8a7f72', leaf='#4d7040', n=60, seed=2):
    R = random.Random(seed); s.lathe([(0, 0), (h*.13, 0), (h*.18, h*.28), (h*.165, h*.28), (0, h*.24)], s.mat(pot, .7), p, 20); L = []; segs = []
    for i in range(n): a = R.random()*6.28; q = R.uniform(.12, .42)*h; z = h*R.uniform(.45, 1.1); b = Vector((p[0], p[1], p[2]+h*.25)); e = Vector((p[0]+math.cos(a)*q, p[1]+math.sin(a)*q, p[2]+z)); segs.append((b, e, .005, .002)); L += [tuple(e+Vector((R.gauss(0, .03)*h, R.gauss(0, .03)*h, R.gauss(0, .03)*h))) for _ in range(5)]
    s.tubes(segs, s.mat('#3a4a2a'), 5); s.cards(L, h*.075, s.leafmat(leaf, .4), .5, .3)
def lamp_post(s, x, y, h=4, col='#1c1e22', light='#ffc98a', k=120, side=0, live=True, a=.35):
    m = s.mat(col, .5, .5); s.cyl((x, y, 0), (x, y, h), .05, m, .035, n=10); s.cyl((x, y, 0), (x, y, .5), .09, m, .06, n=12); hx = x+side*.9
    if side: s.cyl((x, y, h), (hx, y, h+.12), .03, m, n=8)
    s.lathe([(0, .24), (.14, .16), (.2, .0)], m, (hx, y, h+.02), 16); s.ball((hx, y, h-.02), .11, s.glow(light, 16), sub=2); s.point((hx, y, h-.2), light, k, .12)
    if live: s.live((hx, y, h), 1.3, light, 'breathe', a)
def windows(s, x0, x1, y, z0, z1, nx, nz, frame, t=.05, d=.08):
    """窗框（格線）"""
    s.boxes([((x0+(x1-x0)*i/nx, y, (z0+z1)/2), (t, d, z1-z0+t)) for i in range(nx+1)]+[(((x0+x1)/2, y, z0+(z1-z0)*j/nz), (x1-x0+t, d, t)) for j in range(nz+1)], frame)
def room(s, w, d, h, floor, wall, ceil=None, y0=-5, back=True):
    """沒有前牆的房間。回傳後牆的 y"""
    y1 = y0+d; s.plane((0, (y0+y1)/2, 0), w, d, floor); s.box((-w/2-.05, (y0+y1)/2, h/2), (.1, d, h), wall); s.box((w/2+.05, (y0+y1)/2, h/2), (.1, d, h), wall)
    if back: s.box((0, y1+.05, h/2), (w+.2, .1, h), wall)
    if ceil: s.box((0, (y0+y1)/2, h+.05), (w+.2, d, .1), ceil)
    return y1
def wallhole(s, x0, x1, z0, z1, hx0, hx1, hz0, hz1, y, mat, t=.18):
    """有一個長方形開口的牆（面向 -y）"""
    s.boxes([(((x0+hx0)/2, y, (z0+z1)/2), (hx0-x0, t, z1-z0)), (((hx1+x1)/2, y, (z0+z1)/2), (x1-hx1, t, z1-z0)), (((hx0+hx1)/2, y, (z0+hz0)/2), (hx1-hx0, t, hz0-z0)), (((hx0+hx1)/2, y, (hz1+z1)/2), (hx1-hx0, t, z1-hz1))], mat)
def car(s, x, y, a=0, col='#3a4450', wreck=False, light=False):
    """很簡化的汽車，只當遠景"""
    R = s.rnd; prof = [(-2.1, .35), (-2.15, .75), (-1.95, .95), (-1.15, 1.02), (-.6, 1.45), (.75, 1.47), (1.4, 1.05), (2.0, .95), (2.15, .7), (2.1, .35)]; n = len(prof); V = []; hw = .86
    for sd in (-1, 1):
        for (u, z) in prof: V.append((sd*(hw if z < 1.1 else hw*.78), u, z-(.12 if wreck else 0)))
    F = [(i, i+1, n+i+1, n+i) for i in range(n-1)]+[tuple(range(n))[::-1], tuple(range(n, 2*n))]; o = s.mesh(V, F, s.mat(col, .35 if not wreck else .8, .4 if not wreck else .1, scale=2, noise=.25 if not wreck else .7), loc=(x, y, 0), rot=(R.uniform(-.03, .03) if wreck else 0, R.uniform(-.05, .05) if wreck else 0, a)); s.bevel(o, .06, 2); g = s.mat('#0c1014', .08, noise=0, bump=0) if not wreck else s.mat('#07080a', .5)
    W = []
    for sd in (-1, 1): W.append([(sd*hw*.9, -1.0, 1.05), (sd*hw*.9, 1.15, 1.07), (sd*hw*.82, .7, 1.4), (sd*hw*.82, -.55, 1.38)])
    W += [[(-.66, -1.13, 1.06), (.66, -1.13, 1.06), (.58, -.68, 1.41), (-.58, -.68, 1.41)], [(-.66, 1.38, 1.09), (.66, 1.38, 1.09), (.58, .82, 1.44), (-.58, .82, 1.44)]]; o2 = s.quads(W, g); o2.location = (x, y, .012-(.12 if wreck else 0)); o2.rotation_euler = (0, 0, a); tm = s.mat('#0b0b0c', .8)
    for sd in (-1, 1):
        for u in (-1.35, 1.35): c, q = math.cos(a), math.sin(a); p = lambda e: (x+(sd*e)*c-u*q, y+(sd*e)*q+u*c, .32); s.cyl(p(.68), p(.9), .32, tm, n=20)
    if light:
        for sd in (-1, 1): c, q = math.cos(a), math.sin(a); u = light*2.17; s.ball((x+sd*.62*c-u*q, y+sd*.62*q+u*c, .72), .09, s.glow('#ff2a1a' if light > 0 else '#fff2d0', 12), (1.4, .5, .8), 2)
def rubble(s, n, box, mat, lo=.08, hi=.6, bar=None):
    x0, x1, y0, y1 = box; R = s.rnd; B = []
    for _ in range(n): r = R.uniform(lo, hi)*R.random()**.6; x, y = R.uniform(x0, x1), R.uniform(y0, y1); o = s.box((x, y, r*.25), (r, r*R.uniform(.5, 1.1), r*R.uniform(.25, .7)), mat, (R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(0, 3)))
    if bar: s.tubes([((a := R.uniform(x0, x1)), (b := R.uniform(y0, y1)), .1) and ((a, b, 0), (a+R.uniform(-.6, .6), b+R.uniform(-.6, .6), R.uniform(.2, 1)), .012, .012) for _ in range(n//4)], bar, 5)
