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
ON CONFLICT (name) DO
UPDATE
SET
    srcId = excluded.srcId,
    mbzid = excluded.mbzid,
    primary_url = CASE
        WHEN excluded.primary_url = '/album/default.png' THEN artists.primary_url
        ELSE excluded.primary_url
    END,
    saved_primary = COALESCE(
        excluded.saved_primary,
        artists.saved_primary
    ),
    logo_url = COALESCE(excluded.logo_url, artists.logo_url),
    saved_logo = COALESCE(
        excluded.saved_logo,
        artists.saved_logo
    ),
    fanart_url = COALESCE(excluded.fanart_url, artists.fanart_url),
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
        path,
        title,
        thumbnail_url,
        cover_url,
        saved_thumbnail,
        saved_cover,
        released_date
    )
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT (path) DO
UPDATE
SET
    srcId = excluded.srcId,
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
        format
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
    format = excluded.format RETURNING id;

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

-- name: GetAlbumById :one
-- name: GetAlbumById :one
SELECT
    a.*,
    CAST(
        COALESCE(
            (
                SELECT SUM(play_count)
                FROM tracks
                WHERE
                    album_id = a.id
            ),
            0
        ) AS INTEGER
    ) AS play_count,
    CAST(
        COALESCE(
            (
                SELECT json_group_array(
                        json_object(
                            'id', ar.id,
                            'srcid', ar.srcId,
                            'mbzid', ar.mbzid,
                            'name', ar.name,
                            'primary_url', ar.primary_url,
                            'saved_primary', ar.saved_primary,
                            'logo_url', ar.logo_url,
                            'saved_logo', ar.saved_logo,
                            'fanart_url', ar.fanart_url,
                            'saved_fanart', ar.saved_fanart
                        )
                    )
                FROM album_artists aa
                    JOIN artists ar ON ar.id = aa.artist_id
                WHERE
                    aa.album_id = a.id
            ),
            '[]'
        ) AS TEXT
    ) AS artists,
    CAST(
        COALESCE(
            (
                SELECT json_group_array(
                        json_object(
                            'id', t.id, 'srcid', t.srcId, 'mbzid', t.mbzid, 'title', t.title, 'path', t.path, 'album_id', t.album_id, 'album_title', a.title, 'thumbnail_url', a.thumbnail_url, 'saved_thumbnail', a.saved_thumbnail, 'disc_no', t.disc_no, 'track_no', t.track_no, 'duration_ms', t.duration_ms, 'bitrate', t.bitrate, 'sample_rate', t.sample_rate, 'channels', t.channels, 'format', t.format, 'play_count', t.play_count, 'artists', (
                                SELECT COALESCE(
                                        json_group_array(
                                            json_object(
                                                'id', ar2.id,
                                                'srcid', ar2.srcId,
                                                'mbzid', ar2.mbzid,
                                                'name', ar2.name,
                                                'primary_url', ar2.primary_url,
                                                'saved_primary', ar2.saved_primary,
                                                'logo_url', ar2.logo_url,
                                                'saved_logo', ar2.saved_logo,
                                                'fanart_url', ar2.fanart_url,
                                                'saved_fanart', ar2.saved_fanart
                                            )
                                        ), '[]'
                                    )
                                FROM track_artists ta
                                    JOIN artists ar2 ON ar2.id = ta.artist_id
                                WHERE
                                    ta.track_id = t.id
                            )
                        )
                    )
                FROM tracks t
                WHERE
                    t.album_id = a.id
                ORDER BY t.disc_no, t.track_no
            ),
            '[]'
        ) AS TEXT
    ) AS tracks
FROM albums a
WHERE
    a.id = ?;

-- name: GetTrackById :one
SELECT * FROM tracks WHERE id = ?;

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
SELECT
    t.*,
    al.title AS album_title,
    al.saved_thumbnail AS saved_thumbnail,
    al.thumbnail_url AS thumbnail_url,
    CAST(
        COALESCE(
            (
                SELECT json_group_array(
                        json_object(
                            'id', ar.id,
                            'srcid', ar.srcId,
                            'mbzid', ar.mbzid,
                            'name', ar.name,
                            'primary_url', ar.primary_url,
                            'saved_primary', ar.saved_primary,
                            'logo_url', ar.logo_url,
                            'saved_logo', ar.saved_logo,
                            'fanart_url', ar.fanart_url,
                            'saved_fanart', ar.saved_fanart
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
WHERE
    t.play_count > 0
ORDER BY t.play_count DESC, t.last_played_at DESC
LIMIT 50;

-- name: GetAlbumsFromArtist :many
SELECT *
FROM album_with_artists
WHERE
    id IN (
        SELECT aa.album_id
        FROM album_artists aa
        WHERE
            aa.artist_id = sqlc.arg (artist_id)
    )
    AND id != sqlc.arg (exclude_album_id)
ORDER BY released_date DESC;

-- name: GetSourceTracksCount :one
SELECT COUNT(*) FROM tracks WHERE srcId = ?;

-- name: GetSourceAlbumsCount :one
SELECT COUNT(*) FROM albums WHERE srcId = ?;

-- name: RemoveTracksFromSource :exec
DELETE FROM tracks WHERE srcId = ?;

-- name: RemoveAlbumsFromSource :exec
DELETE FROM albums WHERE srcId = ?;

-- name: RemoveArtistsFromSource :exec
DELETE FROM artists WHERE srcId = ?;
