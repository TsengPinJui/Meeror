from s_i import *
kit.TILT.update(horde=.12,android=.12,hangar=.06,sunken=.05,lantern_lady=.12,studio=.1,ferryman=.12)
def horde():
    """霧街上的屍群"""
    s=S('horde',(0,-9,1.75),(0,14,2.7),52,83); s.world_grad('#2c3430','#58625a',.7); R=s.rnd; rd=s.mat('#26282a',.55,scale=1.2,noise=.4,bump=.5,puddle=.7); s.plane((0,40,0),60,130,rd); cm=[s.mat(c,.85,scale=.6,noise=.5,bump=.7) for c in ('#3a3a38','#44403a','#34383c')]; dk=s.mat('#101214',.4); pn=[s.glow('#8a9a80',.15)]
    for sd in (-1,1):
        y=-8
        while y<90: w=R.uniform(8,13); H=R.uniform(9,22); facade(s,(sd*(9.5+R.uniform(0,1)),y+w/2,0),(8,w-.3,H),R.choice(cm),pn,2.2,3.3,.5,.5,.06,'xX',3.6,dk); y+=w
    for x,y,a,c in ((-3.6,5,.25,'#4a3a34'),(4.0,10,-.5,'#39424a'),(-4.3,17,.1,'#4a4a44'),(4.4,24,.4,'#3c3430')): car(s,x,y,a,c,True)
    rubble(s,160,(-5,5,-7,34),cm[1],.05,.45); cl=[s.mat(c,.95,scale=6,noise=.5,bump=.5) for c in ('#1e2022','#2a2422','#20262a','#2c2a24')]; G=[]
    for q in range(9):
        def one(q=q):
            f=lambda a:R.uniform(-a,a); st=R.uniform(.05,.3); tl=f(.18); reach=R.random()<.4
            la=dict(le=(-.26,.16,1.2),lh=(-.22,.42,1.22),lf=(-.2,.5,1.16)) if reach else dict(le=(-.28+f(.04),f(.08),1.14),lh=(-.3+f(.06),.1+f(.1),.9),lf=(-.3+f(.05),.14,.82)); ra=dict(re=(.27,.14,1.16),rh=(.25,.38,1.1),rf=(.24,.47,1.02)) if R.random()<.35 else dict(re=(.3,f(.08),1.15),rh=(.33+f(.06),.05+f(.1),.9),rf=(.33,.08,.82))
            body(s,cl[q%4],(0,0,0),0,1,dict(hip=(.15,.11),ch=(.19,.13),sp=(.155,.11),lp=.105,rp=.105,lk=.075,rk=.075,le=.06,re=.06,ls=.085,rs=.085),sp=(tl*.3,.04,1.13),ch=(tl*.8,.1,1.33),nk=(tl*1.1,.16,1.46),hd=(tl*1.5+f(.06),.24,1.54),top=(tl*1.8+f(.06),.28,1.65),ls=(-.18+tl*.8,.1,1.38+f(.04)),rs=(.18+tl*.8,.1,1.38+f(.04)),lk=(-.11,st,.5),la=(-.11,st*.7,.09),lt=(-.12,st*.7+.15,.04),rk=(.11,-st*.4,.52),ra=(.12,-st*1.3,.11),rt=(.13,-st*1.3+.14,.04),**la,**ra)
        G.append(grp(s,one))
    pos=[(-.9,1.6),(1.25,3.1),(-2.2,4.4),(.25,5.2),(2.5,6.0)]+[(R.uniform(-3.6,3.6),R.uniform(6.5,44)) for _ in range(75)]
    for i,(x,y) in enumerate(pos): stamp(s,G[i%9],(x,y,0),math.pi+R.gauss(0,.4),R.uniform(.94,1.06))
    s.area((0,70,12),(0,0,1),26,'#d8e0c8',26000); s.sun((.1,-1,-.3),'#c8d4bc',1.0,.3); im=s.render(4); L=s.project(); im.sky([(0,'#38423c'),(.4,'#84907e'),(.6,'#b0b8a0')]).clouds('#a8b09c',.5,2.4,2.4,.45,.8,23,0,.8,'#56605a').merge().fog('#a2ac94',21,mx=.95,tex=.45,start=8).mist(.52,.06,'#b8c0a8',.9,3,5,5,14).bloom(.25,thr=1).grade(.86,1.18,.8,vig=.42,bottom=.3).save('horde',L)
