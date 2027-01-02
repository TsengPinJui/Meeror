"""人物與長袍的造型，s_g 到 s_j 共用。人都是遠景背影，沒有五官"""
from props import *
import kit, bpy
from s_a import roof, lantern
def grp(s, fn):
    """把 fn 建出來的物件收成一組，之後可以重複擺放"""
    a=set(bpy.data.objects); fn(); new=[o for o in bpy.data.objects if o not in a]; c=bpy.data.collections.new('g')
    for o in new:
        for k in list(o.users_collection): k.objects.unlink(o)
        c.objects.link(o)
    return c
def stamp(s, c, loc, rot=0, k=1, tilt=(0,0)):
    o=bpy.data.objects.new('i',None); o.instance_type='COLLECTION'; o.instance_collection=c; o.location=loc; o.rotation_euler=(tilt[0],tilt[1],rot); o.scale=(k,k,k) if not hasattr(k,'__len__') else k; s.sc.collection.objects.link(o); return o
def xf(p, loc, rot, k): c,n=math.cos(rot),math.sin(rot); return (loc[0]+k*(p[0]*c-p[1]*n), loc[1]+k*(p[0]*n+p[1]*c), loc[2]+k*p[2])
def robe(s, loc=(0,0,0), rot=0, h=1.72, col='#20242c', wind=0., hair='long', arms='down', seed=1, trim=None, inner=None, width=1., sash='#101014', hat=None, lean=0, bump=.25, hk='#0d0c10'):
    """古裝人物（背影或遠景）。面向 +y。arms: down fold wide sword hold"""
    R=random.Random(seed); k=h/1.72; m=s.mat(col,.8,scale=7,noise=.22,bump=bump); P=lambda p: xf(p,loc,rot,k); ph=R.random()*6; n=96
    w=lambda z: wind*max(0,(1.15-z)/1.15)**1.6
    def surf(prof, mat, fold=1, ay=.72, off=0):
        V=[]
        for r,z in prof:
            dn=max(0,1-z/1.05)
            for i in range(n):
                a=2*math.pi*i/n; f=1+fold*dn*(.10*math.sin(9*a+ph+z*1.3)+.06*math.sin(17*a+ph*2)+.05*math.sin(4*a+ph)); x=math.cos(a)*r*f*(width if z<1.3 else 1); y=math.sin(a)*r*ay*f
                V.append(P((x+w(z)*(1+.25*math.sin(a*2+ph))+lean*z*.1, y+abs(w(z))*.15*math.sin(3*a), z+(.05*dn*math.sin(3*a+ph)*abs(wind) if z<.5 else 0))))
        F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(prof)-1) for i in range(n)]; s.mesh(V,F,mat,smooth=True)
    surf([(.01,1.475),(.07,1.47),(.13,1.455),(.19,1.42),(.215,1.36),(.205,1.25),(.175,1.12),(.165,1.05),(.185,.97),(.215,.85),(.25,.65),(.29,.42),(.33,.2),(.365,.03)],m)
    if inner: surf([(.2,.5),(.3,.2),(.345,.0)],s.mat(inner,.85),.8)
    sm=s.mat(sash,.6,scale=9); surf([(.172,1.01),(.18,1.03),(.18,1.1),(.172,1.12)],sm,0)
    if trim: surf([(.1,1.475),(.085,1.5),(.075,1.5),(.07,1.46)],s.mat(trim,.7),0,.8)
    skin=s.mat('#b98f74',.6,noise=.05,bump=0); hm=s.mat(hk,.45,noise=.2,scale=30,bump=.1,stretch=(1,1,.1)); L=lean*.16
    s.tubes([(P((L*.95,0,1.42)),P((L,.005,1.56)),.048*k,.045*k)],skin,12); hd=Vector((L*1.05,.01,1.625)); s.ball(P(hd),.098*k,skin,(.82,.98,1.14),3)
    if hair:
        s.ball(P((hd.x,hd.y-.022,hd.z+.018)),.107*k,hm,(.9,.95,1.1),3)
        if hair!='short': s.ball(P((hd.x,hd.y-.03,hd.z+.15)),.046*k,hm,(1,1,.9),3); s.tubes([(P((hd.x-.1,hd.y-.03,hd.z+.145)),P((hd.x+.1,hd.y-.03,hd.z+.155)),.006*k,.004*k)],s.mat('#b8985a',.35,.8,noise=0,bump=0),6)
        if hair=='long':
            pts=[(hd.x,hd.y-.09,hd.z+.03)]; 
            for i in range(1,9): t=i/8; pts.append((hd.x+wind*.75*t**1.6,hd.y-.105-.03*math.sin(t*3),hd.z+.03-.62*t*(1-.25*abs(wind)*t)))
            s.tubes([(P(a),P(b),(.07-.052*(i/8)**1.3)*k,(.07-.052*((i+1)/8)**1.3)*k) for i,(a,b) in enumerate(zip(pts,pts[1:]))],hm,12)
    def sleeve(sd, e, hnd, r1=.15, drop=.0):
        sh=Vector((sd*.165+L*.9,0,1.39)); e=Vector(e); hv=Vector(hnd); s.ball(P(tuple(sh)),.082*k,m,(1,.85,.95),2); pts=[sh.lerp(e,i/4) for i in range(5)]+[e.lerp(hv,i/6) for i in range(1,7)]; V=[]; nn=22; N=len(pts)
        for j,c in enumerate(pts):
            t=j/(N-1); rr=.078+(r1-.078)*max(0,(t-.25)/.75)**1.2; hang=max(0,(t-.35)/.65)
            for i in range(nn): a=2*math.pi*i/nn; q=math.sin(a); V.append(P((c.x+math.cos(a)*rr*.62,c.y+math.cos(a)*rr*.45,c.z+q*rr*(1 if q>0 else 1+(1.3+drop)*hang))))
        s.mesh(V,[(j*nn+i,j*nn+(i+1)%nn,(j+1)*nn+(i+1)%nn,(j+1)*nn+i) for j in range(N-1) for i in range(nn)],m,smooth=True); s.ball(P(hnd),.034*k,skin,(.8,1.1,1.2),2)
    sw=None
    if arms=='down': sleeve(-1,(-.255,0,1.13),(-.27,.06,.9)); sleeve(1,(.255,0,1.13),(.27,.06,.9))
    if arms=='fold': sleeve(-1,(-.27,.04,1.15),(-.1,.25,1.1)); sleeve(1,(.27,.04,1.15),(.1,.25,1.1))
    if arms=='back': sleeve(-1,(-.28,-.06,1.15),(-.08,-.2,1.0),.12); sleeve(1,(.28,-.06,1.15),(.08,-.2,1.0),.12)
    if arms=='wide': sleeve(-1,(-.42,.05,1.3),(-.66,.1,1.3),.17,.6); sleeve(1,(.42,.05,1.3),(.66,.1,1.3),.17,.6)
    if arms=='sword': sleeve(-1,(-.26,0,1.13),(-.25,.1,.92)); sleeve(1,(.3,.02,1.14),(.4,.14,.94),.11); sw=((.4,.14,.94),(.72,.3,.12))
    if arms=='point': sleeve(-1,(-.26,-.05,1.13),(-.28,-.05,.92)); sleeve(1,(.27,.22,1.3),(.24,.48,1.34),.12); sw=((.24,.46,1.34),(.2,1.42,1.42))
    if arms=='hold': sleeve(-1,(-.26,0,1.13),(-.27,.08,.9)); sleeve(1,(.27,.1,1.12),(.3,.34,1.08),.12)
    if arms=='raise': sleeve(-1,(-.26,0,1.13),(-.27,.08,.9)); sleeve(1,(.33,.1,1.52),(.38,.2,1.8),.13)
    if sw:
        a,b=Vector(sw[0]),Vector(sw[1]); d=(b-a).normalized(); st=s.mat('#c8d0d8',.18,1,noise=0,bump=0); s.tubes([(P(a),P(b),.014*k,.005*k)],st,4); s.tubes([(P(a-d*.2),P(a),.013*k,.015*k)],s.mat('#1a1210',.6),8); q=Vector((d.y,-d.x,0)).normalized()*.06; s.tubes([(P(a-q),P(a+q),.012*k,.012*k)],s.mat('#8a7038',.3,.9,noise=0,bump=0),6)
    if hat=='straw': s.lathe([(.0,.17),(.12,.1),(.33,-.01),(.335,-.02),(.1,.07),(.0,.1)],s.mat('#7a6438',.9,scale=22,bump=.5),P((hd.x,hd.y,hd.z+.06)),40,scale=(k,k,k))
    if hat=='official':
        bk=s.mat('#0b0b0d',.55); s.lathe([(.105,-.03),(.108,.05),(.085,.055),(.08,.13),(.0,.14)],bk,P((hd.x,hd.y-.005,hd.z+.03)),28,scale=(k,k,k)); s.tubes([(P((hd.x+q*.1,hd.y-.03,hd.z+.06)),P((hd.x+q*.3,hd.y-.03,hd.z+.07)),.012*k,.018*k) for q in (-1,1)],bk,6)
    if hat=='crown':
        g=s.mat('#c9a040',.25,1,noise=.1,bump=0); s.lathe([(.075,.0),(.08,.09),(.055,.11),(.0,.12)],g,P((hd.x,hd.y-.03,hd.z+.09)),24,scale=(k,k,k)); o=s.box(P((hd.x,hd.y,hd.z+.225)),(.2*k,.36*k,.012*k),s.mat('#121216',.4),(0,0,rot)); s.tubes([(P((hd.x+u,hd.y+v,hd.z+.22)),P((hd.x+u,hd.y+v,hd.z+.1)),.004*k,.004*k) for u in np.linspace(-.09,.09,7) for v in (-.175,.175)],g,4)
    if hat=='helm':
        st=s.mat('#4a4c50',.35,.8,scale=8,noise=.3,bump=.2); s.lathe([(.135,-.1),(.125,.0),(.11,.07),(.07,.13),(.02,.16),(.012,.24),(.0,.25)],st,P((hd.x,hd.y-.01,hd.z+.0)),24,scale=(k,k,k)); s.tubes([(P((hd.x,hd.y-.01,hd.z+.24)),P((hd.x-.03,hd.y-.1,hd.z+.18)),.03*k,.008*k)],s.mat('#7a1c18',.8),8)
