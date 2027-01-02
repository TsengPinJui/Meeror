from props import *
def future():
    """未來都市：高塔峽谷、空中車流、濕地面"""
    s = S('future', (0, -12, 2.0), (0, 40, 17), 64, 71); s.world_grad('#141c38', '#3a2a58', .5); R = s.rnd; cols = [s.mat(c, .35, .4, scale=.3, noise=.25) for c in ('#1a2030', '#222838', '#181c28')]
    panes = [s.glow('#9fd8ff', 1.5), s.glow('#ffd2a0', 1.3), s.glow('#c9a8ff', 1.2), s.glow('#7fe0ff', 2)]; neon = [s.glow(c, k) for c, k in (('#ff3f8a', 9), ('#35d6ff', 8), ('#a05cff', 9), ('#ffb04a', 7))]
    s.plane((0, 80, 0), 26, 220, s.mat('#14161c', .32, scale=.8, noise=.3, puddle=.9, bump=.15)); s.boxes([((sd*6.1, 80, .1), (3.4, 220, .2)) for sd in (-1, 1)], s.mat('#20242e', .4, scale=1, puddle=.6))
    for sd in (-1, 1):
        y = -10
        while y < 200:
            w = R.uniform(9, 15); h = R.uniform(30, 64)+y*.16; x = sd*(14+R.uniform(0, 2.5)+y*.02); facade(s, (x, y+w/2, 0), (12, w-.6, h), R.choice(cols), panes, 1.5 if y < 50 else 2.4, 3.0, .7, .5, .34 if y < 60 else .4, 'Xy' if sd < 0 else 'xy'); fx = x-sd*6.15
            if y < 120:
                for _ in range(R.choice((1, 2, 3))):
                    n = R.choice(neon); zz = R.uniform(4, 24); yy = y+R.uniform(1, w-1); k = R.random()
                    if k < .45: [s.box((fx-sd*.5, yy, zz+j*1.05), (.9, .08, .7), n) for j in range(R.randint(3, 6))]
                    elif k < .75: s.boxes([((fx-sd*.1, yy, zz), (.12, .12, R.uniform(6, 14)))], n)
                    else: s.boxes([((fx-sd*.1, y+w/2, zz), (.1, w-1.5, .12)), ((fx-sd*.1, y+w/2, zz+.5), (.1, w-1.5, .05))], n)
                s.box((fx-sd*.7, y+w/2, 3.5), (1.5, w-1, .18), R.choice(cols)); s.boxes([((fx-sd*1.45, y+w/2, 3.42), (.05, w-1, .06))], R.choice(neon)); s.point((fx-sd*1.6, y+w/2, 3), R.choice(('#ff5a9a', '#45d0ff', '#a070ff')), 130, .5)
            y += w
    for y, z in ((24, 13.5), (58, 21), (96, 32)): s.boxes([((0, y, z), (28, 2.4, .5)), ((0, y-1.2, z+.9), (28, .08, .08))], cols[0]); s.boxes([((0, y-1.22, z-.12), (28, .05, .09))], neon[1])
    for i in range(7): x = R.gauss(0, 16); h = R.uniform(90, 170); facade(s, (x, 230+i*12, 0), (16, 14, h), cols[i % 3], panes, 3.4, 4, .6, .45, .35, 'y'); s.ball((x, 223+i*12, h+2), 1.1, neon[0], sub=1)
    for _ in range(46):
        d = R.choice((-1, 1)); y = R.uniform(14, 150); z = R.uniform(9, 15)+y*.16; x = d*R.uniform(1.5, 3.4); L = R.uniform(1.6, 4); s.boxes([((x, y, z), (.5, L, .12))], s.glow('#ff5040' if d > 0 else '#eaf6ff', 9)); 
    for y in np.arange(-6, 70, 9): [(s.cyl((sd*4.6, y, 0), (sd*4.6, y, 3.4), .05, cols[2]), s.box((sd*4.6, y, 3.2), (.14, .14, .7), neon[1]), s.point((sd*4.2, y, 3.1), '#62d8ff', 40, .1)) for sd in (-1, 1)]
    im = s.render(4); im.sky([(0, '#0c1230'), (.3, '#2a2358'), (.55, '#7a4a86')]).clouds('#5a4a86', .5, 2.4, 2, .45, .8, 15, 0, .5).merge().fog('#4c4088', 135, mx=.9, tex=.25).mist(.55, .06, '#8a6ab0', .35, behind=30).bloom(.17, thr=1.1).grade(.92, 1.1, .92, vig=.4, bottom=.25).save('future', s.project(), extra={'fx': 'rain'})
