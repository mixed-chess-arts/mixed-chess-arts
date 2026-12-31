import {fromFen,row} from './util.js';
const S='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
export const END=22;
export const SCENES=[
 {a:1,b:2.5,big:'You know chess?',small:[[.6,6,'Same board, same pieces, same moves.']]},
 {a:2.5,b:5,big:'Now captures explode',small:[[.6,10,'Blow up the enemy king to win.']],pieces:fromFen(S,(c,x)=>({in:/p/i.test(c)?1.4+x*.12:Math.abs(x-3.5)*.25,drop:true}))},
 {a:5,b:9,big:'The blast',small:[[.5,8.6,'Both pieces vanish, along with everything one square around.'],[8.6,16,'Except pawns. They survive unless they take or are taken.']],box:[[1.2,5.6,2,2,3,3]],
  pieces:[{c:'n',x:3,y:3,out:6},{c:'b',x:2,y:2,out:6},{c:'r',x:4,y:2,out:6},{c:'N',x:4,y:3,out:6},{c:'p',x:2,y:3},{c:'P',x:4,y:4},{c:'R',x:3,y:7,ev:[[6,3,3]],out:6}],blast:[[6,3,3]],ring:[[9,15.4,2,3],[9.3,15.4,4,4]]},
 {a:9,b:11.5,icon:'K',big:'Kings can\'t capture',small:[[.5,10,'The king would blow himself up.']],pieces:[{c:'K',x:4,y:5},{c:'n',x:5,y:4,in:1.4,drop:true}],cross:[[2.6,9.6,5.95,3.5]]},
 {a:11.5,b:14.5,big:'Win by explosion',small:[[.5,6.4,'You never have to touch the king. Just capture beside him.'],[6.4,12,'The black king is gone. White wins.']],
  pieces:fromFen('rnbqkbnr/pppppppp/8/6N1/8/8/PPPPPPPP/RNBQKB1R',(c,x,y)=>x===6&&y===3?{ev:[[6,5,1]],out:6}:x===5&&y===1?{out:6}:[4,5,6].includes(x)&&y===0?{out:6}:y===0&&x===3?{}:{}),blast:[[6,5,1]],ring:[[2,5,4,0]]},
 {a:14.5,b:17,big:'Mind your own king',small:[[.5,10,'You can\'t make a capture that blows up your own king.']],pieces:[{c:'K',x:4,y:6},{c:'n',x:4,y:5},{c:'R',x:0,y:5}],dash:[[1.4,9.6,'M1.1 5.5H3.9']],cross:[[2.4,9.6,2,5]]},
 {a:17,b:19.5,big:'Kings can touch',small:[[.5,10,'Side by side, check stops working. Taking one king would destroy both.']],pieces:[{c:'K',x:4,y:4},{c:'k',x:4,y:2,ev:[[2.4,4,3]]},{c:'r',x:0,y:4}],dash:[[3.4,9.6,'M1.1 4.5H3.9']],cross:[[4,9.6,2,4]]},
 {a:19.5,b:22,big:'Checkmate works too',small:[[.5,10,'No escape and no explosion to save him.']],pieces:[{c:'k',x:6,y:0},{c:'p',x:5,y:1},{c:'p',x:6,y:1},{c:'p',x:7,y:1},{c:'K',x:6,y:7},{c:'R',x:3,y:7,ev:[[3,3,0]]}],dash:[[3.3,9.6,'M4.1 .5H5.9']],cross:[[4,9.6,5,0],[4,9.6,7,0]]},
];
