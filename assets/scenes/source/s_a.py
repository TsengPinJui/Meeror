from kit import *
def roof(s, c, w, d, h, mat, curve=.55, over=.0, tile=None, n=14, ridge=None):
    """中式屋頂：兩坡、向上翹的簷角。c 是簷口中心"""
    hw, hd = w/2, d/2; V = []; nx, ny = 24, n
    for side in (-1, 1):
        b = len(V)
        for j in range(ny+1):
            t = j/ny; y = side*hd*(1-t); z = h*(t**1.55)
            for i in range(nx+1): u = i/nx*2-1; lift = curve*(abs(u)**4)*(1-t)**2*1.1; V.append((c[0]+u*hw*(1+.02*(1-t)), c[1]+y, c[2]+z+lift))
    F = [(b*(ny+1)*(nx+1)+j*(nx+1)+i, b*(ny+1)*(nx+1)+j*(nx+1)+i+1, b*(ny+1)*(nx+1)+(j+1)*(nx+1)+i+1, b*(ny+1)*(nx+1)+(j+1)*(nx+1)+i) for b in (0, 1) for j in range(ny) for i in range(nx)]
    o = s.mesh(V, F, mat, smooth=True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .12
    segs = []
    k = max(8, int(w/.28))
    for side in (-1, 1):
        for q in range(k+1):
            u = q/k*2-1; prev = None
            for j in range(ny+1):
                t = j/ny; p = (c[0]+u*hw*(1+.02*(1-t)), c[1]+side*hd*(1-t), c[2]+h*(t**1.55)+curve*(abs(u)**4)*(1-t)**2*1.1+.04)
                if prev: segs.append((prev, p, .055, .055))
                prev = p
    s.tubes(segs, mat, 5); s.boxes([((c[0], c[1], c[2]+h+.12), (w*.98, .22, .3))], ridge or mat)
def lantern(s, p, r=.28, color='#ff8038', k=5, live=True, a=.5):
    s.lathe([(r*.35, -r*1.05), (r*.8, -r*.75), (r, 0), (r*.8, r*.75), (r*.35, r*1.05)], s.glow(color, k), p, 16); dk = s.mat('#1a0f0a'); s.cyl((p[0], p[1], p[2]+r), (p[0], p[1], p[2]+r*1.35), r*.4, dk, n=12); s.cyl((p[0], p[1], p[2]-r*1.3), (p[0], p[1], p[2]-r), r*.38, dk, n=12); s.cyl((p[0], p[1], p[2]-r*2.3), (p[0], p[1], p[2]-r*1.3), r*.06, s.mat('#a02a18'), n=6)
    s.point(p, color, 20*k*r, r)
    if live: s.live(p, r*5, '#ff8a48', 'flame', a)
def old_street():
    s = S('old_street', (0, -9, 2.1), (.1, 20, 4.6), 62, 3); s.world_grad('#16233f', '#2c3552', .55)
    st = s.mat('#4b4d54', .5, scale=2.2, bump=.5, puddle=.9); s.plane((0, 30, 0), 9, 90, st)
    V = []
    for j in range(150):
        y = -9+j*.55
        for i in range(12): V.append(((-3.3+i*.6+(j % 2)*.3, y, .01), (.56, .51, .05+.03*s.rnd.random())))
    s.boxes(V, s.mat('#54565c', .42, scale=5, bump=.4, noise=.45, puddle=.75, name='stone'))
    wood = s.mat('#3a2317', .6, scale=4, stretch=(1, 1, .15), noise=.5); dark = s.mat('#20130d', .6, scale=4); tile = s.mat('#23272e', .5, scale=6); wall = s.mat('#6f675c', .85, scale=1.5, noise=.4)
    pane = [s.glow('#ffb765', k) for k in (1.1, 1.9, .7)]
    for side in (-1, 1):
        y = -7
        while y < 62:
            w = s.rnd.uniform(5.5, 8); two = s.rnd.random() < .62; x = side*6.1; f1 = 3.1; H2 = 5.9 if two else f1; cy = y+w/2; xf = side*3.9
            s.boxes([((x+side*.6, cy, H2/2), (4.2, w-.1, H2))], wall); s.boxes([((xf, y+i*w/4, f1/2), (.24, .24, f1)) for i in range(5)]+[((xf, cy, f1-.18), (.2, w, .3)), ((xf, cy, .35), (.14, w, .7)), ((xf, cy, 2.35), (.12, w, .1))], wood)
            for i in range(4):
                a, b = y+i*w/4+.16, y+(i+1)*w/4-.16
                if s.rnd.random() < .78: s.quad([(xf+side*.06, a, .72), (xf+side*.06, b, .72), (xf+side*.06, b, 2.3), (xf+side*.06, a, 2.3)], s.rnd.choice(pane)); s.boxes([((xf+side*.02, a+(b-a)*q/6, 1.5), (.05, .035, 1.6)) for q in range(1, 6)]+[((xf+side*.02, (a+b)/2, .72+1.58*q/6), (.05, b-a, .035)) for q in range(1, 6)], dark)
                else: s.boxes([((xf+side*.05, (a+b)/2, 1.5), (.08, b-a, 1.6))], dark)
            def eave(z, out, L, back=.25, rise=.8):
                """從簷口往上到屋脊。back 是屋脊比牆面退後多少"""
                n = 12; q = []; segs = []; g = lambda t: (xf+side*(back-(out+back)*(1-t)), z-.18+rise*t**1.5)
                for i in range(n): a0, a1 = g(i/n), g((i+1)/n); q.append([(a0[0], y-.1, a0[1]), (a0[0], y+L+.1, a0[1]), (a1[0], y+L+.1, a1[1]), (a1[0], y-.1, a1[1])])
                m = int(L/.26)
                for c in range(m+1):
                    yy = y+c*L/m; pr = None
                    for i in range(n+1):
                        u = g(i/n); p = (u[0], yy, u[1]+.05)
                        if pr: segs.append((pr, p, .055, .055))
                        pr = p
                s.quads(q, tile); s.tubes(segs, tile, 5); e = g(0); s.boxes([((e[0], y+L/2, e[1]-.05), (.1, L+.1, .1))], dark)
                if back > 1: r = g(1); s.boxes([((r[0], y+L/2, r[1]+.1), (.3, L+.2, .34))], tile); s.mesh([(xf+side*.3, y, z-.1), (r[0], y, r[1]), (r[0]+side*3, y, z-.1), (xf+side*.3, y+L, z-.1), (r[0], y+L, r[1]), (r[0]+side*3, y+L, z-.1)], [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2)], wall)
            eave(f1, 1.35, w, .35 if two else 2.6, .75 if two else 1.9)
            if two:
                s.boxes([((xf+side*.3, y+i*w/4, (f1+H2)/2+.3), (.18, .18, H2-f1)) for i in range(5)]+[((xf+side*.3, cy, H2-.1), (.2, w, .22)), ((xf-side*.05, cy, f1+1.55), (.07, w, .07)), ((xf-side*.05, cy, f1+1.1), (.07, w, .05))], wood)
                for i in range(4):
                    a, b = y+i*w/4+.14, y+(i+1)*w/4-.14
                    if s.rnd.random() < .6: s.quad([(xf+side*.34, a, f1+1.1), (xf+side*.34, b, f1+1.1), (xf+side*.34, b, H2-.3), (xf+side*.34, a, H2-.3)], s.rnd.choice(pane)); s.boxes([((xf+side*.3, a+(b-a)*q/5, (f1+.8+H2)/2), (.05, .03, 1.6)) for q in range(1, 5)], dark)
                eave(H2, 1.05, w, 2.6, 1.9)
            for q in range(2 if w > 6.5 else 1): yy = y+w*(.3+.42*q); lantern(s, (xf-side*1.15, yy, 2.55), s.rnd.uniform(.2, .27))
            y += w
    for i in range(5):
        y = 6+i*9; z = 5.0+.3*(i % 2); pts = [(-4+8*t, y, z-.9*(1-(2*t-1)**2)) for t in np.linspace(0, 1, 13)]; s.tubes([(a, b, .012, .012) for a, b in zip(pts, pts[1:])], dark)
        for t in (2, 4, 6, 8, 10): p = pts[t]; lantern(s, (p[0], p[1], p[2]-.32), .17, live=i < 3, a=.4)
    # 街底的塔樓
    for k in range(3): w = 9-k*1.9; z = 4+k*4.2; s.box((0, 68, z), (w, w, 4.2), s.mat('#2c1a14')); roof(s, (0, 68, z+2), w*1.5, w*1.5, 1.5, tile, 1.2); s.quads([[(x-.5, 68-w/2-.05, z-.6), (x+.5, 68-w/2-.05, z-.6), (x+.5, 68-w/2-.05, z+.9), (x-.5, 68-w/2-.05, z+.9)] for x in np.linspace(-w/2+1, w/2-1, 4)], pane[1])
    s.sun((.3, .5, -1), '#8fa8e0', .25, .05); im = s.render(); L = s.project()
    im.sky([(0, '#0c1630'), (.3, '#223158'), (.45, '#4a4a6a')]).stars(220, .4, .5).disc(.72, .1, .045, '#fff3d6', 1.6, .2, .18, tex=.5).clouds('#3c4870', .5, 3, 4, .45, .8, 8, 0, .42).merge()
    im.fog('#4d4a63', 60, mx=.85).mist(.47, .05, '#7a5a58', .35, behind=20).bloom(.16, thr=.9).halo(L, .05).grade(1.5, 1.05, .82, (1, 1, 1), vig=.4, bottom=.25).save('old_street', L)

