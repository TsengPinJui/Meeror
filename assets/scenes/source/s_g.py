from fig import *
kit.TILT.update(dream=.1,circle=.1,maze=.02,battle=.13,swordfly=.08,pair=.12,army=.12,court=.1,emperor=.12,duel=.12)
def dream():
    """夢境：水面上飄著門和樓梯"""
    s=S('dream',(0,-9,2.0),(0,10,4.6),60,5); s.world_grad('#3a3f8a','#f0a8c0',.9); R=s.rnd; s.plane((0,60,0),260,160,s.water('#141a3a',.03,.5,.10)); fr=s.mat('#e8e0e8',.5,noise=.05,bump=.03); dr=s.mat('#7a5a80',.5,noise=.2,bump=.1); wm=s.glow('#ffd8a0',5)
    def door(x,y,z,a=0,k=1,op=1.2,c='#ffd8a0',e=5,tilt=0):
        g=grp(s,lambda:(s.boxes([((-.56,0,1.1),(.12,.2,2.3)),((.56,0,1.1),(.12,.2,2.3)),((0,0,2.28),(1.3,.24,.14)),((0,0,-.03),(1.3,.3,.08))],fr), s.quad([(-.5,.03,0),(.5,.03,0),(.5,.03,2.2),(-.5,.03,2.2)],s.glow(c,e)), s.boxes([((-.5+.5*math.cos(op),-.5*math.sin(op),1.1),(1.0,.05,2.2),-op)],dr)))
        stamp(s,g,(x,y,z),a,k,(0,tilt)); s.point((x,y-.6*k,z+1.2*k),c,60*k*k,.3); s.live((x,y,z+1.2*k),1.6*k,c,'breathe',.35)
    n=26; st=[]; px=lambda t:(-1.9+2.6*t+1.7*math.sin(t*3.0)); 
    for i in range(n): t=i/(n-1); st.append(((px(t),3+t*9,.12+t*5.2),(1.5,.34,.13),-.25*math.cos(t*3.0)))
    s.boxes(st,fr); door(px(1)+.1,12.5,5.3,0,1.5,1.25,'#ffe2b0',9)
    for x,y,z,a,k,c,tl in ((-4.6,9,1.2,.5,1,'#9ad0ff',.12),(4.3,7,.15,-.5,1,'#ffb0c8',0),(-5.5,20,7.2,.3,1.5,'#ffc890',-.15),(6.6,21,3.2,-.4,1.4,'#a8b8ff',.1),(-2.2,34,11.5,.1,1.8,'#ffd0e0',.06),(5.2,36,13,-.2,1.7,'#b0e8ff',-.1),(-9,32,1.0,.3,1.4,'#ffd8a0',0)): door(x,y,z,a,k,1.2,c,5,tl)
    for i in range(16): x,y=R.uniform(-9,9),R.uniform(1,34); z=R.uniform(.1,.2) if i%2 else R.uniform(2,11); s.ball((x,y,z),.16,s.glow(R.choice(('#ffd0a0','#ffb8d8','#b8d8ff')),7),(1,1,1.15),2); s.point((x,y,z),'#ffd0c0',10,.1)
    s.sun((.2,-.8,-.5),'#ffc8d8',1.2,.2); s.area((0,-8,9),(0,6,2),8,'#c0b8ff',500); im=s.render(4); L=s.project(); im.sky([(0,'#1c2060'),(.22,'#4a48a0'),(.42,'#c080b8'),(.56,'#ffc8b8')]).stars(1300,.5,1.2).disc(.64,.15,.15,'#fff0e0',1.3,.25,.35,1.5,.5).clouds('#ffd0d8',.55,2.6,3,.46,.8,12,.12,.75,'#8a70b8').merge().fog('#e0a0c0',90,mx=.8).mist(.56,.05,'#ffd0d8',.5).bloom(.35,thr=1,tint='#ffe0e8').halo(L,.1).grade(.8,1.1,1.05,vig=.3,bottom=.35).save('dream',L)
