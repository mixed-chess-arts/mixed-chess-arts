// Puzzle Shorts. Times in beats (.625 s). One entry per video; Puzzle in index.jsx draws them all.
const sq=s=>[s.charCodeAt(0)-97,8-+s[1]],mid=s=>{const [x,y]=sq(s);return `${x+.5} ${y+.5}`},line=(a,b)=>`M${mid(a)}L${mid(b)}`;
const setup=(fen,moves)=>{const P=[];fen.split(' ')[0].split('/').forEach((r,y)=>{let x=0;for(const c of r){if(c>='1'&&c<='8'){x+=+c;continue}P.push({c,x,y,in:-9,ev:[],cx:x,cy:y});x++}});
 const at=(x,y)=>P.find(p=>p.out==null&&p.cx===x&&p.cy===y);
 for(const [b,m] of moves){const [x,y]=sq(m),[u,v]=sq(m.slice(2)),p=at(x,y),k=at(u,v);if(!p)throw Error(m);if(k)k.out=b;p.ev.push(k?[b,u,v,'cap']:[b,u,v]);p.cx=u;p.cy=v}return P};
export const PUZZLES={
 Chess1:{game:'Chess',n:1,source:'Lichess c3lVx',think:[4,20],end:54,
  pieces:setup('2bqrbk1/1ppp1ppp/4r3/p3n2Q/2P1N3/1P2P3/PBB2PPP/R3K2R',[[29.5,'e4f6'],[36,'g7f6'],[41.5,'h5h7']]),
  dash:[[21,27.4,line('h5','h7')],[23.4,27.4,line('c2','e4')],[30,35,line('c2','h7')],[43,70,line('c2','h7')]],
  ring:[[21.2,27.4,...sq('h7')],[23.8,27.4,...sq('e4')],[42.2,70,...sq('g8')]],
  tags:[[28.5,'1. Nf6+'],[35,'1. Nf6+ gxf6'],[40.5,'2. Qxh7#']],
  text:[[-3,20.2,'Checkmate in two',[[-3,12,'White to move. What do you play first?'],[12,20.2,'Pause if you want longer.']]],
   [20.2,27.8,'The queen wants h7',[[.6,7.6,'But White\'s own knight blocks the bishop that would protect her.']]],
   [27.8,40,'Give up the knight',[[.6,6.6,'It gives check, and the bishop\'s path is open.'],[6.6,12.2,'The pawn takes. Black\'s three other replies lose the same way.']]],
   [40,49,'Checkmate',[[1.2,9,'The bishop protects the queen, so the king can\'t take her.']]],
   [49,70,'Did you find it?',[[.4,21,'Tell me how long it took you.']]]]}};
