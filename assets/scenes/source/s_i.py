from s_h import *
kit.TILT.update(dragon=.04,titan=.04,marsbase=.14,meteor=.1,horde=.12,android=.1,hangar=.08,sunken=.08,lantern_lady=.1)
def spline(P,n):
    P=np.array(P,float); N=len(P); out=[]
    for q in np.linspace(0,N-1.0001,n): i=int(q); t=q-i; p0,p1,p2,p3=P[max(0,i-1)],P[i],P[min(N-1,i+1)],P[min(N-1,i+2)]; out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return np.array(out)
def sweep(s,C,rad,mat,n=20,flat=1.,scale=.0):
    V=[]; m=len(C); up=Vector((0,0,1))
    for j in range(m):
        d=Vector(C[min(m-1,j+1)]-C[max(0,j-1)]).normalized(); a=d.cross(up); a=a.normalized() if a.length>1e-4 else Vector((1,0,0)); b=a.cross(d).normalized()
        for i in range(n): t=6.2832*i/n; r=rad[j]*(1+scale*((i+j)%2)); V.append(tuple(Vector(C[j])+a*math.cos(t)*r+b*math.sin(t)*r*flat))
    return s.mesh(V,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(m-1) for i in range(n)],mat,smooth=True)
def dragon():
    """雲中的龍"""
    s=S('dragon',(0,-30,12),(0,10,19),52,61); s.world_grad('#1a2438','#4a6078',.7); R=s.rnd; bd=s.mat('#1e4a4c',.35,.35,scale=5,noise=.5,bump=.9,two='#3c7a6c'); fin=s.leafmat('#c89a50',.4); bn=s.mat('#c8b890',.5,scale=3); 
    C=spline([(-16,30,2),(-9,24,9),(3,20,10),(10,16,14.5),(5,13,19),(-5,12,18),(-9,10,22.5),(-3.5,7,27),(3.5,3,26.2),(5.4,-.5,23.6),(3.6,-3.2,22.6)],300); m=len(C); rad=np.array([1.5*min(1,.12+(i/m)*3.2)*(1-.28*max(0,i/m-.75)/.25) for i in range(m)]); sweep(s,C,rad,bd,24,1.06,.05)
    q=[]
    for j in range(6,m-8,3): p=Vector(C[j]); d=Vector(C[j+1]-C[j-1]).normalized(); a=d.cross(Vector((0,0,1))).normalized(); u=a.cross(d).normalized(); r=rad[j]; q.append([tuple(p+u*r*.9-d*.22),tuple(p+u*r*.9+d*.34),tuple(p+u*r*(1.75+.2*math.sin(j))-d*.35),tuple(p+u*r*1.72-d*.45)])
    s.quads(q,fin); hd=Vector(C[-1]); d=Vector((-.62,-.72,-.28)).normalized(); sd=d.cross(Vector((0,0,1))).normalized(); up=sd.cross(d).normalized(); H=lambda f,a,u: tuple(hd+d*f+sd*a+up*u)
    hm=bd; prof=[(-.8,0,.05,1.1,1.05),(.0,0,.15,1.2,1.1),(.8,0,.2,1.05,.9),(1.6,0,.1,.72,.58),(2.5,0,.05,.6,.45),(3.1,0,.1,.62,.42),(3.5,0,.05,.3,.22)]; V=[]; n=20
    for f,a,u,w,hh in prof: V+=[H(f,a+math.cos(6.2832*i/n)*w,u+math.sin(6.2832*i/n)*hh) for i in range(n)]
    s.mesh(V,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(prof)-1) for i in range(n)]+[tuple(range((len(prof)-1)*n,len(prof)*n))],hm,smooth=True)
    s.tubes([(H(.2,0,-.8),H(1.4,0,-1.15),.6,.42),(H(1.4,0,-1.15),H(2.6,0,-1.05),.42,.2)],hm,12); s.tubes([(H(f,k*.42,-.3),H(f+.05,k*.42,-.72),.07,.01) for f in (1.7,2.1,2.5,2.9) for k in (-1,1)],bn,6)
    for k in (-1,1):
        P=spline([H(.1,k*.6,.9),H(-.9,k*1.0,1.9),H(-2.2,k*1.3,2.5),H(-3.3,k*1.9,3.4)],14); s.tubes([(tuple(a),tuple(b),.2*(1-i/14)+.03,.2*(1-(i+1)/14)+.03) for i,(a,b) in enumerate(zip(P,P[1:]))],bn,8); P2=spline([H(-1.5,k*1.1,2.2),H(-1.7,k*1.9,2.9),H(-2.2,k*2.4,3.7)],8); s.tubes([(tuple(a),tuple(b),.11*(1-i/8)+.02,.11*(1-(i+1)/8)+.02) for i,(a,b) in enumerate(zip(P2,P2[1:]))],bn,6)
        W=spline([H(3.1,k*.5,.1),H(4.2,k*1.6,.5),H(4.0,k*3.0,-.4),H(2.8,k*3.9,-1.6),H(2.4,k*4.9,-1.2)],30); s.tubes([(tuple(a),tuple(b),.09*(1-i/30)+.015,.09*(1-(i+1)/30)+.015) for i,(a,b) in enumerate(zip(W,W[1:]))],fin,6); e=Vector(H(1.05,k*.86,.62)); s.ball(tuple(e),.2,s.glow('#ffd050',26),sub=2); s.point(tuple(e+d*.4+sd*k*.4),'#ffc040',60,.1); s.live(tuple(e),1.1,'#ffc850','breathe',.5,True)
        for i in range(16): a0=R.uniform(-.2,1); P=spline([H(-.3,k*1.0,.3*a0),H(-1.6,k*(1.6+.5*a0),.2+1.2*a0),H(-3.0-R.random(),k*(1.9+.7*a0),.0+1.9*a0)],7); s.tubes([(tuple(a),tuple(b),.14*(1-j/7)+.01,.14*(1-(j+1)/7)+.01) for j,(a,b) in enumerate(zip(P,P[1:]))],fin,5)
    for idx,k in ((212,-1),(240,1),(112,1),(90,-1)):
        p=Vector(C[idx]); d2=Vector(C[idx+1]-C[idx-1]).normalized(); a=d2.cross(Vector((0,0,1))).normalized()*k; e1=p+a*1.9-Vector((0,0,.9))+d2*.3; e2=e1+d2*1.3-Vector((0,0,1.1))+a*.3; s.tubes([(tuple(p),tuple(e1),.7,.36),(tuple(e1),tuple(e2),.36,.2)],bd,10); [s.tubes([(tuple(e2),tuple(e2+d2*.6+a*q*.45-Vector((0,0,.15))),.13,.09),(tuple(e2+d2*.6+a*q*.45-Vector((0,0,.15))),tuple(e2+d2*.95+a*q*.6-Vector((0,0,.55))),.09,.01)],bn,6) for q in (-1,0,1)]
    rk=s.mat('#2a343c',.95,scale=.3,noise=.4,bump=1); s.grid(-90,90,60,160,140,80,lambda X,Y:-26+np.clip(s.noise2(X,Y,.03,6,7,True),0,1)**2.0*52,rk); s.sun((.5,.55,-.62),'#cfe4ff',3.0,.05); s.sun((-.6,-.6,-.2),'#7aa8d8',1.4,.1); s.area((4,-16,30),(2,0,23),8,'#ffe0b0',2600); im=s.render(4); L=s.project()
    im.sky([(0,'#101a2e'),(.25,'#2c425e'),(.5,'#7090a8'),(.8,'#a8b8c0')]).disc(.68,.13,.12,'#fff4dc',1.5,.3,.5,1.5,.5).clouds('#90a8c0',.9,2.2,2.2,.42,.74,33,0,1,'#26364c').merge().fog('#7c96ac',95,mx=.9,tex=.4,start=34); sea(im,.5,1.04,'#c8d4dc','#5a7088',8,9,.05,30,.96); im.mist(.3,.05,'#a8bccc',.7,2.6,31,4,38).bloom(.28,thr=1).halo(L,.12).grade(.95,1.12,.95,vig=.38,bottom=.35).save('dragon',L)
