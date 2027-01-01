import React,{useLayoutEffect,useRef} from 'react';
import {registerRoot,Composition,useCurrentFrame,interpolate,AbsoluteFill,Audio,staticFile,Easing,delayRender,continueRender,cancelRender} from 'remotion';
import '@fontsource-variable/archivo/standard.css';
import {SHAPES,TOKEN,GLYPHS,ROLES} from './art.js';
import * as XQ from './xiangqi.js';
import * as CH from './chess.js';
import * as AN from './antichess.js';
import * as AT from './atomic.js';
import * as CT from './chaturanga.js';
import * as JG from './janggi.js';
import * as SG from './shogi.js';
import * as OP from './opera.js';
import {characters} from '../../src/lib/board/characters.ts';
const h=delayRender('font');
const fonts=Promise.all(['700 80px "Archivo Variable"','500 40px "Archivo Variable"'].map(f=>document.fonts.load(f,'Abc')));
fonts.then(()=>continueRender(h));
// Chinese, Japanese and Korean letters come from Noto Sans CJK, which must be installed. If it is not, the render stops.
const CJK={'zh-hans':['SC','sc','zh-Hans'],ja:['JP','jp','ja'],ko:['KR','kr','ko']},loaded={};
const fontsFor=lang=>!CJK[lang]?fonts:loaded[lang]??=Promise.all([fonts,...[['Bold','700'],['Regular','500']].map(async([cut,weight])=>{const [a,b]=CJK[lang];
 const face=new FontFace('Video CJK',`local("Noto Sans CJK ${a} ${cut}"),local("Noto Sans CJK ${a}${cut==='Bold'?' Bold':''}"),local("NotoSansCJK${b}-${cut}")`,{weight});
 try{document.fonts.add(await face.load())}catch{throw new Error(`The font Noto Sans CJK ${a} ${cut} is not installed. On Ubuntu: sudo apt-get install fonts-noto-cjk`)}})]);
// How wide a headline is, in letters. Chinese, Japanese and Korean ones are square.
const wide=s=>[...s].reduce((n,c)=>n+(c>'\u2e7f'?1:c===' '?.3:.68),0);
const BAR=75,BT=18.75,C={extrapolateLeft:'clamp',extrapolateRight:'clamp'};
const out=Easing.bezier(.16,1,.3,1),io=Easing.bezier(.65,0,.35,1);
const t=(f,a,b,x=0,y=1,e=out)=>interpolate(f,[a,b],[x,y],{...C,easing:e});
const win=(q,a,b,i=.6,o=.4)=>t(q,a,a+i)*t(q,b-o,b,1,0);
// A traditional piece has its character instead of a picture.
const charOf=(chars,c)=>chars&&(chars[c]??chars[c.toLowerCase()]);
const XToken=({c,keep=1,chars})=>{const white=c===c.toUpperCase(),role=ROLES.xiangqi[c.toLowerCase()],g=GLYPHS[role]||SHAPES[role],fill=white?'#fff':'#000',ink=white?'#000':'#fff';
 return <><circle cx="22.5" cy="22.5" r="20.5" fill="#fff"/><g opacity={keep}>
  <path d={TOKEN.xiangqi} fill={fill} stroke={white?'#000':'#fff'} strokeWidth="3" style={{paintOrder:'stroke'}}/>
  <path d="M22.5 6.5a16 16 0 1 0 .01 0Z" fill="none" stroke={ink} strokeWidth="1.6"/>
  {chars?<path transform={`translate(22.5 22.5) scale(${25/400})`} d={charOf(chars,c)} fill={ink}/>:<g transform={`translate(22.5 22.5) scale(.66) translate(-22.5 -${GLYPHS[role]?22.5:23})`}><path d={g[0]} fill={ink}/><path d={g[1]} fill="none" stroke={fill} strokeWidth="2.4" strokeLinecap="round"/></g>}</g></>};
// a move [beat, x, y, kind] lands exactly on its beat
const pose=(p,q)=>{let {x,y}=p,lift=0,moving=false;for(const [at,tx,ty] of p.ev||[]){const d=Math.min(1.1,.6+.07*Math.hypot(tx-x,ty-y));const k=t(q,at-d,at,0,1,io);
  if(k>0&&k<1){lift=Math.sin(Math.PI*k);moving=true}x+=(tx-x)*k;y+=(ty-y)*k}return{x,y,lift,moving}};
const Piece=({p,q,len,g:G})=>{const a=p.in||0,{x,y,lift}=pose(p,q);let o,s;
 if(p.drop){o=t(q,a-.3,a-.05);s=interpolate(q,[a-.3,a],[1.5,1],{...C,easing:Easing.in(Easing.quad)})}else{o=t(q,a,a+.5);s=t(q,a,a+.6,.8,1)}
 if(p.out!=null){o*=t(q,p.out-.05,p.out+.4,1,0);s*=t(q,p.out-.05,p.out+.4,1,.6)}
 o*=t(q,len-.4,len,1,0);if(o<=0)return null;s*=1+.35*lift;const c=(p.turn||[]).reduce((was,[at,now])=>q>=at?now:was,p.c);
 return <g data-piece={`${c}@${x},${y}`} opacity={o} transform={`translate(${x+.5} ${y+.5}) scale(${s*G.size/45}) translate(-22.5 -22.5)`}><G.Token c={c} keep={p.dim!=null?t(q,p.dim,p.dim+.8,1,.14):1}/></g>};
const XLines=({f})=>{const ls=[];for(let y=0;y<10;y++)ls.push([`M.5 ${y+.5}H8.5`,75+Math.abs(y-4.5)*3,y%9?.028:.06]);
 for(let x=0;x<9;x++){if(x%8===0)ls.push([`M${x+.5} .5V9.5`,88,.06]);else ls.push([`M${x+.5} 4.5V.5`,90+Math.abs(x-4)*3,.028],[`M${x+.5} 5.5V9.5`,90+Math.abs(x-4)*3,.028])}
 for(const d of ['M3.5.5l2 2','M5.5.5l-2 2','M3.5 7.5l2 2','M5.5 7.5l-2 2'])ls.push([d,112,.028]);
 return ls.map(([d,a,w],i)=>{const k=t(f,a,a+32,0,1,io);return k<=0?null:<path key={i} d={d} pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-k} fill="none" stroke="#000" strokeWidth={w}/>})};
