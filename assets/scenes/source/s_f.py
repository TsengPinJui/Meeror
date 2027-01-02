from props import *
from s_a import roof
def mforest():
    """魔法森林：巨木、發光的菇和光點"""
    s = S('mforest', (0, -8, 1.5), (.2, 14, 3.6), 62, 91); s.world_grad('#183040', '#2a5a60', .5); R = s.rnd; path = lambda y: math.sin(y*.16)*1.4; f = lambda X, Y: np.clip(abs(X-np.sin(Y*.16)*1.4)-1.0, 0, 8)*.2+s.noise2(X, Y, .5, 4, 2)*.3-.1
    s.grid(-24, 24, -9, 60, 160, 220, f, s.mat('#2c3a2a', .95, scale=2, noise=.45, bump=.7, two='#3c4a30')); bark = s.mat('#33302c', .95, scale=3, noise=.5, bump=1); h0 = lambda x, y: float(f(np.array([[x]]), np.array([[y]]))[0, 0])
    for i in range(46):
        y = R.uniform(-4, 50); sd = R.choice((-1, 1)); x = path(y)+sd*(2.5+max(0, 7-y)*.3+abs(R.gauss(0, 1))*(2.5+y*.12)); r = R.uniform(.3, .62)*(1.1 if i % 4 else 1.9); P = [Vector((x, y, h0(x, y)-.3))]
        for k in range(7): P.append(P[-1]+Vector((R.uniform(-.28, .28), R.uniform(-.2, .2), R.uniform(1.8, 2.6))))
        s.tubes([(a, b, r*(1.5 if k == 0 else 1.05-k*.1), r*(1.02-(k+1)*.1)) for k, (a, b) in enumerate(zip(P, P[1:]))]+[(P[0]+Vector((0, 0, .9)), P[0]+Vector((math.cos(a)*r*3.2, math.sin(a)*r*3.2, .05)), r*.5, r*.12) for a in [R.uniform(0, 6.28) for _ in range(6)]]+[(P[k], P[k]+Vector((R.choice((-1, 1))*R.uniform(1.2, 3), R.uniform(-1, 1), R.uniform(.6, 1.8))), r*.3, r*.06) for k in (4, 5, 6, 6)], bark, 9)
        s.cards([tuple(P[R.randint(4, 7)]+Vector((R.gauss(0, 1.9), R.gauss(0, 1.5), R.gauss(.6, .9)))) for _ in range(420)], .17, s.leafmat(R.choice(('#1f5a52', '#2a6a58', '#245062')), .5))
    st = s.mat('#8aa0a0', .6, scale=4, noise=.2); cols = (('#48f0d8', '#5ab0ff'), ('#8ad0ff', '#7a8cff'), ('#c890ff', '#b070ff'))
    for i in range(84):
        y = R.uniform(-4.5, 20); x = path(y)+R.choice((-1, 1))*R.uniform(1.15, 3.6); z = h0(x, y); h = R.uniform(.1, .5)*(1 if i % 6 else 2.3); r = .42*h**.8; c = cols[i % 3]; s.cyl((x, y, z-.05), (x+R.uniform(-.05, .05), y, z+h), .05*h**.6, st, .03*h**.6); s.lathe([(r*.2, -.02), (r, 0), (r*.9, .22*r), (r*.5, .5*r), (0, .62*r)], s.mat(c[1], .5, emit=.9, noise=.2), (x, y, z+h), 18); s.lathe([(r*.15, 0), (r*.95, .012)], s.glow(c[0], 5), (x, y, z+h-.02), 18)
        if h > .32: s.point((x, y-.1, z+h-.12), c[0], 26*h, .08); s.live((x, y, z+h), r*3.4, c[0], 'breathe', .55)
    s.grass([(path(y)+R.choice((-1, 1))*(1.1+abs(R.gauss(0, 2.2))), y, 0) for y in s.np.uniform(-7, 30, 9000)], .3, s.leafmat('#2f7a5a', .5, .03), .01); s.boxes([((path(y)+R.uniform(-.55, .55), y, h0(path(y), y)+.05), (R.uniform(.5, .8), R.uniform(.35, .5), .07), R.uniform(-.4, .4)) for y in np.arange(-6, 26, .62)], s.mat('#5f6a66', .8, scale=3, noise=.35))
    s.area((3, 42, 15), (0, 8, 1), 12, '#a8f0e0', 5200, 12); s.sun((.3, -.5, -.8), '#90c8e0', .5, .2); im = s.render(4); L = s.project(); im.sky([(0, '#0c2a34'), (.35, '#2a6a70'), (.55, '#8ad0c0')]).merge().fog('#4aa09a', 38, mx=.9, tex=.3).mist(.56, .05, '#a8e8d8', .4, behind=12).rays(.56, .22, '#c8fff0', .22, 40, .8, .6).bloom(.24, thr=.85).halo(L[:16], .05).grade(1.5, 1.05, .9, vig=.4, bottom=.3).save('mforest', L, extra={'fx': 'spore'})