def titan():
    """霧裡的巨大怪物"""
    s=S('titan',(0,-16,2.2),(0,30,12),58,67); s.world_grad('#2a3238','#5a646a',.8); R=s.rnd; gr=s.mat('#20241f',.95,scale=1,noise=.5,bump=1); s.grid(-70,70,-17,140,150,150,lambda X,Y:s.noise2(X,Y,.12,5,2)*1.6-.9,gr); sk_=s.mat('#1c2022',.8,scale=.35,noise=.5,bump=1.2)
    J=dict(hip=(0,0,13),sp=(.3,-.6,16.5),ch=(.6,-2.2,21),nk=(.5,-4.6,23.2),hd=(.3,-6.6,23.4),top=(.2,-8.2,22.4),ls=(-4.6,-1.8,21.4),le=(-7.6,-1.2,14.2),lh=(-7.2,-3.4,6.6),lf=(-7.6,-4.6,3.2),rs=(5.6,-1.8,21),re=(8.6,-2.4,14.4),rh=(8.6,-5.2,7.6),rf=(8.2,-6.4,4.4),lp=(-2,0,12),lk=(-3.4,-1.6,6.6),la=(-3.2,.6,1.2),lt=(-3.4,-2,.3),rp=(2,0,12),rk=(3.6,-1,6.4),ra=(3.8,1,1.2),rt=(4,-1.6,.3))
    Rr=dict(hip=(2.1,1.8),sp=(2.3,2.0),ch=(3.5,2.6),nk=1.5,hd=(1.35,1.5),top=(.8,.7),ls=1.7,le=1.05,lh=.9,lf=.5,rs=1.7,re=1.05,rh=.9,rf=.5,lp=1.7,lk=1.2,la=.9,lt=.8,rp=1.7,rk=1.2,ra=.9,rt=.8); o=skin(s,J,BE,Rr,sk_,(2,44,-1),0,1.12,3)
    tx=bpy.data.textures.new('n','CLOUDS'); tx.noise_scale=1.3; tx.noise_depth=5; md=o.modifiers.new('d','DISPLACE'); md.texture=tx; md.strength=1.1; md.mid_level=.5; G=lambda p:(2+p[0]*1.12,44+p[1]*1.12,-1+p[2]*1.12)
    sp=[]
    for i in range(13): t=i/12; b=Vector((.4+R.uniform(-.5,.5),2.0-3.6*t,17+6.6*t)); L0=R.uniform(1.6,3.6); e=b+Vector((R.uniform(-.8,.8),1.6,L0)); sp.append((G(b),G(e),.5,.03))
    for k in (-1,1):
        P=spline([(k*1.0,-6.4,24.3),(k*2.4,-6.0,25.6),(k*3.3,-7.4,27.2),(k*2.9,-9.2,28.6)],12); sp+=[(G(a),G(b),.62*(1-i/12)+.05,.62*(1-(i+1)/12)+.05) for i,(a,b) in enumerate(zip(P,P[1:]))]; e=G((k*.72+.25,-8.15,23.4)); s.ball(e,.36,s.glow('#ff5a30',34),(1.3,1,.6),2); s.point((e[0],e[1]-1,e[2]),'#ff5030',500,.3); s.live(e,2.8,'#ff5a38','breathe',.6,True)
        for hnd in ((-7.6,-4.6,3.2),(8.2,-6.4,4.4)): sp+=[(G(hnd),G((hnd[0]+k*.9+q*.3,hnd[1]-1.3,hnd[2]-2.4)),.36,.03) for q in (-.6,.6)]
    s.tubes(sp,sk_,8); bk=s.mat('#14130f',.95); lf=s.leafmat('#1c2a24',.2); G0=[grp(s,lambda i=i:s.conifer((0,0,0),10,bk,lf,i,.8,.17)) for i in range(4)]
    for i in range(120):
        y=R.uniform(-4,80); x=R.choice((-1,1))*(4.2+max(0,y)*.06+abs(R.gauss(0,1))*(6+y*.28)); stamp(s,G0[i%4],(x,y,-.6),R.uniform(0,6),R.uniform(.6,1.15))
    s.area((0,90,40),(0,20,10),60,'#c0d0d8',60000); s.sun((.1,-1,-.35),'#c8d8e0',.9,.3); im=s.render(4); L=s.project(); im.sky([(0,'#2a343a'),(.35,'#6c7a80'),(.6,'#98a4a6')]).clouds('#a0acb0',.6,2.4,2.4,.45,.8,13,0,.8,'#4a565c').merge().fog('#8a989c',46,mx=.93,tex=.55,start=8).mist(.52,.07,'#aab6b8',.9,3,5,5,22).mist(.3,.06,'#9aa8ac',.7,2.4,15,4,40).bloom(.4,thr=1.2,tint='#ffc0a8').halo(L,.22).grade(.9,1.16,.85,vig=.42,bottom=.35).save('titan',L)
