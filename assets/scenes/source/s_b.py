from props import *
def park():
    """櫻花步道"""
    s = S('park', (0, -9, 1.75), (.2, 20, 4.0), 60, 23); s.world_grad('#a9c6ee', '#ffdfe0', 1.0); R = s.rnd; path = s.mat('#b7a79a', .8, scale=1.5, noise=.2, bump=.3); s.grid(-30, 30, -10, 80, 120, 180, lambda X, Y: np.clip(abs(X-np.sin(Y*.07)*1.2)-1.7, 0, 5)*.16+s.noise2(X, Y, .4, 4, 1)*.15, s.mat('#6f8a4e', .95, scale=3, noise=.4, bump=.6, two='#c99aa0'))
    V = []; F = []
    for i in range(91): y = -10+i; c = math.sin(y*.07)*1.2; V += [(c-1.75, y, .1), (c+1.75, y, .1)]; F += [(2*i, 2*i+1, 2*i+3, 2*i+2)] if i < 90 else []
    s.mesh(V, F, path); bark = s.mat('#33261f', .9, scale=5, noise=.5, bump=.7); pk = [s.leafmat(c, .55, .06) for c in ('#f2a9bd', '#f7c3d0', '#ec93ad')]
    for i, y in enumerate((-4.5, -1, 3, 7.5, 12, 17, 23, 30, 38, 48)):
        for sd in (-1, 1): c = math.sin(y*.07)*1.2; s.tree((c+sd*(3.2+R.uniform(-.2, .7)), y+R.uniform(-.8, .8), 0), R.uniform(6.6, 8), bark, pk[(i+(sd > 0)) % 3], 4, .72, .2, .062 if y < 10 else .1, 34 if y < 10 else 16, (-sd*.28, 0), .1, .3)
    P = [(x, y, (.11 if abs(x-math.sin(y*.07)*1.2) < 1.7 else .2+abs(x)*.05)) for x, y in zip(s.np.normal(0, 2.6, 7000), s.np.uniform(-8, 35, 7000))]; s.cards(P, .035, pk[1], .6, 2)
    for y, sd in ((1, 1), (12, -1), (24, 1)): lamp_post(s, math.sin(y*.07)*1.2+sd*2.1, y, 3.4, '#2a2c30', '#ffe0b0', 10, 0, False)
    w = s.mat('#6a4a32', .6, scale=3); s.boxes([((-2.15+math.sin(.35)*1.2, 5, .45+q*.0), (.5, 1.7, .05)) for q in (0,)]+[((-2.4+math.sin(.35)*1.2, 5, .62+.14*q), (.04, 1.7, .1)) for q in range(3)]+[((-2.15+math.sin(.35)*1.2+e, 5+f, .22), (.05, .05, .44)) for e in (-.2, .2) for f in (-.7, .7)], w)
    s.sun((.55, -.6, -.75), '#ffe2c4', 3.6, .05); im = s.render(4); L = s.project(); im.sky([(0, '#9dbfe8'), (.3, '#d8dcf0'), (.5, '#ffe9e2')]).clouds('#ffffff', .6, 3, 3, .5, .8, 2, 0, .5).merge().fog('#ffe3e2', 60, mx=.85, start=6).rays(.3, .1, '#ffe6d0', .12, 40, .7, .8).bloom(.14, thr=1).grade(.72, 1.06, 1.0, vig=.3, bottom=.38).save('park', L)
