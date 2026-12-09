CREATE TABLE IF NOT EXISTS artists (
    id TEXT PRIMARY KEY,
    srcId TEXT NOT NULL,
    mbzid TEXT DEFAULT NULL,
    name TEXT NOT NULL,
    primary_url TEXT DEFAULT NULL,
    saved_primary TEXT DEFAULT NULL,
    logo_url TEXT DEFAULT NULL,
    saved_logo TEXT DEFAULT NULL,
    fanart_url TEXT DEFAULT NULL,
    saved_fanart TEXT DEFAULT NULL,
    UNIQUE (srcId, name)
);

CREATE TABLE IF NOT EXISTS albums (
    id TEXT PRIMARY KEY,
    srcId TEXT NOT NULL,
    mbzid TEXT DEFAULT NULL,
    mbz_release_group_id TEXT DEFAULT NULL,
    path TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    thumbnail_url TEXT DEFAULT NULL,
    cover_url TEXT DEFAULT NULL,
    saved_thumbnail TEXT DEFAULT NULL,
    saved_cover TEXT DEFAULT NULL,
    released_date TEXT DEFAULT NULL,
    added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tracks (
    id TEXT PRIMARY KEY,
    srcId TEXT NOT NULL,
    mbzid TEXT DEFAULT NULL,
    path TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    album_id TEXT NOT NULL DEFAULT 0 REFERENCES albums (id) ON DELETE CASCADE,
    disc_no INTEGER NOT NULL DEFAULT 1,
    track_no INTEGER NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    bitrate INTEGER NOT NULL DEFAULT 0,
    sample_rate INTEGER NOT NULL DEFAULT 0,
    channels INTEGER NOT NULL DEFAULT 0,
    format TEXT NOT NULL DEFAULT '',
    lyrics TEXT DEFAULT NULL,
    synced_lyrics TEXT DEFAULT NULL,
    play_count INTEGER NOT NULL DEFAULT 0,
    last_played_at TIMESTAMP DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS track_artists (
    track_id TEXT REFERENCES tracks (id) ON DELETE CASCADE,
    artist_id TEXT REFERENCES artists (id) ON DELETE CASCADE,
    PRIMARY KEY (track_id, artist_id)
);

CREATE TABLE IF NOT EXISTS album_artists (
    album_id TEXT REFERENCES albums (id) ON DELETE CASCADE,
    artist_id TEXT REFERENCES artists (id) ON DELETE CASCADE,
    PRIMARY KEY (album_id, artist_id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks (album_id);

CREATE INDEX IF NOT EXISTS idx_track_artists_artist ON track_artists (artist_id);

CREATE INDEX IF NOT EXISTS idx_album_artists_artist ON album_artists (artist_id);

CREATE VIRTUAL TABLE IF NOT EXISTS search_index USING fts5 (
    item_type UNINDEXED,
    item_id UNINDEXED,
    src_id UNINDEXED,
    album_id UNINDEXED,
    mbz_id UNINDEXED,
    release_group_id UNINDEXED,
    title,
    image_url UNINDEXED,
    artist_names,
    tokenize = 'unicode61 remove_diacritics 2'
);

DROP TRIGGER IF EXISTS trg_artists_fts_insert;

DROP TRIGGER IF EXISTS trg_artists_fts_update;

DROP VIEW IF EXISTS album_with_artists;

CREATE TRIGGER IF NOT EXISTS trg_artists_fts_insert
AFTER INSERT ON artists
BEGIN
    INSERT INTO search_index (
        item_type,
        item_id,
        src_id,
        title,
        image_url,
        artist_names
    )
    VALUES (
        'artist',
        new.id,
        new.srcId,
        new.name,
        COALESCE(new.saved_primary, new.primary_url),
        new.name
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_artists_fts_update
AFTER UPDATE OF srcId, name, primary_url, saved_primary ON artists
BEGIN
    UPDATE search_index
    SET
        src_id = new.srcId,
        title = new.name,
        image_url = COALESCE(new.saved_primary, new.primary_url),
        artist_names = new.name
    WHERE item_type = 'artist'
      AND item_id = new.id;

    UPDATE search_index
    SET artist_names = (
        SELECT COALESCE(GROUP_CONCAT(a.name, ', '), 'Unknown Artist')
        FROM album_artists aa
        JOIN artists a ON a.id = aa.artist_id
        WHERE aa.album_id = search_index.item_id
    )
    WHERE item_type = 'album'
      AND item_id IN (
          SELECT album_id
          FROM album_artists
          WHERE artist_id = new.id
      );

    UPDATE search_index
    SET artist_names = (
        SELECT COALESCE(GROUP_CONCAT(a.name, ', '), 'Unknown Artist')
        FROM track_artists ta
        JOIN artists a ON a.id = ta.artist_id
        WHERE ta.track_id = search_index.item_id
    )
    WHERE item_type = 'track'
      AND item_id IN (
          SELECT track_id
          FROM track_artists
          WHERE artist_id = new.id
      );
END;

CREATE TRIGGER IF NOT EXISTS trg_artists_fts_delete
AFTER DELETE ON artists
BEGIN
    DELETE FROM search_index
    WHERE item_type = 'artist'
      AND item_id = old.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_albums_fts_insert
AFTER INSERT ON albums
BEGIN
    INSERT INTO search_index (
        item_type,
        item_id,
        src_id,
        title,
        image_url,
        artist_names
    )
    VALUES (
        'album',
        new.id,
        new.srcId,
        new.title,
        COALESCE(new.saved_thumbnail, new.thumbnail_url),
        'Unknown Artist'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_albums_fts_update
AFTER UPDATE OF srcId, title, thumbnail_url, saved_thumbnail ON albums
BEGIN
    UPDATE search_index
    SET
        src_id = new.srcId,
        title = new.title,
        image_url = COALESCE(new.saved_thumbnail, new.thumbnail_url)
    WHERE item_type = 'album'
      AND item_id = new.id;

    UPDATE search_index
    SET
        image_url = COALESCE(new.saved_thumbnail, new.thumbnail_url)
    WHERE item_type = 'track'
      AND item_id IN (
          SELECT id
          FROM tracks
          WHERE album_id = new.id
      );
END;

CREATE TRIGGER IF NOT EXISTS trg_albums_fts_delete
AFTER DELETE ON albums
BEGIN
    DELETE FROM search_index
    WHERE item_type = 'album'
      AND item_id = old.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_tracks_fts_insert
AFTER INSERT ON tracks
BEGIN
    INSERT INTO search_index (
        item_type,
        item_id,
        src_id,
        title,
        image_url,
        artist_names
    )
    VALUES (
        'track',
        new.id,
        new.srcId,
        new.title,
        COALESCE(
            (
                SELECT COALESCE(saved_thumbnail, thumbnail_url)
                FROM albums
                WHERE id = new.album_id
            ),
            '/album/default.png'
        ),
        COALESCE(
            (
                SELECT GROUP_CONCAT(a.name, ', ')
                FROM track_artists ta
                JOIN artists a ON a.id = ta.artist_id
                WHERE ta.track_id = new.id
            ),
            'Unknown Artist'
        )
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_tracks_fts_update
AFTER UPDATE OF srcId, title, album_id ON tracks
BEGIN
    UPDATE search_index
    SET
        src_id = new.srcId,
        title = new.title,
        image_url = COALESCE(
            (
                SELECT COALESCE(saved_thumbnail, thumbnail_url)
                FROM albums
                WHERE id = new.album_id
            ),
            '/album/default.png'
        )
    WHERE item_type = 'track'
      AND item_id = new.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_tracks_fts_delete
AFTER DELETE ON tracks
BEGIN
    DELETE FROM search_index
    WHERE item_type = 'track'
      AND item_id = old.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_album_artists_fts_sync
AFTER INSERT ON album_artists
BEGIN
    UPDATE search_index
    SET artist_names = (
        SELECT COALESCE(GROUP_CONCAT(a.name, ', '), 'Unknown Artist')
        FROM album_artists aa
        JOIN artists a ON a.id = aa.artist_id
        WHERE aa.album_id = new.album_id
    )
    WHERE item_type = 'album'
      AND item_id = new.album_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_album_artists_fts_delete
AFTER DELETE ON album_artists
BEGIN
    UPDATE search_index
    SET artist_names = (
        SELECT COALESCE(GROUP_CONCAT(a.name, ', '), 'Unknown Artist')
        FROM album_artists aa
        JOIN artists a ON a.id = aa.artist_id
        WHERE aa.album_id = old.album_id
    )
    WHERE item_type = 'album'
      AND item_id = old.album_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_track_artists_fts_sync
AFTER INSERT ON track_artists
BEGIN
    UPDATE search_index
    SET artist_names = (
        SELECT COALESCE(GROUP_CONCAT(a.name, ', '), 'Unknown Artist')
        FROM track_artists ta
        JOIN artists a ON a.id = ta.artist_id
        WHERE ta.track_id = new.track_id
    )
    WHERE item_type = 'track'
      AND item_id = new.track_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_track_artists_fts_delete
AFTER DELETE ON track_artists
BEGIN
    UPDATE search_index
    SET artist_names = (
        SELECT COALESCE(GROUP_CONCAT(a.name, ', '), 'Unknown Artist')
        FROM track_artists ta
        JOIN artists a ON a.id = ta.artist_id
        WHERE ta.track_id = old.track_id
    )
    WHERE item_type = 'track'
      AND item_id = old.track_id;
END;

CREATE VIEW IF NOT EXISTS album_with_artists AS
SELECT a.*, CAST(
        COALESCE(
            (
                SELECT SUM(t.play_count)
                FROM tracks t
                WHERE
                    t.album_id = a.id
            ), 0
        ) AS INTEGER
    ) AS play_count, CAST(
        COALESCE(
            (
                SELECT json_group_array(
                        json_object(
                            'id', ar.id, 'srcid', ar.srcId, 'mbzid', ar.mbzid, 'name', ar.name, 'primary_url', ar.primary_url, 'saved_primary', ar.saved_primary, 'logo_url', ar.logo_url, 'saved_logo', ar.saved_logo, 'fanart_url', ar.fanart_url, 'saved_fanart', ar.saved_fanart
                        )
                    )
                FROM album_artists aa
                    JOIN artists ar ON ar.id = aa.artist_id
                WHERE
                    aa.album_id = a.id
            ), '[]'
        ) AS TEXT
    ) AS artists
FROM albums a;

CREATE VIEW IF NOT EXISTS track_with_details AS
SELECT
    t.*,
    al.title AS album_title,
    al.mbzid AS album_mbzid,
    al.mbz_release_group_id AS album_mbz_release_group,
    al.thumbnail_url AS album_thumbnail_url,
    al.saved_thumbnail AS album_saved_thumbnail,
    CAST(
        COALESCE(
            (
                SELECT json_group_array(
                        json_object(
                            'id', ar.id, 'srcid', ar.srcId, 'mbzid', ar.mbzid, 'name', ar.name
                        )
                    )
                FROM track_artists ta
                    JOIN artists ar ON ar.id = ta.artist_id
                WHERE
                    ta.track_id = t.id
            ),
            '[]'
        ) AS TEXT
    ) AS artists
FROM tracks t
    JOIN albums al ON al.id = t.album_id
    OR al.mbz_release_group_id = t.album_id;