def circle():
    """石廳裡懸空的魔法陣"""
    s=S('circle',(0,-9,2.0),(0,8,4.4),60,8); s.world_grad('#0a0e20','#141c30',.35); R=s.rnd; st=s.mat('#4c4f58',.5,scale=1.1,noise=.4,bump=.6,puddle=.6); wl=s.mat('#3e4049',.85,scale=.9,noise=.45,bump=.8); s.plane((0,20,0),30,70,st)
    for i in range(7):
        y=-3+i*4.4
        for x in (-4.6,4.6): s.cyl((x,y,0),(x,y,9.5),.62,wl,.55,20); s.box((x,y,.25),(1.7,1.7,.5),wl,bevel=.05); s.box((x,y,9.4),(1.6,1.6,.5),wl,bevel=.05)
        N=16; s.boxes([((4.05*math.cos(math.pi*q/N),y,9.6+3.1*math.sin(math.pi*q/N)),(1.0,1.0,.75)) for q in range(N+1)],wl)
    s.box((-8,14,6),(.5,44,13),wl); s.box((8,14,6),(.5,44,13),wl); s.box((0,29,8),(17,.5,17),wl)
    cy=11.; cz=5.0; g=s.glow('#58d8ff',10); g2=s.glow('#b898ff',9); g3=s.glow('#e8fbff',14)
    def ring(r,w,m,n=128,y=cy,cx=0,z0=cz): s.quads([[(cx+math.cos(a)*(r-w),y,z0+math.sin(a)*(r-w)),(cx+math.cos(a)*(r+w),y,z0+math.sin(a)*(r+w)),(cx+math.cos(b)*(r+w),y,z0+math.sin(b)*(r+w)),(cx+math.cos(b)*(r-w),y,z0+math.sin(b)*(r-w))] for a,b in [(6.28319*i/n,6.28319*(i+1)/n) for i in range(n)]],m)
    def ln(p,q,w,m,y=cy): d=Vector((q[0]-p[0],q[1]-p[1])).normalized(); u=(-d.y*w,d.x*w); s.quads([[(p[0]+u[0],y,p[1]+u[1]),(q[0]+u[0],y,q[1]+u[1]),(q[0]-u[0],y,q[1]-u[1]),(p[0]-u[0],y,p[1]-u[1])]],m)
    pt=lambda r,a:(math.cos(a)*r,cz+math.sin(a)*r)
    for r,w,m in ((3.75,.05,g),(3.58,.018,g2),(2.95,.03,g),(1.55,.035,g2),(1.38,.014,g),(.55,.03,g3)): ring(r,w,m)
    for k in range(7): ln(pt(2.93,math.pi/2+k*6.28319/7),pt(2.93,math.pi/2+(k+3)*6.28319/7),.02,g if k%2 else g2)
    for k in range(7): a=math.pi/2+k*6.28319/7; c=pt(2.25,a); ring(.3,.018,g3,40,cy-.02,c[0],c[1]); ln((c[0]-.13,c[1]-.1),(c[0]+.1,c[1]+.14),.018,g3); ln((c[0]-.1,c[1]+.1),(c[0]+.14,c[1]-.05),.018,g3)
    for k in range(40):
        a=6.28319*k/40; c=pt(3.27,a); u=(math.cos(a),math.sin(a)); v=(-u[1],u[0]); q=lambda e,f:(c[0]+u[0]*e+v[0]*f,c[1]+u[1]*e+v[1]*f)
        for _ in range(R.randint(2,4)): e0,f0=R.choice((-.15,0,.15)),R.choice((-.09,0,.09)); e1,f1=R.choice((-.15,0,.15)),R.choice((-.09,0,.09)); (e0,f0)!=(e1,f1) and ln(q(e0,f0),q(e1,f1),.014,g)
    s.area((0,cy-.3,cz),(0,-10,2),7,'#68c8ff',1500); s.area((0,cy+.3,cz),(0,30,4),7,'#8a90ff',1300); s.point((0,cy-1,cz),'#90e0ff',380,.6)
    for i in range(26):
        sd=R.choice((-1,1)); x,y=sd*R.uniform(2.1,3.7),R.uniform(-3.5,17); h=R.uniform(.12,.5); s.cyl((x,y,0),(x,y,h),.055,s.mat('#d8cdb4',.5,noise=.1,bump=0),n=12); s.ball((x,y,h+.06),.032,s.glow('#ffb060',22),(.8,.8,1.9),2); i%3==0 and (s.point((x,y-.1,h+.15),'#ff9a48',14,.05),s.live((x,y,h+.07),.9,'#ff9a48','flame',.5))
    for i in range(40): a,r=R.uniform(0,6.28),R.uniform(3.3,5); s.ball((math.cos(a)*r,cy+R.uniform(-5,1),cz+math.sin(a)*r),R.uniform(.012,.035),g3,sub=1)
    s.live((0,cy,cz),5.2,'#58c8ff','breathe',.45,True); im=s.render(5); L=s.project(); im.sky([(0,'#05070f'),(1,'#0a0e1c')]).merge().fog('#2a4a78',45,mx=.7).bloom(.55,thr=.9,tint='#c8ecff').halo(L[:-1],.1).grade(.85,1.12,1.0,vig=.38,bottom=.45).save('circle',L)