const STAR='M50.0 4.0 57.7 31.5 74.0 26.0 68.5 42.3 96.0 50.0 68.5 57.7 74.0 74.0 57.7 68.5 50.0 96.0 42.3 68.5 26.0 74.0 31.5 57.7 4.0 50.0 31.5 42.3 26.0 26.0 42.3 31.5ZM50 41a9 9 0 1 0 .01 0Z';
const F='"Archivo Variable",sans-serif';
const wave=(y,ph)=>{let d='';for(let i=0;i<=80;i++){const x=.62+i*7.76/80;d+=(i?'L':'M')+x.toFixed(3)+' '+(y+.07*Math.sin(x*3.2+ph)).toFixed(3)}return d};
const SceneBoard=({s,f,g:G})=>{const q=(f-s.a*BAR)/BT,len=(s.b-s.a)*4;if(q<-.4||q>len)return null;
 const ps=[...(s.pieces||[])].sort((a,b)=>pose(a,q).moving-pose(b,q).moving);
 return <g>
  {(s.river||[]).map(([a,b],i)=><g key={i} opacity={win(q,a,b)}>{[4.78,5,5.22].map((y,j)=><path key={j} d={wave(y,q*.9+j*1.3)} fill="none" stroke="#000" strokeWidth=".05" strokeLinecap="round" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-t(q,a+j*.15,a+1.4+j*.15,0,1,io)}/>)}</g>)}
  {(s.zone||[]).map(([a,b,y0,y1],i)=><g key={i} opacity={win(q,a,b)}><rect x="0" y={y0} width={G.cols*t(q,a,a+1.4,0,1,io)} height={y1-y0} fill="#000" opacity=".1"/><path d={`M0 ${y1}H${G.cols}`} stroke="#000" strokeWidth=".1"/></g>)}
  {(s.palace||[]).map(([a,b,y],i)=><rect key={i} x="3.5" y={y+.5} width="2" height="2" fill="none" stroke="#000" strokeWidth=".11" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-t(q,a,a+1.4,0,1,io)} opacity={t(q,b-.4,b,1,0)*t(q,a,a+.1)}/>)}
  {G.halo&&(s.dash||[]).map(([a,b,d],i)=><path key={i} d={d} fill="none" stroke="#fff" strokeWidth=".24" opacity={win(q,a,b)}/>)}
  {G.halo&&(s.lines||[]).map(([a,b,d],i)=><path key={i} d={d} fill="none" stroke="#fff" strokeWidth=".3" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-t(q,a,a+1.2,0,1,io)} opacity={t(q,b-.5,b,1,0)*t(q,a,a+.05)}/>)}
  {(s.dash||[]).map(([a,b,d],i)=><path key={i} d={d} fill="none" stroke="#000" strokeWidth={G.dash} strokeDasharray=".16 .14" opacity={win(q,a,b)}/>)}
  {(s.lines||[]).map(([a,b,d],i)=><path key={i} d={d} fill="none" stroke="#000" strokeWidth=".12" strokeLinejoin="round" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-t(q,a,a+1.2,0,1,io)} opacity={t(q,b-.5,b,1,0)*t(q,a,a+.05)}/>)}
  {(s.dots||[]).map(([a,b,pts],i)=>pts.map(([x,y],j)=><circle key={i+'-'+j} cx={x+.5} cy={y+.5} r={.15*t(q,a+j*.07,a+.5+j*.07)*t(q,b-.4,b,1,0)} fill="#000" stroke="#fff" strokeWidth={G.halo?.16*t(q,a,a+.3)*t(q,b-.4,b,1,0):0} style={{paintOrder:'stroke'}}/>))}
  {ps.map((p,i)=><Piece key={p.c+p.x+p.y+(p.in||0)} p={p} q={q} len={len} g={G}/>)}
  {G.halo&&(s.ring||[]).map(([a,b,x,y,R=G.ring],i)=><circle key={'h'+i} cx={x+.5} cy={y+.5} r={t(q,a,a+.7,.8,R)} opacity={win(q,a,b)} fill="none" stroke="#fff" strokeWidth=".22"/>)}
  {(s.ring||[]).map(([a,b,x,y,R=G.ring],i)=><circle key={i} cx={x+.5} cy={y+.5} r={t(q,a,a+.7,.8,R)} opacity={win(q,a,b)} fill="none" stroke="#000" strokeWidth=".07"/>)}
  {(s.cross||[]).map(([a,b,x,y],i)=><g key={i} opacity={win(q,a,b,.3)} transform={`translate(${x+.5} ${y+.5}) scale(${t(q,a,a+.5,1.6,1)})`}><circle r=".3" fill="#fff"/><path d="M-.17-.17L.17.17M.17-.17L-.17.17" stroke="#000" strokeWidth=".1" strokeLinecap="round"/></g>)}
  {(s.box||[]).map(([a,b,x,y,w,hh],i)=><g key={i} opacity={win(q,a,b)}><rect x={x} y={y} width={w} height={hh} fill="none" stroke="#fff" strokeWidth=".2"/><rect x={x} y={y} width={w} height={hh} fill="none" stroke="#000" strokeWidth=".09" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-t(q,a,a+1.4,0,1,io)}/></g>)}
  {(s.labels||[]).map(([a,b,x,y,txt],i)=><text key={i} x={x+.5} y={y+.66} fontFamily={F} fontWeight="700" fontSize=".5" textAnchor="middle" stroke="#fff" strokeWidth=".3" style={{paintOrder:'stroke'}} opacity={win(q,a,b)}>{txt}</text>)}
  {(s.blast||[]).map(([at,x,y],i)=>{const k=t(q,at-.05,at+1.1),o=t(q,at+.5,at+1.7,1,0,io);return q<at-.05||o<=0?null:<g key={i} opacity={o} transform={`translate(${x+.5} ${y+.5}) rotate(${12*k}) scale(${.6+1.35*k})`}><path d={STAR} transform="scale(.0217) translate(-50 -50)" fill="#000" stroke="#fff" strokeWidth="5" style={{paintOrder:'stroke'}}/></g>})}
  {(s.pieces||[]).flatMap(p=>(p.ev||[]).filter(e=>e[3]==='cap').map(([at,x,y])=>{const k=t(q,at,at+1.2);return q<at||k>=1?null:<circle key={'l'+at} cx={x+.5} cy={y+.5} r={.5+k*.75} fill="none" stroke="#000" strokeWidth={.09*(1-k)}/>}))}
 </g>};
