"""精選「靈魂之鏡」的固定背景：黃昏與黎明之間的天空、流動的極光、星星，和映著天光的水面。
顏色飽和、溫暖、有生氣；不用天堂般的白雲、聖光、黑白或灰色，避免像追思會的布置。
全部用程式的雜訊與漸層畫成，沒有外部素材。用法：python3 paint.py <輸出的 webp>"""
import sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image
W, H, HZ = 900, 1400, 1120          # 寬、高、水平線的位置
rng = np.random.default_rng(11); yy, xx = np.mgrid[0:H, 0:W].astype(float); u, v = xx / W - .5, yy / HZ
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
mix = lambda a, b, t: a + (b - a) * t[..., None]
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(cx, cy, octaves=5):
    """平滑雜訊，cx、cy 是最粗一層的格數"""
    o = np.zeros((H, W)); s = 0
    for k in range(octaves):
        g = rng.random((int(cy * 2 ** k) + 4, int(cx * 2 ** k) + 4)); a = .5 ** k; s += a; o += a * nd.map_coordinates(g, [yy / H * cy * 2 ** k + 1, xx / W * cx * 2 ** k + 1], order=3, mode='nearest')
    return o / s
ramp = lambda t, cs, at: np.stack([np.interp(t, at, [hx(c)[i] for c in cs]) for i in range(3)], -1)
sky = ramp(v + .05 * u, ['#4a45b8', '#6c5fd6', '#9a7ee6', '#d193e0', '#ffb0bf', '#ffd6a8'], [0, .25, .5, .72, .89, 1])
# 極光：幾條彎曲的光帶，底部亮、往上拖長
wob = noise(2.2, 2.2, 3)[0:1].repeat(H, 0)
for c, y0, amp, f, ph, tall, k in (('#5ff0df', .42, .13, 1.15, .4, .34, .62), ('#8fb4ff', .25, .09, 1.5, 2.2, .24, .5), ('#ff9fe0', .6, .1, 1.3, 4.1, .3, .5)):
    line = y0 + amp * np.sin(2 * np.pi * (f * u + .1) + ph) + .22 * (wob - .5); e = line - v; strand = np.interp(u + .03 * np.sin(v * 9), np.linspace(-.6, .6, 160), nd.gaussian_filter1d(rng.random(160), 1.6)); strand = np.clip((strand - .25) * 1.9, .25, 1.15)
    sky = mix(sky, hx(c), np.clip(k * strand * np.where(e > 0, np.exp(-e / tall * 2.6), np.exp(-(e / .028) ** 2)), 0, .85))
# 薄雲，只在水平線附近，染上暖色
cl = nd.map_coordinates(noise(2.4, 16), [yy, xx], order=1); sky = mix(sky, hx('#ffe3c9'), step(.5, .72, cl) * step(.62, .95, v) * .6); sky = mix(sky, hx('#b27be0'), step(.52, .75, noise(2, 13)) * step(.5, .8, v) * (1 - step(.9, 1, v)) * .45)
sky = mix(sky, hx('#fff0c9'), .75 * np.exp(-((v - 1) / .05) ** 2 - (u / .42) ** 2))
for i in range(210):      # 星星
    x, y = rng.random() * W, rng.random() ** 1.3 * HZ * .78; r = .7 + rng.random() ** 4 * 2; x0, x1, y0, y1 = int(max(0, x - 12)), int(min(W, x + 12)), int(max(0, y - 12)), int(min(H, y + 12)); q = (xx[y0:y1, x0:x1] - x) ** 2 + (yy[y0:y1, x0:x1] - y) ** 2; sky[y0:y1, x0:x1] = mix(sky[y0:y1, x0:x1], hx('#fffbe8'), np.clip(np.exp(-q / r ** 2) + .25 * np.exp(-q / (r * 3) ** 2), 0, 1) * (.45 + .55 * rng.random()))
# 水面：天空的倒影，越近波紋越大，中間是水平線灑過來的光
img = sky.copy(); h = H - HZ; t = (np.arange(h) / h)[:, None]; rip = nd.gaussian_filter(rng.standard_normal((h, W)), (1.6, 26)); rip /= rip.std(); sy = HZ - 1 - (t * h * 2.2 + rip * (1 + 14 * t)); sx = np.arange(W)[None] + rip * 5 * t
ref = np.stack([nd.map_coordinates(sky[..., c], [np.clip(sy, 0, HZ - 1), np.broadcast_to(sx, sy.shape)], order=1, mode='nearest') for c in range(3)], -1); ref = mix(ref, hx('#6a58d0'), np.broadcast_to(.12 + .4 * t, (h, W))); g = np.exp(-(u[HZ:] / (.14 + .2 * t)) ** 2); ref = mix(ref, hx('#ffe9bd'), np.clip(.45 * g * (1 + .5 * rip), 0, .85)); ref = mix(ref, hx('#ffffff'), np.clip(rip - 1.3, 0, 1) * .35); edge = step(0, 1, np.arange(h) / 20)[:, None, None]; img[HZ:] = ref * edge + sky[HZ - 1:HZ] * (1 - edge)
img += rng.normal(0, .004, (H, W, 1)); Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype('uint8')).save(sys.argv[1], quality=82, method=6)
