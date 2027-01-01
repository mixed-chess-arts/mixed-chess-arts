// Script for the xiangqi video. a/b are bars, everything inside a scene is in beats (4 per bar). x 0-8, y 0-9 from the top.
const FEN='rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR';
const start=[];
FEN.split('/').forEach((r,y)=>{let x=0;for(const c of r){if(c>='1'&&c<='9'){x+=+c;continue}
 const o=[0,9].includes(y)?Math.abs(x-4)*.27:[2,7].includes(y)?1.5:2+Math.abs(x-4)*.17;
 start.push({c,x,y,in:o,drop:true,dim:/[ka]/i.test(c)?null:8});x++}});
const row=(y,x0,x1)=>{const r=[];for(let x=x0;x<=x1;x++)r.push([x,y]);return r};
const col=(x,y0,y1)=>{const r=[];for(let y=y0;y<=y1;y++)r.push([x,y]);return r};
const H=[[2,5],[2,7],[6,5],[6,7],[3,8],[5,8]],HB=[[3,4],[5,4]];
export const END=41;
export const SCENES=[
 {a:1,b:3,big:'Pieces sit on the lines',small:[[1,4,'Nine lines by ten.'],[4,8,'The gap in the middle is the river.']],river:[[4,7.7]]},
 {a:3,b:7,parts:[[0,7.6,'Sixteen pieces each',[[.6,7.6,'Trap the enemy king to win.']]],[8,16,'The palace',[[8.4,16,'The king and his two guards never leave it.']]]],pieces:start,palace:[[8,15.6,0],[8,15.6,7]]},
 {a:7,b:9,icon:'K',big:'King',small:[[.5,8,'One step: up, down or sideways.']],palace:[[0,7.7,7]],
  pieces:[{c:'K',x:4,y:8,ev:[[5,5,8]]}],dots:[[1.2,4.6,[[4,7],[4,9],[3,8],[5,8]]]]},
 {a:9,b:11,icon:'A',big:'Guard',small:[[.5,8,'One step diagonally, inside the palace.']],palace:[[0,7.7,7]],
  pieces:[{c:'A',x:4,y:8,ev:[[5,5,7]]}],dots:[[1.2,4.6,[[3,7],[5,7],[3,9],[5,9]]]]},
 {a:11,b:15,icon:'B',big:'Elephant',small:[[.5,6,'Exactly two points diagonally.'],[6,10.5,'It can never cross the river.'],[10.5,16,'Block the point in between, and that move is gone.']],
  pieces:[{c:'B',x:2,y:9,ev:[[4,4,7]]},{c:'p',x:5,y:6,in:11.4,drop:true}],river:[[6,10.4]],
  dots:[[1.2,3.6,[[0,7],[4,7]]],[5.6,15.6,[[2,5],[2,9],[6,9]]],[5.6,12,[[6,5]]]],cross:[[12,15.6,6,5]]},
 {a:15,b:19,icon:'N',big:'Horse',small:[[.5,8,'One point straight, then one diagonally outward.'],[8,16,'It can\'t jump. Block the first step, and those moves are gone.']],
  pieces:[{c:'N',x:4,y:6},{c:'P',x:4,y:5,in:9,drop:true}],lines:[[1.2,4,'M4.5 6.5V5.5L5.5 4.5']],
  dots:[[2.4,15.6,H],[2.4,10,HB]],cross:[[10,15.6,3,4],[10,15.6,5,4]]},
 {a:19,b:21,icon:'R',big:'Rook',small:[[.5,8,'Any distance in a straight line. The strongest piece.']],
  pieces:[{c:'n',x:7,y:6,out:5},{c:'R',x:2,y:6,ev:[[5,7,6,'cap']]}],dots:[[1,4.4,[...row(6,0,1),...row(6,3,6),...col(2,0,5),...col(2,7,9)]]]},
 {a:21,b:26,icon:'C',parts:[[0,6.6,'Cannon',[[.5,6.6,'It moves just like the rook.']]],[7,15.4,'To capture, it must jump',[[7.4,15.4,'Exactly one piece, yours or theirs.']]],[15.8,20,'But look first',[[16.1,20,'The rook takes it straight back.']]]],
  pieces:[{c:'c',x:7,y:2,in:.3},{c:'n',x:7,y:0,in:.3,out:13},{c:'r',x:8,y:0,in:.3,ev:[[18,7,0,'cap']]},{c:'C',x:7,y:7,out:18,ev:[[13,7,0,'cap']]}],
  dots:[[1.2,6.4,[...col(7,3,6),...col(7,8,9),...row(7,0,6),[8,7]]]],dash:[[8,12.9,'M7.5 6.9V1.1']],ring:[[8.6,12.9,7,2]]},
 {a:26,b:30,icon:'P',big:'Soldier',small:[[.5,5,'One step forward at a time.'],[5,11.5,'Past the river, it can also step sideways.'],[11.5,16,'Never backwards. It captures the same way it moves.']],
  pieces:[{c:'P',x:4,y:6,ev:[[3,4,5],[6,4,4],[10,5,4],[13,5,3,'cap']]},{c:'n',x:5,y:3,in:11.6,drop:true,out:13}],river:[[4.8,7.6]],
  dots:[[1,2.6,[[4,5]]],[7,9.6,[[4,3],[3,4],[5,4]]]]},
 {a:30,b:34,big:'The kings can never face each other',small:[[1,7.6,'Not on an open line, with nothing in between.'],[7.6,16,'So this horse is stuck. Any move would open the line.']],
  pieces:[{c:'k',x:4,y:0},{c:'K',x:4,y:9},{c:'N',x:4,y:5,in:4,drop:true,ev:[[10,5,3],[12.4,4,5,'back']]}],
  dash:[[1.2,3.8,'M4.5 1.1V8.9'],[9.6,12.2,'M4.5 1.1V8.9']],cross:[[1.8,3.8,4,4.5],[10.2,12.2,4,4.5]]},
 {a:34,b:36,big:'Checkmate wins',small:[[.5,8,'The king is attacked and has no way out.']],
  pieces:[{c:'k',x:4,y:0},{c:'R',x:0,y:1},{c:'K',x:3,y:9},{c:'R',x:8,y:5,ev:[[3,8,0,'cap']]}],
  dash:[[3.3,7.7,'M7.9 .5H5.1M1.1 1.5H8.4']],cross:[[4,7.7,3,0],[4,7.7,5,0],[4.2,7.7,4,1]]},
 {a:36,b:38.5,big:'Stalemate wins too',small:[[.5,10,'No check here, but Black has no legal move, so Black loses.']],
  pieces:[{c:'k',x:3,y:0},{c:'K',x:4,y:9},{c:'P',x:3,y:3,ev:[[3,3,2]]}],
  dash:[[4,9.6,'M4.5 8.9V.9']],cross:[[4,9.6,4,0],[4.6,9.6,3,1]]},
 {a:38.5,b:41,big:'No endless checks',small:[[.5,10,'Keep repeating the same check, and you lose.']],
  pieces:[{c:'k',x:4,y:0,ev:[[2.5,4,1],[4.5,4,0],[6.5,4,1],[8.5,4,0]]},{c:'K',x:3,y:9},{c:'R',x:8,y:5,ev:[[1.5,8,0],[3.5,8,1],[5.5,8,0],[7.5,8,1]]}]},
];
