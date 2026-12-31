import pyffish as sf
from itertools import product
def mk(v,W,H):
    def fen(ps,side='w',hand=None):
        g=[['']*W for _ in range(H)]
        for c,x,y in ps:g[y][x]=c
        rows=[]
        for r in g:
            s='';n=0
            for c in r:
                if c:s+=(str(n) if n else '')+c;n=0
                else:n+=1
            rows.append(s+(str(n) if n else ''))
        return '/'.join(rows)+(f'[{hand or "-"}]' if v=='shogi' else '')+f' {side} - - 0 1'
    sq=lambda x,y:'abcdefghi'[x]+str(H-y)
    def par(m):
        i=0;out=[]
        while i<len(m) and m[i] in 'abcdefghi':
            j=i+1
            while j<len(m) and m[j].isdigit():j+=1
            if j==i+1:break
            out.append(('abcdefghi'.index(m[i]),H-int(m[i+1:j])));i=j
        return out,m[i:]
    def dest(ps,x,y,**k):
        return {par(m)[0][1] for m in sf.legal_moves(v,fen(ps,**k),[]) if '@' not in m and par(m)[0][0]==(x,y) and par(m)[0][1]!=(x,y)}
    return fen,sq,par,dest
def t(n,g,w):w=set(map(tuple,w));print('ok ' if g==w else 'BAD',n,'' if g==w else ('extra',sorted(g-w),'missing',sorted(w-g)))
def end(n,v,f,chk,res=None):
    lm=sf.legal_moves(v,f,[]);print('ok ' if not lm and sf.gives_check(v,f,[])==chk else 'BAD',n,lm[:4],'result for mover',sf.game_result(v,f,[]) if not lm else '')
def ray(x,y,ds,W,H,n=9):
    o=[]
    for dx,dy in ds:
        a,b=x+dx,y+dy;k=0
        while 0<=a<W and 0<=b<H and k<n:o.append((a,b));a+=dx;b+=dy;k+=1
    return o
