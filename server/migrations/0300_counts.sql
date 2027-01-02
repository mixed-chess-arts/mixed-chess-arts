-- The anonymous counts: one total for each name on each day, and nothing about who it was.
-- The names are in src/lib/seven/counts.ts. Days begin at midnight UTC.
CREATE TABLE counts (
	day TEXT NOT NULL,
	name TEXT NOT NULL,
	total INTEGER NOT NULL,
	PRIMARY KEY (day, name)
) WITHOUT ROWID;
