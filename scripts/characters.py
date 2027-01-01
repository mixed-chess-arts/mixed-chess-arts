"""
Writes src/lib/board/characters.ts: the characters on traditional pieces, as shapes, so they look the
same on every device. Needs fontTools and Noto Serif CJK Bold (SIL Open Font License 1.1):
python3 scripts/characters.py /usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc
"""
import sys
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTCollection

# ffish's letter, then the character. A capital is White's piece.
SETS = {
	'xiangqi': ('TC', 'K帥 A仕 B相 C炮 N傌 R俥 P兵 k將 a士 b象 c砲 n馬 r車 p卒'),
	'janggi': ('KR', 'K楚 P卒 k漢 p兵 a士 b象 c包 n馬 r車'),
	'shogi': ('JP', 'K玉 k王 r飛 b角 g金 s銀 n桂 l香 p歩 +r龍 +b馬 +s全 +n圭 +l杏 +pと'),
}

fonts = {font['name'].getDebugName(1).split()[-1]: font for font in TTCollection(sys.argv[1])}

def shape(font, character):
	glyphs = font.getGlyphSet()
	pen = SVGPathPen(glyphs, ntos=lambda n: str(round(n)))
	# A 400-unit square with its middle at 0, 0. Fonts count upwards, pictures downwards.
	glyphs[font.getBestCmap()[ord(character)]].draw(TransformPen(pen, (0.4, 0, 0, -0.4, -200, 152)))
	return pen.getCommands()

lines = [
	'/** Made by scripts/characters.py from Noto Serif CJK Bold, which is under the SIL Open Font License 1.1. */',
	'',
	'/** Keyed by variant, then by ffish\'s letter. A lower case letter is for both sides unless a capital has its own. */',
	'export type Characters = Record<string, Record<string, string>>;',
	'export const characters: Characters = {',
]
for variant, (region, pairs) in SETS.items():
	lines.append(f'\t{variant}: {{')
	for pair in pairs.split():
		lines.append(f"\t\t'{pair[:-1]}': '{shape(fonts[region], pair[-1])}', // {pair[-1]}")
	lines.append('\t},')
lines[-1] = '\t}'
lines.append('};')
open('src/lib/board/characters.ts', 'w').write('\n'.join(lines) + '\n')
