import {createRequire} from 'module';import fs from 'fs';const require=createRequire(import.meta.url);
const SF=require('./node_modules/fairy-stockfish-nnue.wasm/stockfish.js');
const [V,T]=[process.argv[2],+process.argv[3]];
const e=await SF();let w=[];e.addMessageListener(l=>{w=w.filter(x=>!(l.includes(x[0])&&(x[1](l),1)));if(l.includes('combo UCI_Variant')&&process.argv[4])console.log(l)});
const cmd=(c,end)=>new Promise(r=>{if(end)w.push([end,r]);e.postMessage(c);if(!end)r()});
await cmd('uci','uciok');await cmd('setoption name UCI_Variant value '+V);await cmd('setoption name Use NNUE value false');await cmd('isready','readyok');
const out=fs.createWriteStream(V+'_games.txt'),t=Date.now();let n=0;
while(Date.now()-t<T*1000){const m=[];let mate=0;await cmd('ucinewgame');for(let p=0;p<200;p++){
 // uneven depths and early random-ish skill make decisive, human-looking games
 await cmd('setoption name Skill Level value '+(p%2==n%2?12:-4));
 const l=(await cmd('position startpos'+(m.length?' moves '+m.join(' '):'')),await cmd('go depth '+(p%2==n%2?6:2),'bestmove'));const b=l.split(' ')[1];if(!b||b==='(none)'||b==='0000'){mate=1;break}m.push(b)}
 out.write(mate+' '+m.join(' ')+'\n');n++}
out.end(()=>{console.log(V,n);process.exit(0)});
