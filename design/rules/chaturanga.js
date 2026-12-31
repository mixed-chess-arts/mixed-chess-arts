import {fromFen,ray,O,D} from './util.js';
const E4=[[2,3],[6,3],[2,7],[6,7]];
export const END=33;
export const SCENES=[
 {a:1,b:3,big:'Pieces sit on the squares',small:[[1,4,'Eight by eight, all one colour.'],[4,8,'The crosses come from an older game. They change nothing.']]},
 {a:3,b:6,big:'Sixteen pieces each',small:[[.6,6,'White moves first. Trap the enemy king to win.'],[6,12,'Each king stands opposite the other. So do the ministers.']],pieces:fromFen('rnemkenr/pppppppp/8/8/8/8/PPPPPPPP/RNEMKENR',(c,x)=>({in:/p/i.test(c)?1.6+x*.14:Math.abs(x-3.5)*.3,drop:true,dim:/[km]/i.test(c)?null:6.2}))},
 {a:6,b:8,icon:'K',big:'King',small:[[.5,8,'One square in any direction. No castling.']],pieces:[{c:'K',x:4,y:5,ev:[[5.5,5,4]]}],dots:[[1,4.8,ray(4,5,[...O,...D],8,8,1)]]},
 {a:8,b:10,icon:'R',big:'Rook',small:[[.5,8,'Any distance in a straight line. By far the strongest piece.']],pieces:[{c:'n',x:6,y:5,out:5.5},{c:'R',x:2,y:5,ev:[[5.5,6,5,'cap']]}],dots:[[1,4.8,ray(2,5,O).filter(([x,y])=>x<6)]]},
 {a:10,b:12.5,icon:'N',big:'Horse',small:[[.5,10,'Two squares straight, then one to the side. It jumps, just like a chess knight.']],pieces:[{c:'N',x:3,y:4,ev:[[7,4,2]]}],lines:[[1.2,4.4,'M3.5 4.5V2.5H4.5']],dots:[[2.4,6.2,[[2,2],[4,2],[1,3],[5,3],[1,5],[5,5],[2,6],[4,6]]]]},
 {a:12.5,b:16,icon:'E',big:'Elephant',small:[[.5,5,'Exactly two squares diagonally.'],[5,9.6,'It jumps, so nothing can block it.'],[9.6,14,'Each elephant can only ever reach eight squares.']],
  pieces:[{c:'E',x:4,y:5,ev:[[8.6,6,3]],out:9.8},{c:'P',x:5,y:4,in:5.4,drop:true,out:9.8},{c:'p',x:3,y:4,in:5.8,drop:true,out:9.8},{c:'E',x:2,y:7,in:10.2}],dots:[[1,7.8,E4],[10.4,13.6,[[0,5],[4,5],[2,3],[6,3],[6,7],[0,1],[4,1]]]]},
 {a:16,b:18,icon:'M',big:'Minister',small:[[.5,8,'One square diagonally. It grew into the modern queen.']],pieces:[{c:'M',x:3,y:5,ev:[[5.5,4,4]]}],dots:[[1,4.8,ray(3,5,D,8,8,1)]]},
 {a:18,b:21,icon:'P',big:'Soldier',small:[[.5,5.4,'One square forward. There is no double step.'],[5.4,12,'It captures one square diagonally forward.']],pieces:[{c:'P',x:4,y:6,ev:[[3.6,4,5],[9.6,5,4,'cap']]},{c:'p',x:5,y:4,in:5.8,drop:true,out:9.6}],dots:[[1,2.8,[[4,5]]]],ring:[[6.8,8.8,5,4]]},
 {a:21,b:23.5,icon:'P',big:'Reach the far side',small:[[.5,10,'A soldier becomes a minister. There is no other choice.']],pieces:[{c:'P',x:2,y:1,ev:[[3,2,0]],out:5},{c:'M',x:2,y:0,in:5,drop:true}],dots:[[.8,2.4,[[2,0]]]]},
 {a:23.5,b:25.5,big:'Checkmate wins',small:[[.5,8,'The king is attacked and has no way out.']],pieces:[{c:'k',x:4,y:0},{c:'R',x:0,y:1},{c:'K',x:4,y:7},{c:'R',x:7,y:5,ev:[[3,7,0]]}],dash:[[3.3,7.7,'M6.9 .5H5.1M1.1 1.5H7.4']],cross:[[4,7.7,3,0],[4,7.7,5,0],[4.2,7.7,4,1]]},
 {a:25.5,b:28,big:'Stalemate wins too',small:[[.5,10,'No check here, but Black has no legal move, so Black loses.']],pieces:[{c:'k',x:0,y:0},{c:'K',x:2,y:1},{c:'M',x:2,y:3,ev:[[3,1,2]]}],cross:[[4,9.6,1,0],[4.3,9.6,0,1],[4.6,9.6,1,1]]},
 {a:28,b:30,big:'A lone king fights on',small:[[.5,8,'Losing every other piece doesn\'t end the game.']],pieces:[{c:'k',x:5,y:1,ev:[[5.5,5,2]]},{c:'n',x:2,y:3,out:3},{c:'R',x:2,y:6,ev:[[3,2,3,'cap']]},{c:'K',x:6,y:6}]},
 {a:30,b:33,big:'Two ways to draw',small:[[.5,5,'The same position three times.'],[5,12,'Seventy moves each with no capture and no soldier move.']],pieces:[{c:'K',x:2,y:6,ev:[[2,2,5],[3.4,2,6],[6.5,2,5]]},{c:'R',x:7,y:7},{c:'k',x:5,y:1,ev:[[2.7,5,2],[4.1,5,1],[7.2,5,2]]},{c:'r',x:0,y:0}]},
];