def palace():
    s = S('palace', (0, -46, 3.4), (0, 10, 12.5), 50, 5); s.world_grad('#5a6fa0', '#e0a070', .75)
    red = s.mat('#7c2317', .55, scale=2, noise=.35); tile = s.mat('#a8742a', .38, scale=5, noise=.35); stone = s.mat('#a39a8e', .65, scale=1.2, noise=.3, bump=.3); gold = s.mat('#b98a3a', .35, .7, scale=6); dark = s.mat('#2a1410', .6); blue = s.mat('#274a5c', .6, scale=8, noise=.5)
    s.plane((0, -10, 0), 160, 150, s.mat('#857c72', .55, scale=.8, noise=.3, puddle=.5, bump=.25))
    V = [((i*3-60+(j % 2)*1.5, -60+j*1.6, .01), (2.94, 1.55, .05)) for j in range(50) for i in range(42)]; s.boxes(V, s.mat('#8d857b', .5, scale=1.4, noise=.35, puddle=.55, name='pave'))
    for k in range(3):
        w, d, z = 64-k*8, 34-k*5, k*1.9; s.box((0, 22, z+.95), (w, d, 1.9), stone); y0 = 22-d/2
        for sx in (-1, 1):
            n = int((w/2-5)/1.5); s.boxes([((sx*(5+i*1.5), y0+.2, z+1.9+.55), (.22, .22, 1.1)) for i in range(n)]+[((sx*(5+(n-1)*.75), y0+.2, z+1.9+.72), ((n-1)*1.5, .1, .16)), ((sx*(5+(n-1)*.75), y0+.2, z+1.9+.35), ((n-1)*1.5, .1, .5))], stone)
        for q in range(9): s.boxes([((0, y0-.45*(9-q)+.2, z+1.9*(q+.5)/9/1), (9.4, .5, 1.9*(q+1)/9))], stone) if 0 else None
        s.boxes([((0, y0-(8-q)*.42, z+(q+1)*1.9/18), (9.4, .44, (q+1)*1.9/9)) for q in range(9)], stone); s.boxes([((0, y0-(8-q)*.42-.21, z+(q+1)*1.9/9-.01), (9.4, .06, .07)) for q in range(9)], s.mat('#4e463f', .9)); s.boxes([((sx*4.9, y0-1.9, z+.95), (.5, 4.2, 2.3)) for sx in (-1, 1)], stone)
    Z = 5.7; Y = 24; W0 = 40; D0 = 17; H1 = 8.5
    s.box((0, Y, Z+H1/2), (W0-5, D0-5, H1), red); s.boxes([((x, Y-D0/2+1, Z+H1/2), (.95, .95, H1)) for x in np.linspace(-W0/2+2, W0/2-2, 10)], red)
    yf = Y-D0/2+2.45
    for i in range(9):
        x0 = -W0/2+2+i*(W0-4)/9; w = (W0-4)/9; s.quad([(x0+.6, yf, Z+.9), (x0+w-.6, yf, Z+.9), (x0+w-.6, yf, Z+6.2), (x0+.6, yf, Z+6.2)], s.glow('#ffb45e', 1.5)); s.boxes([((x0+.6+(w-1.2)*q/8, yf-.05, Z+3.5), (.1, .08, 5.4)) for q in range(9)]+[((x0+w/2, yf-.05, Z+.9+5.3*q/9), (w-1.2, .08, .08)) for q in range(10)], dark)
    s.boxes([((0, Y-D0/2+1, Z+H1-.5), (W0-3, .7, 1.1)), ((0, Y-D0/2+1, Z+H1-1.6), (W0-3, .5, .5))], blue); s.boxes([((x, Y-D0/2+.5, Z+H1+.3), (.7, 1.4, .8)) for x in np.linspace(-W0/2+2, W0/2-2, 28)], blue)
    roof(s, (0, Y, Z+H1+.5), W0+5, D0+6, 4.2, tile, 1.7); s.box((0, Y, Z+H1+5), (W0-9, D0-7, 4.4), red); s.boxes([((x, Y-(D0-7)/2-.1, Z+H1+5.6), (.5, .5, 3)) for x in np.linspace(-14, 14, 10)], red); s.boxes([((0, Y-(D0-7)/2-.2, Z+H1+6.5), (W0-9, .6, 1))], blue); roof(s, (0, Y, Z+H1+7.1), W0-1, D0+1, 6.2, tile, 1.9, ridge=gold)
    for sx in (-1, 1): s.cyl((sx*(W0/2-1.6), Y, Z+H1+13.2), (sx*(W0/2-1.9), Y, Z+H1+15), .5, gold, .12); 
    for sx in (-1, 1):
        for y in (-32, -20, -8): s.box((sx*8.5, y, .5), (1.3, 1.3, 1), stone); s.cyl((sx*8.5, y, 1), (sx*8.5, y, 2.6), .16, stone); s.box((sx*8.5, y, 2.9), (.8, .8, .7), s.glow('#ffab55', 4)); roof(s, (sx*8.5, y, 3.25), 1.5, 1.5, .5, stone, .15, n=6); s.point((sx*8.5, y-.1, 2.2), '#ff9a48', 160, .3); s.live((sx*8.5, y-.5, 2.9), 1.8, '#ffb066', 'flame', .5)
    for sx in (-1, 1): s.box((sx*38, 30, 6), (14, 60, 12), red); roof(s, (sx*38, 30, 12), 20, 62, 5, tile, 1)
    s.sun((.9, .5, -.42), '#ffb070', 3.2, .03); im = s.render(); L = s.project()
    im.sky([(0, '#3a4a7c'), (.2, '#8a7a98'), (.38, '#e79a72'), (.5, '#ffd09a')]).clouds('#ffcfa8', .75, 3, 4, .46, .78, 12, 0, .5, '#8a6f8c').merge().fog('#c98f86', 260, mx=.7).mist(.55, .03, '#f3c3a0', .25, behind=40).bloom(.14, thr=1.1).grade(1.0, 1.16, .95, vig=.35, bottom=.35).save('palace', L)
