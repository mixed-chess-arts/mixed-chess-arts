-- Fight nights that are over, and those still going. ../src/night-store.ts writes and reads them.

CREATE TABLE nights (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	starts INTEGER NOT NULL, -- milliseconds, like every time here
	place TEXT NOT NULL,
	ended INTEGER NOT NULL,
	people INTEGER NOT NULL, -- who played at least one game
	games INTEGER NOT NULL,
	best_person TEXT, -- the longest reign
	best_defences INTEGER
);
CREATE INDEX nights_by_start ON nights (ended, starts);

CREATE TABLE night_people (
	night TEXT NOT NULL,
	person TEXT NOT NULL,
	name TEXT, -- empty for someone who asked to be "Guest"
	games INTEGER NOT NULL,
	wins INTEGER NOT NULL,
	draws INTEGER NOT NULL,
	variants INTEGER NOT NULL,
	defences INTEGER NOT NULL,
	PRIMARY KEY (night, person)
);

CREATE TABLE night_games (
	night TEXT NOT NULL,
	n INTEGER NOT NULL, -- in the order they ended, from 0
	kind TEXT NOT NULL, -- throne, title or decider
	throne INTEGER,
	variant TEXT NOT NULL,
	first TEXT NOT NULL, -- on a throne, the champion
	second TEXT NOT NULL,
	white TEXT, -- empty if nobody said
	winner TEXT, -- empty for a draw
	by_hand INTEGER NOT NULL,
	at INTEGER NOT NULL,
	record TEXT, -- as writeRecord in src/lib/games/record.ts writes it
	PRIMARY KEY (night, n)
);

CREATE TABLE night_titles (
	night TEXT NOT NULL,
	n INTEGER NOT NULL,
	variant TEXT NOT NULL,
	winner TEXT NOT NULL,
	PRIMARY KEY (night, n)
);
