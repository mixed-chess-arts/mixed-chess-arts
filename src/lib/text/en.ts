import type { Ending, Side, VariantId } from '#lib/rules/index.ts';
import type { PlayableVariant } from '#lib/variants/playable.ts';

const western = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const sideName: Record<Side, string> = { white: 'White', black: 'Black' };
const other: Record<Side, Side> = { white: 'black', black: 'white' };
const numbers = ['zero', 'one', 'two', 'three', 'four'];

/** One step on a rules page. `picture` describes the board for people who cannot see it. */
interface Step {
	title: string;
	text: string;
	picture: string;
}

export interface VariantText {
	/** The link to its rules page. */
	how: string;
	/** The link to its board. */
	play: string;
	/** For the Variants page. */
	summary: string;
	/** For search engines. */
	description: string;
	intro: string;
	/** The title of the video, if there is one. */
	video?: string;
	playIntro: string;
	friendTitle: string;
	friendIntro: string;
	steps: Record<string, Step>;
}

/** The words for each variant's own pages. */
const rules = {
	atomic: {
		how: 'How atomic works',
		play: 'Play atomic',
		summary: 'Every capture explodes. Here a knight took on f7, and the blast removed the black king.',
		description: 'The rules of atomic chess in seven short steps, each with a picture.',
		intro: 'Same board, same pieces, same moves as Western chess. But now captures explode. Blow up the enemy king to win.',
		video: 'Video: atomic chess rules in 1 minute',
		playIntro: 'You against the computer. Capture next to its king to blow him up.',
		friendTitle: 'Atomic for two',
		friendIntro: 'Two players, one screen. Every capture explodes.',
		steps: {
			blast: {
				title: 'The blast',
				text: 'Both pieces vanish, along with everything one square around.',
				picture: 'A white rook takes a knight on d5. The rook, the knight, and the bishop, rook and knight beside it all vanish.'
			},
			pawns: {
				title: 'Pawns survive',
				text: 'The blast leaves pawns alone. A pawn only goes if it takes or is taken.',
				picture: 'The same board after the blast. The pawns on c5 and e4 are still there.'
			},
			kingCapture: {
				title: 'Kings can’t capture',
				text: 'The king would blow himself up.',
				picture: 'A white king on e3 may not take the knight on f4.'
			},
			win: {
				title: 'Win by explosion',
				text: 'You never have to touch the king. Just capture beside him.',
				picture: 'A white knight takes the pawn on f7. The black king on e8 is caught in the blast, so White wins.'
			},
			ownKing: {
				title: 'Mind your own king',
				text: 'You can’t make a capture that blows up your own king.',
				picture: 'A white rook on a3 may not take the knight on e3, because the white king is beside it on e2.'
			},
			touching: {
				title: 'Kings can touch',
				text: 'Side by side, check stops working. Taking one king would destroy both.',
				picture: 'The kings stand on e4 and e5. The black rook on a4 does not give check.'
			},
			checkmate: {
				title: 'Checkmate works too',
				text: 'No escape, and no explosion to save him.',
				picture: 'A white rook on d8 checkmates the black king on g8, behind his own pawns.'
			}
		}
	},

	antichess: {
		how: 'How antichess works',
		play: 'Play antichess',
		summary: 'Lose everything to win. If you can capture, you must. Here White’s bishop has to take the pawn.',
		description: 'The rules of antichess in seven short steps, each with a picture.',
		intro: 'Same board, same pieces, same moves as Western chess. But now you try to lose. Get rid of all your pieces to win.',
		video: 'Video: antichess rules in 1 minute',
		playIntro: 'You against the computer. Lose all your pieces to win. If you can capture, you must.',
		friendTitle: 'Antichess for two',
		friendIntro: 'Two players, one screen. Lose all your pieces to win. If you can capture, you must.',
		steps: {
			mustCapture: {
				title: 'You must capture',
				text: 'If you can take a piece, you have to. Here White has only one legal move.',
				picture: 'The white bishop on f1 has to take the pawn on b5.'
			},
			choose: {
				title: 'More than one?',
				text: 'Then you choose which piece to take.',
				picture: 'A white rook on d4 can take the knight on d7 or the bishop on g4.'
			},
			offer: {
				title: 'Attack by giving',
				text: 'Offer a piece, and your opponent has to take it. Each forced capture drags them where you want them.',
				picture: 'The black pawn on b5 has to take the white rook on a4.'
			},
			king: {
				title: 'The king is just another piece',
				text: 'He can be taken. There is no check, no checkmate and no castling.',
				picture: 'The black rook on e7 has to take the white king on e3. The game goes on.'
			},
			promotion: {
				title: 'Reach the far side',
				text: 'Your pawn becomes another piece. It can even become a king.',
				picture: 'A white pawn on b7 is one step from the far side.'
			},
			win: {
				title: 'Lose everything, win',
				text: 'The first player with no pieces left wins.',
				picture: 'The black rook on e7 has to take the last white piece, the pawn on e4. White wins.'
			},
			stuck: {
				title: 'Stuck? You win too',
				text: 'It is White’s turn with no legal move, so White wins.',
				picture: 'The white pawn on c4 is blocked by a black pawn on c5.'
			}
		}
	},

	chess: {
		how: 'How Western chess works',
		play: 'Play Western chess',
		summary: 'The one most people know. Long-range queens and patient endgames. Checkmate wins.',
		description: 'The rules of Western chess in short steps, each with a picture. Pieces, castling, en passant and checkmate.',
		intro: 'The one most people know. Two armies, one board. Attack the enemy king so that he can’t escape.',
		video: 'Video: Western chess rules in 2 minutes',
		playIntro: 'You against the computer. Trap its king to win.',
		friendTitle: 'Western chess for two',
		friendIntro: 'Two players, one screen. Trap the enemy king to win.',
		steps: {
			setup: {
				title: 'Sixteen pieces each',
				text: 'White moves first. Trap the enemy king to win. Each queen starts on her own colour.',
				picture: 'The starting position. From left to right along the back row: rook, knight, bishop, queen, king, bishop, knight, rook. Eight pawns stand in front.'
			},
			rook: {
				title: 'Rook',
				text: 'Any distance in a straight line.',
				picture: 'A white rook on c3 can move along its row and column, and can take the knight on g3.'
			},
			bishop: {
				title: 'Bishop',
				text: 'Any distance diagonally. So it stays on one colour for the whole game.',
				picture: 'A white bishop on d3 can move along both diagonals.'
			},
			queen: {
				title: 'Queen',
				text: 'Rook and bishop combined. The strongest piece.',
				picture: 'A white queen on d4 can move in all eight directions.'
			},
			knight: {
				title: 'Knight',
				text: 'Two squares straight, then one to the side. The only piece that can jump over others.',
				picture: 'A white knight on d4 is surrounded, but can still jump to eight squares.'
			},
			king: {
				title: 'King',
				text: 'One square in any direction, but never onto a square under attack.',
				picture: 'A white king on e2 can move to five squares. The black rook on d7 guards the three squares on the d column.'
			},
			pawn: {
				title: 'Pawn',
				text: 'One square forward, or two on its first move. It never goes back.',
				picture: 'A white pawn on e2 can move to e3 or e4.'
			},
			pawnCapture: {
				title: 'Pawns capture diagonally',
				text: 'One square diagonally forward. A pawn can’t take what is straight ahead.',
				picture: 'A white pawn on e4 can take the pawn on f5, but not the knight on e5.'
			},
			promotion: {
				title: 'Reach the far side',
				text: 'Your pawn must become a queen, rook, bishop or knight. Almost always a queen.',
				picture: 'A white pawn on f7 is one step from the far side.'
			},
			castling: {
				title: 'Castling',
				text: 'The king moves two squares towards a rook, and the rook hops over him. Only if neither has moved, with nothing in between.',
				picture: 'The white king on e1 can castle to g1 or c1. There is a white rook in each corner.'
			},
			noCastling: {
				title: 'When you can’t castle',
				text: 'You can’t castle out of check, through it, or into it.',
				picture: 'A black rook on f7 attacks f1, so the white king on e1 can’t pass over it.'
			},
			enPassant: {
				title: 'En passant',
				text: 'A pawn steps two squares and lands beside yours. You can take it as if it had moved only one, but only on your very next move.',
				picture: 'A black pawn has just moved from d7 to d5, beside a white pawn on e5. The white pawn can take it by moving to d6.'
			},
			check: {
				title: 'Check',
				text: 'Your king is attacked. You must stop it now: move away, block it, or take the attacker.',
				picture: 'A black rook on e7 attacks the white king on e1. The king can step aside, the bishop can block on e5, or the rook on h7 can take.'
			},
			checkmate: {
				title: 'Checkmate wins',
				text: 'The king is attacked and has no way out.',
				picture: 'A white rook on d8 checkmates the black king on g8, behind his own pawns.'
			},
			stalemate: {
				title: 'Stalemate is a draw',
				text: 'Black is not in check, but has no legal move. Nobody wins.',
				picture: 'The black king on h8 is not attacked, but the white queen on g6 guards every square around him.'
			},
			draws: {
				title: 'More ways to draw',
				text: 'The same position three times. Fifty moves each with no capture or pawn move. Or too few pieces left to checkmate.',
				picture: 'Only a white king, a white bishop and a black king are left, so nobody can win.'
			}
		}
	},

	chaturanga: {
		how: 'How chaturanga works',
		play: 'Play chaturanga',
		summary: 'From India, and the game chess came from. Ministers step one square, and elephants jump two squares diagonally.',
		description: 'The rules of chaturanga, the old Indian game that chess came from, in short steps with pictures.',
		intro: 'The old Indian game that chess came from. Elephants jump, and a minister stands where the queen would be.',
		video: 'Video: chaturanga rules in 90 seconds',
		playIntro: 'Ancient Indian chess against the computer. Trap its king to win.',
		friendTitle: 'Chaturanga for two',
		friendIntro: 'Ancient Indian chess for two players on one screen. Trap the enemy king to win.',
		steps: {
			setup: {
				title: 'Sixteen pieces each',
				text: 'White moves first. Trap the enemy king to win. The crosses on the board come from an older game and change nothing.',
				picture: 'The starting position. From left to right along the back row: rook, horse, elephant, minister, king, elephant, horse, rook. Eight soldiers stand in front.'
			},
			king: {
				title: 'King',
				text: 'One square in any direction. There is no castling.',
				picture: 'A white king on e3 can move to all eight squares around him.'
			},
			rook: {
				title: 'Rook',
				text: 'Any distance in a straight line. By far the strongest piece.',
				picture: 'A white rook on c3 can move along its row and column, and can take the horse on g3.'
			},
			horse: {
				title: 'Horse',
				text: 'Two squares straight, then one to the side. It jumps, just like a chess knight.',
				picture: 'A white horse on d4 is surrounded, but can still jump to eight squares.'
			},
			elephant: {
				title: 'Elephant',
				text: 'Exactly two squares diagonally. It jumps, so nothing can block it. Each elephant can only ever reach eight squares.',
				picture: 'A white elephant on e3 can jump to c1, c5, g1 and g5, even over the soldiers beside it.'
			},
			minister: {
				title: 'Minister',
				text: 'One square diagonally. It grew into the modern queen.',
				picture: 'A white minister on d3 can move to c2, c4, e2 and e4.'
			},
			soldier: {
				title: 'Soldier',
				text: 'One square forward, with no double step. It captures one square diagonally forward.',
				picture: 'A white soldier on e3 can move to e4 or take the soldier on f4.'
			},
			promotion: {
				title: 'Reach the far side',
				text: 'A soldier becomes a minister. There is no other choice.',
				picture: 'A white soldier on c7 is one step from the far side.'
			},
			checkmate: {
				title: 'Checkmate wins',
				text: 'The king is attacked and has no way out.',
				picture: 'A white rook on h8 attacks the black king on e8, and a rook on a7 guards the row in front of him.'
			},
			stalemate: {
				title: 'Stalemate wins too',
				text: 'No check here, but Black has no legal move, so Black loses.',
				picture: 'The black king on a8 is not attacked, but the white king and minister guard every square around him.'
			},
			loneKing: {
				title: 'A lone king fights on',
				text: 'Losing every other piece doesn’t end the game.',
				picture: 'The black king on f7 has no other pieces left, and still plays on against a white king and rook.'
			},
			draws: {
				title: 'Two ways to draw',
				text: 'The same position three times. Or seventy moves each with no capture and no soldier move.',
				picture: 'Each side has a king and a rook.'
			}
		}
	},

	xiangqi: {
		how: 'How xiangqi works',
		play: 'Play xiangqi',
		summary: 'Chinese chess. Cannons need a piece to jump over before they can capture. Kings never leave the palace.',
		description: 'The rules of xiangqi, or Chinese chess, in short steps with pictures. No need to read Chinese characters.',
		intro: 'Xiangqi is Chinese chess. Two armies face each other across a river, and cannons capture by jumping.',
		video: 'Video: xiangqi rules in 2 minutes',
		playIntro: 'Chinese chess against the computer. Trap its king to win.',
		friendTitle: 'Xiangqi for two',
		friendIntro: 'Chinese chess for two players on one screen. Trap the enemy king to win.',
		steps: {
			setup: {
				title: 'Sixteen pieces each',
				text: 'Pieces sit where the lines cross, not in the squares. White moves first. Trap the enemy king to win.',
				picture: 'The starting position. From left to right along the back row: rook, horse, elephant, guard, king, guard, elephant, horse, rook. Two cannons and five soldiers stand in front.'
			},
			palace: {
				title: 'The palace and the river',
				text: 'The king and his two guards never leave the palace, the box with the diagonal lines. The gap in the middle is the river.',
				picture: 'The two palaces are outlined. Each is three points wide and three deep, in the middle of a player’s back rows.'
			},
			king: {
				title: 'King',
				text: 'One step: up, down or sideways. Never diagonally, and never out of the palace.',
				picture: 'A white king on e2 can move to d2, e1, e3 and f2.'
			},
			guard: {
				title: 'Guard',
				text: 'One step diagonally, inside the palace.',
				picture: 'A white guard on e2, the middle of the palace, can move to its four corners.'
			},
			elephant: {
				title: 'Elephant',
				text: 'Exactly two points diagonally. It can never cross the river.',
				picture: 'A white elephant on e3 can move to c1, c5, g1 and g5.'
			},
			elephantBlocked: {
				title: 'Elephants can be blocked',
				text: 'Put any piece on the point in between, and that move is gone.',
				picture: 'A black soldier on f4 stops the white elephant on e3 from reaching g5.'
			},
			horse: {
				title: 'Horse',
				text: 'One point straight, then one diagonally outward.',
				picture: 'A white horse on e4 can move to eight points.'
			},
			horseBlocked: {
				title: 'Horses can be blocked',
				text: 'It can’t jump like a chess knight. Block the first step, and those moves are gone.',
				picture: 'A white soldier on e5 stops the white horse on e4 from reaching d6 and f6. The other six moves are still there.'
			},
			rook: {
				title: 'Rook',
				text: 'Any distance in a straight line. The strongest piece.',
				picture: 'A white rook on c4 can move along its row and column, and can take the horse on h4.'
			},
			cannon: {
				title: 'Cannon',
				text: 'It moves just like the rook.',
				picture: 'A white cannon on h3 can move along its row and column.'
			},
			cannonCapture: {
				title: 'To capture, it must jump',
				text: 'Exactly one piece in between, yours or theirs. But look first: here the rook takes it straight back.',
				picture: 'A white cannon on h3 jumps the black cannon on h8 to take the horse on h10. A black rook stands beside it on i10.'
			},
			soldier: {
				title: 'Soldier',
				text: 'One step forward at a time. It captures the same way it moves.',
				picture: 'A white soldier on e4 has not crossed the river. It can only move to e5.'
			},
			soldierCrossed: {
				title: 'Past the river',
				text: 'Now it can also step sideways. Never backwards, and it never becomes another piece.',
				picture: 'A white soldier on e6 has crossed the river. It can move to d6, e7 or f6.'
			},
			facingKings: {
				title: 'The kings can never face each other',
				text: 'Not on an open line, with nothing in between. So this horse is stuck. Any move would open the line.',
				picture: 'A white horse on e5 stands between the two kings, on e1 and e10. All eight of its moves are crossed out.'
			},
			endlessChecks: {
				title: 'No endless checks',
				text: 'Keep repeating the same check, or keep chasing the same piece, and you lose.',
				picture: 'A white rook on i10 checks the black king on e10. He can only step to e9, where the rook can check him again.'
			},
			checkmate: {
				title: 'Checkmate wins',
				text: 'The king is attacked and has no way out.',
				picture: 'A white rook on i10 attacks the black king on e10, and a rook on a9 guards the row in front of him.'
			},
			stalemate: {
				title: 'Stalemate wins too',
				text: 'No check here, but Black has no legal move, so Black loses.',
				picture: 'The black king on d10 is not attacked. A white soldier guards d9, and stepping to e10 would face the white king.'
			},
			draws: {
				title: 'Ways to draw',
				text: 'The same position three times, if nobody is forcing it. Fifty moves each with no capture. Or too few pieces left to win.',
				picture: 'Each side has a king and a rook.'
			}
		}
	},

	janggi: {
		how: 'How janggi works',
		play: 'Play janggi',
		summary: 'Korean chess. No river, and cannons always jump. You can pass, and points can decide the game.',
		description: 'The rules of janggi, or Korean chess, in short steps with pictures. No need to read Korean or Chinese characters.',
		intro: 'Janggi is Korean chess. It looks like xiangqi, but there is no river, cannons always jump, and you can pass.',
		video: 'Video: janggi rules in 2 minutes',
		playIntro: 'Korean chess against the computer. Trap its king, or win on points.',
		friendTitle: 'Janggi for two',
		friendIntro: 'Korean chess for two players on one screen. Trap the enemy king, or win on points.',
		steps: {
			setup: {
				title: 'Sixteen pieces each',
				text: 'Pieces sit where the lines cross. White moves first. Trap the enemy king to win.',
				picture: 'The starting position. From left to right along the back row: rook, horse, elephant, guard, gap, guard, elephant, horse, rook. The king stands in front of the gap, with two cannons and five soldiers ahead.'
			},
			palace: {
				title: 'The palace',
				text: 'The king starts in the centre. He and his guards never leave this box with the diagonal lines.',
				picture: 'The two palaces are outlined. Each is three points wide and three deep, with a king in the centre and two guards behind him.'
			},
			chooseSetup: {
				title: 'Choose your setup',
				text: 'Before your first move, you may swap the horse and elephant on either side.',
				picture: 'The starting position, but White has swapped the horse and elephant on the left. The elephant is now on b1 and the horse on c1.'
			},
			king: {
				title: 'King',
				text: 'One step along any line in the palace, diagonals too.',
				picture: 'A white king on e2, the centre of the palace, can move to all eight points around him.'
			},
			guard: {
				title: 'Guard',
				text: 'It moves like the king. The diagonals only touch the corners and the centre.',
				picture: 'A white guard on d3, a corner of the palace, can move to d2, e2 and e3.'
			},
			rook: {
				title: 'Rook',
				text: 'Any distance in a straight line. The strongest piece.',
				picture: 'A white rook on c4 can move along its row and column, and can take the horse on h4.'
			},
			rookPalace: {
				title: 'Palace diagonals',
				text: 'Inside a palace, rooks and cannons can also use the diagonal lines.',
				picture: 'A white rook on d8, a corner of the black palace, can slide through the centre to take the guard on f10.'
			},
			horse: {
				title: 'Horse',
				text: 'One point straight, then one diagonally outward.',
				picture: 'A white horse on e4 can move to eight points.'
			},
			horseBlocked: {
				title: 'Horses can be blocked',
				text: 'It can’t jump like a chess knight. Block the first step, and those moves are gone.',
				picture: 'A white soldier on e5 stops the white horse on e4 from reaching d6 and f6. The other six moves are still there.'
			},
			elephant: {
				title: 'Elephant',
				text: 'One point straight, then two diagonally outward. There is no river, so it can go anywhere.',
				picture: 'A white elephant on e4 can move to eight points, each three rows or three columns away.'
			},
			elephantBlocked: {
				title: 'Elephants can be blocked',
				text: 'Any piece along that path blocks it.',
				picture: 'A black soldier on f6 stops the white elephant on e4 from reaching g7. The other seven moves are still there.'
			},
			cannon: {
				title: 'Cannon',
				text: 'It must jump exactly one piece. Not only to capture. Even to move.',
				picture: 'A white cannon on c1 jumps the soldier on c4. It can land on c5, c6 or c7, or take the horse on c8.'
			},
			cannonLimits: {
				title: 'Cannons ignore cannons',
				text: 'A cannon can never jump another cannon, and can never capture one.',
				picture: 'A white cannon on g2 can’t jump the black cannon on g5 to take the soldier on g8. It can jump the soldier on e2, but can’t take the cannon on b2.'
			},
			soldier: {
				title: 'Soldier',
				text: 'One step forward or sideways, right from the start. Never backwards.',
				picture: 'A white soldier on e4 can move to d4, e5 or f4.'
			},
			soldierPalace: {
				title: 'Soldiers in the palace',
				text: 'In the enemy palace, a soldier can go forward along the diagonals too.',
				picture: 'A white soldier on d8, a corner of the black palace, can move to c8, d9, e8 or e9.'
			},
			pass: {
				title: 'You can pass',
				text: 'Skip your turn any time you are not in check. If both players pass in a row, the game ends and points decide.',
				picture: 'White has a king and a soldier against a king and a rook. The white king is not in check, so White may pass.'
			},
			facingKings: {
				title: 'When the kings face',
				text: 'This is called bikjang. The next player must break it, or pass. A pass ends the game right there, and points decide.',
				picture: 'The kings stand on e2 and e9 with nothing between them. The black king can step to d9, d10, f8, f9 or f10.'
			},
			points: {
				title: 'Count the points',
				text: 'Add up what each player has left. Whoever moves second gets 1.5 extra, so nobody ties.',
				picture: 'Rook 13, cannon 7, horse 5, elephant 3, guard 3, soldier 2.'
			},
			checkmate: {
				title: 'Checkmate wins',
				text: 'The king is attacked and has no way out. There is no stalemate, because you can pass instead.',
				picture: 'A white rook on i10 attacks the black king on e10, and a rook on a9 guards the row in front of him.'
			},
			noDraws: {
				title: 'There are no draws',
				text: 'Points also decide after the same position three times, fifty moves each with no capture, or too few pieces left to win.',
				picture: 'Each side has a king and a rook. The points are level, so the 1.5 extra decides it for Black.'
			},
			endlessChecks: {
				title: 'No endless checks',
				text: 'Keep repeating the same check, and you lose, whatever the points say.',
				picture: 'A white rook on i10 checks the black king on e10. He can only step to e9, where the rook can check him again.'
			}
		}
	},

	shogi: {
		how: 'How shogi works',
		play: 'Play shogi',
		summary: 'Japanese chess. Captured pieces change sides, and you can drop them back on the board.',
		description: 'The rules of shogi, or Japanese chess, in short steps with pictures. No need to read Japanese characters.',
		intro: 'Shogi is Japanese chess. The pieces you capture join your side, and you can drop them back on the board.',
		video: 'Video: shogi rules in 2 minutes',
		playIntro: 'Japanese chess against the computer. Trap its king to win.',
		friendTitle: 'Shogi for two',
		friendIntro: 'Japanese chess for two players on one screen. Trap the enemy king to win.',
		steps: {
			setup: {
				title: 'Twenty pieces each',
				text: 'White moves first. Trap the enemy king to win.',
				picture: 'The starting position. Back row: lance, knight, silver, gold, king, gold, silver, knight, lance. In front of them are a bishop and a rook, then nine pawns.'
			},
			direction: {
				title: 'The point shows the way',
				text: 'Pieces point at the enemy. On real sets both sides are the same colour, so the point shows who owns a piece.',
				picture: 'White’s pieces point up the board. Black’s point down.'
			},
			king: {
				title: 'King',
				text: 'One square in any direction.',
				picture: 'A white king on e3 can move to all eight squares around it.'
			},
			rook: {
				title: 'Rook',
				text: 'Any distance in a straight line. You only get one.',
				picture: 'A white rook on c4 can move along its row and column, and can take the silver on g4.'
			},
			bishop: {
				title: 'Bishop',
				text: 'Any distance diagonally. You only get one.',
				picture: 'A white bishop on e4 can move along both diagonals.'
			},
			gold: {
				title: 'Gold',
				text: 'One square in any direction, except diagonally back.',
				picture: 'A white gold on e4 can move to d5, e5, f5, d4, f4 or e3.'
			},
			silver: {
				title: 'Silver',
				text: 'One square diagonally, or straight forward.',
				picture: 'A white silver on e4 can move to d5, e5, f5, d3 or f3.'
			},
			knight: {
				title: 'Knight',
				text: 'Two forward, one sideways. It jumps, but never goes back.',
				picture: 'A white knight on e3 jumps the pawn in front of it, to d5 or f5.'
			},
			lance: {
				title: 'Lance',
				text: 'Any distance, but only straight forward.',
				picture: 'A white lance on e2 can move to any square ahead of it in its column.'
			},
			pawn: {
				title: 'Pawn',
				text: 'One square forward. It captures straight ahead too.',
				picture: 'A white pawn on e4 can take the black pawn on e5.'
			},
			zone: {
				title: 'The promotion zone',
				text: 'The last three rows. Move into the zone, inside it or out of it, and you may promote the piece.',
				picture: 'The last three rows are outlined. A white silver on e6 can enter at d7, e7 or f7 and promote.'
			},
			forced: {
				title: 'Sometimes you must',
				text: 'If a piece could never move again, it has to promote.',
				picture: 'A white pawn on e8 moves to e9, the last row, so it must promote.'
			},
			becomesGold: {
				title: 'Four become golds',
				text: 'A promoted silver, knight, lance or pawn moves like a gold. The bar shows it has promoted.',
				picture: 'A promoted white silver on e5 can move to d6, e6, f6, d5, f5 or e4.'
			},
			dragon: {
				title: 'Dragon',
				text: 'A promoted rook also moves one square diagonally.',
				picture: 'A white dragon on e5 can move along its row and column, and one square diagonally.'
			},
			dragonHorse: {
				title: 'Dragon horse',
				text: 'A promoted bishop also moves one square straight.',
				picture: 'A white dragon horse on e5 can move along both diagonals, and one square up, down or sideways.'
			},
			capture: {
				title: 'Captures change sides',
				text: 'Take a piece, and it is yours to use. It always loses its promotion.',
				picture: 'A white rook on g3 takes the silver on g6. White already has a captured pawn.'
			},
			drop: {
				title: 'Drop it back in',
				text: 'Instead of moving, put a captured piece on almost any empty square.',
				picture: 'White has a captured pawn and silver, and can drop the silver on d7.'
			},
			twoPawns: {
				title: 'One pawn in a column',
				text: 'You can’t drop a pawn in a column where you already have one. Promoted pawns don’t count.',
				picture: 'White has a pawn on c3, so the captured pawn can’t be dropped anywhere else in that column.'
			},
			stuck: {
				title: 'No stuck pieces',
				text: 'You can’t drop a piece where it could never move. So no pawn or lance on the last row, and no knight on the last two.',
				picture: 'White has a captured knight, lance and pawn. None of them can be dropped on the last row.'
			},
			pawnMate: {
				title: 'No checkmate by pawn drop',
				text: 'A dropped pawn may give check, but not checkmate. Any other piece may.',
				picture: 'A pawn dropped on e8 would be checkmate, so White can’t drop it there.'
			},
			checkmate: {
				title: 'Checkmate wins',
				text: 'The king is attacked and has no way out. A dropped piece can do it.',
				picture: 'A white gold on e8, protected by a pawn on e7, attacks the black king on e9.'
			},
			noMoves: {
				title: 'No legal move loses',
				text: 'It is rare, but if you can’t move or drop anything, you lose.',
				picture: 'The black king on a9 is not in check, but white golds on b7 and c8 cover every square around it.'
			},
			repetition: {
				title: 'No endless loops',
				text: 'The same position four times is a draw. But if one side kept giving check, that side loses.',
				picture: 'A white rook on i9 checks the black king on e9. The king can step away, and the rook can check again.'
			}
		}
	}
} satisfies Record<PlayableVariant, VariantText>;

