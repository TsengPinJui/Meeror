from s_g import *
kit.TILT.update(swordfly=.06,pair=.17,army=.12,court=.08,emperor=.1,duel=.15,lantern_lady=.1,ferryman=.1)
def peaks_(s,y0,mat,seed,k=1,x=90,base=-30,f=.03): s.grid(-x,x,y0,y0+70,150,90,lambda A,B:base+s.noise2(A,B,f,6,seed,True)**2.6*95*k*np.exp(-((B-y0-35)/26)**2),mat)
def pillar(s,x,y,zt,r,mat,seed,pine=True):
    n=40; m=26; V=[]; H=46
    for j in range(m+1):
        t=j/m; 
        for i in range(n): a=6.2832*i/n; q=Vector((math.cos(a)*1.6+seed,math.sin(a)*1.6,t*5)); rr=r*(.35+.65*min(1,(t+.02)*5)**.5)*(1+t*.5)*(1+.45*mnoise.noise(q)+.22*mnoise.noise(q*2.7)+.1*mnoise.noise(q*6)); V.append((x+math.cos(a)*rr,y+math.sin(a)*rr,zt-H*t+mnoise.noise(q*3)*r*.3))
    s.mesh(V,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(m) for i in range(n)]+[tuple(range(n-1,-1,-1))],mat)
    if pine:
        for k in range(3+int(r*.6)): a=s.rnd.uniform(0,6.28); q=s.rnd.uniform(0,.5)*r; s.pine((x+math.cos(a)*q,y+math.sin(a)*q,zt-.4),s.rnd.uniform(2,3.6)*(r/5)**.5,s.mat('#2a2018',.9),s.leafmat('#2c4a34',.35),(s.rnd.uniform(-.3,.3),0),7,int(seed*10+k))
def swordfly():
    """仙人御劍，飛過雲海"""
    s=S('swordfly',(0,-9,14.2),(.3,6,14.5),48,41); s.world_grad('#7aa8e0','#ffd8c0',1); rk=s.mat('#5c6268',.9,scale=.3,noise=.45,bump=1,two='#7c7a70')
    for x,y,z,r,sd in ((-15,34,17,4.4,1),(13,46,22,5.5,2),(-5,74,24,6.5,3),(28,86,31,8,4),(-34,96,34,9,5),(7,120,28,8,6),(-16,150,40,12,7),(38,160,44,13,8)): pillar(s,x,y,z,r,rk,sd)
    fx,fy,fz=.35,0,13.3; robe(s,(fx+.3,fy-.1,fz),-.45,1.75,'#e6ebf2',-.5,'long','down',3,'#9ab8d8','#b8d0e8',sash='#7aa0c8',lean=.35)
    st=s.mat('#dfe9f2',.12,1,noise=0,bump=0,emit=.0); d=Vector((math.sin(.45)*1,math.cos(.45)*1,.06)).normalized(); p=Vector((fx,fy,fz-.03)); w=Vector((d.y,-d.x,0))*.1; a,b=p-d*.75,p+d*1.35
    s.mesh([a-w,a+w,b-w*.8,b+w*.8,b+d*.35,a+Vector((0,0,.03)),b+Vector((0,0,.03))],[(0,1,3,2),(2,3,4),(0,2,6,5),(1,5,6,3),(2,4,6),(3,6,4)],st); s.tubes([(a-d*.34,a,.03,.035)],s.mat('#3a2a50',.5),10); s.tubes([(a-w*1.9,a+w*1.9,.03,.03)],s.mat('#c8a050',.3,.9,noise=0,bump=0),8); s.quads([[tuple(p-w*1.3-d*.7-Vector((0,0,.02))),tuple(p+w*1.3-d*.7-Vector((0,0,.02))),tuple(p+w*.15-d*6-Vector((0,0,.3))),tuple(p-w*.15-d*6-Vector((0,0,.3)))]],s.glow('#a8dcff',.9)); s.point(tuple(p-Vector((0,.2,.35))),'#90d0ff',60,.2)
    s.sun((.55,.35,-.55),'#ffe4c0',3.6,.04); s.area((-4,-8,18),(0,0,14),6,'#c8dcff',420); im=s.render(4); L=s.project(); im.sky([(0,'#3c78c8'),(.3,'#90bce8'),(.5,'#ffe0d0'),(.68,'#fff0e4')]).disc(.2,.2,.035,'#fff4e0',2.5,.4,.45).clouds('#ffffff',.6,2.2,2.8,.5,.8,15,0,.6,'#c0d0e8').merge().fog('#e6e0ea',110,mx=.9,tex=.3,color2='#a8c4ec',start=14); sea(im,.5,1.02,'#fffaf4','#9db4d8',9,4,.04,12); im.bloom(.22,thr=1).grade(.92,1.08,1.05,vig=.22,bottom=.18).save('swordfly',L)
