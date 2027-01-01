import {fromFen,ray,row,col,O,D} from './util.js';
const G=(x,y)=>[[x-1,y-1],[x,y-1],[x+1,y-1],[x-1,y],[x+1,y],[x,y+1]];
const HX=9.35;
export const END=47;
export const SCENES=[
 {a:1,b:3,big:'Pieces sit on the squares',small:[[1,8,'Nine by nine, all one colour.']]},
 {a:3,b:6,big:'Twenty pieces each',small:[[.6,5.4,'Trap the enemy king to win.'],[5.4,12,'On real sets, both sides are the same colour. The point shows who owns it.']],pieces:fromFen('lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL',(c,x,y)=>({in:[0,8].includes(y)?Math.abs(x-4)*.27:[1,7].includes(y)?1.5:2+Math.abs(x-4)*.17,drop:true}))},
 {a:6,b:8,icon:'K',big:'King',small:[[.5,8,'One square in any direction.']],pieces:[{c:'K',x:4,y:6,ev:[[5.5,5,5]]}],dots:[[1,4.8,ray(4,6,[...O,...D],9,9,1)]]},
 {a:8,b:10,icon:'R',big:'Rook',small:[[.5,8,'Any distance in a straight line. You only get one.']],pieces:[{c:'s',x:6,y:5,out:5.5},{c:'R',x:2,y:5,ev:[[5.5,6,5,'cap']]}],dots:[[1,4.8,[...row(5,0,1),...row(5,3,5),...col(2,0,4),...col(2,6,8)]]]},
 {a:10,b:12,icon:'B',big:'Bishop',small:[[.5,8,'Any distance diagonally. You only get one.']],pieces:[{c:'B',x:4,y:5,ev:[[5.5,7,2]]}],dots:[[1,4.8,ray(4,5,D,9,9)]]},
 {a:12,b:14.5,icon:'G',big:'Gold',small:[[.5,10,'One square in any direction, except diagonally back.']],pieces:[{c:'G',x:4,y:5,ev:[[7,4,4]]}],dots:[[1,6.2,G(4,5)]]},
 {a:14.5,b:17,icon:'S',big:'Silver',small:[[.5,10,'One square diagonally, or straight forward.']],pieces:[{c:'S',x:4,y:5,ev:[[7,5,4]]}],dots:[[1,6.2,[[3,4],[4,4],[5,4],[3,6],[5,6]]]]},
 {a:17,b:19.5,icon:'N',big:'Knight',small:[[.5,10,'Two forward, one sideways. It jumps, but never goes back.']],pieces:[{c:'N',x:4,y:6,ev:[[7,5,4]]},{c:'P',x:4,y:5}],lines:[[1.2,4.2,'M4.5 6.5V4.5H5.5']],dots:[[2.2,6.2,[[3,4],[5,4]]]]},
 {a:19.5,b:21.5,icon:'L',big:'Lance',small:[[.5,8,'Any distance, but only straight forward.']],pieces:[{c:'L',x:4,y:7,ev:[[5.5,4,2]]}],dots:[[1,4.8,col(4,0,6)]]},
 {a:21.5,b:23.5,icon:'P',big:'Pawn',small:[[.5,8,'One square forward. It captures straight ahead too.']],pieces:[{c:'p',x:4,y:4,out:5},{c:'P',x:4,y:5,ev:[[5,4,4,'cap']]}],dots:[[1,2.6,[]]],ring:[[1.6,4,4,4]]},
 {a:23.5,b:29,big:'Promotion',small:[[.5,7,'The last three rows are your promotion zone.'],[7,14.4,'Move into it, within it or out of it, and you may flip the piece. If it would be stuck, you must.'],[14.4,22,'A silver, knight, lance or pawn becomes a gold.']],zone:[[1.2,21.6,0,3]],
  pieces:[{c:'S',x:3,y:3,ev:[[8.5,3,2]],out:10.5},{c:'+S',x:3,y:2,in:10.5,drop:true},{c:'P',x:6,y:3,ev:[[13.8,6,2]],out:15},{c:'+P',x:6,y:2,in:15,drop:true}],dots:[[16,21.6,[...G(3,2),...G(6,2)]]]},
 {a:29,b:31.5,icon:'+R',big:'Dragon',small:[[.5,10,'A promoted rook also moves one square diagonally.']],pieces:[{c:'+R',x:4,y:4}],dots:[[1,9.6,ray(4,4,O,9,9)],[3.4,9.6,ray(4,4,D,9,9,1)]]},
 {a:31.5,b:34,icon:'+B',big:'Dragon horse',small:[[.5,10,'A promoted bishop also moves one square straight.']],pieces:[{c:'+B',x:4,y:4}],dots:[[1,9.6,ray(4,4,D,9,9)],[3.4,9.6,ray(4,4,O,9,9,1)]]},
 {a:34,b:38,big:'Captures change sides',small:[[.5,5.6,'Take a piece, and it joins your hand.'],[5.6,11.4,'Later, drop it on almost any empty square instead of moving.'],[11.4,16,'It always comes back unpromoted.']],
  pieces:[{c:'s',x:6,y:3,out:3},{c:'R',x:6,y:7,ev:[[3,6,3,'cap']]},{c:'S',x:HX,y:7.6,in:3.8,drop:true,ev:[[9,3,2]]},{c:'k',x:4,y:0}],ring:[[4.6,7.8,HX,7.6]],dots:[[6.4,7.9,[[3,2]]]]},
 {a:38,b:42,big:'Three drop limits',small:[[.5,5.6,'No second unpromoted pawn of yours in the same column.'],[5.6,10.4,'No piece where it could never move again.'],[10.4,16,'And no pawn drop that gives instant checkmate.']],
  pieces:[{c:'P',x:HX,y:7.6},{c:'P',x:2,y:6,out:5.4},{c:'k',x:4,y:0,in:10.6},{c:'l',x:3,y:0,in:10.6},{c:'l',x:5,y:0,in:10.6},{c:'G',x:4,y:2,in:10.6}],box:[[1,5.2,2,0,1,9]],cross:[[2,5.2,2,3],[6.2,10.2,1,0],[6.4,10.2,4,0],[6.6,10.2,7,0],[12,15.6,4,1]]},
 {a:42,b:44,big:'Checkmate wins',small:[[.5,8,'And a dropped piece can deliver it.']],pieces:[{c:'k',x:4,y:0},{c:'P',x:4,y:2},{c:'G',x:HX,y:7.6,ev:[[3,4,1]]}],cross:[[4,7.6,3,0],[4,7.6,5,0],[4.2,7.6,3,1],[4.2,7.6,5,1]]},
 {a:44,b:47,big:'No endless loops',small:[[.5,6,'The same position four times is a draw.'],[6,12,'Unless one side kept giving check. Then that side loses.']],pieces:[{c:'k',x:4,y:0,ev:[[3,4,1],[5,4,0],[7,4,1],[9,4,0],[11,4,1]]},{c:'K',x:4,y:8},{c:'R',x:8,y:5,ev:[[2,8,0],[4,8,1],[6,8,0],[8,8,1],[10,8,0]]}]},
];