const fade=(q,a,b)=>({opacity:t(q,a,a+.65)*t(q,b-.45,b,1,0),transform:`translateY(${t(q,a,a+.95,30,0)}px)`});
const SceneText=({s,f,g:G})=>{const q=(f-s.a*BAR)/BT,len=(s.b-s.a)*4;if(q<0||q>len)return null;
 const parts=s.parts||[[0,len,s.big,s.small]];
 return <div style={{position:'absolute',left:110,top:s.icon?300:390,width:790,fontFamily:F}}>
  {s.icon&&<svg viewBox="0 0 45 45" style={{width:150,height:150,marginLeft:-7,marginBottom:28,display:'block',...fade(q,.1,len)}}><G.Token c={s.icon}/></svg>}
  <div style={{position:'relative'}}>{parts.map(([a,b,big,small],i)=>q<a||q>b?null:<div key={i} style={{position:'absolute',left:0,top:0,width:790}}>
   <div style={{fontSize:92,lineHeight:1.04,fontWeight:700,fontStretch:'118%',letterSpacing:'-.02em',...fade(q,a+.2,b)}}>{big}</div>
   <div style={{position:'relative',marginTop:30}}>{small.map(([c,d,x],j)=>q<c||q>d?null:<div key={j} style={{position:'absolute',left:0,top:0,width:760,fontSize:44,lineHeight:1.3,fontWeight:500,...fade(q,c,d)}}>{x}</div>)}</div></div>)}</div></div>};
const Symbol=({f,g:G})=>{const E=G.END*BAR,sl=t(f,2,26),mv=t(f,66,92,0,1,io)-t(f,E-3,E+23,0,1,io),S=interpolate(mv,[0,1],[380,130]),X=interpolate(mv,[0,1],[960,175]),Y=interpolate(mv,[0,1],[400,150]);
 return <svg viewBox="0 0 100 100" style={{position:'absolute',left:X-S/2,top:Y-S/2,width:S,height:S,overflow:'visible'}}>
  <G.Mark f={f}/></svg>};
const Title=({f,a,b,name,sub})=>f<a||f>b+8?null:<div style={{position:'absolute',left:0,right:0,top:640,textAlign:'center',fontFamily:F,opacity:t(f,a,a+14)*t(f,b,b+8,1,0),transform:`translateY(${t(f,a,a+18,30,0)}px)`}}>
 <div style={{fontSize:140,lineHeight:1,fontWeight:700,fontStretch:'122%',letterSpacing:'-.025em'}}>{name}</div><div style={{marginTop:28,fontSize:44,fontWeight:500}}>{sub}</div></div>;
const XMark=({f})=>{const sl=t(f,2,26);return <>
  <path opacity={t(f,2,12)} transform={`translate(${-60*(1-sl)} 0)`} d="M8.6 43A42 42 0 0 1 91.4 43C77.6 35 63.8 51 50 43S22.4 51 8.6 43Z"/>
  <path opacity={t(f,2,12)} transform={`translate(${60*(1-sl)} 0)`} d="M8.6 57C22.4 65 36.2 49 50 57S77.6 49 91.4 57A42 42 0 0 1 8.6 57Z"/></>};

// Western chess: silhouettes on hatched squares
const CToken=({c,keep=1})=>{const white=c===c.toUpperCase(),[d,k]=SHAPES[c.toLowerCase()],fill=white?'#fff':'#000',ink=white?'#000':'#fff',p={strokeLinejoin:'round',style:{paintOrder:'stroke'}};
 return <><path d={d} fill="#fff" stroke="#fff" strokeWidth={white||keep<1?7.5:3.6} {...p}/><g opacity={keep}><path d={d} fill={fill} stroke={white?'#000':'#fff'} strokeWidth="3.6" {...p}/><path d={k} fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round"/></g></>};
const CLines=({f})=>{const o=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)%2){const a=82+(x+7-y)*2.6,k=t(f,a,a+16);if(k<=0)continue;let d='';
  for(let i=.125;i<2;i+=.25)d+=`M${x+Math.max(0,i-1)} ${y+Math.min(i,1)}L${x+Math.min(i,1)} ${y+Math.max(0,i-1)}`;
  o.push(<path key={x+'-'+y} d={d} pathLength="1" fill="none" stroke="#000" strokeWidth=".055" opacity={k} transform={`translate(${(x+.5)*(1-k)} ${(y+.5)*(1-k)}) scale(${k})`}/>)}
 const k=t(f,75,112,0,1,io);return <>{o}{k>0&&<path d="M.03.03H7.97V7.97H.03Z" fill="none" stroke="#000" strokeWidth=".06" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-k}/>}</>};