def pair():
    """月下並肩的兩個古裝背影"""
    s=S('pair',(0,-6.4,1.75),(0,4,2.3),46,43); s.world_grad('#1a2850','#5a6a9a',.7); R=s.rnd; rk=s.mat('#3c4048',.9,scale=.8,noise=.45,bump=1); f=lambda X,Y:.25*s.noise2(X,Y,.5,5,3)-np.clip(Y-2.6+.6*np.sin(X*.9),0,99)*2.2-np.clip(abs(X)-5,0,9)*.2; s.grid(-14,14,-9,10,160,120,f,rk); s.grass([(R.gauss(0,4.5),R.uniform(-6,2.3),.12) for _ in range(6000)],.26,s.leafmat('#3c5a50',.5),.008)
    robe(s,(-.5,1.3,.1),.0,1.78,'#1e2a48',.16,'long','down',5,None,'#8a98b8',sash='#0e1220'); robe(s,(.32,1.35,.1),.06,1.63,'#c8b8c8',.22,'long','down',9,'#a04858','#e8dce4',sash='#9a4050',width=.9)
    bk=s.mat('#1e1814',.9); tips=s.tree((3.6,2.6,-.4),6.2,bk,s.leafmat('#e8a8c0',.55),4,.6,.17,.07,22,(-.3,.1),.02,.3,False,4); s.cards([(R.uniform(-4,4),R.uniform(-3,6),R.uniform(.2,5.5)) for _ in range(160)],.05,s.leafmat('#f0b8cc',.5))
    for x,y,z,r,sd in ((-16,60,1,6,1),(17,78,7,7,2),(-7,110,3,8,3),(32,120,14,11,5),(-38,130,18,13,7)): pillar(s,x,y,z,r,s.mat('#38404e',.95,scale=.3),sd,False)
    s.sun((-.1,-1,-.35),'#a8c0ff',2.4,.04); s.area((-3,-6,4),(0,1,1),4,'#a0b0e0',170); im=s.render(4); L=s.project(); im.sky([(0,'#0a1230'),(.3,'#1e3064'),(.55,'#5a70a8')]).stars(900,.5,.9).disc(.38,.27,.2,'#f4f0e0',1.15,.3,.35,1.5,.55).clouds('#8a98c8',.5,2.2,4,.5,.8,24,.1,.6,'#3a4a80').merge().fog('#6a80b8',60,mx=.94,start=8).mist(.52,.05,'#90a4d8',.8,3,5,6,16).bloom(.3,thr=.9).grade(1.05,1.08,1.0,vig=.35,bottom=.3).save('pair',L)
def soldier(s,hue='#5a2420',sp=True):
    robe(s,(0,0,0),0,1.72,hue,0,None,'down',2,None,None,hat='helm',sash='#1a1512',width=1.05); st=s.mat('#3c3e42',.4,.8,scale=9,noise=.3,bump=.3); s.lathe([(.225,1.02),(.235,1.2),(.235,1.34),(.2,1.43),(.1,1.47)],st,(0,0,0),24,scale=(1,.76,1)); s.tubes([((.33,.12,0),(.33,.12,2.5),.016,.014)],s.mat('#2c1e14',.8),6) if sp else None; sp and s.tubes([((.33,.12,2.5),(.33,.12,2.6),.014,.04),((.33,.12,2.6),(.33,.12,2.85),.04,.002)],s.mat('#a8b0b8',.25,1,noise=0,bump=0),4)
