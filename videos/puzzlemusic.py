"""Writes the music for one puzzle, with a sound on every move. usage: puzzlemusic.py <puzzle id>"""
import json,sys
import numpy as np
from scipy.io import wavfile
import score as S
id=sys.argv[1]
with open(f'data/{id}.json') as file:d=json.load(file)
F=18.75  # frames in a beat
# a tap for each move, louder for a capture, and a low boom for an explosion
h=[(round(b*F,1),g,p,*([1] if boom else [])) for b,g,p,boom in d['hits']]
h+=[((d['think'][1]-1.6*(3-i))*F,.045,0) for i in range(3)]
x=S.compose(-(-int(d['end'])//4),d['end']*.625,h)
wavfile.write(f'public/puzzle_{id}.wav',48000,(x*.6/abs(x).max()*32767).astype(np.int16))