def bamboo():
    s = S('bamboo', (0, -6, 1.5), (.2, 20, 4.2), 62, 7); s.world_grad('#cfe6c8', '#8fae8c', .9); R = s.rnd
    fn = lambda X, Y: s.noise2(X, Y, .25, 4, 1)*.7-.35+np.clip(abs(X-np.sin(Y*.14)*1.1)-1.1, 0, 8)*.16
    s.grid(-22, 22, -8, 70, 130, 200, fn, s.mat('#4a4a2c', .9, scale=3, noise=.5, bump=.6)); path = s.mat('#8a8374', .7, scale=2, noise=.35, bump=.5)
    for j in range(70):
        y = -6+j*.75+R.uniform(-.1, .1); c = math.sin(y*.14)*1.1; z = float(fn(np.array([[c]]), np.array([[y]]))[0, 0]); o = s.box((c+R.uniform(-.15, .15), y, z+.03), (R.uniform(1.3, 1.8), .6, .12), path, (0, 0, R.uniform(-.12, .12)), .03)
    g1 = s.mat('#6f9440', .42, scale=1.5, noise=.35, bump=0, stretch=(1, 1, .2)); g2 = s.mat('#4b7236', .42, scale=1.5, noise=.35, bump=0, stretch=(1, 1, .2)); g3 = s.mat('#8ea85a', .42, scale=1.5, noise=.35, bump=0, name='g3'); segs = {0: [], 1: [], 2: []}; leaves = []
    for i in range(330):
        y = R.uniform(-3.5, 48); c = math.sin(y*.14)*1.1; sd = R.choice((-1, 1)); x = c+sd*(R.uniform(1.55, 3)+abs(R.gauss(0, 1))*3.2*(1+y*.03)); 
        if y < 1.5 and abs(x) < 1.9: continue
        r = R.uniform(.045, .085); hh = R.uniform(11, 16); lx, ly = R.gauss(0, .05), R.gauss(0, .04); k = R.choice((0, 0, 1, 1, 2)); n = 26; pr = (x, y, -.3)
        for j in range(n): t = (j+1)/n; bend = t**3*R.uniform(.2, .5)*sd*-1; p = (x+lx*hh*t+bend*2, y+ly*hh*t, hh*t); segs[k].append((pr, p, r*(1-.6*t), r*(1-.6*t)*.97)); segs[k].append(((p[0], p[1], p[2]-.02), (p[0], p[1], p[2]+.02), r*(1-.6*t)*1.22, r*(1-.6*t)*1.22)); pr = p; (leaves.extend((p[0]+R.gauss(0, .55), p[1]+R.gauss(0, .55), p[2]+R.gauss(-.1, .35)) for _ in range(13)) if t > .36 else None)
    for k, m in ((0, g1), (1, g2), (2, g3)): s.tubes(segs[k], m, 7)
    s.cards(leaves, .2, s.leafmat('#6f9a3c', .6), .13, .3); G = [(x, y, float(z)) for x, y in zip(s.np.uniform(-10, 10, 9000), s.np.uniform(-4, 40, 9000)) if abs(x-math.sin(y*.14)*1.1) > 1 for z in [fn(np.array([[x]]), np.array([[y]]))[0, 0]]]; s.grass(G, .28, s.leafmat('#5c7a34', .4), .012)
    for y, sd in ((5, -1), (15, 1)):
        c = math.sin(y*.14)*1.1+sd*1.55; st = s.mat('#77766c', .8, scale=3, noise=.4, bump=.5); s.cyl((c, y, .1), (c, y, 1), .13, st, n=10); s.box((c, y, 1.06), (.5, .5, .1), st); s.box((c, y, 1.3), (.3, .3, .36), s.glow('#ffd28a', 2.2)); s.lathe([(.48, 1.48), (.36, 1.62), (.1, 1.84), (0, 1.9)], st, (c, y, 0), 4); s.live((c, y-.2, 1.3), .9, '#ffd79a', 'flame', .4)
    s.sun((-.45, -.35, -1), '#fff0c0', 4.2, .04); im = s.render(4); L = s.project()
    im.sky([(0, '#dcebc8'), (.5, '#f0f4dc')]).merge().fog('#d5e4c4', 17, mx=.93, start=3).rays(.62, -.12, '#fff3c8', .35, 46, .8, .5).bloom(.14, thr=1).grade(.72, 1.1, .95, (1, 1.01, .97), vig=.4, bottom=.4).save('bamboo', L)
