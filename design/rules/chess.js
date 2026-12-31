const FEN='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
const start=[];
FEN.split('/').forEach((r,y)=>{let x=0;for(const c of r){if(c>='1'&&c<='8'){x+=+c;continue}
 start.push({c,x,y,in:/p/i.test(c)?1.6+x*.14:Math.abs(x-3.5)*.3,drop:true,dim:/q/i.test(c)?null:6.2});x++}});
const row=(y,a,b)=>{const r=[];for(let x=a;x<=b;x++)r.push([x,y]);return r};
const col=(x,a,b)=>{const r=[];for(let y=a;y<=b;y++)r.push([x,y]);return r};
const ray=(x,y,ds)=>{const o=[];for(let n=1;n<8;n++)for(const [dx,dy] of ds){const a=x+dx*n,b=y+dy*n;if(a>=0&&a<8&&b>=0&&b<8)o.push([a,b])}return o};
const D=[[1,1],[1,-1],[-1,1],[-1,-1]],O=[[1,0],[-1,0],[0,1],[0,-1]];
const N=[[4,2],[2,2],[1,3],[5,3],[1,5],[5,5],[2,6],[4,6]];
const crowd=[['P',2,5],['p',3,3],['P',4,5],['p',2,3],['P',3,5],['p',4,3],['P',2,4],['P',4,4]].map(([c,x,y],i)=>({c,x,y,in:7+i*.2,drop:true}));
export const END=46;
export const SCENES=[
 {a:1,b:3,big:'Pieces sit on the squares',small:[[1,4,'Eight by eight.'],[4,8,'The right-hand corner nearest you is a light square.']],ring:[[4.3,7.6,7,7,.36],[4.6,7.6,0,0,.36]]},
 {a:3,b:6,big:'Sixteen pieces each',small:[[.6,6,'White moves first. Trap the enemy king to win.'],[6,12,'Each queen starts on her own colour.']],pieces:start},
 {a:6,b:8,icon:'R',big:'Rook',small:[[.5,8,'Any distance in a straight line.']],pieces:[{c:'n',x:6,y:5,out:5.5},{c:'R',x:2,y:5,ev:[[5.5,6,5,'cap']]}],dots:[[1,4.8,[...row(5,0,1),...row(5,3,5),...col(2,0,4),...col(2,6,7)]]]},
 {a:8,b:11,icon:'B',big:'Bishop',small:[[.5,6,'Any distance diagonally.'],[6,12,'So it stays on one colour for the whole game.']],pieces:[{c:'B',x:3,y:5,ev:[[5.5,6,2],[8,4,0],[10,1,3]]}],dots:[[1,4.6,ray(3,5,D)]]},
 {a:11,b:13,icon:'Q',big:'Queen',small:[[.5,8,'Rook and bishop combined. The strongest piece.']],pieces:[{c:'Q',x:3,y:4,ev:[[6,6,1]]}],dots:[[1,5.2,ray(3,4,[...O,...D])]]},
 {a:13,b:16,icon:'N',big:'Knight',small:[[.5,6.4,'Two squares straight, then one to the side.'],[6.4,12,'The only piece that can jump over others.']],pieces:[...crowd,{c:'N',x:3,y:4,ev:[[10,4,2]]}],lines:[[1.2,4.4,'M3.5 4.5V2.5H4.5']],dots:[[2.4,9.2,N]]},
 {a:16,b:18.5,icon:'K',big:'King',small:[[.5,5,'One square in any direction.'],[5,10,'But never onto a square under attack.']],pieces:[{c:'K',x:4,y:6},{c:'r',x:3,y:1,in:5,drop:true}],
  dots:[[1,9.6,[[4,5],[5,5],[5,6],[4,7],[5,7]]],[1,5.6,[[3,5],[3,6],[3,7]]]],dash:[[5.4,9.6,'M3.5 2.1V8']],cross:[[5.6,9.6,3,5],[5.6,9.6,3,6],[5.6,9.6,3,7]]},
 {a:18.5,b:22.5,icon:'P',big:'Pawn',small:[[.5,6,'One square forward, or two on its first move.'],[6,11.4,'It captures one square diagonally forward.'],[11.4,16,'It can\'t take what is straight ahead, and it never goes back.']],
  pieces:[{c:'p',x:5,y:3,in:6.4,drop:true,out:14.5},{c:'n',x:4,y:3,in:6.8,drop:true},{c:'P',x:4,y:6,ev:[[4.5,4,4],[14.5,5,3,'cap']]}],dots:[[1,3.8,[[4,5],[4,4]]]],ring:[[8,13.6,5,3]],cross:[[8.4,13.6,3.6,2.62]]},
 {a:22.5,b:25.5,icon:'P',big:'Reach the far side',small:[[.5,5,'And your pawn must become a better piece.'],[5,12,'A queen, rook, bishop or knight. Almost always a queen.']],pieces:[{c:'P',x:5,y:1,ev:[[3,5,0]],out:6},{c:'Q',x:5,y:0,in:6,drop:true,ev:[[10,2,3]]}],dots:[[.8,2.4,[[5,0]]]]},
 {a:25.5,b:28.5,icon:'K',big:'Castling',small:[[.5,6,'The king moves two squares, and the rook hops over.'],[6,12,'Only if neither has moved, with nothing in between.']],pieces:[{c:'K',x:4,y:7,ev:[[3,6,7]]},{c:'R',x:7,y:7,ev:[[4.5,5,7]]},{c:'R',x:0,y:7}]},
 {a:28.5,b:31,icon:'K',big:'Castling',small:[[.5,10,'You can\'t castle out of check, through it, or into it.']],pieces:[{c:'K',x:4,y:7},{c:'R',x:7,y:7},{c:'r',x:5,y:1,in:2,drop:true}],dash:[[2.6,9.6,'M5.5 2.1V8']],cross:[[3.4,9.6,5,7]]},
 {a:31,b:35,icon:'P',big:'En passant',small:[[.5,6.4,'A pawn steps two squares and lands beside yours.'],[6.4,11.4,'You can take it as if it had moved only one.'],[11.4,16,'But only on your very next move.']],pieces:[{c:'p',x:3,y:1,ev:[[4,3,3]],out:9.5},{c:'P',x:4,y:3,ev:[[9.5,3,2,'cap']]}],ring:[[6.6,8.8,3,2]]},
 {a:35,b:38,big:'Check',small:[[.5,5,'Your king is attacked. You must stop it now.'],[5,12,'Move away, block it, or take the attacker.']],
  pieces:[{c:'K',x:4,y:7},{c:'B',x:2,y:5},{c:'r',x:1,y:1,ev:[[2.5,4,1]],out:10},{c:'R',x:7,y:1,ev:[[10,4,1,'cap']]}],dash:[[2.9,9.3,'M4.5 2.1V6.9']],dots:[[5.4,9.3,[[3,7],[5,7],[3,6],[5,6]]]],ring:[[6.6,9.3,4,3],[7.8,9.3,4,1]]},
 {a:38,b:40,big:'Checkmate wins',small:[[.5,8,'The king is attacked and has no way out.']],pieces:[{c:'k',x:6,y:0},{c:'p',x:5,y:1},{c:'p',x:6,y:1},{c:'p',x:7,y:1},{c:'K',x:6,y:7},{c:'R',x:3,y:7,ev:[[3,3,0,'cap']]}],dash:[[3.3,7.7,'M4.1 .5H5.9']],cross:[[4,7.7,5,0],[4,7.7,7,0]]},
 {a:40,b:42.5,big:'Stalemate is a draw',small:[[.5,10,'Black is not in check, but has no legal move. Nobody wins.']],pieces:[{c:'k',x:7,y:0},{c:'K',x:1,y:7},{c:'Q',x:2,y:6,ev:[[3,6,2]]}],cross:[[4,9.6,6,0],[4.3,9.6,6,1],[4.6,9.6,7,1]]},
 {a:42.5,b:46,big:'More ways to draw',small:[[.5,4.6,'The same position three times.'],[4.6,9.6,'Fifty moves each with no capture or pawn move.'],[9.6,14,'Too few pieces left to checkmate.']],
  pieces:[{c:'K',x:2,y:6,ev:[[2,2,5],[3.4,2,6],[6,2,5]]},{c:'B',x:3,y:6,in:9.8,drop:true},{c:'k',x:5,y:1,ev:[[2.7,5,2],[4.1,5,1],[6.8,5,2]]}]},
];