const CMark=({f})=>[[8,8],[50,8],[29,29],[71,29],[8,50],[50,50],[29,71],[71,71]].map(([x,y],i)=>{const k=t(f,2+i*2,16+i*2);return <rect key={i} x={x+10.5-10.6*k} y={y+10.5-10.6*k} width={21.2*k} height={21.2*k} opacity={k>0?1:0}/>});
const AMark=({f})=>{const k=t(f,4,34,0,1,io);return <g opacity={t(f,2,10)} transform={`rotate(${180*k} 50 50)`}><path transform="translate(50 50) scale(2.9) translate(-22.5 -24.4)" d="M22.5 10a5.6 5.6 0 0 1 3.7 9.8L29.5 31h-14l3.3-11.2A5.6 5.6 0 0 1 22.5 10ZM11.5 33.5h22v5h-22Z"/></g>};
const BMark=({f})=>{const k=t(f,3,24);return <path fillRule="evenodd" d={STAR} opacity={k>0?1:0} transform={`translate(50 50) rotate(${-45*(1-k)}) scale(${k}) translate(-50 -50)`}/>};
// token games: outline shape, size, flipped side, promoted pieces get a second border
const token=(game,shape,gs,cy,scale,size)=>({c,keep=1,flip=false,chars})=>{const pro=c[0]==='+',b=c.replace('+',''),white=b===b.toUpperCase(),lo=b.toLowerCase(),role=pro&&!'rb'.includes(lo)?'sun':ROLES[game][lo],g=GLYPHS[role]||SHAPES[role],fill=white?'#fff':'#000',ink=white?'#000':'#fff',k=scale[lo]||scale._;
 return <g transform={`${game==='shogi'&&white===flip?'rotate(180 22.5 22.5) ':''}translate(22.5 22.5) scale(${k}) translate(-22.5 -22.5)`}><path d={shape} fill="#fff"/><g opacity={keep}>
  <path d={shape} fill={fill} stroke={white?'#000':'#fff'} strokeWidth="3" strokeLinejoin="round" style={{paintOrder:'stroke'}}/>
  {pro&&<path d={shape} fill="none" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" transform="translate(22.5 24) scale(.84) translate(-22.5 -24)"/>}
  {chars?<path transform={`translate(22.5 ${cy}) scale(${size*(pro?.86:1)/400})`} d={charOf(chars,c)} fill={ink}/>:<g transform={`translate(22.5 ${cy}) scale(${pro?gs*.86:gs}) translate(-22.5 -${GLYPHS[role]?22.5:23})`}><path d={g[0]} fill={ink}/><path d={g[1]} fill="none" stroke={fill} strokeWidth="2.4" strokeLinecap="round"/></g>}</g></g>};
const JToken=token('janggi',TOKEN.janggi,.74,22.5,{k:1.04,p:.76,a:.76,_:.92},28);
const SToken=token('shogi',TOKEN.shogi,.68,25.5,{p:.84,k:.96,_:.9},27);
const drawn=(ls,f)=>ls.map(([d,a,w],i)=>{const k=t(f,a,a+32,0,1,io);return k<=0?null:<path key={i} d={d} pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-k} fill="none" stroke="#000" strokeWidth={w}/>});
const JLines=({f})=>{const ls=[];for(let y=0;y<10;y++)ls.push([`M.5 ${y+.5}H8.5`,75+Math.abs(y-4.5)*3,y%9?.028:.06]);for(let x=0;x<9;x++)ls.push([`M${x+.5} .5V9.5`,88+Math.abs(x-4)*2,x%8?.028:.06]);
 for(const d of ['M3.5.5l2 2','M5.5.5l-2 2','M3.5 7.5l2 2','M5.5 7.5l-2 2'])ls.push([d,112,.028]);return drawn(ls,f)};
const grid=n=>{const ls=[];for(let i=1;i<n;i++)ls.push([`M0 ${i}H${n}`,75+Math.abs(i-n/2)*3,.028],[`M${i} 0V${n}`,88+Math.abs(i-n/2)*3,.028]);ls.push([`M.03.03H${n-.03}V${n-.03}H.03Z`,75,.06]);return ls};
const SLines=({f})=><>{drawn(grid(9),f)}{[3,6].flatMap(x=>[3,6].map(y=><circle key={x+'-'+y} cx={x} cy={y} r={.08*t(f,112,130)}/>))}</>;
const HLines=({f})=>drawn([...grid(8),...[0,3,4,7].flatMap(x=>[0,3,4,7].map(y=>[`M${x} ${y}l1 1M${x+1} ${y}l-1 1`,110,.028]))],f);
const HMark=({f})=>['M8 8H27A19 19 0 0 1 46 27V46H27A19 19 0 0 1 8 27Z','M92 8V27A19 19 0 0 1 73 46H54V27A19 19 0 0 1 73 8Z','M92 92H73A19 19 0 0 1 54 73V54H73A19 19 0 0 1 92 73Z','M8 92V73A19 19 0 0 1 27 54H46V73A19 19 0 0 1 27 92Z'].map((d,i)=>{const k=t(f,2+i*4,22+i*4);return <path key={i} d={d} opacity={k>0?1:0} transform={`translate(50 50) scale(${k}) translate(-50 -50)`}/>});
const JMark=({f})=>[['M32.6 8H67.4L76.2 16.8 50 43 23.8 16.8Z',0,-1],['M92 32.6V67.4L83.2 76.2 57 50 83.2 23.8Z',1,0],['M67.4 92H32.6L23.8 83.2 50 57 76.2 83.2Z',0,1],['M8 67.4V32.6L16.8 23.8 43 50 16.8 76.2Z',-1,0]].map(([d,x,y],i)=>{const k=t(f,2+i*2,26+i*2);return <path key={i} d={d} opacity={t(f,2+i*2,10+i*2)} transform={`translate(${x*50*(1-k)} ${y*50*(1-k)})`}/>});
const SMark=({f})=>{const k=t(f,8,34,0,1,io);return <g opacity={t(f,2,10)}><path d="M50 6 78 20 90 94H10L22 20Z"/><path d="M50 84 35 76 28 38H72L65 76Z" fill="#fff" transform={`rotate(${180*(1-k)} 50 58)`}/></g>};
const CBOARD={cols:8,rows:8,box:[930,90,900,900],size:1.12,ring:.62,dash:.08,halo:true,Token:CToken,Lines:CLines};
const GAMES={
 Xiangqi:{...XQ,name:'Xiangqi',sub:'Chinese chess',cols:9,rows:10,box:[950,50,882,980],size:.9,ring:.58,dash:.07,Token:XToken,Lines:XLines,Mark:XMark},
 Chess:{...CH,name:'Western chess',sub:'International chess',cols:8,rows:8,box:[930,90,900,900],size:1.12,ring:.62,dash:.08,halo:true,Token:CToken,Lines:CLines,Mark:CMark},
 Antichess:{...AN,...CBOARD,name:'Antichess',sub:'Lose everything to win',Mark:AMark},
 Atomic:{...AT,...CBOARD,name:'Atomic chess',sub:'Every capture explodes',Mark:BMark},
 Chaturanga:{...CT,...CBOARD,halo:false,name:'Chaturanga',sub:'Ancient Indian chess',Lines:HLines,Mark:HMark},
 Janggi:{...JG,name:'Janggi',sub:'Korean chess',cols:9,rows:10,box:[950,50,882,980],size:1,ring:.62,dash:.07,Token:JToken,Lines:JLines,Mark:JMark},
 Shogi:{...SG,name:'Shogi',sub:'Japanese chess',cols:9,rows:9,box:[925,125,830,830],size:.98,ring:.66,dash:.07,Token:SToken,Lines:SLines,Mark:SMark}};