D=[(1,1),(1,-1),(-1,1),(-1,-1)];O=[(1,0),(-1,0),(0,1),(0,-1)]
print('--antichess');v='antichess';fen,sq,par,dest=mk(v,8,8)
print(sf.legal_moves(v,'rnbqkbnr/p1pppppp/8/1p6/4P3/8/PPPP1PPP/RNBQKBNR w - - 0 1',[]))
t('rook must choose',dest([('R',3,4),('n',3,1),('b',6,4),('P',1,6)],3,4),[(3,1),(6,4)])
A=[('R',0,7),('p',1,3),('P',6,6),('p',6,1)];print((0,4) in dest(A,0,7));t('forced taking of offered rook',dest([('R',0,4),('p',1,3),('P',6,6),('p',6,1)],1,3,side='b'),[(0,4)])
t('king taken',dest([('K',4,5),('r',4,1),('P',1,1)],4,1,side='b'),[(4,5)])
print('promos',[m for m in sf.legal_moves(v,fen([('P',1,1),('r',6,5)]),[])])
end('nothing left',v,fen([('r',4,4)]),False);end('blocked',v,fen([('P',2,4),('p',2,3)]),False)
print('--atomic');v='atomic';fen,sq,par,dest=mk(v,8,8)
B=[('R',3,7),('n',3,3),('b',2,2),('r',4,2),('p',2,3),('P',4,4),('N',4,3),('K',7,7),('k',7,0)]
print('after blast',sf.get_fen(v,fen(B),[sq(3,7)+sq(3,3)]))
print('king cannot take',(5,4) in dest([('K',4,5),('n',5,4),('k',0,0)],4,5))
S='rnbqkbnr/pppppppp/8/6N1/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1';print('Nxf7',sf.get_fen(v,S,['g5f7']),sf.is_immediate_game_end(v,S,['g5f7']))
S2='rnbqkbnr/pppp1ppp/8/4p1N1/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1'
print('own king, want False',(4,5) in dest([('K',4,6),('R',0,5),('n',4,5),('k',7,0)],0,5))
T=[('K',4,4),('k',4,3),('r',0,4),('P',7,6)];print('touching: check?',sf.gives_check(v,fen(T),[]),len(sf.legal_moves(v,fen(T),[])),'pawn may move',len(dest(T,7,6)))
end('mate',v,fen([('k',6,0),('p',5,1),('p',6,1),('p',7,1),('R',3,0),('K',6,7)],'b'),True)
print('--janggi');v='janggi';fen,sq,par,dest=mk(v,9,10);KK=[('k',3,0),('K',5,9)]
t('king centre',dest([('K',4,8),('k',3,0)],4,8),[(3,7),(4,7),(5,7),(3,8),(5,8),(3,9),(4,9),(5,9)])
t('guard corner',dest([('K',4,9),('k',5,0),('A',3,7)],3,7),[(4,7),(3,8),(4,8)])
kk=[('k',4,0),('K',5,9),('p',4,4)]
t('rook outside',dest(kk+[('R',3,5)],3,5),ray(3,5,O,9,10))
print('rook palace diag',sorted(dest([('k',4,0),('K',5,9),('R',3,2)],3,2)))
t('horse',dest(KK+[('N',4,6)],4,6),[(3,4),(5,4),(3,8),(5,8),(2,5),(2,7),(6,5),(6,7)])
t('horse blocked',dest(KK+[('N',4,6),('P',4,5)],4,6),[(3,8),(5,8),(2,5),(2,7),(6,5),(6,7)])
E8=[(2,3),(6,3),(2,9),(6,9),(1,4),(7,4),(1,8),(7,8)]
t('elephant',dest(KK+[('B',4,6)],4,6),E8);t('elephant blocked',dest(KK+[('B',4,6),('p',5,4)],4,6),[e for e in E8 if e!=(6,3)])
t('cannon',dest(KK+[('C',2,9),('P',2,6),('n',2,2)],2,9),[(2,5),(2,4),(2,3),(2,2)])
t('cannon limits',dest(KK+[('C',6,8),('c',6,5),('p',6,2),('P',4,8),('c',1,8)],6,8),[(3,8),(2,8)])
t('soldier',dest(KK+[('P',4,6)],4,6),[(4,5),(3,6),(5,6)])
t('soldier palace',dest([('k',5,0),('K',4,9),('P',3,2)],3,2),[(4,1),(3,1),(2,2),(4,2)])
f=fen([('k',3,0),('K',4,8),('P',0,6)]);print('pass allowed',sq(4,8)*2 in sf.legal_moves(v,f,[]))
f=fen([('k',3,0),('K',4,8),('r',4,3)]);print('in check',sf.gives_check(v,f,[]),'pass allowed (want False)',sq(4,8)*2 in sf.legal_moves(v,f,[]))
F=[('k',4,1),('K',4,8),('N',4,5),('R',0,9),('r',8,0)];f=fen(F);m=sq(4,5)+sq(5,3);print('facing legal',m in sf.legal_moves(v,f,[]),'after pass',sf.is_immediate_game_end(v,f,[m,sq(4,1)*2]))
end('mate',v,fen([('k',4,0),('R',0,1),('R',8,0),('K',3,9)],'b'),True)
print('setups',len(sf.legal_moves(v,'rbna1anbr/4k4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/4K4/RBNA1ANBR w - - 0 1',[])))
print('--shogi');v='shogi';fen,sq,par,dest=mk(v,9,9);KK=[('k',0,0),('K',8,8)]
t('king',dest([('K',4,6),('k',0,0)],4,6),ray(4,6,O+D,9,9,1));t('rook',dest(KK+[('R',2,5),('s',6,5)],2,5),[(x,5) for x in(0,1,3,4,5,6)]+[(2,y) for y in range(9) if y!=5])
t('bishop',dest(KK+[('B',4,5)],4,5),ray(4,5,D,9,9))
t('gold',dest(KK+[('G',4,6)],4,6),[(3,5),(4,5),(5,5),(3,6),(5,6),(4,7)]);t('silver',dest(KK+[('S',4,6)],4,6),[(3,5),(4,5),(5,5),(3,7),(5,7)])
t('knight',dest(KK+[('N',4,6)],4,6),[(3,4),(5,4)]);t('lance',dest(KK+[('L',4,7)],4,7),[(4,y) for y in range(7)]);t('pawn',dest(KK+[('P',4,5),('p',4,4)],4,5),[(4,4)])
t('promoted silver',dest(KK+[('+S',3,2)],3,2),[(2,1),(3,1),(4,1),(2,2),(4,2),(3,3)])
t('dragon',dest(KK+[('+R',4,4)],4,4),ray(4,4,O,9,9)+ray(4,4,D,9,9,1));t('horse',dest([('k',1,0),('K',7,8),('+B',4,4)],4,4),ray(4,4,D,9,9)+ray(4,4,O,9,9,1))
lm=sf.legal_moves(v,fen(KK+[('S',3,3)]),[]);print('silver enters optional',[m for m in lm if m.startswith(sq(3,3)+sq(3,2))])
f=fen(KK+[('R',6,6),('s',6,3)]);print('capture to hand',sf.get_fen(v,f,[sq(6,6)+sq(6,3)]))
lm=sf.legal_moves(v,fen(KK+[('P',2,6)],hand='P'),[]);print('nifu blocked',not any('P@'+sq(2,y) in lm for y in range(9)),'last row blocked',not any('P@'+sq(x,0) in lm for x in range(9)),'elsewhere ok','P@'+sq(6,4) in lm)
M=[('k',4,0),('l',3,0),('l',5,0),('G',4,2),('K',8,8)];lm=sf.legal_moves(v,fen(M,hand='PS'),[]);print('pawn drop mate blocked','P@'+sq(4,1) not in lm);end('it would be mate',v,fen(M+[('P',4,1)],'b'),True)
end('gold mate',v,fen([('k',4,0),('G',4,1),('P',4,2),('K',8,8)],'b'),True)
print('--chaturanga');v='chaturanga';fen,sq,par,dest=mk(v,8,8);KK=[('k',7,0),('K',7,7)]
t('king',dest([('K',4,5),('k',0,0)],4,5),ray(4,5,O+D,8,8,1));t('rook',dest([('k',0,0),('K',7,7),('R',2,5),('n',6,4)],2,5),ray(2,5,O,8,8))
J=[('P',3,4),('p',5,4),('P',3,6),('P',5,6)]
E4=[(2,3),(6,3),(2,7),(6,7)];t('elephant',dest(KK+[('B',4,5)],4,5),E4);t('elephant jumps',dest(KK+[('B',4,5)]+J,4,5),E4)
r={(2,7)};q=[(2,7)]
while q:
    x,y=q.pop()
    for dx,dy in product((-2,2),(-2,2)):
        a=(x+dx,y+dy)
        if 0<=a[0]<8 and 0<=a[1]<8 and a not in r:r.add(a);q.append(a)
print('elephant squares from c1',len(r))
t('minister',dest(KK+[('Q',3,5)],3,5),ray(3,5,D,8,8,1));t('soldier',dest(KK+[('P',4,6)],4,6),[(4,5)]);t('soldier takes',dest(KK+[('P',4,5),('p',5,4),('n',4,4)],4,5),[(5,4)])
print('promo',[m for m in sf.legal_moves(v,fen(KK+[('P',2,1)]),[]) if m.startswith(sq(2,1))])
end('mate',v,fen([('k',4,0),('R',0,1),('R',7,0),('K',4,7)],'b'),True);end('stalemate',v,fen([('k',0,0),('K',2,1),('Q',1,2)],'b'),False)
f=fen([('K',2,6),('R',7,7),('k',5,1)]);seq=[sq(2,6)+sq(2,5),sq(5,1)+sq(5,2),sq(2,5)+sq(2,6),sq(5,2)+sq(5,1)]
print('repeat',[sf.is_optional_game_end(v,f,seq*n) for n in(1,2)])
