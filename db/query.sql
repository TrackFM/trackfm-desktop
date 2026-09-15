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
SELECT * FROM tracks WHERE album_id = ? ORDER BY disc_no, track_no;

-- name: GetTrackById :one
SELECT * FROM tracks WHERE id = ?;