const V=({id})=>{const f=useCurrentFrame(),G=GAMES[id],E=G.END*BAR,[left,top,width,height]=G.box;return <AbsoluteFill style={{background:'#fff',color:'#000'}}>
 <svg viewBox={`0 0 ${G.cols} ${G.rows}`} style={{position:'absolute',left,top,width,height,overflow:'visible',opacity:t(f,E-4,E+10,1,0)}}><G.Lines f={f}/>{G.SCENES.map((s,i)=><SceneBoard key={i} s={s} f={f} g={G}/>)}</svg>
 {G.SCENES.map((s,i)=><SceneText key={i} s={s} f={f} g={G}/>)}<Symbol f={f} g={G}/>
 <Title f={f} a={19} b={62} name={G.name} sub={G.sub}/><Title f={f} a={E+18} b={99999} name={G.name} sub="Mixed Chess Arts"/>
 <Audio src={staticFile(id+'.wav')}/></AbsoluteFill>};

// Vertical versions (1080x1920). Kept clear of the Shorts buttons: nothing important below y=1560 or far right.
const TALL={Xiangqi:[110,620,860,956],Janggi:[110,620,860,956],Shogi:[75,665,800,800]};
const TText=({s,f,g:G})=>{const q=(f-s.a*BAR)/BT,len=(s.b-s.a)*4;if(q<0||q>len)return null;
 const parts=s.parts||[[0,len,s.big,s.small]],ic=!!s.icon;
 return <div style={{position:'absolute',left:110,top:252,width:880,fontFamily:F}}>
  {ic&&<svg viewBox="0 0 45 45" style={{position:'absolute',left:-6,top:0,width:136,height:136,...fade(q,.1,len)}}><G.Token c={s.icon}/></svg>}
  {parts.map(([a,b,big,small],i)=>q<a||q>b?null:<div key={i} style={{position:'absolute',left:0,top:0,width:880}}>
   <div style={{paddingLeft:ic?158:0,minHeight:ic?136:0,display:'flex',alignItems:'center',fontSize:76,lineHeight:1.04,fontWeight:700,fontStretch:'114%',letterSpacing:'-.02em',...fade(q,a+.2,b)}}><span>{big}</span></div>
   <div style={{position:'relative',marginTop:22}}>{small.map(([c,d,x],j)=>q<c||q>d?null:<div key={j} style={{position:'absolute',left:0,top:0,width:880,fontSize:50,lineHeight:1.2,fontWeight:500,...fade(q,c,d)}}>{x}</div>)}</div></div>)}</div>};
const TSymbol=({f,g:G})=>{const E=G.END*BAR,mv=t(f,66,92,0,1,io)-t(f,E-3,E+23,0,1,io),S=interpolate(mv,[0,1],[400,92]),X=interpolate(mv,[0,1],[540,156]),Y=interpolate(mv,[0,1],[640,176]);
 return <svg viewBox="0 0 100 100" style={{position:'absolute',left:X-S/2,top:Y-S/2,width:S,height:S,overflow:'visible'}}><G.Mark f={f}/></svg>};
const TTitle=({f,a,b,name,sub})=>f<a||f>b+8?null:<div style={{position:'absolute',left:0,right:0,top:920,textAlign:'center',fontFamily:F,opacity:t(f,a,a+14)*t(f,b,b+8,1,0),transform:`translateY(${t(f,a,a+18,30,0)}px)`}}>
 <div style={{fontSize:name.length>11?112:140,lineHeight:1,fontWeight:700,fontStretch:'118%',letterSpacing:'-.025em',whiteSpace:'nowrap'}}>{name}</div><div style={{marginTop:32,fontSize:52,fontWeight:500}}>{sub}</div></div>;
const tallLen=G=>G.END*BAR+110;
const VT=({id})=>{const f=useCurrentFrame(),G=GAMES[id],E=G.END*BAR,L=tallLen(G),[left,top,width,height]=TALL[id]||[110,660,860,860];return <AbsoluteFill style={{background:'#fff',color:'#000'}}>
 <svg viewBox={`0 0 ${G.cols} ${G.rows}`} style={{position:'absolute',left,top,width,height,overflow:'visible',opacity:t(f,E-4,E+10,1,0)}}><G.Lines f={f}/>{G.SCENES.map((s,i)=><SceneBoard key={i} s={s} f={f} g={G}/>)}</svg>
 {G.SCENES.map((s,i)=><TText key={i} s={s} f={f} g={G}/>)}<TSymbol f={f} g={G}/>
 <TTitle f={f} a={19} b={62} name={G.name} sub={G.sub}/><TTitle f={f} a={E+18} b={99999} name={G.name} sub="Mixed Chess Arts"/>
 <Audio src={staticFile(id+'.wav')} volume={fr=>interpolate(fr,[L-40,L-2],[1,0],C)}/></AbsoluteFill>};