def island():
    """浮空島：雲上的島、瀑布和樓閣"""
    s = S('island', (0, -34, 15), (0, 20, 16.5), 54, 93); s.world_grad('#8ab0e0', '#ffe0c8', .9); R = s.rnd; rock = s.mat('#6a6a64', .9, scale=.35, noise=.45, bump=.9, two='#8a7f6c'); top = s.mat('#6d8a4a', .95, scale=.8, noise=.4, bump=.5); bk = s.mat('#4a3a2c', .9, scale=4); lf = [s.leafmat(c, .5) for c in ('#5f8a48', '#7a9a4a', '#e8a8b8')]; wf = s.mat('#eaf4ff', .4, emit=.7, noise=.3, alpha=.8)
    def isle(x, y, z, r, d, n=90, m=60, sd=0):
        V = []; 
        for j in range(m+1):
            t = j/m; rr = r*(1-t)**.72*(1+.0*t)
            for i in range(n): a = 2*math.pi*i/n; q = Vector((math.cos(a)*1.3+sd, math.sin(a)*1.3, t*2.4)); k = 1+.34*mnoise.noise(q)+(.42*mnoise.noise(Vector((q.x*3, q.y*3, q.z*2.2+sd)))+.2*mnoise.noise(Vector((q.x*8, q.y*8, q.z*4))))*min(1, t*4+.12); V.append((x+math.cos(a)*rr*k, y+math.sin(a)*rr*k, z-d*t-abs(mnoise.noise(q*2.3))*d*.16*min(1, t*6)))
        s.mesh(V, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(m) for i in range(n)], rock)
        G = [(x, y, z+r*.1)]+[(x+math.cos(a)*r*q*(1+.34*mnoise.noise(Vector((math.cos(a)*1.3+sd, math.sin(a)*1.3, 0)))), y+math.sin(a)*r*q*(1+.34*mnoise.noise(Vector((math.cos(a)*1.3+sd, math.sin(a)*1.3, 0)))), z+r*.1*(1-q*q)) for q in (.35, .7, 1.0) for a in [2*math.pi*i/48 for i in range(48)]]; F = [(0, 1+i, 1+(i+1) % 48) for i in range(48)]+[(1+48*k+i, 1+48*(k+1)+i, 1+48*(k+1)+(i+1) % 48, 1+48*k+(i+1) % 48) for k in (0, 1) for i in range(48)]; s.mesh(G, F, top, True)
        for k in range(int(r*3.2)):
            a, q = R.uniform(0, 6.28), R.uniform(.35, .92); p = (x+math.cos(a)*r*q, y+math.sin(a)*r*q, z+r*.1*(1-q*q)-.1)
            if math.hypot(p[0]-x, p[1]-(y-r*.3)) < r*.34: continue
            s.tree(p, R.uniform(1.6, 3.2)*(r/8)**.4, bk, R.choice(lf), 4, .65, .07, .16, 9, (0, 0), 0, .35, False, 3)
    isle(1.5, 16, 15, 9, 15, sd=1); isle(-15, 42, 24, 7, 11, sd=4); isle(19, 62, 31, 9, 14, sd=7); isle(-22, 100, 40, 13, 20, sd=9); isle(-7.8, 4, 9.5, 2.3, 4.2, 50, 30, 12); isle(10.5, 8, 21.5, 1.7, 3.2, 50, 30, 15); isle(30, 130, 52, 15, 24, sd=18)
    wood = s.mat('#8a3a2c', .6, scale=2); tile = s.mat('#3d6a70', .45, scale=3)
    for (cx, cy, cz, k0) in ((1.5, 13.5, 15.8, 1.0), (-15, 40, 24.6, .8)):
        for k in range(3): w = (4.2-k*.95)*k0; z = cz+k*2.1*k0; s.box((cx, cy, z+.8*k0), (w, w, 1.6*k0), wood); s.quads([[(cx+x-.3*k0, cy-w/2-.04, z+.3*k0), (cx+x+.3*k0, cy-w/2-.04, z+.3*k0), (cx+x+.3*k0, cy-w/2-.04, z+1.25*k0), (cx+x-.3*k0, cy-w/2-.04, z+1.25*k0)] for x in (-w/3.2, 0, w/3.2)], s.glow('#ffd08a', 1.8)); roof(s, (cx, cy, z+1.55*k0), w*1.55, w*1.55, .9*k0, tile, .6*k0)
    for x, y, z, w, h in ((-4.3, 8.9, 15.1, .55, 30), (-3.6, 8.5, 15.1, .22, 30), (8.3, 10.6, 15.1, .36, 26), (-12, 36.4, 24, .5, 34)):
        q = [[(x-w/2+math.sin(t*9)*.05, y-.2-t*.9, z-h*t), (x+w/2+math.sin(t*8)*.05, y-.2-t*.9, z-h*t), (x+w/2*(1+(t+.05)*.8), y-.2-(t+.05)*.9, z-h*(t+.05)), (x-w/2*(1+(t+.05)*.8), y-.2-(t+.05)*.9, z-h*(t+.05))] for t in np.arange(0, 1, .05)]; s.quads(q, wf)
    s.sun((-.6, .5, -.55), '#ffe0b8', 3.8, .04); im = s.render(4); L = s.project(); im.sky([(0, '#4a7cc0'), (.3, '#9cc0e4'), (.5, '#ffe2cc'), (.7, '#ffeadc')]).disc(.84, .2, .03, '#fff2d8', 2.2, .4, .35).clouds('#ffffff', .75, 2.6, 2.4, .46, .78, 27, 0, .75, '#c4c8de').merge().fog('#f4e2dc', 170, mx=.85).mist(.74, .07, '#ffffff', .9, 3, 41, 4, behind=46).mist(.86, .09, '#fff6f2', 1, 3, 43, 4, behind=30).mist(1, .11, '#f4eef4', 1, 3, 45, 4, behind=8).bloom(.1, thr=1.05).grade(.74, 1.2, 1.12, vig=.32, bottom=.34).save('island', L)