def courtyard():
    s = S('courtyard', (0, -9, 1.9), (0, 8, 2.9), 58, 11); s.world_grad('#2a3860', '#3a4468', .6); R = s.rnd; snow = s.mat('#c8d2e4', .8, scale=3, noise=.12, bump=.35); wall = s.mat('#c2c2c6', .85, scale=1, noise=.22, bump=.12); tile = s.mat('#2a2f38', .5, scale=6); wood = s.mat('#3a221a', .6, scale=4)
    s.grid(-16, 16, -10, 40, 130, 200, lambda X, Y: s.noise2(X, Y, .5, 4, 2)*.25-.12+np.where(abs(X) < 1.1, -.03, .06), snow)
    for j in range(24): s.box((R.uniform(-.08, .08), -8+j*.8, .05), (1.7, .62, .08), s.mat('#6a6f7c', .5, scale=3, noise=.35, puddle=.5), (0, 0, R.uniform(-.05, .05)), .03)
    # 月洞門：牆上開一個圓
    r0 = 2.05; cz = 2.25; y = 4; n = 64; HW = 11; top = 5.1; V = []; F = []
    for i in range(n+1):
        t = 2*math.pi*i/n-math.pi/2; cx, sz = math.cos(t), math.sin(t); k = min(HW/abs(cx) if abs(cx) > 1e-6 else 1e9, (top-cz)/sz if sz > 0 else (cz+.3)/-sz if sz < 0 else 1e9); V += [(cx*r0, y, cz+sz*r0), (cx*k, y, cz+sz*k), (cx*r0, y+.5, cz+sz*r0)]
    F = [(3*i, 3*i+3, 3*i+4, 3*i+1) for i in range(n)]+[(3*i, 3*i+2, 3*i+5, 3*i+3) for i in range(n)]; s.mesh(V, F, wall)
    ring = [(math.cos(2*math.pi*i/48)*(r0+.02), y-.03, cz+math.sin(2*math.pi*i/48)*(r0+.02)) for i in range(49)]; s.tubes([(a, b, .11, .11) for a, b in zip(ring, ring[1:])], s.mat('#7d828c', .6, scale=5), 8)
    roof(s, (0, y+.25, top), HW*2, 1.5, .55, tile, .25, n=7); 
    o = s.grid(-HW, HW, y-.42, y+.92, 200, 12, lambda X, Y: top+.3+.42*(1-abs(Y-y-.25)/.67)**1.3+(s.noise2(X, Y, 2, 3, 4)-.4)*.1, snow); o.modifiers.new('s', 'SOLIDIFY').thickness = .1
    # 門後的廳堂
    s.box((0, 20, 2), (12, 4, 4), wood); s.quads([[(x-.65, 17.95, .9), (x+.65, 17.95, .9), (x+.65, 17.95, 3.2), (x-.65, 17.95, 3.2)] for x in (-4, -2.4, -.8, .8, 2.4, 4)], s.glow('#ffb765', 2.6)); s.boxes([((x+q*.26, 17.9, 2), (.05, .06, 2.4)) for x in (-4, -2.4, -.8, .8, 2.4, 4) for q in range(-2, 3)], wood); roof(s, (0, 20, 4), 15, 7.5, 2.6, tile, 1.1); s.area((0, 17, 2), (0, 5, 0), 8, '#ffad5e', 260, 2)
    for x in (-3.3, 3.3): lantern(s, (x, y-.75, 3.5), .26, '#ff8a40', 6); s.cyl((x, y-.75, 3.85), (x, y-.75, 4.9), .015, wood)
    bark = s.mat('#2a1d1c', .85, scale=6, noise=.4, bump=.6)
    s.tree((-3.6, -.6, 0), 5.6, bark, s.leafmat('#d8405e', .5, .05), 4, .62, .15, .055, 16, (.34, 0), .2); s.tree((5.4, 1.6, 0), 4.6, bark, s.leafmat('#e0607a', .5, .05), 4, .6, .12, .055, 14, (-.3, 0), .2)
    st = s.mat('#6a6c74', .8, scale=2, noise=.4, bump=.6); s.rocks([(-4.6, .6, .1), (-5.4, -1, 0), (4.3, -.2, 0), (5.6, .2, .1), (-3, 2.6, 0)], st, .4, .9)
    s.sun((.35, .5, -1), '#aebfff', .9, .03); im = s.render(); L = s.project()
    im.sky([(0, '#0e1936'), (.3, '#25365f'), (.5, '#465078')]).stars(200, .4, .5).disc(.3, .1, .05, '#f4f1e4', 1.7, .25, .25, tex=.5).clouds('#4a587e', .5, 3, 4, .45, .8, 5, 0, .4).merge().fog('#525f88', 55, mx=.8).mist(.55, .06, '#7480a4', .25).bloom(.2, thr=1).halo(L, .07).grade(1.45, 1.06, .95, vig=.4, bottom=.4).save('courtyard', L)