// Channel intro and outro
const HP=(R,r=0)=>[...Array(7)].map((_,i)=>[R*Math.sin(2*Math.PI*i/7),-R*Math.cos(2*Math.PI*i/7)]);
const poly=R=>'M'+HP(R).map(p=>p.map(v=>v.toFixed(2)).join(' ')).join('L')+'Z';
const ORDER=['Xiangqi','Shogi','Janggi','Chess','Antichess','Atomic','Chaturanga'];
const Sym=({id,x,y,s,f,o=1})=>{const M=GAMES[id].Mark;return <g opacity={o} transform={`translate(${x} ${y}) scale(${s/100}) translate(-50 -50)`}><M f={f}/></g>};
const Logo=({R,k=1,c=1})=><g><path d={poly(R)} fill="none" stroke="#000" strokeWidth={R*.161} pathLength="1" strokeDasharray={k<1?'1 1':'none'} strokeDashoffset={1-k} strokeLinejoin="miter"/><circle r={R*.482*c} fill="#000"/></g>;
const Intro=({tall})=>{const f=useCurrentFrame(),W=tall?1080:1920,H=tall?1920:1080,cy=H/2,u=t(f,63,82,0,1,io);
 const R=300,S=interpolate(u,[0,1],[1,.5]),Y=interpolate(u,[0,1],[cy,cy-(tall?110:120)]),g=t(f,48,62,0,1,Easing.in(Easing.cubic)),c=t(f,58,68);
 return <AbsoluteFill style={{background:'#fff',opacity:1}}><svg width={W} height={H} style={{position:'absolute',opacity:t(f,108,117,1,0)}}>
  <g transform={`translate(${W/2} ${Y}) scale(${S})`}><Logo R={R} k={t(f,30,52,0,1,io)} c={c}/>
   {ORDER.map((id,i)=>{const [x,y]=HP(R)[i],k=t(f,4+i*4,15+i*4),q=1-g;return k<=0||g>=1?null:<g key={id}><circle cx={x*q} cy={y*q} r={78*k*q} fill="#fff"/><Sym id={id} x={x*q} y={y*q} s={118*(.6+.4*k)*(.35+.65*q)} o={k} f={60}/></g>})}</g></svg>
  <div style={{position:'absolute',left:0,right:0,top:cy+(tall?90:90),textAlign:'center',fontFamily:F,fontSize:tall?104:132,lineHeight:1,fontWeight:700,fontStretch:'118%',letterSpacing:'-.025em',whiteSpace:'nowrap',opacity:t(f,79,91)*t(f,108,117,1,0),transform:`translateY(${t(f,79,96,28,0)}px)`}}>Mixed Chess Arts</div>
  <Audio src={staticFile('intro.wav')}/></AbsoluteFill>};
const Thumb=({k,s=1})=><svg width="104" height="104" viewBox="0 0 48 48" style={{transform:`scale(${s}) rotate(${-10*Math.sin(Math.PI*k)}deg)`,overflow:'visible'}}>{[0,1].map(i=><path key={i} d="M6 21h8v20H6ZM18 41V21.500L24.500 7C28 7 30 9.500 29.300 13L28.300 18H38.500a3.800 3.800 0 0 1 3.700 4.700l-3.700 15A4.300 4.300 0 0 1 34.300 41Z" fill={i?'#000':'#fff'} opacity={i?k:1} stroke="#000" strokeWidth="2.600" strokeLinejoin="round"/>)}</svg>;
const Outro=({tall})=>{const f=useCurrentFrame(),L=tall?150:300,o=t(f,L-12,L-1,1,0),a=(x,d=24)=>({opacity:t(f,x,x+12)*o,transform:`translateY(${t(f,x,x+18,d,0)}px)`});
 const like=t(f,56,64),sub=t(f,75,84),pop=(at)=>1+.12*Math.sin(Math.PI*t(f,at,at+9,0,1,x=>x)),X=tall?540:250,Y=tall?500:262;
 const btn=<div style={{display:'flex',alignItems:'center',gap:40,justifyContent:tall?'center':'flex-start',...a(26)}}><Thumb k={like} s={pop(56)}/>
  <div style={{position:'relative',width:430,height:104,borderRadius:52,border:'5px solid #000',boxSizing:'border-box',overflow:'hidden',fontSize:50,fontWeight:700,fontFamily:F,transform:`scale(${pop(75)})`}}>
   <div style={{position:'absolute',inset:0,background:'#000',opacity:sub}}/><div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',color:'#000',opacity:1-sub}}>Subscribe</div><div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',opacity:sub}}>Subscribed</div></div></div>;
 const head={fontFamily:F,fontSize:tall?124:128,lineHeight:1.03,fontWeight:700,fontStretch:'116%',letterSpacing:'-.025em'};
 return <AbsoluteFill style={{background:'#fff',color:'#000'}}><svg width={tall?1080:1920} height={tall?1920:1080} style={{position:'absolute'}}>
   <g opacity={t(f,2,12)*o} transform={`translate(${X} ${Y}) scale(${t(f,2,22,.8,1)})`}><Logo R={tall?150:120}/></g>
   {ORDER.map((id,i)=><Sym key={id} id={id} x={tall?174+i*122:162+i*122} y={tall?1400:958} s={72} o={t(f,34+i*2,46+i*2)*o} f={60}/>)}
   </svg>
  {tall?<><div style={{position:'absolute',left:0,right:0,top:770,textAlign:'center',...head,...a(12)}}>Like and<br/>subscribe</div><div style={{position:'absolute',left:0,right:0,top:1130}}>{btn}</div></>
  :<><div style={{position:'absolute',left:122,top:440,...head,...a(12)}}>Like and<br/>subscribe</div><div style={{position:'absolute',left:122,top:754}}>{btn}</div></>}
  <Audio src={staticFile(tall?'outroT.wav':'outro.wav')}/></AbsoluteFill>};

