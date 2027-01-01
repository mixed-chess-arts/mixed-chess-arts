import {fromFen} from './util.js';
const S='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
export const END=23;
export const SCENES=[
 {a:1,b:2.5,big:'You know chess?',small:[[.6,6,'Same board, same pieces, same moves.']]},
 {a:2.5,b:5,big:'Now try to lose',small:[[.6,10,'The first player with no pieces left wins.']],pieces:fromFen(S,(c,x)=>({in:/p/i.test(c)?1.4+x*.12:Math.abs(x-3.5)*.25,drop:true}))},
 {a:5,b:8,big:'You must capture',small:[[.5,5,'If you can take a piece, you have to.'],[5,12,'Here, White has only one legal move. The bishop must take.']],
  pieces:fromFen('rnbqkbnr/p1pppppp/8/1p6/4P3/8/PPPP1PPP/RNBQKBNR',(c,x,y)=>x===5&&y===7?{ev:[[8.5,1,3,'cap']]}:x===1&&y===3?{out:8.5}:{dim:4.4}),dash:[[5.2,8.4,'M5.1 7.1L1.95 3.95']],ring:[[5.6,8.4,1,3]]},
 {a:8,b:10.5,big:'More than one?',small:[[.5,10,'Then you choose which piece to take.']],pieces:[{c:'n',x:3,y:1},{c:'b',x:6,y:4,out:6.5},{c:'P',x:1,y:6},{c:'R',x:3,y:4,ev:[[6.5,6,4,'cap']]}],ring:[[1.6,5.8,3,1],[2.1,5.8,6,4]]},
 {a:10.5,b:14,big:'So attack by giving',small:[[.5,6,'Offer a piece, and your opponent has to take it.'],[6,14,'Each forced capture drags them where you want them.']],
  pieces:[{c:'R',x:0,y:7,ev:[[3.5,0,4]],out:8},{c:'p',x:1,y:3,ev:[[8,0,4,'cap']]},{c:'P',x:6,y:6},{c:'p',x:6,y:1}],ring:[[4.4,7.4,0,4]]},
 {a:14,b:18,icon:'K',big:'Just another piece',small:[[.5,7.4,'The king has no check and no checkmate. It can be taken.'],[7.4,11.6,'There is no castling either.'],[11.6,16,'And a pawn can even become a king.']],
  pieces:[{c:'r',x:4,y:1,ev:[[5,4,5,'cap']]},{c:'K',x:4,y:5,out:5},{c:'P',x:1,y:1,in:7.6,drop:true,out:13.4,ev:[[12.2,1,0]]},{c:'K',x:1,y:0,in:13.4,drop:true}]},
 {a:18,b:20.5,big:'Lose everything, win',small:[[.5,10,'White\'s last piece is taken, so White wins.']],pieces:[{c:'P',x:4,y:4,out:4.5},{c:'r',x:4,y:1,ev:[[4.5,4,4,'cap']]}]},
 {a:20.5,b:23,big:'Stuck? You win too',small:[[.5,10,'White has no legal move, so White wins.']],pieces:[{c:'P',x:2,y:4},{c:'p',x:2,y:2,ev:[[3.5,2,3]]}],ring:[[4.6,9.4,2,4]]},
];
