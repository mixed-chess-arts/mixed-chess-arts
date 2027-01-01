// The Opera Game. Times are in beats (1 beat = .625 s) from the start of the main part.
export const END=250;
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
export const MOVES=[[22,'e2e4'],[23.4,'e7e5'],[24.8,'g1f3'],[26.2,'d7d6'],[27.6,'d2d4'],[29.4,'c8g4'],
 [38,'d4e5'],[41.5,'g4f3'],[43,'d1f3'],[44.5,'d6e5'],[54,'f1c4'],[59,'g8f6'],[62,'f3b3'],[70,'d8e7'],
 [81.5,'b1c3'],[84,'c7c6'],[88,'c1g5'],[98,'b7b5'],[106,'c3b5'],[114,'c6b5'],[116.5,'c4b5'],[119,'b8d7'],
 [127,'e1c1'],[134,'a8d8'],[143,'d1d7'],[146,'d8d7'],[151,'h1d1'],[159,'e7e6'],
 [170,'b5d7'],[172.5,'f6d7'],[188,'b3b8'],[195,'d7b8'],[207,'d1d8']];
const sq=s=>[s.charCodeAt(0)-97,8-+s[1]];
export const PIECES=[];
START.split('/').forEach((r,y)=>{let x=0;for(const c of r){if(c>='1'&&c<='8'){x+=+c;continue}PIECES.push({c,x,y,in:/p/i.test(c)?6.4+x*.12:5+Math.abs(x-3.5)*.25,drop:true,ev:[],cx:x,cy:y});x++}});
const at=(x,y)=>PIECES.find(p=>p.out==null&&p.cx===x&&p.cy===y);
for(const [b,m] of MOVES){const [a,c]=sq(m),[d,e]=sq(m.slice(2)),p=at(a,c),v=at(d,e);if(!p)throw Error(m);if(v)v.out=b;p.ev.push(v?[b,d,e,'cap']:[b,d,e]);p.cx=d;p.cy=e;
 if(m==='e1c1'){const r=at(0,7);r.ev.push([b+.5,3,7]);r.cx=3}}
export const BOARD={a:0,b:END/4,pieces:PIECES,
 dash:[[30.2,36.5,'M6.5 4.5L3.5 7.5'],[55,58.6,'M2.5 4.5L5.5 1.5'],[63.2,69,'M1.5 5.5L5.5 1.5'],[65.6,69,'M1.5 5.1V1.9'],[76,80,'M1.5 5.1V1.9'],[89.5,95.5,'M6.5 3.5L4.5 1.5'],
  [128.4,133.4,'M3.5 7.1V1.9'],[152,157,'M3.5 7.1V1.9'],[208.2,226,'M3.5 7.1V.9'],[208.8,226,'M6.5 3.5L3.8 .8']],
 ring:[[55.2,58.6,5,1],[63.4,69,5,1],[65.8,69,1,1],[76.2,80,1,1],[99,105,2,4],[107,113.4,1,3],[120,125.4,4,0],[128.6,133.4,3,1],[161,167.5,5,0],[161.4,167.5,7,0],[208,226,4,0],[230.5,237.6,5,0],[230.9,237.6,7,0]],
 cross:[[210,226,3,1],[210.3,226,4,1]]};
// text cards: from, to (beats), move, heading, lines [from,to,text] in beats after "from"
const T=(a,b,big,small,tags=[])=>({a,b,big,small,tags});
export const TEXT=[
 T(4,20,'Paris, 1858',[[.6,5.6,'A private box at the opera.'],[5.6,16,'Paul Morphy, 21, plays White against a duke and a count. They can talk over every move.']]),
 T(20,36.5,'The first mistake',[[.6,9.6,'Both sides fight for the centre.'],[9.6,16.5,'Black pins the knight. It looks active, but it comes too early.']],[[2,'1. e4'],[3.4,'1. e4 e5'],[4.8,'2. Nf3'],[6.2,'2. Nf3 d6'],[7.6,'3. d4'],[9.4,'3. d4 Bg4']]),
 T(36.5,52.5,'The bishop has to go',[[.6,8.6,'Black can\'t simply take back. That loses a pawn, so they give up the bishop.'],[8.6,16,'Now White\'s queen is out, and Black has no pieces in play.']],[[1.5,'4. dxe5'],[5,'4. dxe5 Bxf3'],[6.5,'5. Qxf3'],[8,'5. Qxf3 dxe5']]),
 T(52.5,72.5,'A double threat',[[.6,9,'First, queen and bishop threaten mate on f7. Black\'s knight blocks.'],[9,20,'So the queen slides across. She hits f7 and b7 together.']],[[1.5,'6. Bc4'],[6.5,'6. Bc4 Nf6'],[9.5,'7. Qb3'],[17.5,'7. Qb3 Qe7']]),
 T(72.5,96.5,'He says no to a pawn',[[.6,8.4,'He could take on b7. But then Black can trade queens and hang on.'],[8.4,15,'He brings out another piece instead.'],[15,24,'And another. This one pins the knight in front of the queen.']],[[9,'8. Nc3'],[11.5,'8. Nc3 c6'],[15.5,'9. Bg5']]),
 T(96.5,125.5,'The first gift',[[.6,8.6,'Black attacks the bishop and expects it to back off.'],[8.6,16.4,'It stays. Morphy offers his knight for the pawn.'],[16.4,23,'Taking it is the move that loses the game.'],[23,29,'Black\'s king is stuck in the middle.']],[[1.5,'9... b5'],[9.5,'10. Nxb5'],[17.5,'10. Nxb5 cxb5'],[20,'11. Bxb5+'],[22.5,'11. Bxb5+ Nbd7']]),
 T(125.5,141.5,'The rook joins in',[[.6,8,'Castling puts a rook straight onto the pinned knight.'],[8,16,'Black brings a rook to defend it.']],[[1.5,'12. O-O-O'],[8.5,'12. O-O-O Rd8']]),
 T(141.5,168,'He trades down to win',[[.6,8.6,'A rook for a knight. Normally that\'s a bad deal.'],[8.6,17,'But his other rook takes its place. Every white piece is now working.'],[17,26.5,'Black still has a bishop and a rook at home.']],[[1.5,'13. Rxd7'],[4.5,'13. Rxd7 Rxd7'],[9.5,'14. Rd1'],[17.5,'14. Rd1 Qe6']]),
 T(168,185,'Can you see it?',[[.6,7,'One more trade on d7.'],[7,17,'White to move. There\'s a forced checkmate here.']],[[2,'15. Bxd7+'],[4.5,'15. Bxd7+ Nxd7']]),
 T(185,205,'The last gift',[[1.6,9,'He gives away his queen.'],[9,20,'The knight must take. Black has no other legal move.']],[[3,'16. Qb8+'],[10,'16. Qb8+ Nxb8']]),
 T(205,228,'Checkmate',[[2.4,11,'The rook gives check, and the bishop guards it.'],[11,23,'Apart from his king and pawns, they were the only pieces Morphy had left.']],[[2,'17. Rd8#']]),
 T(228,250,'Why it\'s still famous',[[.6,10,'Morphy used every piece. Black finished with two that never moved.'],[10,22,'So before you attack, get everyone into the game.']])];
