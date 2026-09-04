-- name: GetArtists :many
SELECT * FROM artists ORDER BY name;

-- name: AddAlbum :one
INSERT INTO albums (mbzid, title, image_url, length, artist_id, year)
VALUES (:mbzid, :title, :image_url, :length, :artist_id, :year)
RETURNING *;

-- name: AddTrack :one
INSERT INTO tracks (mbzid, path, title, album_id, track_no, duration_ms, play_count)
VALUES (:mbzid, :path, :title, :album_id, :track_no, :duration_ms, :play_count)
RETURNING *;