def android():
    """生化人背影，站在巨大的城市前"""
    s=S('android',(0,-4.6,1.55),(0,6,1.9),48,87); s.world_grad('#101830','#3a2050',.5); R=s.rnd; fl=s.mat('#1a1c24',.18,.3,scale=1.5,noise=.3,bump=.15,puddle=.8); s.box((0,-1,-.1),(9,7,.2),fl); mt=s.mat('#a8b0bc',.28,.75,scale=6,noise=.12,bump=.05); jt=s.mat('#15171c',.35,.6); g=s.glow('#48e0ff',5); g2=s.glow('#ff3a78',8)
    k=1.02; body(s,mt,(0,0,0),0,k,dict(hip=(.15,.1),sp=(.1,.08),ch=(.19,.12),hd=(.082,.1),top=(.07,.08),nk=.045,ls=.085,rs=.085,le=.045,re=.045,lp=.1,rp=.1,lk=.055,rk=.055,la=.05,ra=.05),ls=(-.21,0,1.43),rs=(.21,0,1.43),le=(-.3,0,1.14),re=(.3,0,1.14),lh=(-.31,.05,.87),rh=(.31,.05,.87),lf=(-.31,.07,.78),rf=(.31,.07,.78),lk=(-.14,.0,.5),rk=(.14,0,.5),la=(-.16,-.02,.09),ra=(.16,-.02,.09),lt=(-.17,.12,.04),rt=(.17,.12,.04))
    for z in np.arange(.98,1.5,.055): s.ball((0,-.115*k+.02*abs(z-1.15),z*k),.016,g,sub=2)
    for sd in (-1,1):
        s.tubes([((sd*.05,-.118,1.4),(sd*.15,-.112,1.44),.005,.005),((sd*.05,-.11,1.02),(sd*.12,-.1,.95),.005,.005)],g,6)
        for p,r in (((sd*.3,0,1.16),.056),((sd*.14,0,.51),.066),((sd*.215,0,1.45),.088)): s.ball(p,r,jt,(1,1,1),3); s.cyl((p[0]+sd*r*.75,p[1],p[2]),(p[0]+sd*r*1.02,p[1],p[2]),r*.5,g,n=20)
    s.cyl((0,-.085,1.66),(0,-.1,1.66),.03,g,n=24); s.point((0,-.5,1.3),'#48d8ff',9,.1); dk=s.mat('#14161e',.6,scale=.3); pn=[s.glow(c,e) for c,e in (('#58c8ff',2.2),('#ff5aa8',1.8),('#ffd090',1.4),('#9a7cff',2.0))]
    for i in range(170):
        y=R.uniform(75,330); x=R.uniform(-16-y*.5,16+y*.5); H=R.uniform(24,62)*(1+.9*(R.random()<.22)); abs(x-y*.05)<7 and y<190 and (x:=x+14*(1 if x>0 else -1)); facade(s,(x,y,-38),(R.uniform(6,12),R.uniform(6,12),H),dk,pn,1.2,2.0,.55,.4,.2 if y<220 else .1,'y'); 
        if R.random()<.35: s.box((x+R.uniform(-2,2),y-6.3,-38+H*R.uniform(.6,.95)),(R.uniform(.3,.7),.15,R.uniform(3,9)),s.glow(R.choice(('#48d8ff','#ff4890','#ffb050')),3))
    for i in range(22): y=R.uniform(18,90); x=R.uniform(-20,20); z=R.uniform(-4,14); s.boxes([((x,y,z),(1.4,.5,.3))],jt); s.ball((x+R.choice((-1,1))*.75,y-.3,z),.1,s.glow('#ff5040' if i%2 else '#e8f4ff',16),sub=1)
    s.area((-3,2.5,3.5),(0,0,1),2.5,'#ff5a98',190); s.area((3,2.2,3),(0,0,1),2.5,'#48c8ff',210); s.area((0,-4,4),(0,0,1),2,'#7088c0',26); im=s.render(5); L=s.project(); im.sky([(0,'#0a0e24'),(.3,'#2a1c50'),(.48,'#8a3a80'),(.6,'#d86a90')]).stars(300,.3,.7).disc(.72,.13,.1,'#ffc8d8',.8,.2,.25,1.4,.6).clouds('#c05a90',.5,2.4,3.5,.48,.8,29,.05,.65,'#3a2460').merge().fog('#7a4088',190,mx=.9,tex=.3,start=50).bloom(.22,thr=1).grade(1.0,1.1,1.05,vig=.35,bottom=.25).save('android',[])