def marsbase():
    """異星上的殖民基地"""
    s=S('marsbase',(0,-22,5.2),(0,20,7.0),54,71); s.world_grad('#7a4a38','#e0a078',.7); R=s.rnd; gr=s.mat('#8a4a30',.95,scale=.6,noise=.35,bump=.8,two='#a8643e'); f=lambda X,Y:s.noise2(X,Y,.06,6,2)*3.0-1.9+np.clip(np.hypot(X,Y-18)-26,0,99)*.05; s.grid(-130,130,-24,230,220,260,f,gr); h=lambda x,y:float(f(np.array([[x]]),np.array([[y]]))[0,0]); s.grid(-240,240,170,330,140,80,lambda X,Y:s.noise2(X,Y,.012,6,5,True)**2*95-22,gr); s.rocks([(R.uniform(-40,40),R.uniform(-18,70),-.7) for _ in range(150)],gr,.15,1.3)
    wh=s.mat('#d8d4cc',.45,.1,scale=2,noise=.12,bump=.1); dk=s.mat('#34363a',.5,.5); gl=s.glow('#ffd8a0',2.4); bl=s.glow('#8ad8ff',3)
    def dome(x,y,r,g=True):
        z=h(x,y)-.3; s.cyl((x,y,z),(x,y,z+r*.28),r*1.04,wh,n=48); V=[(r*math.cos(a),r*math.sin(a)*.82) for a in np.linspace(0,math.pi/2,10)]; s.lathe(V,wh if not g else s.mat('#5a7888',.12,.3,noise=.1,bump=0),(x,y,z+r*.28),48); rib=[]
        for k in range(14): a=6.2832*k/14; pts=[(x+math.cos(a)*q[0]*1.012,y+math.sin(a)*q[0]*1.012,z+r*.28+q[1]*1.012) for q in V]; rib+=[(p,q,.05*r**.5,.05*r**.5) for p,q in zip(pts,pts[1:])]
        s.tubes(rib,wh,5); s.quads([[(x+math.cos(a)*r*1.05,y+math.sin(a)*r*1.05,z+r*.1),(x+math.cos(b)*r*1.05,y+math.sin(b)*r*1.05,z+r*.1),(x+math.cos(b)*r*1.05,y+math.sin(b)*r*1.05,z+r*.2),(x+math.cos(a)*r*1.05,y+math.sin(a)*r*1.05,z+r*.2)] for a,b in [(6.2832*i/24,6.2832*(i+.6)/24) for i in range(24)]],gl); g and s.point((x,y,z+r*.6),'#ffd8a0',90*r,.4)
    for x,y,r,g in ((-1,24,8,True),(-14,18,4.6,False),(12,15,5,True),(18,34,6.5,False),(-19,40,7,True),(5,46,5,False),(-6,8,2.4,False)): dome(x,y,r,g)
    for a,b in (((-1,24),(-14,18)),((-1,24),(12,15)),((12,15),(18,34)),((-1,24),(-19,40)),((-14,18),(-6,8))): s.cyl((a[0],a[1],h(*a)+1.0),(b[0],b[1],h(*b)+1.0),.85,wh,n=18)
    for x,y,H in ((7.5,26,17),(-9,33,13)): z=h(x,y); s.tubes([((x+p*.9,y+q*.9,z),(x+p*.15,y+q*.15,z+H),.09,.06) for p in (-1,1) for q in (-1,1)]+[((x+p*.9*(1-k/12*.83),y-.9*(1-k/12*.83),z+H*k/12),(x-p*.9*(1-(k+1)/12*.83),y-.9*(1-(k+1)/12*.83),z+H*(k+1)/12),.04,.04) for k in range(11) for p in (-1,1)],dk,5); s.ball((x,y,z+H+.2),.2,s.glow('#ff4838',20),sub=2); s.live((x,y,z+H+.2),1.8,'#ff5040','faulty',.6)
    x,y=-8.5,27; z=h(x,y); s.lathe([(0,0),(1.6,.5),(2.6,1.4),(2.5,1.45),(1.5,.6),(0,.15)],wh,(13.5,24,h(13.5,24)+6.0),28).rotation_euler=(-.7,.3,0); s.cyl((13.5,24,h(13.5,24)-.3),(13.5,24,h(13.5,24)+6.1),.3,dk)
    for i in range(6):
        x=-9+i*3.1; y=9+abs(i-2.5)*.8; z=h(x,y); s.quad([(x-1.3,y-.5,z+.55),(x+1.3,y-.5,z+.55),(x+1.3,y+.7,z+1.45),(x-1.3,y+.7,z+1.45)],s.mat('#23406e',.15,.6,noise=.1,bump=0)); s.boxes([((x-1.3+2.6*q/4,y+.1,z+1.01),(.04,.04,.04)) for q in range(5)],wh); s.cyl((x,y+.1,z-.3),(x,y+.1,z+.95),.06,dk)
    s.sun((.75,.1,-.36),'#ffd8b0',3.6,.03); im=s.render(4); L=s.project(); im.sky([(0,'#5a3a34'),(.3,'#b87858'),(.5,'#eab088')]).stars(300,.25,.6).disc(.27,.17,.085,'#d8b8a8',.5,.1,.06,1.3,.6).disc(.8,.11,.022,'#f0dcd0',.9,.05,.1,1.2,.4).clouds('#f0c0a0',.35,2.4,5,.5,.8,8,.1,.55).merge().fog('#dc9c74',190,mx=.93,tex=.3,start=12).mist(.48,.035,'#f0b890',.6,3,5,7,40).bloom(.3,thr=1).halo(L,.1).grade(.92,1.12,.95,vig=.32,bottom=.3).save('marsbase',L)
