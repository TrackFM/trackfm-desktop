CREATE TABLE IF NOT EXISTS artists (
    id INTEGER PRIMARY KEY,
    mbzid TEXT DEFAULT NULL,
    name TEXT NOT NULL UNIQUE,
    image_url TEXT DEFAULT "/artist/default.png"
);

CREATE TABLE IF NOT EXISTS albums (
    id INTEGER PRIMARY KEY,
    mbzid TEXT DEFAULT NULL,
    path TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    thumbnail_url TEXT DEFAULT "/album/default.png",
    cover_url TEXT DEFAULT "/album/default.png",
    saved_thumbnail TEXT DEFAULT NULL,
    saved_cover TEXT DEFAULT NULL,
    released_date TEXT
);

-- TODO make mbzid null by default for track not matched
CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER PRIMARY KEY,
    mbzid TEXT DEFAULT NULL,
    path TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    album_id INTEGER REFERENCES albums (id) ON DELETE CASCADE,
    disc_no INTEGER,
    track_no INTEGER,
    duration_ms INTEGER,
    play_count INTEGER NOT NULL DEFAULT 0,
    last_played_at TIMESTAMP DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS track_artists (
    track_id INTEGER REFERENCES tracks (id) ON DELETE CASCADE,
    artist_id INTEGER REFERENCES artists (id) ON DELETE CASCADE,
    PRIMARY KEY (track_id, artist_id)
);

CREATE TABLE IF NOT EXISTS album_artists (
    album_id INTEGER REFERENCES albums (id) ON DELETE CASCADE,
    artist_id INTEGER REFERENCES artists (id) ON DELETE CASCADE,
    PRIMARY KEY (album_id, artist_id)
);

CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks (album_id);