def alien():
    """異星地表：兩顆星球、發光植物"""
    s = S('alien', (0, -10, 2.2), (0, 40, 9), 60, 73); s.world_grad('#1c3048', '#3a5a6a', .7); R = s.rnd; f = lambda X, Y: (s.noise2(X, Y, .03, 5, 2)-.3)*np.clip(abs(X-3*np.sin(Y*.08))-3, 0, 40)*.28+s.noise2(X, Y, .5, 4, 5)*.22
    s.grid(-70, 70, -12, 150, 240, 300, f, s.mat('#3a4454', .85, scale=.6, noise=.4, bump=.6)); s.rocks([(R.choice((-1, 1))*R.uniform(3.5, 12), R.uniform(-5, 45), 0) for _ in range(70)], s.mat('#2e3644', .85, scale=1, bump=.6), .2, 1.3)
    rk = s.mat('#38404e', .9, scale=.4, noise=.4, bump=.9)
    for i in range(16):
        y = R.uniform(28, 130); x = R.choice((-1, 1))*R.uniform(9+y*.12, 20+y*.35); h = R.uniform(9, 26)+y*.12; n = 11; w = h*.16; prof = [(w*(1.3-.95*t**.6)*R.uniform(.8, 1.15), h*t) for t in np.linspace(0, 1, n)]+[(0, h*1.02)]; s.lathe(prof, rk, (x, y, -1), 14, True, (1, R.uniform(.7, 1.2), 1))
    st = s.mat('#26404a', .6, scale=4, noise=.3); caps = [s.glow('#3fe8d0', 4.5), s.glow('#58a8ff', 4.5), s.glow('#b080ff', 4.5)]
    for i in range(54):
        y = R.uniform(-4, 42); x = 3*math.sin(y*.08)+R.choice((-1, 1))*R.uniform(2.6, 7+y*.1); h = R.uniform(.4, 2.6)*(1 if i % 5 else 1.6); z = float(f(np.array([[x]]), np.array([[y]]))[0, 0]); a = R.uniform(-.25, .25)*h; s.cyl((x, y, z-.1), (x+a, y, z+h), .05*h**.5, st, .03*h**.5); r = .26*h**.6; s.lathe([(r*.25, -.02*h), (r, 0), (r*.92, .1*r*3), (r*.55, .26*r*3), (0, .34*r*3)], st, (x+a, y, z+h), 18); s.lathe([(r*.2, 0), (r*.96, .01)], caps[i % 3], (x+a, y, z+h-.03), 18)
        if h > 1.1: s.point((x+a, y-.1, z+h-.25), ('#3fe8d0', '#58a8ff', '#b080ff')[i % 3], 22*h, .1); s.live((x+a, y, z+h), r*3, ('#3fe8d0', '#58a8ff', '#b080ff')[i % 3], 'breathe', .5)
    s.grass([(3*math.sin(y*.08)+R.choice((-1, 1))*abs(R.gauss(2.6, 3)), y, 0) for y in np.random.default_rng(3).uniform(-7, 30, 5000)], .34, s.leafmat('#2f8a86', .5, .25), .012); s.sun((-.6, -.7, -.35), '#ffcfa8', 1.9, .05)
    im = s.render(4); L = s.project(); im.sky([(0, '#0b1226'), (.25, '#1f2f58'), (.45, '#5a6a8a'), (.55, '#c89a88')]).stars(1100, .42, 1.1).disc(.72, .2, .19, '#c8a890', .62, .06, .25, 1.2, .9).disc(.2, .31, .045, '#b8d0e0', .8, .08, .3, 1.2, .6).clouds('#7a6a90', .35, 3, 5, .5, .85, 19, .15, .5).merge().fog('#8a8298', 130, mx=.93).mist(.55, .035, '#a89aa8', .4, behind=25).bloom(.2, thr=.9).halo(L[:20], .05).grade(1.2, 1.08, 1, vig=.38, bottom=.3).save('alien', L, extra={'fx': 'spore'})
