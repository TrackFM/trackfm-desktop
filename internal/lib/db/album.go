package db

import (
	"context"
	"database/sql"
	"trackfm/db/generated"
	"trackfm/internal/lib/musicbrainz"
)

func UpsertAlbum(db *generated.Queries, ctx context.Context, data *musicbrainz.AlbumData) (int64, error) {
	artists, err := upsertArtists(db, ctx, data.Artists)
	if err != nil {
		return 0, err
	}

	id, err := db.UpsertAlbum(ctx, generated.UpsertAlbumParams{
		Mbzid:        sql.NullString{String: data.Id, Valid: true},
		Path:         data.Path,
		Title:        data.Name,
		Image:        data.Image,
		CacheImage:   sql.NullString{String: data.CacheImage, Valid: data.CacheImage != ""},
		ReleasedDate: sql.NullString{String: data.Date, Valid: data.Date != ""},
	})

	if err != nil {
		return 0, err
	}

	for _, a := range artists {
		if err := db.AddAlbumArtist(ctx, generated.AddAlbumArtistParams{
			AlbumID:  sql.NullInt64{Int64: id, Valid: true},
			ArtistID: sql.NullInt64{Int64: a, Valid: true},
		}); err != nil {
			return 0, err
		}
	}

	return id, nil
}
