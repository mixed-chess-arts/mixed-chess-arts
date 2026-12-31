import pyffish as sf,random,sys,time,json
sf.set_option('VariantPath','') if False else None
V,seed,T=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]);R=random.Random(seed)
VAL={'chaturanga':dict(p=1,q=1.5,b=1.5,n=4,r=6,k=0),'janggi':dict(p=2,a=3,b=3,n=5,c=7,r=13,k=0)}[V]
FILES='abcdefghi';H=8 if V=='chaturanga' else 10
def board(fen):
    d={}
    for y,row in enumerate(fen.split()[0].split('[')[0].split('/')):
        x=0;n=''
        for c in row:
            if c.isdigit():n+=c;continue
            if n:x+=int(n);n=''
            if c in '+~':continue
            d[FILES[x]+str(H-y)]=c;x+=1
    return d
def split(m):
    i=2
    while i<len(m) and m[i].isdigit():i+=1
    j=i+1
    while j<len(m) and m[j].isdigit():j+=1
    return m[:i],m[i:j]
L=lambda f:sf.legal_moves(V,f,[])
P=lambda f,m:sf.get_fen(V,f,[m])
def ended(f):return sf.is_immediate_game_end(V,f,[])[0]
def mated(f):return sf.gives_check(V,f,[]) and not L(f)
def mates1(f):return [m for m in L(f) if mated(P(f,m))]
def mate2(f):
    if mates1(f):return None
    good=[]
    for m in L(f):
        g=P(f,m)
        if ended(g):continue
        rep=L(g)
        if not rep:continue
        line={}
        for r in rep:
            h=P(g,r)
            if ended(h):break
            x=mates1(h)
            if not x:break
            line[r]=x
        else:good.append((m,line))
        if len(good)>1:return None
    return good[0] if len(good)==1 else None
def game():
    f=sf.start_fen(V);hist=[]
    for ply in range(160):
        ms=L(f)
        if not ms:return hist if sf.gives_check(V,f,[]) else None
        if ended(f):return None
        b=board(f);best=[];hist.append(f)
        for m in ms:
            a,c=split(m);g=P(f,m);s=R.random()*1.2+VAL.get(b.get(c,'k').lower(),0)
            if a!=c:
                opp=L(g)
                if not opp and sf.gives_check(V,g,[]):s+=1000
                elif sf.gives_check(V,g,[]):s+=.8
                gb=board(g);loss=0
                for r in opp:
                    u,w=split(r)
                    if u!=w and w in gb and gb[w].isupper()==gb.get(c,'k').isupper():
                        tv=VAL[gb[w].lower()]
                        if tv>loss:
                            back=any(split(q)[1]==w for q in L(P(g,r)));loss=max(loss,tv-(VAL[gb[u].lower()] if back else 0))
                s-=loss
            best.append((s,m))
        best.sort(reverse=True);f=P(f,best[0][1])
    return None
t=time.time();n=k=0;out=[]
while time.time()-t<T:
    h=game();n+=1
    if not h:continue
    k+=1
    for i in (3,5):   # winner to move, a few plies before mate
        if len(h)>=i:
            f=h[-i];z=mate2(f)
            if z:
                m,line=z;a,c=split(m);b=board(f);out.append(dict(fen=f,move=m,piece=b[a],capture=b.get(c,''),sac=any(split(r)[1]==c for r in line),line=line,pieces=len(b)))
json.dump(out,open(f'{V}_{seed}.json','w'));print(V,seed,'games',n,'mates',k,'puzzles',len(out),'sacs',sum(o['sac'] for o in out))
