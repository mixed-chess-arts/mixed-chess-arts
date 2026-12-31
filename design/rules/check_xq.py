import pyffish as sf
def fen(ps,side='w'):
    g=[['']*9 for _ in range(10)]
    for c,x,y in ps:g[y][x]=c
    rows=[]
    for r in g:
        s='';n=0
        for c in r:
            if c:s+=(str(n) if n else '')+c;n=0
            else:n+=1
        rows.append(s+(str(n) if n else ''))
    return '/'.join(rows)+f' {side} - - 0 1'
sq=lambda x,y:'abcdefghi'[x]+str(10-y)
def dest(ps,x,y,side='w'):
    out=set()
    for m in sf.legal_moves('xiangqi',fen(ps,side),[]):
        f=sq(x,y)
        if m.startswith(f) and not m[len(f):len(f)+1].isdigit():
            t=m[len(f):];out.add(('abcdefghi'.index(t[0]),10-int(t[1:])))
    return out
def t(n,got,want):
    want=set(want);print('OK ' if got==want else 'BAD',n,'' if got==want else (sorted(got),sorted(want)))
KK=[('k',3,0),('K',5,9)]
t('king',dest([('k',3,0),('a',4,1),('K',4,8),('p',4,3)],4,8),[(4,7),(4,9),(3,8),(5,8)] )
t('guard',dest(KK+[('A',4,8)],4,8),[(3,7),(5,7),(3,9)])
t('elephant corner',dest(KK+[('B',2,9)],2,9),[(0,7),(4,7)])
t('elephant centre',dest(KK+[('B',4,7)],4,7),[(2,5),(6,5),(2,9),(6,9)])
t('elephant blocked',dest(KK+[('B',4,7),('p',5,6)],4,7),[(2,5),(2,9),(6,9)])
H=[(3,4),(5,4),(3,8),(5,8),(2,5),(2,7),(6,5),(6,7)]
t('horse',dest(KK+[('N',4,6)],4,6),H)
t('horse blocked',dest(KK+[('N',4,6),('P',4,5)],4,6),H[2:])
t('rook',dest(KK+[('R',2,6),('n',7,6)],2,6),[(x,6) for x in(0,1,3,4,5,6,7)]+[(2,y) for y in range(10) if y!=6])
C=KK+[('C',7,7),('c',7,2),('n',7,0),('r',8,0)]
t('cannon',dest(C,7,7),[(7,y) for y in(6,5,4,3,8,9)]+[(x,7) for x in(0,1,2,3,4,5,6,8)]+[(7,0)])
t('rook retakes',dest(KK+[('C',7,0),('c',7,2),('r',8,0)],8,0,'b')&{(7,0)},[(7,0)])
t('soldier',dest(KK+[('P',4,6)],4,6),[(4,5)]);t('soldier y5',dest(KK+[('P',4,5)],4,5),[(4,4)])
t('soldier over',dest(KK+[('P',4,4)],4,4),[(4,3),(3,4),(5,4)])
t('horse between kings',dest([('k',4,0),('K',4,9),('N',4,5)],4,5),[])
def res(n,ps,side,want_check):
    f=fen(ps,side);lm=sf.legal_moves('xiangqi',f,[]);print('OK ' if not lm and sf.gives_check('xiangqi',f,[])==want_check else 'BAD',n,'moves',lm,'check',sf.gives_check('xiangqi',f,[]),'result for side to move',sf.game_result('xiangqi',f,[]) if not lm else '')
res('checkmate',[('k',4,0),('R',0,1),('R',8,0),('K',3,9)],'b',True)
res('stalemate',[('k',3,0),('P',3,2),('K',4,9)],'b',False)
P=[('k',4,0),('R',8,5),('K',3,9)]
mv=['i5i10','e10e9','i10i9','e9e10','i9i10','e10e9','i10i9','e9e10','i9i10']
mv[0]=sq(8,5)+sq(8,0)
f=fen(P);seq=[]
for m in mv:
    assert m in sf.legal_moves('xiangqi',f,seq),(m,sf.legal_moves('xiangqi',f,seq));seq.append(m)
print('perpetual check line legal; optional end:',sf.is_optional_game_end('xiangqi',f,seq))