def river():
    s = S('river', (0, -14, 3.2), (.6, 30, 5.2), 52, 13); s.world_grad('#b9c4d8', '#efd9c8', .9); R = s.rnd; s.plane((0, 200, 0), 900, 800, s.water('#1c2a33', .05, .5, .22, (1, .35, 1)))
    rock = s.mat('#46504f', .9, scale=.12, noise=.45, bump=.5, two='#68706a')
    def peak(x, y, h, w, sd):
        def f(X, Y): d = np.hypot((X-x)/w, (Y-y)/(w*.8)); n = s.noise2(X, Y, .07, 6, sd, True); return h*np.clip(1-d, 0, 1)**.62*(.5+.75*n)-1.2
        s.grid(x-w, x+w, y-w, y+w, 120, 120, f, rock)
    for p in ((-38, 95, 40, 24, 3), (34, 120, 52, 30, 4), (-8, 190, 62, 34, 5), (72, 200, 70, 45, 6), (-85, 200, 66, 46, 8), (14, 320, 80, 50, 9), (-60, 330, 90, 60, 10), (80, 360, 92, 60, 2)): peak(*p)
    wood = s.mat('#2a1c14', .7, scale=3, noise=.4, stretch=(1, .2, 1)); bx, by = 2.2, 13; V = []; F = []; n = 16
    for i in range(n+1):
        t = i/n*2-1; w = .78*(1-abs(t)**2.6)+.05; z = .32+.5*abs(t)**2.4; x = bx+t*3.4
        V += [(x, by-w, z), (x, by-w*.7, z-.42), (x, by+w*.7, z-.42), (x, by+w, z)]
    for i in range(n):
        for k in range(3): F.append((i*4+k, i*4+k+1, i*4+k+5, i*4+k+4))
    o = s.mesh(V, F, wood, smooth=True); o.modifiers.new('s', 'SOLIDIFY').thickness = .06; cv = []
    for i in range(13): a = math.pi*i/12; cv.append((math.cos(a)*.78, .32+math.sin(a)*1.15))
    g = lambda u: 1-.22*abs(u)**2.5; s.quads([[(bx+u0*1.25, by+a[0]*g(u0), .32+(a[1]-.32)*g(u0)), (bx+u1*1.25, by+a[0]*g(u1), .32+(a[1]-.32)*g(u1)), (bx+u1*1.25, by+b[0]*g(u1), .32+(b[1]-.32)*g(u1)), (bx+u0*1.25, by+b[0]*g(u0), .32+(b[1]-.32)*g(u0))] for a, b in zip(cv, cv[1:]) for u0, u1 in zip(np.linspace(-1, 1, 11), np.linspace(-1, 1, 11)[1:])], s.mat('#5c4a30', .85, scale=8, noise=.5, bump=.5, stretch=(.2, 1, 1))); s.cyl((bx+2.6, by, .5), (bx+2.6, by, 2.3), .03, wood, n=8); s.cyl((bx+2.6, by, 2.25), (bx+3, by, 2.2), .02, wood, n=8); lantern(s, (bx+3, by, 1.85), .17, '#ff9a4a', 7)
    for x0, y0, k in ((-2.7, -6.5, 1), (2.9, -6.8, -1)): P = [(x0+R.gauss(0, .55), y0+R.gauss(0, .9), 0) for _ in range(260)]; s.grass(P, 2.6, s.leafmat('#5a5a3c', .3), .018, .16); s.cards([(p[0]+R.gauss(0, .25), p[1], R.uniform(2, 3.2)) for p in P[:150]], .13, s.leafmat('#c9b79a', .6), .25, 1.5)
    s.sun((.2, -1, -.28), '#ffe0c0', 1.6, .08); im = s.render(); L = s.project()
    im.sky([(0, '#6f8fbe'), (.22, '#b9b6cc'), (.38, '#f5c9a8'), (.55, '#ffdfc0')]).disc(.64, .3, .04, '#ffdcb4', 1.4, .3, .25).clouds('#ffffff', .35, 2, 5, .48, .85, 6, 0, .4).merge().fog('#e2cfc4', 190, 0, 46, .9, '#b4c2da').mist(.6, .035, '#f4ece6', .8, 4, 8, 7, behind=40).mist(.52, .04, '#efe6e2', .6, 3, 9, 7, behind=80).bloom(.1, thr=1).grade(.85, 1.1, 1.25, vig=.3, bottom=.35).save('river', L)
