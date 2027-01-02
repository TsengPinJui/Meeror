from props import *
def ruin_block(s, c, size, mat, dark, broken=.5, faces='xy'):
    """殘破的大樓：窗洞沒有光，上緣缺角，外牆剝落露出樓板"""
    x, y, z = c; w, d, h = size; R = s.rnd; fh = 3.2; n = int(h/fh); B = []; wx = max(2, int(w/2.6)); wy = max(2, int(d/2.6))
    top = [[R.random() for _ in range(wx)] for _ in range(wy)]
    for j in range(n):
        t = j/n; B.append(((x, y, z+j*fh), (w, d, .28)))
        for i in range(wx):
            for k in range(wy):
                if 0 < i < wx-1 and 0 < k < wy-1: continue
                if t > 1-broken*top[k][i]: continue
                px = x-w/2+(i+.5)*w/wx; py = y-d/2+(k+.5)*d/wy; B.append(((x-w/2+i*w/wx+.2 if i < wx/2 else x-w/2+(i+1)*w/wx-.2, y-d/2+k*d/wy+.2 if k < wy/2 else y-d/2+(k+1)*d/wy-.2, z+j*fh+fh/2), (.42, .42, fh)))
                if R.random() < .78-.4*t:
                    sill = R.uniform(.7, 1.15); head = R.uniform(.5, .8)
                    if k == 0: B += [((px, y-d/2, z+j*fh+sill/2), (w/wx, .2, sill)), ((px, y-d/2, z+(j+1)*fh-head/2), (w/wx, .2, head))]
                    if k == wy-1: B += [((px, y+d/2, z+j*fh+fh/2), (w/wx, .2, fh))]
                    if i == 0: B += [((x-w/2, py, z+j*fh+sill/2), (.2, d/wy, sill)), ((x-w/2, py, z+(j+1)*fh-head/2), (.2, d/wy, head))]
                    if i == wx-1: B += [((x+w/2, py, z+j*fh+sill/2), (.2, d/wy, sill)), ((x+w/2, py, z+(j+1)*fh-head/2), (.2, d/wy, head))]
    s.boxes(B, mat); s.box((x, y, z+h*.42), (w*.86, d*.86, h*.84), dark)
def ruined():
    """廢棄都市"""
    s = S('ruined', (0, -14, 1.9), (.5, 30, 9.5), 62, 51); s.world_grad('#a8b0b0', '#cbbfa4', .85); R = s.rnd; conc = [s.mat(c, .92, scale=.6, noise=.45, bump=.5) for c in ('#77736a', '#6a6a66', '#837a6c')]; dark = s.mat('#141413', .95, noise=0, bump=0)
    s.plane((0, 60, 0), 60, 190, s.mat('#5a564e', .85, scale=.7, noise=.45, puddle=.35, bump=.6)); s.boxes([((R.uniform(-.06, .06), -12+i*4.2, .012), (.16, 2.2, .01)) for i in range(28)], s.mat('#a89f88', .8, scale=6, noise=.6))
    for sd in (-1, 1):
        y = -8
        while y < 120: w = R.uniform(9, 15); h = R.uniform(14, 34)+y*.08; ruin_block(s, (sd*(15+R.uniform(0, 3)), y+w/2, 0), (13, w, h), R.choice(conc), dark, R.uniform(.25, .8)); y += w+R.uniform(.6, 4)
    for x, y, a, c in ((-2.9, -1.5, .25, '#6a4434'), (3.3, 6, -.5, '#4c5a5e'), (-3.4, 15, 1.9, '#77705e'), (2.2, 21, .1, '#5e4038'), (-1.5, 33, .9, '#54585a')): car(s, x, y, a, c, True)
    rubble(s, 420, (-8.5, 8.5, -11, 60), conc[1], .1, 1.0, s.mat('#4a3226', .8)); rubble(s, 130, (-8.6, -5, -10, 30), conc[0], .3, 1.8); rubble(s, 130, (5, 8.6, -10, 30), conc[2], .3, 1.8)
    lf = s.leafmat('#6d7a3f', .4); s.grass([(R.choice((-1, 1))*R.uniform(3.5, 8.5), R.uniform(-11, 45), 0) for _ in range(9000)], .5, lf, .012); s.grass([(R.uniform(-6, 6), R.uniform(-10, 40), 0) for _ in range(1500)], .3, lf, .01)
    bk = s.mat('#4a3f34', .9, scale=5); s.tree((-6.6, 5, 0), 7, bk, s.leafmat('#76803f', .5), 4, .6, .16, .09, 14); s.tree((6.9, 15, 0), 8, bk, s.leafmat('#6b7a3c', .5), 4, .6, .18, .1, 14); s.tree((7.2, -3, 0), 4.5, bk, s.leafmat('#7c843f', .5), 4, .6, .1, .07, 12)
    for y, a in ((2, .2), (26, -.25)): m = s.mat('#4a4540', .7, .4); s.cyl((-5.1, y, 0), (-5.1+a*6, y, 6.5), .09, m, .05); s.cyl((-5.1+a*6, y, 6.5), (-3.4+a*6, y, 6.3), .04, m)
    s.sun((-.5, -.55, -.5), '#ffdba8', 3.2, .06); im = s.render(4); L = s.project(); im.sky([(0, '#8d9a9c'), (.3, '#c0bda8'), (.5, '#e6d5ae')]).clouds('#dcd6c4', .8, 2.5, 3, .42, .8, 31, 0, .6, '#8a8c88').merge().fog('#d3c6a2', 125, mx=.9).rays(.62, .12, '#ffe6b8', .12, 40, .8, .9).bloom(.08, thr=1).grade(.72, 1.14, .8, (1.03, 1, .93), vig=.4, bottom=.4).save('ruined', L)
