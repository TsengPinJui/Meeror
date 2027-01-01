"""精選「靈魂之鏡」的鏡框：一彎新月環抱的圓角長鏡。左上最寬、往右下收細，深藍琺瑯上嵌著金色的月相與星座，右下角一顆四角星。
刻意不左右對稱，也不用花朵、花圈、緞帶、黑框或上圓下方的形狀，避免看起來像遺像或墓碑。
浮雕與打光共用 assets/frames/source/carve.py。用法：python3 mirror.py <輸出的 webp>"""
import sys, math, pathlib
import numpy as np
from scipy import ndimage as nd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / 'frames/source'))
import carve as K
X, pi, sin, cos = K.X, math.pi, math.sin, math.cos
W, H, M = 300, 510, 8               # 鏡子的寬、高，四周多留的邊（css/soul.css 的 --pad）
L, T, R_, B = 31, 29, 291, 501      # 鏡面的左上右下（css/soul.css 的 --gl 等）
RT, RB = 122, 78                    # 鏡面上面與下面的圓角
K.TONE['soul'] = (['#4b2c5c', '#94666c', '#cfa277', '#f0d3a0', '#fff1d2', '#ffffff'], ['#5b46c8', '#9a8cf4', '#dcd6ff', '#ffffff'], '#2f3192')
R = K.Relief(W + 2 * M, H + 2 * M, M, M); x, y = R.xx, R.yy
# 離鏡面邊緣多遠（外面是正的）與繞著中心的角度
cx, cy = (L + R_) / 2, (T + B) / 2; r = np.where(y < cy, RT, RB); qx, qy = np.abs(x - cx) - (R_ - L) / 2 + r, np.abs(y - cy) - (B - T) / 2 + r
d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
TH0 = math.radians(-138); thick = lambda a: 6 + 21 * np.clip((np.cos(a - TH0) + .28) / 1.28, 0, 1) ** 1.35
wide = thick(np.arctan2((y - cy) / (H / 2), (x - cx) / (W / 2)))
on = (d > 0) & (d < wide); o = wide - d; rim = lambda q, c, w, h: h * np.sqrt(np.clip(1 - ((q - c) / w) ** 2, 0, 1))
z = .7 + np.maximum(rim(d, 1.9, 1.9, 1.9), rim(o, 1.5, 1.5, 1.7)); z = np.maximum(z, rim(d, 4.6, .55, .6) + .7); inlay = (d > 5.6) & (o > 3.6); z = np.where(inlay, .75, z)
R.z = np.where(on, z, 0); R.a = on.copy(); R.en = np.where(inlay & on, 2., 0)
# 鏡面邊緣的輪廓，f 是離邊緣多遠；s 由左下開始順時針
def contour(n=2400):
    p = []
    for ax, ay, rr, a0 in ((L + RB, B - RB, RB, 90), (L + RT, T + RT, RT, 180), (R_ - RT, T + RT, RT, 270), (R_ - RB, B - RB, RB, 0)):
        for a in np.linspace(a0, a0 + 90, 200): p.append((ax + rr * cos(math.radians(a)), ay + rr * sin(math.radians(a))))
    p = np.array(p + [p[0]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; t = np.linspace(0, s[-1], n, endpoint=False); q = np.stack([np.interp(t, s, p[:, i]) for i in (0, 1)], 1); g = np.roll(q, -3, 0) - np.roll(q, 3, 0); nrm = np.stack([g[:, 1], -g[:, 0]], 1) / np.hypot(*g.T)[:, None]; return q, nrm, s[-1]
q, nrm, length = contour(); th = np.array([thick(math.atan2((b - cy) / (H / 2), (a - cx) / (W / 2))) for a, b in q])
at = lambda i, f=.5: q[i % len(q)] + nrm[i % len(q)] * (4.6 + (th[i % len(q)] - 7) * f if th[i % len(q)] > 9 else th[i % len(q)] / 2)
n = round(length / 2.5)
for i in range(n):      # 內緣一圈小珠
    k = int(i * len(q) / n); R.ball(*(q[k] + nrm[k] * 1.9), .72, 1.9, .9)
def star(px, py, s, base, amp, turn=0, thin=.2):
    p = [(px + (s if i % 2 == 0 else s * thin) * cos(i * pi / 4 + turn), py + (s if i % 2 == 0 else s * thin) * sin(i * pi / 4 + turn)) for i in range(8)]; R.dome(p, base, amp, s * .22)
def put_en(px, py, rr, v):
    b = R.box([(px - rr, py - rr), (px + rr, py + rr)], .2); m = (R.xx[b] - px) ** 2 + (R.yy[b] - py) ** 2 < rr * rr; R.en[b] = np.where(m, v, R.en[b])
def clear(b, m): R.en[b] = np.where(m & (R.en[b] == 2) & (R.z[b] > .95), 0, R.en[b])
# 月相：最寬的地方是滿月，往兩端漸缺、漸小
mid = int(np.argmax(th)); gap = len(q) / length
for j in range(-4, 5):
    k = mid + int(j * 47 * gap); s = th[k % len(q)]; px, py = at(k); rr = max(1.5, s * .27 - .25 * abs(j)) 
    if s < 10: continue
    if j == 0:
        R.ball(px, py, rr, 1.0, .75); put_en(px, py, rr * .93, 1); t = np.linspace(0, 2 * pi, 60); R.tube(np.stack([px + rr * 1.12 * np.cos(t), py + rr * 1.12 * np.sin(t)], 1), .9, 1.1, .8)
        for i in range(12): a = i * pi / 6; R.dome([(px + rr * 1.35 * cos(a - .09), py + rr * 1.35 * sin(a - .09)), (px + rr * (1.75 if i % 2 else 1.55) * cos(a), py + rr * (1.75 if i % 2 else 1.55) * sin(a)), (px + rr * 1.35 * cos(a + .09), py + rr * 1.35 * sin(a + .09))], .8, .6, .3)
    else:      # 彎月，缺口朝向滿月的反方向
        g = nrm[k % len(q)]; tn = np.array([-g[1], g[0]]) * np.sign(j); a0 = math.atan2(tn[1], tn[0]) + pi; f = (.1, .45, .72, .9)[abs(j) - 1]; t = np.linspace(-pi / 2, pi / 2, 24); o1 = [(px + rr * cos(a0 + u), py + rr * sin(a0 + u)) for u in t]; c, s_ = cos(a0), sin(a0)
        o2 = [(px + (rr * (2 * f - 1) * cos(u)) * c - rr * sin(u) * s_, py + (rr * (2 * f - 1) * cos(u)) * s_ + rr * sin(u) * c) for u in t[::-1]]; R.dome(o1 + o2, .9, 1.1, rr * .5)
# 星座：月亮之間用細線連起來的小星
rng = np.random.default_rng(5); prev = None
for j in np.arange(-4.5, 4.6, .25):
    if abs(j - round(j)) < .2: prev = None; continue
    k = mid + int(j * 47 * gap); s = th[k % len(q)]
    if s < 11.5: prev = None; continue
    p = at(k, .5 + (rng.random() - .5) * .6); big = abs(abs(j - round(j)) - .5) < .01
    if prev is not None: R.tube([prev + (p - prev) * u for u in np.linspace(0, 1, 12)], .3, .7, .4)
    star(*p, 3.1 if big else 1.9, .85, 1.1, rng.random() * .5); prev = p
i = 0
while i < 260:      # 琺瑯上的星塵，連細長的尾端也有
    k = rng.integers(len(q)); s = th[k]
    if s < 9.5: continue
    i += 1; p = q[k] + nrm[k] * (6.2 + rng.random() * (s - 10.4)); b = R.box([p - .6, p + .6]); 
    if b and R.z[b].max() < .8: R.ball(*p, .26 + .34 * rng.random() ** 2, .72, 1)
lit = (R.en == 2) & (R.z > .86); R.en[lit] = 0
# 右下角的四角星，和 logo 的星同一種形狀
k = int(len(q) * .795); px, py = q[k] + nrm[k] * 3
star(px, py, 15, 2.2, 3.4, 0, .2); star(px, py, 7.5, 1.9, 2.0, pi / 4, .3); R.ball(px, py, 2.7, 4.2, .8); put_en(px, py, 2.4, 1)
for f, rr in ((.765, 1.5), (.825, 1.5), (.75, .95), (.84, .95)): k = int(len(q) * f); R.ball(*(q[k] + nrm[k] * 3), rr, 1.6, 1)
im = K.save(K.shrink(K.light(R.z, R.a, R.en, 'soul', .8)), None); im.save(sys.argv[1], quality=86, alpha_quality=90, method=6, exact=False); print(im.size, pathlib.Path(sys.argv[1]).stat().st_size)
