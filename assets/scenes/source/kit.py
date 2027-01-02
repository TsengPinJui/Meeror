"""鏡伴場景圖的共用工具：Blender 建模與算圖、numpy 後製。沒有使用任何外部圖片或模型。"""
import bpy, bmesh, math, random, json, os, sys, time
import numpy as np
from mathutils import Vector, Matrix, noise as mnoise
from bpy_extras.object_utils import world_to_camera_view
from scipy.ndimage import gaussian_filter, zoom, map_coordinates

OUT = os.environ.get('SC_OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'))
W, H = 900, 1600
SC = float(os.environ.get('SC_SCALE', '0.5'))
SPP = int(os.environ.get('SC_SPP', '40'))
os.makedirs(OUT, exist_ok=True)

def rgb(h):
    if not isinstance(h, str): return tuple(h)
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)

T = 0   # 鏡頭往下移多少（圖高的比例），讓主體落在畫面上半部、文字上方看得到的地方
TILT = dict(old_street=.15, palace=.1, bamboo=.14, courtyard=.1, river=.12, tavern=.1, park=.1, rooftop=.14, rainstreet=.14, station=.12, ruined=.14, flooded=.14, burning=.1, wasteland=.13, shelter=.06, alien=.13, cockpit=.07, future=.12, lab=.08, mforest=.12, island=.08, altar=.14)
class S:
    """一個場景。cam/look 是相機位置與看的點，fov 是垂直視角"""
    def __init__(s, name, cam=(0, -10, 1.7), look=(0, 10, 3), fov=60, seed=1):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s.name = name; s.rnd = random.Random(seed); s.np = np.random.default_rng(seed); s.sc = bpy.context.scene; s.mats = {}; s.lamps = []; s.meshes = {}
        c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.sc.collection.objects.link(o); s.cam = o; s.sc.camera = o
        o.location = cam; d = Vector(look)-Vector(cam); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); globals()['T'] = TILT.get(name, 0); c.shift_y = -T; c.clip_end = 5000; c.clip_start = .05
        w = bpy.data.worlds.new('w'); s.sc.world = w; w.use_nodes = True; s.world((.02, .025, .04), 1)
    def world(s, color, k=1):
        b = s.sc.world.node_tree.nodes['Background']; b.inputs[0].default_value = (*rgb(color), 1); b.inputs[1].default_value = k
    def world_grad(s, top, bot, k=1):
        """上下漸層的環境光"""
        t = s.sc.world.node_tree; n = t.nodes; n.clear(); g = n.new('ShaderNodeTexCoord'); x = n.new('ShaderNodeSeparateXYZ'); m = n.new('ShaderNodeMapRange'); m.inputs[1].default_value = -.15; m.inputs[2].default_value = .7
        r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*rgb(bot), 1); r.color_ramp.elements[1].color = (*rgb(top), 1); b = n.new('ShaderNodeBackground'); b.inputs[1].default_value = k; o = n.new('ShaderNodeOutputWorld')
        t.links.new(g.outputs['Generated'], x.inputs[0]); t.links.new(x.outputs[2], m.inputs[0]); t.links.new(m.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs[0]); t.links.new(b.outputs[0], o.inputs[0])
    # ---------- 材質 ----------
    def mat(s, color, rough=.75, metal=0, emit=0, noise=.35, scale=3, bump=.15, trans=0, name=None, spec=.5, stretch=(1, 1, 1), two=None, puddle=0, alpha=1):
        key = name or str((color, rough, metal, emit, noise, scale, bump, trans, spec, stretch, two, puddle, alpha))
        if key in s.mats: return s.mats[key]
        m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; p = N['Principled BSDF']; col = (*rgb(color), 1)
        p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Specular IOR Level'].default_value = spec; p.inputs['Base Color'].default_value = col; p.inputs['Transmission Weight'].default_value = trans; p.inputs['Alpha'].default_value = alpha
        if emit: p.inputs['Emission Color'].default_value = col; p.inputs['Emission Strength'].default_value = emit
        if noise or bump or puddle:
            tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L.new(tc.outputs['Object'], mp.inputs[0]); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = .62; L.new(mp.outputs[0], nz.inputs['Vector'])
            big = N.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = scale*.17; big.inputs['Detail'].default_value = 4; L.new(mp.outputs[0], big.inputs['Vector'])
            if noise:
                a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5; L.new(nz.outputs[0], a.inputs[0]); b = N.new('ShaderNodeMath'); b.operation = 'MULTIPLY'; b.inputs[1].default_value = .5; L.new(big.outputs[0], b.inputs[0]); L.new(b.outputs[0], a.inputs[2])
                r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .34; e[1].position = .66; c0 = [x*(1-noise) for x in col[:3]]; c1 = rgb(two) if two else [min(1, x*(1+noise*.7)) for x in col[:3]]; e[0].color = (*c0, 1); e[1].color = (*c1, 1); L.new(a.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
                if emit: L.new(r.outputs[0], p.inputs['Emission Color'])
            if puddle:
                r2 = N.new('ShaderNodeValToRGB'); e = r2.color_ramp.elements; e[0].position = .5-.18*puddle; e[1].position = .56; e[0].color = (.03, .03, .03, 1); e[1].color = (rough, rough, rough, 1); L.new(big.outputs[0], r2.inputs[0]); L.new(r2.outputs[0], p.inputs['Roughness'])
            if bump:
                bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .05; L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], p.inputs['Normal'])
        s.mats[key] = m; return m
    def glow(s, color, k=5):
        key = 'e' + str((color, k))
        if key not in s.mats:
            m = bpy.data.materials.new('e'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb(color), 1); e.inputs[1].default_value = k; o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0]); s.mats[key] = m
        return s.mats[key]
    def leafmat(s, color, k=.5, emit=0):
        """葉子：兩面都透一點光"""
        key = 'l' + str((color, k, emit))
        if key not in s.mats:
            m = bpy.data.materials.new('l'); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; N.clear(); oi = N.new('ShaderNodeObjectInfo'); ge = N.new('ShaderNodeNewGeometry'); hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value = (*rgb(color), 1); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .55; mr.inputs[4].default_value = 1.35; L.new(ge.outputs['Random Per Island'], mr.inputs[0]); L.new(mr.outputs[0], hs.inputs['Value'])
            d = N.new('ShaderNodeBsdfDiffuse'); tr = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = k; L.new(hs.outputs[0], d.inputs[0]); L.new(hs.outputs[0], tr.inputs[0]); L.new(d.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); o = N.new('ShaderNodeOutputMaterial'); last = mx
            if emit: e = N.new('ShaderNodeEmission'); e.inputs[1].default_value = emit; L.new(hs.outputs[0], e.inputs[0]); ad = N.new('ShaderNodeAddShader'); L.new(mx.outputs[0], ad.inputs[0]); L.new(e.outputs[0], ad.inputs[1]); last = ad
            L.new(last.outputs[0], o.inputs[0]); s.mats[key] = m
        return s.mats[key]
    def water(s, color='#0a1a24', rough=.04, scale=1.2, bump=.35, stretch=(1, 1, 1), dist=.1):
        m = bpy.data.materials.new('w'); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; p = N['Principled BSDF']; p.inputs['Base Color'].default_value = (*rgb(color), 1); p.inputs['Roughness'].default_value = rough; p.inputs['IOR'].default_value = 1.33; p.inputs['Specular IOR Level'].default_value = .8
        tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L.new(tc.outputs['Object'], mp.inputs[0]); a = N.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = scale; a.inputs['Detail'].default_value = 5; L.new(mp.outputs[0], a.inputs['Vector']); b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = dist; L.new(a.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal']); return m
    def glass(s, color='#cfe0ea', rough=.02, k=.12):
        """薄玻璃：大部分透過去，留一點反光"""
        m = bpy.data.materials.new('g'); m.use_nodes = True; t = m.node_tree; N = t.nodes; N.clear(); a = N.new('ShaderNodeBsdfTransparent'); a.inputs[0].default_value = (*rgb(color), 1); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = rough; x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = k; o = N.new('ShaderNodeOutputMaterial'); t.links.new(a.outputs[0], x.inputs[1]); t.links.new(g.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs[0]); return m
    # ---------- 幾何 ----------
    def mesh(s, v, f, mat=None, smooth=False, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mats=None, idx=None):
        me = bpy.data.meshes.new('m')
        v = np.asarray(v, dtype=np.float32) if isinstance(v, np.ndarray) else np.array([tuple(x) for x in v], dtype=np.float32)
        if isinstance(f, np.ndarray): n = np.full(len(f), f.shape[1], dtype=np.int32); li = f.astype(np.int32).ravel()
        else: n = np.array([len(x) for x in f], dtype=np.int32); li = np.array([i for x in f for i in x], dtype=np.int32)
        me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(li)); me.loops.foreach_set('vertex_index', li); me.polygons.add(len(n)); me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(n)[:-1]]).astype(np.int32)); me.update(calc_edges=True)
        for m in (mats or [mat]):
            if m: me.materials.append(m)
        if idx is not None: me.polygons.foreach_set('material_index', np.asarray(idx, dtype=np.int32))
        me.polygons.foreach_set('use_smooth', np.full(len(n), bool(smooth)))
        return s.put(me, loc, rot, scale)
    def put(s, me, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None):
        o = bpy.data.objects.new('o', me); s.sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = scale if hasattr(scale, '__len__') else (scale,)*3
        if mat: o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = mat
        return o
    def bevel(s, o, w=.02, n=2): b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = n; b.limit_method = 'ANGLE'; return o
    def box(s, c, size, mat, rot=(0, 0, 0), bevel=0):
        """c 是中心。size 是長寬高"""
        x, y, z = [a/2 for a in size]; v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]; f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        o = s.mesh(v, f, mat, loc=c, rot=rot); return s.bevel(o, bevel) if bevel else o
    def boxes(s, items, mat):
        """很多方塊合成一個物件。items：(中心, 尺寸, 繞 z 角度)"""
        V = []; F = []
        for it in items:
            c, size = it[0], it[1]; a = it[2] if len(it) > 2 else 0; x, y, z = [q/2 for q in size]; n = len(V); ca, sa = math.cos(a), math.sin(a)
            for (px, py, pz) in [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]: V.append((c[0]+px*ca-py*sa, c[1]+px*sa+py*ca, c[2]+pz))
            F += [tuple(n+i for i in q) for q in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]]
        return s.mesh(V, F, mat) if V else None
    def quad(s, pts, mat): return s.mesh(pts, [(0, 1, 2, 3)], mat)
    def quads(s, ql, mat):
        V = [p for q in ql for p in q]; return s.mesh(V, [(i*4, i*4+1, i*4+2, i*4+3) for i in range(len(ql))], mat) if ql else None
    def plane(s, c, sx, sy, mat): return s.quad([(c[0]-sx/2, c[1]-sy/2, c[2]), (c[0]+sx/2, c[1]-sy/2, c[2]), (c[0]+sx/2, c[1]+sy/2, c[2]), (c[0]-sx/2, c[1]+sy/2, c[2])], mat)
    def cyl(s, a, b, r, mat, r2=None, n=16, smooth=True, caps=True):
        """從 a 到 b 的圓柱或圓錐"""
        a, b = Vector(a), Vector(b); d = b-a; q = d.to_track_quat('Z', 'Y').to_matrix(); r2 = r if r2 is None else r2; V = []; F = []
        for (c, rr) in ((a, r), (b, r2)):
            for i in range(n): t = 2*math.pi*i/n; V.append(c+q @ Vector((math.cos(t)*rr, math.sin(t)*rr, 0)))
        F = [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
        o = s.mesh(V, F, mat, smooth=smooth)
        if caps: s.mesh(V, [tuple(range(n-1, -1, -1)), tuple(range(n, 2*n))], mat)
        return o
    def tubes(s, segs, mat, n=8):
        """很多段管子合成一個物件。segs：(a, b, ra, rb)"""
        if not segs: return None
        A = np.array([tuple(q[0]) for q in segs], float); B = np.array([tuple(q[1]) for q in segs], float); ra = np.array([q[2] for q in segs]); rb = np.array([q[3] for q in segs]); d = B-A; L = np.linalg.norm(d, axis=1); k = L > 1e-5; A, B, ra, rb, d = A[k], B[k], ra[k], rb[k], d[k]/L[k][:, None]
        up = np.where(abs(d[:, 2:3]) > .9, [[1., 0, 0]], [[0, 0, 1.]]); u = np.cross(up, d); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(d, u); t = 2*np.pi*np.arange(n)/n; C = np.cos(t)[None, :, None]*u[:, None]+np.sin(t)[None, :, None]*w[:, None]
        V = np.concatenate([A[:, None]+C*ra[:, None, None], B[:, None]+C*rb[:, None, None]], 1).reshape(-1, 3); m = len(A); i = np.arange(n); f = np.stack([i, (i+1) % n, n+(i+1) % n, n+i], -1); F = (f[None]+(np.arange(m)*2*n)[:, None, None]).reshape(-1, 4); return s.mesh(V, F, mat, smooth=True)
    def ball(s, c, r, mat, scale=(1, 1, 1), sub=3, smooth=True, jag=0, seed=0, freq=1.2):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        if jag:
            for v in bm.verts: p = v.co*freq+Vector((seed*7.1, seed*3.3, seed)); v.co *= 1+jag*(mnoise.noise(p)+.5*mnoise.noise(p*2.3)+.25*mnoise.noise(p*5))
        me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(mat)
        if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
        return s.put(me, c, (0, 0, 0), tuple(r*x for x in scale))
    def lathe(s, prof, mat, loc=(0, 0, 0), n=24, smooth=True, scale=(1, 1, 1)):
        """繞 z 軸旋轉的造型。prof：[(半徑, 高)]"""
        V = []; F = []
        for r, z in prof:
            for i in range(n): t = 2*math.pi*i/n; V.append((math.cos(t)*r, math.sin(t)*r, z))
        for j in range(len(prof)-1): F += [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for i in range(n)]
        return s.mesh(V, F, mat, smooth=smooth, loc=loc, scale=scale)
    def grid(s, x0, x1, y0, y1, nx, ny, fn, mat, smooth=True):
        """高度場。fn(X, Y) 回傳高度"""
        X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)); Z = fn(X, Y); V = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange((ny-1)*nx).reshape(ny-1, nx)[:, :-1].ravel(); F = np.stack([i, i+1, i+nx+1, i+nx], -1); return s.mesh(V, F, mat, smooth=smooth)
    def noise2(s, X, Y, f=1., oct=5, seed=0, ridge=False):
        r = np.random.default_rng(seed+77); out = np.zeros_like(X, dtype=float); a = 1; tot = 0
        g = r.random((256, 256))
        for o in range(oct):
            x = (X*f+13.7*o) % 256; y = (Y*f+7.3*o) % 256; v = map_coordinates(g, [y, x], order=3, mode='grid-wrap'); v = 1-abs(v*2-1) if ridge else v; out += a*v; tot += a; a *= .5; f *= 2.03
        return out/tot
    def rocks(s, pts, mat, lo=.3, hi=1, flat=.7, sub=3, jag=.35):
        for p in pts: r = s.rnd.uniform(lo, hi); o = s.ball(p, r, mat, (1, s.rnd.uniform(.7, 1.2), flat), sub=sub, jag=jag, seed=s.rnd.random()*50, smooth=False); o.rotation_euler = (s.rnd.uniform(-.3, .3), s.rnd.uniform(-.3, .3), s.rnd.uniform(0, 6))
    # ---------- 植物 ----------
    def tree(s, base, h, mat, leaf=None, n=5, spread=.5, r=None, leafsize=.16, leaves=26, lean=(0, 0), droop=.0, start=.35, flat=False, levels=4):
        """分枝的樹。leaf 給材質就長葉子或花"""
        R = s.rnd; segs = []; tips = []; r = r or h*.032
        def go(p, d, L, rr, lv):
            k = 4; q = p
            for i in range(k):
                d = (d+Vector((R.uniform(-.16, .16), R.uniform(-.16, .16), R.uniform(-.08, .12)-droop*(4-lv)*.06))).normalized(); e = q+d*L/k; r1 = rr*(1-.18*i/k*1.6); r2 = rr*(1-.18*(i+1)/k*1.6); segs.append((q, e, r1, r2)); q = e
                if lv < levels and i >= 1 and R.random() < .55: nd = (d+Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.1, .5)))*spread*1.3).normalized(); go(q, nd, L*R.uniform(.5, .72), r2*.55, lv+1)
                if lv >= levels-1: tips.append((q.copy(), d.copy()))
            if lv < levels:
                for i in range(2 if lv else n): a = 2*math.pi*(i+R.random()*.6)/(2 if lv else n); nd = (d+Vector((math.cos(a), math.sin(a)*(.35 if flat else 1), R.uniform(0, .45)))*spread).normalized(); go(q, nd, L*R.uniform(.6, .82), rr*.6, lv+1)
        go(Vector(base), Vector((lean[0], lean[1], 1)).normalized(), h*start, r, 0); s.tubes(segs, mat, 7)
        if leaf: s.cards([t[0]+Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, .8)))*h*.035 for t in tips for _ in range(leaves)], leafsize, leaf)
        return tips
    def pine(s, base, h, mat, leaf, lean=(.3, 0), n=9, seed=0):
        """盤曲的松樹，葉子是一層一層扁的雲片"""
        R = random.Random(seed); p = Vector(base); d = Vector((lean[0], lean[1], 1)).normalized(); segs = []; pts = []; r = h*.035
        for i in range(n):
            d = (d+Vector((R.uniform(-.35, .35), R.uniform(-.15, .15), .1))).normalized(); q = p+d*h/n; segs.append((p, q, r*(1-i/n*.75), r*(1-(i+1)/n*.75))); p = q
            if i > n*.35:
                for k in (-1, 1):
                    L = h*R.uniform(.16, .34)*(1.25-i/n*.6); e = q+Vector((k*L, R.uniform(-.4, .4)*L, L*R.uniform(-.1, .15))); segs.append((q, e, r*.35, r*.12)); pts += [tuple(q.lerp(e, R.uniform(.35, 1.1))+Vector((R.gauss(0, 1)*L*.24, R.gauss(0, 1)*L*.24, abs(R.gauss(0, 1))*L*.07))) for _ in range(900)]
        pts += [tuple(p+Vector((R.gauss(0, 1)*h*.07, R.gauss(0, 1)*h*.07, abs(R.gauss(0, 1))*h*.02))) for _ in range(900)]; s.tubes(segs, mat, 8); s.cards(pts, h*.018, leaf, .12, .9)
    def conifer(s, base, h, mat, leaf, seed=0, dens=1, w=.19):
        """杉樹：一圈一圈往下垂的枝"""
        R = random.Random(seed); b = Vector(base); segs = [(b, b+Vector((0, 0, h)), h*.014, h*.002)]; pts = []
        for i in range(int(26*dens)):
            t = .12+.86*i/(26*dens); L = h*w*(1-t)**.8+h*.01; k = 7
            for j in range(k): a = R.random()*6.28; e = b+Vector((math.cos(a)*L, math.sin(a)*L, h*t-L*.32)); o = b+Vector((0, 0, h*t)); segs.append((o, e, h*.003, h*.001)); pts += [tuple(o.lerp(e, R.uniform(.12, 1.05))+Vector((R.gauss(0, 1)*L*.1, R.gauss(0, 1)*L*.1, -abs(R.gauss(0, 1))*L*.13))) for _ in range(int(34*dens))]
        s.tubes(segs, mat, 5); s.cards(pts, h*.014, leaf, .22, -.5)
    def cards(s, pts, size, mat, aspect=.55, up=0):
        """小葉片、花瓣：隨機朝向的菱形"""
        n = len(pts)
        if not n: return
        P = np.array([tuple(p) for p in pts]); r = s.np; d = r.normal(size=(n, 3)); d[:, 2] += up; d /= np.linalg.norm(d, axis=1)[:, None]; e = r.normal(size=(n, 3)); e -= (e*d).sum(1)[:, None]*d; e /= np.linalg.norm(e, axis=1)[:, None]; k = size*r.uniform(.6, 1.3, size=(n, 1)); V = np.stack([P-d*k, P+e*k*aspect, P+d*k, P-e*k*aspect], 1).reshape(-1, 3); i = np.arange(n)*4; return s.mesh(V, np.stack([i, i+1, i+2, i+3], -1), mat)
    def grass(s, pts, h, mat, w=.02, lean=.35):
        """草：彎曲的細葉"""
        n = len(pts); P = np.asarray(pts, float); r = s.np; a = r.uniform(0, 6.28, n); hh = h*r.uniform(.5, 1.3, n); l = r.normal(0, lean, (n, 2))*hh[:, None]; dx, dy = np.cos(a)*w, np.sin(a)*w
        b0 = P+np.stack([dx, dy, 0*a], -1); b1 = P-np.stack([dx, dy, 0*a], -1); m = P+np.stack([l[:, 0]*.35, l[:, 1]*.35, hh*.6], -1); m0 = m+np.stack([dx, dy, 0*a], -1)*.7; m1 = m-np.stack([dx, dy, 0*a], -1)*.7; t = P+np.stack([l[:, 0], l[:, 1], hh], -1); V = np.stack([b0, b1, m1, m0, t], 1).reshape(-1, 3); i = np.arange(n)*5; me = [(x, x+1, x+2, x+3) for x in i]+[(x+3, x+2, x+4) for x in i]; return s.mesh(V, me, mat)
    # ---------- 燈 ----------
    def point(s, p, color='#ffb060', k=60, r=.1):
        l = bpy.data.lights.new('p', 'POINT'); l.energy = k; l.color = rgb(color); l.shadow_soft_size = r; o = bpy.data.objects.new('p', l); o.location = p; s.sc.collection.objects.link(o); return o
    def sun(s, rot, color='#ffffff', k=3, ang=.02, spec=0):
        """rot 是光的方向（從哪裡照向哪裡的向量）"""
        l = bpy.data.lights.new('s', 'SUN'); l.energy = k; l.color = rgb(color); l.angle = ang; l.specular_factor = spec; o = bpy.data.objects.new('s', l); o.rotation_euler = Vector(rot).to_track_quat('-Z', 'Y').to_euler(); o.visible_glossy = bool(spec); s.sc.collection.objects.link(o); return o
    def area(s, p, look, size, color='#ffffff', k=100, sy=None, show=False):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = k; l.color = rgb(color); l.size = size
        if sy: l.shape = 'RECTANGLE'; l.size_y = sy
        o = bpy.data.objects.new('a', l); o.location = p; o.rotation_euler = (Vector(look)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = show; s.sc.collection.objects.link(o); return o
    def spot(s, p, look, color='#ffffff', k=300, ang=50, blend=.6, r=.1):
        l = bpy.data.lights.new('sp', 'SPOT'); l.energy = k; l.color = rgb(color); l.spot_size = math.radians(ang); l.spot_blend = blend; l.shadow_soft_size = r; o = bpy.data.objects.new('sp', l); o.location = p; o.rotation_euler = (Vector(look)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.sc.collection.objects.link(o); return o
    def live(s, p, r, color='#ffb060', kind='flame', a=.5, force=False):
        """會動的燈：記下位置，App 用來疊光。r 是光暈半徑（公尺）"""
        s.lamps.append((tuple(p), r, color, kind, a, force))
    # ---------- 算圖 ----------
    def project(s):
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); out = []; cam = s.cam.matrix_world.translation
        for p, r, color, kind, a, force in s.lamps:
            v = world_to_camera_view(s.sc, s.cam, Vector(p)); d = (Vector(p)-cam).length
            if not (-.05 < v.x < 1.05 and -.05 < v.y < 1.05 and v.z > 0): continue
            hit, loc, *_ = s.sc.ray_cast(dg, cam, (Vector(p)-cam).normalized(), distance=max(.1, d-.6))
            if hit and not force: continue
            px = r/(v.z*2*math.tan(s.cam.data.angle/2))*H/W; out.append([round(v.x*100, 1), round((1-v.y)*100, 1), round(px*100, 1), color, kind, a])   # x、y 是圖寬高的百分比，r 是圖寬的百分比
        return out
    def render(s, bounces=5):
        r = s.sc.render; r.engine = 'CYCLES'; c = s.sc.cycles; c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = bounces; c.diffuse_bounces = min(3, bounces); c.glossy_bounces = 3; c.transparent_max_bounces = 12; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.blur_glossy = 1
        r.resolution_x = int(W*SC); r.resolution_y = int(H*SC); r.resolution_percentage = 100; r.film_transparent = True; r.use_persistent_data = False; vl = s.sc.view_layers[0]; vl.use_pass_z = True; vl.use_pass_emit = True; vl.use_pass_position = True; r.image_settings.media_type = 'MULTI_LAYER_IMAGE' if 'media_type' in r.image_settings.bl_rna.properties else None; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; p = f'{OUT}/{s.name}.exr'; r.filepath = p
        if os.environ.get('SC_POST') and os.path.exists(p): return read(p)
        t = time.time(); bpy.ops.render.render(write_still=True); print(f'[{s.name}] render {time.time()-t:.1f}s', flush=True); return read(p)
def read(p):
    import OpenEXR
    ch = {n: v for q in OpenEXR.File(p, separate_channels=True).parts for n, v in q.channels.items()}; g = lambda k: next((np.array(v.pixels, dtype=np.float32) for n, v in ch.items() if n.endswith(k)), None)
    col = np.stack([g('Combined.'+c) for c in 'RGB'], -1); a = g('Combined.A'); z = next(v for v in (g('Depth.Z'), g('Depth.V')) if v is not None); pos = np.stack([g('Position.'+c) for c in 'XYZ'], -1); em = next((np.stack(l, -1) for l in ([g(pre+c) for c in 'RGB'] for pre in ('Emission.', 'Emit.')) if l[0] is not None), None); return Img(col, a, z, pos, em)

def fbm(h, w, f=4, oct=6, seed=0, aspect=1, ridge=False):
    r = np.random.default_rng(seed); out = np.zeros((h, w)); a = 1; tot = 0
    for o in range(oct):
        gy, gx = max(2, int(f*h/w*aspect)+2), int(f)+2; g = r.random((gy+1, gx+1)); y = np.linspace(0, gy-1.001, h)[:, None]*np.ones((1, w)); x = np.linspace(0, gx-1.001, w)[None]*np.ones((h, 1)); v = map_coordinates(g, [y, x], order=3, mode='reflect'); v = 1-abs(2*v-1) if ridge else v; out += a*v; tot += a; a *= .52; f *= 2
    return out/tot
class Img:
    """後製：天空、霧、光暈、調色。數值都在線性空間，最後才轉成 sRGB"""
    def __init__(s, col, a, z, pos, em):
        s.c = col; s.a = np.clip(a, 0, 1)[..., None]; s.z = np.where(z > 1e6, 1e6, z); s.p = pos; s.e = em if em is not None else col*0; s.h, s.w = a.shape; s.k = s.w/900; s.Y = np.linspace(0, 1, s.h)[:, None]*np.ones((1, s.w))+T; s.X = np.linspace(0, 1, s.w)[None]*np.ones((s.h, 1)); s.bg = np.zeros_like(col)
    def sky(s, stops):
        """由上到下的漸層。stops：[(位置 0~1, 顏色)]"""
        ys = [q[0] for q in stops]; cs = np.array([rgb(q[1]) for q in stops]); s.bg = np.stack([np.interp(s.Y, ys, cs[:, i]) for i in range(3)], -1); return s
    def clouds(s, color, amt=.6, f=3, aspect=3, lo=.5, hi=.75, seed=3, y0=0, y1=.6, shade=None):
        n = fbm(s.h, s.w, f, 7, seed, aspect); m = np.clip((n-lo)/(hi-lo), 0, 1)**1.3*amt; fade = np.clip((s.Y-y0)/.08+1, 0, 1)*np.clip((y1-s.Y)/.18, 0, 1); m = (m*fade)[..., None]; c = np.array(rgb(color))
        if shade: n2 = fbm(s.h, s.w, f, 7, seed, aspect); up = np.roll(n2, int(14*s.k), 0); q = np.clip((n2-up)*6+.5, 0, 1)[..., None]; c = c*q+np.array(rgb(shade))*(1-q)
        s.bg = s.bg*(1-m)+c*m; return s
    def stars(s, n=900, y1=.6, k=1.2, seed=4):
        r = np.random.default_rng(seed); L = np.zeros((s.h, s.w)); xs = r.random(n)*s.w; ys = r.random(n)**1.2*max(.05, y1-T)*s.h; b = r.pareto(2.2, n)*.25+.05
        np.add.at(L, (ys.astype(int), xs.astype(int)), np.minimum(b, 3)); L = L*(1-s.Y/y1*.8).clip(0, 1); q = gaussian_filter(L, .6*max(1, s.k*1.4))*4+gaussian_filter(L*(L > 1), 3*s.k)*8; s.bg += q[..., None]*k*np.array([.85, .92, 1.1]); return s
    def disc(s, x, y, r, color='#fff4dc', k=3, halo=.25, hk=.5, soft=1.2, tex=0):
        """太陽或月亮。x、y、r 是圖寬的比例（y 是圖高的比例）"""
        y = y+T if y < .32 else y; d = np.hypot((s.X-x)*s.w, (s.Y-y)*s.h)/s.w; c = np.array(rgb(color)); m = np.clip((r-d)*s.w/soft+.5, 0, 1); t = 1
        if tex: t = 1-tex*np.clip(fbm(s.h, s.w, 16, 4, 9)-.42, 0, 1)*2.2
        s.bg += (m*t*k)[..., None]*c+(np.exp(-np.maximum(d-r, 0)/halo*4)*hk)[..., None]*c; return s
    def merge(s): s.c = s.c*1+s.bg*(1-s.a); return s
    def fog(s, color, dist=40, h0=None, hh=6, mx=1, color2=None, start=0, tex=0, sky=0):
        """距離越遠越霧；h0 之上每 hh 公尺變淡。color2 是霧上方的顏色"""
        d = np.maximum(s.z-start, 0); t = 1-np.exp(-d/dist)
        if h0 is not None: t = t*np.where(s.a[..., 0] > .5, np.exp(-np.maximum(s.p[..., 2]-h0, 0)/hh), sky)
        else: t = np.where(s.a[..., 0] > .01, t, sky)
        if tex: t = t*(1-tex+2*tex*fbm(s.h, s.w, 3, 5, 21, 3))
        t = (np.clip(t, 0, 1)*mx)[..., None]; c = np.array(rgb(color)); c = c if color2 is None else (np.array(rgb(color2))*(1-s.Y).clip(0, 1)[..., None]+c*s.Y.clip(0, 1)[..., None]); s.c = s.c*(1-t)+c*t; return s
    def mist(s, y, hgt, color, amt=.5, f=3, seed=5, aspect=6, behind=None):
        """一層橫的薄霧。behind 給距離時只蓋在更遠的東西上"""
        m = np.exp(-((s.Y-y)/hgt)**2)*(fbm(s.h, s.w, f, 5, seed, aspect)*1.5-.2).clip(0, 1)*amt
        if behind: m = m*np.clip((s.z-behind)/(behind*.3), 0, 1)
        s.c = s.c*(1-m[..., None])+np.array(rgb(color))*m[..., None]; return s
    def bloom(s, k=.5, sizes=(4, 14, 50, 140), thr=1., tint=None):
        b = np.maximum(s.c-thr, 0); b = np.minimum(b, 12); g = sum(gaussian_filter(b, (q*s.k, q*s.k, 0))*w for q, w in zip(sizes, (1, .9, .8, .7))); s.c = s.c+g*k*(np.array(rgb(tint)) if tint else 1); return s
    def halo(s, lamps, k=.5, grow=1):
        """每盞燈在霧裡的光暈。lamps 是 project() 的結果"""
        for x, y, r, color, kind, a in lamps: d = np.hypot((s.X-x/100)*s.w, (s.Y-T-y/100)*s.h)/(s.w*r/100*grow+1e-6); s.c = s.c+(np.exp(-d*1.9)*k)[..., None]*np.array(rgb(color))
        return s
    def rays(s, x, y, color='#ffd9a0', k=.5, n=40, length=.9, thr=.6, src=None):
        """從 (x, y) 放射的光束：把亮處沿半徑方向模糊"""
        b = np.maximum(s.c.mean(-1)-thr, 0).clip(0, 3) if src is None else src; f = 4; sm = zoom(b, 1/f, order=1); h, w = sm.shape; yy, xx = np.mgrid[0:h, 0:w].astype(float); cx, cy = x*w, (y if y < .32 else y-T)*h; acc = np.zeros_like(sm)
        for i in range(n): t = 1-length*i/n; acc += map_coordinates(sm, [cy+(yy-cy)*t, cx+(xx-cx)*t], order=1, mode='constant')*(1-i/n)
        acc = gaussian_filter(acc/n*2, 1.2); acc = zoom(acc, (s.h/h, s.w/w), order=1); s.c = s.c+(acc*k)[..., None]*np.array(rgb(color)); return s
    def beam(s, p0, p1, w0, w1, color, k=.3, soft=.35):
        """一道斜的光。座標是圖寬高的比例"""
        ax, ay, bx, by = p0[0]*s.w, p0[1]*s.h, p1[0]*s.w, p1[1]*s.h; X = s.X*s.w; Y = s.Y*s.h; dx, dy = bx-ax, by-ay; L = math.hypot(dx, dy); t = ((X-ax)*dx+(Y-ay)*dy)/L/L; d = abs((X-ax)*dy-(Y-ay)*dx)/L; wd = (w0+(w1-w0)*t.clip(0, 1))*s.w; m = np.clip((wd-d)/(wd*soft+1), 0, 1)*np.clip(t*8, 0, 1)*np.clip((1-t)*1.6, 0, 1); s.c = s.c+(m*k)[..., None]*np.array(rgb(color)); return s
    def grade(s, exp=1, con=1.08, sat=1, tint=(1, 1, 1), lift=0, vig=.35, bottom=0, top=0):
        c = s.c*exp*np.array(tint); l = (c*[.2126, .7152, .0722]).sum(-1, keepdims=True); c = l+(c-l)*sat; c = np.maximum(c, 0)
        c = (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)   # ACES 近似
        c = np.where(c <= .0031308, c*12.92, 1.055*np.maximum(c, 1e-9)**(1/2.4)-.055); c = (c-.5)*con+.5+lift; d = np.hypot((s.X-.5)*1.05, (s.Y-T-.46)*.95); c = c*(1-vig*np.clip(d-.28, 0, 1)**1.3*1.9)[..., None]
        if bottom: c = c*(1-bottom*np.clip((s.Y-T-.55)/.45, 0, 1)**1.2)[..., None]
        if top: c = c*(1-top*np.clip((.16-s.Y+T)/.16, 0, 1))[..., None]
        s.o = np.clip(c, 0, 1); return s
    def save(s, name, lamps=(), grain=.012, q=80, extra=None):
        from PIL import Image
        r = np.random.default_rng(1); g = gaussian_filter(r.normal(0, 1, (s.h, s.w)), .7); g = g/g.std(); c = np.clip(s.o+(g*grain)[..., None], 0, 1); im = Image.fromarray((c*255+.5).astype(np.uint8)); im.save(f'{OUT}/{name}.png'); im.save(f'{OUT}/{name}.webp', quality=q, method=6); json.dump({'name': name, 'lamps': lamps, **(extra or {})}, open(f'{OUT}/{name}.json', 'w')); print(f'[{name}] {os.path.getsize(f"{OUT}/{name}.webp")//1024} KB', len(lamps), flush=True)