def rooftop():
    """屋頂看城市夜景"""
    s = S('rooftop', (0, -7, 31.7), (.4, 40, 33.4), 60, 37); s.world_grad('#1c2850', '#5a4a72', .5); R = s.rnd; conc = s.mat('#4c4f5a', .6, scale=1, noise=.35, puddle=.6, bump=.25); s.plane((0, -2, 30), 16, 14, conc); s.box((0, 5, 30.25), (16, .3, .5), conc); rail = s.mat('#9aa0ae', .35, .7); s.boxes([((0, 5, 31.25), (16, .07, .07)), ((0, 5, 30.9), (16, .04, .04))]+[((x, 5, 30.85), (.05, .05, .8)) for x in np.arange(-8, 8.1, 1)], rail)
    panes = [s.glow('#ffc27a', 1.7), s.glow('#ffe3b8', 1.5), s.glow('#a9c9ff', 1.1), s.glow('#ffb060', 2.2)]; cols = [s.mat(c, .6, .1, scale=.3, noise=.25) for c in ('#272c3c', '#31364a', '#1f2434')]
    for i in range(150):
        y = R.uniform(28, 260); x = R.gauss(0, 1)*(14+y*.42)
        h = R.uniform(8, 27)+max(0, R.gauss(0, 1))*16*(y > 60); w = R.uniform(8, 15)
        facade(s, (x, y, 0), (w, w, h), R.choice(cols), panes, 1.9 if y < 120 else 2.6, 3.4, .55, .5, .42, 'y' if abs(x) < 8 else ('yX' if x < 0 else 'yx'))
        if h > 38: s.ball((x, y, h+1.5), .7, s.glow('#ff3a2a', 8), sub=1); s.live((x, y, h+1.5), 3, '#ff4a3a', 'blink', .8)
    w = s.mat('#6a4a30', .6, scale=3); s.boxes([((-2.1, 2.6, 30.45), (1.7, .5, .06)), ((-2.1, 2.85, 30.75), (1.7, .05, .35))]+[((-2.1+u, 2.6, 30.22), (.06, .45, .44)) for u in (-.7, .7)], w); plant(s, (3.1, 3.9, 30), 1.1, '#56504c', '#48663e', 80, 6); plant(s, (-3.9, 3.6, 30), .9, '#56504c', '#48663e', 80, 7)
    for y in (4.2, .5): 
        pts = [(-6+12*t, y, 33.9-.7*(1-(2*t-1)**2)+(.0 if y > 2 else .25)) for t in np.linspace(0, 1, 17)]; s.tubes([(a, b, .006, .006) for a, b in zip(pts, pts[1:])], s.mat('#0c0c0c'), 4); [(s.ball((p[0], p[1], p[2]-.06), .04, s.glow('#ffcf8a', 22), sub=2), s.point((p[0], p[1], p[2]-.12), '#ffbe78', 5, .04), s.live((p[0], p[1], p[2]-.06), .3, '#ffcf8a', 'breathe', .45) if k % 3 == 1 else 0) for k, p in enumerate(pts)]
    im = s.render(); L = s.project(); im.sky([(0, '#101a40'), (.25, '#2c2f66'), (.42, '#7a5484'), (.52, '#d08a80')]).stars(260, .35, .5).clouds('#7a5a90', .45, 3, 5, .46, .8, 15, 0, .5).merge().fog('#6a5078', 260, mx=.85).bloom(.17, thr=1).grade(1.35, 1.06, .95, vig=.38, bottom=.3).save('rooftop', L)