def altar():
    """祭壇與法陣：石柱圍成一圈，地上的陣在發光"""
    s = S('altar', (0, -9.5, 2.5), (0, 3, 2.9), 62, 97); s.world_grad('#141c34', '#2a3050', .45); R = s.rnd; stone = s.mat('#5c5f66', .85, scale=.9, noise=.45, bump=.7); dk = s.mat('#43464e', .88, scale=1.4, noise=.45, bump=.7); s.grid(-60, 60, -12, 110, 120, 140, lambda X, Y: np.clip(np.hypot(X, Y-2)-9, 0, 60)*.07*(1+s.noise2(X, Y, .1, 4, 3))+s.noise2(X, Y, .6, 4, 7)*.18-.12, s.mat('#30343c', .95, scale=1, noise=.4, bump=.6))
    for r, z in ((8.2, .0), (7.3, .18), (6.4, .36)): s.cyl((0, 2, z-.2), (0, 2, z+.18), r, stone, n=72, smooth=False)
    s.cyl((0, 2, .54), (0, 2, 1.0), 1.25, dk, n=40, smooth=False); s.cyl((0, 2, 1.0), (0, 2, 1.12), 1.45, stone, n=40, smooth=False); g = s.glow('#6ab8ff', 9); g2 = s.glow('#a890ff', 8); z = .565; ring = lambda r, w, m, n=96: s.quads([[(math.cos(a)*(r-w), 2+math.sin(a)*(r-w), z), (math.cos(a)*(r+w), 2+math.sin(a)*(r+w), z), (math.cos(b)*(r+w), 2+math.sin(b)*(r+w), z), (math.cos(b)*(r-w), 2+math.sin(b)*(r-w), z)] for a, b in ((6.2832*i/n, 6.2832*(i+1)/n) for i in range(n))], m)
    ring(5.7, .045, g); ring(5.35, .02, g2); ring(4.1, .03, g); ring(2.1, .035, g2); ring(1.75, .02, g)
    def ln(p, q, w, m): d = Vector((q[0]-p[0], q[1]-p[1])).normalized(); n = (-d.y*w, d.x*w); s.quads([[(p[0]+n[0], p[1]+n[1], z), (q[0]+n[0], q[1]+n[1], z), (q[0]-n[0], q[1]-n[1], z), (p[0]-n[0], p[1]-n[1], z)]], m)
    pt = lambda r, a: (math.cos(a)*r, 2+math.sin(a)*r)
    for o in (0, math.pi/6):
        for k in range(3): ln(pt(5.33, math.pi/2+o*2+k*2.0944), pt(5.33, math.pi/2+o*2+(k+1)*2.0944), .022, g if o else g2)
    for k in range(36): a = 6.2832*k/36; ln(pt(4.15, a), pt(4.15+(.34 if k % 3 else .9), a), .014, g)
    for k in range(6): a = math.pi/2+k*1.0472; c = pt(4.7, a+.5236); s.quads([[(c[0]+math.cos(b)*.26, c[1]+math.sin(b)*.26, z), (c[0]+math.cos(b)*.3, c[1]+math.sin(b)*.3, z), (c[0]+math.cos(b2)*.3, c[1]+math.sin(b2)*.3, z), (c[0]+math.cos(b2)*.26, c[1]+math.sin(b2)*.26, z)] for b, b2 in ((6.2832*i/24, 6.2832*(i+1)/24) for i in range(24))], g2)
    for k in range(10):
        a = math.pi/10+6.2832*k/10; x, y = math.cos(a)*7.4, 2+math.sin(a)*7.4; h = R.uniform(4.6, 6.2)*(1 if k % 4 else .55); 
        if y < -3.5: continue
        s.box((x, y, .45), (1.25, 1.25, .5), stone, (0, 0, a), .03); s.cyl((x, y, .6), (x+R.uniform(-.1, .1), y, .6+h), .46, stone, .4, n=14, smooth=False)
        if k % 4: s.box((x, y, .75+h), (1.2, 1.2, .3), stone, (0, 0, a), .03)
        s.point((x*.86, 2+(y-2)*.86, 1.0), '#6ab0ff', 20, .2)
    s.rocks([(R.choice((-1, 1))*R.uniform(5, 14), R.uniform(-5, 18), 0) for _ in range(40)], dk, .15, .8); s.lathe([(0, 0), (.34, .3), (.42, .75), (.24, 1.3), (0, 1.6)], s.glow('#a8e0ff', 7), (0, 2, 1.55), 6, False); s.point((0, 1.7, 2.3), '#78c0ff', 620, .4); s.live((0, 2, 2.3), 2.6, '#9ad4ff', 'breathe', .55, True); s.point((0, 2, .9), '#6aa8ff', 260, 2)
    for i in range(14): a = R.uniform(0, 6.28); q = R.uniform(1.6, 4.6); zz = R.uniform(1.6, 4.8); s.box((math.cos(a)*q, 2+math.sin(a)*q, zz), (R.uniform(.08, .22),)*3, s.mat('#6a7080', .6, emit=.1), (R.uniform(0, 3), R.uniform(0, 3), 0))
    for i in range(9): s.conifer((R.choice((-1, 1))*R.uniform(11, 26), R.uniform(16, 44), .5), R.uniform(9, 16), s.mat('#1e1a18', .9), s.leafmat('#1e2c34', .2), i, .7)
    s.sun((-.3, -.5, -.7), '#8a9cd0', .6, .1); im = s.render(4); L = s.project(); im.sky([(0, '#080c20'), (.3, '#1c2650'), (.52, '#4a4a80')]).stars(900, .5, 1).clouds('#4a4a7a', .5, 2.6, 2.5, .45, .8, 33, 0, .5).merge().fog('#3a4478', 60, mx=.85).beam((.5, .47), (.5, -.1), .035, .16, '#8accff', .5, .5).mist(.57, .035, '#8a9ad8', .35, behind=14).bloom(.28, thr=.85).halo(L, .12).grade(1.25, 1.08, .95, vig=.4, bottom=.3).save('altar', L, extra={'fx': 'firefly'})
if __name__ == '__main__':
    for n in sys.argv[1:]: t = time.time(); globals()[n](); print(n, round(time.time()-t, 1), 's', flush=True)
