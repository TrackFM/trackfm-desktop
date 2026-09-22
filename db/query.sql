-- name: GetArtists :many
SELECT * FROM artists ORDER BY name;

-- name: UpsertArtist :one
INSERT INTO
    artists (mbzid, name)
VALUES (?, ?)
ON CONFLICT (name) DO
UPDATE
SET
    mbzid = excluded.mbzid,
    name = excluded.name RETURNING id;

-- name: UpsertAlbum :one
INSERT INTO
    albums (
        mbzid,
        path,
        title,
        thumbnail_url,
        cover_url,
        saved_thumbnail,
        saved_cover,
        released_date
    )
VALUES (?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT (path) DO
UPDATE
SET
    mbzid = excluded.mbzid,
    title = excluded.title,
    thumbnail_url = excluded.thumbnail_url,
    cover_url = excluded.cover_url,
    saved_thumbnail = excluded.saved_thumbnail,
    saved_cover = excluded.saved_cover,
    released_date = excluded.released_date RETURNING id;

-- name: UpsertTrack :one
INSERT INTO
    tracks (
        mbzid,
        path,
        title,
        album_id,
        disc_no,
        track_no,
        duration_ms
    )
VALUES (?, ?, ?, ?, ?, ?, ?)
ON CONFLICT (path) DO
UPDATE
SET
    mbzid = excluded.mbzid,
    title = excluded.title,
    album_id = excluded.album_id,
    disc_no = excluded.disc_no,
    track_no = excluded.track_no,
    duration_ms = excluded.duration_ms RETURNING id;

-- name: AddTrackArtist :exec
INSERT INTO
    track_artists (track_id, artist_id)
VALUES (?, ?)
ON CONFLICT (track_id, artist_id) DO NOTHING;

-- name: AddAlbumArtist :exec
INSERT INTO
    album_artists (album_id, artist_id)
VALUES (?, ?)
ON CONFLICT (album_id, artist_id) DO NOTHING;

-- name: GetAlbums :many
SELECT a.*, CAST(
        COALESCE(GROUP_CONCAT(ar.id), '') AS TEXT
    ) AS artist_ids, CAST(
        COALESCE(
            GROUP_CONCAT(ar.name), 'Unknown Artist'
        ) AS TEXT
    ) AS artist_names
FROM
    albums a
    LEFT JOIN album_artists aa ON a.id = aa.album_id
    LEFT JOIN artists ar ON aa.artist_id = ar.id
GROUP BY
    a.id
ORDER BY a.released_date DESC;

-- name: GetTracksFromAlbum :many
SELECT
    t.id AS track_id,
    t.mbzid AS track_mbzid,
    t.path AS track_path,
    t.title AS track_title,
    t.album_id AS track_album_id,
    t.disc_no AS track_disc_no,
    t.track_no AS track_track_no,
    t.duration_ms AS track_duration_ms,
    a.id AS album_id,
    a.mbzid AS album_mbzid,
    a.path AS album_path,
    a.title AS album_title,
    a.thumbnail_url AS album_thumbnail_url,
    a.cover_url AS album_cover_url,
    a.saved_thumbnail AS album_saved_thumbnail,
    a.saved_cover AS album_saved_cover,
    a.released_date AS album_released_date,
    CAST(
        COALESCE(
            (
                SELECT GROUP_CONCAT(DISTINCT aaa.artist_id)
                FROM album_artists aaa
                WHERE
                    aaa.album_id = a.id
            ),
            ''
        ) AS TEXT
    ) AS album_artist_ids,
    CAST(
        COALESCE(
            (
                SELECT GROUP_CONCAT(DISTINCT aa.name)
                FROM album_artists aaa
                    JOIN artists aa ON aaa.artist_id = aa.id
                WHERE
                    aaa.album_id = a.id
            ),
            'Unknown Artist'
        ) AS TEXT
    ) AS album_artist_names,
    CAST(
        COALESCE(
            GROUP_CONCAT(DISTINCT ar.id),
            ''
        ) AS TEXT
    ) AS track_artist_ids,
    CAST(
        COALESCE(
            GROUP_CONCAT(DISTINCT ar.name),
            'Unknown Artist'
        ) AS TEXT
    ) AS track_artist_names
FROM
    tracks t
    JOIN albums a ON t.album_id = a.id
    LEFT JOIN track_artists ta ON t.id = ta.track_id
    LEFT JOIN artists ar ON ta.artist_id = ar.id
WHERE
    a.id = ?
GROUP BY
    t.id
ORDER BY t.disc_no, t.track_no;

-- name: GetTrackById :one
SELECT * FROM tracks WHERE id = ?;