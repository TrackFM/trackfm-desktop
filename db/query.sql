-- name: GetArtists :many
SELECT * FROM artists ORDER BY name;

-- name: UpsertArtist :one
INSERT INTO
    artists (
        id,
        srcId,
        mbzid,
        name,
        primary_url,
        saved_primary,
        logo_url,
        saved_logo,
        fanart_url,
        saved_fanart
    )
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT (srcId, name) DO
UPDATE
SET
    mbzid = COALESCE(
        NULLIF(excluded.mbzid, ''),
        artists.mbzid
    ),
    primary_url = CASE
        WHEN excluded.primary_url = '/album/default.png' THEN artists.primary_url
        ELSE excluded.primary_url
    END,
    saved_primary = COALESCE(
        excluded.saved_primary,
        artists.saved_primary
    ),
    logo_url = COALESCE(
        excluded.logo_url,
        artists.logo_url
    ),
    saved_logo = COALESCE(
        excluded.saved_logo,
        artists.saved_logo
    ),
    fanart_url = COALESCE(
        excluded.fanart_url,
        artists.fanart_url
    ),
    saved_fanart = COALESCE(
        excluded.saved_fanart,
        artists.saved_fanart
    ) RETURNING id;

-- name: UpsertAlbum :one
INSERT INTO
    albums (
        id,
        srcId,
        mbzid,
        mbz_release_group_id,
        path,
        title,
        thumbnail_url,
        cover_url,
        saved_thumbnail,
        saved_cover,
        released_date
    )
VALUES (
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?
    )
ON CONFLICT (path) DO
UPDATE
SET
    srcId = excluded.srcId,
    mbzid = excluded.mbzid,
    mbz_release_group_id = excluded.mbz_release_group_id,
    title = excluded.title,
    thumbnail_url = excluded.thumbnail_url,
    cover_url = excluded.cover_url,
    saved_thumbnail = excluded.saved_thumbnail,
    saved_cover = excluded.saved_cover,
    released_date = excluded.released_date RETURNING id;

-- name: UpsertTrack :one
INSERT INTO
    tracks (
        id,
        srcId,
        mbzid,
        path,
        title,
        album_id,
        disc_no,
        track_no,
        duration_ms,
        bitrate,
        sample_rate,
        channels,
        format,
        lyrics,
        synced_lyrics
    )
VALUES (
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?
    )
ON CONFLICT (path) DO
UPDATE
SET
    srcId = excluded.srcId,
    mbzid = excluded.mbzid,
    title = excluded.title,
    album_id = excluded.album_id,
    disc_no = excluded.disc_no,
    track_no = excluded.track_no,
    duration_ms = excluded.duration_ms,
    bitrate = excluded.bitrate,
    sample_rate = excluded.sample_rate,
    channels = excluded.channels,
    format = excluded.format,
    lyrics = excluded.lyrics,
    synced_lyrics = excluded.synced_lyrics RETURNING id;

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
SELECT * FROM album_with_artists ORDER BY released_date DESC;

-- name: GetAlbumById :many
SELECT *
FROM album_with_artists
WHERE
    id = ?
    OR mbz_release_group_id = ?;

-- name: GetTrackById :one
SELECT * FROM tracks WHERE id = ?;

-- name: GetTracks :many
SELECT * FROM track_with_details;

-- name: GetAlbumTracks :many
SELECT t.*
FROM track_with_details t
WHERE
    t.srcId = sqlc.arg (src_id)
    AND t.album_id = (
        SELECT a.id
        FROM albums a
        WHERE
            a.srcId = sqlc.arg (src_id)
            AND (
                a.id = sqlc.arg (album_id)
                OR a.mbz_release_group_id = sqlc.arg (album_id)
            )
        ORDER BY a.added_at, a.id
        LIMIT 1
    )
ORDER BY t.disc_no, t.track_no;

-- name: GetArtistById :many
SELECT * FROM artists WHERE id = ? OR mbzid = ?;

-- name: GetTrackLyrics :one
SELECT lyrics, synced_lyrics FROM tracks WHERE id = ?;

-- name: SearchItems :many
SELECT si.item_type, si.item_id, si.title, si.image_url, si.artist_names, t.album_id AS album_id
FROM search_index si
    LEFT JOIN tracks t ON si.item_type = 'track'
    AND t.id = si.item_id
WHERE
    si.title MATCH sqlc.arg (query)
ORDER BY si.rank
LIMIT 50;

-- name: GetNewReleases :many
SELECT *
FROM album_with_artists
WHERE
    released_date IS NOT NULL
ORDER BY released_date DESC
LIMIT 50;

-- name: UpdatePlayCount :exec
UPDATE tracks
SET
    play_count = play_count + 1,
    last_played_at = CURRENT_TIMESTAMP
WHERE
    id = ?;

-- name: GetMostPlayedTracks :many
SELECT t.*
FROM track_with_details AS t
WHERE
    t.play_count > 0
ORDER BY t.play_count DESC, t.last_played_at DESC
LIMIT 50;

-- name: GetRecentlyAdded :many
SELECT * FROM album_with_artists ORDER BY added_at DESC;

-- name: GetAlbumsFromArtist :many
SELECT *
FROM album_with_artists awa
WHERE
    EXISTS (
        SELECT 1
        FROM album_artists aa
            JOIN artists ar ON ar.id = aa.artist_id
        WHERE
            aa.album_id = awa.id
            AND (
                ar.mbzid = sqlc.arg (artist_id)
                OR ar.id = sqlc.arg (artist_id)
            )
    )
    AND awa.id != sqlc.arg (exclude_album_id)
    AND awa.mbz_release_group_id != sqlc.arg (exclude_album_id)
ORDER BY awa.released_date DESC;

-- name: GetNotifications :many
SELECT *
FROM notifications
ORDER BY is_read ASC, created_at DESC, id DESC
LIMIT ?;

-- name: CreateNotification :exec
INSERT INTO
    notifications (id, title, description, type)
VALUES (?, ?, ?, ?)
ON CONFLICT (id) DO
UPDATE
SET
    title = excluded.title,
    description = excluded.description,
    type = excluded.type,
    is_read = 0,
    created_at = CURRENT_TIMESTAMP;

-- name: ReadNotification :exec
UPDATE notifications SET is_read = 1 WHERE id = ?;

-- name: ReadAllNotifications :exec
UPDATE notifications SET is_read = 1;

-- name: GetSourceTracksCount :one
SELECT COUNT(*) FROM tracks WHERE srcId = ?;

-- name: GetSourceAlbumsCount :one
SELECT COUNT(*) FROM albums WHERE srcId = ?;

-- name: RemoveTracksFromSource :exec
DELETE FROM tracks WHERE srcId = ?;

-- name: RemoveAlbumsFromSource :exec
DELETE FROM albums WHERE srcId = ?;

-- name: RemoveArtists :exec
DELETE FROM artists
WHERE
    NOT EXISTS (
        SELECT 1
        FROM album_artists aa
        WHERE
            aa.artist_id = artists.id
    )
    AND NOT EXISTS (
        SELECT 1
        FROM track_artists ta
        WHERE
            ta.artist_id = artists.id
    );

-- name: RemoveNotificationsById :exec
DELETE FROM notifications WHERE id = ?;

-- name: RemoveAllNotifications :exec
DELETE FROM notifications;