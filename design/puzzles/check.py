import sys,json,time
src=open('mine.py').read().split("t=time.time()")[0]
sys.argv=['x',sys.argv[1],'1','0'];exec(src)
out=[];n=ill=nm=0;t=time.time()
for l in open(V+'_games.txt'):
    p=l.split();ms=p[1:]
    if time.time()-t>220:break
    fens=[sf.start_fen(V)];ok=1
    for m in ms:
        if m not in L(fens[-1]):ok=0;break
        fens.append(P(fens[-1],m))
    n+=1
    if not ok:ill+=1;continue
    if not mated(fens[-1]):continue
    nm+=1
    for i in (4,6):
        if len(fens)>i:
            z=mate2(fens[-i])
            if z:
                m,line=z;f=fens[-i];b=board(f);a,c=split(m);g=P(f,m)
                out.append(dict(fen=f,move=m,piece=b[a],capture=b.get(c,''),check=bool(sf.gives_check(V,g,[])),sac=any(split(r)[1]==c for r in line),replies=len(line),line=line,pieces=len(b)));break
json.dump(out,open(V+'_p.json','w'))
print(V,'games',n,'illegal',ill,'mates',nm,'unique mate-in-2',len(out),'sacrifice',sum(o['sac'] for o in out),'quiet',sum(not o['check'] for o in out))
for o in sorted(out,key=lambda o:(not o['sac'],o['pieces']))[:4]:print(o['fen'],o['move'],o['piece'],'x'+o['capture'],'sac' if o['sac'] else '','replies',o['replies'],dict(list(o['line'].items())[:3]))
