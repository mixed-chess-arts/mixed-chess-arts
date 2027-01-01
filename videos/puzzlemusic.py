import subprocess,json,sys;sys.path.insert(0,'.')
import score as S,numpy as np;from scipy.io import wavfile
id=sys.argv[1]
js="import fs from 'fs';const m=await import('data:text/javascript;base64,'+fs.readFileSync('src/puzzles.js').toString('base64'));console.log(JSON.stringify(m.PUZZLES['%s']))"%id
d=json.loads(subprocess.run(['node','--input-type=module','-e',js],capture_output=True,text=True,check=True).stdout);h=[]
for p in d['pieces']:
    for e in p['ev']:h.append((round(e[0]*18.75,1),.18 if len(e)>3 else .09,(e[1]-3.5)*.08))
for i in range(3):h.append(((d['think'][1]-1.6*(3-i))*18.75,.045,0))
x=S.compose(-(-int(d['end'])//4),d['end']*.625,h);wavfile.write(f'public/puzzle_{id}.wav',48000,(x*.6/abs(x).max()*32767).astype(np.int16));print(d['end']*.625,'s')