// Famous games: The Opera Game
const OBOX=[944,112,856,856],OL={position:'absolute',fontFamily:F,fontSize:30,fontWeight:600};
const Sq=({o,cols=8,rows=8,flip=false})=><g opacity={o} fontFamily={F} fontWeight="600" fontSize=".22" textAnchor="middle">{[...'abcdefghi'.slice(0,cols)].map((c,i)=><text key={c} x={(flip?cols-1-i:i)+.5} y={rows+.3}>{c}</text>)}{[...Array(rows)].map((_,i)=><text key={i} x="-.2" y={(flip?i:rows-1-i)+.58}>{i+1}</text>)}</g>;
const Names=({o})=><><div style={{...OL,left:944,top:58,opacity:o}}>The Duke and the Count</div><div style={{...OL,left:944,top:1010,opacity:o}}>Paul Morphy</div></>;
const OText=({s,f})=>{const q=f/BT-s.a,len=s.b-s.a;if(q<0||q>len)return null;const tag=[...s.tags].reverse().find(x=>q>=x[0]);
 return <div style={{position:'absolute',left:110,top:300,width:740,fontFamily:F}}><div style={{height:62,fontSize:46,fontWeight:600,fontVariantNumeric:'tabular-nums',opacity:t(q,len-.45,len,1,0)}}>{tag&&<span style={{background:'#000',color:'#fff',padding:'6px 18px 8px',borderRadius:8,display:'inline-block',lineHeight:1.1}}>{tag[1]}</span>}</div>
  <div style={{marginTop:34,fontSize:88,lineHeight:1.04,fontWeight:700,fontStretch:'114%',letterSpacing:'-.02em',...fade(q,.2,len)}}>{s.big}</div>
  <div style={{position:'relative',marginTop:30}}>{s.small.map(([c,d,x],j)=>q<c||q>d?null:<div key={j} style={{position:'absolute',left:0,top:0,width:720,fontSize:44,lineHeight:1.3,fontWeight:500,...fade(q,c,d)}}>{x}</div>)}</div></div>};
const OBoard=({f,lf=f,children,o=1})=>{const [left,top,width,height]=OBOX;return <svg viewBox="0 0 8 8" style={{position:'absolute',left,top,width,height,overflow:'visible',opacity:o}}><CLines f={lf}/>{children}</svg>};
const Opera=()=>{const f=useCurrentFrame(),E=OP.END*BT,o=t(f,E-6,E+6,1,0),n=t(f,120,140)*o,G=GAMES.Chess,mv=t(f,66,92,0,1,io),S=interpolate(mv,[0,1],[380,110]),X=interpolate(mv,[0,1],[960,165]),Y=interpolate(mv,[0,1],[400,150]);
 return <AbsoluteFill style={{background:'#fff',color:'#000'}}><OBoard f={f} o={o}><Sq o={t(f,112,130)}/><SceneBoard s={OP.BOARD} f={f} g={G}/></OBoard><Names o={n}/>
  {OP.TEXT.map((s,i)=><OText key={i} s={s} f={f}/>)}<svg viewBox="0 0 100 100" style={{position:'absolute',left:X-S/2,top:Y-S/2,width:S,height:S,overflow:'visible',opacity:o}}><CMark f={f}/></svg>
  <Title f={f} a={19} b={62} name="The Opera Game" sub="Morphy, Paris, 1858"/><Audio src={staticFile('opera.wav')}/></AbsoluteFill>};
const Hook=()=>{const f=useCurrentFrame(),o=t(f,0,8)*t(f,214,224,1,0),G=GAMES.Chess;return <AbsoluteFill style={{background:'#fff',color:'#000'}}><div style={{position:'absolute',inset:0,opacity:o}}>
  <OBoard f={400}><Sq o={1}/><SceneBoard s={OP.BOARD} f={180*BT} g={G}/><SceneBoard s={{a:0,b:3,ring:[[1.6,11.4,1,5]]}} f={f} g={G}/></OBoard></div>
  <div style={{position:'absolute',left:110,top:330,width:760,fontFamily:F}}><div style={{fontSize:88,lineHeight:1.05,fontWeight:700,fontStretch:'114%',letterSpacing:'-.02em',...fade(f/BT,.3,11.7)}}>White is about to give away his queen</div><div style={{marginTop:36,fontSize:48,fontWeight:500,lineHeight:1.3,...fade(f/BT,5,11.7)}}>And win on the very next move.</div></div>
  <Audio src={staticFile('hook.wav')}/></AbsoluteFill>};
// Puzzle Shorts (1080x1920). prepare.ts makes the props, and each frame checks itself against them.
const SAFE={left:60,right:1020,top:120,bottom:1570};
const Hand=({list,y,white,g:G,ring})=><>{list.map(([c,n],i)=><g key={c} transform={`translate(${.55+i*1.25} ${y})`}>
 <g transform={`scale(${.86/45}) translate(-22.5 -22.5)`}><G.Token c={white?c.toUpperCase():c}/></g>
 {n>1&&<text x=".42" y=".42" fontFamily={F} fontWeight="700" fontSize=".34">{n}</text>}
 {ring&&ring[2]===c&&<circle r={.62} fill="none" stroke="#000" strokeWidth=".07" opacity={ring[3]}/>}</g>)}</>;
// Finds the picture through its own element, which React always connects before this runs. The picture's own ref comes later.
const Check=({f,P})=>{const me=useRef(null);useLayoutEffect(()=>{let gone=false;
 const wait=delayRender('checking the frame'),el=me.current.parentElement,q=f/BT;
 const look=()=>{if(gone)return;if(!el.getBoundingClientRect().width)return void requestAnimationFrame(look);
  const box=el.getBoundingClientRect(),k=1080/box.width,at=e=>{const r=e.getBoundingClientRect();return{left:(r.left-box.left)*k,right:(r.right-box.left)*k,top:(r.top-box.top)*k,bottom:(r.bottom-box.top)*k}};
  const fail=m=>{throw cancelRender(new Error(`${P.id}, frame ${f}: ${m}`))};
  const texts=[...el.querySelectorAll('[data-fit]')].map(e=>({e,r:at(e),name:e.textContent}));
  for(const {e,r,name} of texts){if(r.left<SAFE.left||r.right>SAFE.right||r.top<SAFE.top||r.bottom>+e.dataset.fit+40)fail(`"${name}" is outside its space`);if(e.scrollWidth>e.clientWidth+1)fail(`"${name}" is too wide`)}
  for(const a of texts)for(const b of texts)if(a!==b&&a.r.left<b.r.right-1&&b.r.left<a.r.right-1&&a.r.top<b.r.bottom-31&&b.r.top<a.r.bottom-31&&a.e.parentElement!==b.e.parentElement)fail(`"${a.name}" runs into "${b.name}"`);
  const now=P.expect.find(([b])=>Math.round(b*BT)===f);
  if(now){const seen=[...el.querySelectorAll('[data-piece]')].filter(e=>+e.getAttribute('opacity')>.99).map(e=>e.dataset.piece).sort();if(seen.join()!==now[1].join())fail(`the board shows ${seen.join(' ')} but should show ${now[1].join(' ')}`)}
  continueRender(wait)};
 fontsFor(P.lang).then(look,cancelRender);return()=>{gone=true;continueRender(wait)}},[f,P]);return <i ref={me} style={{display:'none'}}/>};