def flooded():
    """淹水的城市"""
    s = S('flooded', (0, -16, 3.0), (0, 30, 7.2), 60, 53); s.world_grad('#8094a6', '#b9c0bd', .8); R = s.rnd; s.plane((0, 100, 0), 300, 400, s.water('#1b2a2c', .07, .55, .3, (1, .5, 1), .12)); cols = [s.mat(c, .8, scale=.5, noise=.35, bump=.3) for c in ('#6f7270', '#7d776c', '#5f686c', '#736b66')]; dk = s.mat('#0e1214', .25, noise=0, bump=0); lit = s.glow('#ffc98a', .9)
    for sd in (-1, 1):
        y = -12
        while y < 110: w = R.uniform(8, 13); h = R.uniform(9, 24)+y*.07; facade(s, (sd*(13.5+R.uniform(0, 1.5)), y+w/2, -2), (11, w-.3, h), R.choice(cols), [lit], 1.9, 3.1, .62, .52, .035, 'Xy' if sd < 0 else 'xy', .4, dk); s.boxes([((sd*(7.8+.2*k), y+w/2, 1.25+3.1*j), (.9, w-1, .12)) for j in range(int(h/3.1)) for k in (0,)], R.choice(cols)); y += w+R.uniform(.5, 2.5)
    m = s.mat('#3c4246', .5, .5)
    for y in (-3, 12, 27, 42):
        s.cyl((-5.6, y, -1), (-5.6, y, 5.6), .08, m, .05); s.cyl((-5.6, y, 5.6), (-4, y, 5.8), .04, m); s.cyl((5.6, y+7, -1), (5.6, y+7, 5.6), .08, m, .05); s.cyl((5.6, y+7, 5.6), (4, y+7, 5.8), .04, m)
    s.cyl((3.4, 3, -1), (3.4, 3, 3.1), .06, m); s.box((3.4, 2.93, 2.7), (.95, .06, .95), s.mat('#8a7a3a', .5, noise=.2), (0, .785, 0)); s.cyl((-3.3, 9, -1), (-3.3, 9, 3.4), .09, m); s.box((-3.3, 8.9, 2.9), (.42, .3, 1.15), s.mat('#1c1f22', .5)); s.cyl((-3.3, 8.72, 3.25), (-3.3, 8.75, 3.25), .13, s.glow('#ff4a2a', 5), n=20); s.point((-3.3, 8.4, 3.2), '#ff5a3a', 30, .1); s.live((-3.3, 8.6, 3.25), 1.1, '#ff5a3a', 'blink', .6)
    for x, y, a, c in ((1.2, 8, .5, '#7a2e26'), (-1.8, 19, -.9, '#3c5064'), (2.6, 30, 1.7, '#8a8a84')): car(s, x, y, a, c); 
    for o in s.sc.objects: pass
    W = [(R.uniform(-6.5, 6.5), R.uniform(-12, 40)) for _ in range(46)]; wd = s.mat('#5a4a3a', .8, scale=4, noise=.5); [s.box((x, y, .03), (R.uniform(.3, 1.8), R.uniform(.1, .4), .12), wd, (R.uniform(-.1, .1), R.uniform(-.1, .1), R.uniform(0, 3))) for x, y in W]
    s.tree((6.4, -3, -1), 7, s.mat('#3a322a', .9), s.leafmat('#52603a', .4), 4, .6, .14, .08, 12); s.tree((-6.5, 21, -1), 8, s.mat('#3a322a', .9), s.leafmat('#4d5a38', .4), 4, .6, .14, .09, 12)
    s.sun((.3, -.9, -.4), '#dfe6ea', .7, .3); im = s.render(); L = s.project(); im.sky([(0, '#54626e'), (.28, '#8c9aa2'), (.48, '#c3c8c2')]).clouds('#a5b0b6', .85, 2.2, 3.5, .4, .78, 41, 0, .6, '#5c6a76').merge().fog('#a9b2b0', 105, mx=.92).mist(.53, .03, '#c4cbc8', .4, behind=30).bloom(.12, thr=1).halo(L, .1).grade(.8, 1.12, .8, (.98, 1, 1.02), vig=.4, bottom=.3).save('flooded', L, extra={'fx': 'rain'})