def hangar():
    """機庫裡的巨大機甲"""
    s=S('hangar',(0,-21,2.6),(0,6,9.6),62,89); s.world_grad('#141a22','#1c242e',.4); R=s.rnd; fl=s.mat('#3a3e44',.3,.2,scale=.7,noise=.35,bump=.2,puddle=.6); s.plane((0,8,0),40,80,fl); wl=s.mat('#3c424a',.6,.4,scale=.8,noise=.35,bump=.3); dk=s.mat('#1c2026',.5,.6); yl=s.mat('#c08a20',.5,.2,noise=.3); ar=s.mat('#6a7068',.42,.5,scale=1.5,noise=.3,bump=.2); nv=s.mat('#4a5238',.45,.35,scale=1.5,noise=.35,bump=.2); rd=s.mat('#c87a24',.45,.3,noise=.35); g=s.glow('#58e0ff',18)
    s.box((0,26,13),(40,1,28),wl); s.boxes([((sd*17,y,13),(1.2,1.2,26)) for sd in (-1,1) for y in np.arange(-16,26,6)]+[((0,y,25),(36,1,1.2)) for y in np.arange(-16,26,6)],dk); s.box((-18,4,13),(.6,60,26),wl); s.box((18,4,13),(.6,60,26),wl)
    for y in np.arange(-10,24,6): s.box((-7,y,24),(.5,3.6,.15),s.glow('#dff0ff',14)); s.box((7,y,24),(.5,3.6,.15),s.glow('#dff0ff',14))
    B=lambda c,z,m,b=.14,rot=(0,0,0): s.box((c[0],c[1]+6,c[2]),z,m,rot,b)
    for sd in (-1,1):
        B((sd*2.3,-.6,.55),(2.1,4.2,1.1),nv); B((sd*2.3,-2.2,.8),(1.7,1.2,.9),ar); B((sd*2.25,0,3.0),(1.75,2.0,4.2),ar); B((sd*2.25,-1.05,3.4),(1.1,.4,3.0),nv); B((sd*2.2,-.9,5.3),(1.5,.9,1.2),rd,.2); s.cyl((sd*1.3,6,5.3),(sd*3.2,6,5.3),.62,dk); B((sd*1.95,.1,7.1),(1.5,1.7,3.0),ar); B((sd*2.5,.0,8.3),(.9,2.1,2.0),nv,.14,(0,sd*-.25,0))
        s.cyl((sd*2.9,6,13.3),(sd*4.6,6,13.3),.75,dk); B((sd*4.7,0,13.7),(2.5,2.9,2.5),nv,.25,(0,sd*.16,0)); B((sd*4.9,-1.35,13.8),(1.5,.3,1.3),ar); B((sd*4.9,0,11.2),(1.15,1.2,2.6),dk); B((sd*5.0,-.1,8.6),(1.55,1.9,3.3),ar); B((sd*5.35,-.9,8.7),(.9,.5,2.4),nv); B((sd*5.0,-.2,6.2),(1.1,1.2,1.4),dk,.2); s.boxes([((sd*5.0+q*.3,5.1,5.3),(.24,.4,.9)) for q in (-1,0,1)],dk); B((sd*1.9,2.0,14.6),(1.1,1.2,4.6),dk,.1,(.25,0,0)); s.cyl((sd*1.9,8.4,16.2),(sd*1.9,7.4,18.6),.34,ar,n=18)
        s.boxes([((sd*4.9+q*.34,6-1.52,14.5),(.18,.05,.5)) for q in (-1,0,1)],rd)
    B((0,0,8.9),(2.7,1.9,1.4),dk); B((0,-.9,8.7),(1.2,.6,1.8),rd); B((0,0,10.4),(3.0,2.0,2.0),ar); B((0,0,13.0),(5.2,2.9,3.4),ar,.3); B((0,-1.3,13.4),(3.6,1.0,2.2),nv,.25); s.cyl((0,3.75,13.2),(0,4.3,13.2),.72,dk,n=32); s.cyl((0,3.68,13.2),(0,3.8,13.2),.52,g,n=32); s.point((0,3.0,13.2),'#58e0ff',420,.4); s.live((0,3.7,13.2),2.4,'#58e0ff','breathe',.55); B((0,-.2,15.0),(3.0,2.2,.8),dk,.2); s.lathe([(1.25,0),(1.3,.5),(1.1,1.15),(.6,1.5),(0,1.6)],ar,(0,5.6,15.3),28); s.boxes([((0,4.42,15.9),(1.9,.3,.34))],dk); s.box((0,4.28,15.9),(1.5,.12,.16),g); s.live((0,4.2,15.9),1.6,'#58e0ff','breathe',.5); s.tubes([((.9,5.9,16.4),(1.0,6.3,18.4),.06,.02)],dk,6); s.box((1.9,6.4,16.6),(1.2,2.4,1.3),nv,(0,0,0),.15); s.cyl((1.9,5.2,16.6),(1.9,4.9,16.6),.4,dk,n=20)
    for sd in (-1,1):
        for z in (6.2,11.4,16.4): s.box((sd*10.5,6,z),(5.4,7,.18),dk); s.tubes([((sd*7.9,2.6,z+h_),(sd*13,2.6,z+h_),.05,.05) for h_ in (.55,1.1)]+[((sd*7.9+sd*q*1.28,2.6,z),(sd*7.9+sd*q*1.28,2.6,z+1.1),.05,.05) for q in range(5)]+[((sd*7.9,2.6,z+1.1),(sd*7.9,9.5,z+1.1),.05,.05)],yl,6); s.box((sd*8.9,2.7,z+.0),(2,.06,.16),yl); s.point((sd*9.5,4,z+2.2),'#ffd8a0',240,.2); s.box((sd*9.5,4,z+2.5),(1.2,.2,.1),s.glow('#ffe0b0',8))
        s.tubes([((sd*(7.9+a*5),y,0),(sd*(7.9+a*5),y,18),.16,.16) for a in (0,1) for y in (2.7,9.4)],dk,8)
    s.boxes([((sd*6.4,y,.01),(.35,3,.02)) for sd in (-1,1) for y in np.arange(-18,0,4.5)],yl); [s.box((R.choice((-1,1))*R.uniform(8,14),R.uniform(-10,0),.7),(1.6,1.4,1.4),R.choice((dk,yl,nv)),(0,0,R.uniform(0,1)),.05) for _ in range(12)]
    s.area((0,-12,23),(0,6,10),9,'#cfe4ff',5200); s.area((-12,-6,14),(0,6,12),6,'#8ab8ff',1700); s.area((13,-4,8),(0,6,10),5,'#ffc890',1100); im=s.render(5); L=s.project(); im.sky([(0,'#0c1016'),(1,'#141a22')]).merge().fog('#4a6280',70,mx=.6,tex=.3).beam((.24,.0),(.1,.7),.02,.22,'#cfe4ff',.08).beam((.76,.0),(.9,.7),.02,.22,'#cfe4ff',.08).bloom(.35,thr=1).halo(L,.14).grade(1.12,1.12,.95,vig=.4,bottom=.35).save('hangar',L)