def army():
    """大軍列陣，面向遠處的城關"""
    s=S('army',(0,-13,4.6),(0,22,4.6),52,47); s.world_grad('#6a7088','#e8a870',.8); R=s.rnd; gr=s.mat('#5e4c3a',.95,scale=1.2,noise=.45,bump=.8); s.grid(-90,90,-14,200,140,200,lambda X,Y:s.noise2(X,Y,.15,5,2)*.35-.1,gr); G=[grp(s,lambda:soldier(s,c)) for c in ('#5a2420','#3c2a24')]
    for j in range(26):
        for i in range(-13,14):
            if abs(i)<1: continue
            stamp(s,G[(i+j)%5==0],(i*1.05+R.gauss(0,.05),-3+j*1.7+R.gauss(0,.08),0),R.gauss(0,.06),R.uniform(.96,1.05),(R.gauss(0,.02),R.gauss(0,.02)))
    rd=s.leafmat('#a02a1c',.4); dk=s.leafmat('#2a2430',.35)
    for j in range(8):
        for sd in (-1,1): x=sd*(1.0+ (j%2)*3.6); y=-.5+j*4.6; spear(s,(x,y,0),6.2,(.02,0),None,None,(rd if (j+sd)%3 else dk,1.5,2.5),R)
    st=s.mat('#6c6258',.9,scale=.5,noise=.35,bump=.6); tl=s.mat('#2e3238',.5,scale=4); wd=s.mat('#5a2a20',.7); s.box((0,78,5),(130,6,10),st); s.boxes([((x,75.2,10.6),(1.3,.8,1.3)) for x in np.arange(-64,65,2.4)],st); s.box((0,76,6.5),(20,9,13),st); s.box((0,71.3,3.2),(6,.5,6.4),s.mat('#1a120e',.8)); s.box((0,76,15.2),(14,6,4.4),wd); roof(s,(0,76,17.4),18,10,3,tl,1.3); s.box((0,76,21),(9.5,4,2.6),wd); roof(s,(0,76,22.2),13,7.5,3.2,tl,1.2)
    for x in (-34,34): s.box((x,76,6.5),(11,9,13),st); s.box((x,76,14.6),(8,5,3.4),wd); roof(s,(x,76,16.2),11,8,2.8,tl,1.)
    s.sun((.5,-.8,-.32),'#ffc080',3.4,.04); s.area((0,-14,12),(0,5,0),12,'#a8b0d0',2600); im=s.render(4); L=s.project(); im.sky([(0,'#4a5878'),(.3,'#a88a88'),(.48,'#f0b078'),(.6,'#ffd0a0')]).clouds('#5a5468',.7,2.2,3,.46,.76,18,0,.5,'#d09878').merge().fog('#d8a078',150,mx=.85,tex=.3,start=12).mist(.5,.04,'#ecb890',.6,3,5,6,45).bloom(.25,thr=1).grade(.98,1.1,.95,vig=.35,bottom=.3).save('army',L)