def burning():
    """火災中的街區"""
    s = S('burning', (0, -14, 1.9), (0, 30, 7.5), 62, 57); s.world_grad('#4a2a20', '#8a3a1c', .9); R = s.rnd; conc = [s.mat(c, .9, scale=.6, noise=.45, bump=.4) for c in ('#3a3330', '#332f30', '#40362f')]; dark = s.mat('#080707', .95, noise=0, bump=0); s.plane((0, 60, 0), 50, 190, s.mat('#2a2726', .45, scale=.8, noise=.45, puddle=.8, bump=.4)); F = []
    def flame(c, r, h, n=90):
        """火焰：往上收的發光葉片"""
        P = []; x, y, z = c
        for _ in range(n): t = R.random()**1.3; q = r*(1-t)**.8; P.append((x+R.gauss(0, .45)*q, y+R.gauss(0, .45)*q, z+t*h)); 
        V = []; 
        for p in P: a = R.uniform(0, 6.28); w = r*.2*R.uniform(.4, 1)*(1.15-(p[2]-z)/h); hh = h*R.uniform(.12, .3); V.append([(p[0]-math.cos(a)*w, p[1]-math.sin(a)*w, p[2]), (p[0]+math.cos(a)*w*.2, p[1], p[2]-hh*.35), (p[0]+math.cos(a)*w, p[1]+math.sin(a)*w, p[2]), (p[0]+R.uniform(-.3, .3)*w, p[1], p[2]+hh)])
        k = len(V); s.quads(V[:k//2], s.glow('#ff6a1a', 7)); s.quads(V[k//2:int(k*.85)], s.glow('#ff9a30', 13)); s.quads(V[int(k*.85):], s.glow('#ffd070', 22)); s.point((x, y-r*.5, z+h*.4), '#ff7a28', 130*r*h, r*.6); s.live((x, y-r, z+h*.35), r*2.6, '#ff8a3a', 'flame', .55)
    for sd in (-1, 1):
        y = -8
        while y < 110:
            w = R.uniform(8, 13); h = R.uniform(11, 24)+y*.08; x = sd*(14+R.uniform(0, 1.5)); ruin_block(s, (x, y+w/2, 0), (11, w, h), R.choice(conc), dark, R.uniform(.1, .45))
            if y < 75:
                for _ in range(R.choice((1, 2, 2))): zz = 3.2*R.randint(0, max(1, int(h/3.2)-2))+.9; flame((sd*8.3, y+R.uniform(1.5, w-1.5), zz), R.uniform(.9, 1.6), R.uniform(2.4, 4.4))
            y += w+R.uniform(.4, 2)
    car(s, -2.4, 2, .3, '#2a2422', True); car(s, 2.9, 11, -.4, '#332a26', True); flame((2.9, 11, .8), .9, 2.3, 120); car(s, -1, 26, 1.3, '#2a2422', True); flame((-1, 26, .8), 1, 2.6); rubble(s, 320, (-8, 8, -11, 55), conc[1], .1, .9)
    for y in (1, 17, 34): m = s.mat('#1c1a1a', .6, .4); s.cyl((5.4, y, 0), (5.4, y, 6), .08, m, .05); s.cyl((5.4, y, 6), (3.9, y, 6.2), .04, m)
    im = s.render(); L = s.project(); im.sky([(0, '#120a0c'), (.25, '#3a1710'), (.48, '#a8441c')]).clouds('#7a3018', .85, 2.2, 1.6, .38, .78, 61, 0, .6, '#1c0e0e').merge().fog('#8a3a1c', 95, mx=.85).mist(.5, .06, '#c25a26', .5, 2.5, 62, 3, behind=14).bloom(.2, (4, 16, 60, 170), .9).halo(L[:8], .06).grade(1.15, 1.08, .95, vig=.42, bottom=.3).save('burning', L, extra={'fx': 'ember'})
def wasteland():
    """末日公路"""
    s = S('wasteland', (.9, -14, 1.9), (0, 40, 4.6), 58, 59); s.world_grad('#7a6a58', '#d8a070', .8); R = s.rnd; f = lambda X, Y: np.clip(abs(X)-4.5, 0, 60)*.05*s.noise2(X, Y, .03, 4, 3)*3+s.noise2(X, Y, .25, 5, 1)*.5*np.clip(abs(X)-3.6, 0, 1)-.1
    s.grid(-130, 130, -16, 260, 200, 260, f, s.mat('#a07c56', .95, scale=.5, noise=.4, bump=.6)); s.plane((0, 120, .02), 7.4, 290, s.mat('#4a443e', .8, scale=.8, noise=.45, bump=.7)); s.boxes([((R.uniform(-.05, .05), -14+i*5, .03), (.15, 2.6, .01)) for i in range(50)], s.mat('#c8b48a', .8, scale=5, noise=.6)); crack = s.mat('#1a1613', .95)
    for _ in range(26):
        x, y = R.uniform(-3.4, 3.4), R.uniform(-13, 30); p = (x, y); seg = []
        for _ in range(9): q = (p[0]+R.uniform(-.35, .35), p[1]+R.uniform(.05, .6)); seg.append(((p[0], p[1], .03), (q[0], q[1], .03), .018, .012)); p = q
        s.tubes(seg, crack, 4)
    m = s.mat('#5a4030', .8, .3, scale=4, noise=.5)
    for i, y in enumerate(np.arange(-9, 130, 15)): a = R.uniform(-.25, .25); s.cyl((-6.2, y, 0), (-6.2+a*3, y, 7.5), .13, m, .09); s.cyl((-7.2+a*2.9, y, 6.8), (-5.2+a*2.9, y, 6.8+a), .06, m)
    for x, y, a, c in ((2.6, -3, .35, '#7a4a30'), (-2.3, 6, 2.7, '#6a6250'), (4.6, 16, 1.2, '#584438'), (1.9, 27, .1, '#7a6a4a'), (-3.4, 36, .6, '#54483e')): car(s, x, y, a, c, True)
    s.box((5.6, 3, 2.2), (2.6, .1, 1.3), s.mat('#4c5a48', .7, scale=3, noise=.6), (0, .18, .1)); s.cyl((4.9, 3.05, 0), (4.8, 3.05, 2.8), .06, m); s.cyl((6.4, 3.05, 0), (6.3, 3.05, 2.4), .06, m)
    for i in range(34): ruin_block(s, (R.gauss(0, 50), R.uniform(190, 260), -2), (R.uniform(9, 16), 9, R.uniform(14, 62)), s.mat('#6a5a4c', .95), s.mat('#3a3029', .95, noise=0, bump=0), R.uniform(.2, .8)) if i < 34 else None
    gr = s.leafmat('#9a8250', .4); s.grass([(R.choice((-1, 1))*(3.9+abs(R.gauss(0, 4))), R.uniform(-13, 50), .0) for _ in range(6500)], .45, gr, .012); s.sun((.35, -1, -.2), '#ffb070', 3.4, .05); im = s.render(4); L = s.project()
    im.sky([(0, '#5c4a44'), (.25, '#a8765a'), (.45, '#eab078'), (.55, '#f6c890')]).disc(.36, .41, .04, '#ffe0b0', 1.8, .45, .5).clouds('#d99a70', .8, 2.4, 4, .42, .78, 71, 0, .5, '#6a4c44').merge().fog('#dca274', 120, mx=.94).rays(.36, .41, '#ffc080', .1, 40, .8, 1).bloom(.12, thr=1).grade(.85, 1.12, .85, vig=.4, bottom=.4).save('wasteland', L, extra={'fx': 'ash'})
def shelter():
    """地下避難所"""
    s = S('shelter', (0, -6.5, 1.65), (.1, 6, 1.75), 62, 61); s.world((.02, .022, .025), .4); R = s.rnd; conc = s.mat('#6a6a64', .85, scale=.8, noise=.35, bump=.35); metal = s.mat('#4c5450', .5, .5, scale=3, noise=.35); rust = s.mat('#6a4632', .7, .3, scale=3, noise=.5); s.plane((0, 4, 0), 6.4, 24, s.mat('#4c4d4a', .5, scale=1, noise=.4, puddle=.7, bump=.3)); V = []; n = 24
    for y in (-8, 15):
        for i in range(n+1): a = math.pi*i/n; V.append((math.cos(a)*3.2, y, 1.5+math.sin(a)*2.0))
    s.mesh(V, [(i, i+1, n+2+i, n+1+i) for i in range(n)], conc); s.boxes([((sd*3.25, 3.5, .75), (.12, 23, 1.5)) for sd in (-1, 1)], conc)
    for y in np.arange(-6, 15, 2.6): P = [(math.cos(math.pi*i/16)*3.12, y, 1.5+math.sin(math.pi*i/16)*1.92) for i in range(17)]; s.tubes([(a, b, .07, .07) for a, b in zip(P, P[1:])]+[((sd*3.12, y, 0), (sd*3.12, y, 1.5), .07, .07) for sd in (-1, 1)], metal)
    s.tubes([((x, -8, z), (x, 15, z), r, r) for x, z, r in ((-2.1, 2.85, .09), (-2.35, 2.62, .06), (2.2, 2.78, .11), (2.45, 2.5, .05))], rust); s.box((0, 15, 1.7), (6.6, .2, 4), conc); s.cyl((0, 14.9, 1.4), (0, 14.6, 1.4), 1.25, metal, n=40); s.cyl((0, 14.6, 1.4), (0, 14.5, 1.4), 1.05, s.mat('#5e665f', .45, .6, scale=4), n=40); P = [(math.cos(6.283*i/24)*.42, 14.4, 1.4+math.sin(6.283*i/24)*.42) for i in range(25)]; s.tubes([(a, b, .035, .035) for a, b in zip(P, P[1:])]+[((0, 14.4, 1.4), (math.cos(2.09*i)*.42, 14.4, 1.4+math.sin(2.09*i)*.42), .025, .025) for i in range(3)], rust)
    bl = [s.mat(c, .95, scale=3, noise=.25) for c in ('#5c6450', '#4a5560', '#6a5a4a')]
    for sd in (-1, 1):
        for y in (-3.6, -1, 1.6, 4.2, 6.8, 9.4):
            x = sd*2.55
            for z in (.45, 1.35): s.box((x, y, z), (.85, 2, .06), metal); s.box((x, y, z+.1), (.8, 1.9, .14), bl[R.randrange(3)], bevel=.04); s.box((x, y+.72, z+.22), (.55, .35, .13), s.mat('#9a958a', .95), bevel=.05); s.box((x-sd*.1, y-.35, z+.2), (.84, R.uniform(.7, 1.1), .1), bl[R.randrange(3)], (0, 0, R.uniform(-.1, .1)), bevel=.04)
            s.boxes([((x+a, y+b, 1.0), (.05, .05, 2)) for a in (-.4, .4) for b in (-.98, .98)], metal)
    wd = s.mat('#6a5238', .8, scale=3, noise=.45, stretch=(.3, 1, 1))
    for x, y, z, k in ((-1.5, 7.5, .3, .6), (-1.4, 8.3, .3, .6), (-1.45, 7.9, .88, .55), (1.5, 2.8, .25, .5), (1.4, 10.5, .3, .6), (1.45, 11.2, .3, .6)): s.box((x, y, z), (k, k, k), wd, (0, 0, R.uniform(-.3, .3)), .01)
    rtable(s, -.55, 3.4, .5, .6, wd); s.lathe([(0, 0), (.08, 0), (.09, .04), (.03, .07), (.065, .1), (.07, .2), (.05, .27), (.03, .3)], s.glow('#ffc070', 3.5), (-.55, 3.4, .6), 16); s.point((-.55, 3.35, 1.0), '#ffab58', 60, .08); s.live((-.55, 3.3, .76), .8, '#ffb868', 'flame', .7)
    for y, k in ((-2.6, 1), (2.6, 1), (7.8, 1), (12.6, .7)): s.cyl((0, y-.4, 3.28), (0, y+.4, 3.28), .035, s.glow('#eaf4e0', 9*k), n=8); s.box((0, y, 3.34), (.2, 1, .05), metal); s.area((0, y, 3.2), (0, y, 0), .25, '#dcecd8', 75*k, .9); s.live((0, y, 3.25), 1.0, '#eaf4e0', 'faulty' if y == 2.6 else 'breathe', .5 if y == 2.6 else .15)
    im = s.render(6); L = s.project(); im.sky([(0, '#000000')]).merge().fog('#5a6258', 26, mx=.6, start=3).bloom(.15, thr=1).halo(L, .05).grade(1.25, 1.08, .88, vig=.45, bottom=.35).save('shelter', L)
if __name__ == '__main__':
    for n in sys.argv[1:]: t = time.time(); globals()[n](); print(n, round(time.time()-t, 1), 's', flush=True)