def skin(s, J, E, R, mat, loc=(0,0,0), rot=0, k=1, sub=2):
    """骨架長出身體。J：關節座標，E：連線，R：每個關節的粗細"""
    N=list(J); me=bpy.data.meshes.new('sk'); me.from_pydata([J[q] for q in N],[(N.index(a),N.index(b)) for a,b in E],[]); me.materials.append(mat); o=bpy.data.objects.new('sk',me); s.sc.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(0,0,rot); o.scale=(k,k,k) if not hasattr(k,'__len__') else k; md=o.modifiers.new('s','SKIN'); md.use_smooth_shade=True
    d=me.skin_vertices[0].data
    for i,q in enumerate(N): r=R[q]; d[i].radius=r if hasattr(r,'__len__') else (r,r); d[i].use_root=(i==0)
    b=o.modifiers.new('u','SUBSURF'); b.levels=b.render_levels=sub; return o
BE=[('hip','sp'),('sp','ch'),('ch','nk'),('nk','hd'),('hd','top'),('ch','ls'),('ls','le'),('le','lh'),('lh','lf'),('ch','rs'),('rs','re'),('re','rh'),('rh','rf'),('hip','lp'),('lp','lk'),('lk','la'),('la','lt'),('hip','rp'),('rp','rk'),('rk','ra'),('ra','rt')]
BJ=dict(hip=(0,0,.96),sp=(0,0,1.14),ch=(0,0,1.36),nk=(0,0,1.5),hd=(0,.02,1.6),top=(0,.02,1.72),ls=(-.17,0,1.42),le=(-.24,-.01,1.14),lh=(-.25,.05,.89),lf=(-.25,.07,.8),rs=(.17,0,1.42),re=(.24,-.01,1.14),rh=(.25,.05,.89),rf=(.25,.07,.8),lp=(-.09,0,.9),lk=(-.1,.02,.5),la=(-.1,-.02,.09),lt=(-.11,.13,.04),rp=(.09,0,.9),rk=(.1,.02,.5),ra=(.1,-.02,.09),rt=(.11,.13,.04))
BR=dict(hip=(.14,.1),sp=(.13,.09),ch=(.17,.11),nk=.055,hd=(.08,.095),top=(.06,.07),ls=.07,le=.048,lh=.036,lf=.025,rs=.07,re=.048,rh=.036,rf=.025,lp=.09,lk=.06,la=.045,lt=.04,rp=.09,rk=.06,ra=.045,rt=.04)
def body(s, mat, loc=(0,0,0), rot=0, k=1, R=None, **mv):
    J=dict(BJ); J.update(mv); r=dict(BR); r.update(R or {}); return skin(s,J,BE,r,mat,loc,rot,k)