def cockpit():
    """太空船駕駛艙"""
    s = S('cockpit', (0, -5.2, 1.75), (0, 4, 1.95), 64, 79); s.world((.012, .016, .026), .6); R = s.rnd; dk = s.mat('#1e232c', .5, .5, scale=3, noise=.2); pn = s.mat('#2c333f', .45, .5, scale=2, noise=.2); lt = s.mat('#525c6a', .4, .6, scale=2, noise=.15); W = 2.6
    s.plane((0, -1, 0), 5.6, 9, s.mat('#20252e', .35, .4, scale=2, noise=.25, puddle=.2)); s.boxes([((sd*.62, -1, .012), (.04, 9, .02)) for sd in (-1, 1)], s.glow('#4ab8ff', 2.2)); s.boxes([((sd*2.7, -1, 1.7), (.15, 9, 3.6)) for sd in (-1, 1)]+[((0, -1, 3.75), (5.6, 9, .15))], dk)
    P = [(-2.6, .95), (-2.6, 2.5), (-1.7, 3.35), (1.7, 3.35), (2.6, 2.5), (2.6, .95)]; yy = 3.2; s.tubes([((a[0], yy, a[1]), (b[0], yy, b[1]), .1, .1) for a, b in zip(P, P[1:]+P[:1])], lt); s.tubes([((sd*.95, yy, 3.35), (sd*1.25, yy, .95), .05, .05) for sd in (-1, 1)], lt); s.boxes([((0, 3.3, .45), (5.6, .2, 1)), ((0, 3.3, 3.6), (5.6, .2, .45)), ((-2.72, 3.3, 2), (.2, .2, 3.4)), ((2.72, 3.3, 2), (.2, .2, 3.4))], dk); s.mesh([(-2.7, 3.3, 2.5), (-1.7, 3.3, 3.42), (-2.7, 3.3, 3.42), (2.7, 3.3, 2.5), (1.7, 3.3, 3.42), (2.7, 3.3, 3.42)], [(0, 1, 2), (3, 5, 4)], dk)
    for y in (-3.6, -1.6, .4, 2.2): s.tubes([((-2.6, y, 0), (-2.6, y, 2.9), .07, .07), ((-2.6, y, 2.9), (-1.7, y, 3.64), .07, .07), ((-1.7, y, 3.64), (1.7, y, 3.64), .07, .07), ((1.7, y, 3.64), (2.6, y, 2.9), .07, .07), ((2.6, y, 2.9), (2.6, y, 0), .07, .07)], pn)
    def console(x0, x1, y, z, tilt=.5):
        w = x1-x0; c = (x0+x1)/2; s.box((c, y+.3, z-.42), (w, .6, .8), pn, bevel=.03); s.box((c, y, z), (w, .75, .07), lt, (tilt, 0, 0), .02); n = int(w/.34); ca, sa = math.cos(tilt), math.sin(tilt)
        for i in range(n):
            for j in range(4):
                u = x0+(i+.5)*w/n; v = (j-1.5)*.16; k = R.random(); col = R.choice((('#4ad0ff', 3), ('#4ad0ff', 2.2), ('#ffb04a', 3), ('#8affc8', 2.4), ('#ff5a4a', 3.4))); 
                if k < .72: s.box((u, y+v*ca-.045*sa, z+v*sa+.045*ca), ((.24, .11, .012) if k < .34 else (.07, .06, .03)), s.glow(*col), (tilt, 0, 0))
    console(-2.5, 2.5, 2.55, 1.0); console(-2.55, -1.55, .6, .98, .35); console(1.55, 2.55, .6, .98, .35)
    for x, w in ((-1.55, .85), (0, .95), (1.55, .85)):
        s.box((x, 2.98, 1.42), (w, .05, .5), dk, (-.18, 0, 0), .015); s.box((x, 2.945, 1.42), (w-.08, .01, .42), s.glow('#123a52', .9), (-.18, 0, 0)); g = s.glow('#6ad8ff', 2.6); q = [(x-w*.42+w*.84*t, 2.935, 1.42+.11*math.sin(t*11+x*3)*math.sin(t*3.1)) for t in np.linspace(0, 1, 30)]; s.tubes([(a, b, .006, .006) for a, b in zip(q, q[1:])], g, 4); s.boxes([((x-w*.3+j*.09, 2.93, 1.26+.03*(j % 3)), (.05, .006, .06+.03*(j % 3))) for j in range(6)], s.glow('#ffb04a', 2))
    sm = s.mat('#39414d', .55, scale=5, noise=.2)
    for x in (-.95, .95): s.box((x, .9, .52), (.72, .7, .16), sm, bevel=.06); s.box((x, .52, 1.12), (.7, .16, 1.15), sm, (-.12, 0, 0), .07); s.box((x, .43, 1.86), (.42, .13, .3), sm, (-.12, 0, 0), .06); s.cyl((x, .9, 0), (x, .9, .46), .12, lt); s.boxes([((x+d*.43, .8, .82), (.1, .6, .07)) for d in (-1, 1)], lt); s.boxes([((x+d*.27, .425, 1.12), (.02, .01, .9)) for d in (-1, 1)], s.glow('#4ab8ff', 1.8))
    for y in (-2.6, -.6, 1.3): s.box((0, y, 3.6), (1.5, .09, .03), s.glow('#dff0ff', 3.2)); s.area((0, y, 3.5), (0, y, 0), .8, '#bcd8f4', 30, .2)
    s.area((0, 5, 2.4), (0, 0, 1), 4.5, '#ffb480', 190, 2.4); s.area((0, 2.2, 1.1), (0, 0, 1.6), 3.5, '#4ab8ff', 26, .3); im = s.render(5); L = s.project()
    im.sky([(0, '#05070f'), (.6, '#0a1020')]).stars(1500, .75, 1.5).clouds('#4a3a78', .5, 2.2, 1, .45, .8, 23, .1, .65).clouds('#2a6a8a', .35, 3, 1, .5, .85, 24, .1, .65).disc(.62, .47, .2, '#e0a070', 1.2, .22, .5, 1.3, .9).merge().bloom(.28, thr=.9).grade(1.3, 1.08, 1, vig=.42, bottom=.3).save('cockpit', L)
