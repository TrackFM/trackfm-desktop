-- name: GetArtists :many
SELECT * FROM artists ORDER BY name;

-- name: UpsertArtist :one
INSERT INTO
    artists (mbzid, name)
VALUES (?, ?)
ON CONFLICT (name) DO
UPDATE
SET
    name = excluded.name RETURNING id;

-- name: UpsertAlbum :one
INSERT INTO
    albums (
        mbzid,
        path,
        title,
        image_url,
        released_date
    )
VALUES (?, ?, ?, ?, ?)
on CONFLICT (path) DO
UPDATE
SET
    mbzid = excluded.mbzid,
    title = excluded.title,
    image_url = excluded.image_url,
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
SELECT * FROM albums ORDER BY released_date DESC;

-- name: GetTracksFromAlbum :many
-- fecth data from album, artist album, track artist and return everything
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
    a.image_url AS album_image_url,
    a.released_date AS album_released_date,
    ar.id AS artist_id,
    ar.mbzid AS artist_mbzid,
    ar.name AS artist_name
FROM
    tracks t
    JOIN albums a ON t.album_id = a.id
    JOIN track_artists ta ON t.id = ta.track_id
    JOIN artists ar ON ta.artist_id = ar.id
WHERE
    a.id = ?;
-- name: GetTrackById :one
SELECT * FROM tracks WHERE id = ?;