def court():
    """朝堂：百官分列兩旁"""
    s=S('court',(0,-10,3.0),(0,12,3.1),54,51); s.world_grad('#1c1512','#2a1e16',.35); R=s.rnd; fl=s.mat('#4a3a30',.18,scale=.6,noise=.3,bump=.08); s.plane((0,14,0),24,60,fl); s.boxes([((x,14,.004),(.02,60,.004)) for x in np.arange(-11,12,1.1)]+[((0,y,.004),(24,.02,.004)) for y in np.arange(-12,40,1.1)],s.mat('#241a14',.6)); s.box((0,12,.01),(2.5,48,.02),s.mat('#7a1a18',.9,scale=10,noise=.2,bump=.2)); s.boxes([((q*1.18,12,.016),(.07,48,.02)) for q in (-1,1)],s.mat('#c09040',.4,.7))
    col=s.mat('#8a2018',.35,scale=2,noise=.15,bump=.05); gd=s.mat('#c89a48',.3,.9,scale=6,noise=.2,bump=.1); bm=s.mat('#1e4a4a',.6,scale=5,noise=.4,two='#2a3a70')
    for i in range(6):
        y=-5+i*6.2
        for sd in (-1,1): s.cyl((sd*5.6,y,.3),(sd*5.6,y,9),.42,col,n=28); s.cyl((sd*5.6,y,0),(sd*5.6,y,.35),.62,s.mat('#8a8478',.7),.5,28); s.cyl((sd*5.6,y,7.6),(sd*5.6,y,7.9),.45,gd,n=28)
        s.boxes([((0,y,8.7),(12,.5,.8)),((0,y,7.9),(12,.3,.35))],bm); s.boxes([((0,y-.27,8.35),(12,.04,.06)),((0,y-.27,9.05),(12,.04,.06))],gd)
    s.box((0,14,9.4),(13,52,.2),s.mat('#2a1a14',.8)); wl=s.mat('#4a1814',.7,scale=2); s.box((-9.2,14,5),(.3,60,10),wl); s.box((9.2,14,5),(.3,60,10),wl); s.box((0,35.6,5),(20,.3,11),wl); s.box((-7.6,14,9.2),(3.6,60,.3),s.mat('#2a1a14',.8)); s.box((7.6,14,9.2),(3.6,60,.3),s.mat('#2a1a14',.8))
    for sd in (-1,1):
        for y in np.arange(-6,28,3.1): s.quad([(sd*9,y-1.1,1.2),(sd*9,y+1.1,1.2),(sd*9,y+1.1,6.6),(sd*9,y-1.1,6.6)],s.glow('#ffd9a0',1.5)); s.boxes([((sd*8.95,y-1.1+2.2*q/6,3.9),(.06,.05,5.4)) for q in range(7)]+[((sd*8.95,y,1.2+5.4*q/10),(.06,2.2,.05)) for q in range(11)],s.mat('#2a100c',.7))
    for k in range(5): s.box((0,29.5+k*.45,.14+k*.28),(8-k*.4,5,.28),s.mat('#8a7f70',.5,scale=2)); 
    yb=32.; s.box((0,yb+2.6,4.6),(7.6,.3,6.4),gd); s.box((0,yb+2.4,4.6),(6.8,.2,5.6),s.mat('#6a1a14',.5,scale=1.5,noise=.5,two='#a87830')); s.box((0,yb+.6,2.2),(2.6,1.2,.7),gd,bevel=.08); s.box((0,yb+1.3,3.3),(2.8,.25,2.0),gd,bevel=.1); s.boxes([((q*1.3,yb+.6,2.7),(.2,1.2,.6)) for q in (-1,1)],gd); s.spot((0,24,8.6),(0,yb,2.6),'#ffd8a0',2600,48,.7,.4)
    for sd in (-1,1):
        for y in (27.6,): s.cyl((sd*3.1,y,0),(sd*3.1,y,1.5),.08,gd,.05,12); s.ball((sd*3.1,y,1.7),.16,s.glow('#ffc070',14),(1,1,1.3),2); s.point((sd*3.1,y,1.9),'#ffa050',160,.2); s.live((sd*3.1,y,1.7),1.5,'#ffa050','flame',.5)
    cols=('#1f2f5c','#5a1c24','#24463e'); 
    for j in range(11):
        for r in range(3):
            for sd in (-1,1): robe(s,(sd*(1.95+r*1.0+R.gauss(0,.04)),-2.6+j*2.3+R.gauss(0,.06),0),sd*.12,1.7*R.uniform(.96,1.04),cols[r],0,'short','fold',j*7+r,None,None,hat='official',lean=0)
    for y in (2,14,24): s.area((0,y,8.4),(0,y,0),5,'#ffc890',420)
    for sd in (-1,1): s.area((sd*8.7,10,4.5),(0,12,1),8,'#ffd8a8',700,5)
    im=s.render(5); L=s.project(); im.sky([(0,'#120c0a'),(1,'#1a120e')]).merge().fog('#a87848',75,mx=.6).beam((1.0,.18),(.3,.62),.06,.12,'#ffd8a0',.07).beam((1.0,.3),(.35,.7),.05,.11,'#ffd8a0',.06).bloom(.35,thr=1,tint='#ffe0b0').halo(L,.12).grade(1.02,1.08,.98,vig=.38,bottom=.3).save('court',L)
