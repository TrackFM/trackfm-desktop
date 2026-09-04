CREATE TABLE IF NOT EXISTS artists (
    id INTEGER PRIMARY KEY,
    mbzid TEXT UNIQUE,
    name TEXT NOT NULL,
    image_url TEXT DEFAULT "/artist/default.png"
);

CREATE TABLE IF NOT EXISTS albums (
    id INTEGER PRIMARY KEY,
    mbzid TEXT UNIQUE,
    title TEXT NOT NULL,
    image_url TEXT DEFAULT "/album/default.png",
    length SMALLINT,
    artist_id INTEGER NOT NULL REFERENCES artists (id),
    year INTEGER
);

CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER PRIMARY KEY,
    mbzid TEXT UNIQUE,
    path TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    album_id INTEGER REFERENCES albums (id),
    track_no INTEGER,
    duration_ms INTEGER,
    play_count INTEGER NOT NULL DEFAULT 0,
    last_played_at TIMESTAMP DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks (album_id);