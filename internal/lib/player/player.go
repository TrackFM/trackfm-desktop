package player

import (
	"encoding/json"
	"fmt"

	"trackfm/db/generated"
)

type artistRef struct {
	Id   int64  `json:"id"`
	Name string `json:"name"`
}

type trackRef struct {
	Id             int64       `json:"id"`
	MbzId          *string     `json:"mbzid"`
	Title          string      `json:"title"`
	Path           string      `json:"path"`
	AlbumId        int64       `json:"album_id"`
	AlbumTitle     string      `json:"album_title"`
	ThumbnailUrl   string      `json:"thumbnail_url"`
	SavedThumbnail *string     `json:"saved_thumbnail"`
	DiscNo         int64       `json:"disc_no"`
	TrackNo        int64       `json:"track_no"`
	DurationMs     int64       `json:"duration_ms"`
	Artists        []artistRef `json:"artists"`
}

func parseArtistsJSON(raw string) []Artist {
	if raw == "" {
		return []Artist{}
	}

	var refs []artistRef

	if err := json.Unmarshal([]byte(raw), &refs); err != nil {
		return []Artist{}
	}

	artists := make([]Artist, 0, len(refs))

	for _, r := range refs {
		artists = append(artists, Artist{
			Id:   r.Id,
			Name: r.Name,
		})
	}

	return artists
}

func parseTracksJSON(playerBaseUrl, raw string) []Track {
	if raw == "" {
		return []Track{}
	}

	var refs []trackRef

	if err := json.Unmarshal([]byte(raw), &refs); err != nil {
		return []Track{}
	}

	tracks := make([]Track, 0, len(refs))

	for _, r := range refs {
		artists := make([]Artist, 0, len(r.Artists))

		for _, artist := range r.Artists {
			artists = append(artists, Artist{
				Id:   artist.Id,
				Name: artist.Name,
			})
		}

		thumbnail := ""
		if *r.SavedThumbnail != "" {
			thumbnail = fmt.Sprintf("%s/image/%s", playerBaseUrl, *r.SavedThumbnail)
		}

		tracks = append(tracks, Track{
			Id:         r.Id,
			MbzId:      r.MbzId,
			Title:      r.Title,
			AlbumId:    r.AlbumId,
			AlbumTitle: r.AlbumTitle,
			Duration:   r.DurationMs,
			Artists:    artists,
			DiscNo:     r.DiscNo,
			TrackNo:    r.TrackNo,

			Image:      r.ThumbnailUrl,
			SavedImage: &thumbnail,

			Source: Source{
				Type: Files,
				Url:  fmt.Sprintf("%s/audio/%d", playerBaseUrl, r.Id),
				Uri:  r.Path,
			},
		})
	}

	return tracks
}

func AlbumFromRow(playerBaseUrl string, thumbnail bool, row generated.AlbumWithArtist) Album {
	img := *row.SavedCover
	if thumbnail {
		img = *row.SavedThumbnail
	}

	cover := ""
	if img != "" {
		cover = fmt.Sprintf("%s/image/%s", playerBaseUrl, img)
	}

	return Album{
		Id:          row.ID,
		MbzId:       row.Mbzid,
		Title:       row.Title,
		Artists:     parseArtistsJSON(row.Artists),
		Tracks:      []Track{},
		ReleaseDate: row.ReleasedDate,
		Image:       row.CoverUrl,
		SavedImage:  &cover,
	}
}

func AlbumsFromRows(playerBaseUrl string, rows []generated.AlbumWithArtist) []Album {
	albums := make([]Album, 0, len(rows))

	for _, row := range rows {
		albums = append(albums, AlbumFromRow(playerBaseUrl, true, row))
	}

	return albums
}

func AlbumWithTracksFromRow(playerBaseUrl string, row generated.GetAlbumByIdRow) Album {
	cover := row.CoverUrl
	if *row.SavedCover != "" {
		cover = fmt.Sprintf("%s/image/%s", playerBaseUrl, *row.SavedCover)
	}

	return Album{
		Id:          row.ID,
		MbzId:       row.Mbzid,
		Title:       row.Title,
		Artists:     parseArtistsJSON(row.Artists),
		Tracks:      parseTracksJSON(playerBaseUrl, row.Tracks),
		ReleaseDate: row.ReleasedDate,
		Image:       row.CoverUrl,
		SavedImage:  &cover,
	}
}

func AlbumsWithTracksFromRows(playerBaseUrl string, rows []generated.GetAlbumByIdRow) []Album {
	albums := make([]Album, 0, len(rows))

	for _, row := range rows {
		albums = append(albums, AlbumWithTracksFromRow(playerBaseUrl, row))
	}

	return albums
}