def sunken():
    """海底遺跡"""
    s=S('sunken',(0,-12,3.2),(0,14,5.2),58,97); s.world_grad('#2a90a8','#0a3048',.8); R=s.rnd; sd_=s.mat('#8a9a88',.95,scale=.8,noise=.3,bump=.8); st=s.mat('#7c8a80',.9,scale=1.2,noise=.5,bump=.9,two='#4a6a58'); f=lambda X,Y:s.noise2(X,Y,.12,5,2)*1.5-.7; s.grid(-50,50,-13,90,140,160,f,sd_)
    def col(x,y,h,tilt=0,cap=True): a=(x,y,-.3); b=(x+tilt*h,y,h); s.cyl(a,b,.78,st,.66,12,False); s.box((x,y,.2),(2.1,2.1,.7),st,(0,0,.05),.05); cap and s.box((b[0],y,h+.25),(2.0,2.0,.5),st,(0,tilt,0),.05)
    for i in range(7):
        for k in (-1,1): y=-2+i*5.2; h=R.choice((9.5,9.5,5.5,3.2)) if i not in (5,6) else 9.5; col(k*5.2,y,h,R.uniform(-.03,.03),h>9)
    s.box((0,29.2,10.3),(13.6,2.4,1.1),st,bevel=.05); s.mesh([(-7,28,10.9),(7,28,10.9),(0,28,14),(-7,30.4,10.9),(7,30.4,10.9),(0,30.4,14)],[(0,1,2),(5,4,3),(0,2,5,3),(1,4,5,2)],st); [s.cyl((x,29,0),(x,29,9.8),.7,st,.62,12,False) for x in (-2.0,2.0)]; [s.box((0,26-k*.9,.1+k*-.0+(4-k)*.28-.6),(12-k*.3,1,.5),st) for k in range(5)]
    for p,q in (((-2.6,2,.1),(2.4,4.2,.5)),((1.5,-5,.1),(4.6,-1.5,.3))): s.cyl(p,q,.72,st,.62,12,False)
    s.lathe([(0,0),(1.3,.0),(1.2,.5),(.8,.7),(.7,2.2),(.95,2.6),(.6,2.9)],st,(0,20,0),10,False); s.ball((0,20,4.0),.95,s.glow('#a0ffe8',6),sub=3); s.point((0,18.6,4.1),'#80ffe0',1100,.6); s.live((0,20,4),2.6,'#80ffe0','breathe',.5,True); lf=s.leafmat('#3a8a5a',.5); wd=[]
    for i in range(300): x,y=R.choice((-1,1))*R.uniform(1.5,13),R.uniform(-8,34); L0=R.uniform(.8,3.4); pts=[(x+math.sin(q*.9+x)*.12*q,y+math.cos(q*.7)*.05*q,L0*q/6-.4) for q in range(7)]; wd+=[(a,b,.05,.05) for a,b in zip(pts,pts[1:])]
    s.tubes(wd,lf,4); s.rocks([(R.uniform(-16,16),R.uniform(-9,40),-.2) for _ in range(70)],st,.2,1.1); cr=[s.mat(c,.7,scale=4,noise=.3) for c in ('#c8604a','#c88a50','#9a5a8a')]
    for i in range(60): x,y=R.choice((-1,1))*R.uniform(1.8,10),R.uniform(-7,24); [s.tubes([((x,y,-.2),(x+R.gauss(0,.25),y+R.gauss(0,.2),R.uniform(.3,.9)),.06,.03)],cr[i%3],6) for _ in range(4)]
    s.sun((.15,.2,-1),'#a8fff0',2.6,.1); s.area((0,8,22),(0,10,0),20,'#70e0e0',5200); im=s.render(4); L=s.project(); im.sky([(0,'#58d8d8'),(.25,'#1c8aa0'),(.6,'#0c4862'),(1,'#062a40')]).merge().fog('#126880',24,mx=.96,tex=.3,start=5,color2='#2aa8b8')
    for x0,x1,w in ((.3,.12,.1),(.48,.4,.14),(.62,.74,.09),(.8,.98,.12)): im.beam((x0,-.02),(x1,.78),.02,w*1.6,'#a8fff0',.16)
    r=np.random.default_rng(5); 
    for _ in range(140): x,y,q=r.random(),r.random(),r.random()**3*.005+.0012; d=np.hypot((im.X-x),(im.Y-y)*16/9); im.c+=(np.exp(-(d/q)**2)*.22)[...,None]*np.array(rgb('#c8fff8'))
    im.bloom(.3,thr=.9).halo(L,.14).grade(1.0,1.1,1.0,vig=.35,bottom=.3).save('sunken',L)