const Puzzle=P=>{const f=useCurrentFrame(),base=GAMES[P.game],q=f/BT,[a,b]=P.think,k=interpolate(q,[a,b],[1,0],C),bo=t(q,b,b+.5,1,0),tag=[...P.tags].reverse().find(x=>q>=x[0]);
 const G={...base,Token:p=><base.Token {...p} flip={P.flip} chars={P.lang!=='en'&&characters[P.variant]}/>};
 const [left,top,width,height]=P.hands?[150,724,720,720]:TALL[P.game]||[110,664,860,860],low=P.hands?630:650,hand=P.hands&&[...P.hands].reverse().find(x=>q>=x[0])[1],hr=P.handRing&&[...P.handRing,win(q,P.handRing[0],P.handRing[1])];
 return <AbsoluteFill lang={CJK[P.lang]?.[2]??'en'} style={{background:'#fff',color:'#000',fontFamily:'"Archivo Variable","Video CJK",sans-serif',wordBreak:{ja:'auto-phrase',ko:'keep-all'}[P.lang]}}>
  <svg viewBox="0 0 100 100" style={{position:'absolute',left:110,top:150,width:84,height:84}}><G.Mark f={300}/></svg>
  <div data-fit="240" style={{position:'absolute',left:218,top:150,height:84,display:'flex',flexDirection:'column',justifyContent:'space-between',whiteSpace:'nowrap'}}><div style={{fontSize:42,lineHeight:1,fontWeight:700}}>{P.label}</div><div style={{fontSize:36,lineHeight:1,fontWeight:500}}>{P.name||G.name}</div></div>
  {tag&&<div data-fit="240" style={{position:'absolute',right:110,top:158,background:'#000',color:'#fff',borderRadius:10,padding:'10px 22px 13px',fontSize:46,lineHeight:1.05,fontWeight:600,whiteSpace:'nowrap'}}>{tag[1]}</div>}
  {P.text.map(([c,d,big,small],i)=>q<c||q>=d?null:<div key={i} style={{position:'absolute',left:110,top:284,width:880}}><div data-fit="400" style={{fontSize:P.lang!=='en'?Math.min(84,Math.floor(850/wide(big))):big.length>22?68:84,height:88,display:'flex',alignItems:'center',lineHeight:1.04,fontWeight:700,fontStretch:'112%',letterSpacing:'-.02em',whiteSpace:'nowrap',...fade(q,c+.2,d)}}>{big}</div>
   <div style={{position:'relative',marginTop:20}}>{small.map(([u,v,x],j)=>{const r=c<0?q:q-c;return r<u||r>=v?null:<div key={j} data-fit={q<b?560:low} style={{position:'absolute',left:0,top:0,width:860,fontSize:50,lineHeight:1.2,fontWeight:500,...fade(r,u,v)}}>{x}</div>})}</div></div>)}
  <div style={{position:'absolute',left:110,top:572,width:860,height:48,opacity:bo,display:'flex',alignItems:'center',gap:26}}><div style={{flex:1,height:16,background:'#ddd',borderRadius:8}}><div style={{width:100*k+'%',height:16,background:'#000',borderRadius:8}}/></div><div style={{width:58,textAlign:'right',fontSize:48,lineHeight:1,fontWeight:700,fontVariantNumeric:'tabular-nums'}}>{Math.max(1,Math.ceil(k*(b-a)*.625-1e-6))}</div></div>
  <svg viewBox={`0 0 ${G.cols} ${G.rows}`} style={{position:'absolute',left,top,width,height,overflow:'visible'}}><G.Lines f={600}/><Sq o={1} cols={G.cols} rows={G.rows} flip={P.flip}/><SceneBoard s={{a:0,b:P.end/4+1,...P}} f={f} g={G}/>
   {hand&&<><Hand list={hand.far} y={-.62} white={P.flip} g={G}/><Hand list={hand.near} y={G.rows+.95} white={!P.flip} g={G} ring={hr}/></>}</svg>
  <Audio src={staticFile('puzzle_'+P.id+'.wav')}/><Check f={f} P={P}/></AbsoluteFill>};
registerRoot(()=><><Composition id="Puzzle" component={Puzzle} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{}} calculateMetadata={({props})=>({durationInFrames:props.end?Math.round(props.end*BT):1})}/>{Object.keys(GAMES).map(id=><Composition key={id} id={id} component={V} defaultProps={{id}} width={1920} height={1080} fps={30} durationInFrames={(GAMES[id].END+3)*BAR+45}/>)}{Object.keys(GAMES).map(id=><Composition key={id+'T'} id={id+'Tall'} component={VT} defaultProps={{id}} width={1080} height={1920} fps={30} durationInFrames={tallLen(GAMES[id])}/>)}{[0,1].map(v=><React.Fragment key={v}><Composition id={v?'IntroTall':'Intro'} component={Intro} defaultProps={{tall:!!v}} width={v?1080:1920} height={v?1920:1080} fps={30} durationInFrames={120}/><Composition id={v?'OutroTall':'Outro'} component={Outro} defaultProps={{tall:!!v}} width={v?1080:1920} height={v?1920:1080} fps={30} durationInFrames={v?150:300}/></React.Fragment>)}<Composition id="Opera" component={Opera} width={1920} height={1080} fps={30} durationInFrames={Math.round(OP.END*BT)+12}/><Composition id="Hook" component={Hook} width={1920} height={1080} fps={30} durationInFrames={225}/></>);