def maze():
    """地下迷宮：從高處往下看，火把一路點到遠處"""
    s=S('maze',(0,-9,15),(0,15,1.),56,17); s.world_grad('#101826','#1a2a38',.5); R=random.Random(21); wl=s.mat('#5a564e',.9,scale=.8,noise=.45,bump=.9); tp=s.mat('#6c6a60',.9,scale=1.2,noise=.4,bump=.7,two='#4c5a44'); fl=s.mat('#3a3832',.7,scale=1.,noise=.4,bump=.6,puddle=.5); s.plane((0,40,0),140,150,fl)
    nx,ny,c=17,26,3.1; seen=set(); op=set(); stk=[(8,0)]; seen.add((8,0))
    while stk:
        x,y=stk[-1]; nb=[(x+a,y+b) for a,b in ((1,0),(-1,0),(0,1),(0,-1)) if 0<=x+a<nx and 0<=y+b<ny and (x+a,y+b) not in seen]
        if not nb: stk.pop(); continue
        q=R.choice(nb); op.add(frozenset(((x,y),q))); seen.add(q); stk.append(q)
    X=lambda i:(i-nx/2)*c; Y=lambda j:-5+j*c; W=[]; C=[]; T=[]; h=2.7; gx,gy=8,13
    near=lambda i,j: abs(i-gx)<=1 and abs(j-gy)<=1
    for i in range(nx+1):
        for j in range(ny):
            if (i in (0,nx) or frozenset(((i-1,j),(i,j))) not in op) and not (near(i,j) and near(i-1,j)):
                hh=h*R.uniform(.9,1.05); W.append(((X(i),Y(j)+c/2,hh/2),(.55,c+.55,hh))); C.append(((X(i),Y(j)+c/2,hh+.06),(.75,c+.7,.16))); R.random()<.2 and T.append((X(i)+(.34 if X(i)<0 else -.34),Y(j)+c/2))
    for j in range(ny+1):
        for i in range(nx):
            if (j in (0,ny) or frozenset(((i,j-1),(i,j))) not in op) and not (near(i,j) and near(i,j-1)):
                hh=h*R.uniform(.9,1.05); W.append(((X(i)+c/2,Y(j),hh/2),(c+.55,.55,hh))); C.append(((X(i)+c/2,Y(j),hh+.06),(c+.7,.75,.16))); R.random()<.28 and T.append((X(i)+c/2,Y(j)-.34))
    s.boxes(W,wl); s.boxes(C,tp); wd=s.mat('#2a1a10',.8)
    for k,(x,y) in enumerate(T): s.cyl((x,y,1.5),(x,y,2.05),.04,wd,n=6); s.ball((x,y,2.2),.12,s.glow('#ffb050',26),(.8,.8,1.7),2); s.point((x,y-.05,2.3),'#ff8a38',130,.12); (y<40) and s.live((x,y,2.2),1.5,'#ff9040','flame',.5)
    cx,cyy=X(gx)+c/2,Y(gy)+c/2; s.cyl((cx,cyy,0),(cx,cyy,1),1.5,tp,1.3,8,False); s.lathe([(0,0),(.5,.7),(.65,1.6),(.3,2.9),(0,3.5)],s.glow('#9af0ff',9),(cx,cyy,1.5),6,False); s.point((cx,cyy,4.5),'#70d8ff',3200,.6); s.live((cx,cyy,3),4.5,'#70d8ff','breathe',.5,True)
    rk=s.mat('#34343a',.95,scale=.4,noise=.5,bump=1)
    for sd in (-1,1): s.grid(-60,60,-10,90,70,70,lambda A,B:np.clip(sd*A-27,0,99)*1.3+s.noise2(A,B,.1,5,4,True)*7-4.5,rk)
    s.area((0,24,26),(0,30,0),34,'#86a8c8',15000); s.sun((.35,.5,-.9),'#8ab0d8',.5,.3); im=s.render(4); L=s.project(); im.sky([(0,'#08101a'),(.07,'#122231'),(.16,'#274458'),(1,'#274458')]).merge().fog('#28465c',120,mx=.85,tex=.3,start=14).bloom(.22,thr=1.3,tint='#ffe0b8').halo(L,.035).grade(1.25,1.08,1.0,vig=.4,bottom=.25).save('maze',L)
def spear(s,p,h=2.4,rot=(0,0),m=None,st=None,ban=None,R=None):
    m=m or s.mat('#2c1e14',.8); st=st or s.mat('#8a9098',.3,.9,noise=.1,bump=0); d=Vector((rot[0],rot[1],1)).normalized(); a=Vector(p); b=a+d*h; s.tubes([(a,b,.022,.02)],m,6); s.tubes([(b,b+d*.1,.02,.045),(b+d*.1,b+d*.36,.045,.002)],st,4)
    if ban:
        q=[]; n=12; w=ban[1]; L=ban[2]; R=R or s.rnd; rag=[R.uniform(.7,1) for _ in range(n+1)]; f=lambda i,v:(a+d*(h-.1))+Vector((w*i/n,.1*math.sin(i*.9+p[0]*3)*(i/n),-v*L*rag[i]-.12*(i/n)**2*L))
        for i in range(n):
            for v in range(4): q.append([f(i,v/4),f(i+1,v/4),f(i+1,(v+1)/4),f(i,(v+1)/4)])
        s.quads(q,ban[0])