/**
 * Every word shown to a visitor, on screen or by a screen reader. Another language is a file with the
 * same shape: `const ja: Text = { ... }`. Whole sentences are functions, so each language can put its
 * words in its own order.
 */
export const en = {
	siteName: 'Mixed Chess Arts',

	/** `menu` is the button that opens all of these on a small screen. */
	nav: { skip: 'Skip to the main part', label: 'Main', variants: 'Variants', puzzle: 'Puzzle', survival: 'Survival', friend: 'Challenge a friend', analysis: 'Analysis board', discord: 'Discord', menu: 'Menu' },

	footer: {
		title: 'Join the Discord',
		text: 'Ask about the rules, or find someone to play.',
		join: 'Open Discord',
		source: 'Source code',
		qrAlt: 'QR code that opens the Discord',
		qrCaption: 'Scan with your phone',
		languages: 'Languages',
		/** Shown below a translation until a fluent player has checked it. The second part is a link. */
		unreviewed: 'This translation is new.',
		tellUs: 'Tell us if something is wrong.'
	},

	/** Words in the pictures shown when someone shares a link. See scripts/share-images.mjs. */
	share: {
		home: 'Learn and play seven kinds of chess in your browser. Free, with no account.',
		variantsTitle: 'Seven variants',
		variants: 'Atomic, antichess, Western chess, chaturanga, xiangqi, janggi and shogi.',
		puzzle: 'A new one every day, in one of seven variants. Find the win.'
	},

	/** The privacy policy and terms themselves are in legal.ts, in English only. */
	legal: {
		privacy: { title: 'Privacy policy', description: 'What Mixed Chess Arts keeps on your device, what it never collects, and the other services it uses.' },
		terms: { title: 'Terms of use', description: 'The terms for using the Mixed Chess Arts website.' },
		englishOnly: 'This page is in English only.'
	},

	licences: {
		title: 'Licences',
		description: 'The free software, puzzles and font behind Mixed Chess Arts, and the licences they come under.',
		ours: 'The code of this site is free software. You may use, change and share it under the GNU Affero General Public License, version 3.',
		name: 'The Mixed Chess Arts name and logo are not covered. Please give your own version a different name and logo.',
		read: 'Read the licence',
		others: 'Built with other people’s work',
		under: (licence: string) => `Licence: ${licence}`,
		uses: {
			rules: 'Knows the rules of every variant.',
			board: 'Draws the board and moves the pieces.',
			engine: 'The computer you play against.',
			puzzles: 'Real games behind some of the daily puzzles.',
			font: 'The typeface.',
			characters: 'The characters on traditional pieces.',
			pages: 'Puts the pages together.'
		}
	},

	notFound: { title: 'Page not found', text: 'There is nothing at this address.' },
	broken: { title: 'Something went wrong', text: 'This page did not load. Please try again.' },

	home: {
		description: 'Play atomic chess in your browser, free and with no account. Every capture explodes.',
		headline: ['Seven variants.', 'Two fighters.'],
		hint: 'This is atomic. You are White. Capture next to the black king to blow him up.',
		/** For every first game but atomic. */
		mateHint: (name: string, moves: number, _variant: VariantId) => `This is ${name.toLowerCase()}. You are White. Checkmate in ${numbers[moves]}.`,
		wrong: 'Not that one. Try another move.',
		shown: 'That was the answer.',
		pitch: 'You know this one. Now try one you don’t.',
		full: 'Play a full game',
		about: 'Pick your best variant, then survive theirs. Mixed Chess Arts puts players from different chess traditions in one match.',
		discord: 'Join the Discord',
		/** Under the names in the menu. */
		features: {
			survival: { teaser: 'Beat one computer opponent after another, and see how long you last.', go: 'Start a run' },
			friend: { teaser: 'Send a link and play someone on their own device.', go: 'Make a link' },
			analysis: { teaser: 'Step through a game and see what else could have happened.', go: 'Open the board' }
		}
	},

	puzzle: {
		title: 'Puzzle of the day',
		description: 'A new puzzle every day, in one of seven chess variants. Find the win.',
		teaser: 'The win is one, two or three moves away. There is a new one every day, in any of the seven variants.',
		solveToday: 'Solve today’s puzzle',
		/**
		 * `mate` is the variant, as some have their own word for checkmate. It is null in atomic and
		 * antichess, which are not always won that way.
		 */
		goal: (solver: Side, moves: number, mate: VariantId | null) => `${sideName[solver]} to move. ${mate ? `Checkmate in ${numbers[moves]}.` : `Win in ${numbers[moves]}.`}`,
		watch: (solver: Side) => `Watch ${sideName[other[solver]]}’s move.`,
		start: (solver: Side) => `Tap a ${solver} piece, then tap where it goes.`,
		wrong: (moves: number, mate: VariantId | null) => `Not that one. ${mate ? `Look for checkmate in ${numbers[moves]}.` : `Look for a win in ${numbers[moves]}.`}`,
		right: 'Yes. Keep going.',
		next: (solver: Side) => `${sideName[other[solver]]} replied. What now?`,
		hinted: (piece: string, square: string | null) => (square ? `Move the ${piece} on ${square}.` : `Drop the captured ${piece}.`),
		showing: 'Here is the answer.',
		solved: (wrong: number, hinted: boolean, mate: VariantId | null) => {
			const how = wrong ? ` after ${wrong} wrong ${wrong === 1 ? 'move' : 'moves'}` : hinted ? ' with a hint' : ' first try';
			return `${mate ? 'Checkmate.' : 'You win.'} Solved${how}. Come back tomorrow for a new one.`;
		},
		shown: (mate: VariantId | null) => `${mate ? 'Checkmate.' : 'You win.'} That was the answer. Come back tomorrow for a new one.`,
		hint: 'Hint',
		answer: 'Show the answer',
		again: 'Try again',
		source: 'From a real game',
		selfPlay: 'From a game the computer played against itself',
		/** Shogi problems by tradition check on every move, so say when one does not. */
		quiet: 'Not every move here is a check.'
	},

	variantsPage: {
		title: 'Variants',
		description: 'Play atomic, antichess, Western chess, chaturanga, xiangqi, janggi and shogi in your browser, free and with no account.',
		intro: 'All seven are ready to play. White always moves first.',
		teaser: 'Lose all your pieces to win, or fire a cannon across a river. All seven variants are ready to play.',
		see: 'See the variants'
	},

	rulesPage: {
		playComputer: 'Play the computer',
		playFriend: 'Play a friend on one screen',
		groups: {
			board: 'The board',
			pieces: 'The pieces',
			special: 'Special moves',
			limits: 'Two special rules',
			points: 'Passing and points',
			promotion: 'Promotion',
			drops: 'Captured pieces',
			endings: 'How it ends'
		}
	},

	rules,

	variants: {
		chess: 'Western chess',
		antichess: 'Antichess',
		atomic: 'Atomic',
		chaturanga: 'Chaturanga',
		xiangqi: 'Xiangqi',
		janggi: 'Janggi',
		shogi: 'Shogi'
	},

	/** Piece names by ffish's letters. ffish writes chaturanga's elephant as b and minister as q. */
	pieces: {
		chess: western,
		antichess: western,
		atomic: western,
		chaturanga: { p: 'soldier', n: 'horse', b: 'elephant', r: 'rook', q: 'minister', k: 'king' },
		xiangqi: { p: 'soldier', a: 'guard', b: 'elephant', c: 'cannon', n: 'horse', r: 'rook', k: 'king' },
		janggi: { p: 'soldier', a: 'guard', b: 'elephant', c: 'cannon', n: 'horse', r: 'rook', k: 'king' },
		shogi: {
			p: 'pawn', l: 'lance', n: 'knight', s: 'silver', g: 'gold', b: 'bishop', r: 'rook', k: 'king',
			'+p': 'promoted pawn', '+l': 'promoted lance', '+n': 'promoted knight', '+s': 'promoted silver', '+b': 'dragon horse', '+r': 'dragon'
		}
	},

	board: {
		style: { title: 'Pieces', symbols: 'Symbols', traditional: 'Traditional' },
		label: (variant: string) => `${variant} board`,
		/**
		 * `note` is what happened there last, if anything. `variant` is for languages whose word for check
		 * depends on the game, as in Japanese and Korean. English does not need it.
		 */
		square: (
			square: string,
			side: Side | null,
			piece: string,
			canMoveHere: boolean,
			note: 'from' | 'to' | 'check' | null,
			_variant: VariantId
		) =>
			[
				square,
				side ? `${side} ${piece}` : 'empty',
				...(note ? [{ from: 'moved from here', to: 'just moved', check: 'in check' }[note]] : []),
				...(canMoveHere ? ['can move here'] : [])
			].join(', '),
		/** Shown when someone uses the board with a keyboard. */
		keys: (hands: boolean) =>
			'Arrow keys move around the board. Enter picks up a piece and puts it down. Escape cancels.' +
			(hands ? ' Captured pieces are buttons above and below the board.' : ''),
		held: (piece: string, square: string | null, places: string[]) =>
			`Holding the ${square ? `${piece} on ${square}` : `captured ${piece}`}. It can go to ${places.length > 10 ? `${places.length} places` : places.join(', ')}.`,
		putDown: 'Put down.',
		cannotGo: 'It can’t go there. Put down.',
		cannotMove: 'That piece can’t move now.',
		noPiece: 'There is no piece here.',
		promote: 'Choose a piece',
		/** For shogi, where promoting is a choice. */
		promoteOr: { title: 'Promote this piece?', yes: 'Promote', no: 'Keep' },
		hand: (side: Side) => `${sideName[side]}’s captured pieces`,
		emptyHand: (side: Side) => `${sideName[side]} has no captured pieces.`,
		inHand: (piece: string, count: number) => `${piece}, ${count} to drop`,
		handLabel: 'Captured',
		cancel: 'Cancel'
	},

	/** Moves in words, for screen readers. */
	moves: {
		piece: (side: Side, piece: string, square: string) => `${side} ${piece} on ${square}`,
		move: (side: Side, piece: string, from: string, to: string) => `${sideName[side]} ${piece}, ${from} to ${to}.`,
		take: (side: Side, piece: string, from: string, taken: string, to: string) =>
			`${sideName[side]} ${piece} on ${from} takes ${taken} on ${to}.`,
		drop: (side: Side, piece: string, to: string) => `${sideName[side]} drops a ${piece} on ${to}.`,
		castle: (side: Side, to: string) => `${sideName[side]} castles. King to ${to}.`,
		pass: (side: Side) => `${sideName[side]} passes.`,
		becomes: (piece: string) => `It becomes a ${piece}.`,
		explode: (others: string[]) => (others.length ? `They explode, and so do ${others.join(', ')}.` : 'They explode.'),
		takenBack: 'Move taken back.',
		newGame: 'New game.'
	},

	play: {
		loading: 'Setting up the board.',
		failed: 'The board did not load. Check your connection and try again.',
		retry: 'Try again',
		undo: 'Undo',
		flip: 'Flip board',
		newGame: 'New game',
		confirmNewGame: 'Start a new game? This one will be lost.',
		toMove: (side: Side) => `${sideName[side]} to move.`,
		check: (_variant: VariantId) => 'Check.',
		mustCapture: 'You must capture.',
		pass: 'Pass',
		passed: (side: Side) => `${sideName[side]} passed. If you pass too, the game ends and points decide.`,
		facing: 'The kings face each other. Break it, or pass and let points decide.',
		points: ({ white, black }: Record<Side, string>) => `Points: White ${white}, Black ${black}.`,
		pointsDecide: 'Points decide.',
		setup: 'Before you move: swap a horse and elephant',
		swap: (side: Side | null, end: 'left' | 'right') => (side ? `${sideName[side]}, ${end}` : end === 'left' ? 'Left' : 'Right'),
		wins: (side: Side) => `${sideName[side]} wins.`,
		draw: 'Draw.',
		yourMove: 'Your move.',
		thinking: (side: Side) => `${sideName[side]} is thinking.`,
		preparing: 'Getting the computer ready.',
		stuck: 'The computer could not reply. Check your connection and try again.',
		playAs: (side: Side) => `Play ${sideName[side]}`,
		experience: { ask: 'New to this, or have you played before?', new: 'New to this', played: 'Played before' },
		level: 'Level',
		/** What a level is like. Each level picks one of these in src/lib/engine/levels.ts. */
		levels: {
			mostlyRandom: 'Plays mostly random moves. Start here.',
			manyRandom: 'Still plays a lot of random moves.',
			mixed: 'Mixes good moves with random ones.',
			someRandom: 'Mostly good moves, with some random ones.',
			shallow: 'No random moves, but it does not look far ahead.',
			full: 'Full strength. Very hard to beat.'
		},
		youWin: 'You win.',
		youLose: 'You lose.'
	},

	/**
	 * Why a game ended. `winner` is null for a draw, and `turn` is the side to move.
	 * `pawn` names the piece whose moves restart the move limit, or is null if only captures do.
	 * `onPoints` is for janggi, when the score decided it. `times` is how often a position may come up.
	 */
	endReason: (
		reason: Ending,
		winner: Side | null,
		turn: Side,
		pawn: string | null,
		onPoints: boolean,
		times: number,
		_variant: VariantId
	): string => {
		switch (reason) {
			case 'checkmate':
				return 'Checkmate.';
			case 'king-exploded':
				return `The ${winner ? other[winner] : turn} king exploded.`;
			case 'no-pieces':
				return `${sideName[winner ?? turn]} has no pieces left.`;
			case 'stalemate':
				return `${sideName[turn]} has no legal move.`;
			case 'insufficient-material':
				return 'Neither side has enough pieces left to win.';
			case 'move-limit':
				return pawn ? `Too many moves without a capture or a ${pawn} move.` : 'Too many moves without a capture.';
			case 'repetition':
				if (winner && !onPoints) return `The same position came up ${numbers[times]} times, and ${sideName[other[winner]]} was forcing it.`;
				return `The same position came up ${numbers[times]} times.`;
			case 'facing-kings':
				return 'The kings faced each other.';
			case 'both-passed':
				return 'Both sides passed.';
			case 'time':
				return `${sideName[winner ? other[winner] : turn]} ran out of time.`;
			case 'resigned':
				return `${sideName[winner ? other[winner] : turn]} resigned.`;
			case 'too-long':
				return 'The game reached the limit of 500 moves.';
		}
	}
};

type Pieces = typeof en.pieces;

/** A translation may add a capital letter where White's piece has its own name, as in xiangqi: `k: '将', K: '帅'`. */
export type Text = Omit<typeof en, 'pieces'> & { pieces: { [V in keyof Pieces]: Pieces[V] & { [white: Uppercase<string>]: string } } };
