from kit import *
def orbit():
    """從太空看行星：只用後製畫，不建模"""
    from types import SimpleNamespace as N
    k = float(os.environ.get('SC_SCALE', 1)); h, w = int(1600*k), int(900*k); z = np.zeros((h, w)); im = Img(np.zeros((h, w, 3)), z, z+1e6, None, None)
    Y, X = np.mgrid[0:h, 0:w].astype(float); X = X/w; Y = Y/h*16/9; im.sky([(0, '#04060e'), (.5, '#0a1024'), (1, '#060a18')]).stars(1700, 1, 1.25)
    a = fbm(h, w, 2.2, 7, 31, 1.3); b = fbm(h, w, 2.6, 7, 47, 1.2); c = fbm(h, w, 7, 5, 51, 1); band = np.exp(-((Y-.52-.28*X+.08*np.sin(X*5))/.24)**2); im.bg += ((np.clip(a-.4, 0, 1)*band*1.0)[..., None]*np.array(rgb('#8a5a9a'))+(np.clip(b-.42, 0, 1)*band*.95)[..., None]*np.array(rgb('#4a86b0'))+(np.clip(a*b*c*8-.75, 0, 1)*band*.22)[..., None]*np.array(rgb('#f0c0a0')))
    cx, cy, R = .24, 1.78, .98; d = np.hypot(X-cx, Y-cy); q = np.clip(d/R, 0, 1); nz = np.sqrt(np.clip(1-q*q, 0, 1)); nx, ny = (X-cx)/R, (Y-cy)/R; L = np.array([.62, -.72, .31]); lit = np.clip(nx*L[0]+ny*L[1]+nz*L[2], 0, 1)**.8
    from scipy.ndimage import map_coordinates
    T = fbm(h, h, 5, 8, 61, 1); T2 = fbm(h, h, 9, 8, 67, 2.2); u = (np.arctan2(nx, nz+.02)/math.pi*.5+.5)*(h-1)*1.0; v = (np.arcsin(np.clip(ny, -1, 1))/math.pi+.5)*(h-1); sm = lambda A: map_coordinates(A, [v.clip(0, h-1), (u+v*.15).clip(0, h-1)], order=1, mode='wrap'); land = np.clip((sm(T)-.5)*9, 0, 1); cl = np.clip((sm(T2)-.52)*3.6, 0, 1)
    col = np.array(rgb('#0e3454'))*(1-land[..., None])+np.array(rgb('#6a6244'))*land[..., None]; col = col*(1-cl[..., None])+cl[..., None]*np.array(rgb('#dfe8ee')); m = np.clip((R-d)*w/1.4+.5, 0, 1); rim = np.clip(1-nz, 0, 1)**2.6*lit; p = col*lit[..., None]*1.5+rim[..., None]*np.array(rgb('#6ab8ff'))*1.5
    city = (np.random.default_rng(5).random((h, w)) > .9965)*land*np.clip(.1-lit, 0, .1)*10; im.bg = im.bg*(1-m[..., None])+p*m[..., None]+gaussian_filter(city*m, .8*max(k, .5))[..., None]*np.array(rgb('#ffc070'))*9
    im.bg += (np.exp(-np.clip(d-R, 0, 9)/.028)*(1-m)*np.clip((nx*L[0]+ny*L[1])*1.1+.12, 0, 1))[..., None]*np.array(rgb('#58aaff'))*1.1
    im.disc(.79, .17, .034, '#d8d4cc', 1.1, .05, .22, 1.2, .8); im.merge().bloom(.2, thr=.9).grade(.92, 1.08, .85, vig=.35, bottom=.3).save('orbit', [])
if __name__ == '__main__':
    for n in sys.argv[1:]: t = time.time(); globals()[n](); print(n, round(time.time()-t, 1), 's', flush=True)