def lantern_lady():
    """提燈走過長廊的古裝女子"""
    s=S('lantern_lady',(0,-4.6,1.6),(0,10,2.1),48,101); s.world_grad('#2a3c60','#4a6498',.75); R=s.rnd; fl=s.mat('#2e211a',.32,scale=2,stretch=(1,.08,1),noise=.4,bump=.15); s.plane((0,20,0),4.4,70,fl); s.boxes([((x,20,.003),(.015,70,.006)) for x in np.arange(-2.2,2.3,.36)],s.mat('#120c08',.8)); rd=s.mat('#6a1c16',.5,scale=3,noise=.25,bump=.1); wd=s.mat('#2a1610',.6,scale=4,noise=.4); pp=s.mat('#8a93a8',.9,scale=3,noise=.1,bump=0,emit=.06); st=s.mat('#50545c',.85)
    for i in range(13):
        y=-5+i*3.1
        for sd in (-1,1): s.cyl((sd*2.1,y,0),(sd*2.1,y,3.7),.13,rd,n=18)
        s.boxes([((0,y,3.75),(4.6,.2,.26)),((0,y,3.35),(4.2,.1,.12))],wd)
        s.quad([(-2.14,y+.15,.9),(-2.14,y+2.95,.9),(-2.14,y+2.95,3.2),(-2.14,y+.15,3.2)],pp); s.boxes([((-2.12,y+.15+2.8*q/8,2.05),(.05,.04,2.3)) for q in range(9)]+[((-2.12,y+1.55,.9+2.3*q/6),(.05,2.8,.04)) for q in range(7)]+[((-2.14,y+1.55,.45),(.07,2.9,.9))],wd); s.boxes([((2.1,y+1.55,.75),(.09,2.9,.08)),((2.1,y+1.55,.35),(.07,2.9,.06))]+[((2.1,y+.2+2.7*q/9,.55),(.05,.05,.4)) for q in range(10)],rd)
        if i%2==1 and i>2: lantern(s,(0,y+1.5,2.95),.16,'#ff8a40',1.3,y<26,.4)
    s.box((0,20,4.1),(5.6,70,.12),wd); s.grid(2.6,40,-8,60,70,90,lambda X,Y:s.noise2(X,Y,.2,4,3)*.5-.6,st); 
    for i in range(5): s.tree((5.2+R.uniform(0,3),3+i*5.5,-.3),R.uniform(4,6),s.mat('#1a1412',.9),s.leafmat('#3a4a50',.4),4,.6,.1,.1,10,(-.15,0),0,.35,False,3)
    robe(s,(-.15,1.9,0),.05,1.64,'#8fa6a8',.16,'long','hold',6,'#d8dcd8','#c8d4d4',sash='#3a5a66',width=.88,hk='#0a090c'); lp=(-.15+.3*.95,1.9+.36,.78); s.tubes([((lp[0],lp[1],1.03),(lp[0],lp[1],.93),.006,.006)],wd,5); s.lathe([(.05,-.13),(.1,-.1),(.115,0),(.1,.1),(.05,.13)],s.glow('#ffb060',7),lp,18); s.point((lp[0],lp[1]+.05,lp[2]),'#ffa050',46,.12); s.live(lp,1.3,'#ff9a48','flame',.6,True)
    s.area((8,4,7),(0,4,1),5,'#a8c0f0',2600); s.area((.8,-3.5,3.2),(0,2,1),1.6,'#a0b4e0',70); s.sun((-.8,.1,-.5),'#8ab0f0',.7,.1); im=s.render(5); L=s.project(); im.sky([(0,'#0a1226'),(.5,'#22345a'),(1,'#2a3c60')]).stars(300,.5,.6).merge().fog('#2c4268',26,mx=.9,tex=.4,start=7).mist(.56,.05,'#4a6490',.5,3,5,6,9).bloom(.45,thr=.9,tint='#ffd8b0').halo(L,.12).grade(1.12,1.1,.95,vig=.4,bottom=.3).save('lantern_lady',L)
