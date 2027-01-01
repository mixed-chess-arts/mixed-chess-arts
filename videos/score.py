"""Shared MCA score. compose(bars) gives any length on the same 96 bpm grid (one bar = 75 frames)."""
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from scipy.io import wavfile
sr=48000;B=.625
fr=lambda m:440*2**((m-69)/12)
def add(dry,x,t,g,pan=0):
    i=int(t*sr);n=min(len(x),len(dry)-i);a=(pan+1)*np.pi/4
    dry[i:i+n,0]+=x[:n]*g*np.cos(a);dry[i:i+n,1]+=x[:n]*g*np.sin(a)
def felt(m,d=4.):
    # felt piano: rounded attack, few harmonics, low notes ring longer, two slightly detuned strings
    t=np.arange(int(d*sr))/sr;f=fr(m);r=.75+max(0,m-48)*.035
    x=sum(np.sin(2*np.pi*f*c*k*np.sqrt(1+.0003*k*k)*t)*(.65*np.exp(-t*r*(1+.55*k)*1.6)+.35*np.exp(-t*r*.6*k))/k**2.1 for k in range(1,6) for c in(.9996,1.0004))
    return x*(1-np.exp(-t/.009))*np.minimum(1,(d-t)/.4)
def clack(g=1):
    t=np.arange(int(.16*sr))/sr
    return g*sum(np.sin(2*np.pi*f*t)*np.exp(-t*q)*a for f,q,a in((390,60,1),(870,90,.45),(1900,150,.15)))*np.minimum(1,t/.001)
def boom(g=1):
    t=np.arange(int(1.1*sr))/sr;rng=np.random.default_rng(3)
    low=np.sin(2*np.pi*(48*t+9*(1-np.exp(-t*9))))*np.exp(-t*5)
    n=sosfilt(butter(2,[120,1400],'band',fs=sr,output='sos'),rng.standard_normal(len(t)))*np.exp(-t*8)
    return g*(low+1.1*n)*np.minimum(1,t/.003)
# bass, then four inner notes, one long upper note. E minor colours that never fully resolve
BARS=[(40,(59,64,66,67),71),(38,(59,64,66,67),None),(36,(59,64,66,67),74),(36,(59,62,64,67),None),
      (45,(59,60,64,67),76),(42,(57,62,64,69),None),(43,(59,62,66,69),74),(47,(57,62,64,66),None)]
PAT=[0,1,3,2,1,3,2,1]   # quiet eighth-note figure
def compose(bars,seconds,hits=(),seed=7):
    N=int(seconds*sr);dry=np.zeros((N+4*sr,2));rng=np.random.default_rng(seed)
    for b in range(bars):
        T=b*4*B;bass,inn,top=BARS[b%8];last=b==bars-1
        if last:bass,inn,top=BARS[0]
        add(dry,felt(bass,5),T,.06,-.1);add(dry,felt(bass+12,5),T,.05,-.1)
        for i,p in enumerate([0,1,2,3] if last else PAT):
            if b==0 and i%2:continue
            v=.075*(1.25 if i in(0,3,6) else 1)*rng.uniform(.88,1.08)
            add(dry,felt(inn[p]),T+i*B/2+rng.uniform(0,.007),v,(p-1.5)*.22)
        if top and not last:add(dry,felt(top,4.5),T+B*2,.075,.2)
    hs=np.zeros_like(dry)
    for f,g,p,*k in hits:add(hs,(boom if k else clack)(g),f/30,1,p)
    n=int(2.6*sr);ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/sr*2.6)[:,None]
    ir=sosfilt(butter(2,[180,3200],'band',fs=sr,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
    src=dry+hs*.5
    wet=np.stack([fftconvolve(src[:,c],ir[:,c])[:len(dry)] for c in(0,1)],1)
    x=sosfilt(butter(1,4200,fs=sr,output='sos'),dry+wet*.38,axis=0)+hs
    x=x[:N]*np.minimum(1,(N-np.arange(N))/(1.6*sr))[:,None]
    return x
if __name__=='__main__':
    H=[(150+d*5,.05,(-1)**d*d*.08) for d in range(5)]+[(178,.055,0)]+[(188+d*3,.05,0) for d in(0,2,4)]+[(394,.2,.25),(488,.17,.25)]
    x=compose(8,21.5,H);x*=.6/abs(x).max()
    wavfile.write('public/music.wav',sr,(x*32767).astype(np.int16))
    y=compose(32,82);y*=.6/abs(y).max();print('80 s version ok, peak bar level spread',[round(20*np.log10(np.sqrt((y[int(b*2.5*sr):int((b+4)*2.5*sr)]**2).mean())),1) for b in range(0,32,8)])
