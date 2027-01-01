export const row=(y,a,b)=>{const r=[];for(let x=a;x<=b;x++)r.push([x,y]);return r};
export const col=(x,a,b)=>{const r=[];for(let y=a;y<=b;y++)r.push([x,y]);return r};
export const D=[[1,1],[1,-1],[-1,1],[-1,-1]],O=[[1,0],[-1,0],[0,1],[0,-1]];
export const ray=(x,y,ds,W=8,H=8,m=9)=>{const o=[];for(let n=1;n<=m;n++)for(const [dx,dy] of ds){const a=x+dx*n,b=y+dy*n;if(a>=0&&a<W&&b>=0&&b<H)o.push([a,b])}return o};
export const fromFen=(fen,f)=>{const o=[];fen.split('/').forEach((r,y)=>{let x=0;for(const c of r){if(c>='1'&&c<='9'){x+=+c;continue}o.push({c,x,y,...f(c,x,y)});x++}});return o};