def _clouds(s, color, amt=.6, f=3, aspect=3, lo=.5, hi=.75, seed=3, y0=0, y1=.6, shade=None):
    n=fbm(s.h,s.w,f,7,seed,aspect); m=np.clip((n-lo)/(hi-lo),0,1)**1.3*amt; fade=np.clip((s.Y-y0)/.08+1,0,1)*np.clip((y1-s.Y)/.18,0,1); m=(m*fade)[...,None]; c=np.array(rgb(color))
    if shade: d=max(1,int(14*s.k)); up=np.concatenate([np.repeat(n[:1],d,0),n[:-d]],0); q=np.clip((n-up)*6+.5,0,1)[...,None]; c=c*q+np.array(rgb(shade))*(1-q)
    s.bg=s.bg*(1-m)+c*m; return s
kit.Img.clouds=_clouds
def sea(im, y0, y1, hi, lo, n=7, seed=1, amp=.035, near=0, k=1.):
    """一層一層的雲海。hi 是受光面、lo 是背光面；near 之後的東西才會被遮住"""
    h,w=im.h,im.w; xs=np.linspace(0,1,w); R=np.random.default_rng(seed); H=np.array(rgb(hi)); D=np.array(rgb(lo))
    for q in range(n):
        t=q/(n-1); y=y0+(y1-y0)*t**1.25; fr=5-3.2*t; a=amp*(.35+1.1*t); tex=fbm(h,w,fr+2,6,seed*31+q,2.2-1.0*t); e=y-a*3*(tex-.5)-a*.9*np.abs(np.sin(xs*math.pi*fr*1.1+R.random()*6))[None]**.7; d=(im.Y-e); al=np.clip(d/(.010+.02*t),0,1)
        if near: al=al*np.clip((im.z-near)/(near*.25),0,1) if t<.75 else al*np.clip((im.z-near*.35)/2,0,1)
        sh=np.clip(1.05-d/(a*2.6+.02),0,1)**1.2*np.clip(.55+(tex-.42)*2.6,0,1.15); c=D+(H-D)*sh[...,None]; c=c*(1-.1*t); im.c=im.c*(1-(al*k)[...,None])+c*(al*k)[...,None]
    return im
