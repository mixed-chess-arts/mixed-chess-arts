import pyffish as sf
def fen(ps,side='w',cas='-',ep='-'):
    g=[['']*8 for _ in range(8)]
    for c,x,y in ps:g[y][x]=c
    rows=[]
    for r in g:
        s='';n=0
        for c in r:
            if c:s+=(str(n) if n else '')+c;n=0
            else:n+=1
        rows.append(s+(str(n) if n else ''))
    return '/'.join(rows)+f' {side} {cas} {ep} 0 1'
sq=lambda x,y:'abcdefgh'[x]+str(8-y)
xy=lambda s:('abcdefgh'.index(s[0]),8-int(s[1]))
LM=lambda ps,**k:sf.legal_moves('chess',fen(ps,**k),[])
dest=lambda ps,x,y,**k:{xy(m[2:4]) for m in LM(ps,**k) if m[:2]==sq(x,y)}
def t(n,g,w):w=set(w);print('OK ' if g==w else 'BAD',n,'' if g==w else (sorted(g-w),sorted(w-g)))
K=[('K',7,7),('k',7,0)]
row=lambda y,a,b:[(x,y) for x in range(a,b+1)]
col=lambda x,a,b:[(x,y) for y in range(a,b+1)]
def ray(x,y,ds):
    o=[]
    for dx,dy in ds:
        a,b=x+dx,y+dy
        while 0<=a<8 and 0<=b<8:o.append((a,b));a+=dx;b+=dy
    return o
D=[(1,1),(1,-1),(-1,1),(-1,-1)];O=[(1,0),(-1,0),(0,1),(0,-1)]
t('rook',dest([('K',7,7),('k',0,0),('R',2,5),('n',6,5)],2,5),row(5,0,1)+row(5,3,6)+col(2,0,4)+col(2,6,7))
t('bishop',dest([('K',0,7),('k',7,1),('B',3,5)],3,5),ray(3,5,D))
t('queen',dest([('K',7,6),('k',5,0),('Q',3,4)],3,4),ray(3,4,D+O))
N=[(2,2),(4,2),(1,3),(5,3),(1,5),(5,5),(2,6),(4,6)]
t('knight',dest(K+[('N',3,4)],3,4),N)
A=[('P',2,5),('p',3,3),('P',4,5),('p',2,3),('P',3,5),('p',4,3),('P',2,4),('P',4,4)]
t('knight jumps',dest(K+[('N',3,4)]+A,3,4),N)
t('king',dest([('K',4,6),('k',7,0),('r',3,1)],4,6),[(4,5),(5,5),(5,6),(4,7),(5,7)])
t('pawn',dest(K+[('P',4,6)],4,6),[(4,5),(4,4)])
t('pawn takes',dest(K+[('P',4,4),('p',5,3),('n',4,3)],4,4),[(5,3)])
print('promotion',[m for m in LM([('K',0,7),('k',0,2),('P',5,1)]) if m[:2]==sq(5,1)])
C=[('K',4,7),('R',7,7),('R',0,7),('k',4,0)]
print('castling',[m for m in LM(C,cas='KQ') if m in('e1g1','e1c1')])
C2=[('K',4,7),('R',7,7),('k',2,0),('r',5,1)]
print('castling through attack (want none)',[m for m in LM(C2,cas='K') if m=='e1g1'])
f=fen(K+[('P',4,3),('p',3,1)],side='b');print('en passant',sq(4,3)+sq(3,2) in sf.legal_moves('chess',f,[sq(3,1)+sq(3,3)]))
f2=fen(K+[('P',4,3),('p',3,1)],side='b');print('en passant a move later (want False)',sq(4,3)+sq(3,2) in sf.legal_moves('chess',f2,[sq(3,1)+sq(3,3),'h1g1','h8g8']))
Q=[('K',4,7),('B',2,5),('R',7,1),('r',4,1),('k',0,0)]
print('check',sf.gives_check('chess',fen(Q),[]),[ (m[:2],xy(m[2:4])) for m in LM(Q)])
def res(n,ps,want):
    f=fen(ps,side='b');print('OK ' if not sf.legal_moves('chess',f,[]) and sf.gives_check('chess',f,[])==want else 'BAD',n,sf.game_result('chess',f,[]))
res('mate',[('k',6,0),('p',5,1),('p',6,1),('p',7,1),('R',3,0),('K',6,7)],True)
res('stalemate',[('k',7,0),('Q',6,2),('K',1,7)],False)
print('K+B v K insufficient',sf.has_insufficient_material('chess',fen([('K',2,6),('B',3,6),('k',5,1)]),[]))