def meteor():
    """隕石落向城市"""
    s=S('meteor',(0,-60,46),(0,60,38),50,73); s.world_grad('#2a1c28','#8a4a38',.6); R=s.rnd; s.plane((0,300,0),900,800,s.mat('#1c1a1e',.6,scale=.2,puddle=.4)); pn=[s.glow(c,k) for c,k in (('#ffc888',1.1),('#ffe0b0',.8),('#a8c0e0',.6))]; cm=[s.mat(c,.7,scale=.3,noise=.3) for c in ('#23242c','#2c2a30','#1e2028')]
    for i in range(330):
        y=R.uniform(5,420); x=R.uniform(-30-y*.5,30+y*.5); 
        if abs(x-y*.06)<5: continue
        H=R.uniform(7,24)*(1+1.1*(R.random()<.22)); facade(s,(x,y,0),(R.uniform(8,15),R.uniform(8,15),H),R.choice(cm),pn,1.5,2.6,.5,.45,.17 if y<230 else -1,'yX' if x<0 else 'yx')
    M=[((.60,.235),(.97,-.04),.030,1.0),((.24,.16),(.43,-.02),.014,.8),((.82,.33),(.985,.205),.011,.7),((.40,.355),(.53,.255),.008,.6),((.12,.31),(.26,.2),.007,.5),((.70,.08),(.80,0),.006,.5)]
    s.sun((-.5,-.6,-.6),'#ff9860',2.2,.1); s.area((18,60,60),(0,30,0),30,'#ff8848',60000); s.point((-50,190,14),'#ff7830',200000,4); s.area((0,-60,90),(0,60,0),60,'#a87888',60000); im=s.render(4); L=s.project(); im.sky([(0,'#1c1426'),(.25,'#5a2c34'),(.42,'#b85c3c'),(.56,'#f0a060')]).clouds('#e07848',.8,2.3,2.4,.44,.76,19,0,.6,'#3a2230').merge().fog('#b86844',330,mx=.94,tex=.3,start=60)
    for (x,y),(x2,y2),w,k in M:
        y+=kit.T; y2+=kit.T; X=im.X; Y=im.Y*16/9; ax,ay,bx,by=x,y*16/9,x2,y2*16/9; d=np.array([bx-ax,by-ay]); ln=np.hypot(*d); d=d/ln; u=(X-ax)*d[0]+(Y-ay)*d[1]; v=np.abs(-(X-ax)*d[1]+(Y-ay)*d[0]); t=np.clip(u/ln,0,1); wob=fbm(im.h,im.w,9,5,int(x*100),1.8); wd=w*(1+1.6*t)*(0.7+.9*wob); tr=np.exp(-(v/wd)**2)*(1-t)**1.3*(u>-w*.4); sm=np.exp(-(v/(wd*2.1))**2)*np.clip(t*2,0,1)*(1-t)**.6*(u>0)*.75*(.4+wob)
        im.c=im.c*(1-sm[...,None]*.8)+np.array(rgb('#4a2c2a'))*sm[...,None]*.8; im.c+=tr[...,None]*(np.array(rgb('#ff7020'))*3.2*k+np.exp(-(v/(wd*.45))**2)[...,None]*np.array(rgb('#ffd890'))*4*k); q=np.hypot(X-ax,Y-ay); im.c+=(np.exp(-(q/(w*.62))**2)*9*k)[...,None]*np.array(rgb('#fff0c8'))+(np.exp(-q/(w*3.6))*1.1*k)[...,None]*np.array(rgb('#ff8838'))
    im.c+=(np.exp(-((im.X-.22)/.2)**2-((im.Y-kit.T-.40)/.035)**2)*1.2)[...,None]*np.array(rgb('#ff8030')); L=[[60,23.5,16,'#ff9040','flame',.5],[24,16,8,'#ff9040','flame',.4]]; im.bloom(.35,thr=1.1,tint='#ffd0a0').grade(.95,1.12,1.0,vig=.35,bottom=.35).save('meteor',L)
if __name__=='__main__':
    for n in sys.argv[1:]: t=time.time(); globals()[n](); print(n,round(time.time()-t,1),'s',flush=True)