def studio():
    """老照相館：手繪布景、蛇腹相機、絨布椅"""
    s=S('studio',(0,-5.6,1.55),(.1,4,1.75),50,111); s.world_grad('#4a3a2a','#6a543c',.35); R=s.rnd; fl=s.mat('#4a3020',.35,scale=2,stretch=(.12,1,1),noise=.45,bump=.15); y1=room(s,7.4,10.5,3.9,fl,s.mat('#7a7a62',.85,scale=1.2,noise=.2,bump=.15),s.mat('#8a8472',.9),-6); s.boxes([((sd*3.65,-1,.55),(.06,10.4,1.1)) for sd in (-1,1)]+[((0,y1-.03,.55),(7.4,.06,1.1))],s.mat('#3a2418',.5,scale=3)); s.boxes([((-3.7+.37*i,-1,.004),(.012,10,.006)) for i in range(21)],s.mat('#1a100a',.8))
    import types
    bw,bh=3.5,3.0; n=60; m=52; V=[]; bx=.35; by=y1-.55
    m0=bpy.data.materials.new('bd'); m0.use_nodes=True; t=m0.node_tree; N=t.nodes; at=N.new('ShaderNodeVertexColor'); at.layer_name='c'; t.links.new(at.outputs[0],N['Principled BSDF'].inputs['Base Color']); N['Principled BSDF'].inputs['Roughness'].default_value=.95
    X,Z=np.meshgrid(np.linspace(-1,1,n*3),np.linspace(0,1,m*3)); pts=np.stack([bx+X*bw/2,by+.05*np.sin(X*9)*(.3+Z*.3)+.0*Z,.25+Z*bh],-1).reshape(-1,3); nx,nz=n*3,m*3; i0=np.arange((nz-1)*nx).reshape(nz-1,nx)[:,:-1].ravel(); o=s.mesh(pts,np.stack([i0,i0+1,i0+nx+1,i0+nx],-1),m0,True)
    sky=np.array(rgb('#8aa09a')); hz=np.array(rgb('#d8c8a0')); col=hz+(sky-hz)*np.clip((Z-.42)/.5,0,1)[...,None]; cl=fbm(nz,nx,3,6,4,2.2)[::-1]; col=col+(np.array(rgb('#e8dcc0'))-col)*np.clip((cl-.5)*4,0,1)[...,None]*np.clip((Z-.5)*4,0,1)[...,None]
    h1=.46+.10*np.sin(X*2.1+.6)+.05*fbm(1,nx,4,4,8)[0]; h2=.36+.05*np.sin(X*3.3+2); col=np.where((Z<h1)[...,None],np.array(rgb('#7a9088')),col); lake=(Z<.33); col=np.where((Z<h2)[...,None],np.array(rgb('#56705a')),col); col=np.where(lake[...,None],np.array(rgb('#a8b4a0'))*(1-.15*np.sin(Z*160))[...,None],col); gr=(Z<.17+.03*np.sin(X*5)); col=np.where(gr[...,None],np.array(rgb('#5a6038')),col)
    pv=(np.abs(X-.45)<.16)&(Z>.33)&(Z<.52)&((np.abs(np.abs(X-.45)-.13)<.012)|(Z<.35)); col=np.where(pv[...,None],np.array(rgb('#7a3a28')),col); rf=(Z>.52)&(Z<.52+.12*np.clip(1-np.abs(X-.45)/.22,0,1)**.8); col=np.where(rf[...,None],np.array(rgb('#4a4a40')),col); ex=np.exp(-((X+.72)/.12)**2)*.0
    tr=(np.hypot((X+.78)/.30,(Z-.78)/.22)<.75+.5*fbm(nz,nx,10,4,9)[::-1]); col=np.where(tr[...,None],np.array(rgb('#4a5a38'))*(.8+.5*fbm(nz,nx,16,3,2))[...,None],col); tk=(np.abs(X+.80+.05*np.sin(Z*6))<.03)&(Z<.72)&(Z>.1); col=np.where(tk[...,None],np.array(rgb('#4a3626')),col); col=col*(.82+.3*fbm(nz,nx,22,4,17))[...,None]
    ca=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.concatenate([col.reshape(-1,3),np.ones((nx*nz,1))],1).astype(np.float32).ravel()); s.cyl((bx-bw/2-.15,by,.25+bh+.03),(bx+bw/2+.15,by,.25+bh+.03),.05,s.mat('#5a3a22',.5)); s.cyl((bx-bw/2-.1,by-.02,.24),(bx+bw/2+.1,by-.02,.24),.04,s.mat('#5a3a22',.5))
    wd=s.mat('#4a2414',.35,scale=4,noise=.35); bl=s.mat('#1a1412',.8); br=s.mat('#b88a40',.25,.95,noise=.1,bump=0); vl=s.mat('#6a1c22',.9,scale=14,noise=.2,bump=.3); rug=s.mat('#6a2a24',.95,scale=5,noise=.5,two='#a8804a',bump=.3); s.box((bx,1.6,.012),(2.7,2.1,.02),rug)
    cx,cy=bx+.15,2.1; s.boxes([((cx+a*.3,cy+b*.28,.2),(.06,.06,.4)) for a in (-1,1) for b in (-1,1)],wd); s.box((cx,cy,.46),(.74,.7,.16),vl,bevel=.05); s.box((cx,cy+.34,.95),(.74,.12,.95),vl,(-.1,0,0),.05); s.boxes([((cx+a*.4,cy-.0,.72),(.07,.66,.07)) for a in (-1,1)]+[((cx+a*.4,cy-.3,.58),(.06,.06,.3)) for a in (-1,1)]+[((cx,cy+.4,1.46),(.8,.08,.1))],wd)
    px,py=bx+1.25,2.3; s.cyl((px,py,0),(px,py,.85),.05,wd,.04); s.cyl((px,py,.85),(px,py,.9),.26,wd,n=32); plant(s,(px,py,.9),.62,'#8a6a4a','#5a7a48',46,7)
    kx,ky=-.74,-.35; T=Vector((kx,ky,1.28)); [s.tubes([(tuple(T+Vector((a*.06,b*.06,-.02))),(kx+a*.42,ky+b*.42,0),.026,.018)],wd,8) for a,b in ((-1,-.7),(1,-.7),(0,1.1))]; yaw=-.33; cc,nn=math.cos(yaw),math.sin(yaw); Q=lambda x,y,z:(kx+x*cc-y*nn,ky+x*nn+y*cc,1.5+z)
    s.box(Q(0,0,-.2),(.42,.72,.04),wd,(0,0,yaw)); s.box(Q(0,-.28,0),(.44,.07,.44),wd,(0,0,yaw),.01); s.box(Q(0,.3,0),(.34,.06,.34),wd,(0,0,yaw),.01)
    V=[]; F=[]; mm=17
    for j in range(mm): u=j/(mm-1); w=.19-.045*u+(.018 if j%2 else 0); V+=[Q(a*w,-.24+.5*u,b*w) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
    F=[(j*4+i,j*4+(i+1)%4,(j+1)*4+(i+1)%4,(j+1)*4+i) for j in range(mm-1) for i in range(4)]; s.mesh(V,F,bl); s.cyl(Q(0,.33,0),Q(0,.46,0),.075,br,.07,28); s.cyl(Q(0,.46,0),Q(0,.47,0),.085,br,n=28); cl=s.mat('#15120f',.95,scale=8,noise=.3); VV=[]; 
    for j in range(9):
        u=j/8; VV+=[Q(math.cos(a)*(.25+.05*math.sin(a*5+j)),-.33-.02*u+.07*math.sin(a)*(1-u*.2)-(.05 if u<.2 else 0),.25-.95*u+.03*math.sin(a*3)) for a in np.linspace(math.pi,2*math.pi,24)]
    s.mesh(VV,[(j*24+i,j*24+i+1,(j+1)*24+i+1,(j+1)*24+i) for j in range(8) for i in range(23)],cl,True); s.box(Q(0,-.2,.25),(.5,.34,.015),cl,(0,0,yaw))
    for lx,ly,lz,lk in ((2.35,.3,2.45,(cx,cy,1)),(-2.5,1.6,2.5,(cx,cy,1))):
        s.cyl((lx,ly,0),(lx,ly,lz),.025,bl); d=(Vector(lk)-Vector((lx,ly,lz))).normalized(); e=Vector((lx,ly,lz)); s.cyl(tuple(e-d*.1),tuple(e+d*.26),.09,s.mat('#8a8a88',.3,.8),.27,28,caps=False); s.ball(tuple(e+d*.12),.075,s.glow('#ffe0a8',26),sub=2); s.spot(tuple(e+d*.3),lk,'#ffd8a0',330,80,.8,.15); s.live(tuple(e+d*.2),.9,'#ffd8a0','breathe',.35); [s.tubes([((lx,ly,.35),(lx+math.cos(a)*.35,ly+math.sin(a)*.35,0),.015,.015)],bl,6) for a in (0,2.1,4.2)]
    for i,(x,z,w,h_) in enumerate(((-3.0,2.35,.42,.55),(-2.35,2.5,.36,.46),(-2.95,1.62,.36,.46),(-2.35,1.72,.42,.52),(2.95,2.4,.4,.52),(2.95,1.65,.42,.54))): s.box((x,y1-.02,z),(w,.05,h_),wd,bevel=.01); s.box((x,y1-.05,z),(w-.09,.02,h_-.09),s.mat('#b8a684',.8,scale=5,noise=.5,two='#5a4a36'))
    s.quads([[(-3.69,-3.5+q*1.3,1.2),(-3.69,-2.4+q*1.3,1.2),(-3.69,-2.4+q*1.3,3.1),(-3.69,-3.5+q*1.3,3.1)] for q in range(3)],s.glow('#fff0d0',3)); s.area((-3.6,-2,2.2),(1,2,.8),2.2,'#ffe8c0',150); s.area((0,-4,3.8),(0,1,1),3,'#ffd8a8',60); pendant(s,(0,.2,3.1),3.9,.2,'#2a2018','#ffd090',30)
    im=s.render(6); L=s.project(); im.sky([(0,'#2a2018'),(1,'#2a2018')]).merge().fog('#a88a60',60,mx=.5).bloom(.3,thr=1,tint='#ffe0b0').halo(L,.12).grade(1.12,1.06,.82,(1.04,1,.92),vig=.4,bottom=.35).save('studio',L)
if __name__=='__main__':
    for n in sys.argv[1:]: t=time.time(); globals()[n](); print(n,round(time.time()-t,1),'s',flush=True)