def battle():
    """古戰場：殘旗、斷槍、硝煙"""
    s=S('battle',(0,-9,1.7),(0,14,3.6),58,31); s.world_grad('#6a5a58','#e08850',.7); R=s.rnd; f=lambda X,Y:s.noise2(X,Y,.22,5,2)*1.3-.6+np.clip(Y-25,0,99)*.05; gr=s.mat('#4a3b2e',.95,scale=1.4,noise=.5,bump=1,two='#2e261f'); s.grid(-45,45,-10,110,200,260,f,gr); h0=lambda x,y:float(f(np.array([[x]]),np.array([[y]]))[0,0]); rd=s.leafmat('#8a2018',.4); dk=s.leafmat('#2c2a30',.35); gd=s.leafmat('#8a6a2c',.4)
    for x,y,h,b,w,l,t in ((-1.9,.5,4.2,rd,1.5,1.9,(.12,.0)),(2.5,4,4.8,dk,1.6,2.2,(-.1,0)),(-4.2,9,5,gd,1.7,2.4,(-.06,0)),(4.9,13,5.4,rd,1.8,2.6,(.1,0)),(-1,18,5.2,rd,1.7,2.4,(.05,0)),(-8,24,5.5,dk,1.8,2.6,(.12,0)),(9,26,5.5,gd,1.8,2.5,(-.1,0)),(2,33,5.6,rd,1.9,2.6,(.06,0))): spear(s,(x,y,h0(x,y)-.3),h,t,None,None,(b,w,l),R)
    for i in range(80): x,y=R.uniform(-12,12),R.uniform(-5,34); abs(x)>.9 and spear(s,(x,y,h0(x,y)-.25),R.uniform(1.1,2.5),(R.gauss(0,.42),R.gauss(0,.3)))
    sh=s.mat('#4a2c20',.6,scale=4,noise=.4); st=s.mat('#787068',.35,.9)
    for i in range(22): x,y=R.uniform(-8,8),R.uniform(-4,22); o=s.lathe([(0,.1),(.12,.09),(.13,.05),(.42,.0),(.44,.02),(.42,.03)],sh if i%3 else st,(x,y,h0(x,y)+.12),24); o.rotation_euler=(R.uniform(-1.1,1.1),R.uniform(-1,1),0)
    wd=s.mat('#2c2018',.85,scale=4)
    for x,y,a in ((3.4,1.2,.5),(-5.6,5,1.1)): z=h0(x,y)+.55; n=20; P=lambda q,r:(x+math.cos(q)*r*math.cos(a),y+math.cos(q)*r*math.sin(a),z+math.sin(q)*r+.0); s.tubes([(P(6.283*i/n,.75),P(6.283*(i+1)/n,.75),.06,.06) for i in range(n)]+[(P(6.283*i/10,.08),P(6.283*i/10,.72),.03,.03) for i in range(10)],wd,6)
    s.rocks([(R.uniform(-14,14),R.uniform(-4,40),0) for _ in range(60)],gr,.1,.4)
    for x,y in ((-3.1,7.5),(5.6,18),(-7,27)): z=h0(x,y); [s.ball((x+R.uniform(-.4,.4),y+R.uniform(-.3,.3),z+R.uniform(.05,.7)),R.uniform(.07,.2),s.glow('#ff8a30',14),(.8,.8,1.8),2) for _ in range(9)]; s.point((x,y-.4,z+.9),'#ff7a28',420,.3); s.live((x,y,z+.5),2.4,'#ff8a38','flame',.6)
    s.sun((.25,-1,-.28),'#ffb070',3.2,.05); s.area((0,-9,8),(0,4,0),10,'#c09080',1100); im=s.render(4); L=s.project(); im.sky([(0,'#4a4454'),(.25,'#a8685a'),(.45,'#f0a060'),(.6,'#ffc888')]).disc(.36,.29,.05,'#ffe0a8',3,.3,.8).clouds('#3a2e36',.8,2.4,2.4,.44,.75,8,0,.55,'#b06848').merge().fog('#c88458',75,mx=.9,tex=.5,start=6).mist(.5,.05,'#e0a070',.35,3,5,6,20).mist(.42,.1,'#5a4440',.5,2,11,2,20).bloom(.3,thr=1,tint='#ffd0a0').halo(L,.14).grade(1.05,1.08,.92,vig=.35,bottom=.1).save('battle',L)
if __name__=='__main__':
    for n in sys.argv[1:]: t=time.time(); globals()[n](); print(n,round(time.time()-t,1),'s',flush=True)