def lab():
    """實驗室：培養艙、操作台"""
    s = S('lab', (.3, -6.2, 1.65), (-.1, 6, 1.85), 62, 83); s.world((.03, .045, .05), .6); R = s.rnd; wl = s.mat('#8a979a', .5, scale=1, noise=.12); dk = s.mat('#272e33', .4, .5); lt = s.mat('#b4bec0', .35, .2, noise=.1); s.plane((0, 2, 0), 7, 18, s.mat('#5c686a', .22, scale=1, noise=.15, puddle=.2)); s.boxes([((sd*3.4, 2, 1.7), (.1, 18, 3.4)) for sd in (-1, 1)]+[((0, 10, 1.7), (7, .1, 3.4)), ((0, 2, 3.45), (7, 18, .1))], wl); s.boxes([((sd*3.33, -6+i*1.5, 1.7), (.02, .03, 3.4)) for sd in (-1, 1) for i in range(12)], dk)
    for y in (-3.5, -.5, 2.5, 5.5, 8.5): s.box((0, y, 3.37), (1.7, .28, .04), s.glow('#e8fbff', 4.5)); s.area((0, y, 3.3), (0, y, 0), 1.6, '#e2f0f4', 95, .3); 
    s.live((0, 2.5, 3.37), 2, '#e8fbff', 'faulty', .3); liq = s.glow('#2fd6b0', 1.5); gl = s.glass('#9af0dc', .03, .2)
    for i, y in enumerate((-1.4, 1.2, 3.8, 6.4)):
        x = 2.55; s.cyl((x, y, 0), (x, y, .45), .62, dk, n=36); s.cyl((x, y, 2.55), (x, y, 3.4), .62, dk, n=36); s.cyl((x, y, .45), (x, y, .5), .5, s.glow('#7affe0', 6), n=32); s.cyl((x, y, 2.5), (x, y, 2.55), .5, s.glow('#7affe0', 5), n=32); s.cyl((x, y, .5), (x, y, 2.5), .52, gl, n=40, caps=False); s.point((x, y, 1.5), '#3fe8c0', 62, .35); s.live((x, y, 1.5), 1.1, '#3fe8c0', 'breathe', .4)
        for _ in range(26): s.ball((x+R.uniform(-.36, .36), y+R.uniform(-.36, .36), R.uniform(.55, 2.4)), R.uniform(.012, .045), liq, sub=2)
        q = [(x+.16*math.sin(t*7+i), y+.1*math.cos(t*5), .75+1.4*t) for t in np.linspace(0, 1, 18)]; s.tubes([(a, b, .05*(1-k/20)+.012, .05*(1-(k+1)/20)+.012) for k, (a, b) in enumerate(zip(q, q[1:]))], s.leafmat('#7ac8a0', .6, .3))
    s.boxes([((-2.75, 1.5, .88), (1.15, 9.5, .06))], lt); s.boxes([((-2.85, 1.5, .43), (.9, 9.4, .84))], dk); gs = s.glass('#cfe8f0', .02, .1)
    for k in range(13):
        y = -2.9+k*.62+R.uniform(-.1, .1); x = -2.75+R.uniform(-.22, .28); h = R.uniform(.14, .34); col = R.choice(('#3fe8c0', '#5ab0ff', '#ffb04a', '#b080ff')); t = k % 3
        if t == 0: s.lathe([(0, 0), (.1, 0), (.11, .02), (.035, .19), (.035, .28)], gs, (x, y, .91), 20); s.lathe([(0, .01), (.095, .012), (.07, .08), (0, .08)], s.glow(col, 1.3), (x, y, .91), 20)
        elif t == 1: s.cyl((x, y, .91), (x, y, .91+h), .045, gs, n=14); s.cyl((x, y, .915), (x, y, .91+h*.6), .038, s.glow(col, 1.2), n=14)
        else: s.box((x-.1, y, 1.16), (.06, .55, .42), dk, (0, .12, .1)); s.box((x-.06, y, 1.16), (.01, .5, .37), s.glow('#1f6a80', 1.3), (0, .12, .1))
    s.boxes([((-3.2, 1.5, z), (.34, 9, .03)) for z in (1.75, 2.25)], lt); [s.box((-3.18, R.uniform(-2.8, 5.8), 1.88 if k % 2 else 2.38), (.2, R.uniform(.1, .3), .23), s.mat(R.choice(('#6a7c84', '#a8b2b4', '#3e5660', '#8a6a4a')), .5)) for k in range(26)]
    s.box((-.2, 9.9, 1.3), (1.9, .1, 2.6), dk, bevel=.03); s.boxes([((-.2, 9.84, 1.3), (.03, .02, 2.5))], s.glow('#8affe8', 2)); s.box((-.2, 9.83, 2.75), (.9, .04, .12), s.glow('#ff6a4a', 4)); s.live((-.2, 9.8, 2.75), .8, '#ff6a4a', 'blink', .5)
    im = s.render(6); L = s.project(); im.sky([(0, '#000000')]).merge().fog('#8ab8b8', 34, mx=.35, start=3).bloom(.16, thr=1).grade(.66, 1.12, .82, vig=.42, bottom=.35).save('lab', L)
if __name__ == '__main__':
    for n in sys.argv[1:]: t = time.time(); globals()[n](); print(n, round(time.time()-t, 1), 's', flush=True)
