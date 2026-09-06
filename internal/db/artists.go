package db

import (
	"context"
	"database/sql"
	"fmt"
	"trackfm/db/generated"
	"trackfm/internal/utils"
)

func upsertArtists(db *generated.Queries, ctx context.Context, data []*utils.Artist) ([]int64, error) {
	artists := make([]int64, 0, len(data))

	for _, a := range data {
		id, err := db.UpsertArtist(ctx, generated.UpsertArtistParams{
			Mbzid: sql.NullString{String: a.Id, Valid: true},
			Name:  a.Name,
		})
		if err != nil {
			fmt.Println(err)
			return artists, err
		}

		artists = append(artists, id)
	}

	return artists, nil
}