def rainstreet():
    """雨夜霓虹街"""
    s = S('rainstreet', (0, -10, 1.7), (.2, 20, 4.3), 62, 41); s.world_grad('#1a2238', '#2a2a44', .5); R = s.rnd; s.plane((0, 40, 0), 30, 120, s.mat('#20242e', .22, scale=1.1, noise=.35, puddle=1.0, bump=.18)); pv = s.mat('#3a3d48', .4, scale=1.3, noise=.3, puddle=.9)
    for sd in (-1, 1): s.box((sd*5.6, 40, .07), (3.2, 120, .15), pv)
    s.boxes([((0, -8+i*3.2, .008), (.12, 1.7, .01)) for i in range(26)], s.mat('#a9a9a4', .5)); walls = [s.mat(c, .7, scale=.8, noise=.35) for c in ('#3a3436', '#2e333e', '#41383a', '#2a2c34')]; panes = [s.glow('#ffc88a', 1.1), s.glow('#ffe6c4', .9), s.glow('#9fc4ff', .8)]; neon = ['#ff4f8a', '#4fd0ff', '#ffb040', '#a06bff', '#4fffc0', '#ff6a4a']
    for sd in (-1, 1):
        y = -10
        while y < 75:
            w = R.uniform(5, 8); h = R.uniform(9, 19); x = sd*9.7; facade(s, (x, y+w/2, 0), (5, w-.1, h), R.choice(walls), panes, 1.5, 2.9, .55, .5, .4, 'X' if sd < 0 else 'x', 3.4); xf = sd*7.15; s.quad([(xf, y+.4, .3), (xf, y+w-.4, .3), (xf, y+w-.4, 2.6), (xf, y+.4, 2.6)], s.glow(R.choice(('#ffcf96', '#ffe2bd', '#cfe3ff')), 1.1)); s.boxes([((xf-sd*.03, y+.4+(w-.8)*q/4, 1.45), (.08, .08, 2.4)) for q in range(5)]+[((xf-sd*.5, y+w/2, 2.85), (1.1, w-.5, .1))], s.mat('#17181d', .6)); s.point((xf-sd*.9, y+w/2, 2), '#ffc890', 70, .5)
            for q in range(R.choice((1, 2, 2))):
                c = R.choice(neon); yy = y+R.uniform(.8, w-.8); z = R.uniform(3.6, 7.2); hh = R.uniform(1.4, 2.8); xx = xf-sd*.75; s.box((xx, yy, z), (.95, .16, hh), s.mat('#101014', .5)); s.boxes([((xx, yy-.1, z+hh/2-.05), (.9, .03, .05)), ((xx, yy-.1, z-hh/2+.05), (.9, .03, .05)), ((xx-.43, yy-.1, z), (.05, .03, hh)), ((xx+.43, yy-.1, z), (.05, .03, hh))], s.glow(c, 7)); m = int(hh/.5); s.boxes([((xx+R.uniform(-.05, .05), yy-.1, z-hh/2+.3+k*(hh-.45)/max(1, m)), (R.uniform(.35, .55), .03, .07)) for k in range(m+1)]+[((xx+R.uniform(-.15, .15), yy-.1, z-hh/2+.42+k*(hh-.45)/max(1, m)), (.07, .03, .2)) for k in range(m)], s.glow(c, 5)); s.point((xx-sd*.3, yy-.5, z), c, 60, .4)
                if y < 30: s.live((xx, yy-.2, z), 1.1, c, R.choice(('breathe', 'neon')), .4)
            y += w
    for y in (-1, 11, 24, 38):
        for sd in (-1, 1): lamp_post(s, sd*4.3, y+(sd > 0)*5, 5.2, '#1c1e24', '#ffd6a0', 160, -sd, y < 20)
    for i in range(4): pts = [(-7+14*t, 8+i*12, 8.5-1.2*(1-(2*t-1)**2)) for t in np.linspace(0, 1, 14)]; s.tubes([(a, b, .02, .02) for a, b in zip(pts, pts[1:])], s.mat('#08080a'), 4)
    car(s, 2, 26, 0, '#2a3040', light=-1); car(s, -2.1, 17, 0, '#3a2a30', light=1)
    im = s.render(); L = s.project(); im.sky([(0, '#141a30'), (.5, '#33304e')]).merge().fog('#3b3a58', 48, mx=.88).bloom(.2, thr=1).halo(L, .05).grade(1.55, 1.06, .95, vig=.42, bottom=.25).save('rainstreet', L)
