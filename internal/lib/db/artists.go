package db

import (
	"context"
	"database/sql"
	"trackfm/db/generated"
	"trackfm/internal/lib/musicbrainz"
)

func upsertArtists(db *generated.Queries, ctx context.Context, data []*musicbrainz.Artist) ([]int64, error) {
	artists := make([]int64, 0, len(data))

	for _, a := range data {
		id, err := db.UpsertArtist(ctx, generated.UpsertArtistParams{
			Mbzid: sql.NullString{String: a.Id, Valid: true},
			Name:  a.Name,
		})
		if err != nil {
			return artists, err
		}

		artists = append(artists, id)
	}

	return artists, nil
}