def emperor():
    """帝王背影，俯瞰宮城"""
    s=S('emperor',(.0,-7.2,6.3),(0,20,4.9),50,53); s.world_grad('#5a78a8','#ffc890',.9); R=s.rnd; st=s.mat('#a8a094',.7,scale=1.5,noise=.25,bump=.3); s.box((0,-4,3.9),(16,10,.4),st); s.boxes([((x,.7,4.62),(.16,.16,1.05)) for x in np.arange(-7.8,8,1.3)]+[((0,.7,5.05),(16,.13,.14)),((0,.7,4.35),(16,.1,.1))],st); s.boxes([((x+.65,.7,4.7),(1.0,.07,.55)) for x in np.arange(-7.8,7,1.3)],st); [s.ball((x,.7,5.22),.11,st,sub=2) for x in np.arange(-7.8,8,1.3)]
    robe(s,(.0,-.9,4.1),0,1.8,'#c08a28',.05,'short','back',4,'#701c18','#8a1e1a',1.08,'#701c18',hat='crown',bump=.35)
    gr=s.mat('#8a8478',.8,scale=.4,noise=.25,bump=.3); s.plane((0,70,0),180,170,gr); wd=s.mat('#8a2c20',.6,scale=2); tl=s.mat('#b07a28',.4,scale=3,noise=.25); tb=s.mat('#8a8c90',.7); dk=s.mat('#2a1410',.8); pg=s.glow('#ffc878',1.2)
    def hall(x,y,w,d,h,k=1,two=False):
        s.box((x,y,.6*k),(w*1.18,d*1.3,1.2*k),tb); s.box((x,y,1.2*k+h/2),(w*.9,d*.7,h),dk); s.boxes([((x-w*.45+w*.9*q/8,y-d*.42,1.2*k+h/2),(.35*k,.35*k,h)) for q in range(9)],wd); s.quads([[(x-w*.45+w*.9*(q+.2)/8,y-d*.36,1.5*k),(x-w*.45+w*.9*(q+.8)/8,y-d*.36,1.5*k),(x-w*.45+w*.9*(q+.8)/8,y-d*.36,1.2*k+h*.8),(x-w*.45+w*.9*(q+.2)/8,y-d*.36,1.2*k+h*.8)] for q in range(8)],pg); roof(s,(x,y,1.2*k+h),w*1.12,d*1.35,h*.75,tl,1.1*k)
        if two: s.box((x,y,1.2*k+h*1.75),(w*.66,d*.5,h*.7),wd); roof(s,(x,y,1.2*k+h*2.05),w*.88,d*.95,h*.85,tl,1.1*k)
    hall(0,62,22,10,4.4,1,True); hall(0,100,30,13,6,1.3,True); hall(0,150,36,15,7,1.5,True)
    for sd in (-1,1):
        for y in (24,40,58,78,100): hall(sd*25,y,15,8,3,.7)
        for y in (30,66,104): hall(sd*46,y,16,9,3.4,.8,True)
    s.box((0,26,.2),(7,34,.3),s.mat('#b8b0a0',.7))
    s.sun((-.75,.1,-.38),'#ffd0a0',3.4,.03); s.area((3,-8,9),(0,0,5),4,'#ffdcb8',260); im=s.render(4); L=s.project(); im.sky([(0,'#4a6ca8'),(.28,'#b0a0b0'),(.45,'#ffc088'),(.6,'#ffdca8')]).disc(.8,.27,.05,'#fff0c8',3,.35,.7).clouds('#ffd8b8',.7,2.4,3.2,.48,.78,20,0,.5,'#a08898').merge().fog('#f0bc98',230,mx=.85,tex=.2,start=30).mist(.44,.03,'#ffe0c0',.5,3,7,7,80).bloom(.25,thr=1).grade(.95,1.1,1.0,vig=.32,bottom=.25).save('emperor',L)
def duel():
    """雪地對決：兩個劍客"""
    s=S('duel',(0,-10,1.5),(0,6,2.9),48,57); s.world_grad('#8a98b0','#c8d0dc',.9); R=s.rnd; sn=s.mat('#dce4ee',.9,scale=1,noise=.08,bump=.4); f=lambda X,Y:s.noise2(X,Y,.18,4,3)*.5-.2; s.grid(-40,40,-11,80,140,200,f,sn); h=lambda x,y:float(f(np.array([[x]]),np.array([[y]]))[0,0])
    robe(s,(-1.3,.2,h(-1.3,.2)-.02),-1.35,1.78,'#15171d',.55,'long','point',2,None,None,hat=None,lean=.3); robe(s,(1.35,.5,h(1.35,.5)-.02),1.2,1.74,'#a83a30',-.5,'long','sword',8,None,'#e0d8d0',lean=.0,hat='straw')
    bm=s.mat('#26322c',.6,scale=3,stretch=(1,1,.3)); lf=s.leafmat('#3a5048',.4); segs=[]; C=[]
    for i in range(190):
        x=R.choice((-1,1))*(3.2+abs(R.gauss(0,5))); y=R.uniform(3,40); z=h(x,y); H=R.uniform(8,13); lx,ly=R.gauss(0,.06),R.gauss(0,.05); segs.append(((x,y,z),(x+lx*H,y+ly*H,z+H),.07,.03)); C+=[(x+lx*q+R.gauss(0,.5),y+R.gauss(0,.4),z+q+R.gauss(0,.2)) for q in np.random.default_rng(i).uniform(4,H,46)]
    s.tubes(segs,bm,7); s.cards(C,.16,lf,.16,-.3); s.cards([(R.uniform(-5,5),R.uniform(-8,18),R.uniform(0,8)) for _ in range(1500)],.018,s.glow('#eef4ff',1.1),1)
    s.sun((.2,-.9,-.5),'#f0f4ff',1.4,.3); im=s.render(4); L=s.project(); im.sky([(0,'#8c9cb4'),(.5,'#ccd6e2'),(1,'#dde4ec')]).merge().fog('#c8d4e2',26,mx=.95,tex=.25,start=12).mist(.52,.06,'#e4ecf4',.6).bloom(.15,thr=1).grade(.9,1.14,.95,vig=.35,bottom=.2).save('duel',L)
if __name__=='__main__':
    for n in sys.argv[1:]: t=time.time(); globals()[n](); print(n,round(time.time()-t,1),'s',flush=True)