def station():
    """黃昏的月台"""
    s = S('station', (-1.5, -9, 1.7), (.7, 20, 2.8), 60, 43); s.world_grad('#7a8cc0', '#ffc39a', .8); R = s.rnd; conc = s.mat('#8a8278', .7, scale=1.1, noise=.28, bump=.2); steel = s.mat('#55606a', .5, .4, scale=3); s.box((-3.2, 30, -.5), (5.6, 90, 1), conc); s.boxes([((-.62, -14+i*.6, .005), (.34, .56, .02)) for i in range(150)], s.mat('#d8a93a', .6, scale=5)); s.box((-.35, 30, .0), (.12, 90, .03), s.mat('#d8d4ca', .6)); s.plane((6, 30, -1.05), 30, 100, s.mat('#5a5048', .95, scale=3, noise=.55, bump=1))
    for c in (1.9, 5.6): s.boxes([((c+e, 30, -.88), (.07, 90, .14)) for e in (-.55, .55)], s.mat('#a89c90', .25, .8)); s.boxes([((c, -14+i*.62, -.98), (1.9, .22, .12)) for i in range(145)], s.mat('#4a3a2e', .9, noise=.5))
    cols = [-6+i*6 for i in range(10)]; s.boxes([((-3.4, y, 1.9), (.2, .2, 3.8)) for y in cols]+[((-3.1, y, 3.75), (5.4, .16, .2)) for y in cols], steel); s.box((-3.1, 30, 3.95), (6, 90, .1), s.mat('#4a5058', .6, scale=2)); s.boxes([((x, 30, 3.84), (.08, 90, .1)) for x in (-5.4, -4.2, -2, -.6)], steel)
    w = s.mat('#7a5236', .55, scale=3, stretch=(1, .2, 1))
    for y in (-1.5, 9, 20): s.boxes([((-4.2+q*.14, y, .45), (.11, 2, .04)) for q in range(4)]+[((-4.45, y, .62+q*.13), (.04, 2, .1)) for q in range(3)], w); s.boxes([((-4.0, y+e, .22), (.4, .06, .44)) for e in (-.8, .8)], steel)
    s.box((-2.4, 4, 3.05), (1.5, .14, .5), s.mat('#20384e', .5, noise=.1)); s.boxes([((-2.4, 3.92, 3.1), (.9, .02, .1)), ((-2.4, 3.92, 2.93), (.6, .02, .05))], s.glow('#f2f4f6', 1)); s.boxes([((-3+e, 4, 3.55), (.03, .03, .5)) for e in (0, 1.2)], steel); s.cyl((-1.5, 9.9, 3.05), (-1.5, 10.0, 3.05), .33, s.glow('#fff4da', 1.2), n=40); s.cyl((-1.5, 9.92, 3.05), (-1.5, 10.06, 3.05), .37, steel, n=40); s.boxes([((-1.5, 9.88, 3.15), (.025, .01, .2)), ((-1.42, 9.88, 3.05), (.16, .01, .025))], s.mat('#111111')); s.cyl((-1.5, 9.97, 3.4), (-1.5, 9.97, 3.9), .02, steel)
    for y in (-3, 3, 9, 15, 21, 27): s.box((-2.8, y, 3.72), (.16, 1.3, .06), s.glow('#fff0d0', 4)); s.point((-2.8, y, 3.5), '#ffe2b4', 22, .3); s.live((-2.8, y, 3.7), .8, '#ffe2b4', 'breathe', .2)
    for x in (8.3,):
        for y in np.arange(-10, 80, 9): s.cyl((x, y, -1), (x, y, 5.4), .09, steel); s.boxes([((x-3.3, y, 5.2), (6.6, .07, .07))], steel)
    s.tubes([((c, y, 4.6-.0), (c, y+9, 4.6), .012, .012) for c in (1.9, 5.6) for y in np.arange(-10, 71, 9)]+[((c, y, 5.15), (c, y+9, 5.15), .01, .01) for c in (1.9, 5.6) for y in np.arange(-10, 71, 9)], s.mat('#15151a'), 4)
    for i in range(26): x = R.uniform(10, 40); y = R.uniform(0, 90); facade(s, (x, y, -1), (R.uniform(4, 8), 6, R.uniform(3, 9)), s.mat(R.choice(('#4a4450', '#5a4c50', '#3e4250')), .9), [s.glow('#ffcf8a', 1.2)], 1.6, 2.6, .4, .4, .25, 'xy')
    s.sun((-.5, -.9, -.24), '#ffab68', 4.2, .03); im = s.render(); L = s.project(); im.sky([(0, '#4a5c98'), (.2, '#8f80ac'), (.36, '#f09a78'), (.47, '#ffcf8e')]).disc(.74, .44, .035, '#fff0c8', 4, .5, .5).clouds('#ffc0a0', .75, 3, 4, .46, .78, 21, 0, .46, '#7a6a98').merge().fog('#f2a784', 100, mx=.75).rays(.74, .44, '#ffb070', .16, 40, .8, 1.2).bloom(.14, thr=1.1).grade(.95, 1.08, 1.0, vig=.35, bottom=.38).save('station', L)
if __name__ == '__main__':
    for n in sys.argv[1:]: t = time.time(); globals()[n](); print(n, round(time.time()-t, 1), 's', flush=True)