def tavern():
    s = S('tavern', (0, -6.4, 1.75), (.15, 5, 2.0), 64, 17); s.world((.02, .018, .02), .4); R = s.rnd; wood = s.mat('#4a2a18', .55, scale=3, noise=.45, bump=.25, stretch=(1, .15, 1)); wv = s.mat('#4a2a18', .55, scale=3, noise=.45, bump=.25, stretch=(1, 1, .15), name='wv'); dk = s.mat('#2a170e', .6, scale=4, noise=.4); wall = s.mat('#8d7456', .9, scale=1, noise=.35)
    s.boxes([((x, 1, -.03), (.3, 18, .06)) for x in np.arange(-5, 5.1, .31)], wood); s.box((0, 1, -.1), (11, 19, .1), dk); s.area((0, -3, 5.6), (0, 3, 0), 7, '#ffb26a', 260); s.box((0, 8.6, 3), (12, .2, 7), wall); s.box((-5.1, 1, 3), (.2, 18, 7), wall); s.box((5.1, 1, 3), (.2, 18, 7), wall)
    s.boxes([((x, y, 2.9), (.26, .26, 5.8)) for x in (-3.4, 3.4) for y in (-1.5, 3, 7.5)]+[((x, 8.45, 2.9), (.22, .22, 6)) for x in (-4.9, -1.7, 1.7, 4.9)], wv)
    s.boxes([((0, y, 3.25), (10.2, .24, .3)) for y in (3, 7.5)]+[((x, 1, 3.5), (.2, 18, .22)) for x in (-3.4, 3.4)]+[((0, y, 5.9), (10.2, .26, .32)) for y in (-3, 0, 3, 6)], dk); s.boxes([((sx*4.3, 1, 3.3), (1.8, 18, .12)) for sx in (-1, 1)]+[((0, 8, 3.3), (10, 1.6, .12))], wood); s.box((0, 1, 6.1), (11, 18, .1), dk)
    s.boxes([((sx*3.4, -7+i*.28, 3.85), (.05, .05, .9)) for sx in (-1, 1) for i in range(52)]+[((sx*3.4, 1, 4.3), (.1, 18, .09)) for sx in (-1, 1)]+[((-3.4+i*.28, 7.25, 3.85), (.05, .05, .9)) for i in range(25)]+[((0, 7.25, 4.3), (6.8, .1, .09))], dk)
    # 櫃台與酒罈
    s.box((0, 6.6, .55), (4.6, .7, 1.1), wv); s.box((0, 6.55, 1.13), (4.9, .9, .08), wood); s.boxes([((0, 8.3, z), (3.2, .4, .05)) for z in (1.3, 1.9, 2.5)], dk); jar = s.mat('#5a3322', .35, scale=5, noise=.4); red = s.mat('#9a2a1a', .8)
    for z in (1.33, 1.93, 2.53):
        for x in np.arange(-1.4, 1.5, .4): h = R.uniform(.28, .38); s.lathe([(0, 0), (.1, 0), (.15, h*.45), (.12, h*.8), (.07, h*.9), (.08, h)], jar, (x, 8.28, z), 14); s.lathe([(.085, h*.93), (.09, h*1.05), (0, h*1.1)], red, (x, 8.28, z), 12)
    def table(x, y, a=0):
        s.box((x, y, .78), (1.15, 1.15, .07), wood, (0, 0, a), .01); s.boxes([((x+math.cos(a+q)*.62, y+math.sin(a+q)*.62, .38), (.08, .08, .76), a) for q in (.785, 2.356, 3.927, 5.498)], wv)
        for q in range(4): b = a+q*math.pi/2; c = (x+math.cos(b)*1.0, y+math.sin(b)*1.0); s.box((c[0], c[1], .44), (.3, 1.05, .05), wood, (0, 0, b)); s.boxes([((c[0]-math.sin(b)*e, c[1]+math.cos(b)*e, .21), (.24, .06, .42), b) for e in (-.42, .42)], wv)
        s.lathe([(0, 0), (.07, 0), (.1, .1), (.05, .2), (.035, .24)], jar, (x-.2, y+.1, .815), 14); [s.lathe([(.02, 0), (.045, .05), (.05, .06)], s.mat('#c9c2b0', .3), (x+dx, y+dy, .815), 12) for dx, dy in ((.2, -.2), (.3, .15))]
        s.cyl((x+.02, y-.05, .815), (x+.02, y-.05, .93), .022, s.mat('#d8ccb0', .5), n=8); s.ball((x+.02, y-.05, .965), .022, s.glow('#ffc060', 30), (1, 1, 1.7), 2); s.point((x+.02, y-.05, 1.05), '#ffa040', 9, .05); s.live((x+.02, y-.05, .97), .35, '#ffb050', 'flame', .7)
    table(-1.55, .2, .1); table(1.75, 1.3, -.15); table(-1.7, 3.9, .05); table(1.5, 4.3, .2)
    for x, y, z, r in ((-1.9, 2.6, 2.95, .24), (1.9, 2.6, 2.95, .24), (0, 6.9, 2.6, .2), (-3.1, -.6, 2.7, .22), (3.1, -.6, 2.7, .22), (0, 1.4, 4.6, .22)): lantern(s, (x, y, z), r, '#ffb070', 3.2); s.cyl((x, y, z+r), (x, y, 6), .01, dk, n=5)
    s.quads([[(x-.5, 8.48, 4), (x+.5, 8.48, 4), (x+.5, 8.48, 5.3), (x-.5, 8.48, 5.3)] for x in (-3.3, 0, 3.3)], s.glow('#4a68a8', .5)); s.boxes([((x+q*.17, 8.42, 4.65), (.04, .05, 1.3)) for x in (-3.3, 0, 3.3) for q in range(-3, 4)], dk)
    im = s.render(6); L = s.project(); im.sky([(0, '#000000')]).merge().fog('#6a4a30', 45, mx=.35).bloom(.08, thr=1.2).grade(3.1, 1.05, .74, (.95, 1, 1.06), vig=.38, bottom=.3).save('tavern', L)
if __name__ == '__main__':
    for n in sys.argv[1:]: t = time.time(); globals()[n](); print(n, round(time.time()-t, 1), 's', flush=True)
